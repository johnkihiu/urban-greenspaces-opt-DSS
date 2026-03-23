/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║  KIJANI KENYA — Urban Tree Planting Progress Tracker API    ║
 * ║  Node.js + Express  |  v1.0.0                               ║
 * ╚══════════════════════════════════════════════════════════════╝
 *
 * PROBLEM SOLVED:
 *   Kenya's urban greening programmes have no centralised system
 *   to track tree planting progress, survival rates, and field
 *   officer activity across counties. This API provides that
 *   backbone — enabling real-time progress tracking, alerts for
 *   underperforming sites, and transparent public reporting.
 *
 * RUN:
 *   npm install && node server.js
 *   → http://localhost:3000
 */

const express   = require('express');
const cors      = require('cors');
const jwt       = require('jsonwebtoken');
const bcrypt    = require('bcryptjs');
const { v4: uuid } = require('uuid');

const app    = express();
const PORT   = process.env.PORT || 3000;
const SECRET = process.env.JWT_SECRET || 'kijani-dev-secret-2026';

app.use(cors());
app.use(express.json());
app.use(express.static('../frontend'));  // serve frontend files

// ══════════════════════════════════════════════════════════════
//  IN-MEMORY DATABASE  (swap these arrays for real DB queries)
// ══════════════════════════════════════════════════════════════

