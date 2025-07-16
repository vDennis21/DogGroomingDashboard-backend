from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie, csrf_exempt
from django.contrib.auth import authenticate, login
from django.contrib import messages
from django.contrib.auth.views import LoginView
from django.http import JsonResponse
from django.db.models import Q
import re

# Import our models
from .models import Customer, Pet, Visit, GroomingRecord, GroomingPhoto, GroomingPrice, GroomingService, ServicePrice
from django.http import HttpResponse
import json
import hashlib
import time

@login_required
@never_cache
def customers_view(request):
    # Get search query if it exists
    search_query = request.GET.get('search', '')
    
    # Store messages to display on this page only
    message_list = []
    storage = messages.get_messages(request)
    for message in storage:
        message_list.append({
            'message': message.message,
            'tags': message.tags
        })
    storage.used = True  # Mark all messages as used so they don't appear on other pages
    
    # Filter customers based on search query
    if search_query:
        # Check if search query is a phone number (digits only)
        normalized_phone_query = re.sub(r'\D', '', search_query)
        
        # If it looks like a phone number (has digits), prepare for phone search
        phone_search = Q()
        if normalized_phone_query:
            # Search for the normalized phone number within the stored phone numbers
            all_customers = Customer.objects.all()
            matching_customer_ids = []
            
            for customer in all_customers:
                # Normalize stored phone numbers by removing non-digits
                normalized_stored_phone = re.sub(r'\D', '', customer.phone or '')
                normalized_stored_second_phone = re.sub(r'\D', '', customer.second_phone or '')
                
                # Check if normalized query is contained in either phone field
                if (normalized_phone_query in normalized_stored_phone or 
                    normalized_phone_query in normalized_stored_second_phone):
                    matching_customer_ids.append(customer.id)
            
            if matching_customer_ids:
                phone_search = Q(id__in=matching_customer_ids)
        
        # Combine phone search with regular text searches
        customers = Customer.objects.filter(
            Q(name__icontains=search_query) | 
            Q(email__icontains=search_query) | 
            Q(phone__icontains=search_query) |
            Q(pets__name__icontains=search_query) |
            Q(pets__breed__icontains=search_query) |
            phone_search
        ).distinct()
    else:
        customers = Customer.objects.all()
    
    # Get all customers with their pets and most recent visit
    customer_data = []
    for customer in customers:
        # Get pets for this customer
        pets = customer.pets.all()
        
        # Get most recent visit
        recent_visit = Visit.objects.filter(customer=customer).order_by('-date').first()
        
        customer_data.append({
            'customer': customer,
            'pets': pets,
            'recent_visit': recent_visit
        })
    
    context = {
        'customer_data': customer_data,
        'page_messages': message_list  # Pass the stored messages to the template
    }
    
    return render(request, 'core/customers.html', context)

class CustomLoginView(LoginView):
    template_name = 'core/login.html'
    redirect_authenticated_user = True

@ensure_csrf_cookie
@csrf_exempt
@never_cache
def login_view(request):
    # Clear any existing messages when accessing the login page for security reasons
    storage = messages.get_messages(request)
    for message in storage:
        # Iterate through messages to clear them
        pass  # This marks the messages as processed
    storage.used = True  # Mark all messages as used
    
    # If user is already authenticated, redirect to dashboard
    if request.user.is_authenticated:
        return redirect('dashboard')

    if request.method == 'POST':
        username = request.POST.get('username')
        password = request.POST.get('password')
        user = authenticate(request, username=username, password=password)
        if user is not None:
            login(request, user)
            return redirect('dashboard')
        else:
            messages.error(request, 'Invalid username or password.')
    return render(request, 'core/login.html')

@login_required
@never_cache
def dashboard_view(request):
    return render(request, 'core/dashboard.html')

# Employees Page

@login_required
@never_cache
def reporting_view(request):
    """Render the Reporting blank dashboard page"""
    return render(request, 'core/reporting.html')

# Reporting Page
@login_required
@never_cache
def employees_view(request):
    """Render the Employees blank dashboard page"""
    return render(request, 'core/employees.html')

