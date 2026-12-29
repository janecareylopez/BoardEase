// Tenant Announcement details

renderPage(async () => {
  const a = await TenantService.getAnnouncement(param('id'));
  document.title = `${a.title} · BoardEase`;
  return `
    ${pageHead('Announcements', 'Official updates from your boarding house.')}
    <article class="card ann-detail">
      <div class="head">
        <span class="icon-chip lg" style="width:50px;height:50px">${icon(a.icon, 22)}</span>
        <div><b>${esc(a.title)}</b><small>${esc(a.postedBy)} · ${fmtLong(a.posted)}</small></div>
      </div>
      <div class="content">${a.body.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
      <p class="foot">${icon('clock', 17)} Posted ${fmtDate(a.posted)} · ${fmtTime(a.posted)}</p>
    </article>
    <div class="actions"><a class="btn btn-secondary" href="announcements.html">View all announcements</a></div>`;
});
