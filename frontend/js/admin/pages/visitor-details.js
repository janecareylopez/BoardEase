// =====================================================
// BoardEase – Visitor Details (view and update a visitor record)
// =====================================================
let visitor = null;

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("editVisitorBtn").addEventListener("click", () => visitor && editModal());
  loadVisitor();
});

async function loadVisitor() {
  const set = (elId, val) => (document.getElementById(elId).textContent = val || "—");
  try {
    const v = (visitor = await API.visitor(param("id")));
    set("vAvatar", initials(v.name));
    set("vName", v.name);
    set("vSub", `Visitor of ${v.tenantName}`);
    set("vTenant", v.tenantName);
    set("vRoom", `Room ${v.room}`);
    set("vDate", formatDate(v.date));
    set("vContact", v.contact);
    set("vIn", formatTime(v.timeIn));
    set("vOut", v.timeOut ? formatTime(v.timeOut) : "Not recorded");
    set("vPurpose", v.purpose);
    document.getElementById("tenantLink").href = `tenant-details.html?id=${v.tenantId}&tab=visitors`;
  } catch (err) {
    set("vName", "Visitor record not found");
    document.getElementById("editVisitorBtn").classList.add("hidden");
    showToast(err.message, "error");
  }
}

function editModal() {
  const v = visitor;
  const phone = 'pattern="^(09|\\+639)\\d{2}\\s?\\d{3}\\s?\\d{4}$" data-pattern-msg="Use 09XX XXX XXXX."';
  openModal({
    title: "Edit visitor information",
    subtitle: `Visitor of ${v.tenantName}, Room ${v.room}`,
    submitText: "Save changes",
    body: `<div class="form-grid">
      ${fieldHTML({ name: "name", label: "Visitor's full name", required: true, value: v.name, full: true })}
      ${fieldHTML({ name: "contact", label: "Contact number", type: "tel", value: v.contact || "", attrs: phone })}
      ${fieldHTML({ name: "date", label: "Visit date", type: "date", required: true, value: v.date, attrs: `max="${todayISO()}"` })}
      ${fieldHTML({ name: "timeIn", label: "Time in", type: "time", required: true, value: v.timeIn })}
      ${fieldHTML({ name: "timeOut", label: "Time out", type: "time", value: v.timeOut || "" })}
      ${fieldHTML({ name: "purpose", label: "Purpose of visit", type: "textarea", required: true, value: v.purpose, full: true, attrs: 'maxlength="300"' })}
    </div>`,
    onSubmit: async (data) => {
      if (data.timeOut && data.timeOut < data.timeIn) throw new Error("Time out cannot be earlier than time in.");
      await API.updateVisitor(v.id, data);
      showToast("Visitor information updated.");
      loadVisitor();
    },
  });
}