@login_required
@never_cache
def edit_customer(request, customer_id):
    customer = get_object_or_404(Customer, id=customer_id)
    pets = customer.pets.all()
    recent_visit = Visit.objects.filter(customer=customer).order_by('-date').first()
    
    if request.method == 'POST':
        # Get form data
        name = request.POST.get('name')
        email = request.POST.get('email') or None  # Make email optional
        phone = request.POST.get('phone')
        second_phone = request.POST.get('second_phone')
        address = request.POST.get('address')
        notes = request.POST.get('notes')
        
        # Check if phone number is already in use by another customer
        phone_exists = Customer.objects.filter(phone=phone).exclude(id=customer_id).exists()
        if phone_exists:
            messages.error(request, 'This phone number is already registered with another customer. Primary phone numbers must be unique.')
            context = {
                'customer': customer,
                'pets': pets,
                'recent_visit': recent_visit
            }
            return render(request, 'core/edit_customer.html', context)
        
        # Update customer information
        customer.name = name
        customer.email = email if email and email.strip() else None  # Handle empty email properly
        customer.phone = phone
        customer.second_phone = second_phone
        customer.address = address
        customer.notes = notes
        
        # Update email preferences
        customer.receive_promotions = 'receive_promotions' in request.POST
        customer.receive_appointment_reminders = 'receive_appointment_reminders' in request.POST
        customer.receive_appointment_confirmations = 'receive_appointment_confirmations' in request.POST
        
        # Handle avatar upload
        if 'avatar' in request.FILES:
            customer.avatar = request.FILES['avatar']
        
        customer.save()
        messages.success(request, 'Customer information updated successfully!')
        return redirect('edit_customer', customer_id=customer.id)
    
    context = {
        'customer': customer,
        'pets': pets,
        'recent_visit': recent_visit
    }
    
    return render(request, 'core/edit_customer.html', context)

@login_required
@never_cache
def add_customer(request):
    if request.method == 'POST':
        # Get form data
        name = request.POST.get('name')
        email = request.POST.get('email') or None  # Make email optional
        phone = request.POST.get('phone')
        second_phone = request.POST.get('second_phone')
        address = request.POST.get('address')
        notes = request.POST.get('notes')
        
        # Guard against accidental double submissions (rapid double-click)
        fingerprint_data = {
            'name': (name or '').strip().lower(),
            'phone': (phone or '').strip(),
            'second_phone': (second_phone or '').strip(),
            'email': (email or '').strip().lower() if email else '',
            'address': (address or '').strip(),
        }
        fp_hash = hashlib.sha256(json.dumps(fingerprint_data, sort_keys=True).encode()).hexdigest()
        last_submission = request.session.get('last_customer_submission')
        if last_submission and last_submission.get('hash') == fp_hash and time.time() - last_submission.get('ts', 0) < 10:
            existing_id = last_submission.get('customer_id')
            if existing_id and Customer.objects.filter(id=existing_id).exists():
                messages.info(request, 'Customer added successfully!')
                return redirect('edit_customer', customer_id=existing_id)
        
        # Check if phone number is already in use
        if Customer.objects.filter(phone=phone).exists():
            messages.error(request, 'This phone number is already registered with another customer. Primary phone numbers must be unique.')
            # Return to the form with entered data
            context = {
                'form_data': {
                    'name': name,
                    'email': email,
                    'second_phone': second_phone,
                    'address': address,
                    'notes': notes,
                    'receive_promotions': 'receive_promotions' in request.POST,
                    'receive_appointment_reminders': 'receive_appointment_reminders' in request.POST,
                    'receive_appointment_confirmations': 'receive_appointment_confirmations' in request.POST,
                }
            }
            return render(request, 'core/add_customer.html', context)
        
        # Create new customer
        customer = Customer()
        customer.name = name
        customer.phone = phone
        customer.second_phone = second_phone
        customer.address = address
        customer.notes = notes
        
        # Set email preferences
        customer.receive_promotions = 'receive_promotions' in request.POST
        customer.receive_appointment_reminders = 'receive_appointment_reminders' in request.POST
        customer.receive_appointment_confirmations = 'receive_appointment_confirmations' in request.POST
        
        # Handle avatar upload
        if 'avatar' in request.FILES:
            customer.avatar = request.FILES['avatar']
        
        # Set email field
        customer.email = email

        try:
            customer.save()
            # Store fingerprint to prevent immediate double-submission
            request.session['last_customer_submission'] = {
                'hash': fp_hash,
                'ts': time.time(),
                'customer_id': customer.id,
            }
            messages.success(request, 'Customer added successfully!')
            return redirect('edit_customer', customer_id=customer.id)
        except Exception as e:
            error_message = str(e)
            messages.error(request, f'Error adding customer: {error_message}')
            # Return to the form with entered data
            context = {
                'form_data': {
                    'name': name,
                    'email': email,
                    'phone': phone,
                    'second_phone': second_phone,
                    'address': address,
                    'notes': notes,
                    'receive_promotions': 'receive_promotions' in request.POST,
                    'receive_appointment_reminders': 'receive_appointment_reminders' in request.POST,
                    'receive_appointment_confirmations': 'receive_appointment_confirmations' in request.POST,
                }
            }
            return render(request, 'core/add_customer.html', context)
    
    # Create an empty customer object for the template
    customer = Customer()
    customer.id = 0  # Temporary ID for form submission
    
    context = {
        'customer': customer,
        'is_new': True
    }
    
    return render(request, 'core/add_customer.html', context)

