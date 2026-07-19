#!/usr/bin/env bash
# Ensures Scholars-era ledger stubs exist so prisma migrate deploy can proceed
# against the shared public._prisma_migrations table.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STUB_SQL=$'-- Applied directly to DB; ledger entry added for history alignment\n'
MISSING=(
  20260410063232_init_full_schema
  20260411000000_add_tenants_compat
  20260414120000_add_intake_files_meetings_status_log
  20260414220000_add_date_of_birth_to_students
  20260415000000_reconcile_tenant_columns_and_referrals_compat
  20260416120000_add_plan_of_action_to_ai_analyses
  20260416140000_add_mental_health_notes
  20260418120000_promote_danielemojevbe_to_owner
  20260418180000_add_onboarding_invitations_settings_fields
  20260419120000_add_performance_indexes
  20260428180300_link_success_plans_to_referrals
  20260429064143_add_has_baseline_plan_to_students
  20260430024435_add_plan_draft_reviews
  20260430060000_reconcile_history_with_live_schema
  20260430184000_add_district_impact_tiers_and_incentives
  20260430191500_add_sparkline_snapshots
  20260502000100_expand_incentive_catalog_and_drafts
  20260502163600_p3_1_field_interventions
  20260502203000_tenant_district_school_catalog
  20260502220000_canonicalize_tracy_district_text
  20260502231000_tracy_unified_short_name_and_tusd
  20260503002000_add_admin_role
  20260503010000_add_incentive_intent_enum
  20260503010100_add_intent_to_incentive_awards
  20260503010200_add_suggested_intent_to_catalog
  20260503010300_add_incentive_outcome_analytics_fields
  20260503020000_add_plan_started_at
  20260504051100_add_plan_objectives_and_session_objective_progress
  20260504120000_incentive_award_plan_objective
  20260504200000_plan_chain
  20260504210000_add_student_escalation_acknowledged_at
  20260506201000_move_public_app_tables_to_scholars_schema
  20260525213000_add_superseded_plan_status
)
created=0
for name in "${MISSING[@]}"; do
  dir="$ROOT/prisma/migrations/$name"
  file="$dir/migration.sql"
  if [[ ! -f "$file" ]]; then
    mkdir -p "$dir"
    printf '%s' "$STUB_SQL" > "$file"
    echo "created stub: $name"
    created=$((created+1))
  else
    echo "ok: $name"
  fi
done
echo "done — created $created stub(s)"
