/**
 * Service Sync JavaScript
 * This script handles syncing custom services between the Manage Services menu and the Add New Breed form
 * and manages the display of custom service prices in the grooming prices table
 */

document.addEventListener('DOMContentLoaded', function() {
    // Initialize service sync
    initializeServiceSync();
    
    // Clean up old localStorage data
    cleanupLocalStorage();
});

/**
 * Clean up old localStorage data to prevent accumulation
 */
function cleanupLocalStorage() {
    const currentTime = Date.now();
    const oneWeekAgo = currentTime - (7 * 24 * 60 * 60 * 1000); // One week in milliseconds
    
    // Get all localStorage keys
    const keys = Object.keys(localStorage);
    
    // Find timestamp-based keys that are older than one week
    keys.forEach(key => {
        // Extract timestamp from keys like 'new_breed_1623456789'
        if (key.startsWith('new_breed_')) {
            const timestampMatch = key.match(/new_breed_(\d+)/);
            if (timestampMatch && timestampMatch[1]) {
                const timestamp = parseInt(timestampMatch[1]);
                if (timestamp < oneWeekAgo) {
                    // This is an old entry, remove it and related entries
                    console.log(`Removing old localStorage entry: ${key}`);
                    localStorage.removeItem(key);
                    
                    // Also remove any service price entries with this timestamp
                    keys.forEach(serviceKey => {
                        if (serviceKey.includes(`_${timestamp}_`)) {
                            localStorage.removeItem(serviceKey);
                        }
                    });
                }
            }
        }
    });
}

/**
 * Initialize service sync functionality
 */
