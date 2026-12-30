from django.contrib.auth import get_user_model
from django.core.management import call_command
from rest_framework import status
from rest_framework.test import APITestCase

from books.models import Book
from orders.models import Order

User = get_user_model()


class BookNestFlowTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command('seed_books', verbosity=0)
        cls.reader = User.objects.get(username='Arjun')
        cls.seller = User.objects.get(username='Priya')

    def token_for(self, username, password='secret123'):
        response = self.client.post('/api/users/login/', {'username': username, 'password': password}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")
        return response.data

    def test_seller_cover_upload(self):
        from io import BytesIO
        from pathlib import Path
        from tempfile import TemporaryDirectory
        from django.core.files.uploadedfile import SimpleUploadedFile
        from PIL import Image

        self.client.force_authenticate(self.seller)
        photo = BytesIO()
        Image.new('RGB', (80, 120), 'blue').save(photo, 'PNG')
        with TemporaryDirectory() as folder, self.settings(MEDIA_ROOT=Path(folder)):
            response = self.client.post('/api/seller/books/', {
                'title': 'Cover test', 'author': 'Writer', 'price': '100.00',
                'category': 'Fiction', 'image_url': '', 'is_signed': 'false',
                'cover_file': SimpleUploadedFile('photo.png', photo.getvalue(), 'image/png'),
            }, format='multipart')
            self.assertEqual(response.status_code, 201, response.data)
            pk = response.data['id']
            url = response.data['image_url']
            bad = self.client.patch(f'/api/seller/books/{pk}/', {
                'cover_file': SimpleUploadedFile('bad.png', b'bad', 'image/png')
            }, format='multipart')
            self.assertEqual(bad.status_code, 400)
            self.client.force_authenticate(None)
            self.assertEqual(self.client.get(f'/api/books/{pk}/').data['cover_image'], url)
            cover = self.client.get(url)
            self.assertEqual(cover.status_code, 200)
            self.assertEqual(Image.open(BytesIO(b''.join(cover.streaming_content))).size, (80, 120))
            cover.close()

    def test_books_pagination_filters_and_signed_access(self):
        page = self.client.get('/api/books/')
        self.assertEqual(page.status_code, status.HTTP_200_OK)
        self.assertEqual(page.data['count'], 48)
        self.assertEqual(len(page.data['results']), 5)
        self.assertEqual(self.client.get('/api/books/?is_signed=true').status_code, status.HTTP_401_UNAUTHORIZED)
        self.token_for('Arjun')
        signed_in_page = self.client.get('/api/books/')
        self.assertEqual(signed_in_page.data['count'], 54)
        self.assertEqual(signed_in_page.data['total_pages'], 11)
        signed = self.client.get('/api/books/?is_signed=true&page_size=100')
        self.assertEqual(signed.status_code, status.HTTP_200_OK)
        self.assertEqual(signed.data['count'], 6)
        self.assertEqual(self.client.get('/api/books/?category=Fiction&ordering=-price').status_code, status.HTTP_200_OK)
        self.client.credentials()
        self.assertEqual(self.client.get('/api/books/9/').status_code, status.HTTP_401_UNAUTHORIZED)

    def test_register_login_me_and_refresh_logout(self):
        created = self.client.post('/api/users/register/', {'username': 'new-reader', 'email': 'new@example.com', 'user_type': 'reader', 'password': 'booknest-pass-123', 'confirm_password': 'booknest-pass-123'}, format='json')
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        self.assertEqual(created.data, {'message': 'Account created!'})
        tokens = self.token_for('new-reader', 'booknest-pass-123')
        self.assertEqual(self.client.get('/api/users/me/').data['user_type'], 'reader')
        logged_out = self.client.post('/api/users/logout/', {'refresh': tokens['refresh']}, format='json')
        self.assertEqual(logged_out.status_code, status.HTTP_205_RESET_CONTENT)

    def test_cart_order_and_cod_paid_when_all_items_delivered(self):
        self.token_for('Arjun')
        added = self.client.post('/api/cart/add/', {'book': 1, 'quantity': 2}, format='json')
        self.assertEqual(added.status_code, status.HTTP_201_CREATED)
        item_id = added.data['items'][0]['id']
        self.assertEqual(self.client.patch(f'/api/cart/items/{item_id}/', {'quantity': 1}, format='json').status_code, status.HTTP_200_OK)
        order_res = self.client.post('/api/orders/create/', {
            'payment_method': 'COD',
            'address': {
                'full_name': 'Arjun Mehta',
                'phone': '9876543210',
                'address': '42 Bookworm Lane',
                'city': 'Hyderabad',
                'state': 'Telangana',
                'pincode': '500001',
            },
        }, format='json')
        self.assertEqual(order_res.status_code, status.HTTP_201_CREATED)
        order = Order.objects.get(pk=order_res.data['id'])
        self.assertEqual(order.status, 'placed')
        self.assertFalse(order.is_paid)
        line_id = order.items.get().id
        self.client.credentials()
        self.token_for('Priya')
        shipped = self.client.patch(f'/api/seller/orders/{line_id}/', {'status': 'shipped'}, format='json')
        self.assertEqual(shipped.status_code, status.HTTP_200_OK)
        delivered = self.client.patch(f'/api/seller/orders/{line_id}/', {'status': 'delivered'}, format='json')
        self.assertEqual(delivered.status_code, status.HTTP_200_OK)
        order.refresh_from_db()
        self.assertEqual(order.status, 'delivered')
        self.assertTrue(order.is_paid)

    def test_seller_ownership_and_dashboard_shape(self):
        self.token_for('Priya')
        listed = self.client.post('/api/seller/books/', {'title': 'New Title', 'author': 'Book Author', 'category': 'Fiction', 'price': '199.00', 'imageUrl': '', 'rating': 4.2, 'total_reviews': 0, 'description': 'A test listing', 'availability': 'In Stock', 'is_signed': False}, format='json')
        self.assertEqual(listed.status_code, status.HTTP_201_CREATED)
        self.assertEqual(listed.data['seller'], self.seller.id)
        dashboard = self.client.get('/api/seller/dashboard/')
        self.assertEqual(dashboard.status_code, status.HTTP_200_OK)
        self.assertEqual(len(dashboard.data['daily_sales']), 7)
        self.client.credentials()
        self.token_for('Arjun')
        self.assertEqual(self.client.patch(f"/api/seller/books/{listed.data['id']}/", {'price': '1.00'}, format='json').status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(Book.objects.get(pk=listed.data['id']).seller, self.seller)
