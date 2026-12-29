// =====================================================
// BoardEase – Room & Occupancy Management
// =====================================================
let roomList = [];
let roomFilter = "all";

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".tab").forEach((tab) =>
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      roomFilter = tab.dataset.filter;
      renderRooms();
    })
  );
  document.getElementById("search").addEventListener("input", renderRooms);
  document.getElementById("addRoomBtn").addEventListener("click", () => roomModal());
  loadRooms();
});

async function loadRooms() {
  try {
    roomList = await API.rooms();
    const count = (s) => roomList.filter((r) => r.status === s).length;
    document.getElementById("cAll").textContent = roomList.length;
    document.getElementById("cAvailable").textContent = count("Available");
    document.getElementById("cVacant").textContent = count("Vacant");
    document.getElementById("cFull").textContent = count("Full");
    renderRooms();
  } catch (err) {
    showToast(err.message, "error");
  }
}

function renderRooms() {
  const q = document.getElementById("search").value.trim().toLowerCase();
  const list = roomList
    .filter((r) => roomFilter === "all" || r.status === roomFilter)
    .filter((r) => `room ${r.number} ${r.type} ${r.floor}`.toLowerCase().includes(q));

  const grid = document.getElementById("roomGrid");
  if (!list.length) {
    grid.innerHTML = `<div class="card empty-state" style="grid-column:1/-1">${icon("home")}<p>No rooms found.</p></div>`;
    return;
  }
  grid.innerHTML = list
    .map((r) => {
      return `
      <a class="room-card" href="room-details.html?id=${r.id}">
        ${doorArt(r.number)}
        <div class="room-card-body">
          <div class="room-card-top"><h3>Room ${escapeHTML(r.number)}</h3>${badge(r.status)}</div>
          <div class="meta">${escapeHTML(r.type)} room, ${escapeHTML((r.floor || "").toLowerCase())}</div>
          <div class="room-card-foot">
            <span class="meta"><strong>${r.occupants}</strong> of ${r.capacity} occupant${r.capacity > 1 ? "s" : ""}</span>
            <span class="rate">${peso(r.rate)}<small>/mo</small></span>
          </div>
        </div>
      </a>`;
    })
    .join("");
}
