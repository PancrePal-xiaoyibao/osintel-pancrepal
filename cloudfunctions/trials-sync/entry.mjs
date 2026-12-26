import {
  CHANNEL_REGISTRY,
  DISEASE_CONFIG,
  mergeDiseaseSnapshot,
} from '../../scripts/trials-adapters/index.mjs';
import {
  createCloudBaseRdbClient,
  writeSyncResultsToDb,
} from '../../scripts/trials-db-writer.mjs';

// Curated pancreatic cancer therapy NCT IDs kept fresh on every 12h cycle
const TRACKED_THERAPY_NCT_IDS = [
  'NCT06625320', 'NCT07621718', 'NCT07232875', 'NCT06500676', 'NCT07262567',
  'NCT07198321', 'NCT06922591', 'NCT02184195', 'NCT06057922', 'NCT07803783',
  'NCT07066098', 'NCT07415525', 'NCT05870319', 'NCT03874897', 'NCT04581473',
  'NCT03816163', 'NCT02628067', 'NCT05968326', 'NCT05726864', 'NCT04083235',
];

const READ_PAGE_SIZE = 1000;

async function loadBaselineByDiseaseFromDb(db, diseases) {
  const byDisease = Object.fromEntries(diseases.map((d) => [d, []]));
  for (let offset = 0; ; offset += READ_PAGE_SIZE) {
    const { data, error } = await db
      .from('osintel_trial_entries')
      .select('disease_code,payload')
      .order('record_key')
      .range(offset, offset + READ_PAGE_SIZE - 1);
    if (error) throw new Error(`Failed reading baseline from osintel_trial_entries: ${error.message || JSON.stringify(error)}`);
    const batch = Array.isArray(data) ? data : [];
    for (const row of batch) {
      if (row?.disease_code && byDisease[row.disease_code] && row?.payload) {
        byDisease[row.disease_code].push(row.payload);
      }
    }
    if (batch.length < READ_PAGE_SIZE) break;
  }
  return byDisease;
}

async function loadSourceCursors(db) {
  const cursors = {};
  const { data, error } = await db
    .from('osintel_data_sources')
    .select('source_key,cursor,enabled')
    .eq('dataset_kind', 'trial');
  if (!error && Array.isArray(data)) {
    for (const row of data) {
      cursors[row.source_key] = {
        cursorDate: row?.cursor?.cursorDate || null,
        enabled: row.enabled !== false,
      };
    }
  }
  return cursors;
}

export async function main(event = {}) {
  const startedAt = new Date();
  const today = startedAt.toISOString().slice(0, 10);
  const dryRun = Boolean(event?.dryRun);
  const triggerKind = event?.Type === 'Timer' ? 'schedule' : (event?.triggerKind || 'manual');
  const lookbackDays = Math.max(1, Number(event?.lookbackDays) || 14);
  const maxPages = Math.max(1, Number(event?.maxPages) || 3);
  const diseases = Array.isArray(event?.diseases) && event.diseases.length
    ? event.diseases.filter((d) => d in DISEASE_CONFIG)
    : Object.keys(DISEASE_CONFIG);

  const hasDbKey = Boolean(process.env.CLOUDBASE_SERVICE_KEY || process.env.CLOUDBASE_ACCESS_KEY || process.env.VITE_CLOUDBASE_ACCESS_KEY);
  let db = null;
  let sourceCursors = {};
  let baselineByDisease = Object.fromEntries(diseases.map((d) => [d, []]));
  if (hasDbKey || !dryRun) {
    db = await createCloudBaseRdbClient();
    sourceCursors = await loadSourceCursors(db);
    baselineByDisease = await loadBaselineByDiseaseFromDb(db, diseases);
  }

  const requestedChannels = Array.isArray(event?.channels) && event.channels.length
    ? event.channels.filter((c) => c in CHANNEL_REGISTRY)
    : Object.values(CHANNEL_REGISTRY)
        .filter((ch) => (sourceCursors[ch.sourceKey] ? sourceCursors[ch.sourceKey].enabled : ch.defaultEnabled))
        .map((ch) => ch.sourceKey);

  const fallbackSinceDate = new Date(startedAt.getTime() - lookbackDays * 86_400_000).toISOString().slice(0, 10);
  const channelStats = new Map(
    requestedChannels.map((chKey) => [
      chKey,
      {
        sourceKey: chKey,
        sourceId: CHANNEL_REGISTRY[chKey].sourceId,
        recordsSeen: 0,
        recordsChanged: 0,
        errors: [],
        skippedReasons: [],
      },
    ])
  );

  const allChangedRecords = [];
  const allStatusChanges = [];
  const diseaseReports = [];

  for (const diseaseCode of diseases) {
    const baselineRows = baselineByDisease[diseaseCode] || [];
    const incomingRows = [];

    for (const chKey of requestedChannels) {
      const adapter = CHANNEL_REGISTRY[chKey];
      const stat = channelStats.get(chKey);
      const sinceDate = sourceCursors[chKey]?.cursorDate || fallbackSinceDate;
      try {
        const res = await adapter.fetch({
          diseaseCode,
          sinceDate,
          maxPages,
          trackedNctIds: diseaseCode === 'pancreatic' ? TRACKED_THERAPY_NCT_IDS : [],
        });
        if (res.skippedReason) stat.skippedReasons.push(res.skippedReason);
        const fetched = Array.isArray(res.rows) ? res.rows : [];
        stat.recordsSeen += fetched.length;
        incomingRows.push(...fetched);
      } catch (error) {
        stat.errors.push({
          diseaseCode,
          code: error?.code || 'FETCH_ERROR',
          message: error instanceof Error ? error.message : String(error),
        });
      }
    }

    const merged = mergeDiseaseSnapshot({
      diseaseCode,
      baselineRows,
      incomingRows,
      snapshotDate: today,
    });
    diseaseReports.push(merged.stats);
    allChangedRecords.push(...merged.changedRecords);
    allStatusChanges.push(...merged.statusChanges);

    for (const rec of merged.changedRecords) {
      const owner = [...channelStats.values()].find((s) => s.sourceId === rec.source_id);
      if (owner) owner.recordsChanged += 1;
    }
  }

  const channelTelemetry = [...channelStats.values()].map((stat) => {
    const hasErrors = stat.errors.length > 0;
    const allFailed = hasErrors && stat.recordsSeen === 0;
    return {
      sourceKey: stat.sourceKey,
      sourceId: stat.sourceId,
      recordsSeen: stat.recordsSeen,
      recordsChanged: stat.recordsChanged,
      freshnessStatus: hasErrors ? 'stale' : 'fresh',
      runStatus: allFailed ? 'failed' : hasErrors ? 'partial' : 'success',
      cursorDate: !hasErrors ? today : (sourceCursors[stat.sourceKey]?.cursorDate || fallbackSinceDate),
      errorCode: stat.errors[0]?.code || null,
      skippedReason: stat.skippedReasons[0] || null,
    };
  });

  const finishedAt = new Date().toISOString();
  const dbWrite = await writeSyncResultsToDb({
    db,
    changedRecords: allChangedRecords,
    channelTelemetry,
    triggerKind,
    startedAt: startedAt.toISOString(),
    finishedAt,
    dryRun,
  });

  return {
    ok: channelTelemetry.some((c) => c.runStatus === 'success'),
    dryRun,
    triggerKind,
    snapshotDate: today,
    channels: channelTelemetry,
    diseaseReports,
    statusChangesCount: allStatusChanges.length,
    dbWrite,
  };
}
