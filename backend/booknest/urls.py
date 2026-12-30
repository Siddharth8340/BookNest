from django.conf import settings
from django.http import FileResponse, Http404
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def api_health_check(request):
    return JsonResponse({'status': 'ok', 'service': 'BookNest API'})


def book_cover(request, key):
    try:
        photo = (settings.MEDIA_ROOT / 'covers' / f'{key}.jpg').open('rb')
    except FileNotFoundError:
        raise Http404
    return FileResponse(photo, content_type='image/jpeg')


urlpatterns = [
    path('api/covers/<uuid:key>.jpg', book_cover, name='book-cover'),
    path('', api_health_check, name='api-root'),
    path('admin/', admin.site.urls),
    path('api/health/', api_health_check, name='api-health'),
    path('api/accounts/', include('accounts.urls')),
    path('api/users/', include('users.urls')),
    path('api/', include('books.urls')),
    path('api/cart/', include('cart.urls')),
    path('api/orders/', include('orders.urls')),
    path('api/', include('dashboard.urls')),
]
