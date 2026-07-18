# AgriNova Smart Advisor — Database Documentation

Version 1.0 (MVP) · PostgreSQL 14+ · 30 tables, 13 enum types

This document describes the schema in `schema.sql`. Read it alongside
`agrinova_erd.png` for the visual relationship map.

---

## 1. Design Principles

- **One `users` table, four role-profile tables.** Every account (farmer,
  vet, supplier, admin) lives in `users` with shared fields (auth, name,
  contact, language, location). Role-specific fields live in
  `farmer_profiles`, `vet_profiles`, `supplier_profiles`, `admin_profiles`,
  each keyed 1:1 on `users.id`. This keeps auth/login logic uniform while
  letting each dashboard query only the columns it needs.
- **UUID primary keys** on user-facing/mutable entities (users, products,
  conversations, messages, articles, etc.) so IDs are never guessable or
  sequential — important for a marketplace where product/user IDs may
  appear in URLs or WhatsApp deep links.
- **`BIGSERIAL`/`SERIAL`** kept only for high-volume, internal-only,
  append-style logs (`messages`, `ai_messages`, `market_prices`,
  `audit_logs`) where sequential IDs are harmless and cheaper to index.
- **Rwanda geography as first-class reference data** (`districts`,
  `sectors`) rather than free-text strings, so supplier/vet "nearest to
  you" matching is a simple indexed join, not string comparison.
- **Subscription/payment tables exist but are dormant.** Per your
  instructions, the tiering and mobile-money infrastructure is fully
  modeled now (`subscription_plans`, `user_subscriptions`, `payments`)
  but the app-layer gate should treat every account as unrestricted
  during the MVP/investor-demo phase. Flip that gate later without a
  schema migration.

---

## 2. Table Reference

### 2.1 Reference / Lookup

| Table | Purpose | Key columns |
|---|---|---|
| `districts` | Rwanda's 30 districts, seeded | `id`, `name`, `province` |
| `sectors` | Sectors within a district, seeded (add as needed) | `id`, `district_id → districts` |
| `crops` | Master crop/livestock list, multilingual names | `id`, `name_en/rw/fr/sw`, `category` |

### 2.2 Identity & Auth

| Table | Purpose | Key columns |
|---|---|---|
| `users` | Every account, any role | `id (uuid)`, `role`, `username`, `email`, `phone`, `password_hash`, `preferred_language`, `district_id`, `sector_id` |
| `farmer_profiles` | Farmer-only fields | `user_id (PK/FK)`, `subscription_tier`, `fields_count`, `animals_count` |
| `farmer_crops` | Farmer ↔ crop, many-to-many | `farmer_id`, `crop_id`, `is_primary` |
| `vet_profiles` | Vet/crop-specialist fields | `user_id (PK/FK)`, `specialization`, `is_handpicked`, `whatsapp_number` |
| `supplier_profiles` | Supplier/retailer fields | `user_id (PK/FK)`, `business_name`, `whatsapp_number` |
| `admin_profiles` | Admin fields | `user_id (PK/FK)`, `admin_level` |
| `sessions` | Cookie-backed login sessions (refresh tokens) | `id`, `user_id`, `token_hash`, `expires_at`, `revoked_at` |

**Signup is dynamic per role** at the app layer: the form always writes
to `users`, then writes to exactly one of the four profile tables based
on `role`. `farmer_crops` rows are inserted right after for a farmer's
declared main crops.

### 2.3 Subscriptions & Payments (infrastructure, inactive at launch)

| Table | Purpose |
|---|---|
| `subscription_plans` | The two paid tiers + free tier, seeded with feature flags in `features` JSONB |
| `user_subscriptions` | A user's current/past plan and status |
| `payments` | Mobile-money transaction log (MTN MoMo / Airtel Money only, per spec) |

### 2.4 Weather

| Table | Purpose |
|---|---|
| `weather_alerts` | Push-worthy alerts (heavy rain, optimal planting window) tied to a district/sector, with severity |
| `weather_cache` | Last-known snapshot per district pulled from the Meteo Rwanda API, so the home banner never blocks on a live external call |

### 2.5 Market Prices

| Table | Purpose |
|---|---|
| `market_prices` | Daily price per crop per district with trend (up/down/stable); one row per crop/district/day (`UNIQUE` constraint) so "price change" notifications are a simple diff against yesterday's row |

### 2.6 News & Tips

| Table | Purpose |
|---|---|
| `articles` | Both externally-sourced news and vet-authored tips/articles (`is_external` flag; `author_id` null for pulled-in news) |
| `article_crops` | Tags an article to the crop(s) it's relevant to — this is how "articles related to the farmer's crops" gets filtered |

### 2.7 Marketplace

| Table | Purpose |
|---|---|
| `products` | A listing (farmer or supplier as `seller_id`), price, district/sector, WhatsApp number, status |
| `product_images` | 1:N images per listing |

### 2.8 Chat (in-app + WhatsApp handoff)

