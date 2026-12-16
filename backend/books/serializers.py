from rest_framework import serializers
from .models import Book, Category, Wishlist


class CategorySerializer(serializers.ModelSerializer):
    book_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = [
            'id',
            'name',
            'slug',
            'description',
            'icon',
            'book_count',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'slug', 'created_at', 'updated_at']

    def get_book_count(self, obj):
        return obj.books.count()


class BookSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    category_slug = serializers.CharField(source='category.slug', read_only=True)
    seller_name = serializers.SerializerMethodField()

    class Meta:
        model = Book
        fields = [
            'id',
            'title',
            'author',
            'category',
            'category_name',
            'category_slug',
            'seller',
            'seller_name',
            'description',
            'price',
            'stock',
            'isbn',
            'publisher',
            'published_year',
            'pages',
            'language',
            'cover_image',
            'rating',
            'is_featured',
            'is_bestseller',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'seller', 'seller_name', 'created_at', 'updated_at']

    def get_seller_name(self, obj):
        if not obj.seller:
            return 'BookNest Official'
        profile = getattr(obj.seller, 'profile', None)
        if profile and profile.store_name:
            return profile.store_name
        return obj.seller.username


class WishlistSerializer(serializers.ModelSerializer):
    book = BookSerializer(read_only=True)
    book_id = serializers.PrimaryKeyRelatedField(
        queryset=Book.objects.all(),
        source='book',
        write_only=True,
    )

    class Meta:
        model = Wishlist
        fields = ['id', 'book', 'book_id', 'created_at']
        read_only_fields = ['id', 'created_at']
