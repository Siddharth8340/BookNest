from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Book, Category, Wishlist
from .serializers import BookSerializer, CategorySerializer, WishlistSerializer


class CategoryListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        categories = Category.objects.all()
        serializer = CategorySerializer(categories, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class BookListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        queryset = Book.objects.select_related('category').all()

        search = (request.query_params.get('search') or '').strip()
        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(author__icontains=search)
                | Q(description__icontains=search)
                | Q(isbn__icontains=search)
                | Q(category__name__icontains=search)
            )

        category = (request.query_params.get('category') or '').strip()
        if category:
            if category.isdigit():
                queryset = queryset.filter(category_id=int(category))
            else:
                queryset = queryset.filter(category__slug=category)

        featured = request.query_params.get('featured')
        if featured and featured.lower() == 'true':
            queryset = queryset.filter(is_featured=True)

        bestseller = request.query_params.get('bestseller')
        if bestseller and bestseller.lower() == 'true':
            queryset = queryset.filter(is_bestseller=True)

        ordering = request.query_params.get('ordering')
        allowed_orderings = ['price', '-price', 'rating', '-rating', 'title', '-title', 'created_at', '-created_at']
        if ordering in allowed_orderings:
            queryset = queryset.order_by(ordering)

        serializer = BookSerializer(queryset, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class BookDetailView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, pk):
        book = get_object_or_404(Book.objects.select_related('category'), pk=pk)
        serializer = BookSerializer(book)
        related = (
            Book.objects.select_related('category')
            .filter(category=book.category)
            .exclude(pk=book.pk)[:4]
        )
        data = serializer.data
        data['related_books'] = BookSerializer(related, many=True).data
        return Response(data, status=status.HTTP_200_OK)


class WishlistListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        items = Wishlist.objects.select_related('book', 'book__category').filter(user=request.user)
        serializer = WishlistSerializer(items, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        book_id = request.data.get('book_id')
        if not book_id:
            return Response(
                {'detail': 'book_id is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        book = get_object_or_404(Book, pk=book_id)
        item, created = Wishlist.objects.get_or_create(user=request.user, book=book)
        serializer = WishlistSerializer(item)
        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class WishlistDeleteView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        item = get_object_or_404(Wishlist, pk=pk, user=request.user)
        item.delete()
        return Response(
            {'detail': 'Removed from wishlist.'},
            status=status.HTTP_200_OK,
        )
