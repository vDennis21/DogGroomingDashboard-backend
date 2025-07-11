from django.urls import path
from . import views
from . import api_views
from django.contrib.auth.views import LogoutView

urlpatterns = [
    path('', views.login_view, name='login'),
    path('logout/', LogoutView.as_view(next_page='login'), name='logout'),
    path('dashboard/', views.dashboard_view, name='dashboard'),
    path('customers/', views.customers_view, name='customers'),
    path('customers/add/', views.add_customer, name='add_customer'),
    path('customers/<int:customer_id>/edit/', views.edit_customer, name='edit_customer'),
    path('customers/<int:customer_id>/delete/', views.delete_customer, name='delete_customer'),
    path('customers/<int:customer_id>/pets/add/', views.add_pet, name='add_pet'),
    path('pets/<int:pet_id>/edit/', views.edit_pet, name='edit_pet'),
    path('pets/<int:pet_id>/delete/', views.delete_pet, name='delete_pet'),
    path('grooming-prices/', views.grooming_prices_view, name='grooming_prices'),
    path('employees/', views.employees_view, name='employees'),
    path('reporting/', views.reporting_view, name='reporting'),
    path('api/services/', views.manage_services, name='manage_services'),
    path('api/grooming-prices/<int:breed_id>/', views.get_breed_prices, name='get_breed_prices'),
    path('api/grooming-prices/<int:breed_id>/update/', views.update_breed_prices, name='update_breed_prices'),
    path('api/grooming-breed/<int:breed_id>/delete/', views.delete_breed, name='delete_breed'),
    path('api/breeds/<int:breed_id>/', api_views.breed_detail_api, name='breed_detail_api'),
]