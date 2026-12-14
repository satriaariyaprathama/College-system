-- ==============================================================================
-- College System (Kuliah Hub) — Schema Patch V8: RLS InitPlan Hardening
-- ==============================================================================
-- Aligns every user-owned table from complete_schema.sql with the initplan
-- pattern already shipped in schema_patch_v5 / v6 / v7 for
-- course_study_sessions and public.profiles:
--   using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)
-- The sub-select forces `auth.uid()` to be evaluated once per statement as a
-- stable InitPlan, avoiding per-row re-evaluation and its measurable query
-- planning/performance cost on RLS-protected scans.
--
-- Fully idempotent: safe to re-run on an existing database.
-- Apply remotely with:  supabase db push --remote   (never against local DB)
-- ==============================================================================

-- Helper macro applied to every user-owned table: drops the legacy "own <table>"
-- blanket policy and recreates it with the initplan-safe expression.
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'semesters',
    'courses',
    'dpa_guidance',
    'learning_items',
    'projects',
    'tasks',
    'project_updates',
    'lecture_notes',
    'academic_events',
    'monthly_plans',
    'semester_plans',
    'weekly_reviews',
    'monthly_reviews',
    'semester_reviews'
  ]
  loop
    execute format(
      'drop policy if exists "own %1$s" on public.%1$I;',
      tbl
    );
    execute format(
      'create policy "own %1$s" on public.%1$I ' ||
      'for all to authenticated ' ||
      'using ((select auth.uid()) = user_id) ' ||
      'with check ((select auth.uid()) = user_id);',
      tbl
    );
  end loop;
end $$;

-- ==============================================================================
-- End of patch V8
-- ==============================================================================
