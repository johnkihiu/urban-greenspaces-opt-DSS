-- ================================================================
--  KIJANI KENYA — Urban Tree Planting Progress Tracker
--  PostgreSQL Database Schema  |  v1.0
--
--  PROBLEM SOLVED:
--  Kenya's urban greening programmes lacked any centralised system
--  to track planting progress, survival rates, officer activity,
--  and performance across sites and counties. This schema stores
--  everything needed to move from paper reports to a live
--  data-driven management system.
-- ================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";     -- for fuzzy search

-- ── USERS ────────────────────────────────────────────────────────
CREATE TABLE users (
  id            VARCHAR(20)   PRIMARY KEY
                  DEFAULT 'usr_' || substring(replace(uuid_generate_v4()::text, '-', ''), 1, 7),
  name          VARCHAR(100)  NOT NULL,
  email         VARCHAR(200)  NOT NULL UNIQUE,
  password_hash TEXT          NOT NULL,
  role          VARCHAR(20)   NOT NULL DEFAULT 'officer'
                  CHECK (role IN ('admin', 'officer', 'ngo', 'public')),
  county        VARCHAR(100),
  avatar        VARCHAR(5),
  is_active     BOOLEAN       DEFAULT true,
  joined        DATE          DEFAULT CURRENT_DATE,
  last_login    TIMESTAMP,
  created_at    TIMESTAMP     DEFAULT NOW(),
  updated_at    TIMESTAMP     DEFAULT NOW()
);

