from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from .models import UserProfile

User = get_user_model()


def get_user_role_info(user):
    profile, _ = UserProfile.objects.get_or_create(
        user=user,
        defaults={'role': 'seller' if user.user_type == 'seller' else 'buyer'},
    )
    expected = 'seller' if user.user_type == 'seller' else 'buyer'
    if profile.role != expected:
        profile.role = expected
        profile.save(update_fields=['role', 'updated_at'])
    return profile


class UserSerializer(serializers.ModelSerializer):
    orders_count = serializers.SerializerMethodField()
    wishlist_count = serializers.SerializerMethodField()
    role = serializers.SerializerMethodField()
    store_name = serializers.SerializerMethodField()
    is_seller = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'role',
            'store_name',
            'is_seller',
            'is_staff',
            'is_active',
            'date_joined',
            'orders_count',
            'wishlist_count',
        ]
        read_only_fields = ['id', 'username', 'is_staff', 'is_active', 'date_joined']

    def get_role(self, obj):
        return get_user_role_info(obj).role

    def get_store_name(self, obj):
        return get_user_role_info(obj).store_name

    def get_is_seller(self, obj):
        profile = get_user_role_info(obj)
        return profile.role == 'seller' or obj.is_staff

    def get_orders_count(self, obj):
        return obj.orders.count()

    def get_wishlist_count(self, obj):
        return obj.wishlist_items.count()


class RegisterSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(required=True)
    role = serializers.ChoiceField(
        choices=[('buyer', 'Buyer'), ('seller', 'Seller')],
        default='buyer',
        required=False,
    )
    store_name = serializers.CharField(
        max_length=150,
        required=False,
        allow_blank=True,
        default='',
    )
    password = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'},
    )
    password2 = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'},
    )

    class Meta:
        model = User
        fields = [
            'username',
            'email',
            'first_name',
            'last_name',
            'role',
            'store_name',
            'password',
            'password2',
        ]

    def validate_username(self, value):
        cleaned = value.strip()
        if User.objects.filter(username__iexact=cleaned).exists():
            raise serializers.ValidationError('This username is already taken.')
        return cleaned

    def validate_email(self, value):
        cleaned = value.strip().lower()
        if User.objects.filter(email__iexact=cleaned).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return cleaned

    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({'password2': 'Passwords do not match.'})
        validate_password(attrs['password'])
        return attrs

    def create(self, validated_data):
        validated_data.pop('password2')
        role = validated_data.pop('role', 'buyer')
        store_name = validated_data.pop('store_name', '').strip()
        password = validated_data.pop('password')
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            first_name=validated_data.get('first_name', '').strip(),
            last_name=validated_data.get('last_name', '').strip(),
            password=password,
        )
        UserProfile.objects.create(
            user=user,
            role=role,
            store_name=store_name if role == 'seller' else '',
        )
        return user


class ProfileUpdateSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(required=True)
    store_name = serializers.CharField(
        max_length=150,
        required=False,
        allow_blank=True,
    )

    class Meta:
        model = User
        fields = ['first_name', 'last_name', 'email', 'store_name']

    def validate_email(self, value):
        cleaned = value.strip().lower()
        user = self.instance
        if User.objects.filter(email__iexact=cleaned).exclude(pk=user.pk).exists():
            raise serializers.ValidationError('Another user already uses this email.')
        return cleaned

    def update(self, instance, validated_data):
        store_name = validated_data.pop('store_name', None)
        user = super().update(instance, validated_data)
        if store_name is not None:
            profile = get_user_role_info(user)
            profile.store_name = store_name.strip()
            profile.save(update_fields=['store_name', 'updated_at'])
        return user