const DB = {

  users: [
    {
      id: 'usr_001',
      name: 'Amina Wanjiku',
      email: 'amina@kijani.ke',
      password: bcrypt.hashSync('Admin2026!', 10),
      role: 'admin',
      county: 'Nairobi',
      avatar: 'AW',
      joined: '2024-01-15',
    },
    {
      id: 'usr_002',
      name: 'James Otieno',
      email: 'james@kijani.ke',
      password: bcrypt.hashSync('Officer123', 10),
      role: 'officer',
      county: 'Kisumu',
      avatar: 'JO',
      joined: '2024-03-10',
    },
    {
      id: 'usr_003',
      name: 'Fatuma Hassan',
      email: 'fatuma@kijani.ke',
      password: bcrypt.hashSync('Officer123', 10),
      role: 'officer',
      county: 'Mombasa',
      avatar: 'FH',
      joined: '2024-05-20',
    },
    {
      id: 'usr_004',
      name: 'Brian Kamau',
      email: 'brian@kijani.ke',
      password: bcrypt.hashSync('Officer123', 10),
      role: 'ngo',
      county: 'Nakuru',
      avatar: 'BK',
      joined: '2024-07-01',
    },
    {
      id: 'usr_005',
      name: 'Public Viewer',
      email: 'public@kijani.ke',
      password: bcrypt.hashSync('Public123', 10),
      role: 'public',
      county: null,
      avatar: 'PV',
      joined: '2024-08-01',
    },
  ],

  sites: [
    {
      id: 'site_001',
      name: 'Karura Forest Extension',
      county: 'Nairobi',
      sub_county: 'Roysambu',
      officer_id: 'usr_001',
      type: 'forest_corridor',
      status: 'active',
      target_trees: 5000,
      planted: 3820,
      surviving: 3541,
      area_ha: 12.4,
      species: ['Croton megalocarpus', 'African Olive', 'Nandi Flame'],
      start_date: '2024-02-01',
      target_date: '2025-02-01',
      lat: -1.2355,
      lng: 36.8271,
      last_updated: '2026-02-10',
      notes: 'Phase 2 planting begins March 2026',
      alert: null,
    },
    {
      id: 'site_002',
      name: 'Kibera Road Green Belt',
      county: 'Nairobi',
      sub_county: 'Langata',
      officer_id: 'usr_001',
      type: 'road_corridor',
      status: 'active',
      target_trees: 1200,
      planted: 1200,
      surviving: 980,
      area_ha: 2.1,
      species: ['Jacaranda', 'Bougainvillea'],
      start_date: '2024-05-15',
      target_date: '2024-12-15',
      lat: -1.3133,
      lng: 36.7853,
      last_updated: '2026-01-28',
      notes: 'Target met. Monitoring phase.',
      alert: 'survival_rate_low',
    },
    {
      id: 'site_003',
      name: 'Tudor Creek Mangroves',
      county: 'Mombasa',
      sub_county: 'Changamwe',
      officer_id: 'usr_003',
      type: 'wetland_mangrove',
      status: 'active',
      target_trees: 8000,
      planted: 5200,
      surviving: 5050,
      area_ha: 18.7,
      species: ['Avicennia marina', 'Rhizophora mucronata', 'Ceriops tagal'],
      start_date: '2024-01-20',
      target_date: '2025-06-20',
      lat: -4.0435,
      lng: 39.6682,
      last_updated: '2026-02-12',
      notes: 'Excellent survival rate. Community very engaged.',
      alert: null,
    },
    {
      id: 'site_004',
      name: 'Kisumu Lakeside Parks',
      county: 'Kisumu',
      sub_county: 'Kisumu Central',
      officer_id: 'usr_002',
      type: 'urban_park',
      status: 'active',
      target_trees: 2000,
      planted: 760,
      surviving: 700,
      area_ha: 5.3,
      species: ['Ficus sycomorus', 'Phoenix dactylifera', 'Acacia'],
      start_date: '2024-08-01',
      target_date: '2025-08-01',
      lat: -0.0917,
      lng: 34.7680,
      last_updated: '2026-02-08',
      notes: 'Progress delayed due to dry season. Irrigation needed.',
      alert: 'behind_schedule',
    },
    {
      id: 'site_005',
      name: 'Nakuru Town Center Greening',
      county: 'Nakuru',
      sub_county: 'Nakuru East',
      officer_id: 'usr_004',
      type: 'road_corridor',
      status: 'planning',
      target_trees: 3000,
      planted: 0,
      surviving: 0,
      area_ha: 6.8,
      species: ['Delonix regia', 'Jacaranda mimosifolia'],
      start_date: '2026-03-01',
      target_date: '2027-03-01',
      lat: -0.3031,
      lng: 36.0800,
      last_updated: '2026-02-01',
      notes: 'Awaiting county government approval.',
      alert: null,
    },
    {
      id: 'site_006',
      name: 'Eldoret Primary Schools',
      county: 'Uasin Gishu',
      sub_county: 'Eldoret East',
      officer_id: 'usr_002',
      type: 'school_greening',
      status: 'complete',
      target_trees: 600,
      planted: 620,
      surviving: 610,
      area_ha: 3.2,
      species: ['Grevillea robusta', 'Eucalyptus saligna'],
      start_date: '2024-03-01',
      target_date: '2024-09-01',
      lat: 0.5143,
      lng: 35.2698,
      last_updated: '2025-12-01',
      notes: 'Completed ahead of schedule. Students trained in maintenance.',
      alert: null,
    },
  ],

  reports: [
    {
      id: 'rpt_001',
      site_id: 'site_001',
      officer_id: 'usr_001',
      date: '2026-02-10',
      trees_planted_today: 120,
      trees_died: 12,
      weather: 'Sunny, 24°C',
      soil_condition: 'Good',
      challenges: 'None',
      photos_count: 4,
      submitted_at: '2026-02-10T16:30:00Z',
    },
    {
      id: 'rpt_002',
      site_id: 'site_003',
      officer_id: 'usr_003',
      date: '2026-02-12',
      trees_planted_today: 200,
      trees_died: 5,
      weather: 'Partly cloudy, 29°C',
      soil_condition: 'Waterlogged — ideal for mangroves',
      challenges: 'Access road muddy after rain',
      photos_count: 6,
      submitted_at: '2026-02-12T17:00:00Z',
    },
    {
      id: 'rpt_003',
      site_id: 'site_004',
      officer_id: 'usr_002',
      date: '2026-02-08',
      trees_planted_today: 50,
      trees_died: 30,
      weather: 'Hot and dry, 36°C',
      soil_condition: 'Very dry — irrigation needed',
      challenges: 'Water shortage. Many seedlings wilting.',
      photos_count: 2,
      submitted_at: '2026-02-08T14:15:00Z',
    },
  ],

  alerts: [
    {
      id: 'alt_001',
      site_id: 'site_002',
      type: 'survival_rate_low',
      message: 'Kibera Road Green Belt survival rate dropped to 81.7% — below 85% threshold.',
      severity: 'warning',
      created_at: '2026-02-05T09:00:00Z',
      resolved: false,
    },
    {
      id: 'alt_002',
      site_id: 'site_004',
      type: 'behind_schedule',
      message: 'Kisumu Lakeside Parks is 38% planted with 5 months remaining — at risk of missing target.',
      severity: 'danger',
      created_at: '2026-02-08T08:00:00Z',
      resolved: false,
    },
  ],
};