| Table | Purpose |
|---|---|
| `conversations` | One thread between two users, optionally tied to a `products` row (buyer messaging about a specific listing) |
| `messages` | Individual messages; `channel` records whether it was sent in-app or is a log entry from a WhatsApp handoff |

### 2.9 AI Assistant & Disease Detection

| Table | Purpose |
|---|---|
| `ai_conversations` | A chat thread between a farmer and the AI assistant |
| `ai_messages` | Turn-by-turn messages, optionally carrying an `image_url` for photo uploads |
| `disease_detections` | Structured result of a photo-based disease check: disease name, confidence %, recommendation, recovery time, whether an SMS alert was fired |

### 2.10 Notifications & SMS

| Table | Purpose |
|---|---|
| `notification_preferences` | Per-user on/off switches for the four notification types |
| `notifications` | In-app notification feed (price change, weather alert, chat message, new article, disease result, subscription) |
| `sms_log` | Actual SMS delivery log — what the notifications page's "already sent to your SMS" section reads from |

### 2.11 Misc

| Table | Purpose |
|---|---|
| `todos` | Farmer home-dashboard to-do list |
| `audit_logs` | Admin action trail (who changed what, when) for the admin dashboard |

---

## 3. Enum Types

| Enum | Values |
|---|---|
| `user_role` | farmer, vet, supplier, admin |
| `language_code` | en, rw, fr, sw |
| `subscription_tier` | free, tier1, tier2 |
| `subscription_status` | active, expired, cancelled, pending |
| `payment_provider` | mtn_momo, airtel_money |
| `payment_status` | pending, success, failed, refunded |
| `price_trend` | up, down, stable |
| `alert_severity` | info, advisory, warning, severe |
| `product_status` | active, sold, inactive |
| `message_channel` | in_app, whatsapp |
| `ai_role` | user, assistant |
| `notification_type` | price_change, weather_alert, chat_message, new_article, disease_result, subscription |
| `sms_status` | queued, sent, failed, delivered |

---

## 4. Key Constraints & Integrity Rules

- `users.username`, `users.email`, `users.phone` are all `UNIQUE`.
- Every role-profile table's PK is also its FK to `users.id`
  (`ON DELETE CASCADE`) — deleting a user cleans up their profile
  automatically.
- `farmer_crops`, `article_crops` are composite-PK join tables — no
  surrogate ID needed since the pair is the natural key.
- `market_prices` has `UNIQUE (crop_id, district_id, recorded_date)` —
  guarantees exactly one price point per crop/district/day, which is
  what the price-change diff and the "Market Prices" trend arrows
  depend on.
- `conversations` has `UNIQUE (participant_one_id, participant_two_id, related_product_id)`
  to prevent duplicate threads between the same two users about the
  same listing — enforce ordering (`participant_one_id < participant_two_id`)
  at the app layer so A↔B and B↔A always resolve to the same row.
- `updated_at` on `users`, `articles`, `products`, `todos` is
  auto-maintained by the `trigger_set_updated_at()` trigger — never set
  it manually in application code.
- Sector-belongs-to-district integrity (`sectors.district_id` must match
  a user/product's chosen district) is left to the application layer
  (a `CHECK` constraint can't reference another table); validate this in
  the API's signup/listing handlers using the `sectors` FK.

---

## 5. Indexing Notes

Indexes are placed on every foreign key that will be filtered/joined in
a hot path: `users.role`, `users.district_id`, `products.(district_id, status)`,
`market_prices.(crop_id, recorded_date DESC)`, `messages.(conversation_id, created_at)`,
`notifications.(user_id, created_at DESC)`, etc. If a new dashboard query
is slow, check `EXPLAIN ANALYZE` before adding more — most farmer-facing
reads are already covered.

---

## 6. Seed Data Included in `schema.sql`

- All 30 Rwanda districts grouped by the 5 provinces.
- 13 common crops/livestock (maize, beans, Irish potatoes, bananas,
  cassava, rice, sorghum, coffee, tea, tomatoes, chicken, goats, cows)
  with English/Kinyarwanda/French/Swahili names.
- The three subscription plans (free, tier1 "Basic", tier2 "Premium")
  with a `features` JSONB flag set matching your tier split (tier1 =
  weather + prices + vets; tier2 = adds marketplace + AI).

Sectors are **not** seeded (there are 400+ across Rwanda) — load them
from RAB/NISR's official sector list via a one-off import script before
go-live, or seed only the sectors for your pilot district(s) for the
demo.

---

## 7. What's Deliberately Out of Scope for the MVP Schema

- No separate `messages_whatsapp` mirror table — WhatsApp handoffs are
  just a `messages` row with `channel = 'whatsapp'` for record-keeping;
  actual message content lives in WhatsApp, not your DB.
- No geospatial (PostGIS) columns — "nearest supplier/vet" is resolved
  by district/sector match, not lat/lng distance. Revisit if the pilot
  shows sector-level granularity isn't tight enough.
- No separate `reviews`/`ratings` tables — not in your feature list;
  add later if suppliers need a trust signal.
