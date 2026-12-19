from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils.text import slugify
from django_filters import rest_framework as filters
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters as drf_filters, status
from rest_framework.generics import ListAPIView
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Book, Wishlist
from .serializers import BookSerializer, CategorySerializer, WishlistSerializer

BOOK_CATEGORIES = ('Fiction', 'Non-Fiction', 'Children', 'Comics', 'Academic')


class BookPagination(PageNumberPagination):
    page_size = 5
    page_size_query_param = 'page_size'
    max_page_size = 100

    def get_paginated_response(self, data):
        return Response({'count': self.page.paginator.count, 'total_pages': self.page.paginator.num_pages, 'next': self.get_next_link(), 'previous': self.get_previous_link(), 'results': data})


class BookFilter(filters.FilterSet):
    category = filters.CharFilter(field_name='category', lookup_expr='iexact')
    author = filters.CharFilter(field_name='author', lookup_expr='iexact')
    rating = filters.NumberFilter(field_name='rating', lookup_expr='gte')
    is_signed = filters.BooleanFilter(field_name='is_signed')

    class Meta:
        model = Book
        fields = ('category', 'author', 'rating', 'is_signed')


class BookListView(ListAPIView):
    serializer_class = BookSerializer
    permission_classes = [AllowAny]
    pagination_class = BookPagination
    filter_backends = [DjangoFilterBackend, drf_filters.SearchFilter, drf_filters.OrderingFilter]
    filterset_class = BookFilter
    search_fields = ('title', 'author')
    ordering_fields = ('price', 'rating', 'title', 'created_at')

    def get_queryset(self):
        signed_only = self.request.query_params.get('is_signed', '').lower() == 'true'
        if signed_only and not self.request.user.is_authenticated:
            return Book.objects.none()
        queryset = Book.objects.all()
        if signed_only:
            queryset = queryset.filter(is_signed=True)
        elif not self.request.user.is_authenticated:
            queryset = queryset.filter(is_signed=False)
        if self.request.query_params.get('featured', '').lower() == 'true':
            queryset = queryset.filter(rating__gte=4.8)
        if self.request.query_params.get('bestseller', '').lower() == 'true':
            queryset = queryset.filter(total_reviews__gte=800)
        return queryset

    def list(self, request, *args, **kwargs):
        if request.query_params.get('is_signed', '').lower() == 'true' and not request.user.is_authenticated:
            return Response({'detail': 'Sign in to view signed editions.'}, status=status.HTTP_401_UNAUTHORIZED)
        return super().list(request, *args, **kwargs)


class CategoryListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        counts = dict(Book.objects.values('category').annotate(book_count=Count('id')).values_list('category', 'book_count'))
        data = [
            {
                'id': index,
                'name': name,
                'slug': slugify(name),
                'description': f'Browse {name} books.',
                'icon': 'fa-book',
                'book_count': counts.get(name, 0),
            }
            for index, name in enumerate(BOOK_CATEGORIES, start=1)
        ]
        return Response(CategorySerializer(data, many=True).data)


class BookDetailView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, pk):
        book = get_object_or_404(Book, pk=pk)
        if book.is_signed and not request.user.is_authenticated:
            return Response({'detail': 'Sign in to view this signed edition.'}, status=status.HTTP_401_UNAUTHORIZED)
        data = BookSerializer(book).data
        related = Book.objects.filter(category=book.category, is_signed=False).exclude(pk=pk)[:4]
        data['related_books'] = BookSerializer(related, many=True).data
        return Response(data)


class WishlistListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(WishlistSerializer(Wishlist.objects.select_related('book').filter(user=request.user), many=True).data)

    def post(self, request):
        serializer = WishlistSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        item, created = Wishlist.objects.get_or_create(user=request.user, book=serializer.validated_data['book'])
        return Response(WishlistSerializer(item).data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class WishlistDeleteView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        item = get_object_or_404(Wishlist, pk=pk, user=request.user)
        item.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
