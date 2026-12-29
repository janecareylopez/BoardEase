// =====================================================
// BoardEase – Add Visitor
// =====================================================
document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("visitorForm");

  // Defaults: today and current time
  const now = new Date();
  form.date.value = todayISO();
  form.timeIn.value = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  // Active tenants for the dropdown
  try {
    const tenants = await API.tenants("active");
    form.tenantId.innerHTML =
      `<option value="">Select tenant…</option>` +
      tenants.map((t) => `<option value="${t.id}">${escapeHTML(t.firstName + " " + t.lastName)}, Room ${escapeHTML(t.room)}</option>`).join("");
    // Opened from a tenant profile: ?tenant=<id>
    if (param("tenant")) {
      form.tenantId.value = param("tenant");
      document.querySelector(".back-link").href = `tenant-details.html?id=${param("tenant")}&tab=visitors`;
    }
  } catch (err) {
    form.tenantId.innerHTML = `<option value="">Unable to load tenants</option>`;
    showToast(err.message, "error");
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validateFields(form)) return;

    const data = formData(form);
    if (data.timeOut && data.timeOut <= data.timeIn) {
      const err = form.timeOut.closest(".field").querySelector(".error-text");
      form.timeOut.classList.add("invalid");
      err.textContent = "Time out must be later than time in.";
      return;
    }

    const btn = document.getElementById("saveBtn");
    btn.disabled = true;
    btn.textContent = "Saving…";

    try {
      const visitor = await API.addVisitor(data);
      showToast("Visitor record saved.");
      setTimeout(() => (location.href = `visitor-details.html?id=${visitor.id}`), 700);
    } catch (err) {
      showToast(err.message, "error");
      btn.disabled = false;
      btn.textContent = "Save visitor record";
    }
  });
});
