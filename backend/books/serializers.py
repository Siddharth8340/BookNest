from io import BytesIO
from uuid import uuid4
from django.conf import settings
from django.urls import reverse
from PIL import Image, ImageOps
from django.utils.text import slugify
from rest_framework import serializers
from .models import Book, Wishlist


class BookSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category', read_only=True)
    category_slug = serializers.SerializerMethodField()
    cover_image = serializers.CharField(source='imageUrl', read_only=True)
    stock = serializers.SerializerMethodField()
    seller_name = serializers.CharField(source='seller.username', read_only=True, default='')
    is_bestseller = serializers.SerializerMethodField()
    is_featured = serializers.SerializerMethodField()

    class Meta:
        model = Book
        fields = ('id', 'title', 'author', 'category', 'category_name', 'category_slug', 'price', 'imageUrl', 'cover_image', 'rating', 'total_reviews', 'description', 'availability', 'stock', 'is_signed', 'seller', 'seller_name', 'is_featured', 'is_bestseller', 'created_at', 'updated_at')
        read_only_fields = ('id', 'seller', 'seller_name', 'created_at', 'updated_at')

    def to_internal_value(self, data):
        normalized = data.copy()
        if 'imageUrl' not in normalized and 'image_url' not in self.fields:
            for alias in ('image_url', 'cover_image'):
                if alias in normalized:
                    normalized['imageUrl'] = normalized[alias]
                    break
        if 'availability' not in normalized and 'stock' in normalized:
            normalized['availability'] = 'In Stock' if int(normalized['stock'] or 0) > 0 else 'Out of Stock'
        normalized.pop('stock', None)
        normalized.pop('is_featured', None)
        normalized.pop('is_bestseller', None)
        if 'image_url' not in self.fields:
            normalized.pop('image_url', None)
        normalized.pop('cover_image', None)
        return super().to_internal_value(normalized)

    def get_category_slug(self, obj):
        return slugify(obj.category)

    def get_stock(self, obj):
        return 10 if obj.availability == 'In Stock' else 0

    def get_is_bestseller(self, obj):
        return obj.rating >= 4.7

    def get_is_featured(self, obj):
        return obj.rating >= 4.8


class SellerBookSerializer(BookSerializer):
    cover_file = serializers.FileField(write_only=True, required=False)

    def validate_cover_file(self, upload):
        if upload.size > 5 * 1024 * 1024:
            raise serializers.ValidationError('Choose a cover under 5 MB.')
        try:
            with Image.open(upload, formats=['JPEG', 'PNG', 'WEBP']) as image:
                if image.width * image.height > 20000000:
                    raise serializers.ValidationError('Choose a cover under 20 megapixels.')
                image.thumbnail((1000, 1500))
                output = BytesIO()
                ImageOps.exif_transpose(image).convert('RGB').save(output, 'JPEG', quality=90)
                return output.getvalue()
        except (OSError, ValueError, Image.DecompressionBombError):
            raise serializers.ValidationError('Choose a valid JPEG, PNG or WebP cover.')

    def save(self, **kwargs):
        photo = self.validated_data.pop('cover_file', None)
        if photo is None:
            return super().save(**kwargs)
        key = uuid4()
        path = settings.MEDIA_ROOT / 'covers' / f'{key}.jpg'
        path.parent.mkdir(parents=True, exist_ok=True)
        url = reverse('book-cover', args=[key])
        kwargs['imageUrl'] = self.context['request'].build_absolute_uri(url)
        try:
            path.write_bytes(photo)
            return super().save(**kwargs)
        except Exception:
            path.unlink(missing_ok=True)
            raise

    image_url = serializers.CharField(source='imageUrl', required=False, allow_blank=True)

    class Meta(BookSerializer.Meta):
        fields = tuple('image_url' if field == 'imageUrl' else field for field in BookSerializer.Meta.fields) + ('cover_file',)

    def to_internal_value(self, data):
        normalized = data.dict() if hasattr(data, 'dict') else data.copy()
        if 'image_url' not in normalized and 'cover_image' in normalized:
            normalized['image_url'] = normalized.pop('cover_image')
        if 'image_url' not in normalized and 'imageUrl' in normalized:
            normalized['image_url'] = normalized.pop('imageUrl')
        if 'availability' not in normalized and 'stock' in normalized:
            normalized['availability'] = 'In Stock' if int(normalized['stock'] or 0) > 0 else 'Out of Stock'
        normalized.pop('stock', None)
        normalized.pop('is_featured', None)
        normalized.pop('is_bestseller', None)
        normalized.pop('cover_image', None)
        return super().to_internal_value(normalized)


class CategorySerializer(serializers.Serializer):
    id = serializers.IntegerField()
    name = serializers.CharField()
    slug = serializers.CharField()
    description = serializers.CharField(allow_blank=True)
    icon = serializers.CharField()
    book_count = serializers.IntegerField()


class WishlistSerializer(serializers.ModelSerializer):
    book = BookSerializer(read_only=True)
    book_id = serializers.PrimaryKeyRelatedField(queryset=Book.objects.all(), source='book', write_only=True)

    class Meta:
        model = Wishlist
        fields = ('id', 'book', 'book_id', 'created_at')
