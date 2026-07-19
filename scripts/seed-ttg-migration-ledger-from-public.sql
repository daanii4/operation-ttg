-- One-time copy of already-applied TTG migrations from the shared public ledger.
-- Does NOT modify public._prisma_migrations (Scholars OS keeps that table).

INSERT INTO ttg._prisma_migrations (
  id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count
)
SELECT id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count
FROM public._prisma_migrations
WHERE finished_at IS NOT NULL
  AND rolled_back_at IS NULL
  AND migration_name IN (
    '20260506200000_init_ttg_schema',
    '20260507001000_add_ncaa_checklist_state_and_events',
    '20260523000000_d2_course_classification',
    '20260525120000_course_record_term_fields',
    '20260526175000_add_course_record_term_and_data_source_class',
    '20260526201000_add_composite_band_acknowledgments',
    '20260526213000_add_grade_updates',
    '20260526214000_add_aims_assessments',
    '20260526223500_add_engagement_observations',
    '20260527180000_add_pdf_export_jobs',
    '20260528020000_add_ocr_jobs',
    '20260528030000_add_advisor_roles',
    '20260528030500_add_advisor_assignments_and_invites',
    '20260528050000_add_ml_trajectory_scores',
    '20260528050500_add_ml_training_snapshots',
    '20260528051000_add_class_a_feed_jobs',
    '20260528051500_add_threshold_configs',
    '20260530120000_counselor_escalation_action',
    '20260530140000_ncaa_counselor_actions_threshold_audit',
    '20260717235000_add_structured_intervention_taxonomy'
  )
ON CONFLICT (id) DO NOTHING;