@login_required
@never_cache
def delete_customer(request, customer_id):
    """Delete a customer safely.

    Handles duplicate or stale POST requests gracefully by redirecting
    back to the customers list instead of showing a 404 if the customer
    has already been removed (e.g., due to accidental double-submission
    or multiple event listeners on the client).
    """
    if request.method == 'POST':
        try:
            customer = Customer.objects.get(id=customer_id)
        except Customer.DoesNotExist:
            # Customer was already deleted – treat as a NO-OP and inform user
            messages.info(request, 'Customer deleted successfully.')
            return redirect('customers')

        customer_name = customer.name
        customer.soft_delete_with_children()
        messages.success(request, f'Customer "{customer_name}" has been deleted successfully.')
        return redirect('customers')

    # For non-POST (e.g., GET) fall back to edit page – no change
    return redirect('edit_customer', customer_id=customer_id)

@login_required
@never_cache
def add_pet(request, customer_id):
    customer = get_object_or_404(Customer, id=customer_id)
    
    if request.method == 'POST':
        # Get form data
        name = request.POST.get('name')
        species = request.POST.get('species')
        breed = request.POST.get('breed')
        breed_uncertain = 'breed_uncertain' in request.POST
        size_range = request.POST.get('size_range')
        fur_types = request.POST.getlist('fur_types')
        hair_color = request.POST.get('hair_color')
        
        # Validate required fields
        if not name:
            messages.error(request, 'Pet name is required.')
            return render(request, 'core/add_pet.html', {'customer_id': customer_id})
        
        if breed_uncertain and not size_range:
            messages.error(request, 'Size range is required when breed is uncertain.')
            return render(request, 'core/add_pet.html', {'customer_id': customer_id})
        
        if not breed_uncertain and not breed:
            messages.error(request, 'Breed is required unless uncertain is checked.')
            return render(request, 'core/add_pet.html', {'customer_id': customer_id})
            
        # Guard against accidental double submissions (e.g., rapid double-click)
        fingerprint_data = {
            'customer_id': customer_id,
            'name': (name or '').strip().lower(),
            'species': species,
            'breed': (breed or '').strip().lower(),
            'breed_uncertain': breed_uncertain,
            'size_range': size_range or '',
            'fur_types': ','.join(fur_types) if fur_types else '',
            'hair_color': (hair_color or '').strip().lower(),
        }
        fp_hash = hashlib.sha256(json.dumps(fingerprint_data, sort_keys=True).encode()).hexdigest()
        last_submission = request.session.get('last_pet_submission')
        if last_submission and last_submission.get('hash') == fp_hash and time.time() - last_submission.get('ts', 0) < 10:
            # Duplicate detected within 10 seconds – redirect to the previously created pet
            existing_pet_id = last_submission.get('pet_id')
            if existing_pet_id:
                messages.info(request, 'Pet Added successfully.')
                return redirect('edit_pet', pet_id=existing_pet_id)
            
        # Set breed to "Unknown" when breed_uncertain is checked
        if breed_uncertain:
            breed = "Unknown"
        
        # Create new pet
        pet = Pet()
        pet.owner = customer
        pet.name = name
        pet.species = species
        pet.breed = breed
        pet.breed_uncertain = breed_uncertain
        pet.size_range = size_range
        pet.fur_types = ','.join(fur_types) if fur_types else ''
        pet.hair_color = hair_color
        
        # Handle avatar upload
        if 'avatar' in request.FILES:
            pet.avatar = request.FILES['avatar']
        
        # Save the pet
        try:
            pet.save()
            # Store submission fingerprint to detect immediate duplicates
            request.session['last_pet_submission'] = {
                'hash': fp_hash,
                'ts': time.time(),
                'pet_id': pet.id,
            }
            messages.success(request, f'Pet {name} added successfully!')
            # Redirect to edit_pet view
            return redirect('edit_pet', pet_id=pet.id)
        except Exception as e:
            messages.error(request, f'Error adding pet: {str(e)}')
            return render(request, 'core/add_pet.html', {'customer_id': customer_id})
    
    # GET request - show the form
    return render(request, 'core/add_pet.html', {'customer_id': customer_id})

