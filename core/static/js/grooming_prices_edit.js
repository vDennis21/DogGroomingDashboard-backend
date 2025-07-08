document.addEventListener("DOMContentLoaded", () => {
  // Delegate click event for dynamically rendered rows
  document.body.addEventListener("click", function (e) {
    const editBtn = e.target.closest(".edit-breed-btn");
    if (!editBtn) return;

    // Retrieve data attributes set in the table row
    const breedId = editBtn.getAttribute("data-breed-id");
    const breedName = editBtn.getAttribute("data-breed-name");
    const breedSpecies = editBtn.getAttribute("data-breed-species") || "dog";
    let breedSize = editBtn.getAttribute("data-breed-size") || "";

    // Fallback: if breedSize is empty, try to parse it from the notes text in the row (e.g., "Size Range: XS (1-10 lbs)")
    if (!breedSize) {
      const metadataEl = editBtn.closest("tr")?.querySelector(".breed-metadata");
      if (metadataEl) {
        const sizeMatch = metadataEl.textContent.match(/Size\s*Range:\s*(XS|S|M|L|XL)/i);
        if (sizeMatch) {
          breedSize = sizeMatch[1].toUpperCase();
        } else {
          // Try to match weight range like "1-10 lbs", "11-20 lbs", etc.
          const weightMatch = metadataEl.textContent.match(/Size\s*Range:\s*(\d+\s*-?\s*\d*\+?)\s*lbs?/i);
          if (weightMatch) {
            const weightToken = weightMatch[1].replace(/\s+/g, "");
            const weightMap = {
              "1-10": "XS",
              "11-20": "S",
              "21-50": "M",
              "51-90": "L",
              "91+": "XL",
            };
            breedSize = weightMap[weightToken] || "";
          }
        }
      }
    }
    const breedImageUrl = editBtn.getAttribute("data-breed-image") || "";

    // Populate modal inputs
    const breedInput = document.getElementById("editBreedNameInput");
    const idInput = document.getElementById("editBreedIdInput");
    const speciesSelect = document.getElementById("editSpeciesSelect");
    const imagePreviewDiv = document.getElementById("editBreedImagePreview");

    if (breedInput) breedInput.value = breedName || "";
    if (idInput) idInput.value = breedId || "";
    if (speciesSelect) speciesSelect.value = breedSpecies;

    // Set size range radio
    document.querySelectorAll('input[name="edit_size_range"]').forEach(radio => {
      radio.checked = radio.value === breedSize;
    });

    // ------------------
    // Fur Type Selection
    // ------------------
    let furTypes = [];
    let furAttr = editBtn.getAttribute("data-breed-fur") || "";
    if (furAttr) {
      furTypes = furAttr.split(/[,\s]+/).map(t => t.trim().toLowerCase()).filter(Boolean);
    }

    if (furTypes.length === 0) {
      // Try to parse from metadata text e.g., "Fur Types: short, wire"
      const metadataEl = editBtn.closest("tr")?.querySelector(".breed-metadata");
      if (metadataEl) {
        const furMatch = metadataEl.textContent.match(/Fur\s*Types?:\s*([A-Za-z0-9\/,\-\s]+)/i);
        if (furMatch) {
          furTypes = furMatch[1]
            .split(/,\s*/)
            .map(token => token.replace(/hair|coat/ig, "").trim().toLowerCase())
            .filter(Boolean);
        }
      }
    }

    // Normalise tokens via mapping
    const furMap = {
      "short": "short",
      "short hair": "short",
      "medium": "medium",
      "medium hair": "medium",
      "long": "long",
      "long/straight": "long",
      "long/straight hair": "long",
      "curly": "curly",
      "curly hair": "curly",
      "wire": "wire",
      "wire hair": "wire",
      "silky": "silky",
      "silky hair": "silky",
      "smooth": "smooth",
      "smooth hair": "smooth",
      "double": "double",
      "double coat": "double"
    };

    const normalisedFur = furTypes.map(t => furMap[t] || t);

    // Set checkboxes
    document.querySelectorAll('.fur-type-checkbox').forEach(cb => {
      cb.checked = normalisedFur.includes(cb.value);
    });

    // ------------------
    // Default Service Prices
    // ------------------
    const priceInputs = {
      bath: document.getElementById("edit_bath_price"),
      bathTrim: document.getElementById("edit_bath_trim_price"),
      furminator: document.getElementById("edit_furminator_price"),
      full: document.getElementById("edit_full_grooming_price"),
    };

    if (priceInputs.bath)   priceInputs.bath.value = editBtn.getAttribute("data-bath-price") || "";
    if (priceInputs.bathTrim) priceInputs.bathTrim.value = editBtn.getAttribute("data-bath-trim-price") || "";
    if (priceInputs.furminator) priceInputs.furminator.value = editBtn.getAttribute("data-furminator-price") || "";
    if (priceInputs.full) priceInputs.full.value = editBtn.getAttribute("data-full-grooming-price") || "";

    // ------------------
    // Custom Services Dynamic Fields
    // ------------------
    (function populateCustomServiceFields() {
      const container = document.getElementById("edit-custom-services-container");
      console.log('[EditBreed] populateCustomServiceFields - container', container);

      if (!container) return;
      // Clear old
      container.innerHTML = "";

      // Obtain list of custom services from Manage Services modal rows
      let serviceItems = [];
      const customRows = document.querySelectorAll('#customServicesSection tr[data-service-id]:not(.deleting)');
      if (customRows.length > 0) {
        customRows.forEach(row => {
          const serviceId = row.dataset.serviceId;
          if (!serviceId) return;
          const nameInput = row.querySelector('.service-name');
          const serviceName = nameInput ? nameInput.value : (row.cells && row.cells[0] ? row.cells[0].textContent.trim() : "Service");
          serviceItems.push({ id: serviceId, name: serviceName });
        });
      }

      // Fallback: derive from table headers if Manage Services list not present (or empty)
      const defaultServiceIds = ["bath", "bath_trim", "furminator", "full_grooming"];

      if (serviceItems.length === 0) {
        document.querySelectorAll('th.service-header[data-service-id]')
          .forEach(th => {
            const sid = th.dataset.serviceId;
            // Skip if serviceId belongs to one of the default columns
            if (sid && !defaultServiceIds.includes(sid)) {
              serviceItems.push({ id: sid, name: th.textContent.trim() });
            }
          });
      }

      console.log('[EditBreed] Custom services detected:', serviceItems);
      if (serviceItems.length === 0) {
        console.warn('[EditBreed] No custom services found to render');
        return;
      }

      // For price lookup
      const tableRow = editBtn.closest("tr");

      serviceItems.forEach(({ id: serviceId, name: serviceName }) => {

        // Create field
        const priceField = document.createElement('div');
        priceField.className = 'price-field custom-service-field';
        priceField.dataset.serviceId = serviceId;

        const priceFieldRow = document.createElement('div');
        priceFieldRow.className = 'price-field-row';

        const label = document.createElement('label');
        label.className = 'price-label';
        label.htmlFor = `edit_custom_price_${serviceId}`;
        label.textContent = serviceName;

        const inputGroup = document.createElement('div');
        inputGroup.className = 'input-group price-input-container';
        const span = document.createElement('span');
        span.className = 'input-group-text';
        span.textContent = '$';
        const input = document.createElement('input');
        input.type = 'number';
        input.min = '0';
        input.step = 'any';
        input.placeholder = '-';
        input.id = `edit_custom_price_${serviceId}`;
        input.name = `edit_custom_price_${serviceId}`;
        input.className = 'form-control price-input';
        input.inputMode = 'decimal';

        // price lookup from table cell
        let priceVal = "";
        if (tableRow) {
          const priceCell = tableRow.querySelector(`td.service-column[data-service-id="${serviceId}"] .price-value`);
          if (priceCell) {
            priceVal = priceCell.textContent.trim().replace(/[^0-9.]/g, "");
          }
        }
        if (priceVal) input.value = priceVal;

        // assemble
        inputGroup.appendChild(span);
        inputGroup.appendChild(input);
        priceFieldRow.appendChild(label);
        priceFieldRow.appendChild(inputGroup);
        priceField.appendChild(priceFieldRow);
        container.appendChild(priceField);
      });
    })();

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
