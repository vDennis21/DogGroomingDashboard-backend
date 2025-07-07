document.addEventListener("DOMContentLoaded", () => {
  // Delegate click event for dynamically rendered rows
  document.body.addEventListener("click", function (e) {
    const editBtn = e.target.closest(".edit-breed-btn");
    if (!editBtn) return;

    // Retrieve data attributes set in the table row
    const breedId = editBtn.getAttribute("data-breed-id");
    const breedName = editBtn.getAttribute("data-breed-name");
    const breedSpecies = editBtn.getAttribute("data-breed-species") || "dog";
    const breedImageUrl = editBtn.getAttribute("data-breed-image") || "";

    // Populate modal inputs
    const breedInput = document.getElementById("editBreedNameInput");
    const idInput = document.getElementById("editBreedIdInput");
    const speciesSelect = document.getElementById("editSpeciesSelect");
    const imagePreviewDiv = document.getElementById("editBreedImagePreview");

    if (breedInput) breedInput.value = breedName || "";
    if (idInput) idInput.value = breedId || "";
    if (speciesSelect) speciesSelect.value = breedSpecies;

    // Set image preview
    setImagePreview(imagePreviewDiv, breedImageUrl);

    // Reset file input
    const fileInput = document.getElementById("editBreedImageInput");
    if (fileInput) fileInput.value = "";

    // Enable / disable save button (will be wired later)
    const saveBtn = document.getElementById("saveBreedEditBtn");
    if (saveBtn) saveBtn.disabled = true; // read-only phase

    // Optionally highlight the row being edited
    document.querySelectorAll("tr.editing-row").forEach((row) => row.classList.remove("editing-row"));
    const tableRow = editBtn.closest("tr");
    if (tableRow) tableRow.classList.add("editing-row");
  });

  // Remove highlight when modal closes
  const editModalEl = document.getElementById("editBreedModal");
  if (editModalEl) {
    editModalEl.addEventListener("hidden.bs.modal", () => {
      document.querySelectorAll("tr.editing-row").forEach((row) => row.classList.remove("editing-row"));
    });
  }

  // Preview image when user selects a new file
  const fileInputEl = document.getElementById("editBreedImageInput");
  if (fileInputEl) {
    fileInputEl.addEventListener("change", function () {
      const file = this.files && this.files[0];
      const previewDiv = document.getElementById("editBreedImagePreview");
      if (!previewDiv) return;
      if (file) {
        const reader = new FileReader();
        reader.onload = function (e) {
          setImagePreview(previewDiv, e.target.result);
        };
        reader.readAsDataURL(file);
      } else {
        // Reset to placeholder icon
        setImagePreview(previewDiv, "");
      }
    });
  }

  /**
   * Helper to update image preview
   * @param {HTMLElement|null} previewDiv
   * @param {string} url  Empty string to reset to placeholder
   */
  function setImagePreview(previewDiv, url) {
    if (!previewDiv) return;
    previewDiv.innerHTML = "";
    if (url) {
      const img = document.createElement("img");
      img.src = url;
      img.alt = "Breed Image";
      previewDiv.appendChild(img);
    } else {
      previewDiv.innerHTML = '<i class="bi bi-image"></i>';
    }
  }
});
