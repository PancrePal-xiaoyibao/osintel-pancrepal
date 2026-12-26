-- Add typed fields used by the clinical-trial cards and source-qualified
-- cross-registry links. This is a forward migration; it does not replace data.
-- Apply only after reviewing the target CloudBase environment and backup.

ALTER TABLE public.osintel_trial_entries
  ADD COLUMN IF NOT EXISTS indications text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS sponsor text,
  ADD COLUMN IF NOT EXISTS countries text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS has_china_site boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS china_site_summary text,
  ADD COLUMN IF NOT EXISTS protocol_number text,
  ADD COLUMN IF NOT EXISTS subtype text,
  ADD COLUMN IF NOT EXISTS modalities text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS topic_keywords text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS interventions text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS study_type text,
  ADD COLUMN IF NOT EXISTS date_type text,
  ADD COLUMN IF NOT EXISTS display_date text,
  ADD COLUMN IF NOT EXISTS first_public_or_registered_on text,
  ADD COLUMN IF NOT EXISTS inclusion_basis text;

UPDATE public.osintel_trial_entries
SET indications = ARRAY(
      SELECT jsonb_array_elements_text(CASE WHEN jsonb_typeof(payload->'conditions') = 'array' THEN payload->'conditions' ELSE '[]'::jsonb END)
    ),
    sponsor = NULLIF(payload->>'sponsor', ''),
    countries = ARRAY(
      SELECT jsonb_array_elements_text(CASE WHEN jsonb_typeof(payload->'countries') = 'array' THEN payload->'countries' ELSE '[]'::jsonb END)
    ),
    has_china_site = (payload->'cn' = 'true'::jsonb),
    china_site_summary = NULLIF(payload->>'cnSites', ''),
    protocol_number = NULLIF(payload->>'protocol', ''),
    subtype = NULLIF(payload->>'subtype', ''),
    modalities = ARRAY(
      SELECT jsonb_array_elements_text(CASE WHEN jsonb_typeof(payload->'modalities') = 'array' THEN payload->'modalities' ELSE '[]'::jsonb END)
    ),
    topic_keywords = ARRAY(
      SELECT jsonb_array_elements_text(CASE WHEN jsonb_typeof(payload->'targets') = 'array' THEN payload->'targets' ELSE '[]'::jsonb END)
    ),
    interventions = ARRAY(
      SELECT jsonb_array_elements_text(CASE WHEN jsonb_typeof(payload->'drugs') = 'array' THEN payload->'drugs' ELSE '[]'::jsonb END)
    ),
    study_type = NULLIF(payload->>'kind', ''),
    date_type = NULLIF(payload->>'label', ''),
    display_date = NULLIF(payload->>'date', ''),
    first_public_or_registered_on = NULLIF(payload->>'first', ''),
    inclusion_basis = NULLIF(payload->>'note', '');

CREATE INDEX IF NOT EXISTS osintel_trial_entries_protocol_idx
  ON public.osintel_trial_entries (protocol_number) WHERE protocol_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS osintel_trial_entries_indications_gin_idx
  ON public.osintel_trial_entries USING gin (indications);
CREATE INDEX IF NOT EXISTS osintel_trial_entries_keywords_gin_idx
  ON public.osintel_trial_entries USING gin (topic_keywords);
CREATE INDEX IF NOT EXISTS osintel_trial_entries_modalities_gin_idx
  ON public.osintel_trial_entries USING gin (modalities);
CREATE INDEX IF NOT EXISTS osintel_trial_entries_sponsor_idx
  ON public.osintel_trial_entries (sponsor);

CREATE TABLE IF NOT EXISTS public.osintel_trial_registry_links (
  link_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  left_record_key text NOT NULL REFERENCES public.osintel_trial_entries(record_key) ON DELETE CASCADE,
  right_record_key text NOT NULL REFERENCES public.osintel_trial_entries(record_key) ON DELETE CASCADE,
  relation_type text NOT NULL CHECK (relation_type IN ('same_protocol', 'explicit_cross_reference', 'human_verified')),
  evidence_basis text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (left_record_key < right_record_key),
  UNIQUE (left_record_key, right_record_key)
);

