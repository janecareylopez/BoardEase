// =====================================================
// BoardEase – Add / Edit Agreement
// ?id=<agreementId> → edit mode
// =====================================================
document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("agrForm");
  const editId = param("id");
  let tenants = [], rooms = [], existing = null;

  try {
    [tenants, rooms] = await Promise.all([API.tenants("all"), API.rooms()]);
    if (editId) existing = await API.agreement(editId);
  } catch (err) {
    showToast(err.message, "error");
    return;
  }

  // Tenant dropdown (active tenants; in edit mode the tenant is fixed)
  const list = editId ? tenants.filter((t) => t.id === existing.tenantId) : tenants.filter((t) => t.status === "active");
  form.tenantId.innerHTML = (editId ? "" : `<option value="">Select tenant…</option>`) +
    list.map((t) => `<option value="${t.id}">${escapeHTML(t.name)}${t.room ? " – Room " + escapeHTML(t.room) : ""}</option>`).join("");

  const fillRoom = () => {
    const t = tenants.find((x) => x.id === +form.tenantId.value);
    const r = t && rooms.find((x) => x.number === t.room);
    form.room.value = t && t.room ? `Room ${t.room}${r ? " (" + r.type + ")" : ""}` : "";
    if (r && !editId) form.rate.value = r.rate;
  };
  form.tenantId.addEventListener("change", fillRoom);

  // Auto-compute end date from duration
  const syncEnd = () => {
    const m = +document.getElementById("duration").value;
    if (m && form.startDate.value) form.endDate.value = addDays(addMonths(form.startDate.value, m), -1);
  };
  form.startDate.addEventListener("change", syncEnd);
  document.getElementById("duration").addEventListener("change", syncEnd);
  form.endDate.addEventListener("change", () => (document.getElementById("duration").value = ""));

  // File chip
  const fileInput = document.getElementById("file");
  const hint = document.getElementById("fileHint");
  fileInput.addEventListener("change", () => {
    const f = fileInput.files[0];
    const err = fileInput.closest(".field").querySelector(".error-text");
    err.textContent = "";
    if (f && f.size > 5 * 1024 * 1024) { err.textContent = "File is larger than 5 MB."; fileInput.value = ""; return; }
    hint.textContent = f ? `Selected: ${f.name}` : "PDF or image file, up to 5 MB.";
  });

  if (existing) {
    document.title = "Edit Rental Agreement | BoardEase Admin";
    document.getElementById("pageTitle").textContent = "Edit Rental Agreement";
    document.getElementById("pageSub").textContent = `${existing.tenantName}, Room ${existing.room}`;
    document.getElementById("depositSection").classList.add("hidden");
    document.getElementById("cancelBtn").href = `agreement-details.html?id=${existing.id}`;
    document.querySelector(".back-link").href = `agreement-details.html?id=${existing.id}`;
    form.rate.value = existing.rate;
    form.startDate.value = existing.startDate;
    form.endDate.value = existing.endDate;
    form.remarks.value = existing.remarks || "";
    document.getElementById("duration").value = "";
    if (existing.fileName) hint.textContent = `Current file: ${existing.fileName} (choose a file to replace it)`;
    fillRoom();
  } else {
    form.startDate.value = todayISO();
    syncEnd();
    const pre = param("tenant");
    if (pre) { form.tenantId.value = pre; fillRoom(); }
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validateFields(form)) return;
    const data = formData(form);
    if (data.endDate <= data.startDate) {
      form.endDate.classList.add("invalid");
      form.endDate.closest(".field").querySelector(".error-text").textContent = "End date must be after the start date.";
      return;
    }
    // Demo: only the file name is kept
    const f = fileInput.files[0];
    if (f) data.fileName = f.name;

    const btn = document.getElementById("saveBtn");
    btn.disabled = true;
    btn.textContent = "Saving…";
    try {
      const saved = existing ? await API.updateAgreement(existing.id, data) : await API.addAgreement(data);
      showToast(existing ? "Agreement updated." : "Agreement saved.");
      setTimeout(() => (location.href = `agreement-details.html?id=${saved.id}`), 600);
    } catch (err) {
      showToast(err.message, "error");
      btn.disabled = false;
      btn.textContent = "Save rental agreement";
    }
  });
});
