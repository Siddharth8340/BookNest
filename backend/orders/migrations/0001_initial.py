import django.db.models.deletion
import uuid
from decimal import Decimal
from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True
    dependencies = [migrations.swappable_dependency(settings.AUTH_USER_MODEL)]
    operations = [migrations.CreateModel(name='Order', fields=[
        ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
        ('order_number', models.CharField(editable=False, max_length=30, unique=True)),
        ('payment_method', models.CharField(choices=[('COD', 'Cash on Delivery'), ('CARD', 'Card'), ('UPI', 'UPI')], default='COD', max_length=10)),
        ('full_name', models.CharField(blank=True, default='', max_length=150)), ('phone', models.CharField(blank=True, default='', max_length=25)),
        ('address', models.TextField(blank=True, default='')), ('city', models.CharField(blank=True, default='', max_length=100)),
        ('state', models.CharField(blank=True, default='', max_length=100)), ('pincode', models.CharField(blank=True, default='', max_length=20)),
        ('total_amount', models.DecimalField(decimal_places=2, max_digits=10, validators=[MinValueValidator(Decimal('0.00'))])),
        ('status', models.CharField(choices=[('placed', 'Placed'), ('shipped', 'Shipped'), ('delivered', 'Delivered'), ('cancelled', 'Cancelled')], default='placed', max_length=20)),
        ('is_paid', models.BooleanField(default=False)), ('created_at', models.DateTimeField(auto_now_add=True)), ('updated_at', models.DateTimeField(auto_now=True)),
        ('user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='orders', to=settings.AUTH_USER_MODEL)),
    ], options={'ordering': ['-created_at']})]
