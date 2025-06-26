// Grooming Prices JavaScript
// Function to get CSRF token
function getCsrfToken() {
    // First try to get it from the form element
    const tokenInput = document.querySelector('[name=csrfmiddlewaretoken]');
    if (tokenInput) {
        return tokenInput.value;
    }
    
    // If not found in form, try to get it from cookies
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, 'csrftoken='.length) === 'csrftoken=') {
                cookieValue = decodeURIComponent(cookie.substring('csrftoken='.length));
                break;
            }
        }
    }
    return cookieValue;
}

// Validation functions defined at global scope so they're accessible everywhere
function showValidationError(element, message) {
    element.classList.add('is-invalid');
    
    // Create or update error message
    let feedback = element.nextElementSibling;
    if (!feedback || !feedback.classList.contains('invalid-feedback')) {
        feedback = document.createElement('div');
        feedback.className = 'invalid-feedback';
        element.parentNode.appendChild(feedback);
    }
    
    feedback.textContent = message;
}

function validateBreedInfoTab() {
    const breedName = document.getElementById('breed');
    const species = document.getElementById('species');
    const sizeRange = document.querySelector('input[name="size_range"]:checked');
    const furTypes = document.querySelectorAll('input[name="fur_types"]:checked');
    const sizeRangeValidation = document.getElementById('size-range-validation');
    const furTypeValidation = document.getElementById('fur-type-validation');
    
    let isValid = true;
    
    // Clear previous validation messages
    if (sizeRangeValidation) sizeRangeValidation.textContent = '';
    if (furTypeValidation) furTypeValidation.textContent = '';
    
    // Check required fields
    if (!breedName || !breedName.value.trim()) {
        if (breedName) showValidationError(breedName, 'Please enter a breed name');
        isValid = false;
    } else if (breedName) {
        breedName.classList.remove('is-invalid');
        if (breedName.nextElementSibling && breedName.nextElementSibling.classList.contains('invalid-feedback')) {
            breedName.nextElementSibling.textContent = '';
        }
    }
    
    if (!species || !species.value) {
        if (species) showValidationError(species, 'Please select a species');
        isValid = false;
    } else if (species) {
        species.classList.remove('is-invalid');
        if (species.nextElementSibling && species.nextElementSibling.classList.contains('invalid-feedback')) {
            species.nextElementSibling.textContent = '';
        }
    }
    
    if (!sizeRange && sizeRangeValidation) {
        sizeRangeValidation.textContent = 'Please select a size range for the breed';
        isValid = false;
    }
    
    if (furTypes.length === 0 && furTypeValidation) {
        furTypeValidation.textContent = 'Please select at least one fur type';
        isValid = false;
    }
    
    return isValid;
}

function validateGroomingPricesTab() {
    const bathPrice = document.getElementById('bath_price');
    
    if (!bathPrice || !bathPrice.value) {
        if (bathPrice) showValidationError(bathPrice, 'Bath price is required');
        return false;
    } else if (bathPrice) {
        bathPrice.classList.remove('is-invalid');
        const feedback = bathPrice.parentNode.querySelector('.invalid-feedback');
        if (feedback) {
            feedback.textContent = '';
        }
    }
    
    return true;
}

