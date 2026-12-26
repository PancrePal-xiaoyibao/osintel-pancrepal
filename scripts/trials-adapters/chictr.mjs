import {
  DISEASE_CONFIG,
  fetchWithRetry,
  normalizeStatus,
  stripHtml,
} from './common.mjs';

const DEFAULT_SEARCH_URL = 'https://www.chictr.org.cn/searchproj.html';

export function parseChictrSearchHtml(html, diseaseCode) {
  if (/waf|forbidden|access denied|人机验证|滑动验证/i.test(html) && !/ChiCTR\d+/i.test(html)) {
    const err = new Error('ChiCTR returned WAF or challenge page.');
    err.code = 'CHICTR_WAF_BLOCKED';
    throw err;
  }

  const rows = [];
  const trMatches = html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi);
  for (const trMatch of trMatches) {
    const trHtml = trMatch[1];
    const regMatch = trHtml.match(/\b(ChiCTR\d{6,14})\b/i);
    if (!regMatch) continue;
    const regId = regMatch[1];
    const projMatch = trHtml.match(/showproj\.html\?proj=(\d+)/i);
    const tds = [...trHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => stripHtml(m[1]));
    const title = tds.find((cell) => cell.length > 10 && !cell.includes(regId) && !/^\d{4}-\d{2}-\d{2}$/.test(cell)) || regId;
    const dateCell = tds.find((cell) => /^\d{4}[-/]\d{2}[-/]\d{2}$/.test(cell.trim()))?.replaceAll('/', '-') || '';
    const statusCell = tds.find((cell) => /招募|进行中|完成|终止|撤回|暂停/.test(cell)) || '';

    rows.push({
      id: regId,
      src: 'ChiCTR',
      title,
      url: projMatch
        ? `https://www.chictr.org.cn/showproj.html?proj=${projMatch[1]}`
        : `https://www.chictr.org.cn/showproj.html?proj=${encodeURIComponent(regId)}`,
      status: normalizeStatus(statusCell),
      kind: '未注明',
      phase: '未注明',
      label: '注册日期',
      date: dateCell,
      first: dateCell,
      protocol: '',
      subtype: DISEASE_CONFIG[diseaseCode]?.defaultSubtype || diseaseCode,
      modalities: [],
      targets: [],
      drugs: [],
      conditions: [DISEASE_CONFIG[diseaseCode]?.defaultSubtype || diseaseCode],
      countries: ['中国'],
      cn: true,
      cnSites: '',
      sponsor: '',
      note: '收录依据 · ChiCTR 增量同步',
      other: '',
    });
  }
  return rows;
}

export async function fetchChictrChannel({
  diseaseCode,
  maxPages = 2,
  cookie = process.env.CHICTR_COOKIE || '',
  searchUrl = process.env.CHICTR_SEARCH_URL || DEFAULT_SEARCH_URL,
}) {
  const cfg = DISEASE_CONFIG[diseaseCode];
  const keyword = cfg?.cnKeywords?.[0] || cfg?.defaultSubtype || diseaseCode;
  const headers = {
    accept: 'text/html,application/xhtml+xml',
    'user-agent': 'Mozilla/5.0 (compatible; OSIntel-PancrePal-TrialSync/2.0)',
  };
  if (cookie.trim()) headers.cookie = cookie.trim();

  const seen = new Map();
  for (let page = 1; page <= maxPages; page += 1) {
    const params = new URLSearchParams({
      title: keyword,
      page: String(page),
    });
    const response = await fetchWithRetry(`${searchUrl}?${params.toString()}`, { headers });
    if (response.status === 405 || response.status === 403) {
      const err = new Error(`ChiCTR returned HTTP ${response.status} (WAF blocked).`);
      err.code = 'CHICTR_WAF_405_BLOCKED';
      throw err;
    }
    if (!response.ok) {
      const err = new Error(`ChiCTR returned HTTP ${response.status}.`);
      err.code = 'CHICTR_HTTP_ERROR';
      throw err;
    }
    const html = await response.text();
    const batch = parseChictrSearchHtml(html, diseaseCode);
    for (const row of batch) seen.set(row.id, row);
    if (batch.length === 0) break;
  }
  return { rows: [...seen.values()], sourceKey: 'chictr_cn', sourceId: 'ChiCTR' };
}
