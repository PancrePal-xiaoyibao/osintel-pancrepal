const BATCH_SIZE = 100;

export async function createCloudBaseRdbClient(config = {}) {
  const envId = config.envId || process.env.CLOUDBASE_ENV_ID || process.env.VITE_CLOUDBASE_ENV_ID;
  const region = config.region || process.env.CLOUDBASE_REGION || process.env.VITE_CLOUDBASE_REGION || 'ap-shanghai';
  const accessKey = config.accessKey || process.env.CLOUDBASE_SERVICE_KEY || process.env.CLOUDBASE_ACCESS_KEY || process.env.VITE_CLOUDBASE_ACCESS_KEY;

  if (!envId || !accessKey) {
    throw new Error('Missing CLOUDBASE_ENV_ID or CLOUDBASE_SERVICE_KEY/CLOUDBASE_ACCESS_KEY for database write');
  }

  const { default: cloudbase } = await import('@cloudbase/js-sdk');
  const app = cloudbase.init({ env: envId, region, accessKey });

  const adminEmail = config.adminEmail || process.env.CLOUDBASE_ADMIN_EMAIL;
  const adminPassword = config.adminPassword || process.env.CLOUDBASE_ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    const auth = app.auth();
    const { error } = await auth.signInWithPassword({ email: adminEmail, password: adminPassword });
    if (error) {
      throw new Error(`CloudBase admin sign-in failed: ${error.message || String(error)}`);
    }
  }

  return app.rdb();
}

function toEntryRow(record, nowIso) {
  return {
    record_key: record.record_key,
    disease_code: record.disease_code,
    source_id: record.source_id,
    registry_id: record.registry_id,
    title: record.title,
    status: record.status,
    phase: record.phase,
    first_registered_on: record.first_registered_on,
    source_url: record.source_url,
    snapshot_date: record.snapshot_date,
    content_hash: record.content_hash,
    indications: record.indications || [],
    sponsor: record.sponsor || null,
    countries: record.countries || [],
    has_china_site: Boolean(record.has_china_site),
    china_site_summary: record.china_site_summary || null,
    protocol_number: record.protocol_number || null,
    subtype: record.subtype || null,
    modalities: record.modalities || [],
    topic_keywords: record.topic_keywords || [],
    interventions: record.interventions || [],
    study_type: record.study_type || null,
    date_type: record.date_type || null,
    display_date: record.display_date || null,
    first_public_or_registered_on: record.first_public_or_registered_on || null,
    inclusion_basis: record.inclusion_basis || null,
    payload: record.payload,
    updated_at: nowIso,
  };
}

export async function writeSyncResultsToDb({
  db,
  changedRecords,
  channelTelemetry,
  triggerKind = 'schedule',
  startedAt,
  finishedAt,
  dryRun = false,
}) {
  const nowIso = finishedAt || new Date().toISOString();
  const entryRows = changedRecords.map((record) => toEntryRow(record, nowIso));
  const historyRows = changedRecords.map((record) => ({
    record_key: record.record_key,
    content_hash: record.content_hash,
    observed_at: nowIso,
    payload: record.payload,
  }));

  if (dryRun) {
    return {
      written: false,
      dryRun: true,
      plannedEntriesUpsert: entryRows.length,
      plannedHistoryUpsert: historyRows.length,
      plannedSourceUpdates: channelTelemetry.length,
      plannedSyncRuns: channelTelemetry.length,
    };
  }

  if (!db) {
    throw new Error('Database client is required when dryRun is false');
  }

  let entriesUpserted = 0;
  for (let i = 0; i < entryRows.length; i += BATCH_SIZE) {
    const batch = entryRows.slice(i, i + BATCH_SIZE);
    const { error } = await db
      .from('osintel_trial_entries')
      .upsert(batch, { onConflict: 'record_key' });
    if (error) {
      throw new Error(`osintel_trial_entries upsert failed: ${error.message || JSON.stringify(error)}`);
    }
    entriesUpserted += batch.length;
  }

  let historyUpserted = 0;
  for (let i = 0; i < historyRows.length; i += BATCH_SIZE) {
    const batch = historyRows.slice(i, i + BATCH_SIZE);
    const { error } = await db
      .from('osintel_trial_history')
      .upsert(batch, { onConflict: 'record_key,content_hash', ignoreDuplicates: true });
    if (error) {
      throw new Error(`osintel_trial_history upsert failed: ${error.message || JSON.stringify(error)}`);
    }
    historyUpserted += batch.length;
  }

  let sourcesUpdated = 0;
  let syncRunsInserted = 0;
  for (const ch of channelTelemetry) {
    const sourcePatch = {
      freshness_status: ch.freshnessStatus,
      last_attempt_at: nowIso,
      last_error_code: ch.errorCode || null,
      updated_at: nowIso,
    };
    if (ch.freshnessStatus === 'fresh') {
      sourcePatch.last_success_at = nowIso;
      if (ch.cursorDate) sourcePatch.cursor = { cursorDate: ch.cursorDate };
    }
    const { error: srcError } = await db
      .from('osintel_data_sources')
      .update(sourcePatch)
      .eq('source_key', ch.sourceKey);
    if (srcError) {
      throw new Error(`osintel_data_sources update (${ch.sourceKey}) failed: ${srcError.message || JSON.stringify(srcError)}`);
    }
    sourcesUpdated += 1;

    const { error: runError } = await db.from('osintel_sync_runs').insert({
      source_key: ch.sourceKey,
      dataset_kind: 'trial',
      trigger_kind: triggerKind,
      status: ch.runStatus,
      records_seen: ch.recordsSeen,
      records_changed: ch.recordsChanged,
      error_code: ch.errorCode || null,
      started_at: startedAt || nowIso,
      finished_at: nowIso,
    });
    if (runError) {
      throw new Error(`osintel_sync_runs insert (${ch.sourceKey}) failed: ${runError.message || JSON.stringify(runError)}`);
    }
    syncRunsInserted += 1;
  }

  return {
    written: true,
    dryRun: false,
    entriesUpserted,
    historyUpserted,
    sourcesUpdated,
    syncRunsInserted,
  };
}
