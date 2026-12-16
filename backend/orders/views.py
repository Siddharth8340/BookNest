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
            if item.quantity > item.book.stock:
                return Response(
                    {
                        'detail': (
                            f'Insufficient stock for "{item.book.title}". '
                            f'Only {item.book.stock} left.'
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )
            total_amount += item.book.price * item.quantity

        data = serializer.validated_data
        order = Order.objects.create(
            user=request.user,
            full_name=data['full_name'].strip(),
            email=data['email'].strip(),
            phone=data['phone'].strip(),
            address=data['address'].strip(),
            city=data['city'].strip(),
            state=data['state'].strip(),
            postal_code=data['postal_code'].strip(),
            payment_method=data['payment_method'],
            total_amount=total_amount,
            status='Confirmed' if data['payment_method'] != 'Cash on Delivery' else 'Pending',
        )

        for item in cart_items:
            OrderItem.objects.create(
                order=order,
                book=item.book,
                book_title=item.book.title,
                quantity=item.quantity,
                price=item.book.price,
            )
            item.book.stock -= item.quantity
            item.book.save(update_fields=['stock', 'updated_at'])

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