// ══════════════════════════════════════════════════════════════
//  HELPERS
// ══════════════════════════════════════════════════════════════

function survivalRate(site) {
  if (!site.planted) return 100;
  return parseFloat(((site.surviving / site.planted) * 100).toFixed(1));
}

function progress(site) {
  if (!site.target_trees) return 0;
  return parseFloat(((site.planted / site.target_trees) * 100).toFixed(1));
}

function safeSite(site) {
  const officer = DB.users.find(u => u.id === site.officer_id);
  return {
    ...site,
    survival_rate: survivalRate(site),
    progress_pct: progress(site),
    officer_name: officer ? officer.name : 'Unassigned',
  };
}

// ══════════════════════════════════════════════════════════════
//  MIDDLEWARE
// ══════════════════════════════════════════════════════════════

function auth(req, res, next) {
  const hdr = req.headers.authorization;
  if (!hdr?.startsWith('Bearer '))
    return res.status(401).json({ error: 'Authentication required' });
  try {
    req.user = jwt.verify(hdr.split(' ')[1], SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function adminOnly(req, res, next) {
  if (req.user.role !== 'admin')
    return res.status(403).json({ error: 'Admin access required' });
  next();
}

function officerOrAdmin(req, res, next) {
  if (!['admin', 'officer', 'ngo'].includes(req.user.role))
    return res.status(403).json({ error: 'Officer access required' });
  next();
}

// ══════════════════════════════════════════════════════════════
//  AUTH ROUTES
// ══════════════════════════════════════════════════════════════

// POST /api/auth/login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'Email and password required' });

  const user = DB.users.find(u => u.email === email);
  if (!user || !bcrypt.compareSync(password, user.password))
    return res.status(401).json({ error: 'Invalid email or password' });

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name, county: user.county },
    SECRET,
    { expiresIn: '8h' }
  );

  const { password: _, ...safeUser } = user;
  res.json({ token, user: safeUser, expires_in: 28800 });
});

// GET /api/auth/me
app.get('/api/auth/me', auth, (req, res) => {
  const user = DB.users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { password: _, ...safeUser } = user;
  res.json(safeUser);
});

// ══════════════════════════════════════════════════════════════
//  DASHBOARD / STATS
// ══════════════════════════════════════════════════════════════