@login_required
@never_cache
def edit_pet(request, pet_id):
    pet = get_object_or_404(Pet, id=pet_id)
    # Check if this is a newly added pet
    just_added = 'Pet' in [msg.message for msg in messages.get_messages(request) if 'added successfully' in msg.message]
    
    # Get grooming records for this pet
    grooming_records = GroomingRecord.objects.filter(pet=pet).order_by('-visit__date')
    has_grooming_history = grooming_records.exists()
    
    # Get a random grooming photo for preview if available
    preview_photos = []
    if has_grooming_history:
        for record in grooming_records[:3]:  # Get up to 3 most recent records
            photo = record.get_random_photo()
            if photo:
                preview_photos.append({
                    'photo': photo,
                    'record': record
                })
    
    if request.method == 'POST':
        # Get form data
        name = request.POST.get('name')
        species = request.POST.get('species')
        breed = request.POST.get('breed')
        breed_uncertain = 'breed_uncertain' in request.POST
        size_range = request.POST.get('size_range')
        fur_types = request.POST.getlist('fur_types')
        hair_color = request.POST.get('hair_color')
        extra_notes = request.POST.get('extra_notes')
        
        # Validate required fields
        if not name:
            messages.error(request, 'Pet name is required.')
            return render(request, 'core/edit_pet.html', {'pet': pet, 'has_grooming_history': has_grooming_history, 'preview_photos': preview_photos})
        
        if breed_uncertain and not size_range:
            messages.error(request, 'Size range is required when breed is uncertain.')
            return render(request, 'core/edit_pet.html', {'pet': pet, 'has_grooming_history': has_grooming_history, 'preview_photos': preview_photos})
        
        if not breed_uncertain and not breed:
            messages.error(request, 'Breed is required unless uncertain is checked.')
            return render(request, 'core/edit_pet.html', {'pet': pet, 'has_grooming_history': has_grooming_history, 'preview_photos': preview_photos})
            
        # Set breed to "Unknown" when breed_uncertain is checked
        if breed_uncertain:
            breed = "Unknown"
        
        # Update pet information
        pet.name = name
        pet.species = species
        pet.breed = breed
        pet.breed_uncertain = breed_uncertain
        pet.size_range = size_range
        pet.fur_types = ','.join(fur_types) if fur_types else ''
        pet.hair_color = hair_color
        pet.extra_notes = extra_notes
        
        # Handle avatar upload
        if 'avatar' in request.FILES:
            pet.avatar = request.FILES['avatar']
        
        # Save the pet
        try:
            pet.save()
            messages.success(request, f'Pet {name} updated successfully!')
            # Stay on the same page after updating a pet
            return render(request, 'core/edit_pet.html', {
                'pet': pet, 
                'just_added': False,
                'has_grooming_history': has_grooming_history,
                'preview_photos': preview_photos
            })
        except Exception as e:
            messages.error(request, f'Error updating pet: {str(e)}')
            return render(request, 'core/edit_pet.html', {
                'pet': pet,
                'has_grooming_history': has_grooming_history,
                'preview_photos': preview_photos
            })
    
    # GET request - show the form
    return render(request, 'core/edit_pet.html', {
        'pet': pet, 
        'just_added': just_added,
        'has_grooming_history': has_grooming_history,
        'preview_photos': preview_photos
    })

@login_required
@never_cache
def delete_pet(request, pet_id):
    """Delete a pet safely.

    Gracefully handles the case where the pet has already been removed – e.g.,
    when the user or the UI triggers multiple deletion submissions – so the
    user is never confronted with a 404 error page.
    """

    if request.method == 'POST':
        # Attempt to get the pet record; keep the owner's id from the POST
        customer_id_from_post = request.POST.get('customer_id')

        try:
            pet = Pet.objects.get(id=pet_id)
        except Pet.DoesNotExist:
            # Pet was already deleted – no-op but still inform the user
            messages.info(request, 'Pet deleted successfully.')
            # If we still have the customer_id from the form, send the user back to that
            # customer profile. Otherwise, fall back to the customers list.
            if customer_id_from_post:
                return redirect('edit_customer', customer_id=customer_id_from_post)
            return redirect('customers')

        customer_id = pet.owner.id
        pet_name = pet.name
        pet.soft_delete_with_children()
        messages.success(request, f'Pet "{pet_name}" has been deleted successfully.')
        return redirect('edit_customer', customer_id=customer_id)

    # For GET or other methods – bounce back to edit screen
    return redirect('edit_pet', pet_id=pet_id)

