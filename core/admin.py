from django.contrib import admin
from .models import Customer, Pet, Visit

# Register your models here.
@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = ('name', 'email', 'phone', 'created_at')
    search_fields = ('name', 'email', 'phone')
    list_filter = ('created_at',)

@admin.register(Pet)
class PetAdmin(admin.ModelAdmin):
    list_display = ('name', 'owner', 'species', 'breed')
    list_filter = ('species',)
    search_fields = ('name', 'breed', 'owner__name')

@admin.register(Visit)
class VisitAdmin(admin.ModelAdmin):
    list_display = ('customer', 'pet', 'date')
    list_filter = ('date',)
    search_fields = ('customer__name', 'pet__name', 'notes')
