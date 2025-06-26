// Services Management JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Track changes in the modal
    window.servicesChanged = false;
    
    // Initialize toggle switches
    initializeToggleSwitches();
    
    // Initialize delete buttons
    initializeDeleteButtons();
    
    // Initialize add service button
    initializeAddServiceButton();
    
    // Initialize save changes button
    initializeSaveChangesButton();
    
    // Initialize modal close confirmation
    initializeModalCloseConfirmation();
    
    // Initialize input field change detection
    initializeInputChangeDetection();
    
    // Set initial save button state
    updateSaveButtonState();
});

/**
 * Initialize toggle switches for hiding/showing services
 */
function initializeToggleSwitches() {
    const toggleSwitches = document.querySelectorAll('.toggle-service');
    
    toggleSwitches.forEach(toggle => {
        toggle.addEventListener('change', function() {
            const serviceId = this.dataset.serviceId;
            const isVisible = this.checked;
            
            // Visual feedback
            const row = this.closest('tr');
            if (isVisible) {
                row.classList.remove('text-muted');
            } else {
                row.classList.add('text-muted');
            }
            
            // Don't update column visibility here - it will be handled by the save button
            // This prevents columns from being hidden when the modal is closed without saving
            
            // Mark that changes have been made
            window.servicesChanged = true;
            updateSaveButtonState();
        });
    });
}

/**
 * Initialize delete buttons for custom services using event delegation
 */
function initializeDeleteButtons() {
    // Use event delegation to handle all delete buttons, including dynamically added ones
    const customServicesSection = document.getElementById('customServicesSection');
    
    if (customServicesSection) {
        customServicesSection.addEventListener('click', function(e) {
            // Check if the clicked element is a delete button or its child (icon)
            const deleteBtn = e.target.closest('.delete-service-btn');
            
            if (deleteBtn) {
                const row = deleteBtn.closest('tr');
                const serviceId = row.dataset.serviceId;
                const serviceName = row.querySelector('.service-name')?.value || row.cells[0].textContent.trim();
                
                // Prevent the default action and stop propagation
                e.preventDefault();
                e.stopPropagation();
                
                // Show custom confirmation dialog
                showCustomAlert(
                    'Delete Service', 
                    `Are you sure you want to delete "${serviceName}"? This will remove the service from all pricing tables.`,
                    'Delete', 
                    'Cancel',
                    function() {
                        // User confirmed deletion
                        if (row.classList.contains('new-service')) {
                            // For newly added services, just remove the row
                            row.remove();
                        } else {
                            // For existing services, mark as deleting
                            row.classList.add('deleting');
                            row.style.opacity = '0.5';
                        }
                        
                        // Mark that changes have been made
                        window.servicesChanged = true;
                        updateSaveButtonState();
                    }
                );
            }
        });
    }
}

/**
 * Initialize add service button
 */
function initializeAddServiceButton() {
    const addServiceBtn = document.getElementById('addServiceBtn');
    const newServiceName = document.getElementById('newServiceName');
    const newServiceDescription = document.getElementById('newServiceDescription');
    const customServicesTableBody = document.getElementById('customServicesTableBody');
    
    // Function to reset validation styling
    function resetValidation() {
        newServiceName.classList.remove('is-invalid');
        if (newServiceName.nextElementSibling && newServiceName.nextElementSibling.classList.contains('invalid-feedback')) {
            newServiceName.nextElementSibling.remove();
        }
    }
    
    // Add event listener to reset validation when typing
    newServiceName.addEventListener('input', resetValidation);
    newServiceName.addEventListener('focus', resetValidation);
    
    if (addServiceBtn && customServicesTableBody) {
        addServiceBtn.addEventListener('click', function() {
            // Disable button temporarily to prevent double clicks
            addServiceBtn.disabled = true;
            
            const serviceName = newServiceName.value.trim();
            
            if (!serviceName) {
                // Add validation styling instead of alert
                newServiceName.classList.add('is-invalid');
                
                // Add feedback message if it doesn't exist
                if (!newServiceName.nextElementSibling || !newServiceName.nextElementSibling.classList.contains('invalid-feedback')) {
                    const feedback = document.createElement('div');
                    feedback.classList.add('invalid-feedback');
                    feedback.textContent = 'Please enter a service name';
                    newServiceName.parentNode.insertBefore(feedback, newServiceName.nextSibling);
                }
                
                // Focus on the input field
                newServiceName.focus();
                
                // Re-enable the button after a short delay
                setTimeout(() => {
                    addServiceBtn.disabled = false;
                }, 500);
                
                return;
            }
            
            // Create a new row for the custom service
            const newRow = document.createElement('tr');
            newRow.classList.add('new-service');
            newRow.dataset.serviceId = 'new_' + Date.now(); // Temporary ID
            
            newRow.innerHTML = `
                <td>
                    <input type="text" class="form-control service-name" value="${serviceName}" required>
                </td>
                <td class="service-description-cell">
                    <input type="text" class="form-control service-description" value="${newServiceDescription.value || ''}">
                    <button type="button" class="btn btn-danger btn-sm delete-service-btn">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
                <td class="text-center">
                    <div class="form-check form-switch d-flex justify-content-center">
                        <input class="form-check-input toggle-service" type="checkbox" checked>
                    </div>
                </td>
            `;
            
            // Add the new row to the table
            customServicesTableBody.appendChild(newRow);
            
            // Clear the input fields
            newServiceName.value = '';
            newServiceDescription.value = '';
            
            // Initialize the toggle switch for the new row
            const toggleSwitch = newRow.querySelector('.toggle-service');
            toggleSwitch.addEventListener('change', function() {
                window.servicesChanged = true;
                updateSaveButtonState();
            });
            
            // Mark that changes have been made
            window.servicesChanged = true;
            updateSaveButtonState();
        });
    }
}

