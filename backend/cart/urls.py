from django.urls import path
from .views import (
    CartAddView,
    CartClearView,
    CartDetailView,
    CartRemoveView,
    CartUpdateView,
)

urlpatterns = [
    path('', CartDetailView.as_view(), name='cart-detail'),
    path('add/', CartAddView.as_view(), name='cart-add'),
    path('update/<int:pk>/', CartUpdateView.as_view(), name='cart-update'),
    path('remove/<int:pk>/', CartRemoveView.as_view(), name='cart-remove'),
    path('clear/', CartClearView.as_view(), name='cart-clear'),
    path('items/<int:pk>/', CartUpdateView.as_view(), name='cart-item-update'),
]
