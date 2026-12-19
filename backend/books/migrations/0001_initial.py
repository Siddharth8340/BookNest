import django.core.validators
from decimal import Decimal
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True
    dependencies = []
    operations = [migrations.CreateModel(name='Book', fields=[
        ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
        ('title', models.CharField(max_length=255)), ('author', models.CharField(max_length=180)),
        ('category', models.CharField(max_length=50)),
        ('price', models.DecimalField(decimal_places=2, max_digits=8, validators=[django.core.validators.MinValueValidator(Decimal('0.01'))])),
        ('imageUrl', models.CharField(blank=True, max_length=500)), ('rating', models.FloatField(default=4.5)),
        ('total_reviews', models.PositiveIntegerField(default=0)), ('description', models.TextField(blank=True)),
        ('availability', models.CharField(choices=[('In Stock', 'In Stock'), ('Out of Stock', 'Out of Stock')], default='In Stock', max_length=20)),
        ('created_at', models.DateTimeField(auto_now_add=True)), ('updated_at', models.DateTimeField(auto_now=True)),
    ], options={'ordering': ['id']})]
