# BoardEase – Paano magtrabaho sa GitHub bilang team

Isang repo lang: **github.com/janecareylopez/BoardEase**. Lahat ng code (admin, tenant, backend)
ay dito dapat naka-push para iisang system lang tayo.

## Saan ilalagay ang files

```
BoardEase/
├── backend/src/       Express + Supabase (config, controllers, middleware, routes, services, server.js)
├── database/          SQL / schema
├── docs/              Mga guide (ito)
└── frontend/
    ├── admin/          Admin pages + Home, Get started, Log in (.html), admin README
    ├── tenant/         Tenant pages (.html), tenant README
    ├── css/            admin.css, tenant.css
    ├── js/admin/       Admin scripts
    ├── js/tenant/      Tenant scripts
    └── assets/         Logo, icons, images, sample PDFs (shared)
```

Walang file sa labas ng mga folder na ito. Lahat ng link sa HTML/JS ay **relative**
(hal. `dashboard.html`, `../css/admin.css`), hindi nagsisimula sa `/`.

**Patakbuhin:** buksan ang `BoardEase` folder sa VS Code → **Go Live**, tapos:
- Admin: `http://127.0.0.1:5500/frontend/admin/index.html` (`admin` / `admin123`)
- Tenant: `http://127.0.0.1:5500/frontend/tenant/index.html` (`jdelacruz` / `password123`)

**Rule:** admin files sa `admin` folders lang, tenant files sa `tenant` folders lang.
Kapag kailangang galawin ang shared file (`backend/src/server.js`, `frontend/assets/`, `README.md`),
sabihan muna ang team sa GC.

## Unang beses (isang beses lang)

1. I-install ang **Git**: https://git-scm.com/downloads (Next lang nang Next).
2. Sa VS Code: **Ctrl + Shift + P** → `Git: Clone` → i-paste:
   `https://github.com/janecareylopez/BoardEase.git` → pumili ng folder → **Open**.
3. Mag-sign in sa GitHub kapag hiningi.
4. Siguraduhing na-add ka ni Jane bilang **collaborator**
   (sa GitHub: repo → **Settings → Collaborators → Add people**), para makapag-push ka.

## Bago magsimula sa bawat araw

Kunin muna ang pinakabagong code ng team:
```
git checkout main
git pull
```

## Gumawa ng sariling branch para sa ginagawa mo

```
git checkout -b admin-side        (o tenant-side, backend, atbp.)
```
Kapag may branch ka na, `git checkout admin-side` na lang sa susunod.

## I-save at i-upload ang trabaho mo

Sa VS Code, **Source Control** (icon sa kaliwa na parang sanga):
1. Lagyan ng message, hal. `Add tenant registration page`
2. **Commit**
3. **Sync Changes** / **Publish Branch**

O sa terminal:
```
git add .
git commit -m "Add tenant registration page"
git push -u origin admin-side
```

## Isama sa main (Pull Request)

1. Sa GitHub, lalabas ang **Compare & pull request** → pindutin.
2. Pakita sa team, tapos **Merge pull request**.
3. Pagkatapos ma-merge, lahat ay mag-`git pull` sa `main`.

## Huwag i-commit

- `node_modules/` at `.env` (naka-`.gitignore` na)
- `desktop.ini` (galing sa Windows/OneDrive) – idagdag sa `.gitignore`

## Kung may "conflict"

Ibig sabihin, parehong file ang binago ng dalawang tao. Bubuksan ito ng VS Code at may
**Accept Current / Accept Incoming / Accept Both** sa itaas ng bawat parte. Kapag hindi sigurado,
magtanong muna sa may-ari ng file bago pumili.
