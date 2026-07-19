-- Bootstrap TTG's dedicated Prisma migrate ledger (run once per environment).
-- Keeps Operation TTG history out of public._prisma_migrations (Scholars OS).
-- Safe to re-run: uses IF NOT EXISTS / ON CONFLICT DO NOTHING.

CREATE TABLE IF NOT EXISTS ttg._prisma_migrations (
  id VARCHAR(36) PRIMARY KEY,
  checksum VARCHAR(64) NOT NULL,
  finished_at TIMESTAMPTZ,
  migration_name VARCHAR(255) NOT NULL,
  logs TEXT,
  rolled_back_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  applied_steps_count INTEGER NOT NULL DEFAULT 0
);

-- After creating an empty ledger on a fresh DB, use `prisma migrate deploy`.
-- On an existing shared DB that already applied TTG migrations under public._prisma_migrations,
-- copy only TTG-owned rows (see scripts/seed-ttg-migration-ledger-from-public.sql).
