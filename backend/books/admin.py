from django.contrib import admin
from .models import Book, Category, Wishlist

admin.site.register(Category)
admin.site.register(Book)
admin.site.register(Wishlist)