@login_required
@never_cache
def grooming_prices_view(request):
    # Get search query if it exists
    search_query = request.GET.get('search', '')
    
    # Store messages to display on this page only
    message_list = []
    storage = messages.get_messages(request)
    for message in storage:
        message_list.append({
            'message': message.message,
            'tags': message.tags
        })
    storage.used = True  # Mark all messages as used so they don't appear on other pages
    
    # Handle form submission for adding a new breed
    if request.method == 'POST':
        breed = request.POST.get('breed')
        species = request.POST.get('species')
        size_range_code = request.POST.get('size_range')
        fur_types = request.POST.getlist('fur_types')
        
        # Convert size range code to actual weight range
        size_range_display = {
            'XS': '1-10 lbs',
            'S': '11-20 lbs',
            'M': '21-50 lbs',
            'L': '51-90 lbs',
            'XL': '91+ lbs'
        }.get(size_range_code, size_range_code)  # Default to the code if not found
        
        # Get price fields (optional)
        bath_price = request.POST.get('bath_price') or None
        bath_trim_price = request.POST.get('bath_trim_price') or None
        furminator_price = request.POST.get('furminator_price') or None
        full_grooming_price = request.POST.get('full_grooming_price') or None
        
        # Check if this is an AJAX request
        is_ajax = request.headers.get('X-Requested-With') == 'XMLHttpRequest'
        
        # Validate required fields
        if not breed or not species or not size_range_code or not fur_types:
            error_msg = 'Please fill out all required fields.'
            if is_ajax:
                return JsonResponse({'success': False, 'message': error_msg})
            messages.error(request, error_msg)
        else:
            try:
                # Check if breed already exists - only check breed name and species, not prices
                if GroomingPrice.objects.filter(breed=breed, species=species).exists():
                    error_msg = f'A breed named "{breed}" for species "{species}" already exists.'
                    if is_ajax:
                        return JsonResponse({'success': False, 'message': error_msg})
                    messages.error(request, error_msg)
                else:
                    # Create new grooming price entry
                    grooming_price = GroomingPrice(
                        breed=breed,
                        species=species,
                        size_range=size_range_code,
                        fur_type=", ".join(fur_types),
                        bath_price=bath_price,
                        bath_trim_price=bath_trim_price,
                        furminator_price=furminator_price,
                        full_grooming_price=full_grooming_price,
                        notes=f"Size Range: {size_range_display}, Fur Types: {', '.join(fur_types)}"
                    )
                    
                    # Handle breed image upload
                    if 'breed_image' in request.FILES:
                        grooming_price.breed_image = request.FILES['breed_image']
                    
                    grooming_price.save()
                    
                    # Process custom service prices
                    for key, value in request.POST.items():
                        if key.startswith('custom_price_') and value:
                            try:
                                service_id = int(key.replace('custom_price_', ''))
                                service = GroomingService.objects.get(id=service_id)
                                
                                # Create the service price
                                ServicePrice.objects.create(
                                    grooming_price=grooming_price,
                                    service=service,
                                    price=value
                                )
                            except (ValueError, GroomingService.DoesNotExist):
                                continue
                    
                    success_msg = f'Price for {breed} added successfully!'
                    
                    if is_ajax:
                        return JsonResponse({'success': True, 'message': success_msg})
                    
                    messages.success(request, success_msg)
                    # Redirect to clear the form
                    return redirect('grooming_prices')
            except Exception as e:
                error_msg = f'Error adding breed price: {str(e)}'
                if is_ajax:
                    return JsonResponse({'success': False, 'message': error_msg})
                messages.error(request, error_msg)
    
    # Filter grooming prices based on search query
    if search_query:
        grooming_prices = GroomingPrice.objects.filter(
            Q(breed__icontains=search_query) | 
            Q(species__icontains=search_query)
        ).order_by('species', 'breed')
    else:
        grooming_prices = GroomingPrice.objects.all().order_by('species', 'breed')
    
    # Get all active services for the services menu
    services = GroomingService.objects.filter(is_active=True).order_by('display_order', 'name')
    
    # Define default services with descriptions
    default_services_data = [
        {'name': 'Bath', 'description': 'Basic bath service', 'display_order': 1},
        {'name': 'Bath & Trim', 'description': 'Bath with light trimming', 'display_order': 2},
        {'name': 'Furminator', 'description': 'De-shedding treatment', 'display_order': 3},
        {'name': 'Full Grooming', 'description': 'Bath & haircut', 'display_order': 4},
    ]
    
    # Create default services if they don't exist
    default_service_names = [service['name'] for service in default_services_data]
    for service_data in default_services_data:
        GroomingService.objects.get_or_create(
            name=service_data['name'],
            defaults={
                'description': service_data['description'],
                'display_order': service_data['display_order'],
                'is_active': True,
            }
        )
    
    # Refresh services list to include any newly created services
    services = GroomingService.objects.filter(is_active=True).order_by('display_order', 'name')
    
    # Mark default services
    for service in services:
        service.is_default = service.name in default_service_names
    
    context = {
        'grooming_prices': grooming_prices,
        'page_messages': message_list,
        'search_query': search_query,
        'services': services,
        'default_services': default_service_names
    }
    
    return render(request, 'core/grooming_prices.html', context)

