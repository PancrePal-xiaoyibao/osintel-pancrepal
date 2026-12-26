import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  mergeDiseaseSnapshot,
  normalizeIctrpRecord,
  parseCdeSearchHtml,
  parseChictrSearchHtml,
} from '../scripts/trials-adapters/index.mjs';
import { writeSyncResultsToDb } from '../scripts/trials-db-writer.mjs';
import { runIncrementalSync } from '../scripts/sync-trials-incremental.mjs';

describe('central trials hub multi-channel adapters', () => {
  it('parses ChinaDrugTrials (CDE) search table HTML and refuses captcha pages', () => {
    const html = `
      <table class="searchTable">
        <tr><th>序号</th><th>登记号</th><th>试验状态</th><th>药物名称</th><th>适应症</th><th>试验通俗题目</th><th>首次公示信息日期</th></tr>
        <tr>
          <td>1</td>
          <td>CTR20261234</td>
          <td>进行中（招募中）</td>
          <td>HRS-4642 注射液</td>
          <td>KRAS G12D 突变晚期胰腺导管腺癌</td>
          <td>一项评价 HRS-4642 联合化疗一线治疗晚期胰腺癌的 III 期研究</td>
          <td>2026-12-20</td>
        </tr>
      </table>
    `;
    const rows = parseCdeSearchHtml(html, 'pancreatic');
    assert.equal(rows.length, 1);
    assert.equal(rows[0].id, 'CTR20261234');
    assert.equal(rows[0].src, 'CDE');
    assert.equal(rows[0].status, '招募中');
    assert.equal(rows[0].cn, true);
    assert.equal(rows[0].date, '2026-12-20');
    assert.deepEqual(rows[0].drugs, ['HRS-4642 注射液']);

    assert.throws(
      () => parseCdeSearchHtml('<html><body>请完成人机验证 / 滑动验证</body></html>', 'pancreatic'),
      (err) => err?.code === 'CDE_CHALLENGE_REQUIRED'
    );
  });

  it('parses ChiCTR search rows and detects WAF challenge HTML', () => {
    const html = `
      <table>
        <tr>
          <td><a href="showproj.html?proj=248901">ChiCTR2600099123</a></td>
          <td>胰腺导管腺癌术后新抗原疫苗联合免疫治疗的前瞻性临床研究</td>
          <td>招募中</td>
          <td>2026/12/22</td>
        </tr>
      </table>
    `;
    const rows = parseChictrSearchHtml(html, 'pancreatic');
    assert.equal(rows.length, 1);
    assert.equal(rows[0].id, 'ChiCTR2600099123');
    assert.equal(rows[0].src, 'ChiCTR');
    assert.equal(rows[0].status, '招募中');
    assert.equal(rows[0].date, '2026-12-22');
    assert.equal(rows[0].url, 'https://www.chictr.org.cn/showproj.html?proj=248901');

    assert.throws(
      () => parseChictrSearchHtml('<html><body>405 Forbidden - WAF Access Denied</body></html>', 'pancreatic'),
      (err) => err?.code === 'CHICTR_WAF_BLOCKED'
    );
  });

  it('normalizes WHO ICTRP lower-bound records and preserves cross-source isolation during merge', () => {
    const ictrpRow = normalizeIctrpRecord(
      {
        trial_id: 'ChiCTR2600088001',
        source_register: 'ChiCTR',
        public_title: 'ICTRP mirrored PDAC study',
        recruitment_status: 'Recruiting',
        date_registration: '2026-12-24',
        countries: ['China'],
        primary_sponsor: 'Ruijin Hospital',
      },
      'pancreatic'
    );
    assert.equal(ictrpRow.src, 'ChiCTR');
    assert.equal(ictrpRow.status, '招募中');

    const baseline = [
      {
        id: 'NCT06625320',
        src: 'NCT',
        title: 'RASolute 302',
        url: 'https://clinicaltrials.gov/study/NCT06625320',
        status: '招募中',
        phase: 'III 期',
        date: '2026-12-10',
        first: '2024-10-01',
        subtype: 'PDAC / 胰腺导管腺癌',
        modalities: ['靶向小分子'],
        targets: ['RAS(ON)'],
        drugs: ['Daraxonrasib'],
        conditions: ['PDAC'],
        countries: ['United States', 'China'],
        cn: true,
        cnSites: '瑞金医院',
        sponsor: 'Revolution Medicines',
      },
    ];

    const merged = mergeDiseaseSnapshot({
      diseaseCode: 'pancreatic',
      baselineRows: baseline,
      incomingRows: [ictrpRow],
      snapshotDate: '2026-12-26',
    });

    assert.equal(merged.mergedRows.length, 2);
    assert.equal(merged.stats.added, 1);
    assert.ok(merged.mergedRows.some((r) => r.id === 'NCT06625320' && r.cnSites === '瑞金医院'));
    assert.ok(merged.mergedRows.some((r) => r.id === 'ChiCTR2600088001' && r.src === 'ChiCTR'));
  });
});

