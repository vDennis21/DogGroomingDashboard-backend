// Image Preview Handler
document.addEventListener('DOMContentLoaded', function() {
    // Function to handle image preview
    function setupImagePreview() {
        const imageInput = document.getElementById('breed_image');
        const imagePreview = document.getElementById('breedImagePreview');
        
        if (!imageInput || !imagePreview) return;
        
        console.log('Image preview handler initialized');
        
        // Set up event listener for file input change
        imageInput.addEventListener('change', function(event) {
            console.log('File input changed');
            
            // Clear previous preview
            while (imagePreview.firstChild) {
                imagePreview.removeChild(imagePreview.firstChild);
            }
            
            // If a file is selected
            if (this.files && this.files[0]) {
                console.log('File selected:', this.files[0].name);
                
                const reader = new FileReader();
                
                // When file is loaded
                reader.onload = function(e) {
                    console.log('File loaded');
                    
                    // Create image element
                    const img = document.createElement('img');
                    img.src = e.target.result;
                    img.alt = 'Breed preview';
                    img.style.width = '100%';
                    img.style.height = '100%';
                    img.style.objectFit = 'cover';
                    
                    // Add image to preview container
                    imagePreview.appendChild(img);
                };
                
                // Read the file as data URL
                reader.readAsDataURL(this.files[0]);
            } else {
                // If no file is selected, show the default icon
                const icon = document.createElement('i');
                icon.className = 'bi bi-image';
                imagePreview.appendChild(icon);
            }
        });
    }
    
    // Initialize image preview when modal is shown
    const addBreedModal = document.getElementById('addBreedModal');
    if (addBreedModal) {
        addBreedModal.addEventListener('shown.bs.modal', function() {
            console.log('Modal shown, setting up image preview');
            setupImagePreview();
        });
        
        // Reset preview when modal is hidden
        addBreedModal.addEventListener('hidden.bs.modal', function() {
            const imagePreview = document.getElementById('breedImagePreview');
            if (imagePreview) {
                imagePreview.innerHTML = '<i class="bi bi-image"></i>';
            }
        });
    } else {
        // If modal isn't found, try to set up the image preview anyway
        console.log('Modal not found, trying direct setup');
        setupImagePreview();
    }
});
