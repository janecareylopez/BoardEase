// Welcome page: burger menu with About / Support info banners.

const menuBtn = document.getElementById('menuBtn');
const menu = document.getElementById('menu');
const welcomeBody = document.getElementById('welcomeBody');
const panels = {
  about: document.getElementById('panel-about'),
  support: document.getElementById('panel-support'),
};
let openPanel = null;

// Already logged in? Skip the welcome page.
const existing = getSession();
if (existing && existing.access_token && !existing.must_change_password) {
  goToHome(existing.role);
}

function setMenu(open) {
  menu.hidden = !open;
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  menu.querySelectorAll('.menu-item').forEach((item) => {
    item.classList.toggle('is-active', item.dataset.panel === openPanel);
  });
}

function showPanel(name) {
  // Tapping the same option again closes it.
  if (openPanel === name) name = null;
  Object.entries(panels).forEach(([key, el]) => { el.hidden = key !== name; });
  openPanel = name;
  welcomeBody.classList.toggle('is-dimmed', Boolean(name));
}

menuBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  setMenu(menu.hidden);
});

menu.addEventListener('click', (e) => {
  const item = e.target.closest('[data-panel]');
  if (!item) return;
  showPanel(item.dataset.panel);
  setMenu(false);
});

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => showPanel(null));
});

// Tap outside the menu closes it.
document.addEventListener('click', (e) => {
  if (!menu.hidden && !menu.contains(e.target)) setMenu(false);
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!menu.hidden) setMenu(false);
  else if (openPanel) showPanel(null);
});
