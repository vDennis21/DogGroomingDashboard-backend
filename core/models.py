from django.db import models
from django.utils import timezone
import os

from django.db.models import Q

class ActiveManager(models.Manager):
    """Manager that returns only records that have not been soft-deleted."""
    def get_queryset(self):
        return super().get_queryset().filter(is_deleted=False)


class SoftDeleteMixin(models.Model):
    """Abstract base class that implements soft-delete behaviour via `is_deleted`."""
    is_deleted = models.BooleanField(default=False)
    deleted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        abstract = True

    def delete(self, using=None, keep_parents=False):
        """Soft-delete the record by flagging it instead of removing it."""
        self.is_deleted = True
        self.deleted_at = timezone.now()
        self.save(update_fields=["is_deleted", "deleted_at"])
    def soft_delete_with_children(self):
        """Soft delete this object. Subclasses may override to cascade deletes."""
        self.delete()

# Create your models here.
class Customer(SoftDeleteMixin, models.Model):
    """Customer model with soft-delete. Deleting a customer will also soft-delete their pets."""
    name = models.CharField(max_length=100)
    email = models.EmailField(blank=True, null=True)
    phone = models.CharField(max_length=20)
    second_phone = models.CharField(max_length=20, blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    notes = models.TextField(blank=True, null=True)
    avatar = models.ImageField(upload_to='customer_avatars/', null=True, blank=True)
    receive_promotions = models.BooleanField(default=True)
    receive_appointment_reminders = models.BooleanField(default=True)
    receive_appointment_confirmations = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # Managers
    objects = ActiveManager()
    all_objects = models.Manager()

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['phone'], condition=Q(is_deleted=False), name='uniq_active_customer_phone'),
        ]

    def soft_delete_with_children(self):
        """Soft delete customer and cascade to all their pets."""
        for pet in self.pets.all():
            pet.soft_delete_with_children()
        super(Customer, self).delete()
    
    def __str__(self):
        return self.name

class Pet(SoftDeleteMixin, models.Model):
    SPECIES_CHOICES = [
        ('dog', 'Dog'),
        ('cat', 'Cat'),
        ('other', 'Other'),
    ]
    
    SIZE_RANGES = [
        ('5-10', '5-10 pounds'),
        ('10-20', '10-20 pounds'),
        ('20-30', '20-30 pounds'),
        ('30-40', '30-40 pounds'),
        ('40-50', '40-50 pounds'),
        ('50+', 'Over 50 pounds'),
    ]
    
    FUR_TYPES = [
        ('short', 'Short Hair'),
        ('medium', 'Medium Hair'),
        ('long', 'Long Straight Hair'),
        ('curly', 'Curly Hair'),
        ('wire', 'Wire Hair'),
        ('double', 'Double Coat'),
        ('silky', 'Silky Hair'),
        ('smooth', 'Smooth Hair'),
    ]
    
    owner = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name='pets')
    name = models.CharField(max_length=100)
    species = models.CharField(max_length=10, choices=SPECIES_CHOICES, default='dog')
    breed = models.CharField(max_length=100)
    breed_uncertain = models.BooleanField(default=False, help_text="Check if customer is unsure about the breed")
    size_range = models.CharField(max_length=10, choices=SIZE_RANGES, blank=True, null=True)
    fur_types = models.CharField(max_length=255, blank=True, null=True, help_text="Comma-separated list of fur types")
    hair_color = models.CharField(max_length=100, blank=True, null=True)
    avatar = models.ImageField(upload_to='pet_avatars/', null=True, blank=True)
    extra_notes = models.TextField(blank=True, null=True, help_text="Additional grooming notes for this pet")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # Managers
    objects = ActiveManager()
    all_objects = models.Manager()
    
    def __str__(self):
        return f"{self.name} ({self.owner.name}'s {self.get_species_display()})"

class Visit(models.Model):
    customer = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name='visits')
    pet = models.ForeignKey(Pet, on_delete=models.CASCADE, related_name='visits')
    date = models.DateTimeField(default=timezone.now)
    notes = models.TextField(blank=True, null=True)
    
    def __str__(self):
        return f"{self.customer.name}'s visit on {self.date.strftime('%b %d, %Y')}"

