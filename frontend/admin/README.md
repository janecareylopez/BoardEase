# BoardEase – Admin side (frontend only)

Administrator/Owner pages, plus the public pages (Home, Get started, Log in).
Frontend only: HTML5, CSS3, JavaScript, PWA. No backend yet – the app starts with sample demo data
(8 rooms, 13 tenants, bills, payments, agreements, deposits, visitors, requests and announcements).
Anything you add is saved in the browser (`js/admin/mock.js`, localStorage) until the backend is connected.

## Paano patakbuhin

1. Buksan ang buong `BoardEase` folder sa VS Code.
2. I-right-click ang `frontend/admin/index.html` → **Open with Live Server**
   (o pindutin ang **Go Live**, tapos buksan ang `/frontend/admin/index.html`).
3. **Get started → Log in as Administrator/Owner** → `admin` / `admin123`

Para burahin lahat ng nilagay mo at ibalik ang sample data: F12 > Console >
`localStorage.removeItem("be_mock_db_v6")`, tapos i-refresh.

## Where the admin files are

Same folders as the GitHub repo – nothing outside them:

```
frontend/
├── admin/
│   ├── index.html, menu.html, login.html   Public pages (Home, Get started, Log in)
│   ├── dashboard.html … reports.html        Admin pages (26)
│   ├── manifest.json, sw.js                 PWA for the admin side
│   └── README.md                            This guide
├── css/admin.css                            ONE stylesheet for all admin pages
├── js/admin/
│   ├── api.js        API layer (Session, API.*, date helpers)
│   ├── mock.js       Local data store (sample demo data) and business rules
│   ├── app.js        Shared code: formatting, icons, forms, modal, badges,
│   │                 sidebar, dashboard header (notifications + avatar), PWA
│   └── pages/*.js    One script per page
└── assets/
    ├── icons/        logo.svg, logo-light.svg, PWA icons (shared with the tenant app)
    └── images/       boarding-house.jpg (Home), login-room.jpg (Log in)
```
Every admin page loads: `../js/admin/api.js → ../js/admin/mock.js → ../js/admin/app.js → ../js/admin/pages/<page>.js`

All links are **relative** (`dashboard.html`, `../css/admin.css`), the same as the tenant side, so the
pages work with Live Server, the backend server, or any web host.

### What changed when this was moved into the shared repo
| Before (own project) | Now (shared repo) |
|---|---|
| `public/index.html`, `menu.html`, `login.html` | `frontend/admin/` |
| `public/admin/*.html` | `frontend/admin/*.html` |
| `public/css/style.css` | `frontend/css/admin.css` |
| `public/js/api.js`, `mock.js`, `app.js` | `frontend/js/admin/…` |
| `public/js/pages/*.js` | `frontend/js/admin/pages/*.js` |
| `public/icons/`, `public/images/` | `frontend/assets/icons/`, `frontend/assets/images/` |
| `public/manifest.json`, `sw.js` | `frontend/admin/manifest.json`, `sw.js` |
| `/admin/dashboard.html` (absolute links) | `dashboard.html` (relative links) |
| `package.json` + `serve` (port 3000) | Live Server (no extra setup) |

Only the file locations and links changed, plus:
- **Get started → Log in as Tenant** now opens the tenant app (`../tenant/login.html`).
- If a tenant account logs in on the admin log-in page, it is sent to the tenant app.

## Design
- Colors: Burgundy `#7a1f2b`, Dark brown `#3b2a22`, Nude `#e8d5c4`, Paper `#faf7f4`
  (all tokens at the top of `css/admin.css`)
- Font: Public Sans
- Logo: the BoardEase "BE" monogram in burgundy and tan (`assets/icons/logo.svg`)

## Pages
| Module | Pages |
|---|---|
| Public | Home (hero, About BoardEase, Support), Get started (choose Administrator/Owner or Tenant), Log in |
| Dashboard | `dashboard.html` |
| Tenant Management | `tenants.html`, `register-tenant.html`, `tenant-details.html` |
| Visitor Records | `visitors.html`, `visitor-details.html`, `add-visitor.html` |
| Room Management | `rooms.html`, `room-details.html` |
| Billing and Payments | `billing.html`, `bill-details.html`, `utility-breakdown.html`, `payment-details.html` |
| Rental Agreements and Deposits | `agreements.html`, `agreement-form.html`, `agreement-details.html`, `view-agreement.html`, `deposit-details.html`, `edit-deposit.html`, `record-deduction.html` |
| Complaints and Maintenance Requests | `requests.html`, `request-details.html` |
| Announcements and Notifications | `announcements.html`, `announcement-form.html` |
| Reports | `reports.html` |
| Log out | `logout.html` |

## Business rules (`js/admin/mock.js`)
- Room availability: Vacant / Available / Full, from the maximum occupancy and current tenants.
- Move-out: sets the move-out date, deactivates the account, ends the agreement.
- Rent bills per period from the room rate; duplicates are blocked.
- Utilities: (current − previous) × rate per room; shared rooms are split by **occupancy days**.
- Bill status: Paid / Partial / Unpaid / Overdue. Cash is verified right away; online payments wait for Confirm / Reject.
- Deposits: remaining = security deposit − deductions.
- Notifications: bills, payment results, and request updates are stored; payment reminders
  (3 days before due), contract expiry (30 days before end), and announcements are derived.

## Admin and tenant demo data are separate (for now)
The admin side (`js/admin/mock.js`) and the tenant app (`js/tenant/tenant-service.js`) each have
their own demo data in the browser, so something recorded on the admin side does not appear in
the tenant app yet. Once both are connected to the backend and Supabase, they read and write the
same database.