// Initialize all event handlers when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', function() {
    // Initialize search form functionality
    const searchForm = document.getElementById('searchForm');
    const searchInput = document.getElementById('searchInput');
    
    if (searchForm && searchInput) {
        // Handle form submission
        searchForm.addEventListener('submit', function(e) {
            // If the search input is empty, prevent the default form submission
            // and redirect to the base URL to show all breeds
            if (searchInput.value.trim() === '') {
                e.preventDefault();
                window.location.href = window.location.pathname;
            }
            // Otherwise, let the form submit normally with the search parameter
        });
    }
    
    // Initialize form validation and tab navigation for the Add New Breed modal
    document.getElementById('addBreedModal').addEventListener('shown.bs.modal', function () {
        const tabs = document.querySelectorAll('.breed-form-tab');
        const sections = document.querySelectorAll('.breed-form-section');
        const breedInfoSection = document.getElementById('breed-info-section');
        const groomingPricesSection = document.getElementById('grooming-prices-section');
        const nextToGroomingPricesBtn = document.getElementById('nextToGroomingPrices');
        const backToBreedInfoBtn = document.getElementById('backToBreedInfo');
        const addBreedForm = document.getElementById('addBreedForm');
        
        // Clear validation errors when input changes
        document.querySelectorAll('#addBreedForm input, #addBreedForm select').forEach(input => {
            input.addEventListener('input', function() {
                this.classList.remove('is-invalid');
                const errorDiv = this.nextElementSibling;
                if (errorDiv && errorDiv.classList.contains('invalid-feedback')) {
                    errorDiv.textContent = '';
                }
            });
        });
        
        // Tab switching functionality
        tabs.forEach(tab => {
            tab.addEventListener('click', function() {
                const tabId = this.getAttribute('data-tab');
                
                // If trying to go to grooming prices tab, validate breed info first
                if (tabId === 'grooming-prices' && !validateBreedInfoTab()) {
                    return; // Stop if validation fails
                }
                
                // Switch tabs
                tabs.forEach(t => t.classList.remove('active'));
                this.classList.add('active');
                
                // Switch sections
                sections.forEach(section => section.classList.remove('active'));
                document.getElementById(`${tabId}-section`).classList.add('active');
            });
        });
        
        // Next button functionality
        if (nextToGroomingPricesBtn) {
            nextToGroomingPricesBtn.addEventListener('click', function() {
                if (validateBreedInfoTab()) {
                    // Switch to grooming prices tab
                    tabs.forEach(t => t.classList.remove('active'));
                    tabs[1].classList.add('active'); // Second tab
                    
                    // Switch to grooming prices section
                    sections.forEach(section => section.classList.remove('active'));
                    groomingPricesSection.classList.add('active');
                }
            });
        }
        
        // Back button functionality
        if (backToBreedInfoBtn) {
            backToBreedInfoBtn.addEventListener('click', function() {
                // Switch to breed info tab
                tabs.forEach(t => t.classList.remove('active'));
                tabs[0].classList.add('active'); // First tab
                
                // Switch to breed info section
                sections.forEach(section => section.classList.remove('active'));
                breedInfoSection.classList.add('active');
            });
        }
        
        // Form submission validation
        if (addBreedForm) {
            addBreedForm.addEventListener('submit', function(event) {
                // First validate the current tab
                const activeSection = document.querySelector('.breed-form-section.active');
                
                if (activeSection.id === 'breed-info-section') {
                    if (!validateBreedInfoTab()) {
                        event.preventDefault();
                        return;
                    }
                    
                    // If we're on the first tab and it's valid, check the second tab too
                    if (!validateGroomingPricesTab()) {
                        event.preventDefault();
                        
                        // Switch to grooming prices tab to show what needs to be filled
                        tabs.forEach(t => t.classList.remove('active'));
                        tabs[1].classList.add('active');
                        
                        sections.forEach(section => section.classList.remove('active'));
                        groomingPricesSection.classList.add('active');
                        return;
                    }
                } else if (activeSection.id === 'grooming-prices-section') {
                    if (!validateGroomingPricesTab()) {
                        event.preventDefault();
                        return;
                    }
                    
                    // Double check the first tab too
                    if (!validateBreedInfoTab()) {
                        event.preventDefault();
                        
                        // Switch to breed info tab to show what needs to be filled
                        tabs.forEach(t => t.classList.remove('active'));
                        tabs[0].classList.add('active');
                        
                        sections.forEach(section => section.classList.remove('active'));
                        breedInfoSection.classList.add('active');
                        return;
                    }
                }
                
                // If we get here, both tabs are valid and the form can be submitted
            });
        }
    });
    
    // Reset form when modal is hidden
    document.getElementById('addBreedModal').addEventListener('hidden.bs.modal', function () {
        const addBreedForm = document.getElementById('addBreedForm');
        if (addBreedForm) {
            addBreedForm.reset();
            
            // Reset validation styles
            document.querySelectorAll('#addBreedForm .is-invalid').forEach(element => {
                element.classList.remove('is-invalid');
            });
            
            document.querySelectorAll('#addBreedForm .invalid-feedback').forEach(element => {
                element.textContent = '';
            });
            
            // Clear validation messages
            document.querySelectorAll('.validation-message').forEach(element => {
                element.textContent = '';
            });
            
            // Reset image preview
            const imagePreview = document.getElementById('breedImagePreview');
            if (imagePreview) {
                imagePreview.innerHTML = '<i class="bi bi-image"></i>';
            }
            
            // Reset to first tab
            const tabs = document.querySelectorAll('.breed-form-tab');
            const sections = document.querySelectorAll('.breed-form-section');
            
            tabs.forEach(t => t.classList.remove('active'));
            tabs[0].classList.add('active');
            
            sections.forEach(section => section.classList.remove('active'));
            document.getElementById('breed-info-section').classList.add('active');
        }
    });
    
    // Initialize Services button (using Bootstrap's data attributes)
    // This should work automatically with data-bs-toggle="modal" data-bs-target="#servicesModal"
    
    // Initialize delete service buttons
    const deleteServiceButtons = document.querySelectorAll('.delete-service-btn');
    
    if (deleteServiceButtons.length > 0) {
        deleteServiceButtons.forEach(button => {
            button.addEventListener('click', function() {
                const serviceId = this.getAttribute('data-service-id');
                const serviceName = this.getAttribute('data-service-name');
                
                // Set the service ID in the confirmation modal
                document.getElementById('confirmationServiceId').value = serviceId;
                document.getElementById('confirmationItemType').value = 'service';
                
                // Update the confirmation message
                document.getElementById('confirmationMessage').textContent = `Are you sure you want to delete the "${serviceName}" service?`;
                
                // The modal will be shown automatically by Bootstrap's data attributes
            });
        });
    }
    
    // Initialize delete breed buttons
    const deleteBreedButtons = document.querySelectorAll('.delete-breed-btn');
    
    if (deleteBreedButtons.length > 0) {
        deleteBreedButtons.forEach(button => {
            button.addEventListener('click', function() {
                const breedId = this.getAttribute('data-breed-id');
                const breedName = this.getAttribute('data-breed-name');
                
                // Set the breed ID in the confirmation modal
                document.getElementById('confirmationServiceId').value = breedId;
                document.getElementById('confirmationItemType').value = 'breed';
                
                // Update the confirmation message
                document.getElementById('confirmationMessage').textContent = `Are you sure you want to delete the "${breedName}" breed?`;
                
                // The modal will be shown automatically by Bootstrap's data attributes
            });
        });
    }
    
    // Initialize confirm action button for deletion (services or breeds)
    const confirmDeleteBtn = document.getElementById('confirmActionBtn');
    
    if (confirmDeleteBtn) {
        confirmDeleteBtn.addEventListener('click', function() {
            const itemId = document.getElementById('confirmationServiceId').value;
            const itemType = document.getElementById('confirmationItemType').value;
            
            if (itemId) {
                let endpoint;
                let loadingMessage;
                
                if (itemType === 'service') {
                    endpoint = `/api/grooming-services/${itemId}/delete/`;
                    loadingMessage = 'Deleting service...';
                } else if (itemType === 'breed') {
                    endpoint = `/api/grooming-breed/${itemId}/delete/`;
                    loadingMessage = 'Deleting breed...';
                } else {
                    showNotification('Unknown item type', 'error');
                    return;
                }
                
                // Show loading indicator
                showNotification(loadingMessage, 'info');
                
                // Send delete request to the server
                fetch(endpoint, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRFToken': getCsrfToken()
                    }
                })
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`HTTP error! Status: ${response.status}`);
                    }
                    return response.json();
                })
                .then(data => {
                    if (data.status === 'success') {
                        // Close the confirmation modal
                        const confirmationModal = bootstrap.Modal.getInstance(document.getElementById('confirmationModal'));
                        confirmationModal.hide();
                        
                        // Show success notification
                        showNotification(data.message, 'success');
                        
                        if (itemType === 'service') {
                            // Remove the service from the UI
                            const serviceRow = document.querySelector(`tr[data-service-id="${itemId}"]`);
                            if (serviceRow) {
                                serviceRow.remove();
                            }
                        } else if (itemType === 'breed') {
                            // Remove the breed from the UI
                            const breedRow = document.querySelector(`tr[data-breed-id="${itemId}"]`);
                            if (breedRow) {
                                breedRow.remove();
                            }
                        }
                    } else {
                        showNotification(data.message || `Failed to delete ${itemType}`, 'error');
                    }
                })
                .catch(error => {
                    console.error('Error:', error);
                    showNotification(`An error occurred while deleting the ${itemType}`, 'error');
                });
            }
        });
    }
    
    // Close dropdown when clicking outside
    document.addEventListener('click', function(event) {
        const dropdowns = document.querySelectorAll('.dropdown-menu-container');
        dropdowns.forEach(dropdown => {
            if (dropdown.classList.contains('show') && !dropdown.contains(event.target)) {
                // Check if the click was not on the toggle button
                const toggleId = dropdown.id === 'addBreedDropdown' ? 'addBreedBtn' : 'priceCalculatorBtn';
                if (!document.getElementById(toggleId).contains(event.target)) {
                    dropdown.classList.remove('show');
                }
            }
        });
    });
    
    // Function to show notifications
    function showNotification(message, type) {
        const notificationContainer = document.querySelector('.notification-container') || document.createElement('div');
        
        if (!document.querySelector('.notification-container')) {
            notificationContainer.className = 'notification-container';
            notificationContainer.style.position = 'fixed';
            notificationContainer.style.top = '20px';
            notificationContainer.style.right = '20px';
            notificationContainer.style.zIndex = '9999';
            document.body.appendChild(notificationContainer);
        }
        
        const notification = document.createElement('div');
        notification.className = `alert alert-${type} alert-dismissible fade show`;
        notification.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        `;
        
        notificationContainer.appendChild(notification);
        
        // Auto-dismiss after 5 seconds
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                notification.remove();
            }, 300);
        }, 5000);
    }
    
    // Function to clear all notifications
    function clearNotifications() {
        const notifications = document.querySelectorAll('.notification-container .alert');
        notifications.forEach(notification => {
            notification.remove();
        });
    }
    
    // Function to edit breed prices
    function editBreedPrices(breedId, breedName) {
        console.log('editBreedPrices called with:', breedId, breedName);
        
        try {
            // Set the breed ID in the hidden field
            document.getElementById('editBreedId').value = breedId;
            
            // Set the modal title to include the breed name
            document.getElementById('editPriceModalLabel').textContent = `Edit ${breedName} Details & Prices`;
            
            // Show loading indicator
            showNotification('Loading breed details...', 'info');
            
            // The modal will be shown automatically by Bootstrap's data attributes
            
            // Fetch the breed details and prices
            console.log('Fetching breed details from API...');
            fetch(`/api/grooming-prices/${breedId}/`)
                .then(response => {
                    console.log('API response received:', response.status);
                    if (!response.ok) {
                        throw new Error(`HTTP error! Status: ${response.status}`);
                    }
                    return response.json();
                })
                .then(data => {
                    console.log('API data received:', data);
                    if (data.status === 'success') {
                        clearNotifications(); // Clear the loading notification
                        
                        // Set breed details
                        document.getElementById('editBreedName').value = data.breed_details.breed_name || '';
                        document.getElementById('editBreedSpecies').value = data.breed_details.species || 'dog';
                        document.getElementById('editSizeRange').value = data.breed_details.size_range || '';
                        document.getElementById('editFurType').value = data.breed_details.fur_type || '';
                        
                        // Display current breed image if available
                        const currentBreedImageContainer = document.getElementById('currentBreedImage');
                        currentBreedImageContainer.innerHTML = '';
                        if (data.breed_details.breed_image_url) {
                            const img = document.createElement('img');
                            img.src = data.breed_details.breed_image_url;
                            img.alt = data.breed_details.breed_name;
                            img.style.maxHeight = '100px';
                            img.className = 'img-thumbnail';
                            currentBreedImageContainer.appendChild(img);
                        }
                        
                        // Set default service prices
                        document.getElementById('editBathPrice').value = data.prices.bath_price || '';
                        document.getElementById('editBathTrimPrice').value = data.prices.bath_trim_price || '';
                        document.getElementById('editFurminatorPrice').value = data.prices.furminator_price || '';
                        document.getElementById('editFullGroomingPrice').value = data.prices.full_grooming_price || '';
                        document.getElementById('editNotes').value = data.prices.notes || '';
                        
                        // Clear existing custom service price fields
                        const customServicePricesContainer = document.getElementById('customServicePrices');
                        customServicePricesContainer.innerHTML = '';
                        
                        // Add custom service price fields
                        data.custom_services.forEach(service => {
                            const col = document.createElement('div');
                            col.className = 'col-md-3 mb-3';
                            
                            const formGroup = document.createElement('div');
                            formGroup.className = 'form-group';
                            
                            const label = document.createElement('label');
                            label.className = 'form-label';
                            label.setAttribute('for', `editCustomPrice_${service.id}`);
                            label.textContent = `${service.name} ($)`;
                            
                            const input = document.createElement('input');
                            input.type = 'number';
                            input.step = '0.01';
                            input.min = '0';
                            input.className = 'form-control custom-price-input';
                            input.id = `editCustomPrice_${service.id}`;
                            input.name = `custom_price_${service.id}`;
                            input.setAttribute('data-service-id', service.id);
                            input.value = service.price || '';
                            
                            formGroup.appendChild(label);
                            formGroup.appendChild(input);
                            col.appendChild(formGroup);
                            customServicePricesContainer.appendChild(col);
                        });
                        
                        console.log('Form populated successfully');
                    } else {
                        showNotification(data.message || 'Error loading breed details', 'danger');
                    }
                })
                .catch(error => {
                    console.error('Error fetching breed details:', error);
                    showNotification('Error loading breed details: ' + error.message, 'danger');
                });
        } catch (error) {
            console.error('Error in editBreedPrices function:', error);
            showNotification('Error: ' + error.message, 'danger');
        }
    }
    
    // Function to initialize all event handlers
    function initializeEventHandlers() {
        console.log('Initializing event handlers');
        
        // Add click event listeners to all edit buttons
        const editButtons = document.querySelectorAll('.btn-edit');
        console.log(`Found ${editButtons.length} edit buttons`);
        
        editButtons.forEach(button => {
            button.addEventListener('click', function(e) {
                e.preventDefault();
                console.log('Edit button clicked');
                
                const breedId = this.getAttribute('data-breed-id');
                const breedName = this.getAttribute('data-breed-name');
                console.log('Breed ID:', breedId, 'Breed Name:', breedName);
                
                if (breedId && breedName) {
                    editBreedPrices(breedId, breedName);
                } else {
                    showNotification('Error: Missing breed information', 'danger');
                }
            });
        });
        
        // Add click event listeners to all delete breed buttons
        const deleteBreedButtons = document.querySelectorAll('.delete-breed-btn');
        console.log(`Found ${deleteBreedButtons.length} delete breed buttons`);
        
        deleteBreedButtons.forEach(button => {
            button.addEventListener('click', function(e) {
                e.preventDefault();
                console.log('Delete button clicked');
                
                const breedId = this.getAttribute('data-breed-id');
                const breedName = this.getAttribute('data-breed-name');
                console.log('Breed ID:', breedId, 'Breed Name:', breedName);
                
                if (breedId && breedName) {
                    // Set the breed ID in the confirmation modal
                    document.getElementById('confirmationServiceId').value = breedId;
                    document.getElementById('confirmationItemType').value = 'breed';
                    
                    // Update the confirmation message
                    document.getElementById('confirmationMessage').textContent = `Are you sure you want to delete the "${breedName}" breed?`;
                    
                    // Show the confirmation modal
                    const confirmationModal = new bootstrap.Modal(document.getElementById('confirmationModal'));
                    confirmationModal.show();
                } else {
                    showNotification('Error: Missing breed information', 'danger');
                }
            });
        });
    }
    
    document.addEventListener('DOMContentLoaded', function() {
        console.log('DOM fully loaded');
        
        // Initialize all event handlers
        initializeEventHandlers();
        
        // Handle the save button click for the edit price modal
        const savePriceChangesBtn = document.getElementById('savePriceChangesBtn');
        if (savePriceChangesBtn) {
            savePriceChangesBtn.addEventListener('click', function() {
                // Get the breed ID
                const breedId = document.getElementById('editBreedId').value;
                if (!breedId) {
                    showNotification('Error: Breed ID is missing', 'danger');
                    return;
                }
                
                // Show loading indicator
                showNotification('Saving changes...', 'info');
                
                // Check if we have an image file to upload
                const breedImageInput = document.getElementById('editBreedImage');
                const hasImageFile = breedImageInput && breedImageInput.files && breedImageInput.files.length > 0;
                
                if (hasImageFile) {
                    // Use FormData for file uploads
                    const formData = new FormData(document.getElementById('editPriceForm'));
                    
                    // Send the update request with FormData
                    fetch(`/api/grooming-prices/${breedId}/update/`, {
                        method: 'POST',
                        headers: {
                            'X-CSRFToken': getCsrfToken()
                        },
                        body: formData
                    })
                    .then(handleUpdateResponse)
                    .catch(handleUpdateError);
                } else {
                    // No file upload, use JSON
                    // Collect all breed details and prices
                    const updateData = {
                        breed_name: document.getElementById('editBreedName').value.trim(),
                        species: document.getElementById('editBreedSpecies').value,
                        size_range: document.getElementById('editSizeRange').value.trim(),
                        fur_type: document.getElementById('editFurType').value.trim(),
                        bath_price: document.getElementById('editBathPrice').value || null,
                        bath_trim_price: document.getElementById('editBathTrimPrice').value || null,
                        furminator_price: document.getElementById('editFurminatorPrice').value || null,
                        full_grooming_price: document.getElementById('editFullGroomingPrice').value || null,
                        notes: document.getElementById('editNotes').value || ''
                    };
                    
                    // Validate required fields
                    if (!updateData.breed_name) {
                        showNotification('Error: Breed name is required', 'danger');
                        return;
                    }
                    
                    // Collect custom service prices
                    const customPrices = [];
                    document.querySelectorAll('#customServicePrices input').forEach(function(input) {
                        const serviceId = input.getAttribute('data-service-id');
                        const price = input.value || null;
                        
                        if (serviceId) {
                            customPrices.push({
                                service_id: serviceId,
                                price: price
                            });
                        }
                    });
                    
                    updateData.custom_prices = customPrices;
                    
                    // Send the update request
                    fetch(`/api/grooming-prices/${breedId}/update/`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-CSRFToken': getCsrfToken()
                        },
                        body: JSON.stringify(updateData)
                    })
                    .then(handleUpdateResponse)
                    .catch(handleUpdateError);
                }
            });
            
            // Helper functions for handling responses
            function handleUpdateResponse(response) {
                if (!response.ok) {
                    throw new Error(`HTTP error! Status: ${response.status}`);
                }
                return response.json().then(data => {
                    if (data.status === 'success') {
                        // Hide the modal
                        const editPriceModal = bootstrap.Modal.getInstance(document.getElementById('editPriceModal'));
                        editPriceModal.hide();
                        
                        // Show success message
                        showNotification(data.message || 'Breed details and prices updated successfully', 'success');
                        
                        // Reload the page to show updated information
                        setTimeout(() => window.location.reload(), 1500);
                    } else {
                        showNotification(data.message || 'Error updating breed details', 'danger');
                    }
                });
            }
            
            function handleUpdateError(error) {
                console.error('Error updating breed details:', error);
                showNotification('Error updating breed details: ' + error.message, 'danger');
            }
        }
        
        // Search functionality
        const searchInput = document.getElementById('searchInput');
        const searchButton = document.getElementById('searchButton');
        
        // Function to handle search
        function performSearch() {
            const searchQuery = searchInput.value.trim();
            window.location.href = `?search=${encodeURIComponent(searchQuery)}`;
        }
        
        // Search button click event
        if (searchButton) {
            searchButton.addEventListener('click', function(event) {
                event.preventDefault();
                performSearch();
            });
        }
        
        // Enter key press in search input
        if (searchInput) {
            searchInput.addEventListener('keypress', function(event) {
                if (event.key === 'Enter') {
                    event.preventDefault();
                    performSearch();
                }
            });
        }
        
        // Services specific functionality
        const addServiceBtn = document.getElementById('addServiceBtn');
        const saveServicesBtn = document.getElementById('saveServicesBtn');
        
        // Get all dropdown elements
        const addBreedBtn = document.getElementById('addBreedBtn');
        const addBreedDropdown = document.getElementById('addBreedDropdown');
        const closeAddBreedBtn = document.getElementById('closeAddBreedBtn');
        const cancelAddBreedBtn = document.getElementById('cancelAddBreedBtn');
        
        const priceCalculatorBtn = document.getElementById('priceCalculatorBtn');
        const priceCalculatorDropdown = document.getElementById('priceCalculatorDropdown');
        const closePriceCalculatorBtn = document.getElementById('closePriceCalculatorBtn');
        
        // No need to initialize display styles as they're handled by CSS
        
        const servicesBtn = document.getElementById('servicesBtn');
        
        // Function to close all dropdowns
        function closeAllDropdowns() {
            if (addBreedDropdown) addBreedDropdown.classList.remove('show');
            if (priceCalculatorDropdown) priceCalculatorDropdown.classList.remove('show');
        }
        
        // Function to toggle a dropdown
        function toggleDropdown(dropdown) {
            if (dropdown.classList.contains('show')) {
                dropdown.classList.remove('show');
            } else {
                closeAllDropdowns();
                dropdown.classList.add('show');
                
                // Center the dropdown content in the viewport
                const dropdownContent = dropdown.querySelector('.dropdown-menu-content');
                if (dropdownContent) {
                    dropdownContent.style.maxHeight = '90vh';
                    dropdownContent.style.overflowY = 'auto';
                }
            }
        }
        
        // Add New Breed button click event
        if (addBreedBtn && addBreedDropdown) {
            addBreedBtn.addEventListener('click', function(event) {
                event.preventDefault();
                toggleDropdown(addBreedDropdown);
            });
            
            // Cancel button should close the dropdown
            const cancelAddBreedBtn = document.getElementById('cancelAddBreedBtn');
            if (cancelAddBreedBtn) {
                cancelAddBreedBtn.addEventListener('click', function() {
                    addBreedDropdown.classList.remove('show');
                });
            }
        }
        
        // Price Calculator button click event
        if (priceCalculatorBtn && priceCalculatorDropdown) {
            priceCalculatorBtn.addEventListener('click', function(event) {
                event.preventDefault();
                toggleDropdown(priceCalculatorDropdown);
            });
        }
        
        // Close Price Calculator dropdown button
        if (closePriceCalculatorBtn && priceCalculatorDropdown) {
            closePriceCalculatorBtn.addEventListener('click', function() {
                priceCalculatorDropdown.classList.remove('show');
            });
        }
        
        // Services button click event
        if (servicesBtn) {
            servicesBtn.addEventListener('click', function(event) {
                event.preventDefault();
                // Open the services modal instead of a dropdown
                const servicesModal = new bootstrap.Modal(document.getElementById('servicesModal'));
                servicesModal.show();
            });
        }
        
        // Function to show notification
        function showNotification(message, type = 'success') {
            // Create notification element
            const notification = document.createElement('div');
            notification.className = `alert alert-${type} notification`;
            notification.setAttribute('role', 'alert');
            
            // Add close button
            notification.innerHTML = `
                ${message}
                <button type="button" class="btn-close notification-close" aria-label="Close"></button>
            `;
            
            // Add to document
            document.body.appendChild(notification);
            
            // Show notification
            setTimeout(() => {
                notification.classList.add('show');
            }, 10);
            
            // Add click event to close button
            const closeBtn = notification.querySelector('.notification-close');
            if (closeBtn) {
                closeBtn.addEventListener('click', () => {
                    notification.classList.remove('show');
                    setTimeout(() => {
                        if (document.body.contains(notification)) {
                            document.body.removeChild(notification);
                        }
                    }, 300);
                });
            }
            
            // Auto-remove after delay
            setTimeout(() => {
                notification.classList.remove('show');
                setTimeout(() => {
                    if (document.body.contains(notification)) {
                        document.body.removeChild(notification);
                    }
                }, 300);
            }, 5000);
        }
        
        // We're not adding an event listener for addServiceBtn here
        // The functionality is now handled exclusively in services.js to avoid conflicts
        
        // Fix for modal backdrop issue
        const servicesModal = document.getElementById('servicesModal');
        if (servicesModal) {
            servicesModal.addEventListener('hidden.bs.modal', function () {
                // Remove the modal backdrop if it's still there
                const backdrop = document.querySelector('.modal-backdrop');
                if (backdrop) {
                    backdrop.parentNode.removeChild(backdrop);
                }
                
                // Reset body styles
                document.body.classList.remove('modal-open');
                document.body.style.overflow = '';
                document.body.style.paddingRight = '';
            });
        }
        
        // Confirmation modal backdrop fix
        const confirmationModal = document.getElementById('confirmationModal');
        if (confirmationModal) {
            confirmationModal.addEventListener('hidden.bs.modal', function () {
                // Remove the modal backdrop if it's still there
                const backdrop = document.querySelector('.modal-backdrop');
                if (backdrop) {
                    backdrop.parentNode.removeChild(backdrop);
                }
                
                // Reset body styles
                document.body.classList.remove('modal-open');
                document.body.style.overflow = '';
                document.body.style.paddingRight = '';
            });
        }
        
        // Add event listeners to custom service rows
        document.querySelectorAll('#customServicesTableBody tr').forEach(function(row) {
            const deleteBtn = row.querySelector('.delete-service-btn');
            
            if (deleteBtn) {
                deleteBtn.addEventListener('click', function() {
                    // Use the custom confirmation dialog instead of browser confirm
                    const serviceId = row.getAttribute('data-service-id');
                    const serviceName = row.querySelector('.service-name').value;
                    
                    if (!serviceId) {
                        showNotification('Error: Service ID is missing', 'danger');
                        return;
                    }
                    
                    // Set up the confirmation dialog
                    const servicesModal = bootstrap.Modal.getInstance(document.getElementById('servicesModal'));
                    servicesModal.hide(); // Hide services modal first
                    
                    // Wait a bit before showing confirmation modal to avoid modal stacking issues
                    setTimeout(() => {
                        const confirmationModal = new bootstrap.Modal(document.getElementById('confirmationModal'));
                        document.getElementById('confirmationMessage').textContent = `Are you sure you want to delete the service "${serviceName}"?`;
                        document.getElementById('confirmationServiceId').value = serviceId;
                        
                        // Show the confirmation dialog
                        confirmationModal.show();
                    }, 500);
                });
            }
        });
        // Handle confirmation dialog action
        const confirmBreedActionBtn = document.getElementById('confirmActionBtn');
        if (confirmBreedActionBtn) {
            confirmBreedActionBtn.addEventListener('click', function() {
                const serviceId = document.getElementById('confirmationServiceId').value;
                const confirmationModal = bootstrap.Modal.getInstance(document.getElementById('confirmationModal'));
                
                if (!serviceId || serviceId.trim() === '') {
                    showNotification('Error: Service ID is missing', 'danger');
                    confirmationModal.hide();
                    return;
                }
                
                console.log('Deleting service with ID:', serviceId); // Debug log
                
                // Delete the service via API
                fetch('/api/services/', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRFToken': getCsrfToken()
                    },
                    body: JSON.stringify({
                        action: 'delete',
                        id: serviceId // Using 'id' parameter as expected by the backend
                    })
                })
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`HTTP error! Status: ${response.status}`);
                    }
                    return response.json();
                })
                .then(data => {
                    // Hide the confirmation modal
                    confirmationModal.hide();
                    
                    if (data.status === 'success') {
                        showNotification(data.message, 'success');
                        // Reload page to update table
                        setTimeout(() => window.location.reload(), 1500);
                    } else {
                        showNotification(data.message || 'Error deleting service', 'danger');
                    }
                })
                .catch(error => {
                    // Hide the confirmation modal
                    confirmationModal.hide();
                    
                    console.error('Error deleting service:', error);
                    showNotification('Error deleting service: ' + error.message, 'danger');
                });
            });
        }
        
        // Handle Save Changes button
        if (saveServicesBtn) {
            // Clear any existing event listeners
            const newSaveBtn = saveServicesBtn.cloneNode(true);
            saveServicesBtn.parentNode.replaceChild(newSaveBtn, saveServicesBtn);
            
            // Add new event listener
            newSaveBtn.addEventListener('click', function() {
                const servicesModal = bootstrap.Modal.getInstance(document.getElementById('servicesModal'));
                
                // Collect all service updates
                const serviceUpdates = [];
                document.querySelectorAll('#customServicesTableBody tr').forEach(function(row) {
                    const serviceId = row.getAttribute('data-service-id');
                    const serviceName = row.querySelector('.service-name').value;
                    const serviceDescription = row.querySelector('.service-description').value;
                    
                    if (serviceId) {
                        serviceUpdates.push({
                            id: serviceId,
                            name: serviceName,
                            description: serviceDescription
                        });
                    }
                });
                
                if (serviceUpdates.length > 0) {
                    // Update services one by one since the API doesn't support batch updates
                    let updatePromises = [];
                    
                    serviceUpdates.forEach(service => {
                        updatePromises.push(
                            fetch('/api/services/', {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'X-CSRFToken': getCsrfToken()
                                },
                                body: JSON.stringify({
                                    action: 'update',
                                    id: service.id,
                                    name: service.name,
                                    description: service.description
                                })
                            })
                            .then(response => {
                                if (!response.ok) {
                                    throw new Error(`HTTP error! Status: ${response.status}`);
                                }
                                return response.json();
                            })
                        );
                    });
                    
                    // Wait for all updates to complete
                    Promise.all(updatePromises)
                    .then(responses => {
                        // All promises resolved successfully
                        servicesModal.hide();
                        showNotification('Services updated successfully', 'success');
                        // Reload page to update table
                        setTimeout(() => window.location.reload(), 1500);
                    })
                    .catch(error => {
                        servicesModal.hide();
                        console.error('Error updating services:', error);
                        showNotification('Error updating services: ' + error.message, 'danger');
                    });
                } else {
                    servicesModal.hide();
                    showNotification('No changes to save', 'info');
                }
            });
        }
        
        // Fur type checkbox validation - at least one must be selected
        const furTypeCheckboxes = document.querySelectorAll('.fur-type-checkbox');
        const addBreedForm = document.getElementById('addBreedForm');
        
        if (addBreedForm) {
            addBreedForm.addEventListener('submit', function(event) {
                let furTypeSelected = false;
                
                furTypeCheckboxes.forEach(function(checkbox) {
                    if (checkbox.checked) {
                        furTypeSelected = true;
                    }
                });
                
                if (!furTypeSelected) {
                    event.preventDefault();
                    // Create a message element
                    const messageContainer = document.getElementById('message-container');
                    messageContainer.innerHTML = `
                        <div class="alert alert-danger alert-dismissible fade show" role="alert">
                            Please select at least one fur type.
                            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
                        </div>
                    `;
                    // Scroll to the top of the form to see the message
                    document.querySelector('.dropdown-content').scrollTop = 0;
                }
            });
        }
        
        // Breed image preview
        const breedImageInput = document.getElementById('breed_image');
        const breedImagePreview = document.getElementById('breedImagePreview');
        
        if (breedImageInput && breedImagePreview) {
            // Set up the image preview event listener
            breedImageInput.addEventListener('change', function() {
                if (this.files && this.files[0]) {
                    const reader = new FileReader();
                    
                    reader.onload = function(e) {
                        // Clear the preview area (including the default icon)
                        breedImagePreview.innerHTML = '';
                        
                        // Create and add the image
                        const img = document.createElement('img');
                        img.src = e.target.result;
                        img.alt = 'Breed preview';
                        img.style.width = '100%';
                        img.style.height = '100%';
                        img.style.objectFit = 'cover';
                        breedImagePreview.appendChild(img);
                    }
                    
                    reader.readAsDataURL(this.files[0]);
                }
            });
            
            // Also reset the image preview when the modal is hidden
            document.getElementById('addBreedModal').addEventListener('hidden.bs.modal', function() {
                breedImagePreview.innerHTML = '<i class="bi bi-image"></i>';
            });
        }
        
        // Add event listeners for edit buttons
        document.querySelectorAll('.btn-edit').forEach(button => {
            button.addEventListener('click', function() {
                const breedId = this.getAttribute('data-breed-id');
                const breedName = this.getAttribute('data-breed-name');
                editBreedPrices(breedId, breedName);
            });
        });
        
        // Handle custom step increment for price inputs
        const priceInputs = document.querySelectorAll('.price-input');
        
        if (priceInputs) {
            priceInputs.forEach(input => {
                // Only validate that the price is not negative
                input.addEventListener('input', function() {
                    const value = parseFloat(this.value);
                    if (!isNaN(value) && value < 0) {
                        this.value = 0;
                    }
                });
            });
        }
    });
    
    // Get the form element and save button
    const addBreedForm = document.getElementById('addBreedForm');
    const saveBreedBtn = document.getElementById('saveBreedBtn');
    
    // Add direct click handler to the save button as a backup
    if (saveBreedBtn) {
        saveBreedBtn.addEventListener('click', function(event) {
            // Prevent default only if it's not already being handled by the form submit
            if (!event.defaultPrevented) {
                event.preventDefault();
                // Manually submit the form
                const form = document.getElementById('addBreedForm');
                if (form) form.dispatchEvent(new Event('submit', {cancelable: true}));
            }
        });
    }
    
    // Handle form submission
    if (addBreedForm) {
        addBreedForm.addEventListener('submit', function(event) {
            event.preventDefault();
            
            // Clear previous messages
            const messageContainer = document.getElementById('message-container');
            if (messageContainer) {
                messageContainer.innerHTML = '';
            }
            
            // Validate both tabs
            const breedInfoValid = validateBreedInfoTab();
            const groomingPricesValid = validateGroomingPricesTab();
            
            if (breedInfoValid && groomingPricesValid) {
                // Get the save button
                const saveBreedBtn = document.getElementById('saveBreedBtn');
                
                // Create FormData object to handle file upload
                const formData = new FormData(addBreedForm);
                
                // Show loading state on button
                if (saveBreedBtn) {
                    saveBreedBtn.disabled = true;
                    saveBreedBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Saving...';
                }
                
                // Get CSRF token
                const csrftoken = document.querySelector('[name=csrfmiddlewaretoken]').value;
                
                // Submit form via AJAX
                fetch(addBreedForm.action, {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                        'X-CSRFToken': csrftoken
                    },
                    credentials: 'same-origin' // Important for CSRF
                })
                .then(response => {
                    // First check if the response is JSON
                    const contentType = response.headers.get('content-type');
                    
                    // Check for HTML response which might contain Django messages
                    if (contentType && contentType.indexOf('text/html') !== -1) {
                        return response.text().then(html => {
                            // Look for Django message in the HTML
                            const parser = new DOMParser();
                            const doc = parser.parseFromString(html, 'text/html');
                            const alerts = doc.querySelectorAll('.alert');
                            
                            if (alerts.length > 0) {
                                // Extract message from the first alert
                                const message = alerts[0].textContent.trim();
                                
                                // Return as an error object to be caught by the catch block
                                if (!response.ok) {
                                    return Promise.reject({ message: message });
                                }
                                
                                // If response was OK but there's a message, it's probably a warning
                                return { success: response.ok, message: message, warning: true };
                            }
                            
                            // No alerts found, handle as regular response
                            if (!response.ok) {
                                return Promise.reject(new Error(`HTTP error! Status: ${response.status}`));
                            }
                            
                            return { success: response.ok };
                        });
                    } else if (contentType && contentType.indexOf('application/json') !== -1) {
                        return response.json().then(data => {
                            if (!response.ok) {
                                // Server returned JSON with error details
                                return Promise.reject(data);
                            }
                            return data;
                        });
                    } else {
                        // Not JSON or HTML, handle as text
                        return response.text().then(text => {
                            if (!response.ok) {
                                return Promise.reject(new Error(`HTTP error! Status: ${response.status}, Message: ${text}`));
                            }
                            // Try to parse as JSON anyway in case content-type is wrong
                            try {
                                return JSON.parse(text);
                            } catch (e) {
                                return { success: response.ok, message: text };
                            }
                        });
                    }
                })
                .then(data => {
                    if (data.success) {
                        // Show success message
                        const messageContainer = document.getElementById('message-container');
                        if (messageContainer) {
                            messageContainer.innerHTML = '<div class="alert alert-success">Breed added successfully!</div>';
                        }
                        
                        // Close the modal after a short delay to show the success message
                        setTimeout(() => {
                            const modal = bootstrap.Modal.getInstance(document.getElementById('addBreedModal'));
                            if (modal) modal.hide();
                            
                            // Refresh the page to show the new breed
                            window.location.reload();
                        }, 800);
                    } else {
                        // Show error message
                        const messageContainer = document.getElementById('message-container');
                        if (messageContainer) {
                            messageContainer.innerHTML = `<div class="alert alert-danger">${data.message || 'An error occurred while saving the breed.'}</div>`;
                        }
                        // Reset button state
                        if (saveBreedBtn) {
                            saveBreedBtn.disabled = false;
                            saveBreedBtn.innerHTML = 'Save Breed';
                        }
                    }
                })
                .catch(error => {
                    console.error('Error:', error);
                    const messageContainer = document.getElementById('message-container');
                    if (messageContainer) {
                        // Check if error is an object with message property
                        let errorMessage = 'An error occurred while saving the breed.';
                        
                        if (error && typeof error === 'object') {
                            if (error.message) {
                                errorMessage = error.message;
                            } else if (error.error) {
                                errorMessage = error.error;
                            } else if (error.detail) {
                                errorMessage = error.detail;
                            }
                            
                            // Check for field-specific errors
                            if (error.errors) {
                                const errorsList = Object.entries(error.errors)
                                    .map(([field, msgs]) => `<li><strong>${field}:</strong> ${Array.isArray(msgs) ? msgs.join(', ') : msgs}</li>`)
                                    .join('');
                                    
                                errorMessage += `<ul class="mt-2 mb-0">${errorsList}</ul>`;
                            }
                        }
                        
                        messageContainer.innerHTML = `<div class="alert alert-danger">${errorMessage}</div>`;
                    }
                    
                    // Reset button state
                    if (saveBreedBtn) {
                        saveBreedBtn.disabled = false;
                        saveBreedBtn.innerHTML = 'Save Breed';
                    }
                });
            } else {
                // If breed info tab is not valid, switch to it
                if (!breedInfoValid) {
                    const tabs = document.querySelectorAll('.breed-form-tab');
                    const sections = document.querySelectorAll('.breed-form-section');
                    
                    tabs.forEach(t => t.classList.remove('active'));
                    tabs[0].classList.add('active');
                    
                    sections.forEach(section => section.classList.remove('active'));
                    document.getElementById('breed-info-section').classList.add('active');
                }
                // If grooming prices tab is not valid but breed info is, switch to grooming prices
                else if (!groomingPricesValid) {
                    const tabs = document.querySelectorAll('.breed-form-tab');
                    const sections = document.querySelectorAll('.breed-form-section');
                    
                    tabs.forEach(t => t.classList.remove('active'));
                    tabs[1].classList.add('active');
                    
                    sections.forEach(section => section.classList.remove('active'));
                    document.getElementById('grooming-prices-section').classList.add('active');
                }
            }
        });
    }
}); // End of DOMContentLoaded event listener