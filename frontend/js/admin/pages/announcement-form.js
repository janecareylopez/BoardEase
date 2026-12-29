// =====================================================
// BoardEase – New / Edit Announcement
// ?id=<announcementId> → edit mode. Publishing notifies all
// active tenants.
// =====================================================
document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("annForm");
  const editId = param("id");
  const btn = document.getElementById("saveBtn");
  const count = document.getElementById("bodyCount");
  let existing = null;

  if (editId) {
    try {
      existing = await API.announcement(editId);
    } catch (err) {
      showToast(err.message, "error");
      return;
    }
    document.title = "Edit announcement | BoardEase Admin";
    document.getElementById("pageTitle").textContent = "Edit Announcement";
    document.getElementById("pageSub").textContent = `Published ${formatDate(existing.date)}`;
    form.title.value = existing.title;
    form.category.value = existing.category;
    form.body.value = existing.body;
    form.eventDate.value = existing.eventDate || "";
    btn.textContent = "Save changes";
  }

  const syncCount = () => (count.textContent = `${form.body.value.length} / 1000`);
  form.body.addEventListener("input", syncCount);
  syncCount();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validateFields(form)) return;
    const data = formData(form);
    btn.disabled = true;
    const label = btn.textContent;
    btn.textContent = "Saving…";
    try {
      if (existing) await API.updateAnnouncement(existing.id, data);
      else await API.addAnnouncement(data);
      showToast(existing ? "Announcement saved." : "Announcement published. Tenants were notified.");
      setTimeout(() => (location.href = "announcements.html"), 650);
    } catch (err) {
      showToast(err.message, "error");
      btn.disabled = false;
      btn.textContent = label;
    }
  });
});
