/**
 * Get CSRF token from cookies
 */
function getCsrfToken() {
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

/**
 * Update save button state based on whether changes have been made
 */
function updateSaveButtonState() {
    const saveBtn = document.getElementById('saveServicesBtn');
    if (saveBtn) {
        saveBtn.disabled = !window.servicesChanged;
        
        // Update button appearance based on state
        if (window.servicesChanged) {
            saveBtn.classList.remove('btn-secondary');
            saveBtn.classList.add('btn-primary');
        } else {
            saveBtn.classList.remove('btn-primary');
            saveBtn.classList.add('btn-secondary');
        }
    }
}

/**
 * Initialize service delete buttons
 */
function initializeDeleteButtons() {
    document.querySelectorAll('.delete-service-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const row = this.closest('tr');
            
            // Mark the row for deletion and add visual indication
            row.classList.add('deleting');
            row.style.opacity = '0.5';
            
            // Hide the delete button
            this.style.display = 'none';
            
            // Add an undo button
            const undoBtn = document.createElement('button');
            undoBtn.type = 'button';
            undoBtn.className = 'btn btn-sm btn-warning undo-delete-btn';
            undoBtn.title = 'Undo delete';
            undoBtn.innerHTML = '<i class="bi bi-arrow-counterclockwise"></i>';
            
            undoBtn.addEventListener('click', function() {
                row.classList.remove('deleting');
                row.style.opacity = '1';
                this.style.display = 'none';
                row.querySelector('.delete-service-btn').style.display = 'inline-block';
                
                // Update save button state
                window.servicesChanged = true;
                updateSaveButtonState();
            });
            
            // Insert the undo button
            this.parentNode.appendChild(undoBtn);
            
            // Mark that changes have been made
            window.servicesChanged = true;
            updateSaveButtonState();
        });
    });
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
            try {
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
                
                // Initialize delete button for the new row
                const deleteBtn = newRow.querySelector('.delete-service-btn');
                if (deleteBtn) {
                    deleteBtn.addEventListener('click', function() {
                        const row = this.closest('tr');
                        
                        // If it's a new row, just remove it
                        if (row.classList.contains('new-service') && row.dataset.serviceId.startsWith('new_')) {
                            row.remove();
                        } else {
                            // Otherwise mark for deletion
                            row.classList.add('deleting');
                            row.style.opacity = '0.5';
                            this.style.display = 'none';
                            
                            // Add undo button
                            const undoBtn = document.createElement('button');
                            undoBtn.type = 'button';
                            undoBtn.className = 'btn btn-sm btn-warning undo-delete-btn';
                            undoBtn.title = 'Undo delete';
                            undoBtn.innerHTML = '<i class="bi bi-arrow-counterclockwise"></i>';
                            
                            undoBtn.addEventListener('click', function() {
                                row.classList.remove('deleting');
                                row.style.opacity = '1';
                                this.style.display = 'none';
                                row.querySelector('.delete-service-btn').style.display = 'inline-block';
                                window.servicesChanged = true;
                                updateSaveButtonState();
                            });
                            
                            this.parentNode.appendChild(undoBtn);
                        }
                        
                        // Mark that changes have been made
                        window.servicesChanged = true;
                        updateSaveButtonState();
                    });
                }
                
                // Mark that changes have been made
                window.servicesChanged = true;
                updateSaveButtonState();
                
                // Re-enable the add button
                setTimeout(() => {
                    addServiceBtn.disabled = false;
                }, 500);
                
            } catch (error) {
                console.error("Error adding service:", error);
                // Always re-enable the button in case of error
                addServiceBtn.disabled = false;
            }
        });
    }
}

/**
 * Initialize modal close confirmation
 */
function initializeModalCloseConfirmation() {
    const servicesModal = document.getElementById('servicesModal');
    
    if (servicesModal) {
        servicesModal.addEventListener('hide.bs.modal', function (event) {
            if (window.servicesChanged) {
                // Prevent the modal from closing
                event.preventDefault();
                
                // Show confirmation dialog
                showCustomAlert(
                    'Unsaved Changes',
                    'You have unsaved changes. Are you sure you want to close without saving?',
                    'Close Without Saving',
                    'Cancel',
                    function() {
                        // User confirmed, reset the changes flag and close the modal
                        window.servicesChanged = false;
                        const modal = bootstrap.Modal.getInstance(servicesModal);
                        modal.hide();
                    }
                );
            }
        });
    }
}

/**
 * Initialize save changes button
 */
function initializeSaveChangesButton() {
    const saveBtn = document.getElementById('saveServicesBtn');
    
    if (saveBtn) {
        // Initialize button state
        updateSaveButtonState();
        
        saveBtn.addEventListener('click', function() {
            // Disable button and show loading state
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
 * Show custom alert dialog
 */
function showCustomAlert(title, message, primaryBtnText, secondaryBtnText, primaryCallback, secondaryCallback) {
    // Create modal elements
    const modalDiv = document.createElement('div');
    modalDiv.className = 'modal fade';
    modalDiv.id = 'customAlertModal';
    modalDiv.setAttribute('tabindex', '-1');
    modalDiv.setAttribute('aria-hidden', 'true');
    
    modalDiv.innerHTML = `
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">${title}</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body">
                    <p>${message}</p>
                </div>
                <div class="modal-footer">
                    ${secondaryBtnText ? 
                        `<button type="button" class="btn btn-secondary" id="secondaryBtn">${secondaryBtnText}</button>` : ''}
                    <button type="button" class="btn btn-primary" id="primaryBtn">${primaryBtnText}</button>
                </div>
            </div>
        </div>
    `;
    
    // Add to document
    document.body.appendChild(modalDiv);
    
    // Initialize modal
    const modal = new bootstrap.Modal(modalDiv);
    modal.show();
    
    // Add event listeners
    const primaryBtn = document.getElementById('primaryBtn');
    if (primaryBtn) {
        primaryBtn.addEventListener('click', function() {
            modal.hide();
            if (typeof primaryCallback === 'function') {
                primaryCallback();
            }
        });
    }
    
    const secondaryBtn = document.getElementById('secondaryBtn');
    if (secondaryBtn) {
        secondaryBtn.addEventListener('click', function() {
            modal.hide();
            if (typeof secondaryCallback === 'function') {
                secondaryCallback();
            }
        });
    }
    
    // Clean up when modal is hidden
    modalDiv.addEventListener('hidden.bs.modal', function() {
        document.body.removeChild(modalDiv);
    });
}

/**
 * Initialize all service management functionality
 */
function initializeServiceManagement() {
    // Initialize global state
    window.servicesChanged = false;
    
    // Initialize all components
    initializeDeleteButtons();
    initializeAddServiceButton();
    initializeSaveChangesButton();
    initializeModalCloseConfirmation();
    
    // Add event listeners for input changes
    document.querySelectorAll('.service-name, .service-description').forEach(input => {
        input.addEventListener('input', function() {
            window.servicesChanged = true;
            updateSaveButtonState();
        });
    });
    
    // Add event listeners for toggle switches
    document.querySelectorAll('.toggle-service').forEach(toggle => {
        toggle.addEventListener('change', function() {
            window.servicesChanged = true;
            updateSaveButtonState();
        });
    });
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeServiceManagement();
});