@login_required
def manage_services(request):
    """API endpoint to manage grooming services"""
    # Define default service names that cannot be modified or deleted
    DEFAULT_SERVICES = ['Bath', 'Bath & Trim', 'Furminator', 'Full Grooming']
    
    if request.method == 'GET':
        # Return all services
        services = GroomingService.objects.all().order_by('display_order', 'name')
        service_list = [{
            'id': service.id,
            'name': service.name,
            'description': service.description or '',
            'display_order': service.display_order,
            'is_active': service.is_active,
            'is_hidden': service.is_hidden,
            'is_default': service.name in DEFAULT_SERVICES  # Flag to indicate default services
        } for service in services]
        return JsonResponse({'services': service_list})
    
    elif request.method == 'POST':
        try:
            data = json.loads(request.body)
            
            # Check if this is a bulk update request
            if 'services' in data:
                services_data = data.get('services', [])
                results = []
                has_errors = False
                
                for service_data in services_data:
                    service_id = service_data.get('id')
                    action = service_data.get('action', 'update')
                    
                    if action == 'update':
                        # Update service visibility
                        try:
                            service = GroomingService.objects.get(id=service_id)
                            # Update the is_hidden field
                            service.is_hidden = service_data.get('is_hidden', False)
                            
                            # For custom services, update name and description
                            # For default services, only update description
                            if service.name not in DEFAULT_SERVICES and 'name' in service_data:
                                service.name = service_data.get('name')
                                service.description = service_data.get('description', '')
                            elif service.name in DEFAULT_SERVICES and 'description' in service_data:
                                # Allow updating descriptions of default services
                                service.description = service_data.get('description', '')
                                
                            service.save()
                            results.append({
                                'id': service_id,
                                'status': 'success',
                                'message': f'Service updated successfully'
                            })
                        except GroomingService.DoesNotExist:
                            results.append({
                                'id': service_id,
                                'status': 'error',
                                'message': 'Service not found'
                            })
                            has_errors = True
                        except Exception as e:
                            results.append({
                                'id': service_id,
                                'status': 'error',
                                'message': str(e)
                            })
                            has_errors = True
                    
                    elif action == 'create':
                        # Create new service
                        try:
                            name = service_data.get('name')
                            description = service_data.get('description', '')
                            is_hidden = service_data.get('is_hidden', False)
                            
                            if not name:
                                results.append({
                                    'id': service_id,
                                    'status': 'error',
                                    'message': 'Service name is required'
                                })
                                has_errors = True
                                continue
                            
                            # Check if service with this name already exists
                            if GroomingService.objects.filter(name=name).exists():
                                results.append({
                                    'id': service_id,
                                    'status': 'error',
                                    'message': f'Service "{name}" already exists'
                                })
                                has_errors = True
                                continue
                            
                            # Create new service
                            new_service = GroomingService.objects.create(
                                name=name,
                                description=description,
                                is_hidden=is_hidden,
                                is_active=True
                            )
                            
                            # Add this service to all existing grooming prices with a null price
                            for grooming_price in GroomingPrice.objects.all():
                                ServicePrice.objects.create(
                                    grooming_price=grooming_price,
                                    service=new_service,
                                    price=None
                                )
                            
                            results.append({
                                'id': service_id,
                                'new_id': new_service.id,
                                'status': 'success',
                                'message': f'Service "{name}" created successfully'
                            })
                        except Exception as e:
                            results.append({
                                'id': service_id,
                                'status': 'error',
                                'message': str(e)
                            })
                            has_errors = True
                    
                    elif action == 'delete':
                        # Delete service
                        try:
                            service = GroomingService.objects.get(id=service_id)
                            
                            # Prevent deleting default services
                            if service.name in DEFAULT_SERVICES:
                                results.append({
                                    'id': service_id,
                                    'status': 'error',
                                    'message': f'Cannot delete default service "{service.name}"'
                                })
                                has_errors = True
                                continue
                            
                            service_name = service.name
                            
                            # Delete all service prices associated with this service
                            ServicePrice.objects.filter(service=service).delete()
                            
                            # Delete the service
                            service.delete()
                            
                            results.append({
                                'id': service_id,
                                'status': 'success',
                                'message': f'Service "{service_name}" deleted successfully'
                            })
                        except GroomingService.DoesNotExist:
                            results.append({
                                'id': service_id,
                                'status': 'error',
                                'message': 'Service not found'
                            })
                            has_errors = True
                        except Exception as e:
                            results.append({
                                'id': service_id,
                                'status': 'error',
                                'message': str(e)
                            })
                            has_errors = True
                
                return JsonResponse({
                    'success': not has_errors,
                    'results': results,
                    'refresh': True  # Always refresh to update the table
                })
            
            # Handle legacy single-service actions
            action = data.get('action')
            
            if action == 'add':
                # Add a new service
                name = data.get('name')
                description = data.get('description', '')
                display_order = data.get('display_order', 0)
                
                if not name:
                    return JsonResponse({'status': 'error', 'message': 'Service name is required'}, status=400)
                
                # Check if service with this name already exists
                if GroomingService.objects.filter(name=name).exists():
                    return JsonResponse({'status': 'error', 'message': f'Service "{name}" already exists'}, status=400)
                
                # Create new service
                service = GroomingService.objects.create(
                    name=name,
                    description=description,
                    display_order=display_order,
                    is_active=True
                )
                
                # Add this service to all existing grooming prices with a null price
                for grooming_price in GroomingPrice.objects.all():
                    ServicePrice.objects.create(
                        grooming_price=grooming_price,
                        service=service,
                        price=None
                    )
                
                # Refresh the page to update the grooming prices table
                return JsonResponse({
                    'status': 'success', 
                    'message': f'Service "{name}" added successfully',
                    'service': {
                        'id': service.id,
                        'name': service.name,
                        'description': service.description or '',
                        'display_order': service.display_order,
                        'is_active': service.is_active,
                        'is_default': False
                    },
                    'refresh': True  # Flag to indicate the page should be refreshed
                })
            
            elif action == 'update':
                # Update an existing service
                service_id = data.get('id')
                name = data.get('name')
                description = data.get('description', '')
                display_order = data.get('display_order')
                
                if not service_id or not name:
                    return JsonResponse({'status': 'error', 'message': 'Service ID and name are required'}, status=400)
                
                # Check if service exists
                try:
                    service = GroomingService.objects.get(id=service_id)
                except GroomingService.DoesNotExist:
                    return JsonResponse({'status': 'error', 'message': 'Service not found'}, status=404)
                
                # Prevent modifying default services
                if service.name in DEFAULT_SERVICES:
                    if service.name != name:  # Attempting to rename a default service
                        return JsonResponse({
                            'status': 'error', 
                            'message': f'Cannot rename default service "{service.name}"'
                        }, status=403)
                    
                    # Allow updating description and display order of default services
                    service.description = description
                    if display_order is not None:
                        service.display_order = display_order
                    service.save()
                    
                    return JsonResponse({
                        'status': 'success', 
                        'message': f'Service "{name}" updated successfully',
                        'service': {
                            'id': service.id,
                            'name': service.name,
                            'description': service.description or '',
                            'display_order': service.display_order,
                            'is_active': service.is_active,
                            'is_default': True
                        }
                    })
                
                # Check if another service with this name exists
                if GroomingService.objects.filter(name=name).exclude(id=service_id).exists():
                    return JsonResponse({'status': 'error', 'message': f'Another service with name "{name}" already exists'}, status=400)
                
                # Update service
                service.name = name
                service.description = description
                if display_order is not None:
                    service.display_order = display_order
                service.save()
                
                return JsonResponse({
                    'status': 'success', 
                    'message': f'Service "{name}" updated successfully',
                    'service': {
                        'id': service.id,
                        'name': service.name,
                        'description': service.description or '',
                        'display_order': service.display_order,
                        'is_active': service.is_active,
                        'is_default': False
                    }
                })
            
            elif action == 'delete':
                # Delete a service
                service_id = data.get('id')
                
                if not service_id:
                    return JsonResponse({'status': 'error', 'message': 'Service ID is required'}, status=400)
                
                # Check if service exists
                try:
                    service = GroomingService.objects.get(id=service_id)
                except GroomingService.DoesNotExist:
                    return JsonResponse({'status': 'error', 'message': 'Service not found'}, status=404)
                
                # Prevent deleting default services
                if service.name in DEFAULT_SERVICES:
                    return JsonResponse({
                        'status': 'error', 
                        'message': f'Cannot delete default service "{service.name}"'
                    }, status=403)
                
                service_name = service.name
                
                # Delete all service prices associated with this service
                ServicePrice.objects.filter(service=service).delete()
                
                # Delete the service
                service.delete()
                
                # Refresh the page to update the grooming prices table
                return JsonResponse({
                    'status': 'success', 
                    'message': f'Service "{service_name}" deleted successfully',
                    'refresh': True  # Flag to indicate the page should be refreshed
                })
            
            else:
                return JsonResponse({'status': 'error', 'message': 'Invalid action'}, status=400)
                
        except json.JSONDecodeError:
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON data'}, status=400)
        except Exception as e:
            return JsonResponse({'status': 'error', 'message': str(e)}, status=500)
    
    return JsonResponse({'status': 'error', 'message': 'Method not allowed'}, status=405)

