import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, stat, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { therapies } from '../src/lib/therapyEvidence.ts';
import {
  cleanSiteSummary,
  matchNewsForTherapy,
  matchTrialsForTherapy,
} from '../src/lib/therapyTrialMatcher.ts';
import { loadTrialSeed } from '../scripts/prepare-cloudbase-trial-seed.mjs';
import {
  extractTrackedTherapyNctIds,
  mergeDiseaseSnapshot,
  normalizeCtgovStudy,
  runIncrementalSync,
} from '../scripts/sync-trials-incremental.mjs';

describe('therapy-to-trial and news linking', () => {
  it('cleans leading punctuation and hospital prefix noise from cnSites', () => {
    assert.equal(
      cleanSiteSummary('单位(医院)：、河南省肿瘤医院、北京协和医院'),
      '河南省肿瘤医院、北京协和医院'
    );
    assert.equal(cleanSiteSummary('、复旦大学附属肿瘤医院'), '复旦大学附属肿瘤医院');
  });

  it('matches curated therapies against the 9,918-row snapshot with pancreatic priority and clean combo scoping', async () => {
    const { records } = await loadTrialSeed();
    assert.equal(records.length, 9918);

    const rmc6236 = therapies.find((t) => t.name.includes('RMC-6236'));
    const rmcMatch = matchTrialsForTherapy(rmc6236, records);
    assert.ok(rmcMatch.pancreaticCount >= 10);
    assert.equal(rmcMatch.trials[0].row.disease_code, 'pancreatic');
    assert.ok(rmcMatch.recruitingCount >= 10);

    const vopCombo = therapies.find((t) => t.name.includes('Vopimetostat'));
    const vopMatch = matchTrialsForTherapy(vopCombo, records);
    assert.equal(vopMatch.trials[0].matchKind, 'direct_ref');
    assert.equal(vopMatch.trials[0].row.registry_id, 'NCT06922591');
    // Must not pull in Daraxonrasib monotherapy NCT06625320
    assert.equal(
      vopMatch.trials.some((t) => t.row.registry_id === 'NCT06625320'),
      false
    );

    const hrs = therapies.find((t) => t.name === 'HRS-4642');
    const hrsMatch = matchTrialsForTherapy(hrs, records);
    assert.ok(hrsMatch.pancreaticCount >= 5);
    assert.ok(hrsMatch.chinaCount >= 5);
  });

  it('matches related OSINT news items by NCT ID and drug name sorted newest first', () => {
    const rmc6236 = therapies.find((t) => t.name.includes('RMC-6236'));
    const feed = [
      {
        id: '1',
        title: 'Phase III update for RMC-6236 in metastatic PDAC',
        url: 'https://example.org/1',
        source: 'PubMed',
        publishedAt: '2026-12-20T00:00:00Z',
        country: 'US',
        category: 'drug',
        entities: ['KRAS'],
        importanceScore: 9.0,
        summary: 'Daraxonrasib survival update.',
        evidenceLevel: 'A',
      },
      {
        id: '2',
        title: 'Trial registration update',
        url: 'https://example.org/2',
        source: 'ClinicalTrials.gov',
        publishedAt: '2026-12-25T00:00:00Z',
        country: 'US',
        category: 'trial',
        entities: [],
        importanceScore: 8.5,
        summary: 'Enrollment milestone.',
        evidenceLevel: 'B',
        clinicalTrialId: 'NCT06625320',
      },
      {
        id: '3',
        title: 'Unrelated surgical nutrition study',
        url: 'https://example.org/3',
        source: 'PubMed',
        publishedAt: '2026-12-26T00:00:00Z',
        country: 'CN',
        category: 'nutrition',
        entities: ['Whipple'],
        importanceScore: 6.0,
        summary: 'Postoperative diet.',
        evidenceLevel: 'C',
      },
    ];
    const hits = matchNewsForTherapy(rmc6236, feed);
    assert.equal(hits.length, 2);
    assert.equal(hits[0].id, '2');
    assert.equal(hits[1].id, '1');
  });
});

