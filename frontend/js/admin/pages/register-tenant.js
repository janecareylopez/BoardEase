// =====================================================
// BoardEase – Register Tenant (3-step wizard)
// =====================================================
let rooms = [];

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("registerForm");
  document.getElementById("moveIn").value = todayISO();

  document.getElementById("toStep2").addEventListener("click", () => {
    if (validateFields(panel(1))) goToStep(2);
  });
  document.getElementById("backTo1").addEventListener("click", () => goToStep(1));
  document.getElementById("room").addEventListener("change", showRoomDetails);

  form.addEventListener("submit", submitRegistration);

  document.querySelectorAll("[data-copy]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      const text = document.getElementById(btn.dataset.copy).textContent;
      try {
        await navigator.clipboard.writeText(text);
        showToast("Copied to clipboard.");
      } catch {
        showToast("Copy failed – please copy manually.", "error");
      }
    })
  );

  loadRooms();
});

function panel(n) {
  return document.querySelector(`[data-panel="${n}"]`);
}

function goToStep(n) {
  document.querySelectorAll("[data-panel]").forEach((p) => p.classList.toggle("hidden", Number(p.dataset.panel) !== n));
  document.querySelectorAll(".step").forEach((s) => {
    const k = Number(s.dataset.step);
    s.classList.toggle("active", k === n);
    s.classList.toggle("done", k < n);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function loadRooms() {
  const select = document.getElementById("room");
  try {
    rooms = await API.rooms();
    const available = rooms.filter((r) => r.occupants < r.capacity);
    select.innerHTML =
      `<option value="">Select a room…</option>` +
      available
        .map((r) => `<option value="${r.number}">Room ${r.number}, ${r.type.toLowerCase()} (${r.occupants} of ${r.capacity} occupants)</option>`)
        .join("");
    if (!available.length) document.getElementById("roomHint").textContent = "All rooms have reached their maximum occupancy.";
    const pre = param("room");
    if (pre && available.some((r) => r.number === pre)) {
      select.value = pre;
      showRoomDetails();
    }
  } catch (err) {
    select.innerHTML = `<option value="">Unable to load rooms</option>`;
    showToast(err.message, "error");
  }
}

function showRoomDetails() {
  const r = rooms.find((x) => x.number === document.getElementById("room").value);
  document.getElementById("roomType").value = r ? `${r.type} room` : "";
  document.getElementById("rate").value = r ? `${peso(r.rate)} / month` : "";
}

async function submitRegistration(e) {
  e.preventDefault();
  if (!validateFields(panel(2))) return;

  const btn = document.getElementById("submitBtn");
  btn.disabled = true;
  btn.textContent = "Registering…";

  const data = formData(document.getElementById("registerForm"));
  const payload = {
    firstName: data.firstName,
    lastName: data.lastName,
    birthdate: data.birthdate,
    sex: data.sex,
    contact: data.contact,
    email: data.email,
    address: data.address,
    emergencyContact: { name: data.emName, relationship: data.emRelation, contact: data.emContact },
    room: data.room,
    moveIn: data.moveIn,
  };

  try {
    const { tenant, account } = await API.registerTenant(payload);
    document.getElementById("successTitle").textContent = `${tenant.firstName} ${tenant.lastName} is registered`;
    document.getElementById("credUser").textContent = account.username;
    document.getElementById("credPass").textContent = account.tempPassword;
    goToStep(3);
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "Register tenant";
  }
}