@login_required
def get_breed_prices(request, breed_id):
    """API endpoint to get prices and details for a specific breed"""
    try:
        # Get the grooming price entry for this breed
        grooming_price = get_object_or_404(GroomingPrice, id=breed_id)
        
        # Get all active services
        all_services = GroomingService.objects.filter(is_active=True).order_by('display_order', 'name')
        
        # Get custom service prices for this breed
        custom_service_prices = ServicePrice.objects.filter(grooming_price=grooming_price)
        
        # Create a dictionary of service_id -> price for easy lookup
        service_price_dict = {sp.service_id: sp.price for sp in custom_service_prices}
        
        # Prepare custom services data
        custom_services = []
        for service in all_services:
            # Skip default services
            if service.name in ['Bath', 'Bath & Trim', 'Furminator', 'Full Grooming']:
                continue
                
            price = None
            if service.id in service_price_dict:
                price = service_price_dict[service.id]
                
            custom_services.append({
                'id': service.id,
                'name': service.name,
                'description': service.description or '',
                'price': price
            })
        
        # Get breed image URL if available
        breed_image_url = None
        if grooming_price.breed_image and hasattr(grooming_price.breed_image, 'url'):
            breed_image_url = request.build_absolute_uri(grooming_price.breed_image.url)
        
        # Return the data with all breed details
        return JsonResponse({
            'status': 'success',
            'breed_details': {
                'id': grooming_price.id,
                'breed_name': grooming_price.breed,
                'species': grooming_price.species,
                'size_range': grooming_price.size_range,
                'fur_type': grooming_price.fur_type,
                'breed_image_url': breed_image_url
            },
            'prices': {
                'bath_price': grooming_price.bath_price,
                'bath_trim_price': grooming_price.bath_trim_price,
                'furminator_price': grooming_price.furminator_price,
                'full_grooming_price': grooming_price.full_grooming_price,
                'notes': grooming_price.notes
            },
            'custom_services': custom_services
        })
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)}, status=500)

