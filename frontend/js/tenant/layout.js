// Shared layout for tenant pages after login: header, navigation drawer, page loading.
// Each page has <body class="app" data-page="..."> and <main class="page" id="page">.

// Not logged in? Go to login. First login? Must change the temporary password first.
(function guard() {
  const session = getSession();
  if (!session || !session.access_token) {
    window.location.replace('login.html');
  } else if (session.must_change_password) {
    window.location.replace('reset-password.html?mode=first');
  }
})();

const NAV = {
  main: [
    { key: 'dashboard', label: 'Dashboard', icon: 'home', href: 'dashboard.html' },
    { key: 'room', label: 'My Room', icon: 'bed', href: 'room.html' },
    { key: 'rental-bills', label: 'Rental Bills', icon: 'receipt', href: 'rental-bills.html' },
    { key: 'utility-bills', label: 'Utility Bills', icon: 'bolt', href: 'utility-bills.html' },
    { key: 'payment-history', label: 'Payment History', icon: 'wallet', href: 'payment-history.html' },
    { key: 'contract', label: 'Agreement & Deposits', icon: 'doc', href: 'contract.html' },
    { key: 'requests', label: 'My Requests', icon: 'wrench', href: 'requests.html' },
  ],
  account: [
    { key: 'announcements', label: 'Announcements', icon: 'megaphone', href: 'announcements.html' },
    { key: 'profile', label: 'My Profile', icon: 'user', href: 'profile.html' },
    { key: 'support', label: 'Support', icon: 'help', href: 'support.html' },
  ],
};

// Pages that belong to a menu item (so the right item is highlighted).
const NAV_PARENT = {
  'billing-history': 'payment-history',
  'payment-details': 'payment-history',
  'submit-payment': 'payment-history',
  receipt: 'payment-history',
  deposits: 'contract',
  announcement: 'announcements',
  'edit-profile': 'profile',
  'change-password': 'profile',
};

const Layout = {
  page: document.body.dataset.page,

  init() {
    const current = NAV_PARENT[this.page] || this.page;
    const shell = document.createElement('div');
    shell.className = 'app-shell';
    document.body.prepend(shell);
    shell.appendChild(document.getElementById('page'));

    shell.insertAdjacentHTML('afterbegin', `
      <header class="app-header" id="appHeader">
        <button class="hbtn" id="drawerBtn" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="drawer">${icon('menu', 22)}</button>
        <a class="brand-mini" href="dashboard.html" aria-label="BoardEase dashboard">
          <span class="logo-tile"><img src="../assets/icons/logo.svg" alt=""></span>
          <b>BoardEase</b>
        </a>
        <a class="hbtn bell ${this.page === 'notifications' ? 'is-current' : ''}" href="notifications.html" aria-label="Notifications">
          ${icon('bell', 21)}<span class="dot" id="bellDot" hidden></span>
        </a>
        <a class="avatar ${['profile', 'edit-profile', 'change-password'].includes(this.page) ? 'is-current' : ''}" id="headerAvatar" href="profile.html" aria-label="My profile">··</a>
      </header>
      <div class="drawer-backdrop" id="drawerBackdrop"></div>
      <nav class="drawer" id="drawer" aria-label="Main menu" aria-hidden="true">
        <a class="drawer-profile" href="profile.html">
          <span class="avatar" id="drawerAvatar">··</span>
          <span><b id="drawerName">&nbsp;</b><small id="drawerRoom">&nbsp;</small></span>
          <span class="chev">${icon('chevron', 18)}</span>
        </a>
        <p class="drawer-label">Menu</p>
        ${NAV.main.map((item) => this.navItem(item, current)).join('')}
        <div class="drawer-sep"></div>
        <p class="drawer-label">Updates &amp; account</p>
        ${NAV.account.map((item) => this.navItem(item, current)).join('')}
        <div class="drawer-bottom">
          <div class="drawer-sep"></div>
          <button class="drawer-item logout" type="button" id="logoutBtn">${icon('logout', 22)} Log Out</button>
        </div>
      </nav>`);

    const header = document.getElementById('appHeader');
    const setHeaderHeight = () => document.documentElement.style.setProperty('--header-h', `${header.offsetHeight}px`);
    setHeaderHeight();
    window.addEventListener('resize', setHeaderHeight);

    document.getElementById('drawerBtn').addEventListener('click', () => this.toggleDrawer());
    document.getElementById('drawerBackdrop').addEventListener('click', () => this.toggleDrawer(false));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.toggleDrawer(false); });
    document.getElementById('logoutBtn').addEventListener('click', () => Layout.logout());

    this.refreshBell();
    TenantService.getProfile().then((p) => {
      const ini = initials(p.fullName);
      document.getElementById('headerAvatar').textContent = ini;
      document.getElementById('drawerAvatar').textContent = ini;
      document.getElementById('drawerName').textContent = p.fullName;
      document.getElementById('drawerRoom').textContent = `Room ${p.room} · Tenant`;
    }).catch(() => {});

    // Coming back with the phone's back button: refresh the bell.
    window.addEventListener('pageshow', () => this.refreshBell());
  },

  navItem(item, current) {
    const active = item.key === current;
    return `<a class="drawer-item ${active ? 'is-active' : ''}" href="${item.href}" ${active ? 'aria-current="page"' : ''}>${icon(item.icon, 22)} ${item.label}</a>`;
  },

  toggleDrawer(open) {
    const isOpen = typeof open === 'boolean' ? open : !document.body.classList.contains('drawer-open');
    document.body.classList.toggle('drawer-open', isOpen);
    const btn = document.getElementById('drawerBtn');
    btn.classList.toggle('is-open', isOpen);
    btn.setAttribute('aria-expanded', String(isOpen));
    btn.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
    btn.innerHTML = icon(isOpen ? 'x' : 'menu', 22);
    document.getElementById('drawer').setAttribute('aria-hidden', String(!isOpen));
  },

  refreshBell() {
    const dot = document.getElementById('bellDot');
    if (dot) dot.hidden = TenantService.unreadCountSync() === 0;
  },

  logout() {
    clearSession();
    window.location.replace('index.html');
  },
};

// Shows a spinner, builds the page HTML, then runs `after` to attach button handlers.
async function renderPage(build, after) {
  const el = document.getElementById('page');
  el.innerHTML = '<div class="page-loading"><span class="spinner" aria-label="Loading"></span></div>';
  try {
    el.innerHTML = await build();
    if (after) after(el);
  } catch (err) {
    console.error(err);
    el.innerHTML = `
      <div class="page-head"><div><h1>Something went wrong</h1><p class="sub">${esc(err.message)}</p></div></div>
      <div class="actions"><a class="btn btn-primary" href="dashboard.html">Back to Dashboard</a></div>`;
  }
}

// Page title + subtitle block.
function pageHead(title, subtitle, action = '') {
  return `<div class="page-head"><div><h1>${esc(title)}</h1><p class="sub">${esc(subtitle)}</p></div>${action}</div>`;
}

Layout.init();