describe('central trials DB direct writer and SQL contract', () => {
  it('skips DB calls on dryRun and writes entries, history, sources, and sync runs on live write', async () => {
    const calls = { upserts: [], updates: [], inserts: [] };
    const mockDb = {
      from(table) {
        return {
          async upsert(rows, opts) {
            calls.upserts.push({ table, rows, opts });
            return { error: null };
          },
          update(patch) {
            return {
              async eq(col, val) {
                calls.updates.push({ table, patch, col, val });
                return { error: null };
              },
            };
          },
          async insert(row) {
            calls.inserts.push({ table, row });
            return { error: null };
          },
        };
      },
    };

    const sampleChanged = [
      {
        record_key: 'pancreatic:NCT:NCT09998888',
        disease_code: 'pancreatic',
        source_id: 'NCT',
        registry_id: 'NCT09998888',
        title: 'Demo Trial',
        status: '招募中',
        phase: 'II 期',
        first_registered_on: '2026-12-26',
        source_url: 'https://clinicaltrials.gov/study/NCT09998888',
        snapshot_date: '2026-12-26',
        content_hash: 'a'.repeat(64),
        payload: { id: 'NCT09998888', src: 'NCT' },
      },
    ];
    const telemetry = [
      {
        sourceKey: 'ctgov_v2',
        sourceId: 'NCT',
        recordsSeen: 5,
        recordsChanged: 1,
        freshnessStatus: 'fresh',
        runStatus: 'success',
        cursorDate: '2026-12-26',
        errorCode: null,
      },
      {
        sourceKey: 'cde_cn',
        sourceId: 'CDE',
        recordsSeen: 0,
        recordsChanged: 0,
        freshnessStatus: 'stale',
        runStatus: 'failed',
        cursorDate: '2026-12-21',
        errorCode: 'CDE_CHALLENGE_REQUIRED',
      },
    ];

    const dry = await writeSyncResultsToDb({
      db: mockDb,
      changedRecords: sampleChanged,
      channelTelemetry: telemetry,
      dryRun: true,
    });
    assert.equal(dry.written, false);
    assert.equal(dry.plannedEntriesUpsert, 1);
    assert.equal(calls.upserts.length, 0);

    const live = await writeSyncResultsToDb({
      db: mockDb,
      changedRecords: sampleChanged,
      channelTelemetry: telemetry,
      triggerKind: 'schedule',
      startedAt: '2026-12-26T01:00:00Z',
      finishedAt: '2026-12-26T01:02:00Z',
      dryRun: false,
    });
    assert.equal(live.written, true);
    assert.equal(live.entriesUpserted, 1);
    assert.equal(live.historyUpserted, 1);
    assert.equal(live.sourcesUpdated, 2);
    assert.equal(live.syncRunsInserted, 2);
    assert.equal(calls.upserts[0].table, 'osintel_trial_entries');
    assert.equal(calls.upserts[1].table, 'osintel_trial_history');
    const ctgovUpdate = calls.updates.find((u) => u.val === 'ctgov_v2');
    const cdeUpdate = calls.updates.find((u) => u.val === 'cde_cn');
    assert.deepEqual(ctgovUpdate.patch.cursor, { cursorDate: '2026-12-26' });
    assert.equal(cdeUpdate.patch.cursor, undefined);
    assert.equal(cdeUpdate.patch.last_error_code, 'CDE_CHALLENGE_REQUIRED');
  });

  it('verifies central_trials_views SQL migration defines versioned public views and source seeds', async () => {
    const sql = await readFile(
      path.resolve('migrations/20261226070000_central_trials_views.sql'),
      'utf8'
    );
    assert.ok(sql.includes('CREATE OR REPLACE VIEW public.v1_public_trials'));
    assert.ok(sql.includes('CREATE OR REPLACE VIEW public.v1_public_trial_sources'));
    assert.ok(sql.includes('security_invoker = true'));
    assert.ok(sql.includes("'ctgov_v2'"));
    assert.ok(sql.includes("'cde_cn'"));
    assert.ok(sql.includes("'chictr_cn'"));
    assert.ok(sql.includes("'who_ictrp'"));
    assert.ok(sql.includes('GRANT SELECT ON public.v1_public_trials TO anon, authenticated'));
  });
});

it('keeps the domestic baseline cursor when a registry returns an empty page', async (t) => {
  const { CHANNEL_REGISTRY } = await import('../scripts/trials-adapters/index.mjs');
  t.mock.method(CHANNEL_REGISTRY.cde_cn, 'fetch', async () => ({ rows: [] }));
  const report = await runIncrementalSync({
    dryRun: true, channels: ['cde_cn'], diseases: ['lung'], statePath: '/dev/null',
  });
  assert.equal(report.runStatus, 'failed');
  assert.equal(report.channels[0].errorCode, 'EMPTY_REGISTRY_PAGE');
  assert.equal(report.channels[0].cursorDate, report.baselineSnapshotDate);
});
