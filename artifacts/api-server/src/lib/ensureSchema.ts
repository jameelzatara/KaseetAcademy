/**
 * Idempotent schema application for the admin-system tables.
 *
 * Runs at server startup (dev AND production) so a fresh deployment gets the
 * new tables/columns without a manual `drizzle-kit push`. Every statement is
 * IF NOT EXISTS — safe to run on every boot. Mirrors lib/db/src/schema.
 */
import { pool } from "@workspace/db";
import { logger } from "./logger.js";

const DDL = `
CREATE TABLE IF NOT EXISTS graduation_projects (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  student_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  audio_url TEXT NOT NULL,
  cover_url TEXT NOT NULL DEFAULT '',
  published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- One-time imports must not republish or recreate projects after an editor
-- deliberately hides, edits, or deletes them.
CREATE TABLE IF NOT EXISTS app_data_imports (
  name TEXT PRIMARY KEY,
  imported_at TIMESTAMP NOT NULL DEFAULT NOW()
);
WITH claimed AS (
  INSERT INTO app_data_imports(name) VALUES ('homepage-audio-portfolio')
  ON CONFLICT DO NOTHING RETURNING name
)
INSERT INTO graduation_projects(title,student_name,category,description,audio_url,published)
SELECT p.title,p.student,p.category,p.description,p.audio,true
FROM (VALUES
  ('أداء صوتي — طارق المومني','طارق المومني','وثائقي','وثائقي · إعلاني · قصصي','/api/graduation-projects/media/12834d1f-51a9-47eb-825a-c90423ccb6ae'),
  ('أداء صوتي — هنادي البلوي','هنادي البلوي','بودكاست','بودكاست · وثائقي · توعوي','/api/graduation-projects/media/953a548e-69d4-4ed1-9cac-f49f0c73620c'),
  ('أداء صوتي — رغد يغنم','رغد يغنم','تأمل','تأمل · درامي · شعر','/api/graduation-projects/media/ccc9ba64-56d3-41f8-8a06-2bd6dda9fc5e'),
  ('أداء صوتي — ليلاس جروان','ليلاس جروان','إخباري','إخباري · دوبلاج · رسمي','/api/graduation-projects/media/6df6b164-9ccc-4be1-96f7-e29b5a55988b')
) AS p(title,student,category,description,audio)
WHERE EXISTS (SELECT 1 FROM claimed);

ALTER TABLE graduation_projects ADD COLUMN IF NOT EXISTS segments JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE graduation_projects ADD COLUMN IF NOT EXISTS duration_seconds DOUBLE PRECISION;
ALTER TABLE graduation_projects ADD COLUMN IF NOT EXISTS accent TEXT NOT NULL DEFAULT 'gold';
-- Durations measured from the original MP3s with ffprobe, not sample UI values.
WITH claimed AS (
  INSERT INTO app_data_imports(name) VALUES ('homepage-audio-durations')
  ON CONFLICT DO NOTHING RETURNING name
)
UPDATE graduation_projects g SET duration_seconds=p.duration
FROM (VALUES
  ('/api/graduation-projects/media/12834d1f-51a9-47eb-825a-c90423ccb6ae',249.288),
  ('/api/graduation-projects/media/953a548e-69d4-4ed1-9cac-f49f0c73620c',341.655510),
  ('/api/graduation-projects/media/ccc9ba64-56d3-41f8-8a06-2bd6dda9fc5e',411.480816),
  ('/api/graduation-projects/media/6df6b164-9ccc-4be1-96f7-e29b5a55988b',405.211429)
) p(audio,duration)
WHERE g.audio_url=p.audio AND g.duration_seconds IS NULL AND EXISTS(SELECT 1 FROM claimed);

CREATE TABLE IF NOT EXISTS consultant_accounts (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'consultant',
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMP,
  created_at    TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS discount_codes (
  id            SERIAL PRIMARY KEY,
  code          TEXT NOT NULL UNIQUE,
  type          TEXT NOT NULL,
  value         NUMERIC NOT NULL,
  applies_to    TEXT NOT NULL DEFAULT 'all',
  max_uses      INTEGER,
  used_count    INTEGER NOT NULL DEFAULT 0,
  expires_at    TIMESTAMP,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_id INTEGER,
  created_by    TEXT NOT NULL DEFAULT 'admin',
  created_at    TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS courses (
  id               SERIAL PRIMARY KEY,
  slug             TEXT NOT NULL UNIQUE,
  name_ar          TEXT NOT NULL,
  level            TEXT NOT NULL DEFAULT 'beginner',
  status           TEXT NOT NULL DEFAULT 'draft',
  onsite_enabled   BOOLEAN NOT NULL DEFAULT FALSE,
  onsite_price_jod INTEGER,
  onsite_hours     INTEGER,
  onsite_sessions  INTEGER,
  onsite_capacity  INTEGER,
  live_enabled     BOOLEAN NOT NULL DEFAULT FALSE,
  live_price_usd   INTEGER,
  live_hours       INTEGER,
  live_sessions    INTEGER,
  live_capacity    INTEGER,
  created_at       TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS voice_evaluations (
  id           SERIAL PRIMARY KEY,
  name         TEXT NOT NULL,
  phone        TEXT NOT NULL,
  audio_ref    TEXT,
  reviewer     TEXT,
  status       TEXT NOT NULL DEFAULT 'pending',
  notes        TEXT,
  submitted_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS instagram_leads (
  id               SERIAL PRIMARY KEY,
  campaign_name    TEXT NOT NULL,
  carousel_ref     TEXT,
  keywords         TEXT,
  lead_count       INTEGER NOT NULL DEFAULT 0,
  conversion_count INTEGER NOT NULL DEFAULT 0,
  notes            TEXT,
  campaign_date    DATE,
  created_at       TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS discount_reservations (
  id         SERIAL PRIMARY KEY,
  order_id   TEXT NOT NULL UNIQUE,
  code       TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'reserved',
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Exchange rates — populated by the rates scheduler at startup
CREATE TABLE IF NOT EXISTS exchange_rates (
  id         SERIAL PRIMARY KEY,
  base       TEXT NOT NULL,
  rates      JSONB NOT NULL,
  source     TEXT NOT NULL DEFAULT 'open.er-api.com',
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Cohort IDs below 500 are reserved for the legacy hardcoded roster
-- (seeded once by seedCohortsIfEmpty); the import script assigns new
-- cohorts IDs from this sequence so they never collide.
CREATE SEQUENCE IF NOT EXISTS cohorts_id_seq START 500;

CREATE TABLE IF NOT EXISTS cohorts (
  id            INTEGER PRIMARY KEY,
  course_slug   TEXT NOT NULL,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  level         TEXT NOT NULL DEFAULT 'beginner',
   track_slug    TEXT,
  mode          TEXT NOT NULL,
  trainer_name  TEXT NOT NULL,
  start_date    DATE NOT NULL,
  end_date      DATE NOT NULL,
  days_ar       TEXT NOT NULL,
  time_24       TEXT,
  time_ar       TEXT,
  platform      TEXT NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMP NOT NULL DEFAULT NOW()
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS consultant_id INTEGER;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_code TEXT;
ALTER TABLE cohorts ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE cohorts ADD COLUMN IF NOT EXISTS track_slug TEXT;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS price_locked BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS short_description TEXT;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS display_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT false;

-- Voice evaluation self-serve submissions (/voice-test): audio in R2, one code per submission.
ALTER TABLE voice_evaluations ADD COLUMN IF NOT EXISTS code TEXT;
ALTER TABLE voice_evaluations ADD COLUMN IF NOT EXISTS country TEXT;
ALTER TABLE voice_evaluations ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE voice_evaluations ADD COLUMN IF NOT EXISTS level TEXT;
ALTER TABLE voice_evaluations ADD COLUMN IF NOT EXISTS goal TEXT;
ALTER TABLE voice_evaluations ADD COLUMN IF NOT EXISTS start_when TEXT;
ALTER TABLE voice_evaluations ADD COLUMN IF NOT EXISTS metrics JSONB;
ALTER TABLE voice_evaluations ADD COLUMN IF NOT EXISTS duration_seconds DOUBLE PRECISION;
ALTER TABLE voice_evaluations ADD COLUMN IF NOT EXISTS audio_key TEXT;
ALTER TABLE voice_evaluations ADD COLUMN IF NOT EXISTS audio_mime TEXT;
ALTER TABLE voice_evaluations ADD COLUMN IF NOT EXISTS audio_bytes INTEGER;
ALTER TABLE voice_evaluations ADD COLUMN IF NOT EXISTS consent_at TIMESTAMP;
ALTER TABLE voice_evaluations ADD COLUMN IF NOT EXISTS discount_code_id INTEGER;
ALTER TABLE voice_evaluations ADD COLUMN IF NOT EXISTS report_sent_at TIMESTAMP;
CREATE UNIQUE INDEX IF NOT EXISTS voice_evaluations_code_key ON voice_evaluations (code);

-- Staff accounts are never deleted (deactivate instead). Enforced in the DB itself,
-- so no route, script or console query can remove one by accident.
ALTER TABLE consultant_accounts ADD COLUMN IF NOT EXISTS session_version INTEGER NOT NULL DEFAULT 1;
CREATE OR REPLACE FUNCTION kaseet_block_staff_delete() RETURNS trigger AS $fn$
BEGIN
  RAISE EXCEPTION 'staff accounts cannot be deleted; deactivate them instead';
END;
$fn$ LANGUAGE plpgsql;
DO $do$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'consultant_accounts_no_delete') THEN
    CREATE TRIGGER consultant_accounts_no_delete BEFORE DELETE ON consultant_accounts
      FOR EACH ROW EXECUTE FUNCTION kaseet_block_staff_delete();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'consultant_accounts_no_truncate') THEN
    CREATE TRIGGER consultant_accounts_no_truncate BEFORE TRUNCATE ON consultant_accounts
      FOR EACH STATEMENT EXECUTE FUNCTION kaseet_block_staff_delete();
  END IF;
END
$do$;

-- Dollar amount per instalment (JOD stays in amount_jod) and a "test order" flag.
ALTER TABLE installments ADD COLUMN IF NOT EXISTS amount_usd NUMERIC;
ALTER TABLE installments ADD COLUMN IF NOT EXISTS due_at DATE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS is_test BOOLEAN NOT NULL DEFAULT FALSE;
-- Backfill (only touches rows still NULL): manual USD payments recorded as "$X · ref" ...
UPDATE installments SET amount_usd = substring(reference from '^[$]([0-9]+([.][0-9]+)?)')::numeric
 WHERE amount_usd IS NULL AND paid_at IS NOT NULL AND method IN ('cash','bank_transfer')
   AND reference ~ '^[$][0-9]';
-- ... and the Stripe charge of dollar orders = what was charged minus those manual payments.
UPDATE installments i SET amount_usd = GREATEST(o.charged_usd - COALESCE((
    SELECT SUM(m.amount_usd) FROM installments m
    WHERE m.order_id = o.id AND m.method IN ('cash','bank_transfer') AND m.paid_at IS NOT NULL), 0), 0)
  FROM orders o
 WHERE i.order_id = o.id AND i.amount_usd IS NULL AND i.seq = 1 AND i.method = 'stripe'
   AND i.paid_at IS NOT NULL AND o.total_jod = 0 AND o.total_usd > 0;

-- Paid on Stripe but no order appeared after 20s (logged by the success page).
CREATE TABLE IF NOT EXISTS missed_webhooks (
  session_id TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE missed_webhooks ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMPTZ;

-- One spelling for weekday and trainer names shown on the site and in the panel.
UPDATE cohorts SET days_ar = replace(days_ar, 'الأثنين', 'الاثنين') WHERE days_ar LIKE '%الأثنين%';
UPDATE cohorts SET trainer_name = 'عمر الدرابكة' WHERE trainer_name = 'عمر درابكة';

-- Change log for orders: who changed status, payments, due dates, notes or the cohort.
CREATE TABLE IF NOT EXISTS order_audit (
  id         SERIAL PRIMARY KEY,
  order_id   TEXT NOT NULL,
  actor      TEXT NOT NULL,
  action     TEXT NOT NULL,
  details    JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS order_audit_order_idx ON order_audit (order_id, created_at DESC);

-- Who changed which staff account, and how (never the password itself).
CREATE TABLE IF NOT EXISTS staff_audit (
  id          SERIAL PRIMARY KEY,
  account_id  INTEGER NOT NULL,
  actor       TEXT NOT NULL,
  action      TEXT NOT NULL,
  details     JSONB,
  created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS staff_audit_created_idx ON staff_audit (created_at DESC);

-- General change log: manual seat edits, cohort removal, discount codes.
CREATE TABLE IF NOT EXISTS admin_audit (
  id          SERIAL PRIMARY KEY,
  entity      TEXT NOT NULL,
  entity_id   TEXT NOT NULL,
  actor       TEXT NOT NULL,
  action      TEXT NOT NULL,
  details     JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS admin_audit_entity_idx ON admin_audit (entity, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS voice_evaluations_phone_idx ON voice_evaluations (phone, submitted_at);
-- Student sign-in: one-time 6-digit email codes (stored hashed).
CREATE TABLE IF NOT EXISTS student_login_codes (
  id          SERIAL PRIMARY KEY,
  email       TEXT NOT NULL,
  code_hash   TEXT NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  attempts    INTEGER NOT NULL DEFAULT 0,
  used_at     TIMESTAMPTZ,
  ip          TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS student_login_codes_email_idx ON student_login_codes (email, created_at DESC);
`;

export async function ensureAdminSchema(): Promise<void> {
  try {
    await pool.query(DDL);
    logger.info("admin schema ensured");
  } catch (err) {
    // Loud failure — admin endpoints and discounted checkout depend on this
    logger.error({ err }, "ensureAdminSchema FAILED — admin tables may be missing");
    throw err;
  }
}
