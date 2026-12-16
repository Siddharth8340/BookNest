from rest_framework import serializers
from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    subtotal = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    book_cover = serializers.CharField(source='book.cover_image', read_only=True, default='')
    book_author = serializers.CharField(source='book.author', read_only=True, default='')

    class Meta:
        model = OrderItem
        fields = [
            'id',
            'book',
            'book_title',
            'book_author',
            'book_cover',
            'quantity',
            'price',
            'subtotal',
        ]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = Order
        fields = [
            'id',
            'order_number',
            'username',
            'full_name',
            'email',
            'phone',
            'address',
            'city',
            'state',
            'postal_code',
            'payment_method',
            'total_amount',
            'status',
            'items',
            'created_at',
            'updated_at',
        ]


class OrderCreateSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    phone = serializers.CharField(max_length=25)
    address = serializers.CharField()
    city = serializers.CharField(max_length=100)
    state = serializers.CharField(max_length=100)
    postal_code = serializers.CharField(max_length=20)
    payment_method = serializers.ChoiceField(
        choices=[choice[0] for choice in Order.PAYMENT_CHOICES],
        default='Cash on Delivery',
    )

    def validate_phone(self, value):
        cleaned = value.strip()
        if len(cleaned) < 7:
            raise serializers.ValidationError('Please enter a valid phone number.')
        return cleaned