// GET /api/stats  — public summary
app.get('/api/stats', (req, res) => {
  const sites  = DB.sites;
  const active = sites.filter(s => s.status === 'active');

  const totalPlanted   = sites.reduce((s, p) => s + p.planted, 0);
  const totalSurviving = sites.reduce((s, p) => s + p.surviving, 0);
  const totalTarget    = sites.reduce((s, p) => s + p.target_trees, 0);
  const totalArea      = parseFloat(sites.reduce((s, p) => s + p.area_ha, 0).toFixed(1));
  const overallSurvival = totalPlanted > 0
    ? parseFloat(((totalSurviving / totalPlanted) * 100).toFixed(1)) : 0;

  const byCounty = {};
  sites.forEach(s => {
    if (!byCounty[s.county]) byCounty[s.county] = { county: s.county, planted: 0, sites: 0 };
    byCounty[s.county].planted += s.planted;
    byCounty[s.county].sites   += 1;
  });

  const byType = {};
  sites.forEach(s => {
    byType[s.type] = (byType[s.type] || 0) + 1;
  });

  res.json({
    summary: {
      total_sites:       sites.length,
      active_sites:      active.length,
      complete_sites:    sites.filter(s => s.status === 'complete').length,
      planning_sites:    sites.filter(s => s.status === 'planning').length,
      total_planted:     totalPlanted,
      total_surviving:   totalSurviving,
      total_target:      totalTarget,
      overall_progress:  parseFloat(((totalPlanted / totalTarget) * 100).toFixed(1)),
      overall_survival:  overallSurvival,
      total_area_ha:     totalArea,
      counties_covered:  Object.keys(byCounty).length,
      open_alerts:       DB.alerts.filter(a => !a.resolved).length,
    },
    by_county: Object.values(byCounty),
    by_type:   byType,
  });
});

// ══════════════════════════════════════════════════════════════
//  SITES (PLANTING SITES)
// ══════════════════════════════════════════════════════════════

// GET /api/sites
app.get('/api/sites', (req, res) => {
  let results = DB.sites.map(safeSite);

  if (req.query.county)  results = results.filter(s => s.county.toLowerCase() === req.query.county.toLowerCase());
  if (req.query.status)  results = results.filter(s => s.status === req.query.status);
  if (req.query.type)    results = results.filter(s => s.type   === req.query.type);
  if (req.query.alert)   results = results.filter(s => s.alert !== null);

  const page  = parseInt(req.query.page)  || 1;
  const limit = parseInt(req.query.limit) || 50;
  const total = results.length;

  res.json({ total, page, limit, data: results.slice((page - 1) * limit, page * limit) });
});

// GET /api/sites/:id
app.get('/api/sites/:id', (req, res) => {
  const site = DB.sites.find(s => s.id === req.params.id);
  if (!site) return res.status(404).json({ error: 'Site not found' });

  const reports = DB.reports.filter(r => r.site_id === req.params.id);
  const alerts  = DB.alerts.filter(a => a.site_id  === req.params.id);

  res.json({ ...safeSite(site), reports, alerts });
});

// POST /api/sites  (officer/admin only)
app.post('/api/sites', auth, officerOrAdmin, (req, res) => {
  const { name, county, type, target_trees, area_ha, lat, lng, start_date, target_date } = req.body;

  if (!name || !county || !type || !target_trees || !lat || !lng || !start_date) {
    return res.status(422).json({
      error: 'Required: name, county, type, target_trees, lat, lng, start_date',
    });
  }

  const site = {
    id:            'site_' + uuid().substring(0, 6),
    name,
    county,
    sub_county:    req.body.sub_county   || '',
    officer_id:    req.user.id,
    type,
    status:        'planning',
    target_trees:  parseInt(target_trees),
    planted:       0,
    surviving:     0,
    area_ha:       parseFloat(area_ha) || 0,
    species:       req.body.species      || [],
    start_date,
    target_date:   target_date           || null,
    lat:           parseFloat(lat),
    lng:           parseFloat(lng),
    last_updated:  new Date().toISOString().split('T')[0],
    notes:         req.body.notes        || '',
    alert:         null,
    created_at:    new Date().toISOString(),
  };

  DB.sites.push(site);
  res.status(201).json(safeSite(site));
});

