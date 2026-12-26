-- CloudBase PostgreSQL migration: OSIntel public datasets and consent-gated user data.
-- Apply only to the empty public schema verified in environment adequate-crane-d9g1u83s670d801d0.
-- This environment's auth.users.id is bigint; auth.uid() returns text and is cast for owner checks.
-- Rollback: remove the osintel_* tables in reverse FK order; this also deletes imported data.

CREATE TABLE public.osintel_schema_migrations (
  version text PRIMARY KEY,
  name text NOT NULL,
  applied_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.osintel_trial_entries (
  record_key text PRIMARY KEY,
  disease_code text NOT NULL CHECK (disease_code IN ('pancreatic', 'lung', 'ovarian', 'breast', 'biliary', 'gastric')),
  source_id text NOT NULL CHECK (source_id IN ('NCT', 'CDE', 'ChiCTR')),
  registry_id text NOT NULL,
  title text NOT NULL DEFAULT '',
  status text,
  phase text,
  first_registered_on text,
  source_url text,
  snapshot_date date NOT NULL,
  content_hash text NOT NULL CHECK (length(content_hash) = 64),
  payload jsonb NOT NULL,
  imported_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (disease_code, source_id, registry_id)
);
CREATE INDEX osintel_trial_entries_disease_idx ON public.osintel_trial_entries (disease_code, status);
CREATE INDEX osintel_trial_entries_registry_idx ON public.osintel_trial_entries (source_id, registry_id);
CREATE INDEX osintel_trial_entries_payload_gin_idx ON public.osintel_trial_entries USING gin (payload jsonb_path_ops);

CREATE TABLE public.osintel_trial_history (
  record_key text NOT NULL REFERENCES public.osintel_trial_entries(record_key) ON DELETE CASCADE,
  content_hash text NOT NULL CHECK (length(content_hash) = 64),
  observed_at timestamptz NOT NULL DEFAULT now(),
  payload jsonb NOT NULL,
  PRIMARY KEY (record_key, content_hash)
);

CREATE TABLE public.osintel_data_sources (
  source_key text PRIMARY KEY,
  dataset_kind text NOT NULL CHECK (dataset_kind IN ('trial', 'news', 'rss')),
  display_name text NOT NULL,
  endpoint_url text,
  enabled boolean NOT NULL DEFAULT true,
  check_interval_minutes integer CHECK (check_interval_minutes IS NULL OR check_interval_minutes > 0),
  cursor jsonb NOT NULL DEFAULT '{}'::jsonb,
  freshness_status text NOT NULL DEFAULT 'unknown' CHECK (freshness_status IN ('unknown', 'fresh', 'stale', 'error', 'disabled')),
  last_attempt_at timestamptz,
  last_success_at timestamptz,
  last_error_code text,
  public_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.osintel_rss_feeds (
  feed_id text PRIMARY KEY,
  source_key text NOT NULL REFERENCES public.osintel_data_sources(source_key),
  feed_url text NOT NULL UNIQUE,
  display_name text NOT NULL,
  category text NOT NULL DEFAULT 'news',
  poll_interval_minutes integer NOT NULL DEFAULT 720 CHECK (poll_interval_minutes > 0),
  enabled boolean NOT NULL DEFAULT true,
  last_checked_at timestamptz,
  etag text,
  last_modified text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.osintel_news_items (
  news_id text PRIMARY KEY,
  source_key text NOT NULL REFERENCES public.osintel_data_sources(source_key),
  feed_id text REFERENCES public.osintel_rss_feeds(feed_id),
  canonical_url text NOT NULL,
  title text NOT NULL,
  summary text,
  content_text text,
  language_code text,
  published_at timestamptz,
  content_hash text NOT NULL CHECK (length(content_hash) = 64),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  imported_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source_key, canonical_url)
);
CREATE INDEX osintel_news_published_idx ON public.osintel_news_items (published_at DESC);

CREATE TABLE public.osintel_sync_runs (
  run_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_key text NOT NULL REFERENCES public.osintel_data_sources(source_key),
  dataset_kind text NOT NULL CHECK (dataset_kind IN ('trial', 'news', 'rss')),
  trigger_kind text NOT NULL CHECK (trigger_kind IN ('manual', 'schedule', 'deploy')),
  status text NOT NULL CHECK (status IN ('running', 'success', 'partial', 'failed')),
  records_seen integer NOT NULL DEFAULT 0 CHECK (records_seen >= 0),
  records_changed integer NOT NULL DEFAULT 0 CHECK (records_changed >= 0),
  error_code text,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
CREATE INDEX osintel_sync_runs_source_idx ON public.osintel_sync_runs (source_key, started_at DESC);

-- CloudBase Authentication owns credentials and user registration in auth.users.
-- This table stores only app-specific roles; it contains no password or duplicated email.
CREATE TABLE public.osintel_user_roles (
  uid bigint PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'editor', 'admin')),
  created_by bigint,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.osintel_privacy_consents (
  consent_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_uid bigint NOT NULL DEFAULT auth.uid()::bigint,
  purpose text NOT NULL CHECK (purpose = 'chat_cloud_sync'),
  policy_version text NOT NULL,
  consented_at timestamptz NOT NULL DEFAULT now(),
  withdrawn_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX osintel_privacy_consents_owner_idx ON public.osintel_privacy_consents (owner_uid, purpose, consented_at DESC);

CREATE TABLE public.osintel_chat_conversations (
  conversation_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_uid bigint NOT NULL DEFAULT auth.uid()::bigint,
  consent_id uuid NOT NULL REFERENCES public.osintel_privacy_consents(consent_id),
  title text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX osintel_chat_conversations_owner_idx ON public.osintel_chat_conversations (owner_uid, updated_at DESC);

CREATE TABLE public.osintel_chat_messages (
  message_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.osintel_chat_conversations(conversation_id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX osintel_chat_messages_conversation_idx ON public.osintel_chat_messages (conversation_id, created_at);

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON public.osintel_trial_entries, public.osintel_trial_history, public.osintel_rss_feeds, public.osintel_news_items TO anon, authenticated;
GRANT ALL ON public.osintel_trial_entries, public.osintel_trial_history, public.osintel_data_sources, public.osintel_rss_feeds, public.osintel_news_items, public.osintel_sync_runs, public.osintel_user_roles, public.osintel_privacy_consents, public.osintel_chat_conversations, public.osintel_chat_messages, public.osintel_schema_migrations TO service_role;
GRANT SELECT ON public.osintel_user_roles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.osintel_privacy_consents TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.osintel_chat_conversations, public.osintel_chat_messages TO authenticated;

ALTER TABLE public.osintel_trial_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.osintel_trial_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.osintel_data_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.osintel_rss_feeds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.osintel_news_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.osintel_sync_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.osintel_user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.osintel_privacy_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.osintel_chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.osintel_chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY osintel_trials_public_read ON public.osintel_trial_entries FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY osintel_trial_history_public_read ON public.osintel_trial_history FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY osintel_rss_public_read ON public.osintel_rss_feeds FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY osintel_news_public_read ON public.osintel_news_items FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY osintel_user_roles_read_own ON public.osintel_user_roles FOR SELECT TO authenticated USING (uid = auth.uid()::bigint);

CREATE POLICY osintel_consents_read_own ON public.osintel_privacy_consents FOR SELECT TO authenticated USING (owner_uid = auth.uid()::bigint);
CREATE POLICY osintel_consents_insert_own ON public.osintel_privacy_consents FOR INSERT TO authenticated WITH CHECK (owner_uid = auth.uid()::bigint AND withdrawn_at IS NULL);
CREATE POLICY osintel_consents_update_own ON public.osintel_privacy_consents FOR UPDATE TO authenticated USING (owner_uid = auth.uid()::bigint) WITH CHECK (owner_uid = auth.uid()::bigint);

CREATE POLICY osintel_conversations_read_own ON public.osintel_chat_conversations FOR SELECT TO authenticated USING (owner_uid = auth.uid()::bigint);
CREATE POLICY osintel_conversations_insert_consented ON public.osintel_chat_conversations FOR INSERT TO authenticated WITH CHECK (
  owner_uid = auth.uid()::bigint AND EXISTS (
    SELECT 1 FROM public.osintel_privacy_consents c
    WHERE c.consent_id = public.osintel_chat_conversations.consent_id AND c.owner_uid = auth.uid()::bigint
      AND c.purpose = 'chat_cloud_sync' AND c.withdrawn_at IS NULL
  )
);
CREATE POLICY osintel_conversations_update_consented ON public.osintel_chat_conversations FOR UPDATE TO authenticated
  USING (owner_uid = auth.uid()::bigint)
  WITH CHECK (owner_uid = auth.uid()::bigint AND EXISTS (
    SELECT 1 FROM public.osintel_privacy_consents c
    WHERE c.consent_id = public.osintel_chat_conversations.consent_id AND c.owner_uid = auth.uid()::bigint
      AND c.purpose = 'chat_cloud_sync' AND c.withdrawn_at IS NULL
  ));
CREATE POLICY osintel_conversations_delete_own ON public.osintel_chat_conversations FOR DELETE TO authenticated USING (owner_uid = auth.uid()::bigint);

CREATE POLICY osintel_messages_read_own ON public.osintel_chat_messages FOR SELECT TO authenticated USING (EXISTS (
  SELECT 1 FROM public.osintel_chat_conversations c WHERE c.conversation_id = public.osintel_chat_messages.conversation_id AND c.owner_uid = auth.uid()::bigint
));
CREATE POLICY osintel_messages_insert_consented ON public.osintel_chat_messages FOR INSERT TO authenticated WITH CHECK (EXISTS (
  SELECT 1 FROM public.osintel_chat_conversations c
  JOIN public.osintel_privacy_consents p ON p.consent_id = c.consent_id
  WHERE c.conversation_id = public.osintel_chat_messages.conversation_id AND c.owner_uid = auth.uid()::bigint
    AND p.owner_uid = auth.uid()::bigint AND p.purpose = 'chat_cloud_sync' AND p.withdrawn_at IS NULL
));
CREATE POLICY osintel_messages_update_consented ON public.osintel_chat_messages FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.osintel_chat_conversations c WHERE c.conversation_id = public.osintel_chat_messages.conversation_id AND c.owner_uid = auth.uid()::bigint
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.osintel_chat_conversations c
    JOIN public.osintel_privacy_consents p ON p.consent_id = c.consent_id
    WHERE c.conversation_id = public.osintel_chat_messages.conversation_id AND c.owner_uid = auth.uid()::bigint
      AND p.owner_uid = auth.uid()::bigint AND p.purpose = 'chat_cloud_sync' AND p.withdrawn_at IS NULL
  ));
CREATE POLICY osintel_messages_delete_own ON public.osintel_chat_messages FOR DELETE TO authenticated USING (EXISTS (
  SELECT 1 FROM public.osintel_chat_conversations c WHERE c.conversation_id = public.osintel_chat_messages.conversation_id AND c.owner_uid = auth.uid()::bigint
));

INSERT INTO public.osintel_schema_migrations (version, name)
VALUES ('20261226032149', 'osintel_datasets')
ON CONFLICT (version) DO NOTHING;
