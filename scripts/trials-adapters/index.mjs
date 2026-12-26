import {
  DISEASE_CONFIG,
  buildDbRecord,
  canonicalHash,
  toDeltaCsv,
} from './common.mjs';
import { fetchCtgovChannel, normalizeCtgovStudy } from './ctgov.mjs';
import { fetchCdeChannel, parseCdeSearchHtml } from './cde.mjs';
import { fetchChictrChannel, parseChictrSearchHtml } from './chictr.mjs';
import { fetchIctrpChannel, normalizeIctrpRecord } from './ictrp.mjs';

export {
  DISEASE_CONFIG,
  buildDbRecord,
  canonicalHash,
  toDeltaCsv,
  normalizeCtgovStudy,
  parseCdeSearchHtml,
  parseChictrSearchHtml,
  normalizeIctrpRecord,
};

export const CHANNEL_REGISTRY = {
  ctgov_v2: {
    sourceKey: 'ctgov_v2',
    sourceId: 'NCT',
    defaultEnabled: true,
    fetch: fetchCtgovChannel,
  },
  cde_cn: {
    sourceKey: 'cde_cn',
    sourceId: 'CDE',
    defaultEnabled: true,
    fetch: fetchCdeChannel,
  },
  chictr_cn: {
    sourceKey: 'chictr_cn',
    sourceId: 'ChiCTR',
    defaultEnabled: true,
    fetch: fetchChictrChannel,
  },
  who_ictrp: {
    sourceKey: 'who_ictrp',
    sourceId: 'NCT',
    defaultEnabled: false,
    fetch: fetchIctrpChannel,
  },
};

export function mergeDiseaseSnapshot({ diseaseCode, baselineRows, incomingRows, snapshotDate }) {
  const byKey = new Map();
  for (const row of baselineRows) {
    const key = `${row.src}:${row.id.trim()}`;
    byKey.set(key, row);
  }

  let added = 0;
  let updated = 0;
  let unchanged = 0;
  const statusChanges = [];
  const changedRecords = [];

  for (const incoming of incomingRows) {
    if (!incoming || typeof incoming.id !== 'string' || !incoming.id.trim()) continue;
    if (!['NCT', 'CDE', 'ChiCTR'].includes(incoming.src)) continue;
    const key = `${incoming.src}:${incoming.id.trim()}`;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, incoming);
      added += 1;
      changedRecords.push(buildDbRecord(diseaseCode, incoming, snapshotDate));
      continue;
    }

    // Preserve curated/enriched baseline fields when incremental feed omits them
    const merged = {
      ...existing,
      ...incoming,
      title: incoming.title || existing.title,
      url: incoming.url || existing.url,
      status: incoming.status && incoming.status !== '状态未知' ? incoming.status : existing.status,
      phase: incoming.phase && incoming.phase !== '未注明' ? incoming.phase : existing.phase,
      kind: incoming.kind && incoming.kind !== '未注明' ? incoming.kind : existing.kind,
      date: incoming.date || existing.date || '',
      first: existing.first || incoming.first || '',
      protocol: incoming.protocol || existing.protocol || '',
      subtype: existing.subtype || incoming.subtype,
      modalities: existing.modalities?.length ? existing.modalities : incoming.modalities || [],
      targets: existing.targets?.length ? existing.targets : incoming.targets || [],
      drugs: incoming.drugs?.length ? incoming.drugs : existing.drugs || [],
      conditions: incoming.conditions?.length ? incoming.conditions : existing.conditions || [],
      countries: incoming.countries?.length ? incoming.countries : existing.countries || [],
      cn: Boolean(existing.cn || incoming.cn),
      cnSites: incoming.cnSites || existing.cnSites || '',
      sponsor: incoming.sponsor || existing.sponsor || '',
      other: existing.other || incoming.other || '',
      note: existing.note || incoming.note,
    };

    if (canonicalHash(existing) === canonicalHash(merged)) {
      unchanged += 1;
      continue;
    }

    if (existing.status !== merged.status) {
      statusChanges.push({
        record_key: `${diseaseCode}:${merged.src}:${merged.id}`,
        registry_id: merged.id,
        source_id: merged.src,
        from: existing.status || null,
        to: merged.status || null,
      });
    }
    byKey.set(key, merged);
    updated += 1;
    changedRecords.push(buildDbRecord(diseaseCode, merged, snapshotDate));
  }

  const mergedRows = [...byKey.values()].sort(
    (a, b) =>
      String(b.date || b.first || '').localeCompare(String(a.date || a.first || '')) ||
      String(a.id).localeCompare(String(b.id))
  );

  if (mergedRows.length < baselineRows.length) {
    throw new Error(
      `Safety invariant violated for ${diseaseCode}: merged count ${mergedRows.length} < baseline ${baselineRows.length}`
    );
  }

  return {
    mergedRows,
    changedRecords,
    stats: {
      diseaseCode,
      baselineCount: baselineRows.length,
      mergedCount: mergedRows.length,
      added,
      updated,
      unchanged,
      statusChangesCount: statusChanges.length,
    },
    statusChanges,
  };
}
