// =====================================================
// BoardEase – Room Details (edit room, move out)
// =====================================================
let room = null;

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("editRoomBtn").addEventListener("click", () => room && roomModal(room, loadRoom));
  loadRoom();
});

async function loadRoom() {
  try {
    room = await API.room(param("id"));
  } catch (err) {
    document.getElementById("rTitle").textContent = "Room not found";
    showToast(err.message, "error");
    return;
  }
  const set = (id, v) => (document.getElementById(id).textContent = v);
  document.title = `Room ${room.number} | BoardEase Admin`;
  document.querySelector(".detail-hero > #rDoor, .detail-hero > .door-art").outerHTML = doorArt(room.number);
  set("rTitle", `Room ${room.number}`);
  set("rSub", `${room.type} room on the ${(room.floor || "—").toLowerCase()}`);
  set("rDesc", room.description || "");
  document.getElementById("rStatus").innerHTML = badge(room.status);
  set("rType", room.type);
  set("rRate", `${peso(room.rate)} / month`);
  set("rCap", `${room.capacity} tenant${room.capacity > 1 ? "s" : ""}`);
  set("rOcc", `${room.occupants} of ${room.capacity}`);
  document.getElementById("rAvail").innerHTML = badge(room.status);
  set("rFloor", room.floor || "—");

  const assign = document.getElementById("assignBtn");
  if (room.available > 0) {
    assign.href = `register-tenant.html?room=${encodeURIComponent(room.number)}`;
    assign.classList.remove("hidden");
  } else {
    assign.classList.add("hidden");
  }

  const tbody = document.getElementById("historyRows");
  if (!room.history.length) {
    tbody.innerHTML = emptyRow(5, "No tenants have been assigned to this room yet.", "user");
    return;
  }
  tbody.innerHTML = room.history
    .map(
      (h) => `
      <tr>
        <td><div class="person"><div class="avatar">${initials(h.name)}</div><div><strong><a href="tenant-details.html?id=${h.id}">${escapeHTML(h.name)}</a></strong></div></div></td>
        <td>${formatDate(h.moveIn)}</td>
        <td>${h.moveOut ? formatDate(h.moveOut) : "—"}</td>
        <td>${h.current ? badge("Active") : badge("Moved out")}</td>
        <td>${h.current ? `<button type="button" class="btn btn-outline btn-sm" data-moveout="${h.id}">Move out</button>` : ""}</td>
      </tr>`
    )
    .join("");
  tbody.querySelectorAll("[data-moveout]").forEach((b) => b.addEventListener("click", () => moveOutModal(+b.dataset.moveout)));
}

function moveOutModal(tenantId) {
  const t = room.history.find((h) => h.id === tenantId);
  openModal({
    title: "Record move-out",
    subtitle: `${t.name}, Room ${room.number}`,
    submitText: "Confirm move-out",
    danger: true,
    body: `<div class="form-grid">
      ${fieldHTML({ name: "tenantName", label: "Tenant", value: t.name, attrs: "readonly" })}
      ${fieldHTML({ name: "moveIn", label: "Move-in date", value: formatDate(t.moveIn), attrs: "readonly" })}
      ${fieldHTML({ name: "moveOut", label: "Move-out date", type: "date", required: true, value: todayISO(), attrs: `min="${t.moveIn}"` })}
      ${fieldHTML({ name: "reason", label: "Reason", type: "select", required: true, options: `<option value="">Select…</option><option>End of contract</option><option>Transferred to another boarding house</option><option>Finished studies / work</option><option>Personal reasons</option><option>Other</option>` })}
    </div>
    <div class="note">${icon("info", "icon icon-sm")} The tenant's account will be deactivated and the rental agreement marked as ended. Shared utility charges for this billing period will only count occupancy days up to the move-out date.</div>`,
    onSubmit: async (data) => {
      if (data.moveOut < t.moveIn) throw new Error("Move-out date cannot be earlier than the move-in date.");
      await API.moveOut(room.id, { tenantId, moveOut: data.moveOut, reason: data.reason });
      showToast(`${t.name} has been moved out.`);
      loadRoom();
    },
  });
}