class GroomingRecord(models.Model):
    pet = models.ForeignKey(Pet, on_delete=models.CASCADE, related_name='grooming_records')
    visit = models.OneToOneField(Visit, on_delete=models.CASCADE, related_name='grooming_record')
    groomer_notes = models.TextField(blank=True, null=True, help_text="Notes about the grooming session")
    coat_condition = models.CharField(max_length=100, blank=True, null=True)
    skin_condition = models.CharField(max_length=100, blank=True, null=True)
    special_handling = models.TextField(blank=True, null=True, help_text="Any special handling requirements")
    products_used = models.TextField(blank=True, null=True, help_text="Products used during grooming")
    extra_notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"Grooming for {self.pet.name} on {self.visit.date.strftime('%b %d, %Y')}"
    
    def has_photos(self):
        return self.grooming_photos.exists()
    
    def get_random_photo(self):
        if self.has_photos():
            return self.grooming_photos.order_by('?').first()
        return None

class GroomingPhoto(models.Model):
    grooming_record = models.ForeignKey(GroomingRecord, on_delete=models.CASCADE, related_name='grooming_photos')
    photo = models.ImageField(upload_to='grooming_photos/')
    caption = models.CharField(max_length=255, blank=True, null=True)
    is_before = models.BooleanField(default=False, help_text="Is this a before photo?")
    is_after = models.BooleanField(default=False, help_text="Is this an after photo?")
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        photo_type = ""
        if self.is_before:
            photo_type = "Before"
        elif self.is_after:
            photo_type = "After"
        else:
            photo_type = "During"
            
        return f"{photo_type} photo for {self.grooming_record.pet.name}'s grooming on {self.grooming_record.visit.date.strftime('%b %d, %Y')}"
    
    def filename(self):
        return os.path.basename(self.photo.name)

class GroomingService(models.Model):
    name = models.CharField(max_length=100, unique=True, help_text="Service name (e.g. 'Bath', 'Full Grooming')")
    description = models.TextField(blank=True, null=True, help_text="Description of the service")
    display_order = models.IntegerField(default=0, help_text="Order to display the service in the table")
    is_active = models.BooleanField(default=True, help_text="Whether this service is active and should be displayed")
    is_hidden = models.BooleanField(default=False, help_text="Whether this service column is hidden in the pricing table")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return self.name
    
    class Meta:
        ordering = ['display_order', 'name']
        verbose_name = 'Grooming Service'
        verbose_name_plural = 'Grooming Services'

class GroomingPrice(SoftDeleteMixin, models.Model):
    breed = models.CharField(max_length=100)
    species = models.CharField(max_length=10, choices=Pet.SPECIES_CHOICES, default='dog')
    # Average size range for this breed (e.g. XS, S, M, L, XL)
    size_range = models.CharField(max_length=10, blank=True, null=True)
    breed_image = models.ImageField(upload_to='breed_images/', null=True, blank=True, help_text="Image of the breed")
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # Managers
    objects = ActiveManager()
    all_objects = models.Manager()
    
    # Legacy fields - kept for backward compatibility
    bath_price = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True, help_text="Price for bath only")
    bath_trim_price = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True, help_text="Price for bath and trim")
    furminator_price = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True, help_text="Price for furminator treatment")
    full_grooming_price = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True, help_text="Price for full grooming service")
    
    # Comma-separated list of fur types typical for this breed
    fur_type = models.CharField(max_length=255, blank=True, null=True, help_text="Comma-separated list of fur types")
    
    def __str__(self):
        return f"{self.breed} ({self.get_species_display()})"
    
    class Meta:
        ordering = ['species', 'breed']
        verbose_name = 'Grooming Price'
        verbose_name_plural = 'Grooming Prices'
        constraints = [
            models.UniqueConstraint(fields=['breed', 'species'], condition=Q(is_deleted=False), name='uniq_active_breed_species'),
        ]

class ServicePrice(models.Model):
    grooming_price = models.ForeignKey(GroomingPrice, on_delete=models.CASCADE, related_name='service_prices')
    service = models.ForeignKey(GroomingService, on_delete=models.CASCADE, related_name='breed_prices')
    price = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    
    def __str__(self):
        return f"{self.grooming_price.breed} - {self.service.name}: ${self.price if self.price else 'N/A'}"
    
    class Meta:
        unique_together = ['grooming_price', 'service']
        verbose_name = 'Service Price'
        verbose_name_plural = 'Service Prices'

# --------------------------------------------------
# Signal handlers to clean up avatar images
# --------------------------------------------------
from django.db.models.signals import post_delete
from django.dispatch import receiver

@receiver(post_delete, sender=Customer)
def delete_customer_avatar(sender, instance, **kwargs):
    """Remove the avatar file from storage when a Customer is deleted."""
    if instance.avatar:
        instance.avatar.delete(False)

@receiver(post_delete, sender=Pet)
def delete_pet_avatar(sender, instance, **kwargs):
    """Remove the avatar file from storage when a Pet is deleted."""
    if instance.avatar:
        instance.avatar.delete(False)
