from django.urls import path
from .views import (
    AdminBookDetailView,
    AdminBookListCreateView,
    AdminCategoryDetailView,
    AdminCategoryListCreateView,
    AdminOrderDetailView,
    AdminOrderListView,
    AdminUserDetailView,
    AdminUserListView,
    DashboardStatsView,
    SellerBookDetailView,
    SellerBookListCreateView,
    SellerDashboardView,
    SellerOrderListView,
)

urlpatterns = [
    path('dashboard/', DashboardStatsView.as_view(), name='admin-dashboard'),
    path('admin/books/', AdminBookListCreateView.as_view(), name='admin-book-list'),
    path('admin/books/<int:pk>/', AdminBookDetailView.as_view(), name='admin-book-detail'),
    path('admin/categories/', AdminCategoryListCreateView.as_view(), name='admin-category-list'),
    path('admin/categories/<int:pk>/', AdminCategoryDetailView.as_view(), name='admin-category-detail'),
    path('admin/users/', AdminUserListView.as_view(), name='admin-user-list'),
    path('admin/users/<int:pk>/', AdminUserDetailView.as_view(), name='admin-user-detail'),
    path('admin/orders/', AdminOrderListView.as_view(), name='admin-order-list'),
    path('admin/orders/<int:pk>/', AdminOrderDetailView.as_view(), name='admin-order-detail'),
    # Seller routes
    path('seller/dashboard/', SellerDashboardView.as_view(), name='seller-dashboard'),
    path('seller/books/', SellerBookListCreateView.as_view(), name='seller-book-list'),
    path('seller/books/<int:pk>/', SellerBookDetailView.as_view(), name='seller-book-detail'),
    path('seller/orders/', SellerOrderListView.as_view(), name='seller-order-list'),
    path('seller/orders/<int:pk>/', SellerOrderListView.as_view(), name='seller-order-detail'),
]
