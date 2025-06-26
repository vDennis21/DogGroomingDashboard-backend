import os
import django

# Set up Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'grooming_system.settings')
django.setup()

# Import models after Django setup
from core.models import GroomingService, GroomingPrice, ServicePrice

# Create default services if they don't exist
def create_default_services():
    # Default services with their display order
    default_services = [
        {'name': 'Bath', 'description': 'Basic bath service', 'display_order': 1},
        {'name': 'Bath & Trim', 'description': 'Bath with light trimming', 'display_order': 2},
        {'name': 'Furminator', 'description': 'De-shedding treatment', 'display_order': 3},
        {'name': 'Full Grooming', 'description': 'Complete grooming service', 'display_order': 4}
    ]
    
    created_services = []
    
    for service_data in default_services:
        service, created = GroomingService.objects.get_or_create(
            name=service_data['name'],
            defaults={
                'description': service_data['description'],
                'display_order': service_data['display_order'],
                'is_active': True
            }
        )
        
        if created:
            print(f"Created service: {service.name}")
            created_services.append(service)
        else:
            print(f"Service already exists: {service.name}")
    
    # Connect services to existing grooming prices
    if created_services:
        for grooming_price in GroomingPrice.objects.all():
            for service in created_services:
                # Map legacy price fields to service prices
                price = None
                if service.name == 'Bath':
                    price = grooming_price.bath_price
                elif service.name == 'Bath & Trim':
                    price = grooming_price.bath_trim_price
                elif service.name == 'Furminator':
                    price = grooming_price.furminator_price
                elif service.name == 'Full Grooming':
                    price = grooming_price.full_grooming_price
                
                # Create service price connection
                ServicePrice.objects.get_or_create(
                    grooming_price=grooming_price,
                    service=service,
                    defaults={'price': price}
                )
                print(f"Connected {service.name} to {grooming_price.breed} ({grooming_price.species})")

if __name__ == "__main__":
    print("Initializing default grooming services...")
    create_default_services()
    print("Done!")
