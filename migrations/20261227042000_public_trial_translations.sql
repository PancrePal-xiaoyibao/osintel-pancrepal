-- Public trial titles only. A changed source title automatically invalidates its cached translation.
CREATE TABLE public.osintel_trial_translations (
  title_hash text PRIMARY KEY CHECK (length(title_hash) = 64),
  original_title text NOT NULL,
  title_zh text,
  model text NOT NULL CHECK (model = 'glm-4.7-flash'),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.osintel_trial_translations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.osintel_trial_translations FROM anon, authenticated;
GRANT ALL ON public.osintel_trial_translations TO service_role;
GRANT SELECT ON public.osintel_trial_translations TO anon, authenticated;
CREATE POLICY osintel_translated_titles_read ON public.osintel_trial_translations
  FOR SELECT TO anon, authenticated USING (title_zh IS NOT NULL);

CREATE VIEW public.v1_trial_titles_zh WITH (security_invoker=true) AS
SELECT t.record_key, t.title, z.title_zh
FROM public.osintel_trial_entries t
JOIN public.osintel_trial_translations z ON z.original_title = t.title
WHERE z.title_zh IS NOT NULL;
GRANT SELECT ON public.v1_trial_titles_zh TO anon, authenticated, service_role;

CREATE VIEW public.v1_trial_translation_queue WITH (security_invoker=true) AS
SELECT t.title,encode(sha256(convert_to(t.title,'UTF8')), 'hex') AS title_hash,
  bool_or(t.disease_code='pancreatic') AS pancreatic, max(t.snapshot_date) AS snapshot_date
FROM public.osintel_trial_entries t
LEFT JOIN public.osintel_trial_translations z ON z.original_title=t.title
WHERE t.source_id='NCT' AND length(t.title) BETWEEN 8 AND 1000 AND t.title ~ '[a-zA-Z]{4}'
  AND t.title !~ '[一-鿿]' AND z.title_zh IS NULL
  AND (z.updated_at IS NULL OR z.updated_at < now() - interval '1 day')
GROUP BY t.title;
REVOKE ALL ON public.v1_trial_translation_queue FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.v1_trial_translation_queue TO service_role;
