from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db.models import Count, DecimalField, ExpressionWrapper, F, Q, Sum
from django.db.models.functions import TruncDate
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import BasePermission, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from books.models import Book
from books.serializers import BookSerializer, SellerBookSerializer
from books.views import BookPagination
from orders.models import Order, OrderItem
from orders.serializers import OrderSerializer
from users.serializers import UserSerializer

User = get_user_model()


class IsSeller(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.user_type == 'seller')


def _items_for_seller(user):
    return OrderItem.objects.filter(seller=user)


class SellerDashboardView(APIView):
    permission_classes = [IsSeller]

    def get(self, request):
        rows = _items_for_seller(request.user).exclude(order__status='cancelled').exclude(status='cancelled')
        revenue = sum((row.book_price * row.quantity for row in rows), Decimal('0.00'))
        today = timezone.localdate()
        first_day = today - timedelta(days=6)
        daily = rows.filter(created_at__date__gte=first_day).annotate(day=TruncDate('created_at')).values('day').annotate(total=Sum(ExpressionWrapper(F('book_price') * F('quantity'), output_field=DecimalField(max_digits=12, decimal_places=2))))
        by_day = {row['day']: row['total'] or Decimal('0.00') for row in daily}
        chart = [{'date': (first_day + timedelta(days=i)).isoformat(), 'total': str(by_day.get(first_day + timedelta(days=i), Decimal('0.00')))} for i in range(7)]
        top_books = list(rows.values('book_title').annotate(units=Sum('quantity'), revenue=Sum(ExpressionWrapper(F('book_price') * F('quantity'), output_field=DecimalField(max_digits=12, decimal_places=2)))).order_by('-units')[:5])
        item_status = list(_items_for_seller(request.user).values('status').annotate(items=Sum('quantity')).order_by('status'))
        still_to_ship = Order.objects.filter(items__seller=request.user, items__status__in=['placed', 'shipped']).distinct().prefetch_related('items').order_by('-created_at')[:5]
        return Response({
            'total_books': Book.objects.filter(seller=request.user).count(),
            'pending_orders': Order.objects.filter(items__seller=request.user, items__status='placed').distinct().count(),
            'total_revenue': str(revenue),
            'units_sold': rows.aggregate(total=Sum('quantity'))['total'] or 0,
            'still_to_ship': OrderSerializer(still_to_ship, many=True).data,
            'daily_sales': chart,
            'top_books': top_books,
            'items_by_status': item_status,
        })


class SellerBookListCreateView(APIView):
    permission_classes = [IsSeller]

    def get(self, request):
        queryset = Book.objects.filter(seller=request.user)
        search = request.query_params.get('search', '').strip()
        if search:
            queryset = queryset.filter(Q(title__icontains=search) | Q(category__icontains=search) | Q(author__icontains=search))
        paginator = BookPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)
        return paginator.get_paginated_response(SellerBookSerializer(page, many=True).data)

    def post(self, request):
        serializer = SellerBookSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        book = serializer.save(seller=request.user)
        return Response(SellerBookSerializer(book).data, status=status.HTTP_201_CREATED)


class SellerBookDetailView(APIView):
    permission_classes = [IsSeller]

    def _owned(self, request, pk):
        return get_object_or_404(Book, pk=pk, seller=request.user)

    def get(self, request, pk):
        return Response(SellerBookSerializer(self._owned(request, pk)).data)

    def patch(self, request, pk):
        serializer = SellerBookSerializer(self._owned(request, pk), data=request.data, partial=True, context={'request': request})
        serializer.is_valid(raise_exception=True)
        return Response(SellerBookSerializer(serializer.save()).data)

    def put(self, request, pk):
        return self.patch(request, pk)

    def delete(self, request, pk):
        self._owned(request, pk).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class SellerOrderListView(APIView):
    permission_classes = [IsSeller]

    def get(self, request):
        orders = Order.objects.filter(items__seller=request.user).distinct().prefetch_related('items').order_by('-created_at')
        return Response(OrderSerializer(orders, many=True).data)

    def patch(self, request, pk):
        item = get_object_or_404(OrderItem, pk=pk, seller=request.user)
        next_status = request.data.get('status')
        if next_status not in dict(Order.STATUS_CHOICES):
            return Response({'detail': 'Invalid order status.'}, status=status.HTTP_400_BAD_REQUEST)
        allowed_next = {'placed': 'shipped', 'shipped': 'delivered'}
        if allowed_next.get(item.status) != next_status:
            return Response(
                {'detail': 'Order items can only move from placed to shipped, then delivered.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        item.status = next_status
        item.save(update_fields=['status', 'updated_at'])
        order = item.order
        statuses = set(order.items.values_list('status', flat=True))
        if statuses == {'delivered'}:
            order.status = 'delivered'
            if order.payment_method == 'COD': order.is_paid = True
            order.save(update_fields=['status', 'is_paid', 'updated_at'])
        elif statuses == {'cancelled'}:
            order.status = 'cancelled'
            order.save(update_fields=['status', 'updated_at'])
        else:
            order.status = 'shipped' if 'shipped' in statuses or 'delivered' in statuses else 'placed'
            order.save(update_fields=['status', 'updated_at'])
        return Response(OrderSerializer(order).data)


class DashboardStatsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        return Response({'total_books': Book.objects.count(), 'total_categories': Book.objects.values('category').distinct().count(), 'total_users': User.objects.count(), 'total_orders': Order.objects.count(), 'total_sales': str(Order.objects.exclude(status='cancelled').aggregate(total=Sum('total_amount'))['total'] or 0)})


class AdminBookListCreateView(SellerBookListCreateView):
    permission_classes = [IsAdminUser]

    def get(self, request): return Response(BookSerializer(Book.objects.all(), many=True).data)


class AdminBookDetailView(SellerBookDetailView):
    permission_classes = [IsAdminUser]

    def _owned(self, request, pk): return get_object_or_404(Book, pk=pk)


class AdminUserListView(APIView):
    permission_classes = [IsAdminUser]
    def get(self, request): return Response(UserSerializer(User.objects.all(), many=True).data)


class AdminUserDetailView(APIView):
    permission_classes = [IsAdminUser]
    def patch(self, request, pk):
        user = get_object_or_404(User, pk=pk)
        if request.data.get('user_type') in ('reader', 'seller'):
            user.user_type = request.data['user_type']; user.save(update_fields=['user_type'])
        return Response(UserSerializer(user).data)
    put = patch


class AdminOrderListView(APIView):
    permission_classes = [IsAdminUser]
    def get(self, request): return Response(OrderSerializer(Order.objects.prefetch_related('items'), many=True).data)


class AdminOrderDetailView(APIView):
    permission_classes = [IsAdminUser]
    def patch(self, request, pk):
        order = get_object_or_404(Order, pk=pk)
        if request.data.get('status') not in dict(Order.STATUS_CHOICES): return Response({'detail': 'Invalid status.'}, status=400)
        order.status = request.data['status']; order.save(update_fields=['status', 'updated_at'])
        return Response(OrderSerializer(order).data)
    put = patch


class AdminCategoryListCreateView(APIView):
    permission_classes = [IsAdminUser]
    def get(self, request):
        return Response([{'name': row['category']} for row in Book.objects.values('category').distinct()])


class AdminCategoryDetailView(APIView):
    permission_classes = [IsAdminUser]
