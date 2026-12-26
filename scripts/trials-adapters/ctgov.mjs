import {
  DISEASE_CONFIG,
  PHASE_MAP,
  STATUS_MAP,
  STUDY_TYPE_MAP,
  fetchWithRetry,
} from './common.mjs';

export function normalizeCtgovStudy(study, diseaseCode) {
  const p = study?.protocolSection ?? {};
  const idMod = p.identificationModule ?? {};
  const statusMod = p.statusModule ?? {};
  const designMod = p.designModule ?? {};
  const condMod = p.conditionsModule ?? {};
  const armsMod = p.armsInterventionsModule ?? {};
  const sponsorMod = p.sponsorCollaboratorsModule ?? {};
  const locMod = p.contactsLocationsModule ?? {};

  const nctId = String(idMod.nctId || '').trim().toUpperCase();
  if (!nctId) return null;

  const phases = Array.isArray(designMod.phases) ? designMod.phases : [];
  const phaseText = phases.length
    ? phases.map((ph) => PHASE_MAP[ph] || ph).join(' / ')
    : '未注明';

  const locations = Array.isArray(locMod.locations) ? locMod.locations : [];
  const countries = [...new Set(locations.map((loc) => loc?.country).filter((c) => typeof c === 'string' && c.trim()))];
  const chinaLocations = locations.filter((loc) =>
    typeof loc?.country === 'string' && /china|hong kong|taiwan|macau/i.test(loc.country)
  );
  const chinaFacilities = [...new Set(
    chinaLocations.map((loc) => loc?.facility).filter((f) => typeof f === 'string' && f.trim())
  )];
  const cnSites = chinaFacilities.length > 6
    ? `${chinaFacilities.slice(0, 6).join('、')} 等 ${chinaFacilities.length} 家`
    : chinaFacilities.join('、');

  const interventions = Array.isArray(armsMod.interventions)
    ? [...new Set(armsMod.interventions.map((i) => i?.name).filter((n) => typeof n === 'string' && n.trim()))]
    : [];
  const conditions = Array.isArray(condMod.conditions)
    ? condMod.conditions.filter((c) => typeof c === 'string' && c.trim())
    : [];
  const keywords = Array.isArray(condMod.keywords)
    ? condMod.keywords.filter((k) => typeof k === 'string' && k.trim())
    : [];

  const lastUpdate = statusMod.lastUpdatePostDateStruct?.date || '';
  const firstPost = statusMod.studyFirstPostDateStruct?.date || statusMod.startDateStruct?.date || '';
  const displayDate = lastUpdate || firstPost || '';

  return {
    id: nctId,
    src: 'NCT',
    title: String(idMod.briefTitle || idMod.officialTitle || nctId).trim(),
    url: `https://clinicaltrials.gov/study/${nctId}`,
    status: STATUS_MAP[statusMod.overallStatus] || statusMod.overallStatus || '状态未知',
    kind: STUDY_TYPE_MAP[designMod.studyType] || designMod.studyType || '未注明',
    phase: phaseText,
    label: lastUpdate ? '更新' : '首次公开',
    date: displayDate,
    first: firstPost || displayDate,
    protocol: String(idMod.orgStudyIdInfo?.id || '').trim(),
    subtype: DISEASE_CONFIG[diseaseCode]?.defaultSubtype || diseaseCode,
    modalities: [],
    targets: keywords.slice(0, 12),
    drugs: interventions,
    conditions,
    countries,
    cn: chinaLocations.length > 0,
    cnSites,
    sponsor: String(sponsorMod.leadSponsor?.name || '').trim(),
    note: '收录依据 · ClinicalTrials.gov v2 增量同步',
    other: '',
  };
}

async function fetchJson(url) {
  const response = await fetchWithRetry(url, {
    headers: { accept: 'application/json', 'user-agent': 'OSIntel-PancrePal-TrialSync/2.0' },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} from ${url}`);
  return response.json();
}

export async function fetchCtgovChannel({ diseaseCode, sinceDate, maxPages = 5, trackedNctIds = [] }) {
  const cfg = DISEASE_CONFIG[diseaseCode];
  const rows = [];
  let pageToken = '';

  for (let page = 0; page < maxPages; page += 1) {
    const params = new URLSearchParams({
      'query.cond': cfg.queryCond,
      'filter.advanced': `AREA[LastUpdatePostDate]RANGE[${sinceDate},MAX]`,
      pageSize: '100',
      format: 'json',
    });
    if (pageToken) params.set('pageToken', pageToken);
    const data = await fetchJson(`https://clinicaltrials.gov/api/v2/studies?${params.toString()}`);
    const batch = Array.isArray(data?.studies) ? data.studies : [];
    for (const study of batch) {
      const normalized = normalizeCtgovStudy(study, diseaseCode);
      if (normalized) rows.push(normalized);
    }
    if (!data?.nextPageToken) break;
    pageToken = data.nextPageToken;
  }

  if (diseaseCode === 'pancreatic' && trackedNctIds.length > 0) {
    for (let i = 0; i < trackedNctIds.length; i += 20) {
      const chunk = trackedNctIds.slice(i, i + 20);
      const params = new URLSearchParams({
        'filter.ids': chunk.join(','),
        pageSize: '100',
        format: 'json',
      });
      const data = await fetchJson(`https://clinicaltrials.gov/api/v2/studies?${params.toString()}`);
      const batch = Array.isArray(data?.studies) ? data.studies : [];
      for (const study of batch) {
        const normalized = normalizeCtgovStudy(study, diseaseCode);
        if (normalized) rows.push(normalized);
      }
    }
  }

  return { rows, sourceKey: 'ctgov_v2', sourceId: 'NCT' };
}
