from django.test import TestCase

from django.urls import reverse
from django.contrib.auth import get_user_model
from django.test import Client
from .models import GroomingPrice

User = get_user_model()

class BreedAPITests(TestCase):

    def setUp(self):
        # Create a test user and login
        self.client = Client()
        self.user = User.objects.create_user(username='tester', password='pass123')
        self.client.login(username='tester', password='pass123')

        # Create a breed to update
        self.breed = GroomingPrice.objects.create(breed='Test Breed')

    def test_patch_breed_success(self):
        url = reverse('breed_detail_api', args=[self.breed.id])
        payload = {
            'breed_name': 'Updated Breed',
            'bath_price': 25.5,
        }
        response = self.client.patch(url, data=payload, content_type='application/json')
        self.assertEqual(response.status_code, 200)
        self.breed.refresh_from_db()
        self.assertEqual(self.breed.breed, 'Updated Breed')
        self.assertEqual(float(self.breed.bath_price), 25.5)

    def test_patch_invalid_price(self):
        url = reverse('breed_detail_api', args=[self.breed.id])
        payload = {
            'bath_price': -5,
        }
        response = self.client.patch(url, data=payload, content_type='application/json')
        self.assertEqual(response.status_code, 400)

    def test_protected_endpoint_requires_auth(self):
        self.client.logout()
        url = reverse('breed_detail_api', args=[self.breed.id])
        response = self.client.patch(url, data={}, content_type='application/json')
        # Should redirect to login page (302) or 403 depending on middleware
        self.assertIn(response.status_code, (302, 403))