// PATCH /api/sites/:id/progress  (officer updates planting count)
app.patch('/api/sites/:id/progress', auth, officerOrAdmin, (req, res) => {
  const site = DB.sites.find(s => s.id === req.params.id);
  if (!site) return res.status(404).json({ error: 'Site not found' });

  // Only assigned officer or admin can update
  if (req.user.role !== 'admin' && site.officer_id !== req.user.id) {
    return res.status(403).json({ error: 'You are not the assigned officer for this site' });
  }

  if (req.body.planted   !== undefined) site.planted   = parseInt(req.body.planted);
  if (req.body.surviving !== undefined) site.surviving = parseInt(req.body.surviving);
  if (req.body.status    !== undefined) site.status    = req.body.status;
  if (req.body.notes     !== undefined) site.notes     = req.body.notes;

  site.last_updated = new Date().toISOString().split('T')[0];

  // Auto-check survival rate alert
  const sr = survivalRate(site);
  if (sr < 85 && site.planted > 0) {
    site.alert = 'survival_rate_low';
    const existing = DB.alerts.find(a => a.site_id === site.id && a.type === 'survival_rate_low' && !a.resolved);
    if (!existing) {
      DB.alerts.push({
        id:         'alt_' + uuid().substring(0, 6),
        site_id:    site.id,
        type:       'survival_rate_low',
        message:    `${site.name} survival rate is ${sr}% — below 85% threshold.`,
        severity:   sr < 70 ? 'danger' : 'warning',
        created_at: new Date().toISOString(),
        resolved:   false,
      });
    }
  } else {
    if (site.alert === 'survival_rate_low') site.alert = null;
  }

  // Mark complete automatically
  if (site.planted >= site.target_trees && site.status === 'active') {
    site.status = 'active'; // keep active until officer marks complete
  }

  res.json(safeSite(site));
});