describe('self-contained incremental trial sync', () => {
  it('extracts tracked therapy NCT IDs from src/lib/therapyEvidence.ts', async () => {
    const ids = await extractTrackedTherapyNctIds();
    assert.ok(ids.length >= 18);
    assert.ok(ids.includes('NCT06625320'));
    assert.ok(ids.includes('NCT07621718'));
    assert.ok(ids.includes('NCT07232875'));
  });

  it('normalizes ClinicalTrials.gov v2 study payload and tracks status transitions without dropping domestic rows', () => {
    const ctgovStudy = {
      protocolSection: {
        identificationModule: {
          nctId: 'NCT09999999',
          briefTitle: 'Phase II Study of Demo KRAS Inhibitor in PDAC',
          orgStudyIdInfo: { id: 'DEMO-001' },
        },
        statusModule: {
          overallStatus: 'RECRUITING',
          lastUpdatePostDateStruct: { date: '2026-12-26' },
          studyFirstPostDateStruct: { date: '2026-12-01' },
        },
        designModule: {
          studyType: 'INTERVENTIONAL',
          phases: ['PHASE2'],
        },
        conditionsModule: {
          conditions: ['Pancreatic Ductal Adenocarcinoma'],
          keywords: ['KRAS G12D'],
        },
        armsInterventionsModule: {
          interventions: [{ name: 'Demo-KRASi' }],
        },
        sponsorCollaboratorsModule: {
          leadSponsor: { name: 'Demo Oncology' },
        },
        contactsLocationsModule: {
          locations: [
            { country: 'China', facility: 'Ruijin Hospital' },
            { country: 'United States', facility: 'MD Anderson' },
          ],
        },
      },
    };

    const normalized = normalizeCtgovStudy(ctgovStudy, 'pancreatic');
    assert.equal(normalized.id, 'NCT09999999');
    assert.equal(normalized.status, '招募中');
    assert.equal(normalized.phase, 'II 期');
    assert.equal(normalized.cn, true);
    assert.equal(normalized.cnSites, 'Ruijin Hospital');

    const baseline = [
      {
        id: 'CTR20250001',
        src: 'CDE',
        title: '国内 CDE 试验基线记录',
        url: 'http://www.chinadrugtrials.org.cn/',
        status: '进行中',
        date: '2026-11-01',
        first: '2026-11-01',
      },
      {
        ...normalized,
        status: '尚未招募',
        date: '2026-12-01',
      },
    ];

    const merged = mergeDiseaseSnapshot({
      diseaseCode: 'pancreatic',
      baselineRows: baseline,
      incomingRows: [normalized],
      snapshotDate: '2026-12-26',
    });

    assert.equal(merged.mergedRows.length, 2);
    assert.equal(merged.stats.updated, 1);
    assert.equal(merged.stats.added, 0);
    assert.equal(merged.statusChanges.length, 1);
    assert.deepEqual(merged.statusChanges[0], {
      record_key: 'pancreatic:NCT:NCT09999999',
      registry_id: 'NCT09999999',
      source_id: 'NCT',
      from: '尚未招募',
      to: '招募中',
    });
    assert.ok(merged.mergedRows.some((r) => r.id === 'CTR20250001' && r.src === 'CDE'));
  });

  it('runs full dry-run without writing files, and writes atomic delta artifacts in write mode', async () => {
    const tmpRoot = await mkdtemp(path.join(os.tmpdir(), 'osintel-sync-test-'));
    try {
      const fixturePath = path.join(tmpRoot, 'fixture.json');
      const outDir = path.join(tmpRoot, 'out-snapshot');
      const statePath = path.join(tmpRoot, 'sync-state.json');

      await writeFile(
        fixturePath,
        JSON.stringify({
          pancreatic: [
            {
              protocolSection: {
                identificationModule: {
                  nctId: 'NCT09998888',
                  briefTitle: 'Fixture Pancreatic Trial',
                },
                statusModule: {
                  overallStatus: 'RECRUITING',
                  lastUpdatePostDateStruct: { date: '2026-12-26' },
                  studyFirstPostDateStruct: { date: '2026-12-26' },
                },
                designModule: { studyType: 'INTERVENTIONAL', phases: ['PHASE3'] },
                conditionsModule: { conditions: ['Pancreatic Cancer'], keywords: ['KRAS'] },
                armsInterventionsModule: { interventions: [{ name: 'TestDrug' }] },
                sponsorCollaboratorsModule: { leadSponsor: { name: 'Test Sponsor' } },
                contactsLocationsModule: { locations: [{ country: 'China', facility: 'PUMCH' }] },
              },
            },
          ],
        }),
        'utf8'
      );

      // 1. Dry-run must not write outDir or statePath
      const dryReport = await runIncrementalSync({
        dryRun: true,
        diseases: ['pancreatic'],
        fixture: fixturePath,
        outDir,
        statePath,
        now: new Date('2026-12-26T12:00:00Z'),
      });
      assert.equal(dryReport.runStatus, 'success');
      assert.equal(dryReport.changedCount, 1);
      await assert.rejects(() => stat(statePath));
      await assert.rejects(() => stat(outDir));

      // 2. Write mode creates updated snapshot, delta CSV, and sync-state.json
      const writeReport = await runIncrementalSync({
        dryRun: false,
        diseases: ['pancreatic'],
        fixture: fixturePath,
        outDir,
        statePath,
        now: new Date('2026-12-26T12:00:00Z'),
      });
      assert.equal(writeReport.runStatus, 'success');
      assert.equal(writeReport.changedCount, 1);
      const savedState = JSON.parse(await readFile(statePath, 'utf8'));
      assert.equal(savedState.lastKnownGoodSnapshotDate, '2026-12-26');
      assert.equal(savedState.sources.cde_china.status, 'stale_domestic_cached');
      const deltaCsv = await readFile(path.join(outDir, 'delta-upsert.csv'), 'utf8');
      assert.ok(deltaCsv.includes('pancreatic:NCT:NCT09998888'));
    } finally {
      await rm(tmpRoot, { recursive: true, force: true });
    }
  });
});