/**
 * Initialize save changes button
 */
function initializeSaveChangesButton() {
    const saveBtn = document.getElementById('saveServicesBtn');
    
    if (saveBtn) {
        saveBtn.addEventListener('click', function() {
            // Disable the button and show loading state
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Saving...';
            
            // Reset the changes flag
            window.servicesChanged = false;
            
            // Collect all services data
            const services = [];
            
            // Default services (need to update visibility and description)
            document.querySelectorAll('#defaultServicesTableBody tr').forEach(row => {
                const serviceId = row.dataset.serviceId;
                const isHidden = !row.querySelector('.toggle-service').checked;
                const description = row.querySelector('.service-description').value;
                
                services.push({
                    id: serviceId,
                    is_hidden: isHidden,
                    description: description,
                    action: 'update'
                });
            });
            
            // Custom services
            document.querySelectorAll('#customServicesTableBody tr').forEach(row => {
                const serviceId = row.dataset.serviceId;
                const name = row.querySelector('.service-name').value;
                const description = row.querySelector('.service-description').value;
                const isHidden = !row.querySelector('.toggle-service').checked;
                const isDeleting = row.classList.contains('deleting');
                const isNew = row.classList.contains('new-service');
                
                let action = 'update';
                if (isDeleting) {
                    action = 'delete';
                } else if (isNew) {
                    action = 'create';
                }
                
                services.push({
                    id: serviceId,
                    name: name,
                    description: description,
                    is_hidden: isHidden,
                    action: action
                });
            });
            
            // Send data to server
            fetch('/api/services/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCsrfToken()
                },
                body: JSON.stringify({ services: services })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success === true) {
                    // Reload the page to show updated services
                    window.location.reload();
                } else {
                    // Show custom error message instead of alert
                    const errorMessage = data.message || 'An error occurred while saving changes';
                    showCustomAlert(
                        'Error', 
                        errorMessage,
                        'OK', 
                        null,
                        function() {
                            // Re-enable the button and hide spinner
                            saveBtn.disabled = false;
                            saveBtn.innerHTML = 'Save Changes';
                        }
                    );
                }
            })
            .catch(error => {
                console.error('Error:', error);
                
                // Show custom error message instead of alert
                showCustomAlert(
                    'Error', 
                    'An error occurred while saving changes. Please try again.',
                    'OK', 
                    null,
                    function() {
                        // Re-enable the button and hide spinner
                        saveBtn.disabled = false;
                        saveBtn.innerHTML = 'Save Changes';
                    }
                );
            });
        });
    }
}

/**
 * Initialize modal close confirmation
 */
