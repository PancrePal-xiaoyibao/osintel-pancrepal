import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTrialSeed, toCsv } from '../scripts/prepare-cloudbase-trial-seed.mjs';

test('six-disease baseline preserves all disease-specific registry rows', async () => {
  const seed = await loadTrialSeed();
  assert.deepEqual(seed.counts, {
    pancreatic: 1175,
    lung: 3119,
    ovarian: 940,
    breast: 3316,
    biliary: 444,
    gastric: 924,
  });
  assert.equal(seed.records.length, 9918);
  assert.equal(seed.uniqueSourceRegistryKeys, 8250);
  assert.equal(new Set(seed.records.map((record) => record.record_key)).size, 9918);
  assert.ok(seed.records.every((record) => record.source_url && record.payload.id === record.registry_id));
});

test('CSV export quotes JSON payload and embedded delimiters', () => {
  const csv = toCsv([{
    record_key: 'lung:NCT:NCT123',
    disease_code: 'lung',
    source_id: 'NCT',
    registry_id: 'NCT123',
    title: 'Study, with "quotes"',
    status: 'Recruiting',
    phase: null,
    first_registered_on: null,
    source_url: 'https://clinicaltrials.gov/study/NCT123',
    snapshot_date: '2026-12-21',
    content_hash: 'a'.repeat(64),
    payload: { title: 'Study, with "quotes"' },
  }]);
  assert.match(csv, /"Study, with ""quotes"""/);
  assert.equal(csv.split('\n').length, 3);
  const line = csv.split('\n')[1];
  const cells = [];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"' && quoted && line[index + 1] === '"') {
      cell += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === ',' && !quoted) {
      cells.push(cell);
      cell = '';
    } else {
      cell += char;
    }
  }
  cells.push(cell);
  assert.equal(cells.length, 12);
  assert.deepEqual(JSON.parse(cells[11]), { title: 'Study, with "quotes"' });
});
