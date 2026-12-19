from rest_framework import serializers
from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    price = serializers.DecimalField(source='book_price', max_digits=10, decimal_places=2, read_only=True)
    subtotal = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    book_cover = serializers.CharField(source='book_image', read_only=True)
    seller_id = serializers.IntegerField(source='seller.id', read_only=True, allow_null=True)

    class Meta:
        model = OrderItem
        fields = ('id', 'book', 'seller', 'seller_id', 'book_title', 'book_author', 'book_image', 'book_cover', 'book_price', 'price', 'quantity', 'status', 'subtotal')


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    postal_code = serializers.CharField(source='pincode', read_only=True)
    can_cancel = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = ('id', 'order_number', 'username', 'full_name', 'email', 'phone', 'address', 'city', 'state', 'pincode', 'postal_code', 'payment_method', 'total_amount', 'status', 'is_paid', 'can_cancel', 'items', 'created_at', 'updated_at')

    def get_can_cancel(self, obj):
        return obj.status == 'placed' and all(item.status == 'placed' for item in obj.items.all())


class OrderCreateSerializer(serializers.Serializer):
    payment_method = serializers.ChoiceField(choices=[choice[0] for choice in Order.PAYMENT_CHOICES], default='COD')
    address = serializers.JSONField()
    full_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    phone = serializers.CharField(max_length=25, required=False, allow_blank=True)
    city = serializers.CharField(max_length=100, required=False, allow_blank=True)
    state = serializers.CharField(max_length=100, required=False, allow_blank=True)
    pincode = serializers.CharField(max_length=20, required=False, allow_blank=True)
    postal_code = serializers.CharField(max_length=20, required=False, allow_blank=True)
    email = serializers.EmailField(required=False, allow_blank=True)

    def validate_payment_method(self, value):
        return {'Cash on Delivery': 'COD', 'Simulated Card Payment': 'CARD', 'Simulated UPI': 'UPI'}.get(value, value)

    def validate_address(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError('Send address details as an object.')
        required = ('full_name', 'phone', 'address', 'city', 'state', 'pincode')
        missing = [name for name in required if not str(value.get(name, '')).strip()]
        if missing:
            raise serializers.ValidationError({name: 'This field is required.' for name in missing})
        return {key: str(item).strip() for key, item in value.items()}

    def validate(self, attrs):
        address = attrs['address']
        if isinstance(address, dict):
            for key in ('full_name', 'phone', 'city', 'state', 'pincode'):
                if address.get(key): attrs[key] = address[key]
            attrs['address'] = address['address']
        return attrs

    def validate_phone(self, value):
        if value and len(value.strip()) < 7:
            raise serializers.ValidationError('Please enter a valid phone number.')
        return value.strip()
