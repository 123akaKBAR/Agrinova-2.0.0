-- =====================================================================
-- AgriNova Smart Advisor — PostgreSQL Schema
-- Version: 1.0 (MVP)
-- Target: PostgreSQL 14+
-- =====================================================================
-- Run as a single script against an empty database:
--   psql -U postgres -d agrinova -f schema.sql
-- =====================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =====================================================================
-- ENUM TYPES
-- =====================================================================

CREATE TYPE user_role            AS ENUM ('farmer', 'vet', 'supplier', 'admin');
CREATE TYPE language_code        AS ENUM ('en', 'rw', 'fr', 'sw');
CREATE TYPE subscription_tier    AS ENUM ('free', 'tier1', 'tier2');
CREATE TYPE subscription_status  AS ENUM ('active', 'expired', 'cancelled', 'pending');
CREATE TYPE payment_provider     AS ENUM ('mtn_momo', 'airtel_money');
CREATE TYPE payment_status       AS ENUM ('pending', 'success', 'failed', 'refunded');
CREATE TYPE price_trend          AS ENUM ('up', 'down', 'stable');
CREATE TYPE alert_severity       AS ENUM ('info', 'advisory', 'warning', 'severe');
CREATE TYPE product_status       AS ENUM ('active', 'sold', 'inactive');
CREATE TYPE message_channel      AS ENUM ('in_app', 'whatsapp');
CREATE TYPE ai_role              AS ENUM ('user', 'assistant');
CREATE TYPE notification_type    AS ENUM ('price_change', 'weather_alert', 'chat_message', 'new_article', 'disease_result', 'subscription');
CREATE TYPE sms_status           AS ENUM ('queued', 'sent', 'failed', 'delivered');

-- =====================================================================
-- REFERENCE / LOOKUP TABLES
-- =====================================================================

-- Rwanda's 5 provinces / 30 districts
CREATE TABLE districts (
    id          SMALLSERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    province    VARCHAR(100) NOT NULL
);

CREATE TABLE sectors (
    id          SERIAL PRIMARY KEY,
    district_id SMALLINT NOT NULL REFERENCES districts(id) ON DELETE CASCADE,
    name        VARCHAR(100) NOT NULL,
    UNIQUE (district_id, name)
);

CREATE TABLE crops (
    id          SERIAL PRIMARY KEY,
    name_en     VARCHAR(100) NOT NULL,
    name_rw     VARCHAR(100),
    name_fr     VARCHAR(100),
    name_sw     VARCHAR(100),
    category    VARCHAR(50) NOT NULL DEFAULT 'crop' -- crop | livestock
);

-- =====================================================================
-- USERS & ROLE PROFILES
-- =====================================================================

CREATE TABLE users (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role                user_role NOT NULL,
    first_name          VARCHAR(100) NOT NULL,
    last_name           VARCHAR(100) NOT NULL,
    username            VARCHAR(50) NOT NULL UNIQUE,
    email               VARCHAR(255) UNIQUE,
    phone               VARCHAR(20)  NOT NULL UNIQUE,
    password_hash       TEXT NOT NULL,
    preferred_language  language_code NOT NULL DEFAULT 'en',
    district_id         SMALLINT REFERENCES districts(id),
    sector_id           INTEGER REFERENCES sectors(id),
    profile_photo_url   TEXT,
    id_photo_url        TEXT,               -- KYC photo captured at signup
    is_active            BOOLEAN NOT NULL DEFAULT TRUE,
    is_verified          BOOLEAN NOT NULL DEFAULT FALSE,
    dark_mode_enabled    BOOLEAN NOT NULL DEFAULT FALSE,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_sector_matches_district CHECK (TRUE) -- enforced at app layer (sector belongs to district)
);

CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_district ON users(district_id);
CREATE INDEX idx_users_phone ON users(phone);

