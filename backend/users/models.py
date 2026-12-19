from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    USER_TYPE_CHOICES = (('reader', 'Reader'), ('seller', 'Seller'))
    user_type = models.CharField(max_length=20, choices=USER_TYPE_CHOICES, default='reader')

    def __str__(self):
        return self.username
