# Urban Green Space Optimization DSS — Backend

> PHP + MySQL REST API backend for the Urban Green Space Decision Support System.  
> Designed to run on **XAMPP / WAMP** (local development) and deployable to any live PHP host.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [Project Structure](#3-project-structure)
4. [Local Setup (XAMPP / WAMP)](#4-local-setup-xampp--wamp)
5. [Database Setup](#5-database-setup)
6. [Running the Project](#6-running-the-project)
7. [API Reference](#7-api-reference)
8. [Connecting to the Frontend](#8-connecting-to-the-frontend)
9. [Deploying to a Live Server](#9-deploying-to-a-live-server)
10. [Security Notes](#10-security-notes)
11. [Troubleshooting](#11-troubleshooting)

---

## 1. Project Overview

This backend provides a RESTful JSON API that powers the Urban Green Space DSS frontend. It handles:

- **Authentication** — Register, login, logout with bcrypt-hashed passwords and PHP sessions
- **Green Space CRUD** — Add, edit, delete, and list candidate green sites (name, env score, population served, cost)
- **Optimization Engine** — Weighted multi-criteria scoring + greedy budget-constrained site selection (mirrors the frontend weight sliders exactly)
- **User Reports** — Submit and manage community reports linked to specific sites

---

## 2. Tech Stack

| Layer        | Technology              |
|-------------|-------------------------|
| Language     | PHP 7.4+                |
| Database     | MySQL 5.7+ / MariaDB    |
| Server       | Apache (via XAMPP/WAMP) |
| Auth         | PHP Sessions + bcrypt   |
| Data format  | JSON (REST API)         |

---

## 3. Project Structure

```
urban-greenspaces-backend/
│
├── api/
│   ├── auth/
│   │   ├── register.php        # POST   — Create new user account
│   │   ├── login.php           # POST   — Login and start session
│   │   ├── logout.php          # POST   — Destroy session
│   │   └── me.php              # GET    — Get current user info
│   │
│   ├── greenspaces/
│   │   ├── index.php           # GET / POST — List all / Add new site
│   │   └── single.php          # GET / PUT / DELETE — Single site by ?id=
│   │
│   ├── optimization/
│   │   ├── recommend.php       # POST   — Run optimization algorithm
│   │   └── history.php         # GET    — Past optimization runs
│   │
│   └── reports/
│       ├── index.php           # GET / POST — List / Submit report
│       └── single.php          # GET / PUT / DELETE — Single report by ?id=
│
├── config/
│   └── database.php            # DB credentials and connection function
│
├── includes/
│   └── helpers.php             # CORS, session, response, auth guards
│
├── scripts/
│   └── seed_admin.php          # One-time admin user seeder
│
├── uploads/
│   └── reports/                # Uploaded report attachments (auto-created)
│
├── schema.sql                  # Full database schema — run this first
├── .htaccess                   # Apache routing + security rules
└── README.md                   # This file
```

---

## 4. Local Setup (XAMPP / WAMP)

### Step 1 — Install XAMPP

Download and install XAMPP from: https://www.apachefriends.org/

### Step 2 — Start Services

Open the **XAMPP Control Panel** and start:
- ✅ **Apache**
- ✅ **MySQL**

### Step 3 — Place the project files

Copy the entire `urban-greenspaces-backend/` folder into:

```
Windows:  C:\xampp\htdocs\
Mac/Linux: /opt/lampp/htdocs/
```

So the path becomes:
```
C:\xampp\htdocs\urban-greenspaces-backend\
```

### Step 4 — Place the frontend files

Copy the frontend folder (containing `index.html`, `script.js`, `style.css`) into:
```
C:\xampp\htdocs\urban-greenspaces-frontend\
```

> Both the frontend and backend should be inside `htdocs/`.

---

## 5. Database Setup

### Step 1 — Open phpMyAdmin

In your browser: http://localhost/phpmyadmin

### Step 2 — Import the schema

1. Click **"New"** in the left sidebar
2. Name the database: `urban_greenspaces_dss`
3. Click **"Create"**
4. Select the new database, then click the **"Import"** tab
5. Choose the file: `urban-greenspaces-backend/schema.sql`
6. Click **"Go"**

### Step 3 — Configure DB credentials

Open `config/database.php` and update:

```php
define('DB_USER', 'root');   // Your MySQL username (default: root)
define('DB_PASS', '');       // Your MySQL password (default: empty on XAMPP)
```

### Step 4 — Seed the admin user

Open your browser and visit:
```
http://localhost/urban-greenspaces-backend/scripts/seed_admin.php
```

Or run via CLI:
```bash
php scripts/seed_admin.php
```

**Default admin credentials:**
```
Email:    admin@greenspacedss.local
Password: Admin@1234
```

> ⚠️ Change this password after first login!

---

## 6. Running the Project

Once setup is complete:

**Backend API base URL:**
```
http://localhost/urban-greenspaces-backend/api/
```

**Frontend:**
```
http://localhost/urban-greenspaces-frontend/index.html
```

Test the API is working:
```
http://localhost/urban-greenspaces-backend/api/greenspaces/index.php
```
You should see: `{"success":true,"message":"Green spaces retrieved.","data":[]}`

---

## 7. API Reference

All endpoints return JSON. All POST/PUT bodies must be `application/json` (except file uploads which use `multipart/form-data`).

---

### Authentication

#### Register
```
POST /api/auth/register.php
Body: { "username": "john", "email": "john@email.com", "password": "Pass@1234", "role": "public" }
```

#### Login
```
POST /api/auth/login.php
Body: { "email": "john@email.com", "password": "Pass@1234" }
```

#### Logout
```
POST /api/auth/logout.php
```

#### Current User
```
GET /api/auth/me.php
```

---

### Green Spaces

#### List All Sites
```
GET /api/greenspaces/index.php
GET /api/greenspaces/index.php?status=proposed
```

#### Add a Site (requires login)
```
POST /api/greenspaces/index.php
Body:
{
  "name": "Karura Forest Extension",
  "latitude": -1.2320,
  "longitude": 36.8180,
  "env_score": 85,
  "population_served": 12000,
  "cost_millions": 3.5,
  "description": "Proposed extension near Nairobi CBD",
  "space_type": "forest",
  "area_sqm": 50000,
  "status": "proposed"
}
```

#### Get Single Site
```
GET /api/greenspaces/single.php?id=1
```

#### Update Site (requires login, must be owner or admin)
```
PUT /api/greenspaces/single.php?id=1
Body: { "env_score": 90, "status": "active" }
```

#### Delete Site (admin only)
```
DELETE /api/greenspaces/single.php?id=1
```

---

### Optimization

#### Run Optimization
```
POST /api/optimization/recommend.php
Body:
{
  "w_env": 0.4,
  "w_social": 0.35,
  "w_cost": 0.25,
  "budget": 10.0
}
```

**Response includes:**
- `all_sites_ranked` — All sites with composite scores, ranked best to worst
- `selected_sites` — Sites chosen within budget
- `total_cost` — Total cost of selected sites
- `total_score` — Sum of composite scores for selected sites

**Scoring formula:**
```
composite_score = (w_env × norm_env) + (w_social × norm_social) + (w_cost × norm_cost_inverted)
```
Cost is inverted: cheaper sites score higher on cost dimension.

#### Optimization History
```
GET /api/optimization/history.php
GET /api/optimization/history.php?limit=10&offset=0
```

---

### Reports

#### Submit a Report (public, no login required)
```
POST /api/reports/index.php
Body:
{
  "green_space_id": 1,
  "title": "Illegal dumping observed",
  "description": "Waste was dumped near the east gate.",
  "report_type": "pollution"
}
```
Optionally with file: `multipart/form-data` with `attachment` field.

#### List Reports (login required)
```
GET /api/reports/index.php
GET /api/reports/index.php?site_id=1&status=pending
```

#### Get Single Report
```
GET /api/reports/single.php?id=1
```

#### Update Report Status (admin only)
```
PUT /api/reports/single.php?id=1
Body: { "status": "resolved" }
```

#### Delete Report (admin only)
```
DELETE /api/reports/single.php?id=1
```

---

## 8. Connecting to the Frontend

In the frontend's `script.js`, define a base URL and use `fetch()` to call the API.

Add this at the top of `script.js`:

```javascript
const API = 'http://localhost/urban-greenspaces-backend/api';
```

**Example — Load sites from DB and add to map:**
```javascript
async function loadSitesFromDB() {
  const res  = await fetch(`${API}/greenspaces/index.php`);
  const json = await res.json();

  if (json.success) {
    json.data.forEach(site => {
      L.marker([site.latitude, site.longitude])
        .addTo(map)
        .bindPopup(`
          <b>${site.name}</b><br>
          Env Score: ${site.env_score}<br>
          Population: ${site.population_served}<br>
          Cost: $${site.cost_millions}M
        `);
    });
  }
}
loadSitesFromDB();
```

**Example — Save a site on addSite():**
```javascript
async function addSite() {
  const body = {
    name:               document.getElementById('name').value,
    env_score:          parseFloat(document.getElementById('env').value),
    population_served:  parseInt(document.getElementById('social').value),
    cost_millions:      parseFloat(document.getElementById('cost').value),
    latitude:           selectedLat,   // from map click
    longitude:          selectedLng,
    status:             'proposed'
  };

  const res  = await fetch(`${API}/greenspaces/index.php`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(body)
  });
  const json = await res.json();
  console.log(json);
}
```

**Example — Run optimization on calculate():**
```javascript
async function calculate() {
  const body = {
    w_env:    parseFloat(document.getElementById('w_env').value),
    w_social: parseFloat(document.getElementById('w_social').value),
    w_cost:   parseFloat(document.getElementById('w_cost').value),
    budget:   parseFloat(document.getElementById('budget').value)
  };

  const res  = await fetch(`${API}/optimization/recommend.php`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(body)
  });
  const json = await res.json();

  if (json.success) {
    displayResults(json.data.selected_sites, json.data.total_cost);
  }
}
```

---

## 9. Deploying to a Live Server

### Option A — cPanel (Shared Hosting)

1. **Upload files** via cPanel File Manager or FTP (FileZilla) to `public_html/urban-greenspaces-backend/`
2. **Create the database** in cPanel → MySQL Databases
3. **Import** `schema.sql` via phpMyAdmin
4. **Update** `config/database.php` with your hosting DB credentials
5. **Run the seeder** by visiting: `https://yourdomain.com/urban-greenspaces-backend/scripts/seed_admin.php`
6. **Delete the seeder** after running it
7. **Update the frontend** `script.js` API URL to `https://yourdomain.com/urban-greenspaces-backend/api`

### Option B — VPS (Ubuntu + Apache)

```bash
# Install stack
sudo apt update
sudo apt install apache2 mysql-server php php-mysql libapache2-mod-php -y

# Enable mod_rewrite
sudo a2enmod rewrite
sudo systemctl restart apache2

# Deploy files
sudo cp -r urban-greenspaces-backend/ /var/www/html/
sudo chown -R www-data:www-data /var/www/html/urban-greenspaces-backend/
sudo chmod -R 755 /var/www/html/urban-greenspaces-backend/
sudo chmod -R 775 /var/www/html/urban-greenspaces-backend/uploads/

# Import DB
mysql -u root -p < /var/www/html/urban-greenspaces-backend/schema.sql

# Run seeder
php /var/www/html/urban-greenspaces-backend/scripts/seed_admin.php
```

---

## 10. Security Notes

| Risk | Mitigation Applied |
|------|-------------------|
| SQL Injection | All queries use `mysqli` prepared statements |
| Password exposure | bcrypt hashing with cost factor 12 |
| Directory listing | `Options -Indexes` in `.htaccess` |
| Sensitive file access | `.sql`, `.md`, config & scripts dirs blocked via `.htaccess` |
| Unauthorized actions | Auth guards on all write/delete endpoints |
| File upload abuse | Extension whitelist + 5MB size limit |
| CORS | Set to `*` for dev — restrict to your domain in production |

**Before going live, update in `includes/helpers.php`:**
```php
// Replace:
header('Access-Control-Allow-Origin: *');
// With:
header('Access-Control-Allow-Origin: https://yourdomain.com');
```

---

## 11. Troubleshooting

| Problem | Fix |
|--------|-----|
| `Database connection failed` | Check credentials in `config/database.php` |
| `404` on API endpoints | Ensure Apache mod_rewrite is enabled; check `.htaccess` |
| CORS errors in browser | Confirm both frontend and backend run under `localhost` |
| `session not working` | PHP sessions require same domain; use XAMPP for both |
| `uploads/` permission denied | Ensure the `uploads/reports/` folder is writable (chmod 775) |
| JSON parse error | Check PHP error logs; a PHP warning before JSON output breaks parsing |

**Enable PHP error logging (development only):**
Add to top of `config/database.php`:
```php
ini_set('display_errors', 1);
error_reporting(E_ALL);
```

---

## Contributors

- Frontend: [Your Team Members]
- Backend: [Your Name]

---

*Urban Green Space Optimization DSS — Built for sustainable urban planning.*