-- ── PLANTING SITES ────────────────────────────────────────────────
CREATE TABLE sites (
  id            VARCHAR(20)   PRIMARY KEY
                  DEFAULT 'site_' || substring(replace(uuid_generate_v4()::text, '-', ''), 1, 7),
  name          VARCHAR(200)  NOT NULL,
  county        VARCHAR(100)  NOT NULL,
  sub_county    VARCHAR(100),
  officer_id    VARCHAR(20)   REFERENCES users(id) ON DELETE SET NULL,
  type          VARCHAR(50)   NOT NULL
                  CHECK (type IN (
                    'forest_corridor', 'urban_park', 'road_corridor',
                    'wetland_mangrove', 'school_greening', 'community_garden'
                  )),
  status        VARCHAR(20)   NOT NULL DEFAULT 'planning'
                  CHECK (status IN ('planning', 'active', 'complete', 'paused', 'cancelled')),
  description   TEXT,

  -- Core metrics
  target_trees  INTEGER       NOT NULL CHECK (target_trees > 0),
  planted       INTEGER       NOT NULL DEFAULT 0 CHECK (planted >= 0),
  surviving     INTEGER       NOT NULL DEFAULT 0 CHECK (surviving >= 0),
  area_ha       DECIMAL(8,2)  CHECK (area_ha >= 0),

  -- Species tracking (array of common names)
  species       TEXT[],

  -- Timeline
  start_date    DATE          NOT NULL,
  target_date   DATE,

  -- Geolocation (WGS84)
  lat           DECIMAL(10,7),
  lng           DECIMAL(10,7),

  -- Status tracking
  last_updated  DATE,
  notes         TEXT,
  alert         VARCHAR(50)   -- null | survival_rate_low | behind_schedule | no_activity

                  CHECK (alert IN (NULL, 'survival_rate_low', 'behind_schedule', 'no_activity')),

  created_at    TIMESTAMP     DEFAULT NOW(),
  updated_at    TIMESTAMP     DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_sites_county   ON sites(county);
CREATE INDEX idx_sites_status   ON sites(status);
CREATE INDEX idx_sites_type     ON sites(type);
CREATE INDEX idx_sites_officer  ON sites(officer_id);
CREATE INDEX idx_sites_alert    ON sites(alert) WHERE alert IS NOT NULL;
CREATE INDEX idx_sites_name_gin ON sites USING gin(name gin_trgm_ops);  -- fuzzy search

-- ── FIELD REPORTS ─────────────────────────────────────────────────
CREATE TABLE reports (
  id                  VARCHAR(20)   PRIMARY KEY
                        DEFAULT 'rpt_' || substring(replace(uuid_generate_v4()::text, '-', ''), 1, 7),
  site_id             VARCHAR(20)   NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  officer_id          VARCHAR(20)   NOT NULL REFERENCES users(id),
  date                DATE          NOT NULL DEFAULT CURRENT_DATE,

  -- Planting counts for this report
  trees_planted_today INTEGER       NOT NULL DEFAULT 0 CHECK (trees_planted_today >= 0),
  trees_died          INTEGER       NOT NULL DEFAULT 0 CHECK (trees_died >= 0),

  -- Field conditions
  weather             VARCHAR(200),
  soil_condition      VARCHAR(200),
  challenges          TEXT,
  photos_count        SMALLINT      DEFAULT 0,

  submitted_at        TIMESTAMP     DEFAULT NOW()
);

CREATE INDEX idx_reports_site    ON reports(site_id);
CREATE INDEX idx_reports_officer ON reports(officer_id);
CREATE INDEX idx_reports_date    ON reports(date DESC);

-- ── ALERTS ────────────────────────────────────────────────────────
-- Generated automatically by the API when thresholds are breached.
CREATE TABLE alerts (
  id          VARCHAR(20)   PRIMARY KEY
                DEFAULT 'alt_' || substring(replace(uuid_generate_v4()::text, '-', ''), 1, 7),
  site_id     VARCHAR(20)   NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  type        VARCHAR(50)   NOT NULL
                CHECK (type IN ('survival_rate_low', 'behind_schedule', 'no_activity', 'manual')),
  message     TEXT          NOT NULL,
  severity    VARCHAR(20)   NOT NULL DEFAULT 'warning'
                CHECK (severity IN ('info', 'warning', 'danger')),
  created_at  TIMESTAMP     DEFAULT NOW(),

  -- Resolution tracking
  resolved    BOOLEAN       DEFAULT false,
  resolved_by VARCHAR(20)   REFERENCES users(id),
  resolved_at TIMESTAMP
);

CREATE INDEX idx_alerts_site     ON alerts(site_id);
CREATE INDEX idx_alerts_resolved ON alerts(resolved) WHERE resolved = false;

-- ── PROGRESS SNAPSHOTS ────────────────────────────────────────────
-- Monthly / quarterly snapshots for trend analysis and charts.
CREATE TABLE progress_snapshots (
  id            SERIAL        PRIMARY KEY,
  site_id       VARCHAR(20)   NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  snapshot_date DATE          NOT NULL DEFAULT CURRENT_DATE,
  planted       INTEGER       NOT NULL,
  surviving     INTEGER       NOT NULL,
  survival_rate DECIMAL(5,2)  GENERATED ALWAYS AS
                  (CASE WHEN planted > 0 THEN (surviving::DECIMAL / planted) * 100 ELSE 100 END)
                  STORED,
  progress_pct  DECIMAL(5,2),  -- filled by app
  taken_by      VARCHAR(20)   REFERENCES users(id),
  notes         TEXT
);

CREATE INDEX idx_snapshots_site ON progress_snapshots(site_id, snapshot_date DESC);

-- ── SPECIES REGISTRY ──────────────────────────────────────────────
CREATE TABLE tree_species (
  id            SERIAL        PRIMARY KEY,
  common_name   VARCHAR(100)  NOT NULL,
  local_name    VARCHAR(100),
  scientific    VARCHAR(150),
  is_indigenous BOOLEAN       DEFAULT true,
  growth_rate   VARCHAR(20)   CHECK (growth_rate IN ('slow','medium','fast')),
  max_height_m  SMALLINT,
  benefits      TEXT[],       -- e.g. {shade, carbon_sequestration, wildlife, timber}
  ideal_zones   TEXT[],       -- counties / regions where best suited
  notes         TEXT
);

-- Seed common Kenyan urban tree species
INSERT INTO tree_species (common_name, local_name, scientific, is_indigenous, growth_rate, benefits) VALUES
  ('Croton',          'Mukinduri',    'Croton megalocarpus',              true,  'fast',   ARRAY['shade','soil_stabilisation','carbon_sequestration']),
  ('African Olive',   'Mutamaiyu',    'Olea europaea subsp. cuspidata',   true,  'slow',   ARRAY['fruit','shade','windbreak']),
  ('Nandi Flame',     'Mfarakati',    'Spathodea campanulata',            true,  'fast',   ARRAY['shade','ornamental','wildlife']),
  ('Fever Tree',      'Murera',       'Vachellia xanthophloea',           true,  'medium', ARRAY['shade','wildlife','nitrogen_fixation']),
  ('Acacia',          'Mgunga',       'Vachellia tortilis',               true,  'medium', ARRAY['nitrogen_fixation','fodder','shade']),
  ('Red River Gum',   'Eucalyptus',   'Eucalyptus camaldulensis',         false, 'fast',   ARRAY['timber','fuelwood']),
  ('Grevillea',       'Mukima',       'Grevillea robusta',                false, 'fast',   ARRAY['timber','shade','windbreak']),
  ('Jacaranda',       'Jacaranda',    'Jacaranda mimosifolia',            false, 'medium', ARRAY['ornamental','shade']),
  ('Avicennia',       'Mchu',         'Avicennia marina',                 true,  'medium', ARRAY['coastal_protection','fish_habitat','carbon_sequestration']),
  ('Rhizophora',      'Mkoko',        'Rhizophora mucronata',             true,  'slow',   ARRAY['coastal_protection','wildlife','fish_nursery']);

-- ── SEED DATA ─────────────────────────────────────────────────────
INSERT INTO users (id, name, email, password_hash, role, county, avatar) VALUES
  ('usr_001', 'Amina Wanjiku', 'amina@kijani.ke',   '$2a$10$placeholder_hash_admin',   'admin',   'Nairobi', 'AW'),
  ('usr_002', 'James Otieno',  'james@kijani.ke',   '$2a$10$placeholder_hash_officer', 'officer', 'Kisumu',  'JO'),
  ('usr_003', 'Fatuma Hassan', 'fatuma@kijani.ke',  '$2a$10$placeholder_hash_officer', 'officer', 'Mombasa', 'FH'),
  ('usr_004', 'Brian Kamau',   'brian@kijani.ke',   '$2a$10$placeholder_hash_ngo',     'ngo',     'Nakuru',  'BK');

INSERT INTO sites (id, name, county, sub_county, officer_id, type, status, target_trees, planted, surviving, area_ha, species, start_date, target_date, lat, lng, notes) VALUES
  ('site_001', 'Karura Forest Extension',   'Nairobi',    'Roysambu',       'usr_001', 'forest_corridor',  'active',   5000, 3820, 3541, 12.4, ARRAY['Croton megalocarpus','African Olive','Nandi Flame'], '2024-02-01', '2025-02-01', -1.2355, 36.8271, 'Phase 2 begins March 2026'),
  ('site_002', 'Kibera Road Green Belt',    'Nairobi',    'Langata',        'usr_001', 'road_corridor',    'active',   1200, 1200, 980,  2.1,  ARRAY['Jacaranda','Bougainvillea'],                        '2024-05-15', '2024-12-15', -1.3133, 36.7853, 'Target met. Monitoring phase.'),
  ('site_003', 'Tudor Creek Mangroves',     'Mombasa',    'Changamwe',      'usr_003', 'wetland_mangrove', 'active',   8000, 5200, 5050, 18.7, ARRAY['Avicennia marina','Rhizophora mucronata'],           '2024-01-20', '2025-06-20', -4.0435, 39.6682, 'Excellent survival rate.'),
  ('site_004', 'Kisumu Lakeside Parks',     'Kisumu',     'Kisumu Central', 'usr_002', 'urban_park',       'active',   2000, 760,  700,  5.3,  ARRAY['Ficus sycomorus','Acacia'],                          '2024-08-01', '2025-08-01', -0.0917, 34.7680, 'Delayed by dry season.'),
  ('site_005', 'Nakuru Town Centre',        'Nakuru',     'Nakuru East',    'usr_004', 'road_corridor',    'planning', 3000, 0,    0,    6.8,  ARRAY['Delonix regia','Jacaranda mimosifolia'],             '2026-03-01', '2027-03-01', -0.3031, 36.0800, 'Awaiting county approval.'),
  ('site_006', 'Eldoret Primary Schools',   'Uasin Gishu','Eldoret East',   'usr_002', 'school_greening',  'complete', 600,  620,  610,  3.2,  ARRAY['Grevillea robusta'],                                '2024-03-01', '2024-09-01',  0.5143, 35.2698, 'Completed ahead of schedule.');

-- Set alert flags
UPDATE sites SET alert = 'survival_rate_low' WHERE id = 'site_002';
UPDATE sites SET alert = 'behind_schedule'   WHERE id = 'site_004';

-- ── COMPUTED VIEWS ────────────────────────────────────────────────

-- Live dashboard summary (replaces /api/stats)
CREATE VIEW v_dashboard_summary AS
SELECT
  COUNT(*)                                          AS total_sites,
  COUNT(*) FILTER (WHERE status = 'active')         AS active_sites,
  COUNT(*) FILTER (WHERE status = 'complete')       AS complete_sites,
  COUNT(*) FILTER (WHERE status = 'planning')       AS planning_sites,
  COALESCE(SUM(planted),   0)                       AS total_planted,
  COALESCE(SUM(surviving), 0)                       AS total_surviving,
  COALESCE(SUM(target_trees), 0)                    AS total_target,
  ROUND(
    CASE WHEN SUM(target_trees) > 0
    THEN (SUM(planted)::DECIMAL / SUM(target_trees)) * 100
    ELSE 0 END, 1)                                  AS overall_progress_pct,
  ROUND(
    CASE WHEN SUM(planted) > 0
    THEN (SUM(surviving)::DECIMAL / SUM(planted)) * 100
    ELSE 100 END, 1)                                AS overall_survival_rate,
  ROUND(COALESCE(SUM(area_ha), 0), 1)               AS total_area_ha,
  COUNT(DISTINCT county)                            AS counties_covered
FROM sites;

-- Per-county breakdown
CREATE VIEW v_county_stats AS
SELECT
  county,
  COUNT(*)                                     AS site_count,
  SUM(planted)                                 AS total_planted,
  SUM(surviving)                               AS total_surviving,
  SUM(target_trees)                            AS total_target,
  ROUND((SUM(planted)::DECIMAL / NULLIF(SUM(target_trees),0)) * 100, 1) AS progress_pct
FROM sites
GROUP BY county
ORDER BY total_planted DESC;

-- Sites with auto-computed survival & progress
CREATE VIEW v_sites_computed AS
SELECT
  s.*,
  u.name AS officer_name,
  ROUND(CASE WHEN s.planted > 0 THEN (s.surviving::DECIMAL / s.planted) * 100 ELSE 100 END, 1) AS survival_rate,
  ROUND(CASE WHEN s.target_trees > 0 THEN (s.planted::DECIMAL / s.target_trees) * 100 ELSE 0 END, 1) AS progress_pct
FROM sites s
LEFT JOIN users u ON u.id = s.officer_id;

-- ── FUNCTIONS ─────────────────────────────────────────────────────

-- Auto-check and generate alerts after progress update
CREATE OR REPLACE FUNCTION fn_check_site_alerts()
RETURNS TRIGGER AS $$
DECLARE
  sr DECIMAL;
BEGIN
  IF NEW.planted > 0 THEN
    sr := (NEW.surviving::DECIMAL / NEW.planted) * 100;

    IF sr < 85 THEN
      -- Upsert survival alert
      INSERT INTO alerts (site_id, type, message, severity)
      VALUES (
        NEW.id, 'survival_rate_low',
        NEW.name || ' survival rate is ' || ROUND(sr,1) || '% — below 85% threshold.',
        CASE WHEN sr < 70 THEN 'danger' ELSE 'warning' END
      )
      ON CONFLICT DO NOTHING;
      NEW.alert := 'survival_rate_low';
    ELSE
      NEW.alert := NULL;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_site_alert_check
  BEFORE UPDATE OF planted, surviving ON sites
  FOR EACH ROW
  EXECUTE FUNCTION fn_check_site_alerts();

-- Timestamp auto-update
CREATE OR REPLACE FUNCTION fn_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION fn_updated_at();
CREATE TRIGGER trg_sites_updated_at BEFORE UPDATE ON sites FOR EACH ROW EXECUTE FUNCTION fn_updated_at();
