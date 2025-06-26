import os
import django
from datetime import datetime, timedelta

# Set up Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'grooming_system.settings')
django.setup()

# Import models
from core.models import Customer, Pet, Visit
from django.utils import timezone

# Clear existing data (optional)
Customer.objects.all().delete()

# Create sample customers
print("Creating sample customers...")
john = Customer.objects.create(
    name="John Smith",
    email="john@example.com",
    phone="(555) 123-4567"
)

jane = Customer.objects.create(
    name="Jane Smith",
    email="jane@example.com",
    phone="(555) 987-6543"
)

michael = Customer.objects.create(
    name="Michael Johnson",
    email="michael@example.com",
    phone="(555) 456-7890"
)

# Create sample pets
print("Creating sample pets...")
max_dog = Pet.objects.create(
    owner=john,
    name="Max",
    species="dog",
    breed="Golden Retriever"
)

bella = Pet.objects.create(
    owner=jane,
    name="Bella",
    species="dog",
    breed="Poodle"
)

charlie = Pet.objects.create(
    owner=michael,
    name="Charlie",
    species="dog",
    breed="Labrador"
)

whiskers = Pet.objects.create(
    owner=michael,
    name="Whiskers",
    species="cat",
    breed="Siamese"
)

# Create sample visits
print("Creating sample visits...")
Visit.objects.create(
    customer=john,
    pet=max_dog,
    date=timezone.now() - timedelta(days=12),
    notes="Regular grooming, nail trimming"
)

Visit.objects.create(
    customer=jane,
    pet=bella,
    date=timezone.now() - timedelta(days=5),
    notes="Full service grooming"
)

Visit.objects.create(
    customer=michael,
    pet=charlie,
    date=timezone.now() - timedelta(days=30),
    notes="Bath and haircut"
)

Visit.objects.create(
    customer=michael,
    pet=whiskers,
    date=timezone.now() - timedelta(days=15),
    notes="Nail trimming only"
)

# Verify data was created
print(f"Created {Customer.objects.count()} customers")
print(f"Created {Pet.objects.count()} pets")
print(f"Created {Visit.objects.count()} visits")

print("\nSample data has been added successfully!")
