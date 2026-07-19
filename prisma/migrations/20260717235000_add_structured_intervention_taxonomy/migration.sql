-- Structured intervention + concern taxonomy catalogs (TTG roster / F12).

CREATE TYPE "ttg"."ConcernTagId" AS ENUM (
  'advisor_action',
  'aims',
  'gpa_declining',
  'ag_missing',
  'ag_dual_flag',
  'cores_missing',
  'ncaa_pivot'
);

CREATE TYPE "ttg"."InterventionCode" AS ENUM (
  'IMMEDIATE_ADVISOR_CONTACT',
  'SCHEDULE_ACADEMIC_SUPPORT',
  'MONITOR_ENGAGEMENT',
  'GPA_RECOVERY_PLAN',
  'AIMS_FOLLOW_UP',
  'TRANSCRIPT_AUDIT',
  'D1_PATHWAY_REVIEW',
  'NO_ACTION_REQUIRED'
);

CREATE TABLE "ttg"."concern_taxonomy" (
  "id" "ttg"."ConcernTagId" NOT NULL,
  "label" TEXT NOT NULL,
  "priority" INTEGER NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "concern_taxonomy_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ttg"."intervention_taxonomy" (
  "code" "ttg"."InterventionCode" NOT NULL,
  "label" TEXT NOT NULL,
  "description" TEXT,
  "priorityBand" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "intervention_taxonomy_pkey" PRIMARY KEY ("code")
);

CREATE INDEX "concern_taxonomy_priority_idx" ON "ttg"."concern_taxonomy"("priority");
CREATE INDEX "intervention_taxonomy_sortOrder_idx" ON "ttg"."intervention_taxonomy"("sortOrder");

INSERT INTO "ttg"."concern_taxonomy" ("id", "label", "priority", "active") VALUES
  ('advisor_action', 'Advisor action', 0, true),
  ('aims', 'AIMS concern', 1, true),
  ('gpa_declining', 'GPA declining', 2, true),
  ('ag_missing', 'A-G gap', 3, true),
  ('ag_dual_flag', 'A-G dual flag', 4, true),
  ('cores_missing', 'Cores missing', 5, true),
  ('ncaa_pivot', 'NCAA pivot required', 6, true);

INSERT INTO "ttg"."intervention_taxonomy" ("code", "label", "description", "priorityBand", "sortOrder", "active") VALUES
  ('IMMEDIATE_ADVISOR_CONTACT', 'Immediate advisor contact required', 'Safety or composite escalation requires advisor contact now', 'red', 0, true),
  ('SCHEDULE_ACADEMIC_SUPPORT', 'Schedule academic support session', 'Eligibility or GPA pressure warrants structured academic support', 'amber', 1, true),
  ('MONITOR_ENGAGEMENT', 'Monitor engagement — pattern emerging', 'Engagement trend warrants closer observation', 'amber', 2, true),
  ('GPA_RECOVERY_PLAN', 'GPA recovery plan needed', 'Declining or below-threshold GPA requires a recovery plan', 'amber', 3, true),
  ('AIMS_FOLLOW_UP', 'AIMS follow-up assessment recommended', 'AIMS risk band or cross-layer flags need follow-up', 'amber', 4, true),
  ('TRANSCRIPT_AUDIT', 'Transcript audit required — insufficient grade data', 'Evidence tier insufficient for GPA/eligibility claims', 'amber', 5, true),
  ('D1_PATHWAY_REVIEW', 'D1 eligibility pathway review required', 'Division intent or lock runway requires pathway review', 'red', 6, true),
  ('NO_ACTION_REQUIRED', 'On track — no immediate action required', 'Composite band and layers do not require intervention', 'green', 7, true);
