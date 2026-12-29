// Tenant Notifications: All / Unread tabs, mark all read, tap to open.

let notifTab = 'all';

function notifItem(n) {
  return `
    <button class="notif ${n.read ? '' : 'unread'}" type="button" data-id="${esc(n.id)}" data-link="${esc(n.link || '')}">
      <span class="icon-chip lg">${icon(n.icon, 20)}</span>
      <span class="body">
        <b>${esc(n.title)}</b>
        <p>${esc(n.body)}</p>
        <time>${fmtRelative(n.time)}</time>
        ${n.cta ? `<span class="cta">${esc(n.cta)} ${icon('chevron', 16)}</span>` : ''}
      </span>
      ${n.read ? `<span class="chev">${icon('chevron', 16)}</span>` : '<span class="udot" aria-label="Unread"></span>'}
    </button>`;
}

function buildNotifications(list) {
  const unread = list.filter((n) => !n.read).length;
  const shown = notifTab === 'unread' ? list.filter((n) => !n.read) : list;
  const today = new Date();
  const todays = shown.filter((n) => isSameDay(toDate(n.time), today));
  const earlier = shown.filter((n) => !isSameDay(toDate(n.time), today));

  let items = '';
  if (!shown.length) {
    items = `<div class="empty mt">${notifTab === 'unread' ? "You're all caught up!" : 'No notifications yet.'}</div>`;
  } else {
    if (todays.length) items += `<p class="group-label">Today</p>${todays.map(notifItem).join('')}`;
    if (earlier.length) items += `<p class="group-label">Earlier</p>${earlier.map(notifItem).join('')}`;
  }

  return `
    ${pageHead('Notifications', 'Stay updated on your boarding house.', unread ? '<button class="link" type="button" id="markAll">Mark all read</button>' : '')}
    <div class="pills" role="tablist">
      <button class="pill ${notifTab === 'all' ? 'is-active' : ''}" type="button" data-tab="all" role="tab">All notifications</button>
      <button class="pill ${notifTab === 'unread' ? 'is-active' : ''}" type="button" data-tab="unread" role="tab">Unread (${unread})</button>
    </div>
    ${items}`;
}

function loadNotifications() {
  renderPage(async () => buildNotifications(await TenantService.getNotifications()), (el) => {
    el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => {
      notifTab = b.dataset.tab;
      loadNotifications();
    }));

    const markAll = el.querySelector('#markAll');
    if (markAll) markAll.addEventListener('click', async () => {
      await TenantService.markAllNotificationsRead();
      Layout.refreshBell();
      showToast('All notifications marked as read');
      loadNotifications();
    });

    el.querySelectorAll('.notif').forEach((item) => item.addEventListener('click', async () => {
      await TenantService.markNotificationRead(item.dataset.id);
      Layout.refreshBell();
      if (item.dataset.link) window.location.href = item.dataset.link;
      else loadNotifications();
    }));
  });
}

loadNotifications();
