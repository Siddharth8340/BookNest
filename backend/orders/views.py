from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from cart.models import Cart
from .models import Order, OrderItem
from .serializers import OrderCreateSerializer, OrderSerializer


class OrderCreateView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        serializer = OrderCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        cart, _ = Cart.objects.get_or_create(user=request.user)
        cart_items = list(cart.items.select_related('book').all())

        if not cart_items:
            return Response(
                {'detail': 'Your shopping cart is empty.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        total_amount = 0
        for item in cart_items:
            if item.book.availability != 'In Stock':
                return Response({'detail': f'"{item.book.title}" is out of stock.'}, status=status.HTTP_400_BAD_REQUEST)
            total_amount += item.book.price * item.quantity

        data = serializer.validated_data
        order = Order.objects.create(
            user=request.user,
            full_name=(data.get('full_name') or request.user.get_full_name() or request.user.username).strip(),
            phone=data.get('phone', '').strip(),
            address=data['address'].strip(),
            city=data.get('city', '').strip(),
            state=data.get('state', '').strip(),
            pincode=(data.get('pincode') or data.get('postal_code', '')).strip(),
            payment_method=data['payment_method'],
            total_amount=total_amount,
            status='placed',
            is_paid=data['payment_method'] != 'COD',
        )

        for item in cart_items:
            OrderItem.objects.create(
                order=order,
                book=item.book,
                seller=item.book.seller,
                book_title=item.book.title,
                book_author=item.book.author,
                book_image=item.book.imageUrl,
                book_price=item.book.price,
                quantity=item.quantity,
                status='placed',
            )

        cart.items.all().delete()

        return Response(
            OrderSerializer(order).data,
            status=status.HTTP_201_CREATED,
        )


class OrderListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        orders = (
            Order.objects.filter(user=request.user)
            .prefetch_related('items', 'items__book')
            .order_by('-created_at')
        )
        serializer = OrderSerializer(orders, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class OrderDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        order = get_object_or_404(
            Order.objects.prefetch_related('items', 'items__book'),
            pk=pk,
        )
        if order.user != request.user and not request.user.is_staff:
            return Response(
                {'detail': 'You do not have permission to view this order.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = OrderSerializer(order)
        return Response(serializer.data, status=status.HTTP_200_OK)


class OrderCancelView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        order = get_object_or_404(Order, pk=pk, user=request.user)
        if not OrderSerializer(order).data['can_cancel']:
            return Response({'detail': 'Only placed orders can be cancelled.'}, status=status.HTTP_400_BAD_REQUEST)
        order.status = 'cancelled'
        order.save(update_fields=['status', 'updated_at'])
        order.items.update(status='cancelled')
        return Response(OrderSerializer(order).data, status=status.HTTP_200_OK)
