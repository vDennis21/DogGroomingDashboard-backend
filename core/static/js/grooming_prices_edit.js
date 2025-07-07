document.addEventListener("DOMContentLoaded", () => {
  // Delegate click event for dynamically rendered rows
  document.body.addEventListener("click", function (e) {
    const editBtn = e.target.closest(".edit-breed-btn");
    if (!editBtn) return;

    // Retrieve data attributes set in the table row
    const breedId = editBtn.getAttribute("data-breed-id");
    const breedName = editBtn.getAttribute("data-breed-name");

    // Populate modal inputs
    const breedInput = document.getElementById("editBreedNameInput");
    const idInput = document.getElementById("editBreedIdInput");

    if (breedInput) breedInput.value = breedName || "";
    if (idInput) idInput.value = breedId || "";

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
});
