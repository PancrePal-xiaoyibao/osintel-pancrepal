export const RESOURCE_HIERARCHY = [
  'region',
  'country',
  'city',
  'treatment_center',
  'hospital_department'
] as const;

export const NEWS_REVIEW_STATUSES = [
  'pending',
  'needs_human_review',
  'approved',
  'rejected'
] as const;

export const NEWS_SEED_KINDS = [
  'feed_item',
  'seed_candidate',
  'intelligence_event',
  'source_metadata_only',
  'reject'
] as const;

export const SOURCE_BACKED_SCALE_METRIC_FIELDS = [
  'metric_key',
  'name',
  'value',
  'unit',
  'period',
  'scope',
  'definition',
  'source_urls',
  'source_type',
  'verification_status',
  'confidence'
] as const;

export const PUBLIC_SIGNAL_FIELDS = [
  'public_signal_heat',
  'wechat_activity_heat',
  'academic_activity_heat',
  'trial_activity_heat',
  'patient_discussion_heat'
] as const;

/** CloudBase tables present in migrations/20261226032149_osintel_datasets.sql. */
export const DEPLOYED_SCHEMA_TABLE_GROUPS = {
  clinical: [
    'osintel_trial_entries',
    'osintel_trial_history',
    'osintel_data_sources',
    'osintel_sync_runs'
  ],
  news: ['osintel_rss_feeds', 'osintel_news_items'],
  identityAndConsent: [
    'osintel_user_roles',
    'osintel_privacy_consents',
    'osintel_chat_conversations',
    'osintel_chat_messages'
  ],
  operations: ['osintel_schema_migrations']
} as const;

/** Design candidates only; these are not deployed and must not be treated as live tables. */
export const PROPOSED_SCHEMA_TABLES = [
  'osintel_trial_registry_links',
  'osintel_resource_centers',
  'osintel_manual_submissions'
] as const;

export type SchemaTableGroup = keyof typeof DEPLOYED_SCHEMA_TABLE_GROUPS;
export type SchemaTableName = (typeof DEPLOYED_SCHEMA_TABLE_GROUPS)[SchemaTableGroup][number];

export const ALL_SCHEMA_TABLES = [
  ...DEPLOYED_SCHEMA_TABLE_GROUPS.clinical,
  ...DEPLOYED_SCHEMA_TABLE_GROUPS.news,
  ...DEPLOYED_SCHEMA_TABLE_GROUPS.identityAndConsent,
  ...DEPLOYED_SCHEMA_TABLE_GROUPS.operations
] as const;

export function getAllSchemaTables(): readonly SchemaTableName[] {
  return ALL_SCHEMA_TABLES;
}

export function getTableGroupNames(): readonly SchemaTableGroup[] {
  return Object.keys(DEPLOYED_SCHEMA_TABLE_GROUPS) as SchemaTableGroup[];
}

