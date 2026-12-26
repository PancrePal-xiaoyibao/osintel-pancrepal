import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CHANNEL_REGISTRY,
  DISEASE_CONFIG,
  canonicalHash,
  mergeDiseaseSnapshot,
  normalizeCtgovStudy,
  normalizeIctrpRecord,
  parseCdeSearchHtml,
  parseChictrSearchHtml,
  toDeltaCsv,
} from './trials-adapters/index.mjs';
import { createCloudBaseRdbClient, writeSyncResultsToDb } from './trials-db-writer.mjs';

export {
  CHANNEL_REGISTRY,
  DISEASE_CONFIG,
  canonicalHash,
  mergeDiseaseSnapshot,
  normalizeCtgovStudy,
  normalizeIctrpRecord,
  parseCdeSearchHtml,
  parseChictrSearchHtml,
  toDeltaCsv,
};

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const snapshotsRoot = path.join(root, 'data/trials/snapshots');
const defaultStatePath = path.join(root, 'data/trials/sync-state.json');
const therapyEvidencePath = path.join(root, 'src/lib/therapyEvidence.ts');

export async function findLatestSnapshotDir(baseDir = snapshotsRoot) {
  const entries = await readdir(baseDir, { withFileTypes: true });
  const dirs = entries
    .filter((entry) => entry.isDirectory() && /^\d{4}-\d{2}-\d{2}$/.test(entry.name))
    .map((entry) => entry.name)
    .sort();
  if (!dirs.length) throw new Error(`No dated snapshot directory found under ${baseDir}`);
  const latest = dirs[dirs.length - 1];
  return { date: latest, dir: path.join(baseDir, latest) };
}

export async function extractTrackedTherapyNctIds(filePath = therapyEvidencePath) {
  try {
    const source = await readFile(filePath, 'utf8');
    const matches = source.match(/NCT\d{8}/gi) || [];
    return [...new Set(matches.map((id) => id.toUpperCase()))].sort();
  } catch {
    return [];
  }
}

function parseArgs(argv) {
  const args = {
    dryRun: argv.includes('--dry-run'),
    writeDb: argv.includes('--write-db'),
    writeFiles: !argv.includes('--no-files'),
    triggerKind: 'manual',
    lookbackDays: 14,
    maxPages: 5,
    diseases: Object.keys(DISEASE_CONFIG),
    channels: Object.values(CHANNEL_REGISTRY)
      .filter((ch) => ch.defaultEnabled)
      .map((ch) => ch.sourceKey),
    fixture: null,
    snapshotDir: null,
    outDir: null,
    statePath: defaultStatePath,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    if (flag === '--lookback-days' && argv[i + 1]) args.lookbackDays = Math.max(1, Number(argv[i + 1]) || 14);
    if (flag === '--max-pages' && argv[i + 1]) args.maxPages = Math.max(1, Number(argv[i + 1]) || 5);
    if (flag === '--trigger' && argv[i + 1]) args.triggerKind = argv[i + 1];
    if (flag === '--diseases' && argv[i + 1]) {
      args.diseases = argv[i + 1].split(',').map((d) => d.trim()).filter((d) => d in DISEASE_CONFIG);
    }
    if (flag === '--channels' && argv[i + 1]) {
      args.channels = argv[i + 1].split(',').map((c) => c.trim()).filter((c) => c in CHANNEL_REGISTRY);
    }
    if (flag === '--fixture' && argv[i + 1]) args.fixture = path.resolve(argv[i + 1]);
    if (flag === '--snapshot-dir' && argv[i + 1]) args.snapshotDir = path.resolve(argv[i + 1]);
    if (flag === '--out-dir' && argv[i + 1]) args.outDir = path.resolve(argv[i + 1]);
    if (flag === '--state-path' && argv[i + 1]) args.statePath = path.resolve(argv[i + 1]);
  }
  return args;
}

