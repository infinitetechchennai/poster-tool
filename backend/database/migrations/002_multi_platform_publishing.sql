-- ==============================================================================
-- InfiniteTechAI Poster Studio
-- Migration 002: Multi-Platform Auto-Posting & Google Business Profile Support
-- Backward-compatible, idempotent DDL (does not alter existing tables)
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Social / OAuth Connections (Credentials stored strictly on backend)
CREATE TABLE IF NOT EXISTS social_connections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    platform VARCHAR(64) NOT NULL UNIQUE,
    status VARCHAR(32) NOT NULL DEFAULT 'disconnected',
    api_access_status VARCHAR(64) NOT NULL DEFAULT 'not_configured',
    access_token TEXT,
    refresh_token TEXT,
    token_expires_at TIMESTAMPTZ,
    scopes TEXT,
    google_email VARCHAR(256),
    account_id VARCHAR(128),
    account_name VARCHAR(256),
    location_id VARCHAR(128),
    location_name VARCHAR(256),
    location_address TEXT,
    last_error TEXT,
    connected_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Unified Multi-Platform Posts (Created/Scheduled/Published)
CREATE TABLE IF NOT EXISTS published_posts (
    post_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    poster_id UUID,
    title TEXT,
    content TEXT NOT NULL,
    image_url TEXT,
    website_url TEXT,
    post_type VARCHAR(32) NOT NULL DEFAULT 'STANDARD',
    cta_type VARCHAR(32) NOT NULL DEFAULT 'LEARN_MORE',
    offer_details JSONB DEFAULT '{}'::jsonb,
    event_details JSONB DEFAULT '{}'::jsonb,
    platforms JSONB NOT NULL DEFAULT '[]'::jsonb,
    scheduled_at TIMESTAMPTZ,
    timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
    overall_status VARCHAR(32) NOT NULL DEFAULT 'draft',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_published_posts_status ON published_posts(overall_status);
CREATE INDEX IF NOT EXISTS idx_published_posts_scheduled ON published_posts(scheduled_at) WHERE overall_status = 'scheduled';

-- 3. Per-Platform Independent Publishing Status & Retry Tracking
CREATE TABLE IF NOT EXISTS post_platform_statuses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    post_id UUID NOT NULL REFERENCES published_posts(post_id) ON DELETE CASCADE,
    platform VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'draft',
    external_post_id VARCHAR(256),
    external_post_url TEXT,
    formatted_payload JSONB DEFAULT '{}'::jsonb,
    published_at TIMESTAMPTZ,
    error_message TEXT,
    error_code VARCHAR(64),
    retry_count INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_post_platform UNIQUE (post_id, platform)
);

CREATE INDEX IF NOT EXISTS idx_platform_statuses_post ON post_platform_statuses(post_id);
CREATE INDEX IF NOT EXISTS idx_platform_statuses_platform_status ON post_platform_statuses(platform, status);
