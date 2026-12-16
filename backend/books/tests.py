from decimal import Decimal
from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from books.models import Book, Category, Wishlist
from cart.models import Cart, CartItem
from orders.models import Order


class BookNestFullStackAPITests(APITestCase):
    def setUp(self):
        self.cat_tech = Category.objects.create(
            name='Technology & Coding',
            slug='technology-coding',
            description='Software engineering books',
            icon='fa-laptop-code',
        )
        self.cat_fiction = Category.objects.create(
            name='Fiction & Literature',
            slug='fiction-literature',
            description='Novels and stories',
            icon='fa-feather-pointed',
        )
        self.book1 = Book.objects.create(
            title='Clean Code',
            author='Robert C. Martin',
            category=self.cat_tech,
            description='Agile software craftsmanship.',
            price=Decimal('36.00'),
            stock=10,
            isbn='9780132350884',
            rating=Decimal('4.8'),
            is_featured=True,
            is_bestseller=True,
        )
        self.book2 = Book.objects.create(
            title='The Alchemist',
            author='Paulo Coelho',
            category=self.cat_fiction,
            description='Follow your dreams.',
            price=Decimal('14.50'),
            stock=5,
            isbn='9780062315007',
            rating=Decimal('4.9'),
            is_featured=False,
            is_bestseller=True,
        )
        self.user = User.objects.create_user(
            username='reader1',
            email='reader1@example.com',
            password='StrongPassword123!',
            first_name='Reader',
            last_name='One',
        )
        self.admin = User.objects.create_superuser(
            username='admin1',
            email='admin1@example.com',
            password='AdminPassword123!',
        )

    def _auth_as(self, username, password):
        res = self.client.post(
            '/api/accounts/login/',
            {'username': username, 'password': password},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        token = res.data['token']
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token}')
        return res

    def test_registration_login_profile_and_logout(self):
        # Register new user
        reg_res = self.client.post(
            '/api/accounts/register/',
            {
                'username': 'newreader',
                'email': 'newreader@example.com',
                'first_name': 'New',
                'last_name': 'Reader',
                'password': 'StrongPassword123!',
                'password2': 'StrongPassword123!',
            },
            format='json',
        )
        self.assertEqual(reg_res.status_code, status.HTTP_201_CREATED)
        self.assertIn('token', reg_res.data)

        # Duplicate email blocked
        dup_res = self.client.post(
            '/api/accounts/register/',
            {
                'username': 'anotheruser',
                'email': 'newreader@example.com',
                'password': 'StrongPassword123!',
                'password2': 'StrongPassword123!',
            },
            format='json',
        )
        self.assertEqual(dup_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Login with email
        login_res = self.client.post(
            '/api/accounts/login/',
            {'username': 'newreader@example.com', 'password': 'StrongPassword123!'},
            format='json',
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        token = login_res.data['token']
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token}')

        # Profile GET & PUT
        prof_res = self.client.get('/api/accounts/profile/')
        self.assertEqual(prof_res.status_code, status.HTTP_200_OK)
        self.assertEqual(prof_res.data['username'], 'newreader')

        upd_res = self.client.put(
            '/api/accounts/profile/',
            {'first_name': 'Updated', 'last_name': 'Reader', 'email': 'newreader@example.com'},
            format='json',
        )
        self.assertEqual(upd_res.status_code, status.HTTP_200_OK)
        self.assertEqual(upd_res.data['user']['first_name'], 'Updated')

        # Logout invalidates token
        out_res = self.client.post('/api/accounts/logout/')
        self.assertEqual(out_res.status_code, status.HTTP_200_OK)
        after_out = self.client.get('/api/accounts/profile/')
        self.assertEqual(after_out.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_books_search_filter_and_details(self):
        # List all
        res = self.client.get('/api/books/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), 2)

        # Search
        search_res = self.client.get('/api/books/?search=Clean')
        self.assertEqual(len(search_res.data), 1)
        self.assertEqual(search_res.data[0]['title'], 'Clean Code')

        # Category filter by slug
        cat_res = self.client.get('/api/books/?category=fiction-literature')
        self.assertEqual(len(cat_res.data), 1)
        self.assertEqual(cat_res.data[0]['title'], 'The Alchemist')

        # Featured filter
        feat_res = self.client.get('/api/books/?featured=true')
        self.assertEqual(len(feat_res.data), 1)

        # Detail
        detail_res = self.client.get(f'/api/books/{self.book1.id}/')
        self.assertEqual(detail_res.status_code, status.HTTP_200_OK)
        self.assertEqual(detail_res.data['isbn'], '9780132350884')

    def test_wishlist_workflow(self):
        # Unauthenticated blocked
        self.assertEqual(
            self.client.get('/api/wishlist/').status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

        self._auth_as('reader1', 'StrongPassword123!')
        add_res = self.client.post(
            '/api/wishlist/',
            {'book_id': self.book1.id},
            format='json',
        )
        self.assertEqual(add_res.status_code, status.HTTP_201_CREATED)
        wish_id = add_res.data['id']

        list_res = self.client.get('/api/wishlist/')
        self.assertEqual(len(list_res.data), 1)

        del_res = self.client.delete(f'/api/wishlist/{wish_id}/')
        self.assertEqual(del_res.status_code, status.HTTP_200_OK)
        self.assertEqual(Wishlist.objects.count(), 0)

    def test_cart_and_order_checkout_flow(self):
        self._auth_as('reader1', 'StrongPassword123!')

        # Add to cart
        add_res = self.client.post(
            '/api/cart/add/',
            {'book_id': self.book1.id, 'quantity': 2},
            format='json',
        )
        self.assertEqual(add_res.status_code, status.HTTP_200_OK)
        self.assertEqual(add_res.data['total_items'], 2)
        self.assertEqual(Decimal(add_res.data['total_price']), Decimal('72.00'))

        item_id = add_res.data['items'][0]['id']

        # Update quantity
        upd_res = self.client.put(
            f'/api/cart/update/{item_id}/',
            {'quantity': 3},
            format='json',
        )
        self.assertEqual(upd_res.status_code, status.HTTP_200_OK)
        self.assertEqual(Decimal(upd_res.data['total_price']), Decimal('108.00'))

        # Exceeding stock fails
        over_res = self.client.put(
            f'/api/cart/update/{item_id}/',
            {'quantity': 999},
            format='json',
        )
        self.assertEqual(over_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Place order
        order_res = self.client.post(
            '/api/orders/create/',
            {
                'full_name': 'Reader One',
                'email': 'reader1@example.com',
                'phone': '9876543210',
                'address': '123 Book Street',
                'city': 'Bengaluru',
                'state': 'Karnataka',
                'postal_code': '560001',
                'payment_method': 'Cash on Delivery',
            },
            format='json',
        )
        self.assertEqual(order_res.status_code, status.HTTP_201_CREATED)
        self.assertTrue(order_res.data['order_number'].startswith('BN-'))
        self.assertEqual(Decimal(order_res.data['total_amount']), Decimal('108.00'))

        # Verify stock decreased and cart cleared
        self.book1.refresh_from_db()
        self.assertEqual(self.book1.stock, 7)
        cart_after = self.client.get('/api/cart/')
        self.assertEqual(cart_after.data['total_items'], 0)

        # Verify order history
        hist_res = self.client.get('/api/orders/')
        self.assertEqual(len(hist_res.data), 1)

    def test_admin_permissions_and_crud(self):
        # Regular user forbidden
        self._auth_as('reader1', 'StrongPassword123!')
        self.assertEqual(
            self.client.get('/api/dashboard/').status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Admin allowed
        self._auth_as('admin1', 'AdminPassword123!')
        dash_res = self.client.get('/api/dashboard/')
        self.assertEqual(dash_res.status_code, status.HTTP_200_OK)
        self.assertEqual(dash_res.data['total_books'], 2)

        # Admin creates a book
        create_book = self.client.post(
            '/api/admin/books/',
            {
                'title': 'Django for APIs',
                'author': 'William S. Vincent',
                'category': self.cat_tech.id,
                'description': 'Build REST APIs with Django.',
                'price': '32.00',
                'stock': 12,
                'isbn': '9781735467221',
                'rating': '4.8',
                'is_featured': True,
                'is_bestseller': False,
            },
            format='json',
        )
        self.assertEqual(create_book.status_code, status.HTTP_201_CREATED)
        new_book_id = create_book.data['id']

        # Admin updates the book
        edit_book = self.client.put(
            f'/api/admin/books/{new_book_id}/',
            {'price': '29.99', 'stock': 15},
            format='json',
        )
        self.assertEqual(edit_book.status_code, status.HTTP_200_OK)
        self.assertEqual(edit_book.data['price'], '29.99')

        # Admin deletes the book
        del_book = self.client.delete(f'/api/admin/books/{new_book_id}/')
        self.assertEqual(del_book.status_code, status.HTTP_200_OK)

    def test_buyer_and_seller_roles_and_seller_portal(self):
        # Register Seller
        seller_reg = self.client.post(
            '/api/accounts/register/',
            {
                'username': 'seller1',
                'email': 'seller1@example.com',
                'first_name': 'Maya',
                'last_name': 'Store',
                'role': 'seller',
                'store_name': 'Maya Books',
                'password': 'StrongPassword123!',
                'password2': 'StrongPassword123!',
            },
            format='json',
        )
        self.assertEqual(seller_reg.status_code, status.HTTP_201_CREATED)
        self.assertEqual(seller_reg.data['user']['role'], 'seller')
        self.assertEqual(seller_reg.data['user']['store_name'], 'Maya Books')

        # Role mismatch on login blocked with clear 403
        mismatch = self.client.post(
            '/api/accounts/login/',
            {'username': 'seller1', 'password': 'StrongPassword123!', 'role': 'buyer'},
            format='json',
        )
        self.assertEqual(mismatch.status_code, status.HTTP_403_FORBIDDEN)

        # Matching seller login succeeds
        seller_login = self.client.post(
            '/api/accounts/login/',
            {'username': 'seller1', 'password': 'StrongPassword123!', 'role': 'seller'},
            format='json',
        )
        self.assertEqual(seller_login.status_code, status.HTTP_200_OK)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {seller_login.data['token']}")

        # Seller can create and view their own book
        add_res = self.client.post(
            '/api/seller/books/',
            {
                'title': 'Seller Special Book',
                'author': 'Maya Author',
                'category': self.cat_fiction.id,
                'description': 'Listed by seller1.',
                'price': '22.50',
                'stock': 8,
                'isbn': '9781111111111',
            },
            format='json',
        )
        self.assertEqual(add_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(add_res.data['seller_name'], 'Maya Books')
        seller_book_id = add_res.data['id']

        dash_res = self.client.get('/api/seller/dashboard/')
        self.assertEqual(dash_res.status_code, status.HTTP_200_OK)
        self.assertEqual(dash_res.data['total_books'], 1)

        # Buyer cannot access seller portal
        self._auth_as('reader1', 'StrongPassword123!')
        self.assertEqual(
            self.client.get('/api/seller/dashboard/').status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.put(
                f'/api/seller/books/{seller_book_id}/',
                {'price': '1.00'},
                format='json',
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
