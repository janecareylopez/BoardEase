// =====================================================
// BoardEase – Agreements & Deposits list
// =====================================================
const ag = { tab: "agreements", agreements: [], deposits: [] };

document.addEventListener("DOMContentLoaded", () => {
  ag.tab = param("tab") === "deposits" ? "deposits" : "agreements";
  document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => switchTab(t.dataset.tab)));
  document.getElementById("search").addEventListener("input", render);
  switchTab(ag.tab, false);
  load();
});

async function load() {
  try {
    [ag.agreements, ag.deposits] = await Promise.all([API.agreements(), API.deposits()]);
    document.getElementById("cAgr").textContent = ag.agreements.length;
    document.getElementById("cDep").textContent = ag.deposits.length;
    render();
  } catch (err) {
    showToast(err.message, "error");
  }
}

function switchTab(tab, doRender = true) {
  ag.tab = tab;
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === tab));
  document.getElementById("addAgrBtn").classList.toggle("hidden", tab !== "agreements");
  history.replaceState(null, "", `?tab=${tab}`);
  if (doRender) render();
}

function render() {
  const q = document.getElementById("search").value.trim().toLowerCase();
  const head = document.getElementById("agrHead");
  const tbody = document.getElementById("agrRows");

  if (ag.tab === "agreements") {
    head.innerHTML = `<tr><th>Tenant</th><th>Rental rate</th><th>Start date</th><th>End date</th><th>Contract duration</th><th>Contract status</th><th>Actions</th></tr>`;
    const list = ag.agreements.filter((a) => `${a.tenantName} room ${a.room}`.toLowerCase().includes(q));
    if (!list.length) { tbody.innerHTML = emptyRow(7, "No rental agreements found.", "folder"); return; }
    tbody.innerHTML = list
      .map(
        (a) => `<tr>
        <td><div class="person"><div class="avatar" style="border-radius:10px">${icon("file", "icon icon-sm")}</div>
          <div><strong>${escapeHTML(a.tenantName)}</strong><span>Room ${escapeHTML(a.room)}${a.fileName ? ", signed copy on file" : ", no signed copy yet"}</span></div></div></td>
        <td>${peso(a.rate)}</td>
        <td>${formatDate(a.startDate)}</td>
        <td>${formatDate(a.endDate)}</td>
        <td>${a.months} month${a.months > 1 ? "s" : ""}</td>
        <td>${badge(a.status)}</td>
        <td><div class="row-actions">
          <a href="agreement-details.html?id=${a.id}" title="View">${icon("eye", "icon icon-sm")}</a>
          <a href="agreement-form.html?id=${a.id}" title="Edit">${icon("edit", "icon icon-sm")}</a>
          <button type="button" class="danger" title="Delete" data-del="${a.id}">${icon("trash", "icon icon-sm")}</button>
        </div></td>
      </tr>`
      )
      .join("");
    tbody.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => removeAgreement(+b.dataset.del)));
  } else {
    head.innerHTML = `<tr><th>Tenant</th><th>Advance payment</th><th>Security deposit</th><th>Deductions</th><th>Remaining deposit balance</th><th>Rental agreement</th><th>View</th></tr>`;
    const list = ag.deposits.filter((d) => `${d.tenantName} room ${d.room}`.toLowerCase().includes(q));
    if (!list.length) { tbody.innerHTML = emptyRow(7, "No deposit records found.", "card"); return; }
    tbody.innerHTML = list
      .map(
        (d) => `<tr>
        <td><div class="person"><div class="avatar">${initials(d.tenantName)}</div><div><strong>${escapeHTML(d.tenantName)}</strong><span>Room ${escapeHTML(d.room)}</span></div></div></td>
        <td>${peso(d.advance)}</td>
        <td>${peso(d.security)}</td>
        <td>${d.deducted ? `<span style="color:var(--danger)">− ${peso(d.deducted)}</span>` : peso(0)}</td>
        <td><strong>${peso(d.remaining)}</strong></td>
        <td>${badge(d.agreementStatus)}</td>
        <td><div class="row-actions"><a href="deposit-details.html?id=${d.id}" title="View deposit">${icon("eye", "icon icon-sm")}</a></div></td>
      </tr>`
      )
      .join("");
  }
}

async function removeAgreement(id) {
  const a = ag.agreements.find((x) => x.id === id);
  const ok = await confirmDialog({
    title: "Delete rental agreement",
    message: `Delete the rental agreement record of ${a.tenantName}? This cannot be undone.`,
    confirmText: "Delete",
    danger: true,
  });
  if (!ok) return;
  try {
    await API.deleteAgreement(id);
    showToast("Rental agreement deleted.");
    load();
  } catch (err) {
    showToast(err.message, "error");
  }
}
