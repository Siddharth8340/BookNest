from decimal import Decimal
from django.contrib.auth.models import User
from django.db.models import Sum
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import BasePermission, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.serializers import UserSerializer, get_user_role_info
from books.models import Book, Category
from books.serializers import BookSerializer, CategorySerializer
from orders.models import Order, OrderItem
from orders.serializers import OrderSerializer


class IsSellerOrAdmin(BasePermission):
    """Allow access to sellers and administrators."""

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_staff:
            return True
        return get_user_role_info(request.user).role == 'seller'


class DashboardStatsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        total_books = Book.objects.count()
        total_categories = Category.objects.count()
        total_users = User.objects.count()
        total_orders = Order.objects.count()
        sales_agg = (
            Order.objects.exclude(status='Cancelled').aggregate(total=Sum('total_amount'))
        )
        total_sales = sales_agg['total'] or Decimal('0.00')
        low_stock_books = Book.objects.filter(stock__lte=5).count()
        recent_orders = (
            Order.objects.prefetch_related('items', 'items__book')
            .order_by('-created_at')[:8]
        )

        return Response(
            {
                'total_books': total_books,
                'total_categories': total_categories,
                'total_users': total_users,
                'total_orders': total_orders,
                'total_sales': str(total_sales),
                'low_stock_books': low_stock_books,
                'recent_orders': OrderSerializer(recent_orders, many=True).data,
            },
            status=status.HTTP_200_OK,
        )


