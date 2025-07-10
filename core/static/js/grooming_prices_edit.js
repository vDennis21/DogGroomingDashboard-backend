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

    // -----------------------------
    // Inject data into Delete button inside modal
    // -----------------------------
    const deleteInsideBtn = document.getElementById("deleteBreedInsideBtn");
    if (deleteInsideBtn) {
      deleteInsideBtn.setAttribute("data-breed-id", breedId || "");
      deleteInsideBtn.setAttribute("data-breed-name", breedName || "");
    }

    // Populate modal inputs
    const breedInput = document.getElementById("editBreedNameInput");
    const idInput = document.getElementById("editBreedIdInput");
    const speciesSelect = document.getElementById("editSpeciesSelect");
    const imagePreviewDiv = document.getElementById("editBreedImagePreview");

    if (breedInput) {
      breedInput.value = breedName || "";
      // Store the original name (lower-cased) so we can allow it without flagging as duplicate
      breedInput.dataset.originalName = (breedName || "").trim().toLowerCase();
    }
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
    // Default Service Prices (read directly from the row)
    // ------------------
    const priceInputs = {
      bath: document.getElementById("edit_bath_price"),
      bathTrim: document.getElementById("edit_bath_trim_price"),
      furminator: document.getElementById("edit_furminator_price"),
      full: document.getElementById("edit_full_grooming_price"),
    };

    // Resolve the <tr> element that owns this edit button so we can query its cells
    const priceRowEl = editBtn.closest("tr");

    // Build a map { normalizedHeaderText : serviceId }
    const headerMap = {};
    document.querySelectorAll('.prices-table th.service-header[data-service-id]').forEach(th => {
      const key = th.textContent.trim().toLowerCase();
      headerMap[key] = th.dataset.serviceId;
    });

    const getPriceByKey = (headerKey) => {
      const sid = headerMap[headerKey];
      if (!sid || !priceRowEl) return "";
      const priceEl = priceRowEl.querySelector(`td.service-column[data-service-id="${sid}"] .price-value`);
      if (!priceEl) return "";
      return priceEl.textContent.trim().replace(/[^0-9.]/g, "");
    };

    if (priceInputs.bath)      priceInputs.bath.value      = getPriceByKey('bath');
    if (priceInputs.bathTrim)  priceInputs.bathTrim.value  = getPriceByKey('bath & trim') || getPriceByKey('bath and trim') || getPriceByKey('bath trim');
    if (priceInputs.furminator) priceInputs.furminator.value = getPriceByKey('furminator');
    if (priceInputs.full)      priceInputs.full.value      = getPriceByKey('full grooming');

    // Fallback to data-attributes if something wasn't captured (e.g., missing header match)
    if (priceInputs.bath && priceInputs.bath.value === "")          priceInputs.bath.value = editBtn.getAttribute("data-bath-price") || "";
    if (priceInputs.bathTrim && priceInputs.bathTrim.value === "")  priceInputs.bathTrim.value = editBtn.getAttribute("data-bath-trim-price") || "";
    if (priceInputs.furminator && priceInputs.furminator.value === "") priceInputs.furminator.value = editBtn.getAttribute("data-furminator-price") || "";
    if (priceInputs.full && priceInputs.full.value === "")          priceInputs.full.value = editBtn.getAttribute("data-full-grooming-price") || "";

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

  // -----------------------------
  // Save Edited Breed Handler
  // -----------------------------
  (function initEditSaveHandler() {
    const saveBtn = document.getElementById("saveBreedEditBtn");
    if (!saveBtn) return;

    // ---- Validation helpers ----
    const editForm = document.getElementById("editBreedForm");

    function validateEditForm() {
  if (!editForm) return false;
  let isValid = true;

  const breedInput = document.getElementById("editBreedNameInput");
  const bathInput = document.getElementById("edit_bath_price");

  // ---------------------------
  // Validate Breed Name field
  // ---------------------------
  if (breedInput) {
    const valueTrim = breedInput.value.trim();
    const feedbackDiv = breedInput.nextElementSibling;

    // Required validation first
    if (valueTrim === "") {
      breedInput.classList.add("is-invalid");
      if (feedbackDiv) {
        feedbackDiv.textContent = "Breed name is required.";
        feedbackDiv.classList.remove("d-none");
      }
      isValid = false;
    } else {
      // Duplicate name validation (case-insensitive, ignoring the current breed original name)
      const originalName = (breedInput.dataset.originalName || "").toLowerCase();
      const currentName = valueTrim.toLowerCase();
      let isDuplicate = false;
      if (currentName !== originalName) {
        const existingNames = Array.from(document.querySelectorAll('.breed-name span'))
          .map(el => el.textContent.trim().toLowerCase());
        isDuplicate = existingNames.includes(currentName);
      }

      if (isDuplicate) {
        breedInput.classList.add("is-invalid");
        if (feedbackDiv) {
          feedbackDiv.textContent = "This breed name already exists.";
          feedbackDiv.classList.remove("d-none");
        }
        isValid = false;
      } else {
        breedInput.classList.remove("is-invalid");
        feedbackDiv?.classList.add("d-none");
      }
    }
  }

  // ---------------------------
  // Validate Bath Price field
  // ---------------------------
  if (bathInput) {
    if (bathInput.value.trim() === "") {
      bathInput.classList.add("is-invalid");
      bathInput.parentElement.querySelector('.invalid-feedback')?.classList.remove("d-none");
      isValid = false;
    } else {
      bathInput.classList.remove("is-invalid");
      bathInput.parentElement.querySelector('.invalid-feedback')?.classList.add("d-none");
    }
  }

  // ---------------------------
  // Validate Fur Types (at least one checked)
  // ---------------------------
  const furCheckboxes = document.querySelectorAll('#editBreedModal .fur-type-checkbox');
  if (furCheckboxes.length) {
    const anyChecked = Array.from(furCheckboxes).some(cb => cb.checked);
    const ftFeedback = document.getElementById('furTypeFeedback');
    if (!anyChecked) {
      furCheckboxes.forEach(cb => cb.classList.add('is-invalid'));
      ftFeedback?.classList.remove('d-none');
      isValid = false;
    } else {
      furCheckboxes.forEach(cb => cb.classList.remove('is-invalid'));
      ftFeedback?.classList.add('d-none');
    }
  }

  return isValid;
}


    // Revalidate on every change to keep Save button state accurate
    if (editForm) {
      const revalidate = () => {
        saveBtn.disabled = !validateEditForm();
      };
      editForm.addEventListener("input", revalidate);
    }

    function getCsrfToken() {
      const tokenInput = document.querySelector("[name=csrfmiddlewaretoken]");
      if (tokenInput) return tokenInput.value;
      let cookieValue = null;
      if (document.cookie && document.cookie !== "") {
        const cookies = document.cookie.split(";");
        for (let cookie of cookies) {
          cookie = cookie.trim();
          if (cookie.substring(0, "csrftoken=".length) === "csrftoken=") {
            cookieValue = decodeURIComponent(cookie.substring("csrftoken=".length));
            break;
          }
        }
      }
      return cookieValue;
    }

    saveBtn.addEventListener("click", async () => {
      if (!validateEditForm()) {
        const firstInvalid = editForm ? editForm.querySelector(".is-invalid") : null;
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const originalHtml = saveBtn.innerHTML;
      saveBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Saving...';
      saveBtn.disabled = true;

      const breedId = document.getElementById("editBreedIdInput")?.value;
      if (!breedId) {
        alert("Unable to determine breed ID.");
        saveBtn.disabled = false;
        saveBtn.innerHTML = originalHtml;
        return;
      }

      const payload = {};

      const breedName = document.getElementById("editBreedNameInput")?.value?.trim();
      if (breedName) payload.breed_name = breedName;

      const species = document.getElementById("editSpeciesSelect")?.value;
      if (species) payload.species = species;

      const sizeRange = document.querySelector('input[name="edit_size_range"]:checked')?.value;
      if (sizeRange) payload.size_range = sizeRange;

      // ------------------
      // Fur Types Selection
      // ------------------
      const selectedFurTypesArr = Array.from(document.querySelectorAll('#editBreedModal .fur-type-checkbox:checked')).map(cb => cb.value);
      const selectedFurTypes = selectedFurTypesArr.join(',');
      if (selectedFurTypesArr.length > 0) {
        payload.fur_type = selectedFurTypes;
      }

      // ------------------
      // Notes (Size + Fur Types)
      // ------------------
      const sizeLabelMap = {
        XS: 'XS (1-10 lbs)',
        S: 'S (11-20 lbs)',
        M: 'M (21-50 lbs)',
        L: 'L (51-90 lbs)',
        XL: 'XL (91+ lbs)',
      };
      const notesParts = [];
      if (sizeRange) notesParts.push(`Size Range: ${sizeLabelMap[sizeRange] || sizeRange}`);
      if (selectedFurTypesArr.length > 0) notesParts.push(`Fur Types: ${selectedFurTypesArr.join(', ')}`);
      const notesStr = notesParts.join(' | ');
      if (notesStr) payload.notes = notesStr;

      const defaultPriceMap = {
        bath_price: "edit_bath_price",
        bath_trim_price: "edit_bath_trim_price",
        furminator_price: "edit_furminator_price",
        full_grooming_price: "edit_full_grooming_price",
      };
      Object.entries(defaultPriceMap).forEach(([key, inputId]) => {
        const val = document.getElementById(inputId)?.value;
        payload[key] = val === "" ? null : val;
      });

      // Custom service prices
      const customFields = document.querySelectorAll("#edit-custom-services-container .custom-service-field");
      if (customFields.length > 0) {
        payload.custom_prices = [];
        customFields.forEach((field) => {
          const sid = field.dataset.serviceId;
          const priceVal = field.querySelector("input.price-input")?.value;
          payload.custom_prices.push({ service_id: Number(sid), price: priceVal === "" ? null : priceVal });
        });
      }

      // Determine if we need multipart (image present)
      const fileInput = document.getElementById("editBreedImageInput");
      const hasImageFile = fileInput && fileInput.files && fileInput.files[0];
      let response;
      try {
        if (hasImageFile) {
          const formData = new FormData();
          // append scalar fields
          Object.entries(payload).forEach(([k, v]) => {
            if (k === "custom_prices") {
              formData.append(k, JSON.stringify(v));
            } else {
              formData.append(k, v === null ? "" : v);
            }
          });
          formData.append("breed_image", fileInput.files[0]);

          response = await fetch(`/api/breeds/${breedId}/`, {
            method: "POST", // backend accepts POST for multipart
            headers: {
              "X-CSRFToken": getCsrfToken(),
            },
            body: formData,
          });
        } else {
          response = await fetch(`/api/breeds/${breedId}/`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              "X-CSRFToken": getCsrfToken(),
            },
            body: JSON.stringify(payload),
          });
        }

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Failed to update breed.");
        }

        // ---------------------------
        // Optimistic table update
        // ---------------------------
        const editingRow = document.querySelector("tr.editing-row");
        if (editingRow) {
          // Update breed name without destroying inner HTML structure
          const breedCell = editingRow.querySelector("td:first-child");
          if (breedCell) {
            // Update breed name
            if (breedName) {
              const nameSpan = breedCell.querySelector(".breed-name span");
              if (nameSpan) {
                nameSpan.textContent = breedName;
              }
            }
            // Update metadata (size range + fur types)
            const metadataDiv = breedCell.querySelector('.breed-metadata');
            if (metadataDiv && typeof notesStr !== 'undefined') {
              metadataDiv.textContent = notesStr;
            }
          }

          // Formatter
          const fmt = (v) => (v ? `$${parseFloat(v).toFixed(2)}` : "-");

          // Helper to update cell content while preserving structure
          function updatePriceCell(cell, value) {
            if (!cell) return;
            // Remove any stray text nodes that may contain the previous price (markup
            // generated by the Django template) so we avoid duplicated values after an
            // inline update.
            Array.from(cell.childNodes).forEach((n) => {
              if (n.nodeType === Node.TEXT_NODE && n.textContent.trim() !== "") {
                n.remove();
              }
            });

            // Ensure we have the placeholder and value spans
            let emptySpan = cell.querySelector(".empty-price");
            if (!emptySpan) {
              emptySpan = document.createElement("span");
              emptySpan.className = "empty-price";
              emptySpan.textContent = "-";
              cell.appendChild(emptySpan);
            }
            let priceSpan = cell.querySelector(".price-value");

            const hasVal = value !== "" && value !== null && value !== undefined;
            if (!hasVal) {
              // Show dash only
              if (priceSpan) priceSpan.remove();
              emptySpan.style.display = "";
            } else {
              const formatted = fmt(value);
              if (!priceSpan) {
                priceSpan = document.createElement("span");
                priceSpan.className = "price-value";
                cell.appendChild(priceSpan);
              }
              priceSpan.textContent = formatted;
              emptySpan.style.display = "none";
            }
          }

          // -------------------------------
          // Default service price cells
          // -------------------------------
          // Derive the numeric service IDs for the default services based on the
          // table headers so we do not rely on hard-coded values. This ensures
          // the mapping works regardless of the IDs used in the database.
          const defaultServiceIds = {};
          document.querySelectorAll('.prices-table th.service-header').forEach((th) => {
            const name = th.textContent.trim().toLowerCase();
            const sid = th.dataset.serviceId; // numeric ID set in template
            if (!sid) return;
            if (name === 'bath') defaultServiceIds.bath_price = sid;
            else if (name === 'bath & trim') defaultServiceIds.bath_trim_price = sid;
            else if (name === 'furminator') defaultServiceIds.furminator_price = sid;
            else if (name === 'full grooming') defaultServiceIds.full_grooming_price = sid;
          });

          // Now apply the price values to the corresponding cells
          Object.entries(defaultPriceMap).forEach(([key, inputId]) => {
            const priceVal = document.getElementById(inputId)?.value;
            const cell = editingRow.querySelector(`td.service-column[data-service-id="${defaultServiceIds[key]}"]`);
            updatePriceCell(cell, priceVal);
          });

          // Custom services
          customFields.forEach((field) => {
            const sid = field.dataset.serviceId;
            const priceVal = field.querySelector("input.price-input")?.value;
            const cell = editingRow.querySelector(`td.service-column[data-service-id="${sid}"]`);
            updatePriceCell(cell, priceVal);
          });

          // Update data attributes on the edit button so future opens are correct
          const editBtn = editingRow.querySelector(".edit-breed-btn");
          if (editBtn) {
            if (breedName) editBtn.setAttribute("data-breed-name", breedName);
            if (sizeRange) editBtn.setAttribute("data-breed-size", sizeRange);
            if (species) editBtn.setAttribute("data-breed-species", species);
            // image dataset update
            if (hasImageFile) {
              editBtn.setAttribute("data-breed-image", URL.createObjectURL(fileInput.files[0]));
            }
            Object.entries(defaultPriceMap).forEach(([key, inputId]) => {
              // Convert all underscores to hyphens so keys like full_grooming_price become full-grooming-price
              const attr = key.replace(/_/g, "-");
              editBtn.setAttribute(`data-${attr}`, document.getElementById(inputId)?.value || "");
            });
            // Update fur types dataset
            const selectedFurTypes = Array.from(document.querySelectorAll('#editBreedModal .fur-type-checkbox:checked'))
              .map(cb => cb.value)
              .join(',');
            editBtn.setAttribute('data-breed-fur', selectedFurTypes);
          }

          // Reposition the edited row to maintain alphabetical order without full resort
          repositionRowAlphabetically(editingRow);

          // Update thumbnail if new image selected
          if (hasImageFile && breedCell) {
            let imgTag = breedCell.querySelector("img.breed-thumbnail");
            const blobUrl = URL.createObjectURL(fileInput.files[0]);
            if (imgTag) {
              imgTag.src = blobUrl;
            } else {
              // create image element to replace placeholder div
              const thumbDiv = breedCell.querySelector(".breed-thumbnail");
              if (thumbDiv) {
                thumbDiv.innerHTML = "";
                const img = document.createElement("img");
                img.src = blobUrl;
                img.alt = breedName || "Breed Image";
                img.className = "breed-thumbnail";
                thumbDiv.appendChild(img);
              }
            }
          }
        }

        // Close modal first to avoid toast being hidden behind the backdrop
        const modalInstance = bootstrap.Modal.getInstance(document.getElementById("editBreedModal"));
        if (modalInstance) {
          modalInstance.hide();
        }

        // Show success notification (top-right toast) *after* the modal is dismissed
        setTimeout(() => {
          if (typeof showNotification === 'function') {
            showNotification('Breed updated successfully.', 'success');
          }
        }, 300);
      } catch (err) {
        console.error(err);
        alert(err.message || "An error occurred while updating the breed.");
      } finally {
        saveBtn.disabled = false;
        saveBtn.innerHTML = originalHtml;
      }
    });
  })();

  /**
   * Helper to update image preview
   * @param {HTMLElement|null} previewDiv
   * @param {string} url  Empty string to reset to placeholder
   */
  /**
   * Sort the pricing table alphabetically by breed name.
   */
  function sortBreedTable() {
    const tbody = document.querySelector('.prices-table tbody');
    if (!tbody) return;
    const rows = Array.from(tbody.querySelectorAll('tr'));
    rows.sort((a, b) => {
      const nameA = a.querySelector('.breed-name span')?.textContent.trim().toLowerCase() || '';
      const nameB = b.querySelector('.breed-name span')?.textContent.trim().toLowerCase() || '';
      return nameA.localeCompare(nameB);
    });
    rows.forEach((row) => tbody.appendChild(row));
  }

  // Helper: reinsert a single row at its correct sorted position without fully resorting the table
  function repositionRowAlphabetically(row) {
    if (!row) return;
    const tbody = row.parentElement;
    if (!tbody) return;
    const rowName = row.querySelector('.breed-name span')?.textContent.trim().toLowerCase() || '';
    const siblings = Array.from(tbody.querySelectorAll('tr')).filter(r => r !== row);
    let inserted = false;
    for (const sibling of siblings) {
      const sibName = sibling.querySelector('.breed-name span')?.textContent.trim().toLowerCase() || '';
      if (rowName.localeCompare(sibName) < 0) {
        tbody.insertBefore(row, sibling);
        inserted = true;
        break;
      }
    }
    if (!inserted) {
      tbody.appendChild(row);
    }
  }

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
