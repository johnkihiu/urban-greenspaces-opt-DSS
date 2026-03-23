-- ============================================================
-- schema.sql
-- Urban Green Space Optimization DSS — Full Database Schema
-- Run this in phpMyAdmin or MySQL CLI before starting the app
-- ============================================================

CREATE DATABASE IF NOT EXISTS urban_greenspaces_dss
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE urban_greenspaces_dss;

-- ── Users ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    username    VARCHAR(80)  NOT NULL UNIQUE,
    email       VARCHAR(150) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,          -- bcrypt hash
    role        ENUM('admin','analyst','public') NOT NULL DEFAULT 'public',
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── Green Spaces (Candidate Sites) ──────────────────────────
-- Mirrors the frontend inputs: name, env score, population, cost
CREATE TABLE IF NOT EXISTS green_spaces (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    name                VARCHAR(200) NOT NULL,
    description         TEXT,
    latitude            DECIMAL(10, 7) NOT NULL,
    longitude           DECIMAL(10, 7) NOT NULL,
    area_sqm            FLOAT           DEFAULT 0,
    space_type          ENUM('park','garden','forest','wetland','greenway','other') DEFAULT 'park',
    env_score           FLOAT           NOT NULL DEFAULT 0,  -- 0-100 (Environmental Score)
    population_served   INT             NOT NULL DEFAULT 0,  -- Population Served
    cost_millions       FLOAT           NOT NULL DEFAULT 0,  -- Cost in Millions
    status              ENUM('active','inactive','proposed') DEFAULT 'proposed',
    created_by          INT,
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ── Optimization Weights & Results ──────────────────────────
-- Stores each optimization run (weights + budget + output)
CREATE TABLE IF NOT EXISTS optimization_runs (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    run_by              INT,
    w_environmental     FLOAT NOT NULL,   -- weight slider: env
    w_social            FLOAT NOT NULL,   -- weight slider: social
    w_cost              FLOAT NOT NULL,   -- weight slider: cost
    budget_millions     FLOAT NOT NULL,
    selected_sites      JSON,             -- array of green_space IDs selected
    total_cost          FLOAT,
    total_score         FLOAT,
    ran_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (run_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ── User-Submitted Reports ───────────────────────────────────
CREATE TABLE IF NOT EXISTS reports (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    green_space_id  INT,
    submitted_by    INT,
    title           VARCHAR(200) NOT NULL,
    description     TEXT,
    report_type     ENUM('maintenance','pollution','vandalism','suggestion','other') DEFAULT 'other',
    status          ENUM('pending','reviewed','resolved') DEFAULT 'pending',
    attachment_path VARCHAR(300),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (green_space_id) REFERENCES green_spaces(id) ON DELETE SET NULL,
    FOREIGN KEY (submitted_by)   REFERENCES users(id) ON DELETE SET NULL
);

-- ── Seed: Default Admin User ─────────────────────────────────
-- Password: Admin@1234  (bcrypt hash below)
INSERT IGNORE INTO users (username, email, password, role) VALUES (
    'admin',
    'admin@greenspacedss.local',
    '$2y$12$eImiTXuWVxfM37uY4JANjQ==hashed_placeholder',
    'admin'
);

-- NOTE: The admin password hash above is a placeholder.
-- Run php scripts/seed_admin.php after setup to generate a real bcrypt hash.