@login_required
def delete_breed(request, breed_id):
    """API endpoint to delete a specific breed and its associated prices"""
    if request.method != 'POST':
        return JsonResponse({'status': 'error', 'message': 'Method not allowed'}, status=405)
        
    try:
        # Get the grooming price entry for this breed
        grooming_price = get_object_or_404(GroomingPrice, id=breed_id)
        breed_name = grooming_price.breed
        
        # Delete all service prices associated with this breed
        ServicePrice.objects.filter(grooming_price=grooming_price).delete()
        
        # Delete the breed
        grooming_price.soft_delete_with_children()
        
        return JsonResponse({
            'status': 'success',
            'message': f'Breed "{breed_name}" deleted successfully'
        })
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)}, status=500)

@login_required
def update_breed_prices(request, breed_id):
    """API endpoint to update prices and details for a specific breed"""
    if request.method != 'POST':
        return JsonResponse({'status': 'error', 'message': 'Method not allowed'}, status=405)
        
    try:
        # Get the grooming price entry for this breed
        grooming_price = get_object_or_404(GroomingPrice, id=breed_id)
        
        # Handle multipart form data (for file uploads) or JSON data
        if request.content_type and 'multipart/form-data' in request.content_type:
            # Process form data with file upload
            data = request.POST.dict()
            
            # Update breed details
            if 'breed_name' in data and data['breed_name'].strip():
                grooming_price.breed = data['breed_name'].strip()
            if 'species' in data:
                grooming_price.species = data['species']
            if 'size_range' in data:
                grooming_price.size_range = data['size_range']
            if 'fur_type' in data:
                grooming_price.fur_type = data['fur_type']
            
            # Handle image upload if present
            if 'breed_image' in request.FILES:
                grooming_price.breed_image = request.FILES['breed_image']
            
            # Update service prices
            if 'bath_price' in data:
                grooming_price.bath_price = data['bath_price'] or None
            if 'bath_trim_price' in data:
                grooming_price.bath_trim_price = data['bath_trim_price'] or None
            if 'furminator_price' in data:
                grooming_price.furminator_price = data['furminator_price'] or None
            if 'full_grooming_price' in data:
                grooming_price.full_grooming_price = data['full_grooming_price'] or None
            if 'notes' in data:
                grooming_price.notes = data['notes']
            
            # Process custom service prices
            for key, value in data.items():
                if key.startswith('custom_price_') and value:
                    try:
                        service_id = int(key.replace('custom_price_', ''))
                        service = GroomingService.objects.get(id=service_id)
                        
                        # Update or create the service price
                        ServicePrice.objects.update_or_create(
                            grooming_price=grooming_price,
                            service=service,
                            defaults={'price': value}
                        )
                    except (ValueError, GroomingService.DoesNotExist):
                        continue
        else:
            # Process JSON data
            data = json.loads(request.body)
            
            # Update breed details
            if 'breed_name' in data and data['breed_name'].strip():
                grooming_price.breed = data['breed_name'].strip()
            if 'species' in data:
                grooming_price.species = data['species']
            if 'size_range' in data:
                grooming_price.size_range = data['size_range']
            if 'fur_type' in data:
                grooming_price.fur_type = data['fur_type']
            
            # Update service prices
            if 'bath_price' in data:
                grooming_price.bath_price = data['bath_price'] or None
            if 'bath_trim_price' in data:
                grooming_price.bath_trim_price = data['bath_trim_price'] or None
            if 'furminator_price' in data:
                grooming_price.furminator_price = data['furminator_price'] or None
            if 'full_grooming_price' in data:
                grooming_price.full_grooming_price = data['full_grooming_price'] or None
            if 'notes' in data:
                grooming_price.notes = data['notes']
            
            # Update custom service prices
            if 'custom_prices' in data and isinstance(data['custom_prices'], list):
                for price_data in data['custom_prices']:
                    service_id = price_data.get('service_id')
                    price = price_data.get('price')
                    
                    if not service_id or price is None:
                        continue
                        
                    try:
                        # Get the service
                        service = GroomingService.objects.get(id=service_id)
                        
                        # Update or create the service price
                        service_price, created = ServicePrice.objects.update_or_create(
                            grooming_price=grooming_price,
                            service=service,
                            defaults={'price': price}
                        )
                    except GroomingService.DoesNotExist:
                        continue
        
        # Save all changes
        grooming_price.save()
        
        return JsonResponse({
            'status': 'success',
            'message': f'Breed details and prices for {grooming_price.breed} updated successfully'
        })
    except json.JSONDecodeError:
        return JsonResponse({'status': 'error', 'message': 'Invalid JSON data'}, status=400)
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)}, status=500)
