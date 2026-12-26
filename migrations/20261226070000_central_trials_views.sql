-- Central clinical trials hub: versioned read-only contract views and
-- multi-channel data source registry seeds.
-- Forward-only, additive migration; does not modify existing 9,918 trial rows.
-- Rollback:
--   DROP VIEW IF EXISTS public.v1_public_trials;
--   DROP VIEW IF EXISTS public.v1_public_trial_sources;
--   DELETE FROM public.osintel_schema_migrations WHERE version = '20261226070000';

INSERT INTO public.osintel_data_sources (
  source_key, dataset_kind, display_name, endpoint_url, enabled,
  check_interval_minutes, cursor, freshness_status, public_metadata
) VALUES
  (
    'ctgov_v2', 'trial', 'ClinicalTrials.gov v2',
    'https://clinicaltrials.gov/api/v2/studies', true, 720,
    '{"cursorDate":"2026-12-21"}'::jsonb, 'unknown',
    '{"source_id":"NCT","region":"global","tracksCuratedTherapies":true}'::jsonb
  ),
  (
    'cde_cn', 'trial', '中国药物临床试验登记与信息公示平台 (CDE)',
    'https://www.chinadrugtrials.org.cn/clinicaltrials.searchlist.dhtml', true, 720,
    '{"cursorDate":"2026-12-21"}'::jsonb, 'unknown',
    '{"source_id":"CDE","region":"cn","cookieOptional":true}'::jsonb
  ),
  (
    'chictr_cn', 'trial', '中国临床试验注册中心 (ChiCTR)',
    'https://www.chictr.org.cn/searchproj.html', true, 720,
    '{"cursorDate":"2026-12-21"}'::jsonb, 'unknown',
    '{"source_id":"ChiCTR","region":"cn","wafSensitive":true}'::jsonb
  ),
  (
    'who_ictrp', 'trial', 'WHO ICTRP',
    'https://trialsearch.who.int/', false, 720,
    '{"cursorDate":"2026-12-21"}'::jsonb, 'disabled',
    '{"source_id":"NCT","region":"global","isLowerBound":true}'::jsonb
  )
ON CONFLICT (source_key) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'osintel_data_sources'
      AND policyname = 'osintel_data_sources_public_read'
  ) THEN
    CREATE POLICY osintel_data_sources_public_read
      ON public.osintel_data_sources
      FOR SELECT TO anon, authenticated
      USING (dataset_kind = 'trial');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'osintel_sync_runs'
      AND policyname = 'osintel_sync_runs_public_read'
  ) THEN
    CREATE POLICY osintel_sync_runs_public_read
      ON public.osintel_sync_runs
      FOR SELECT TO anon, authenticated
      USING (dataset_kind = 'trial');
  END IF;
END $$;

CREATE OR REPLACE VIEW public.v1_public_trials
WITH (security_invoker = true) AS
SELECT
  t.record_key,
  t.disease_code,
  t.source_id,
  t.registry_id,
  t.title,
  t.status,
  t.phase,
  t.indications,
  t.sponsor,
  t.countries,
  t.has_china_site,
  t.china_site_summary,
  t.protocol_number,
  t.subtype,
  t.modalities,
  t.topic_keywords,
  t.interventions,
  t.study_type,
  t.date_type,
  t.display_date,
  t.first_public_or_registered_on,
  t.first_registered_on,
  t.inclusion_basis,
  t.source_url,
  t.snapshot_date,
  t.content_hash,
  t.updated_at,
  COALESCE(
    (
      SELECT array_agg(DISTINCT linked.registry_id ORDER BY linked.registry_id)
      FROM public.osintel_trial_registry_links l
      JOIN public.osintel_trial_entries linked
        ON linked.record_key = CASE
          WHEN l.left_record_key = t.record_key THEN l.right_record_key
          ELSE l.left_record_key
        END
      WHERE l.left_record_key = t.record_key OR l.right_record_key = t.record_key
    ),
    ARRAY[]::text[]
  ) AS related_registry_ids,
  t.payload
FROM public.osintel_trial_entries t;

CREATE OR REPLACE VIEW public.v1_public_trial_sources
WITH (security_invoker = true) AS
SELECT
  s.source_key,
  s.display_name,
  s.enabled,
  s.check_interval_minutes,
  s.freshness_status,
  s.cursor->>'cursorDate' AS cursor_date,
  s.last_attempt_at,
  s.last_success_at,
  s.last_error_code,
  s.public_metadata,
  latest.status AS last_run_status,
  latest.records_seen AS last_run_seen,
  latest.records_changed AS last_run_changed,
  latest.finished_at AS last_run_finished_at
FROM public.osintel_data_sources s
LEFT JOIN LATERAL (
  SELECT r.status, r.records_seen, r.records_changed, r.finished_at
  FROM public.osintel_sync_runs r
  WHERE r.source_key = s.source_key
  ORDER BY r.started_at DESC
  LIMIT 1
) latest ON true
WHERE s.dataset_kind = 'trial';

GRANT SELECT ON public.v1_public_trials TO anon, authenticated;
GRANT SELECT ON public.v1_public_trial_sources TO anon, authenticated;

INSERT INTO public.osintel_schema_migrations (version, name)
VALUES ('20261226070000', 'central_trials_views')
ON CONFLICT (version) DO NOTHING;