function initializeModalCloseConfirmation() {
    const modal = document.getElementById('servicesModal');
    if (!modal) return;
    
    // Store original state of the modal content when opened
    let originalModalContent = null;
    
    // Save the original state when the modal is shown
    modal.addEventListener('shown.bs.modal', function() {
        // Store the original HTML content of the modal body
        originalModalContent = modal.querySelector('.modal-body').innerHTML;
    });
    
    const closeButtons = modal.querySelectorAll('[data-bs-dismiss="modal"]');
    
    // Function to reset modal content and state
    function resetModalContent() {
        if (originalModalContent) {
            modal.querySelector('.modal-body').innerHTML = originalModalContent;
            
            // Re-initialize all event handlers for the fresh content
            initializeToggleSwitches();
            initializeDeleteButtons();
            initializeInputChangeDetection();
            
            // Reset changes flag
            window.servicesChanged = false;
            updateSaveButtonState();
        }
    }
    
    // Function to properly close the modal
    function closeModalProperly() {
        // Reset changes flag
        window.servicesChanged = false;
        
        // Reset modal content to original state
        resetModalContent();
        
        // Close the modal
        const modalInstance = bootstrap.Modal.getInstance(modal);
        modalInstance.hide();
        
        // Remove backdrop manually
        setTimeout(() => {
            const backdrop = document.querySelector('.modal-backdrop');
            if (backdrop) {
                backdrop.remove();
                document.body.classList.remove('modal-open');
                document.body.style.paddingRight = '';
            }
        }, 200);
    }
    
    // Add event listeners to all close buttons
    closeButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            if (window.servicesChanged) {
                e.preventDefault();
                e.stopPropagation();
                
                // Show custom alert instead of browser confirm
                showCustomAlert(
                    'Unsaved Changes', 
                    'You have unsaved changes. Are you sure you want to close without saving?',
                    'Yes, Close', 
                    'Cancel',
                    closeModalProperly
                );
            } else {
                // If no changes, just reset and close
                resetModalContent();
            }
        });
    });
    
    // Also handle the X button and backdrop clicks
    modal.addEventListener('hide.bs.modal', function(e) {
        if (window.servicesChanged && e.target === modal) {
            e.preventDefault();
            e.stopPropagation();
            
            // Show custom alert
            showCustomAlert(
                'Unsaved Changes', 
                'You have unsaved changes. Are you sure you want to close without saving?',
                'Yes, Close', 
                'Cancel',
                closeModalProperly
            );
        } else if (!window.servicesChanged && e.target === modal) {
            // If no changes but modal is closing, reset content
            resetModalContent();
        }
    });
}

/**
 * Initialize change detection for input fields (service names and descriptions)
 */
function initializeInputChangeDetection() {
    // Add event listeners to all service description inputs (both default and custom)
    const descriptionInputs = document.querySelectorAll('.service-description');
    descriptionInputs.forEach(input => {
        input.addEventListener('input', function() {
            // Mark that changes have been made
            window.servicesChanged = true;
            updateSaveButtonState();
        });
    });
    
    // Add event listeners to all service name inputs (custom services only)
    const nameInputs = document.querySelectorAll('.service-name');
    nameInputs.forEach(input => {
        input.addEventListener('input', function() {
            // Mark that changes have been made
            window.servicesChanged = true;
            updateSaveButtonState();
        });
    });
    
    // Add event delegation for dynamically added inputs
    document.addEventListener('input', function(event) {
        if (event.target.classList.contains('service-description') || 
            event.target.classList.contains('service-name')) {
            // Mark that changes have been made
            window.servicesChanged = true;
            updateSaveButtonState();
        }
    });
}

/**
 * Update save button state based on whether changes have been made
 */
function updateSaveButtonState() {
    const saveBtn = document.getElementById('saveServicesBtn');
    if (saveBtn) {
        if (window.servicesChanged) {
            saveBtn.classList.remove('btn-secondary');
            saveBtn.classList.add('btn-primary');
            saveBtn.disabled = false;
        } else {
            saveBtn.classList.remove('btn-primary');
            saveBtn.classList.add('btn-secondary');
            saveBtn.disabled = true;
        }
    }
}

/**
 * Get CSRF token from the page
 */
/**
 * Show a custom alert/confirmation dialog
 * This is a completely custom implementation that doesn't rely on Bootstrap's modal system
 * to avoid backdrop issues with nested modals
 */
