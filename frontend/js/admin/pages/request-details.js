// =====================================================
// BoardEase – Complaint / Request Details + Update Status
// =====================================================
let req = null;

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("updateBtn").addEventListener("click", updateModal);
  load();
});

async function load() {
  try {
    req = await API.request(param("id"));
  } catch (err) {
    document.getElementById("qTitle").textContent = "Record not found";
    showToast(err.message, "error");
    return;
  }
  const r = req;
  const isComplaint = r.type === "Complaint";
  const set = (id, v) => (document.getElementById(id).textContent = v || "—");

  set("pageTitle", isComplaint ? "Complaint Details" : "Maintenance Request Details");
  document.querySelector(".back-link").href = `requests.html?type=${r.type}`;
  set("qTitle", `${r.category} ${isComplaint ? "Complaint" : "Request"} #${String(r.id).padStart(4, "0")}`);
  set("qSub", `Submitted by ${r.tenantName}`);
  document.getElementById("qStatus").innerHTML = badge(r.status);
  set("qTenant", r.tenantName);
  set("qRoom", `Room ${r.room}`);
  set("qType", isComplaint ? "Complaint" : "Maintenance request");
  set("qCategory", r.category);
  set("qDate", formatDate(r.date));
  set("qContact", r.contact);
  set("qDesc", r.description);

  // Supporting image (placeholder in the demo)
  document.getElementById("qImage").innerHTML = r.image
    ? `<div class="img-ph support-img">Supporting image</div>`
    : `<p class="muted">No image attached by the tenant.</p>`;

  document.getElementById("qActions").innerHTML = r.actions.length
    ? r.actions.map((a) => `<li><strong>${formatDate(a.date)}</strong><span>${escapeHTML(a.text)}</span></li>`).join("")
    : `<li><strong>No actions yet</strong><span>Update the status once the concern has been reviewed.</span></li>`;

  document.getElementById("updateBtn").classList.toggle("hidden", r.status === "Resolved");
}

function updateModal() {
  const r = req;
  openModal({
    title: "Update request status",
    subtitle: `${r.category}, ${r.tenantName}, Room ${r.room}`,
    submitText: "Save update",
    body: `<ul class="kv" style="margin-bottom:1rem">
        <li><span>Current status</span><span>${escapeHTML(r.status)}</span></li>
        <li><span>Submitted</span><span>${formatDate(r.date)}</span></li>
      </ul>
      <div class="form-grid">
        ${fieldHTML({ name: "status", label: "Request status", type: "select", required: true, full: true, options: ["Pending", "In Progress", "Resolved"].map((s) => `<option ${s === (r.status === "Pending" ? "In Progress" : "Resolved") ? "selected" : ""}>${s}</option>`).join("") })}
        ${fieldHTML({ name: "action", label: "Action taken", type: "textarea", required: true, full: true, placeholder: "e.g. Plumber replaced the faucet washer", attrs: 'maxlength="250" style="min-height:100px"' })}
      </div>
      <div class="note">${icon("bell", "icon icon-sm")} The tenant will be notified of this update in their account.</div>`,
    onSubmit: async (data) => {
      await API.updateRequest(r.id, data);
      showToast("Request status updated. The tenant was notified.");
      load();
    },
  });
}
