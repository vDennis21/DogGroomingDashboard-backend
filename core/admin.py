from django.contrib import admin
from .models import Customer, Pet, Visit, GroomingPrice, ServicePrice, GroomingService, GroomingRecord, GroomingPhoto

# Register your models here.
@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    # Include deletion flags in list and allow filtering
    list_display = ('name', 'email', 'phone', 'is_deleted', 'deleted_at', 'created_at')
    search_fields = ('name', 'email', 'phone')
    list_filter = ('is_deleted', 'created_at')

    def get_queryset(self, request):
        # Use unrestricted manager so admin sees everything
        return Customer.all_objects.all()

@admin.register(Pet)
class PetAdmin(admin.ModelAdmin):
    list_display = ('name', 'owner', 'species', 'breed', 'is_deleted', 'deleted_at', 'created_at')
    list_filter = ('is_deleted', 'species')
    search_fields = ('name', 'breed', 'owner__name')

    def get_queryset(self, request):
        return Pet.all_objects.all()

@admin.register(Visit)
class VisitAdmin(admin.ModelAdmin):
    list_display = ('customer', 'pet', 'date')
    list_filter = ('date',)
    search_fields = ('customer__name', 'pet__name', 'notes')

class ServicePriceInline(admin.TabularInline):
    model = ServicePrice
    extra = 1

@admin.register(GroomingPrice)
class GroomingPriceAdmin(admin.ModelAdmin):
    list_display = (
        'breed', 'species', 'bath_price', 'bath_trim_price', 'furminator_price',
        'full_grooming_price', 'is_deleted', 'deleted_at', 'created_at'
    )
    list_filter = ('is_deleted', 'species')
    search_fields = ('breed',)
    inlines = [ServicePriceInline]

    def get_queryset(self, request):
        return GroomingPrice.all_objects.all()

@admin.register(GroomingService)
class GroomingServiceAdmin(admin.ModelAdmin):
    list_display = ('name', 'display_order', 'is_active', 'is_hidden')
    list_filter = ('is_active', 'is_hidden')
    search_fields = ('name', 'description')
    ordering = ('display_order', 'name')

class GroomingPhotoInline(admin.TabularInline):
    model = GroomingPhoto
    extra = 1

@admin.register(GroomingRecord)
class GroomingRecordAdmin(admin.ModelAdmin):
    list_display = ('pet', 'visit', 'created_at')
    list_filter = ('created_at',)
    search_fields = ('pet__name', 'groomer_notes')
    inlines = [GroomingPhotoInline]