-- Farmer-specific attributes
CREATE TABLE farmer_profiles (
    user_id             UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    subscription_tier   subscription_tier NOT NULL DEFAULT 'free',
    farm_size_hectares  NUMERIC(6,2),
    fields_count        SMALLINT NOT NULL DEFAULT 0,
    animals_count        SMALLINT NOT NULL DEFAULT 0,
    member_since         DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE farmer_crops (
    farmer_id   UUID NOT NULL REFERENCES farmer_profiles(user_id) ON DELETE CASCADE,
    crop_id     INTEGER NOT NULL REFERENCES crops(id) ON DELETE CASCADE,
    is_primary  BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (farmer_id, crop_id)
);

-- Vet / crop-specialist attributes
CREATE TABLE vet_profiles (
    user_id           UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    specialization    VARCHAR(150) NOT NULL,   -- e.g. "Crop pathology - maize & beans"
    bio               TEXT,
    years_experience  SMALLINT,
    is_handpicked     BOOLEAN NOT NULL DEFAULT FALSE, -- featured on farmer Vet page
    whatsapp_number   VARCHAR(20)
);

-- Supplier / retailer attributes
CREATE TABLE supplier_profiles (
    user_id           UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    business_name     VARCHAR(150) NOT NULL,
    whatsapp_number   VARCHAR(20) NOT NULL,
    is_verified_seller BOOLEAN NOT NULL DEFAULT FALSE
);

-- Admin attributes
CREATE TABLE admin_profiles (
    user_id      UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    admin_level  VARCHAR(30) NOT NULL DEFAULT 'staff' -- staff | super_admin
);

-- Auth sessions / refresh tokens (cookie-based sessions)
CREATE TABLE sessions (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash    TEXT NOT NULL,
    user_agent    TEXT,
    ip_address    VARCHAR(45),
    expires_at    TIMESTAMPTZ NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    revoked_at    TIMESTAMPTZ
);

CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_sessions_token ON sessions(token_hash);

-- =====================================================================
-- SUBSCRIPTIONS & PAYMENTS  (infrastructure only — not activated at launch)
-- =====================================================================

CREATE TABLE subscription_plans (
    id            SERIAL PRIMARY KEY,
    tier          subscription_tier NOT NULL UNIQUE,
    name          VARCHAR(100) NOT NULL,
    price_rwf     NUMERIC(10,2) NOT NULL DEFAULT 0,
    billing_cycle VARCHAR(20) NOT NULL DEFAULT 'monthly',
    features      JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_active     BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE user_subscriptions (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_id       INTEGER NOT NULL REFERENCES subscription_plans(id),
    status        subscription_status NOT NULL DEFAULT 'pending',
    started_at    TIMESTAMPTZ,
    expires_at    TIMESTAMPTZ,
    auto_renew    BOOLEAN NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_user_subscriptions_user ON user_subscriptions(user_id);

CREATE TABLE payments (
    id                 UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id            UUID NOT NULL REFERENCES users(id),
    subscription_id    UUID REFERENCES user_subscriptions(id),
    amount_rwf         NUMERIC(10,2) NOT NULL,
    provider           payment_provider NOT NULL,
    phone_used         VARCHAR(20) NOT NULL,
    transaction_ref    VARCHAR(100) UNIQUE,
    status             payment_status NOT NULL DEFAULT 'pending',
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at       TIMESTAMPTZ
);

CREATE INDEX idx_payments_user ON payments(user_id);

-- =====================================================================
-- WEATHER
-- =====================================================================

CREATE TABLE weather_alerts (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    district_id   SMALLINT NOT NULL REFERENCES districts(id),
    sector_id     INTEGER REFERENCES sectors(id),
    title         VARCHAR(150) NOT NULL,
    message       TEXT NOT NULL,
    severity      alert_severity NOT NULL DEFAULT 'info',
    valid_from    TIMESTAMPTZ NOT NULL DEFAULT now(),
    valid_until   TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_weather_alerts_district ON weather_alerts(district_id);

-- Cached snapshot of the last Meteo Rwanda API pull per district
CREATE TABLE weather_cache (
    id             SERIAL PRIMARY KEY,
    district_id    SMALLINT NOT NULL REFERENCES districts(id),
    temperature_c  NUMERIC(4,1),
    humidity_pct   SMALLINT,
    pressure_hpa   NUMERIC(6,1),
    condition      VARCHAR(50),
    season         VARCHAR(10),   -- Season A / B / C
    fetched_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (district_id, fetched_at)
);

-- =====================================================================
-- MARKET PRICES
-- =====================================================================

CREATE TABLE market_prices (
    id             BIGSERIAL PRIMARY KEY,
    crop_id        INTEGER NOT NULL REFERENCES crops(id),
    district_id    SMALLINT NOT NULL REFERENCES districts(id),
    price_rwf      NUMERIC(10,2) NOT NULL,
    unit           VARCHAR(20) NOT NULL DEFAULT 'kg',
    trend          price_trend NOT NULL DEFAULT 'stable',
    recorded_date  DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (crop_id, district_id, recorded_date)
);

CREATE INDEX idx_market_prices_crop_date ON market_prices(crop_id, recorded_date DESC);

-- =====================================================================
-- NEWS & TIPS (ARTICLES)
-- =====================================================================

CREATE TABLE articles (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    author_id     UUID REFERENCES users(id), -- vet or admin; NULL if pulled from external source
    title         VARCHAR(200) NOT NULL,
    summary       TEXT,
    content       TEXT,
    image_url     TEXT,
    source_url    TEXT,
    is_external   BOOLEAN NOT NULL DEFAULT FALSE,
    published_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_articles_published ON articles(published_at DESC);

CREATE TABLE article_crops (
    article_id  UUID NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
    crop_id     INTEGER NOT NULL REFERENCES crops(id) ON DELETE CASCADE,
    PRIMARY KEY (article_id, crop_id)
);

-- =====================================================================
-- MARKETPLACE
-- =====================================================================

CREATE TABLE products (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    seller_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- farmer or supplier
    crop_id             INTEGER REFERENCES crops(id),
    title               VARCHAR(150) NOT NULL,
    description         TEXT,
    price_rwf           NUMERIC(10,2) NOT NULL,
    unit                VARCHAR(20) NOT NULL DEFAULT 'kg',
    quantity_available  NUMERIC(10,2),
    district_id         SMALLINT NOT NULL REFERENCES districts(id),
    sector_id           INTEGER REFERENCES sectors(id),
    whatsapp_number     VARCHAR(20) NOT NULL,
    status              product_status NOT NULL DEFAULT 'active',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_products_seller ON products(seller_id);
CREATE INDEX idx_products_district_status ON products(district_id, status);
CREATE INDEX idx_products_crop ON products(crop_id);

CREATE TABLE product_images (
    id           SERIAL PRIMARY KEY,
    product_id   UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    image_url    TEXT NOT NULL,
    sort_order   SMALLINT NOT NULL DEFAULT 0
);

-- =====================================================================
-- IN-APP CHAT (farmer <-> vet, farmer <-> supplier)
-- =====================================================================

CREATE TABLE conversations (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    participant_one_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    participant_two_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    related_product_id  UUID REFERENCES products(id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_message_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (participant_one_id, participant_two_id, related_product_id)
);

CREATE INDEX idx_conversations_p1 ON conversations(participant_one_id);
CREATE INDEX idx_conversations_p2 ON conversations(participant_two_id);

CREATE TABLE messages (
    id               BIGSERIAL PRIMARY KEY,
    conversation_id  UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id        UUID NOT NULL REFERENCES users(id),
    content          TEXT NOT NULL,
    channel          message_channel NOT NULL DEFAULT 'in_app',
    is_read          BOOLEAN NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_messages_conversation ON messages(conversation_id, created_at);

-- =====================================================================
-- AI ASSISTANT & DISEASE DETECTION
-- =====================================================================

CREATE TABLE ai_conversations (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farmer_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title       VARCHAR(150),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE ai_messages (
    id                 BIGSERIAL PRIMARY KEY,
    ai_conversation_id UUID NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
    role               ai_role NOT NULL,
    content            TEXT,
    image_url          TEXT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ai_messages_conv ON ai_messages(ai_conversation_id, created_at);

CREATE TABLE disease_detections (
    id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farmer_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    crop_id          INTEGER REFERENCES crops(id),
    image_url        TEXT NOT NULL,
    disease_name     VARCHAR(150),
    confidence_score NUMERIC(5,2), -- e.g. 94.00
    recommendation   TEXT,
    recovery_days    SMALLINT,
    sms_sent         BOOLEAN NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_disease_detections_farmer ON disease_detections(farmer_id, created_at DESC);

-- =====================================================================
-- NOTIFICATIONS & SMS
-- =====================================================================

CREATE TABLE notification_preferences (
    user_id         UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    price_alerts    BOOLEAN NOT NULL DEFAULT TRUE,
    weather_alerts  BOOLEAN NOT NULL DEFAULT TRUE,
    chat_alerts     BOOLEAN NOT NULL DEFAULT TRUE,
    article_alerts  BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE notifications (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type         notification_type NOT NULL,
    title        VARCHAR(150) NOT NULL,
    body         TEXT,
    related_id   UUID, -- polymorphic pointer (article id, product id, conversation id, etc.)
    is_read      BOOLEAN NOT NULL DEFAULT FALSE,
    sent_via_sms BOOLEAN NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user ON notifications(user_id, created_at DESC);

CREATE TABLE sms_log (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id),
    phone           VARCHAR(20) NOT NULL,
    message         TEXT NOT NULL,
    notification_id UUID REFERENCES notifications(id) ON DELETE SET NULL,
    status          sms_status NOT NULL DEFAULT 'queued',
    provider_ref    VARCHAR(100),
    sent_at         TIMESTAMPTZ
);

CREATE INDEX idx_sms_log_user ON sms_log(user_id, sent_at DESC);

-- =====================================================================
-- FARMER TO-DO LIST (home dashboard widget)
-- =====================================================================

CREATE TABLE todos (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farmer_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    task         VARCHAR(255) NOT NULL,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_todos_farmer ON todos(farmer_id);

-- =====================================================================
-- ADMIN AUDIT LOG
-- =====================================================================

CREATE TABLE audit_logs (
    id          BIGSERIAL PRIMARY KEY,
    admin_id    UUID REFERENCES users(id),
    action      VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id   UUID,
    details     JSONB,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_admin ON audit_logs(admin_id, created_at DESC);

-- =====================================================================
-- updated_at AUTO-TOUCH TRIGGER
-- =====================================================================

CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at_users
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER set_updated_at_articles
    BEFORE UPDATE ON articles
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER set_updated_at_products
    BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER set_updated_at_todos
    BEFORE UPDATE ON todos
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

-- =====================================================================
-- SEED DATA — subscription plans
-- =====================================================================

INSERT INTO subscription_plans (tier, name, price_rwf, billing_cycle, features) VALUES
('free',  'Free',               0,    'monthly', '{"weather": true, "market_prices": false, "vets": false, "marketplace": false, "ai": false, "news": true}'),
('tier1', 'AgriNova Basic',     1500, 'monthly', '{"weather": true, "market_prices": true, "vets": true, "marketplace": false, "ai": false, "news": true}'),
('tier2', 'AgriNova Premium',   3500, 'monthly', '{"weather": true, "market_prices": true, "vets": true, "marketplace": true, "ai": true, "news": true}');

-- =====================================================================
-- SEED DATA — Rwanda districts (30) grouped by province
-- =====================================================================

INSERT INTO districts (name, province) VALUES
('Nyarugenge','Kigali City'), ('Gasabo','Kigali City'), ('Kicukiro','Kigali City'),
('Nyanza','Southern'), ('Gisagara','Southern'), ('Nyaruguru','Southern'), ('Huye','Southern'),
('Nyamagabe','Southern'), ('Ruhango','Southern'), ('Muhanga','Southern'), ('Kamonyi','Southern'),
('Karongi','Western'), ('Rutsiro','Western'), ('Rubavu','Western'), ('Nyabihu','Western'),
('Ngororero','Western'), ('Rusizi','Western'), ('Nyamasheke','Western'),
('Rulindo','Northern'), ('Gakenke','Northern'), ('Musanze','Northern'), ('Burera','Northern'), ('Gicumbi','Northern'),
('Rwamagana','Eastern'), ('Nyagatare','Eastern'), ('Gatsibo','Eastern'), ('Kayonza','Eastern'),
('Kirehe','Eastern'), ('Ngoma','Eastern'), ('Bugesera','Eastern');

-- =====================================================================
-- SEED DATA — common crops
-- =====================================================================

INSERT INTO crops (name_en, name_rw, name_fr, name_sw, category) VALUES
('Maize', 'Ibigori', 'Maïs', 'Mahindi', 'crop'),
('Beans', 'Ibishyimbo', 'Haricots', 'Maharagwe', 'crop'),
('Irish Potatoes', 'Ibirayi', 'Pommes de terre', 'Viazi', 'crop'),
('Bananas', 'Amatoke', 'Bananes', 'Ndizi', 'crop'),
('Cassava', 'Imyumbati', 'Manioc', 'Mihogo', 'crop'),
('Rice', 'Umuceri', 'Riz', 'Mchele', 'crop'),
('Sorghum', 'Amasaka', 'Sorgho', 'Mtama', 'crop'),
('Coffee', 'Ikawa', 'Café', 'Kahawa', 'crop'),
('Tea', 'Icyayi', 'Thé', 'Chai', 'crop'),
('Tomatoes', 'Inyanya', 'Tomates', 'Nyanya', 'crop'),
('Chicken', 'Inkoko', 'Poulet', 'Kuku', 'livestock'),
('Goats', 'Ihene', 'Chèvres', 'Mbuzi', 'livestock'),
('Cows', 'Inka', 'Vaches', 'Ng''ombe', 'livestock');

COMMIT;
