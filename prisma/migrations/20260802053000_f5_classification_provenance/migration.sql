-- D2 Consumption Bridge: F5Result classification provenance
-- Two ADD COLUMN statements only — no table rewrite.

ALTER TABLE "ttg"."F5Result" ADD COLUMN "classificationSource" TEXT NOT NULL DEFAULT 'stamps';
ALTER TABLE "ttg"."F5Result" ADD COLUMN "unmatchedCourseCount" INTEGER NOT NULL DEFAULT 0;