async function writeAtomic(filePath, content) {
  await mkdir(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  await writeFile(tmpPath, content, 'utf8');
  await rename(tmpPath, filePath);
}

export async function runIncrementalSync(options = {}) {
  const now = options.now instanceof Date ? options.now : new Date();
  const startedAt = now.toISOString();
  const today = now.toISOString().slice(0, 10);
  const latest = options.snapshotDir
    ? { date: path.basename(options.snapshotDir), dir: options.snapshotDir }
    : await findLatestSnapshotDir();

  let prevState = null;
  try {
    prevState = JSON.parse(await readFile(options.statePath || defaultStatePath, 'utf8'));
  } catch {
    prevState = null;
  }

  const lookbackDate = new Date(now.getTime() - (options.lookbackDays || 14) * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const sinceDate =
    prevState?.sources?.ctgov_v2?.cursorDate ||
    prevState?.sources?.clinicaltrials_gov?.cursorDate ||
    lookbackDate;

  let fixtureByDisease = null;
  if (options.fixture) {
    fixtureByDisease = JSON.parse(await readFile(options.fixture, 'utf8'));
  }

  const trackedNctIds = await extractTrackedTherapyNctIds();
  const targetDiseases = options.diseases?.length ? options.diseases : Object.keys(DISEASE_CONFIG);
  const targetChannels = options.channels?.length
    ? options.channels.filter((c) => c in CHANNEL_REGISTRY)
    : Object.values(CHANNEL_REGISTRY)
        .filter((ch) => ch.defaultEnabled)
        .map((ch) => ch.sourceKey);

  const diseaseReports = [];
  const allChangedRecords = [];
  const allStatusChanges = [];
  const mergedByDisease = {};
  const errors = [];

  const channelStats = new Map();
  for (const chKey of targetChannels) {
    channelStats.set(chKey, {
      sourceKey: chKey,
      sourceId: CHANNEL_REGISTRY[chKey].sourceId,
      recordsSeen: 0,
      recordsChanged: 0,
      errors: [],
      skippedReasons: [],
      cursorDate: today,
    });
  }

  for (const diseaseCode of Object.keys(DISEASE_CONFIG)) {
    const fileName = DISEASE_CONFIG[diseaseCode].file;
    const baselineRows = JSON.parse(await readFile(path.join(latest.dir, fileName), 'utf8'));
    if (!targetDiseases.includes(diseaseCode)) {
      mergedByDisease[diseaseCode] = baselineRows;
      continue;
    }

    let incomingRows = [];
    if (fixtureByDisease) {
      const rawList = Array.isArray(fixtureByDisease[diseaseCode]) ? fixtureByDisease[diseaseCode] : [];
      incomingRows = rawList
        .map((item) => {
          if (item?.protocolSection) return normalizeCtgovStudy(item, diseaseCode);
          if (item?.trial_id || item?.TrialID) return normalizeIctrpRecord(item, diseaseCode);
          return item;
        })
        .filter(Boolean);
      const primaryStats = channelStats.get('ctgov_v2') || [...channelStats.values()][0];
      if (primaryStats) primaryStats.recordsSeen += incomingRows.length;
    } else {
      for (const chKey of targetChannels) {
        const adapter = CHANNEL_REGISTRY[chKey];
        const stat = channelStats.get(chKey);
        try {
          const res = await adapter.fetch({
            diseaseCode,
            sinceDate: prevState?.sources?.[chKey]?.cursorDate || (adapter === CHANNEL_REGISTRY.ctgov_v2 ? sinceDate : lookbackDate),
            maxPages: options.maxPages || 5,
            trackedNctIds: diseaseCode === 'pancreatic' ? trackedNctIds : [],
          });
          if (res.skippedReason) stat.skippedReasons.push(res.skippedReason);
          const fetched = Array.isArray(res.rows) ? res.rows : [];
          // Domestic searches list existing trials too. An empty first page cannot prove freshness.
          if (['cde_cn', 'chictr_cn'].includes(chKey) && !fetched.length) {
            throw Object.assign(new Error('No registry records parsed from domestic search.'), {
              code: 'EMPTY_REGISTRY_PAGE',
            });
          }
          stat.recordsSeen += fetched.length;
          incomingRows.push(...fetched);
        } catch (error) {
          const code = error?.code || 'FETCH_ERROR';
          const message = error instanceof Error ? error.message : String(error);
          stat.errors.push({ diseaseCode, code, message });
          errors.push({ diseaseCode, source: chKey, code, message });
        }
      }
    }

    const merged = mergeDiseaseSnapshot({
      diseaseCode,
      baselineRows,
      incomingRows,
      snapshotDate: today,
    });
    mergedByDisease[diseaseCode] = merged.mergedRows;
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
    const untouchedDomesticInFixture =
      Boolean(fixtureByDisease) &&
      stat.recordsSeen === 0 &&
      (stat.sourceKey === 'cde_cn' || stat.sourceKey === 'chictr_cn');
    const freshnessStatus = untouchedDomesticInFixture
      ? 'stale_domestic_cached'
      : allFailed || hasErrors
        ? 'stale'
        : 'fresh';
    const runStatus = allFailed ? 'failed' : hasErrors ? 'partial' : 'success';
    return {
      sourceKey: stat.sourceKey,
      sourceId: stat.sourceId,
      recordsSeen: stat.recordsSeen,
      recordsChanged: stat.recordsChanged,
      freshnessStatus,
      runStatus,
      cursorDate: freshnessStatus === 'fresh' && Object.keys(DISEASE_CONFIG).every(code => targetDiseases.includes(code))
        ? today
        : prevState?.sources?.[stat.sourceKey]?.cursorDate || latest.date,
      errorCode: stat.errors[0]?.code || null,
      skippedReason: stat.skippedReasons[0] || null,
    };
  });

  const totalChanged = allChangedRecords.length;
  const anyChannelSucceeded = channelTelemetry.some((c) => c.runStatus === 'success');
  const runStatus =
    errors.length === 0 ? 'success' : anyChannelSucceeded ? 'partial' : 'failed';
  const outDir = options.outDir || path.join(snapshotsRoot, today);
  const finishedAt = new Date().toISOString();

  const sourcesSummary = { ...prevState?.sources };
  for (const ch of channelTelemetry) {
    sourcesSummary[ch.sourceKey] = {
      status: ch.freshnessStatus,
      cursorDate: ch.cursorDate,
      recordsSeen: ch.recordsSeen,
      recordsChanged: ch.recordsChanged,
      errorCode: ch.errorCode,
      lastSuccessAt:
        ch.freshnessStatus === 'fresh'
          ? finishedAt
          : prevState?.sources?.[ch.sourceKey]?.lastSuccessAt || null,
    };
  }
  if (!sourcesSummary.cde_cn) {
    sourcesSummary.cde_cn = {
      status: 'stale_domestic_cached',
      note: 'Not selected in this run; baseline CDE records preserved.',
    };
  }
  if (!sourcesSummary.chictr_cn) {
    sourcesSummary.chictr_cn = {
      status: 'stale_domestic_cached',
      note: 'Not selected in this run; baseline ChiCTR records preserved.',
    };
  }
  // Backward-compatible alias
  sourcesSummary.cde_china = sourcesSummary.cde_cn;
  sourcesSummary.chictr_china = sourcesSummary.chictr_cn;

  const nextState = {
    schemaVersion: 2,
    lastRunAt: finishedAt,
    runStatus,
    dryRun: Boolean(options.dryRun),
    baselineSnapshotDate: latest.date,
    lastKnownGoodSnapshotDate:
      runStatus === 'failed'
        ? latest.date
        : totalChanged > 0 && !options.dryRun
          ? today
          : latest.date,
    trackedTherapyNctCount: trackedNctIds.length,
    sources: sourcesSummary,
    totals: {
      rows: Object.values(mergedByDisease).reduce((sum, list) => sum + list.length, 0),
      added: diseaseReports.reduce((sum, r) => sum + r.added, 0),
      updated: diseaseReports.reduce((sum, r) => sum + r.updated, 0),
      statusChanges: allStatusChanges.length,
    },
    errors: errors.map(({ diseaseCode, source, code }) => ({ diseaseCode, source, code })),
  };

  let dbWriteSummary = null;
  if (options.writeDb) {
    const db = options.db || (options.dryRun ? null : await createCloudBaseRdbClient(options.dbConfig));
    dbWriteSummary = await writeSyncResultsToDb({
      db,
      changedRecords: allChangedRecords,
      channelTelemetry,
      triggerKind: options.triggerKind || 'schedule',
      startedAt,
      finishedAt,
      dryRun: Boolean(options.dryRun),
    });
  }

  if (!options.dryRun && options.writeFiles !== false && runStatus !== 'failed') {
    if (totalChanged > 0) {
      for (const [diseaseCode, rows] of Object.entries(mergedByDisease)) {
        const targetFile = path.join(outDir, DISEASE_CONFIG[diseaseCode].file);
        await writeAtomic(targetFile, `${JSON.stringify(rows, null, 2)}\n`);
      }
      await writeAtomic(path.join(outDir, 'delta-upsert.csv'), toDeltaCsv(allChangedRecords));
    }
    await writeAtomic(options.statePath || defaultStatePath, `${JSON.stringify(nextState, null, 2)}\n`);
  }

  return {
    runStatus,
    dryRun: Boolean(options.dryRun),
    sinceDate,
    snapshotDate: today,
    baselineSnapshotDate: latest.date,
    trackedTherapyNctCount: trackedNctIds.length,
    channels: channelTelemetry,
    diseaseReports,
    statusChanges: allStatusChanges,
    changedCount: totalChanged,
    dbWrite: dbWriteSummary,
    errors,
    state: nextState,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const report = await runIncrementalSync(args);
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  if (report.runStatus === 'failed') {
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : 'Incremental trial sync failed'}\n`);
    process.exitCode = 1;
  });
}
