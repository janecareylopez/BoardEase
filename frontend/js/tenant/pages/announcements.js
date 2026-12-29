// Tenant Announcements list (newest is highlighted).

renderPage(async () => {
  const list = await TenantService.getAnnouncements();
  const item = (a, i) => `
    <a class="card ann ${i === 0 ? 'featured' : ''}" href="announcement.html?id=${encodeURIComponent(a.id)}">
      <span class="icon-chip lg" style="width:48px;height:48px">${icon(a.icon, 22)}</span>
      <span class="body">
        <b>${esc(a.title)}</b>
        <p>${esc(a.summary)}</p>
        <time>${fmtDate(a.posted)} · ${fmtTime(a.posted)}</time>
      </span>
      <span class="chev">${icon('chevron', 18)}</span>
    </a>`;

  return `
    ${pageHead('Announcements', 'Official updates from your boarding house.')}
    <div class="mt">${list.length ? list.map(item).join('') : '<div class="empty">No announcements yet.</div>'}</div>`;
});
