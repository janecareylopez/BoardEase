// =====================================================
// BoardEase – View Agreement
// Shows the signed rental agreement uploaded by the admin.
// Demo: shows a preview placeholder for the uploaded file.
// =====================================================
document.addEventListener("DOMContentLoaded", async () => {
  const box = document.getElementById("docViewer");
  let a;
  try {
    a = await API.agreement(param("id"));
  } catch (err) {
    box.innerHTML = `<p class="muted">Agreement not found.</p>`;
    return;
  }
  document.querySelector(".back-link").href = `agreement-details.html?id=${a.id}`;
  document.getElementById("pageSub").textContent = `${a.tenantName}, Room ${a.room}`;

  if (!a.fileName) {
    box.innerHTML = `<div class="empty-state">${icon("file")}<p>No signed copy has been uploaded for this agreement.</p>
      <a class="btn btn-primary btn-sm" href="agreement-form.html?id=${a.id}" style="margin-top:14px">Upload signed copy</a></div>`;
    return;
  }
  box.innerHTML = `
    <div class="doc-bar">
      <span class="file-chip">${icon("file", "icon icon-sm")} ${escapeHTML(a.fileName)}</span>
      <span class="muted">Uploaded copy of the signed agreement</span>
    </div>
    <div class="doc-frame" role="img" aria-label="Preview of ${escapeHTML(a.fileName)}">
      <div class="doc-sheet">
        <span class="line w60 center"></span><span class="line w40 center"></span>
        <span class="line"></span><span class="line"></span><span class="line w80"></span>
        <span class="line"></span><span class="line w70"></span><span class="line"></span><span class="line w50"></span>
        <div class="doc-sign"><div>Owner / Administrator</div><div>Tenant</div></div>
      </div>
      <p class="doc-note">The file will display here once storage is connected.</p>
    </div>`;
});
