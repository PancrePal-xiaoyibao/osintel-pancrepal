import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BASELINE_GUIDELINES_SNAPSHOT,
  normalizeGuidelineLocale,
  loadGuidelinesSnapshot,
} from '../src/lib/guidelinesData.ts';
import {
  computeNextMonthlyCheckIso,
  isTrustedHost,
  extractVersionFromText,
  verifyGuidelineUrl,
  syncGuidelinesSnapshot,
} from '../scripts/sync-guidelines.mjs';

test('baseline and public snapshot include NCCN V4.2026 and 7 bilingual guidelines', () => {
  const fileSnapshot = JSON.parse(readFileSync('public/snapshots/guidelines.json', 'utf8'));
  assert.equal(fileSnapshot.guidelines.length, 7);
  assert.equal(fileSnapshot.schedule, 'monthly');

  const nccn = fileSnapshot.guidelines.find((g) => g.id === 'nccn');
  assert.ok(nccn, 'NCCN guideline should exist');
  assert.equal(nccn.latestVersion.zh, 'Version 4.2026');
  assert.equal(nccn.latestVersion.en, 'Version 4.2026');
  assert.ok(nccn.keyUpdates.zh.some((u) => u.includes('Daraxonrasib')));
  assert.ok(nccn.keyUpdates.en.some((u) => u.toLowerCase().includes('daraxonrasib')));

  for (const g of fileSnapshot.guidelines) {
    assert.ok(g.fullName.zh && g.fullName.en, `${g.id} must have bilingual fullName`);
    assert.ok(g.description.zh && g.description.en, `${g.id} must have bilingual description`);
    assert.ok(g.keyUpdates.zh.length > 0 && g.keyUpdates.en.length > 0, `${g.id} must have bilingual keyUpdates`);
    assert.ok(g.recommendedRegimens.length > 0, `${g.id} must have recommendedRegimens`);
  }
});

test('normalizeGuidelineLocale maps zh/en properly and loadGuidelinesSnapshot falls back safely', async () => {
  assert.equal(normalizeGuidelineLocale('zh-CN'), 'zh');
  assert.equal(normalizeGuidelineLocale('en-US'), 'en');
  assert.equal(normalizeGuidelineLocale(undefined), 'zh');

  const fallback = await loadGuidelinesSnapshot(async () => {
    throw new Error('offline');
  });
  assert.equal(fallback.guidelines.length, BASELINE_GUIDELINES_SNAPSHOT.guidelines.length);
});

test('trusted host validation and version regex extraction work accurately', () => {
  assert.equal(isTrustedHost('https://www.nccn.org/guidelines', ['nccn.org']), true);
  assert.equal(isTrustedHost('https://evil.example.com/nccn.org', ['nccn.org']), false);
  assert.equal(
    extractVersionFromText('Pancreatic Adenocarcinoma, Version 5.2027, NCCN', 'Version\\s+\\d+\\.20\\d{2}'),
    'Version 5.2027'
  );
  assert.equal(computeNextMonthlyCheckIso(new Date('2026-12-27T08:00:00Z')), '2027-01-01T03:15:00.000Z');
});

test('verifyGuidelineUrl follows trusted redirect and flags untrusted redirect or 404', async () => {
  const redirected = await verifyGuidelineUrl(
    'https://nccn.org/old',
    { trustedHosts: ['nccn.org'] },
    async () => ({
      ok: true,
      status: 200,
      url: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1455',
      headers: new Headers({ 'content-type': 'text/html' }),
      text: async () => '<title>NCCN Version 4.2026</title>',
    })
  );
  assert.equal(redirected.status, 'redirect');
  assert.equal(redirected.shouldUpdatePrimaryUrl, true);

  const broken = await verifyGuidelineUrl(
    'https://nccn.org/missing',
    { trustedHosts: ['nccn.org'] },
    async () => ({
      ok: false,
      status: 404,
      url: 'https://nccn.org/missing',
      headers: new Headers(),
    })
  );
  assert.equal(broken.status, 'unreachable');
  assert.equal(broken.httpStatus, 404);
});

test('syncGuidelinesSnapshot detects new PubMed edition and appends bilingual update note', async () => {
  const single = {
    schemaVersion: 2,
    updatedAt: '2026-12-27T08:00:00Z',
    schedule: 'monthly',
    guidelines: [structuredClone(BASELINE_GUIDELINES_SNAPSHOT.guidelines[0])],
  };

  const mockFetch = async (url) => {
    const str = String(url);
    if (str.includes('nccn.org')) {
      return {
        ok: true,
        status: 200,
        url: str,
        headers: new Headers({ 'content-type': 'text/html' }),
        text: async () => '<html>NCCN Pancreatic Adenocarcinoma Version 1.2027</html>',
      };
    }
    if (str.includes('esearch.fcgi')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ esearchresult: { idlist: ['99999999'] } }),
      };
    }
    if (str.includes('esummary.fcgi')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          result: {
            '99999999': {
              title: 'Pancreatic Adenocarcinoma, Version 1.2027, NCCN Clinical Practice Guidelines In Oncology.',
              pubdate: '2027 Feb',
            },
          },
        }),
      };
    }
    if (str.includes('open.bigmodel.cn')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  zh: '2027年2月监测到 NCCN 胰腺导管腺癌指南 Version 1.2027 索引更新。',
                  en: 'Detected newly indexed NCCN Pancreatic Adenocarcinoma Version 1.2027 in Feb 2027.',
                }),
              },
            },
          ],
        }),
      };
    }
    throw new Error(`Unexpected URL: ${str}`);
  };

  const { snapshot, summary } = await syncGuidelinesSnapshot(single, {
    fetcher: mockFetch,
    now: new Date('2027-02-01T03:15:00Z'),
    apiKey: 'test-key',
  });

  assert.equal(summary.ok, 1);
  assert.equal(summary.versionUpdates, 1);
  const nccn = snapshot.guidelines[0];
  assert.equal(nccn.latestVersion.zh, 'Version 1.2027');
  assert.equal(nccn.verification.latestPubmedId, '99999999');
  assert.equal(nccn.verification.versionChanged, true);
  assert.ok(nccn.keyUpdates.zh[0].includes('Version 1.2027'));
  assert.ok(nccn.keyUpdates.en[0].includes('Version 1.2027'));
  assert.ok(nccn.secondaryURLs.some((l) => l.url.includes('99999999')));
});
