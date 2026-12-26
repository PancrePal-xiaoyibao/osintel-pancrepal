import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const snapshotDir = path.join(root, 'data/trials/snapshots/2026-12-21');
const diseaseFiles = [
  ['pancreatic', 'pancreatic.json'],
  ['lung', 'lung.json'],
  ['ovarian', 'ovarian.json'],
  ['breast', 'breast.json'],
  ['biliary', 'biliary.json'],
  ['gastric', 'gastric.json'],
];
const snapshotDate = '2026-12-21';
const columns = [
  'record_key', 'disease_code', 'source_id', 'registry_id', 'title', 'status',
  'phase', 'first_registered_on', 'source_url', 'snapshot_date', 'content_hash', 'payload',
];

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function csvCell(value) {
  if (value === undefined || value === null) return '';
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export async function loadTrialSeed() {
  const records = [];
  const counts = {};
  const sourceRegistryKeys = new Set();
  const diseaseRecordKeys = new Set();

  for (const [diseaseCode, fileName] of diseaseFiles) {
    const rows = JSON.parse(await readFile(path.join(snapshotDir, fileName), 'utf8'));
    if (!Array.isArray(rows)) throw new Error(`${fileName} must contain a JSON array`);
    counts[diseaseCode] = rows.length;
    for (const row of rows) {
      if (!row || typeof row.id !== 'string' || !row.id.trim()) {
        throw new Error(`${fileName} contains a row without a registry id`);
      }
      if (!['NCT', 'CDE', 'ChiCTR'].includes(row.src)) {
        throw new Error(`${fileName} contains unsupported source ${String(row.src)}`);
      }
      if (typeof row.title !== 'string' || typeof row.url !== 'string') {
        throw new Error(`${fileName} contains a row without title or source URL`);
      }

      const registryId = row.id.trim();
      const recordKey = `${diseaseCode}:${row.src}:${registryId}`;
      if (diseaseRecordKeys.has(recordKey)) throw new Error(`Duplicate disease record key: ${recordKey}`);
      diseaseRecordKeys.add(recordKey);
      sourceRegistryKeys.add(`${row.src}:${registryId}`);
      const payload = JSON.stringify(row);
      records.push({
        record_key: recordKey,
        disease_code: diseaseCode,
        source_id: row.src,
        registry_id: registryId,
        title: row.title,
        status: row.status ?? null,
        phase: row.phase ?? null,
        first_registered_on: row.first ?? null,
        source_url: row.url,
        snapshot_date: snapshotDate,
        content_hash: sha256(payload),
        payload: row,
      });
    }
  }

  return { records, counts, uniqueSourceRegistryKeys: sourceRegistryKeys.size };
}

export function toCsv(records) {
  return [
    columns.join(','),
    ...records.map((record) => columns.map((column) => csvCell(record[column])).join(',')),
  ].join('\n') + '\n';
}

async function main() {
  const { records, counts, uniqueSourceRegistryKeys } = await loadTrialSeed();
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  if (total !== 9918 || uniqueSourceRegistryKeys !== 8250) {
    throw new Error(`Snapshot count mismatch: rows=${total}, distinct registry keys=${uniqueSourceRegistryKeys}`);
  }
  const outputIndex = process.argv.indexOf('--out');
  const output = outputIndex >= 0
    ? path.resolve(process.argv[outputIndex + 1])
    : path.join(os.tmpdir(), 'osintel-trials-2026-12-21.csv');
  if (!process.argv.includes('--dry-run')) {
    await mkdir(path.dirname(output), { recursive: true, mode: 0o700 });
    await writeFile(output, toCsv(records), { encoding: 'utf8', mode: 0o600 });
  }
  process.stdout.write(`${JSON.stringify({
    snapshotDate,
    diseaseCounts: counts,
    rows: total,
    uniqueSourceRegistryKeys,
    output: process.argv.includes('--dry-run') ? null : output,
  })}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : 'Seed preparation failed'}\n`);
    process.exitCode = 1;
  });
}
