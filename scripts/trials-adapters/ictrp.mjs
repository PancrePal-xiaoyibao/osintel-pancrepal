import { DISEASE_CONFIG, fetchWithRetry, normalizeStatus } from './common.mjs';

function resolveSourceId(trialId, sourceRegister) {
  const id = String(trialId || '').trim();
  if (/^NCT\d+/i.test(id)) return 'NCT';
  if (/^ChiCTR\d+/i.test(id)) return 'ChiCTR';
  if (/^CTR\d+/i.test(id)) return 'CDE';
  const reg = String(sourceRegister || '').toLowerCase();
  if (reg.includes('chictr')) return 'ChiCTR';
  if (reg.includes('clinicaltrials.gov')) return 'NCT';
  return null;
}

export function normalizeIctrpRecord(item, diseaseCode) {
  const trialId = String(item?.trial_id || item?.TrialID || item?.id || '').trim();
  const src = resolveSourceId(trialId, item?.source_register || item?.Source_Register);
  if (!trialId || !src) return null;

  const countries = Array.isArray(item?.countries)
    ? item.countries
    : typeof item?.Countries === 'string'
      ? item.Countries.split(/[;,、]/).map((c) => c.trim()).filter(Boolean)
      : [];
  const hasCn = countries.some((c) => /china|中国|hong kong|taiwan/i.test(c)) || src === 'ChiCTR' || src === 'CDE';
  const date = String(item?.date_registration || item?.Date_registration || item?.date || '').slice(0, 10);

  return {
    id: src === 'NCT' ? trialId.toUpperCase() : trialId,
    src,
    title: String(item?.public_title || item?.Public_title || item?.scientific_title || trialId).trim(),
    url: String(item?.web_address || item?.url || (src === 'NCT' ? `https://clinicaltrials.gov/study/${trialId}` : '')),
    status: normalizeStatus(item?.recruitment_status || item?.Recruitment_Status || item?.status),
    kind: String(item?.study_type || item?.Study_type || '未注明').trim(),
    phase: String(item?.phase || item?.Phase || '未注明').trim(),
    label: '注册日期',
    date,
    first: date,
    protocol: '',
    subtype: DISEASE_CONFIG[diseaseCode]?.defaultSubtype || diseaseCode,
    modalities: [],
    targets: [],
    drugs: Array.isArray(item?.interventions) ? item.interventions : [],
    conditions: Array.isArray(item?.conditions) ? item.conditions : [],
    countries,
    cn: hasCn,
    cnSites: '',
    sponsor: String(item?.primary_sponsor || item?.Primary_sponsor || '').trim(),
    note: '收录依据 · WHO ICTRP 下界补充源',
    other: '',
  };
}

export async function fetchIctrpChannel({ diseaseCode, feedUrl = process.env.ICTRP_FEED_URL || '' }) {
  if (!feedUrl.trim()) {
    return {
      rows: [],
      sourceKey: 'who_ictrp',
      sourceId: 'NCT',
      skippedReason: 'ICTRP_FEED_URL not configured (lower-bound optional source)',
    };
  }
  const url = `${feedUrl}${feedUrl.includes('?') ? '&' : '?'}disease=${encodeURIComponent(diseaseCode)}`;
  const response = await fetchWithRetry(url, {
    headers: { accept: 'application/json', 'user-agent': 'OSIntel-PancrePal-TrialSync/2.0' },
  });
  if (!response.ok) {
    const err = new Error(`WHO ICTRP feed returned HTTP ${response.status}.`);
    err.code = 'ICTRP_HTTP_ERROR';
    throw err;
  }
  const payload = await response.json();
  const list = Array.isArray(payload?.trials) ? payload.trials : Array.isArray(payload) ? payload : [];
  const rows = list.map((item) => normalizeIctrpRecord(item, diseaseCode)).filter(Boolean);
  return { rows, sourceKey: 'who_ictrp', sourceId: 'NCT' };
}