// DELETE /api/sites/:id  (admin only)
app.delete('/api/sites/:id', auth, adminOnly, (req, res) => {
  const idx = DB.sites.findIndex(s => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Site not found' });
  DB.sites.splice(idx, 1);
  res.status(204).send();
});

// ══════════════════════════════════════════════════════════════
//  FIELD REPORTS
// ══════════════════════════════════════════════════════════════

// GET /api/reports
app.get('/api/reports', auth, (req, res) => {
  let results = [...DB.reports].sort((a, b) => b.submitted_at.localeCompare(a.submitted_at));

  if (req.query.site_id)    results = results.filter(r => r.site_id    === req.query.site_id);
  if (req.query.officer_id) results = results.filter(r => r.officer_id === req.query.officer_id);

  // Enrich with site name
  const enriched = results.map(r => {
    const site    = DB.sites.find(s => s.id === r.site_id);
    const officer = DB.users.find(u => u.id === r.officer_id);
    return { ...r, site_name: site?.name, officer_name: officer?.name };
  });

  res.json({ total: enriched.length, data: enriched });
});

// POST /api/reports  (submit field report)
app.post('/api/reports', auth, officerOrAdmin, (req, res) => {
  const { site_id, trees_planted_today, trees_died, weather, soil_condition, challenges } = req.body;

  if (!site_id || trees_planted_today === undefined) {
    return res.status(422).json({ error: 'Required: site_id, trees_planted_today' });
  }

  const site = DB.sites.find(s => s.id === site_id);
  if (!site) return res.status(404).json({ error: 'Site not found' });

  const report = {
    id:                  'rpt_' + uuid().substring(0, 6),
    site_id,
    officer_id:          req.user.id,
    date:                new Date().toISOString().split('T')[0],
    trees_planted_today: parseInt(trees_planted_today),
    trees_died:          parseInt(trees_died) || 0,
    weather:             weather       || '',
    soil_condition:      soil_condition || '',
    challenges:          challenges    || 'None',
    photos_count:        req.body.photos_count || 0,
    submitted_at:        new Date().toISOString(),
  };

  // Auto-update site progress
  site.planted   += report.trees_planted_today;
  site.surviving  = site.planted - report.trees_died;
  if (site.surviving < 0) site.surviving = 0;
  site.last_updated = report.date;
  if (site.status === 'planning') site.status = 'active';

  DB.reports.push(report);
  res.status(201).json({ report, site: safeSite(site) });
});

// ══════════════════════════════════════════════════════════════
//  ALERTS
// ══════════════════════════════════════════════════════════════

// GET /api/alerts
app.get('/api/alerts', auth, (req, res) => {
  let results = DB.alerts.filter(a => !a.resolved);

  if (req.query.site_id) results = results.filter(a => a.site_id === req.query.site_id);

  const enriched = results.map(a => {
    const site = DB.sites.find(s => s.id === a.site_id);
    return { ...a, site_name: site?.name, county: site?.county };
  });

  res.json({ total: enriched.length, data: enriched });
});

// PATCH /api/alerts/:id/resolve
app.patch('/api/alerts/:id/resolve', auth, officerOrAdmin, (req, res) => {
  const alert = DB.alerts.find(a => a.id === req.params.id);
  if (!alert) return res.status(404).json({ error: 'Alert not found' });

  alert.resolved    = true;
  alert.resolved_by = req.user.id;
  alert.resolved_at = new Date().toISOString();

  // Also clear the site's alert flag
  const site = DB.sites.find(s => s.id === alert.site_id);
  if (site && site.alert === alert.type) site.alert = null;

  res.json(alert);
});

// ══════════════════════════════════════════════════════════════
//  USERS (admin only)
// ══════════════════════════════════════════════════════════════

// GET /api/users
app.get('/api/users', auth, adminOnly, (req, res) => {
  const safe = DB.users.map(({ password, ...u }) => u);
  res.json({ total: safe.length, data: safe });
});

// POST /api/users
app.post('/api/users', auth, adminOnly, (req, res) => {
  const { name, email, password, role, county } = req.body;
  if (!name || !email || !password)
    return res.status(422).json({ error: 'name, email, password required' });

  if (DB.users.find(u => u.email === email))
    return res.status(409).json({ error: 'Email already registered' });

  const user = {
    id:       'usr_' + uuid().substring(0, 6),
    name,
    email,
    password: bcrypt.hashSync(password, 10),
    role:     role   || 'officer',
    county:   county || null,
    avatar:   name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2),
    joined:   new Date().toISOString().split('T')[0],
  };

  DB.users.push(user);
  const { password: _, ...safeUser } = user;
  res.status(201).json(safeUser);
});

// ══════════════════════════════════════════════════════════════
//  HEALTH CHECK
// ══════════════════════════════════════════════════════════════

app.get('/api/health', (req, res) => {
  res.json({
    status:  'healthy',
    service: 'Kijani Kenya API',
    version: '1.0.0',
    uptime:  process.uptime().toFixed(0) + 's',
    db: {
      sites:   DB.sites.length,
      users:   DB.users.length,
      reports: DB.reports.length,
      alerts:  DB.alerts.filter(a => !a.resolved).length,
    },
    timestamp: new Date().toISOString(),
  });
});

// ══════════════════════════════════════════════════════════════
//  404 HANDLER
// ══════════════════════════════════════════════════════════════

app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// ══════════════════════════════════════════════════════════════
//  START
// ══════════════════════════════════════════════════════════════

app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════╗
║  🌿 Kijani Kenya API  — Started         ║
║  http://localhost:${PORT}/api/health        ║
╚══════════════════════════════════════════╝

  Demo logins:
  ┌──────────────────────────────────┬──────────────┬─────────┐
  │ Email                            │ Password     │ Role    │
  ├──────────────────────────────────┼──────────────┼─────────┤
  │ amina@kijani.ke                  │ Admin2026!   │ admin   │
  │ james@kijani.ke                  │ Officer123   │ officer │
  │ fatuma@kijani.ke                 │ Officer123   │ officer │
  │ public@kijani.ke                 │ Public123    │ public  │
  └──────────────────────────────────┴──────────────┴─────────┘
`);
});

module.exports = app;
