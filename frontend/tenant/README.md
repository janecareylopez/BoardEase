# Tenant side (frontend only)

All tenant screens with working buttons. **No backend yet:** the data comes from demo data in
`js/tenant/auth-service.js` (accounts) and `js/tenant/tenant-service.js` (everything else).
Changes you make while testing (payments, requests, read notifications…) are saved in the browser.

## Run it

1. Open the `BoardEase` folder in VS Code.
2. Right-click `frontend/tenant/index.html` → **Open with Live Server**.
3. On a phone: VS Code **PORTS** tab → forward port `5500` → set it to **Public** → open the link +
   `/frontend/tenant/index.html`.

## Demo accounts

| Username | Password | What happens |
|---|---|---|
| `jdelacruz` | `password123` | Goes to the Dashboard |
| `newtenant` | `temp1234` | First login → must set a new password |
| `inactive` | `password123` | Blocked: "account is not active" |

Forgot Password verification code: **`123456`**

## Screens

| Page | File |
|---|---|
| Welcome, Login, Forgot, Verify, Reset | `index.html`, `login.html`, `forgot-password.html`, `verify-code.html`, `reset-password.html` |
| Dashboard | `dashboard.html` |
| Notifications | `notifications.html` |
| My Profile / Edit Profile / Change Password | `profile.html`, `edit-profile.html`, `change-password.html` |
| My Room | `room.html` |
| My Contract / Deposit Records | `contract.html`, `deposits.html` |
| Rental Bills / Utility Bills / Billing History | `rental-bills.html`, `utility-bills.html`, `billing-history.html` |
| Payment History / Submit Payment / Payment Details / Receipt | `payment-history.html`, `submit-payment.html`, `payment-details.html`, `receipt.html` |
| Maintenance Request | `requests.html` |
| Announcements (list / details) | `announcements.html`, `announcement.html` |
| Support | `support.html` |

Every page after login has the same header (menu, bell, profile) and side menu. These come from
`js/tenant/layout.js`. Each page's content is in `js/tenant/pages/<page>.js`.

## Try the payment flow

1. **Utility Bills** → **Choose payment method**
2. Upload any JPG/PNG, type a reference number → **Submit proof of payment** → status is **Pending**
3. On Payment Details, tap **Demo only: simulate administrator verification**
   (in the real system the admin does this on the admin side)
4. Status becomes **Verified** → a **Payment verified** notification appears → **View receipt** →
   **Download receipt (PDF)** (choose *Save as PDF* on the print screen)

## Reset the demo

Browser console (`F12` → Console):

```js
localStorage.removeItem('be_tenant_demo');   // bills, payments, requests, notifications
localStorage.removeItem('be_demo_users');    // demo passwords
```

## When the backend is ready

Set `USE_MOCK = false` in `js/tenant/auth-service.js`. Every function in `tenant-service.js` has
a comment with the API route it will call (for example `GET /api/tenant/bills`). The backend
needs to return the same fields as the demo data in that file. The pages don't need to change.

## Changing things

- Colors: `:root` at the top of `css/tenant.css`
- Demo data (names, amounts, dates): `TENANT_SEED` in `js/tenant/tenant-service.js`
- Menu items: `NAV` in `js/tenant/layout.js`
- Request categories: `REQUEST_CATEGORIES` in `js/tenant/tenant-service.js`
- If a phone still shows old files: hard refresh, or change `CACHE` in `tenant/sw.js`.
