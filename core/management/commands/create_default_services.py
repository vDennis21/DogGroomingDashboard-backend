from django.core.management.base import BaseCommand
from core.models import GroomingService

class Command(BaseCommand):
    help = 'Creates default grooming services if they do not exist'

    def handle(self, *args, **options):
        # Define default services with their descriptions
        default_services = [
            {'name': 'Bath', 'description': 'Basic bath service', 'display_order': 1},
            {'name': 'Bath & Trim', 'description': 'Bath with light trimming', 'display_order': 2},
            {'name': 'Furminator', 'description': 'De-shedding treatment', 'display_order': 3},
            {'name': 'Full Grooming', 'description': 'Bath & haircut', 'display_order': 4},
        ]

        # Create each default service if it doesn't exist
        for service_data in default_services:
            service, created = GroomingService.objects.get_or_create(
                name=service_data['name'],
                defaults={
                    'description': service_data['description'],
                    'display_order': service_data['display_order'],
                    'is_active': True,
                }
            )
            
            if created:
                self.stdout.write(self.style.SUCCESS(f"Created service: {service.name}"))
            else:
                self.stdout.write(f"Service already exists: {service.name}")