class AdminBookListCreateView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        books = Book.objects.select_related('category', 'seller').order_by('-created_at')
        serializer = BookSerializer(books, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = BookSerializer(data=request.data)
        if serializer.is_valid():
            book = serializer.save(seller=request.user)
            return Response(BookSerializer(book).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AdminBookDetailView(APIView):
    permission_classes = [IsAdminUser]

    def put(self, request, pk):
        book = get_object_or_404(Book, pk=pk)
        serializer = BookSerializer(book, data=request.data, partial=True)
        if serializer.is_valid():
            updated = serializer.save()
            return Response(BookSerializer(updated).data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        book = get_object_or_404(Book, pk=pk)
        book.delete()
        return Response({'detail': 'Book deleted successfully.'}, status=status.HTTP_200_OK)


class AdminCategoryListCreateView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        categories = Category.objects.all()
        serializer = CategorySerializer(categories, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = CategorySerializer(data=request.data)
        if serializer.is_valid():
            category = serializer.save()
            return Response(
                CategorySerializer(category).data,
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AdminCategoryDetailView(APIView):
    permission_classes = [IsAdminUser]

    def put(self, request, pk):
        category = get_object_or_404(Category, pk=pk)
        serializer = CategorySerializer(category, data=request.data, partial=True)
        if serializer.is_valid():
            updated = serializer.save()
            return Response(CategorySerializer(updated).data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        category = get_object_or_404(Category, pk=pk)
        if category.books.exists():
            return Response(
                {
                    'detail': (
                        'Cannot delete a category that still has books. '
                        'Reassign or delete those books first.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        category.delete()
        return Response(
            {'detail': 'Category deleted successfully.'},
            status=status.HTTP_200_OK,
        )


class AdminUserListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        users = User.objects.select_related('profile').order_by('-date_joined')
        serializer = UserSerializer(users, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class AdminUserDetailView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, pk):
        target_user = get_object_or_404(User, pk=pk)
        if target_user == request.user:
            return Response(
                {'detail': 'You cannot modify your own active or admin status.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if 'is_active' in request.data:
            target_user.is_active = bool(request.data['is_active'])
        if 'is_staff' in request.data:
            target_user.is_staff = bool(request.data['is_staff'])
        target_user.save()

        if 'role' in request.data and request.data['role'] in ('buyer', 'seller'):
            profile = get_user_role_info(target_user)
            profile.role = request.data['role']
            profile.save(update_fields=['role', 'updated_at'])

        return Response(UserSerializer(target_user).data, status=status.HTTP_200_OK)

    def put(self, request, pk):
        return self.patch(request, pk)


class AdminOrderListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        orders = (
            Order.objects.prefetch_related('items', 'items__book')
            .order_by('-created_at')
        )
        serializer = OrderSerializer(orders, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class AdminOrderDetailView(APIView):
    permission_classes = [IsAdminUser]

    def put(self, request, pk):
        order = get_object_or_404(Order, pk=pk)
        new_status = request.data.get('status')
        valid_statuses = [choice[0] for choice in Order.STATUS_CHOICES]
        if new_status not in valid_statuses:
            return Response(
                {'detail': f'Invalid status. Choose from: {", ".join(valid_statuses)}'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        order.status = new_status
        order.save(update_fields=['status', 'updated_at'])
        return Response(OrderSerializer(order).data, status=status.HTTP_200_OK)

    def patch(self, request, pk):
        return self.put(request, pk)


# --- Seller Portal Views ---


class SellerDashboardView(APIView):
    permission_classes = [IsSellerOrAdmin]

    def get(self, request):
        my_books = Book.objects.filter(seller=request.user)
        total_books = my_books.count()
        total_stock = my_books.aggregate(total=Sum('stock'))['total'] or 0
        low_stock_books = my_books.filter(stock__lte=5).count()

        sold_items = OrderItem.objects.filter(book__seller=request.user).exclude(
            order__status='Cancelled'
        )
        units_sold = sold_items.aggregate(total=Sum('quantity'))['total'] or 0
        total_revenue = sum(
            (item.price * item.quantity for item in sold_items),
            Decimal('0.00'),
        )

        recent_orders = (
            Order.objects.filter(items__book__seller=request.user)
            .distinct()
            .prefetch_related('items', 'items__book')
            .order_by('-created_at')[:8]
        )

        return Response(
            {
                'total_books': total_books,
                'total_stock': total_stock,
                'low_stock_books': low_stock_books,
                'units_sold': units_sold,
                'total_revenue': str(total_revenue),
                'recent_orders': OrderSerializer(recent_orders, many=True).data,
            },
            status=status.HTTP_200_OK,
        )


class SellerBookListCreateView(APIView):
    permission_classes = [IsSellerOrAdmin]

    def get(self, request):
        books = (
            Book.objects.select_related('category', 'seller')
            .filter(seller=request.user)
            .order_by('-created_at')
        )
        serializer = BookSerializer(books, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = BookSerializer(data=request.data)
        if serializer.is_valid():
            book = serializer.save(seller=request.user)
            return Response(BookSerializer(book).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class SellerBookDetailView(APIView):
    permission_classes = [IsSellerOrAdmin]

    def _get_owned_book(self, request, pk):
        book = get_object_or_404(Book, pk=pk)
        if book.seller != request.user and not request.user.is_staff:
            return None
        return book

    def put(self, request, pk):
        book = self._get_owned_book(request, pk)
        if book is None:
            return Response(
                {'detail': 'You can only edit books that you listed.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = BookSerializer(book, data=request.data, partial=True)
        if serializer.is_valid():
            updated = serializer.save()
            return Response(BookSerializer(updated).data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        book = self._get_owned_book(request, pk)
        if book is None:
            return Response(
                {'detail': 'You can only delete books that you listed.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        book.delete()
        return Response({'detail': 'Book deleted successfully.'}, status=status.HTTP_200_OK)


class SellerOrderListView(APIView):
    permission_classes = [IsSellerOrAdmin]

    def get(self, request):
        orders = (
            Order.objects.filter(items__book__seller=request.user)
            .distinct()
            .prefetch_related('items', 'items__book')
            .order_by('-created_at')
        )
        serializer = OrderSerializer(orders, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request, pk):
        order = get_object_or_404(
            Order.objects.filter(items__book__seller=request.user).distinct(),
            pk=pk,
        )
        new_status = request.data.get('status')
        valid_statuses = [choice[0] for choice in Order.STATUS_CHOICES]
        if new_status not in valid_statuses:
            return Response(
                {'detail': f'Invalid status. Choose from: {", ".join(valid_statuses)}'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        order.status = new_status
        order.save(update_fields=['status', 'updated_at'])
        return Response(OrderSerializer(order).data, status=status.HTTP_200_OK)
