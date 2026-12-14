-- =============================================================
-- FULL SCHEMA v2 — AI Farmer Scheme Recommendation System
-- Based on myscheme.gov.in API field analysis (Oct 2026)
-- Run this in Supabase SQL Editor
-- =============================================================

-- ─────────────────────────────────────────────────────────────
-- TABLE: schemes
-- Stores every scheme from all data sources.
-- Columns are derived from the myscheme.gov.in API response:
--   schemeName, slug, briefDescription, nodalMinistryName,
--   schemeCategory, tags[], beneficiaryState[], level,
--   schemeFor, schemeShortTitle, schemeCloseDate
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS schemes (
    id              SERIAL PRIMARY KEY,
    title           TEXT NOT NULL,
    short_title     TEXT,                        -- schemeShortTitle (e.g. "PM-KISAN")
    description     TEXT,                        -- briefDescription
    ministry        TEXT,                        -- nodalMinistryName
    category        TEXT,                        -- schemeCategory[] joined as comma-separated
    tags            TEXT,                        -- tags[] joined as comma-separated (for TF-IDF)
    tags_array      TEXT[],                      -- tags[] as native Postgres array (for filtering)
    beneficiary_states TEXT,                     -- beneficiaryState[] joined (for pre-filtering)
    beneficiary_states_array TEXT[],             -- beneficiaryState[] as native array
    level           TEXT,                        -- "Central" or "State"
    scheme_for      TEXT,                        -- "Individual", "Organization", etc.
    slug            TEXT UNIQUE NOT NULL,        -- unique identifier / URL key
    close_date      DATE,                        -- schemeCloseDate (null = ongoing)
    source          TEXT,                        -- "myscheme.gov.in", "state_agriculture_dept", etc.
    source_url      TEXT,                        -- direct link to the scheme page
    last_updated    TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────
-- TABLE: farmers
-- Stores farmer profiles used as input for the AI recommender.
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS farmers (
    id              SERIAL PRIMARY KEY,
    name            TEXT NOT NULL,
    state           TEXT NOT NULL,
    district        TEXT,
    village         TEXT,
    crop_type       TEXT,
    land_size       NUMERIC,                     -- in acres
    annual_income   NUMERIC,                     -- in INR
    category        TEXT,                        -- SC / ST / OBC / General
    gender          TEXT,                        -- Male / Female / Other
    age             INTEGER,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────
-- TABLE: recommendations
-- Stores AI-generated recommendations (farmer → scheme mapping).
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS recommendations (
    id              SERIAL PRIMARY KEY,
    farmer_id       INTEGER REFERENCES farmers(id) ON DELETE CASCADE,
    scheme_id       INTEGER REFERENCES schemes(id) ON DELETE CASCADE,
    similarity_score NUMERIC(5, 4),
    recommended_at  TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────
-- TABLE: data_sources
-- Tracks all data sources and their last sync timestamps.
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS data_sources (
    id              SERIAL PRIMARY KEY,
    name            TEXT UNIQUE NOT NULL,
    url             TEXT,
    source_type     TEXT,                        -- "REST", "JSON", "CSV"
    enabled         BOOLEAN DEFAULT true,
    last_sync       TIMESTAMP WITH TIME ZONE,
    total_schemes   INTEGER DEFAULT 0            -- count of schemes from this source
);

-- ─────────────────────────────────────────────────────────────
-- INDEXES — Speed up filtering on commonly queried columns
-- ─────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_schemes_source ON schemes(source);
CREATE INDEX IF NOT EXISTS idx_schemes_level ON schemes(level);
CREATE INDEX IF NOT EXISTS idx_schemes_category ON schemes(category);
CREATE INDEX IF NOT EXISTS idx_schemes_slug ON schemes(slug);
CREATE INDEX IF NOT EXISTS idx_schemes_tags_array ON schemes USING gin(tags_array);
CREATE INDEX IF NOT EXISTS idx_schemes_states_array ON schemes USING gin(beneficiary_states_array);

-- ─────────────────────────────────────────────────────────────
-- MIGRATION: Add new columns to existing schemes table
-- Run ONLY if schemes table already exists with old schema.
-- Safe to run — uses IF NOT EXISTS / ALTER.
-- ─────────────────────────────────────────────────────────────
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS short_title TEXT;
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS tags_array TEXT[];
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS beneficiary_states TEXT;
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS beneficiary_states_array TEXT[];
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS level TEXT;
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS scheme_for TEXT;
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS close_date DATE;
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS source_url TEXT;
ALTER TABLE data_sources ADD COLUMN IF NOT EXISTS total_schemes INTEGER DEFAULT 0;
ALTER TABLE data_sources ADD CONSTRAINT data_sources_name_unique UNIQUE (name);
ALTER TABLE farmers ADD COLUMN IF NOT EXISTS gender TEXT;
ALTER TABLE farmers ADD COLUMN IF NOT EXISTS age INTEGER;

-- ─────────────────────────────────────────────────────────────
-- DISABLE ROW LEVEL SECURITY (required for backend script access)
-- ─────────────────────────────────────────────────────────────
ALTER TABLE schemes DISABLE ROW LEVEL SECURITY;
ALTER TABLE farmers DISABLE ROW LEVEL SECURITY;
ALTER TABLE recommendations DISABLE ROW LEVEL SECURITY;
ALTER TABLE data_sources DISABLE ROW LEVEL SECURITY;

-- ─────────────────────────────────────────────────────────────
-- SEED: Data sources registry
-- ─────────────────────────────────────────────────────────────
INSERT INTO data_sources (name, url, source_type, enabled)
VALUES 
    ('MyScheme.gov.in API', 'https://www.myscheme.gov.in/api/apisetu/search/schemes', 'REST', true),
    ('Curated Fallback Dataset', 'local', 'JSON', true)
ON CONFLICT (name) DO NOTHING;