function showCustomAlert(title, message, confirmText, cancelText, onConfirm) {
    // Remove any existing alert dialog
    const existingDialog = document.getElementById('customAlertDialog');
    if (existingDialog) {
        document.body.removeChild(existingDialog);
    }
    
    // Create a container for our custom dialog
    const dialogContainer = document.createElement('div');
    dialogContainer.id = 'customAlertDialog';
    dialogContainer.style.position = 'fixed';
    dialogContainer.style.top = '0';
    dialogContainer.style.left = '0';
    dialogContainer.style.width = '100%';
    dialogContainer.style.height = '100%';
    dialogContainer.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
    dialogContainer.style.display = 'flex';
    dialogContainer.style.alignItems = 'center';
    dialogContainer.style.justifyContent = 'center';
    dialogContainer.style.zIndex = '2000'; // Higher than Bootstrap's modal z-index
    
    // Create the dialog content
    const dialogContent = document.createElement('div');
    dialogContent.style.backgroundColor = '#fff';
    dialogContent.style.borderRadius = '5px';
    dialogContent.style.width = '400px';
    dialogContent.style.maxWidth = '90%';
    dialogContent.style.boxShadow = '0 4px 8px rgba(0, 0, 0, 0.1)';
    
    // Create the header
    const dialogHeader = document.createElement('div');
    dialogHeader.style.padding = '1rem';
    dialogHeader.style.borderBottom = '1px solid #dee2e6';
    dialogHeader.style.display = 'flex';
    dialogHeader.style.justifyContent = 'space-between';
    dialogHeader.style.alignItems = 'center';
    
    const dialogTitle = document.createElement('h5');
    dialogTitle.textContent = title;
    dialogTitle.style.margin = '0';
    dialogTitle.style.fontWeight = 'bold';
    
    const closeButton = document.createElement('button');
    closeButton.innerHTML = '&times;';
    closeButton.style.background = 'none';
    closeButton.style.border = 'none';
    closeButton.style.fontSize = '1.5rem';
    closeButton.style.fontWeight = 'bold';
    closeButton.style.cursor = 'pointer';
    closeButton.style.padding = '0';
    closeButton.style.lineHeight = '1';
    
    dialogHeader.appendChild(dialogTitle);
    dialogHeader.appendChild(closeButton);
    
    // Create the body
    const dialogBody = document.createElement('div');
    dialogBody.style.padding = '1rem';
    
    const messageElement = document.createElement('p');
    messageElement.textContent = message;
    messageElement.style.margin = '0';
    
    dialogBody.appendChild(messageElement);
    
    // Create the footer
    const dialogFooter = document.createElement('div');
    dialogFooter.style.padding = '1rem';
    dialogFooter.style.borderTop = '1px solid #dee2e6';
    dialogFooter.style.display = 'flex';
    dialogFooter.style.justifyContent = 'flex-end';
    dialogFooter.style.gap = '0.5rem';
    
    const cancelButton = document.createElement('button');
    cancelButton.textContent = cancelText || 'Cancel';
    cancelButton.className = 'btn btn-secondary';
    
    const confirmButton = document.createElement('button');
    confirmButton.textContent = confirmText;
    confirmButton.className = 'btn btn-primary';
    
    dialogFooter.appendChild(cancelButton);
    dialogFooter.appendChild(confirmButton);
    
    // Assemble the dialog
    dialogContent.appendChild(dialogHeader);
    dialogContent.appendChild(dialogBody);
    dialogContent.appendChild(dialogFooter);
    dialogContainer.appendChild(dialogContent);
    
    // Add to the DOM
    document.body.appendChild(dialogContainer);
    
    // Function to close the dialog
    function closeDialog(runCallback) {
        // Add a fade-out effect
        dialogContainer.style.opacity = '0';
        dialogContainer.style.transition = 'opacity 0.2s';
        
        // Remove from DOM after animation
        setTimeout(() => {
            if (dialogContainer.parentNode) {
                dialogContainer.parentNode.removeChild(dialogContainer);
            }
            
            // Run callback if needed
            if (runCallback && typeof onConfirm === 'function') {
                onConfirm();
            }
        }, 200);
    }
    
    // Add event listeners
    closeButton.addEventListener('click', () => closeDialog(false));
    cancelButton.addEventListener('click', () => closeDialog(false));
    confirmButton.addEventListener('click', () => closeDialog(true));
    
    // Prevent clicks on the backdrop from closing the dialog
    dialogContainer.addEventListener('click', (e) => {
        if (e.target === dialogContainer) {
            // Do nothing - we don't want to close on backdrop click
            // This prevents accidental dismissal
        }
    });
    
    // Add a fade-in effect
    dialogContainer.style.opacity = '0';
    setTimeout(() => {
        dialogContainer.style.opacity = '1';
        dialogContainer.style.transition = 'opacity 0.2s';
    }, 10);
}

function getCsrfToken() {
    return document.querySelector('input[name="csrfmiddlewaretoken"]').value;
}


