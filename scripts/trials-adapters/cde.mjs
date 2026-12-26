import {
  DISEASE_CONFIG,
  fetchWithRetry,
  normalizeStatus,
  stripHtml,
} from './common.mjs';

const BASE_URL = 'https://www.chinadrugtrials.org.cn';
const SEARCH_URL = `${BASE_URL}/clinicaltrials.searchlist.dhtml`;
const DETAIL_URL = `${BASE_URL}/clinicaltrials.searchlistdetail.dhtml`;

export function parseCdeSearchHtml(html, diseaseCode) {
  if (/验证码|人机验证|captcha|滑动验证/i.test(html) && !/searchTable/i.test(html)) {
    const err = new Error('ChinaDrugTrials returned a human verification challenge; refusing to bypass.');
    err.code = 'CDE_CHALLENGE_REQUIRED';
    throw err;
  }

  const tableMatch = html.match(/<table[^>]*class=["'][^"']*searchTable[^"']*["'][^>]*>([\s\S]*?)<\/table>/i)
    || html.match(/<table[^>]*>([\s\S]*?CTR\d{8}[\s\S]*?)<\/table>/i);
  if (!tableMatch) return [];

  const rows = [];
  const trMatches = tableMatch[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi);
  for (const trMatch of trMatches) {
    const tds = [...trMatch[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => stripHtml(m[1]));
    if (tds.length < 5) continue;
    const regCell = tds.find((cell) => /^CTR\d{6,10}$/i.test(cell.trim()));
    if (!regCell) continue;

    const regId = regCell.trim().toUpperCase();
    const regIdx = tds.indexOf(regCell);
    const statusRaw = tds[regIdx + 1] || '';
    const drugName = tds[regIdx + 2] || '';
    const indication = tds[regIdx + 3] || '';
    const title = tds[regIdx + 4] || `${drugName} ${indication}`.trim() || regId;
    const dateCell = tds.find((cell) => /^\d{4}-\d{2}-\d{2}$/.test(cell.trim())) || '';

    rows.push({
      id: regId,
      src: 'CDE',
      title,
      url: DETAIL_URL,
      status: normalizeStatus(statusRaw),
      kind: '干预性',
      phase: '未注明',
      label: '首次公开',
      date: dateCell,
      first: dateCell,
      protocol: '',
      subtype: DISEASE_CONFIG[diseaseCode]?.defaultSubtype || diseaseCode,
      modalities: [],
      targets: [],
      drugs: drugName ? [drugName] : [],
      conditions: indication ? [indication] : [],
      countries: ['中国'],
      cn: true,
      cnSites: '',
      sponsor: '',
      note: '收录依据 · CDE 增量同步',
      other: '',
    });
  }
  return rows;
}

function buildForm(keyword, page) {
  return new URLSearchParams({
    keywords: keyword,
    sort: 'desc',
    sort2: '',
    rule: 'CTR',
    secondLevel: '1',
    currentpage: String(page),
    id: '',
    ckm_index: '',
    reg_no: '',
    indication: '',
    case_no: '',
    drugs_name: '',
    drugs_type: '',
    appliers: '',
    communities: '',
    researchers: '',
    agencies: '',
    state: '',
  }).toString();
}

export async function fetchCdeChannel({ diseaseCode, maxPages = 2, cookie = process.env.CDE_COOKIE || '' }) {
  const cfg = DISEASE_CONFIG[diseaseCode];
  const keyword = cfg?.cnKeywords?.[0] || cfg?.defaultSubtype || diseaseCode;
  const headers = {
    'content-type': 'application/x-www-form-urlencoded; charset=UTF-8',
    origin: BASE_URL,
    referer: `${BASE_URL}/index.html`,
    'user-agent': 'Mozilla/5.0 (compatible; OSIntel-PancrePal-TrialSync/2.0)',
  };
  if (cookie.trim()) headers.cookie = cookie.trim();

  const seen = new Map();
  for (let page = 1; page <= maxPages; page += 1) {
    const response = await fetchWithRetry(SEARCH_URL, {
      method: 'POST',
      headers,
      body: buildForm(keyword, page),
    });
    if (response.status === 401 || response.status === 403) {
      const err = new Error(`ChinaDrugTrials returned HTTP ${response.status}; valid CDE_COOKIE may be required.`);
      err.code = 'CDE_AUTH_OR_WAF_DENIED';
      throw err;
    }
    if (!response.ok) {
      const err = new Error(`ChinaDrugTrials returned HTTP ${response.status}.`);
      err.code = 'CDE_HTTP_ERROR';
      throw err;
    }
    const html = await response.text();
    const batch = parseCdeSearchHtml(html, diseaseCode);
    for (const row of batch) seen.set(row.id, row);
    if (batch.length === 0) break;
  }
  return { rows: [...seen.values()], sourceKey: 'cde_cn', sourceId: 'CDE' };
}