WITH candidate_links AS (
  SELECT source.record_key AS source_key,
         target.record_key AS target_key,
         source.protocol_number AS source_protocol,
         target.protocol_number AS target_protocol
  FROM public.osintel_trial_entries source
  JOIN public.osintel_trial_entries target
    ON target.disease_code = source.disease_code
   AND target.registry_id = NULLIF(source.payload->>'other', '')
   AND target.source_id <> source.source_id
  WHERE NULLIF(source.payload->>'other', '') IS NOT NULL
), normalized_links AS (
  SELECT DISTINCT LEAST(source_key, target_key) AS left_key,
         GREATEST(source_key, target_key) AS right_key,
         CASE WHEN source_protocol IS NOT NULL AND source_protocol = target_protocol
              THEN 'same_protocol' ELSE 'explicit_cross_reference' END AS relation_type,
         CASE WHEN source_protocol IS NOT NULL AND source_protocol = target_protocol
              THEN 'registry cross-reference and matching protocol number'
              ELSE 'registry cross-reference in source payload' END AS evidence_basis
  FROM candidate_links
  WHERE source_key <> target_key
)
INSERT INTO public.osintel_trial_registry_links (left_record_key, right_record_key, relation_type, evidence_basis)
SELECT left_key, right_key, relation_type, evidence_basis FROM normalized_links
ON CONFLICT (left_record_key, right_record_key) DO NOTHING;

CREATE INDEX IF NOT EXISTS osintel_trial_links_left_idx
  ON public.osintel_trial_registry_links (left_record_key);
CREATE INDEX IF NOT EXISTS osintel_trial_links_right_idx
  ON public.osintel_trial_registry_links (right_record_key);

CREATE TABLE IF NOT EXISTS public.osintel_resource_centers (
  center_id text PRIMARY KEY,
  name text NOT NULL,
  country_code text,
  country_name text,
  city_name text,
  latitude double precision,
  longitude double precision,
  specialties text[] NOT NULL DEFAULT '{}',
  lead_doctors text[] NOT NULL DEFAULT '{}',
  center_type text NOT NULL CHECK (center_type IN ('clinical_center', 'research_hub', 'patient_guide')),
  category text NOT NULL CHECK (category IN ('treatment', 'complication', 'psychology', 'nutrition')),
  description text NOT NULL DEFAULT '',
  source_urls text[] NOT NULL DEFAULT '{}',
  verification_status text NOT NULL DEFAULT 'needs_review'
    CHECK (verification_status IN ('needs_review', 'verified', 'rejected')),
  public_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((latitude IS NULL AND longitude IS NULL) OR (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180))
);
CREATE INDEX IF NOT EXISTS osintel_resource_centers_location_idx
  ON public.osintel_resource_centers (country_code, city_name);
CREATE INDEX IF NOT EXISTS osintel_resource_centers_specialties_gin_idx
  ON public.osintel_resource_centers USING gin (specialties);

GRANT SELECT ON public.osintel_trial_registry_links, public.osintel_resource_centers TO anon, authenticated;
GRANT ALL ON public.osintel_trial_registry_links, public.osintel_resource_centers TO service_role;
ALTER TABLE public.osintel_trial_registry_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.osintel_resource_centers ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'osintel_trial_registry_links' AND policyname = 'osintel_trial_links_public_read') THEN
    CREATE POLICY osintel_trial_links_public_read ON public.osintel_trial_registry_links
      FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'osintel_resource_centers' AND policyname = 'osintel_resource_centers_public_read') THEN
    CREATE POLICY osintel_resource_centers_public_read ON public.osintel_resource_centers
      FOR SELECT TO anon, authenticated USING (true);
  END IF;
END $$;

INSERT INTO public.osintel_schema_migrations (version, name)
VALUES ('20261226050000', 'trial_card_contract')
ON CONFLICT (version) DO NOTHING;
