# 🌿 Kijani Kenya — Urban Green Progress Tracker

> **Problem Solved:** Kenya's urban greening programmes have no centralised system to track tree planting progress, survival rates, and field officer activity across counties. Officers reported via paper forms and WhatsApp. Data was fragmented, inconsistent, and never aggregated. Kijani Kenya fixes this with a real-time web system accessible to admins, officers, NGO partners, and the public.

---

## 📁 Project Structure

```
kijani/
├── frontend/
│   └── index.html          ← Full SPA: login, dashboard, sites, reports, alerts, docs
├── backend/
│   ├── server.js           ← Node.js/Express REST API (all logic + in-memory DB)
│   ├── schema.sql          ← PostgreSQL production schema (tables, views, triggers)
│   ├── package.json
│   └── .env.example
└── README.md
```

---

## 🚀 Quick Start (5 minutes)

### 1. Run the Backend

```bash
cd backend
npm install
node server.js
# → API live at http://localhost:3000
```

### 2. Open the Frontend

Open `frontend/index.html` in your browser — no build required.

> **Note:** The frontend talks to `http://localhost:3000/api`. Make sure the backend is running first.

---

## 🔐 Demo Login Accounts

| Email | Password | Role | Access |
|-------|----------|------|--------|
| `amina@kijani.ke` | `Admin2026!` | **Admin** | Everything |
| `james@kijani.ke` | `Officer123` | **Officer** | Sites, reports, alerts |
| `fatuma@kijani.ke`| `Officer123` | **Officer** | Sites, reports |
| `brian@kijani.ke` | `Officer123` | **NGO** | Sites, reports |
| `public@kijani.ke`| `Public123` | **Public** | Dashboard, sites (read-only) |

---

## 🎯 Problem → Solution Mapping

| Problem | Solution in Kijani |
|---------|-------------------|
| Paper-based planting logs | Digital field reports via web form |
| No visibility on survival rates | Automatic computation: `(surviving/planted) × 100%` |
| Alerts missed until site visits | Auto-generated alerts when survival < 85% |
| No county-level progress view | Aggregated stats + county bar chart |
| Public can't see progress | Public read-only dashboard (no login needed for stats) |
| Officers editing each other's sites | Role-based access: officers own their sites |

---

## 📡 API Reference

**Base URL:** `http://localhost:3000/api`

### Authentication

```
POST /api/auth/login      → Get JWT token
GET  /api/auth/me         → Current user profile
```

**All protected routes require:** `Authorization: Bearer <token>`

---

### Sites (Planting Locations)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET`  | `/api/sites` | Any | List sites. Filters: `?county=Nairobi&status=active&alert=true` |
| `GET`  | `/api/sites/:id` | Any | Site detail with reports & alerts |
| `POST` | `/api/sites` | Officer+ | Register new planting site |
| `PATCH`| `/api/sites/:id/progress` | Officer+ | Update planted/surviving counts |
| `DELETE`| `/api/sites/:id` | Admin | Delete site |

**PATCH progress example:**
```json
// PATCH /api/sites/site_001/progress
{ "planted": 3820, "surviving": 3541, "notes": "Phase 2 starting" }

// Response includes auto-computed fields:
{ "survival_rate": 92.7, "progress_pct": 76.4, "alert": null }
```

---

### Field Reports

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET`  | `/api/reports` | Login | All reports. Filter: `?site_id=site_001` |
| `POST` | `/api/reports` | Officer+ | Submit field report (auto-updates site counts) |

**POST report example:**
```json
{
  "site_id": "site_003",
  "trees_planted_today": 200,
  "trees_died": 5,
  "weather": "Partly cloudy, 29°C",
  "soil_condition": "Waterlogged — ideal for mangroves",
  "challenges": "Access road muddy after rain",
  "photos_count": 6
}
```

---

### Alerts (Auto-generated)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET`  | `/api/alerts` | Login | Open alerts with site name/county |
| `PATCH`| `/api/alerts/:id/resolve` | Officer+ | Mark resolved |

**Alert triggers:**
- Survival rate drops below **85%** → `survival_rate_low` alert (warning)
- Survival rate drops below **70%** → `survival_rate_low` alert (danger)
- Behind schedule → `behind_schedule` alert

---

### Stats (Public)

```
GET /api/stats    → No auth required
```

```json
{
  "summary": {
    "total_sites": 6,
    "active_sites": 4,
    "total_planted": 11600,
    "total_target": 19800,
    "overall_progress": 58.6,
    "overall_survival": 93.2,
    "total_area_ha": 48.5,
    "counties_covered": 4,
    "open_alerts": 2
  },
  "by_county": [
    { "county": "Nairobi", "planted": 5020, "sites": 2 }
  ]
}
```

---

### Users (Admin only)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET`  | `/api/users` | Admin | List all team members |
| `POST` | `/api/users` | Admin | Create new user |

---

### Health Check

```
GET /api/health    → { status: "healthy", db: { sites: 6, ... } }
```

---

## 🗄️ Database Schema

### Tables

| Table | Purpose |
|-------|---------|
| `users` | Admin, officers, NGO, public accounts |
| `sites` | Each planting site with location, targets, metrics |
| `reports` | Daily field submissions from officers |
| `alerts` | Auto-generated when thresholds breached |
| `progress_snapshots` | Monthly snapshots for trend charts |
| `tree_species` | Registry of 10 indigenous + exotic species |

### Key Views

| View | Returns |
|------|---------|
| `v_dashboard_summary` | Aggregate stats for public dashboard |
| `v_county_stats` | Per-county planting totals |
| `v_sites_computed` | Sites with computed survival_rate + progress_pct |

### Auto-Alert Trigger

When `sites.planted` or `sites.surviving` is updated, `fn_check_site_alerts()` fires automatically and inserts an alert if survival rate < 85%.

---

## 🚀 Production Deployment

### Switch to PostgreSQL

1. Install dependencies: `npm install pg`
2. Replace the in-memory `DB` object in `server.js` with pg queries
3. Run schema: `psql -d kijani_kenya -f schema.sql`

### Environment Variables

```bash
PORT=3000
JWT_SECRET=your-very-long-secret-key
DATABASE_URL=postgres://user:password@localhost:5432/kijani_kenya
NODE_ENV=production
```

### PM2 (Process Manager)

```bash
npm install -g pm2
pm2 start server.js --name kijani-api
pm2 save && pm2 startup
```

### Nginx Reverse Proxy

```nginx
location /api {
    proxy_pass http://localhost:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
}
```

---

## 🛠️ Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Frontend | HTML5, CSS3, Vanilla JS | No build step — works on any device |
| Backend | Node.js + Express | Fast, lightweight REST API |
| Auth | JWT + bcryptjs | Stateless, secure, role-based |
| Database (dev) | In-memory JS objects | Zero-setup for demos |
| Database (prod) | PostgreSQL | Relational, triggers, computed views |
| Fonts | Syne + Crimson Pro | Distinctive, not generic |

---

## 🌍 Kenyan Context

- All 8 active sites reference real Kenyan geography
- Tree species include indigenous Kenyan species (Croton, African Olive, Mangroves)
- Counties: Nairobi, Mombasa, Kisumu, Nakuru, Uasin Gishu
- Alert thresholds informed by Kenya Forest Service survival benchmarks

---

## 📄 License

MIT © Kijani Kenya 2026  
Built for Kenya's urban greening mission 🌳