function initializeServiceSync() {
    // Function to validate price inputs
    function validatePriceInput(inputElement) {
        // Remove any existing feedback elements
        const parentContainer = inputElement.closest('.price-input-container');
        if (parentContainer) {
            const existingFeedback = parentContainer.querySelector('.price-feedback');
            if (existingFeedback) {
                existingFeedback.remove();
            }
        }
        
        // Check if the input is valid
        if (inputElement.value) {
            const value = parseFloat(inputElement.value);
            if (isNaN(value) || value < 0) {
                // Create error feedback
                const feedback = document.createElement('div');
                feedback.className = 'price-feedback text-danger small mt-1';
                feedback.textContent = 'Please enter a valid price';
                
                // Add the feedback after the input container
                if (parentContainer && parentContainer.parentNode) {
                    parentContainer.parentNode.insertBefore(feedback, parentContainer.nextSibling);
                }
                
                return false;
            }
        }
        
        return true;
    }
    // Function to create a price field for a custom service
    function createCustomServicePriceField(serviceId, serviceName) {
        // Create the container div
        const priceField = document.createElement('div');
        priceField.className = 'price-field custom-service-field';
        priceField.dataset.serviceId = serviceId;
        
        // Create the row div
        const priceFieldRow = document.createElement('div');
        priceFieldRow.className = 'price-field-row';
        
        // Create the label
        const label = document.createElement('label');
        label.className = 'price-label';
        label.htmlFor = `custom_price_${serviceId}`;
        label.textContent = serviceName;
        
        // Create the input container
        const inputContainer = document.createElement('div');
        inputContainer.className = 'input-group price-input-container';
        
        // Create the dollar sign span
        const dollarSign = document.createElement('span');
        dollarSign.className = 'input-group-text';
        dollarSign.textContent = '$';
        
        // Create the input field
        const input = document.createElement('input');
        input.type = 'number';
        input.id = `custom_price_${serviceId}`;
        input.name = `custom_price_${serviceId}`;
        input.className = 'form-control price-input';
        input.step = 'any';
        input.min = '0';
        input.placeholder = '-';
        input.inputMode = 'decimal';
        input.dataset.step = '5';
        
        // Add validation event listener
        input.addEventListener('input', function(e) {
            validatePriceInput(e.target);
        });
        
        // Assemble the components
        inputContainer.appendChild(dollarSign);
        inputContainer.appendChild(input);
        
        priceFieldRow.appendChild(label);
        priceFieldRow.appendChild(inputContainer);
        
        priceField.appendChild(priceFieldRow);
        
        return priceField;
    }
    
    // Function to update the custom services in the breed form
    function updateBreedFormCustomServices() {
        const customServicesContainer = document.getElementById('custom-services-container');
        if (!customServicesContainer) return;
        
        // Clear existing custom services
        customServicesContainer.innerHTML = '';
        
        // Get all custom services from the Manage Services modal
        const customServicesSection = document.getElementById('customServicesSection');
        if (!customServicesSection) return;
        
        // Only get rows that have a serviceId attribute and are not being deleted
        // This excludes header rows and the "Add New Service" row
        const customServiceRows = customServicesSection.querySelectorAll('tr[data-service-id]:not(.deleting)');
        
        // Add each custom service to the breed form
        customServiceRows.forEach(row => {
            const serviceId = row.dataset.serviceId;
            // Skip if no serviceId (shouldn't happen due to our selector, but just in case)
            if (!serviceId) return;
            
            const serviceNameInput = row.querySelector('.service-name');
            const serviceName = serviceNameInput ? serviceNameInput.value : row.cells[0].textContent.trim();
            
            // Create and add the price field for this service
            const priceField = createCustomServicePriceField(serviceId, serviceName);
            customServicesContainer.appendChild(priceField);
        });
    }
    
    // Initial sync when page loads
    updateBreedFormCustomServices();
    
    // Function to update prices in the grooming prices table
    function updatePricesInTable() {
        console.log('Updating prices in table...');
        
        // Check if we have any custom service prices to display
        const hasCustomPrices = Object.keys(localStorage).some(key => key.includes('_service_') && key.includes('_price'));
        if (!hasCustomPrices) {
            console.log('No custom service prices found in localStorage');
            return;
        }
        
        // Get all custom service headers in the table
        const customServiceHeaders = document.querySelectorAll('.prices-table th.service-header:not([data-service-id="1"]):not([data-service-id="2"]):not([data-service-id="3"]):not([data-service-id="4"])');
        console.log(`Found ${customServiceHeaders.length} custom service headers`);
        
        // Process each custom service column
        customServiceHeaders.forEach(header => {
            const serviceId = header.dataset.serviceId;
            if (!serviceId) {
                console.log('Service header missing service ID');
                return;
            }
            
            const serviceName = header.textContent.trim();
            console.log(`Processing custom service: ${serviceName} (ID: ${serviceId})`);
            
            // Find the column index
            const headerRow = header.closest('tr');
            const columnIndex = Array.from(headerRow.children).indexOf(header);
            console.log(`Service ${serviceName} is at column index ${columnIndex}`);
            
            // Get all breed rows
            const breedRows = document.querySelectorAll('.prices-table tbody tr');
            console.log(`Found ${breedRows.length} breed rows`);
            
            // For each breed row, update the cell at this column index
            breedRows.forEach((row, rowIndex) => {
                // Get the breed ID from the edit button
                const editButton = row.querySelector('.btn-edit');
                if (!editButton) {
                    console.log(`Row ${rowIndex} has no edit button`);
                    return;
                }
                
                const breedId = editButton.getAttribute('data-breed-id');
                if (!breedId) {
                    console.log(`Row ${rowIndex} edit button has no breed ID`);
                    return;
                }
                
                // Get the breed name from the first cell
                const breedNameCell = row.cells[0];
                const breedNameElement = breedNameCell ? breedNameCell.querySelector('.breed-name span:first-child') : null;
                const breedName = breedNameElement ? breedNameElement.textContent.trim() : '';
                console.log(`Row ${rowIndex} has breed ID ${breedId} and name "${breedName}"`);
                
                // Get the cell at this column index
                if (columnIndex >= 0 && columnIndex < row.cells.length) {
                    const cell = row.cells[columnIndex];
                    
                    // Check if the cell already has a price (from the database)
                    const currentText = cell.textContent.trim();
                    // Remove any trailing dash that might be present
                    if (currentText && currentText !== '-') {
                        // If the cell has a price but also has a trailing dash, fix it
                        if (currentText.endsWith(' -')) {
                            const cleanPrice = currentText.replace(' -', '');
                            cell.textContent = cleanPrice;
                            console.log(`Fixed price display for breed ${breedId}, service ${serviceId}: ${cleanPrice}`);
                        } else {
                            // Cell already has a clean price from the database, don't modify it
                            console.log(`Cell for breed ${breedId}, service ${serviceId} already has price: ${currentText}`);
                        }
                        return;
                    }
                    
                    // Try to get the breed-specific price from localStorage
                    const breedSpecificPrice = localStorage.getItem(`breed_${breedId}_service_${serviceId}_price`);
                    if (breedSpecificPrice) {
                        console.log(`Setting breed-specific price for breed ${breedId}, service ${serviceId}: $${breedSpecificPrice}`);
                        cell.textContent = `$${breedSpecificPrice}`;
                        cell.classList.add('price-updated');
                        return;
                    }
                    
                    // For newly added breeds, check if this is the one we just added
                    const lastTimestamp = localStorage.getItem('last_new_breed_timestamp');
                    if (lastTimestamp && breedName) {
                        const storedBreedName = localStorage.getItem(`new_breed_${lastTimestamp}`);
                        console.log(`Checking if "${breedName}" matches stored name "${storedBreedName}"`);
                        
                        // If this is the breed we just added and we have a price for this service
                        if (storedBreedName && breedName === storedBreedName) {
                            const newBreedPrice = localStorage.getItem(`new_breed_${lastTimestamp}_service_${serviceId}`);
                            if (newBreedPrice) {
                                console.log(`Setting price for new breed ${breedName}, service ${serviceId}: $${newBreedPrice}`);
                                cell.textContent = `$${newBreedPrice}`;
                                cell.classList.add('price-updated-new');
                                
                                // Now that we've found and updated the new breed,
                                // save this price with the actual breed ID for future reference
                                localStorage.setItem(`breed_${breedId}_service_${serviceId}_price`, newBreedPrice);
                            }
                        }
                    }
                }
            });
        });
    }
    
    // Function to handle price display in cells
    function handlePriceDisplay() {
        console.log('Handling price display in cells');
        
        // Get all service columns
        const serviceCells = document.querySelectorAll('.service-column');
        
        serviceCells.forEach(cell => {
            const priceElement = cell.querySelector('.price-value');
            const dashElement = cell.querySelector('.empty-price');
            
            if (priceElement && dashElement) {
                // If we have a price, hide the dash
                if (priceElement.textContent.trim() !== '') {
                    dashElement.style.display = 'none';
                    console.log('Found price, hiding dash');
                } else {
                    // If no price, hide the price element and show the dash
                    priceElement.style.display = 'none';
                    console.log('No price, showing dash');
                }
            }
            
            // Also clean up any cells that might have a trailing dash
            const text = cell.textContent.trim();
            if (text.includes('$') && text.endsWith(' -')) {
                // Remove the trailing dash
                const cleanPrice = text.replace(' -', '');
                cell.textContent = cleanPrice;
                console.log(`Fixed price display: ${text} -> ${cleanPrice}`);
            }
        });
    }
    
    // Update prices when the page loads
    updatePricesInTable();
    
    // Handle price display (show dash or price, not both)
    setTimeout(handlePriceDisplay, 500);
    
    // Listen for the Add New Breed modal being shown to sync services
    const addBreedModal = document.getElementById('addBreedModal');
    if (addBreedModal) {
        addBreedModal.addEventListener('show.bs.modal', updateBreedFormCustomServices);
    }
    
    // Listen for changes in the Services modal
    const saveServicesBtn = document.getElementById('saveServicesBtn');
    if (saveServicesBtn) {
        saveServicesBtn.addEventListener('click', function() {
            // After saving services, update the breed form
            setTimeout(updateBreedFormCustomServices, 100);
        });
    }
    
    // Listen for service additions
    const addServiceBtn = document.getElementById('addServiceBtn');
    if (addServiceBtn) {
        addServiceBtn.addEventListener('click', function() {
            // After adding a service, update the breed form
            // Use setTimeout to ensure the service is added to the DOM first
            setTimeout(updateBreedFormCustomServices, 100);
        });
    }
    
    // Listen for service deletions using event delegation
    const customServicesSection = document.getElementById('customServicesSection');
    if (customServicesSection) {
        customServicesSection.addEventListener('click', function(e) {
            // Check if the clicked element is a delete button or its child (icon)
            const deleteBtn = e.target.closest('.delete-service-btn');
            
            if (deleteBtn) {
                // After service deletion, update the breed form
                // Use setTimeout to ensure the service is removed from the DOM first
                setTimeout(updateBreedFormCustomServices, 100);
            }
        });
    }
    
    // Listen for the confirmation of service deletion
    const confirmActionBtn = document.getElementById('confirmActionBtn');
    if (confirmActionBtn) {
        confirmActionBtn.addEventListener('click', function() {
            // After confirming service deletion, update the breed form
            setTimeout(updateBreedFormCustomServices, 100);
        });
    }
    
    // Listen for the Add New Breed form submission to save custom service prices
    const addBreedForm = document.getElementById('addBreedForm');
    if (addBreedForm) {
        // Add a submit event listener (this won't override existing handlers)
        addBreedForm.addEventListener('submit', function(e) {
            console.log('Form submission detected');
            
            // Get all price inputs (both default and custom)
            const allPriceInputs = document.querySelectorAll('.price-input');
            const customServiceInputs = document.querySelectorAll('.custom-service-field input');
            console.log(`Found ${customServiceInputs.length} custom service inputs`);
            
            // Validate all price inputs first
            let hasInvalidInputs = false;
            allPriceInputs.forEach(input => {
                if (!validatePriceInput(input)) {
                    hasInvalidInputs = true;
                }
            });
            
            // If there are invalid inputs, prevent form submission
            if (hasInvalidInputs) {
                e.preventDefault();
                console.log('Form submission prevented due to invalid price inputs');
                
                // Show an alert to the user
                const alertContainer = document.createElement('div');
                alertContainer.className = 'alert alert-danger alert-dismissible fade show mt-3';
                alertContainer.setAttribute('role', 'alert');
                alertContainer.innerHTML = `
                    <strong>Error!</strong> Please correct the invalid price inputs before submitting.
                    <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
                `;
                
                // Add the alert to the form
                const firstFormGroup = addBreedForm.querySelector('.form-group');
                if (firstFormGroup) {
                    addBreedForm.insertBefore(alertContainer, firstFormGroup);
                }
                
                return;
            }
            
            // Get the breed ID if we're editing an existing breed
            const breedIdField = document.getElementById('id_breed_id');
            const breedId = breedIdField ? breedIdField.value : null;
            
            // Get the breed name to help identify new breeds after submission
            const breedNameField = document.getElementById('breed');
            const breedName = breedNameField ? breedNameField.value : '';
            console.log(`Breed name: ${breedName}, Breed ID: ${breedId || 'new'}`);
            
            // Generate a timestamp for this submission
            const timestamp = Date.now();
            localStorage.setItem('last_new_breed_timestamp', timestamp);
            
            if (breedName) {
                localStorage.setItem(`new_breed_${timestamp}`, breedName);
            }
            
            // Store the custom service prices
            const customPrices = {};
            
            // Process each custom service input
            customServiceInputs.forEach(input => {
                if (input) {
                    // Get the service ID from the parent element
                    const serviceId = input.closest('.custom-service-field').dataset.serviceId;
                    if (serviceId) {
                        // Ensure the input has the correct name for backend processing
                        input.name = `custom_price_${serviceId}`;
                        
                        // Store the price if it has a value
                        if (input.value) {
                            console.log(`Custom service ${serviceId} price: $${input.value}`);
                            
                            // Store in our tracking object
                            customPrices[serviceId] = input.value;
                            
                            // Store with timestamp for new breed identification
                            localStorage.setItem(`new_breed_${timestamp}_service_${serviceId}`, input.value);
                            
                            // If we have a breed ID, also store with that
                            if (breedId) {
                                localStorage.setItem(`breed_${breedId}_service_${serviceId}_price`, input.value);
                            }
                        }
                    }
                }
            });
            
            // Store the list of services with prices
            if (Object.keys(customPrices).length > 0) {
                localStorage.setItem(`new_breed_${timestamp}_services`, JSON.stringify(Object.keys(customPrices)));
                console.log(`Stored prices for ${Object.keys(customPrices).length} custom services`);
            }
            
            // Set a flag to update prices after form submission and page refresh
            localStorage.setItem('update_prices_on_load', 'true');
            
            // Add a visual indicator that the form is being submitted
            const submitButton = addBreedForm.querySelector('button[type="submit"]');
            if (submitButton) {
                const originalText = submitButton.innerHTML;
                submitButton.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Saving...';
                submitButton.disabled = true;
                
                // Restore the button after submission (in case something prevents the page from reloading)
                setTimeout(() => {
                    submitButton.innerHTML = originalText;
                    submitButton.disabled = false;
                }, 5000);
            }
        });
    }
    
    // Check if we need to update prices after page load (after form submission)
    if (localStorage.getItem('update_prices_on_load') === 'true') {
        // Clear the flag
        localStorage.removeItem('update_prices_on_load');
        
        // Use a retry mechanism instead of multiple fixed timeouts
        let retryCount = 0;
        const maxRetries = 3;
        
        function attemptPriceUpdate() {
            console.log(`Attempting price update (attempt ${retryCount + 1} of ${maxRetries})`);
            updatePricesInTable();
            
            // Check if any prices were updated
            const updatedPrices = document.querySelectorAll('.price-updated, .price-updated-new');
            
            if (updatedPrices.length === 0 && retryCount < maxRetries) {
                retryCount++;
                setTimeout(attemptPriceUpdate, 1000);
            } else if (updatedPrices.length > 0) {
                console.log(`Successfully updated ${updatedPrices.length} prices`);
            } else {
                console.log('Failed to update prices after maximum retries');
            }
        }
        
        // Start the first attempt with a short delay
        setTimeout(attemptPriceUpdate, 500);
    }
    
    // When editing a breed, pre-fill custom service prices if available
    function populateCustomServicePrices() {
        const breedId = document.getElementById('id_breed_id') ? 
            document.getElementById('id_breed_id').value : null;
        
        if (!breedId) return;
        
        // Get all custom service price inputs
        const customServiceInputs = document.querySelectorAll('.custom-service-field input');
        
        // Fill each input with stored price if available
        customServiceInputs.forEach(input => {
            const serviceId = input.closest('.custom-service-field').dataset.serviceId;
            const storedPrice = localStorage.getItem(`breed_${breedId}_service_${serviceId}_price`);
            
            if (storedPrice) {
                input.value = storedPrice;
            }
        });
    }
    
    // Call this function when the Add New Breed modal is shown
    if (addBreedModal) {
        addBreedModal.addEventListener('show.bs.modal', function() {
            // Wait for the custom services to be added to the form
            setTimeout(populateCustomServicePrices, 200);
        });
    }
}
