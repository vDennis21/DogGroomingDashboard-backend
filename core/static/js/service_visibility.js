/**
 * Service Visibility Management
 * This script handles showing/hiding service columns in the grooming prices table
 * based on the visibility settings stored in localStorage.
 */

document.addEventListener('DOMContentLoaded', function() {
    // Initialize service visibility based on localStorage data
    initializeServiceVisibility();
    
    // Listen for changes in the services modal
    setupServiceVisibilityListeners();
    
    // Listen for modal events to update visibility when the modal is shown/hidden
    setupModalEventListeners();
});

/**
 * Initialize service visibility based on localStorage data
 */
function initializeServiceVisibility() {
    // Try to load visibility settings from localStorage
    let visibilitySettings = {};
    try {
        const savedSettings = localStorage.getItem('serviceVisibilitySettings');
        if (savedSettings) {
            visibilitySettings = JSON.parse(savedSettings);
        }
    } catch (e) {
        console.error('Error loading service visibility settings:', e);
    }
    
    // Get all services and apply visibility settings
    const services = document.querySelectorAll('.toggle-service');
    
    services.forEach(toggle => {
        const serviceId = toggle.dataset.serviceId;
        
        // If we have a saved setting for this service, use it
        // Otherwise, use the default (checked state from the HTML)
        if (visibilitySettings.hasOwnProperty(serviceId)) {
            const isVisible = visibilitySettings[serviceId];
            toggle.checked = isVisible;
            
            // Update row styling
            const row = toggle.closest('tr');
            if (isVisible) {
                row.classList.remove('text-muted');
            } else {
                row.classList.add('text-muted');
            }
        }
        
        // Update the visibility of the corresponding column in the prices table
        updateServiceColumnVisibility(serviceId, toggle.checked);
    });
}

/**
 * Setup event listeners for service visibility toggles
 */
function setupServiceVisibilityListeners() {
    const toggleSwitches = document.querySelectorAll('.toggle-service');
    
    toggleSwitches.forEach(toggle => {
        toggle.addEventListener('change', function() {
            const serviceId = this.dataset.serviceId;
            const isVisible = this.checked;
            
            // Only update visual feedback in the modal, not the actual column visibility
            // Visual feedback for the row
            const row = this.closest('tr');
            if (isVisible) {
                row.classList.remove('text-muted');
            } else {
                row.classList.add('text-muted');
            }
            
            // Mark that changes have been made
            window.servicesChanged = true;
            if (typeof updateSaveButtonState === 'function') {
                updateSaveButtonState();
            }
        });
    });
}

/**
 * Save all service visibility settings to localStorage
 */
function saveVisibilitySettings() {
    try {
        // Collect all current visibility settings
        const visibilitySettings = {};
        document.querySelectorAll('.toggle-service').forEach(toggle => {
            visibilitySettings[toggle.dataset.serviceId] = toggle.checked;
        });
        
        // Save to localStorage
        localStorage.setItem('serviceVisibilitySettings', JSON.stringify(visibilitySettings));
    } catch (e) {
        console.error('Error saving service visibility settings:', e);
    }
}

/**
 * Setup event listeners for the services modal
 */
function setupModalEventListeners() {
    const servicesModal = document.getElementById('servicesModal');
    if (!servicesModal) return;
    
    // When the modal is shown, sync toggle states with actual column visibility
    servicesModal.addEventListener('show.bs.modal', function() {
        // First, check actual column visibility and update toggle states accordingly
        document.querySelectorAll('.toggle-service').forEach(toggle => {
            const serviceId = toggle.dataset.serviceId;
            
            // Check if the corresponding column is visible
            const serviceColumns = document.querySelectorAll(`.service-column[data-service-id="${serviceId}"]`);
            let isVisible = true;
            
            if (serviceColumns.length > 0) {
                // If any column is hidden, consider the service hidden
                isVisible = serviceColumns[0].style.display !== 'none';
            }
            
            // Update toggle state to match actual visibility
            toggle.checked = isVisible;
            
            // Update row styling
            const row = toggle.closest('tr');
            if (isVisible) {
                row.classList.remove('text-muted');
            } else {
                row.classList.add('text-muted');
            }
        });
        
        // Store original toggle states when opening the modal
        window.originalToggleStates = {};
        document.querySelectorAll('.toggle-service').forEach(toggle => {
            window.originalToggleStates[toggle.dataset.serviceId] = toggle.checked;
        });
        
        // Reset the changes flag
        window.servicesChanged = false;
        if (typeof updateSaveButtonState === 'function') {
            updateSaveButtonState();
        }
    });
    
    // When the modal is hidden without saving, restore original toggle states
    servicesModal.addEventListener('hidden.bs.modal', function() {
        // If changes were made but not saved, revert to original states
        if (window.servicesChanged) {
            // Reset the changes flag
            window.servicesChanged = false;
            
            // Restore original toggle states
            document.querySelectorAll('.toggle-service').forEach(toggle => {
                const serviceId = toggle.dataset.serviceId;
                const originalState = window.originalToggleStates[serviceId];
                
                // Only update if the state has changed
                if (toggle.checked !== originalState) {
                    toggle.checked = originalState;
                    
                    // Update row styling
                    const row = toggle.closest('tr');
                    if (originalState) {
                        row.classList.remove('text-muted');
                    } else {
                        row.classList.add('text-muted');
                    }
                }
            });
        }
    });
    
    // Add a listener to the save button to apply visibility changes
    const saveBtn = document.getElementById('saveServicesBtn');
    if (saveBtn) {
        saveBtn.addEventListener('click', function() {
            // Apply all visibility changes to the columns
            document.querySelectorAll('.toggle-service').forEach(toggle => {
                const serviceId = toggle.dataset.serviceId;
                const isVisible = toggle.checked;
                
                // Update column visibility based on toggle state
                updateServiceColumnVisibility(serviceId, isVisible);
                
                // Update originalToggleStates to match current
                window.originalToggleStates[serviceId] = isVisible;
            });
            
            // Save settings to localStorage
            saveVisibilitySettings();
            
            // Reset changes flag
            window.servicesChanged = false;
        });
    }
}

/**
 * Update the visibility of a service column in the prices table
 * @param {string} serviceId - The ID of the service
 * @param {boolean} isVisible - Whether the service should be visible
 */
function updateServiceColumnVisibility(serviceId, isVisible) {
    // Find all columns for this service in the prices table
    const serviceColumns = document.querySelectorAll(`.service-column[data-service-id="${serviceId}"]`);
    
    serviceColumns.forEach(column => {
        if (isVisible) {
            column.style.display = '';
        } else {
            column.style.display = 'none';
        }
    });
    
    // Also update the table header
    const headerColumns = document.querySelectorAll(`.service-header[data-service-id="${serviceId}"]`);
    
    headerColumns.forEach(header => {
        if (isVisible) {
            header.style.display = '';
        } else {
            header.style.display = 'none';
        }
    });
}
