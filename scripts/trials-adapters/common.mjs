import { createHash } from 'node:crypto';

export const DISEASE_CONFIG = {
  pancreatic: {
    file: 'pancreatic.json',
    queryCond: 'Pancreatic Cancer OR Pancreatic Ductal Adenocarcinoma OR PDAC',
    cnKeywords: ['胰腺癌', '胰腺导管腺癌'],
    defaultSubtype: '胰腺癌',
  },
  lung: {
    file: 'lung.json',
    queryCond: 'Lung Cancer OR Non-Small Cell Lung Cancer OR Small Cell Lung Cancer',
    cnKeywords: ['肺癌', '非小细胞肺癌'],
    defaultSubtype: '肺癌',
  },
  ovarian: {
    file: 'ovarian.json',
    queryCond: 'Ovarian Cancer OR Fallopian Tube Cancer',
    cnKeywords: ['卵巢癌'],
    defaultSubtype: '卵巢癌',
  },
  breast: {
    file: 'breast.json',
    queryCond: 'Breast Cancer OR Triple Negative Breast Cancer',
    cnKeywords: ['乳腺癌'],
    defaultSubtype: '乳腺癌',
  },
  biliary: {
    file: 'biliary.json',
    queryCond: 'Biliary Tract Cancer OR Cholangiocarcinoma OR Gallbladder Cancer',
    cnKeywords: ['胆管癌', '胆道癌'],
    defaultSubtype: '胆道癌',
  },
  gastric: {
    file: 'gastric.json',
    queryCond: 'Gastric Cancer OR Stomach Cancer OR Gastroesophageal Junction Cancer',
    cnKeywords: ['胃癌'],
    defaultSubtype: '胃癌',
  },
};

export const STATUS_MAP = {
  RECRUITING: '招募中',
  NOT_YET_RECRUITING: '尚未招募',
  ACTIVE_NOT_RECRUITING: '活跃但不再招募',
  ENROLLING_BY_INVITATION: '邀请招募',
  COMPLETED: '已完成',
  TERMINATED: '已终止',
  WITHDRAWN: '已撤回',
  SUSPENDED: '暂停',
  UNKNOWN: '状态未知',
};

export const PHASE_MAP = {
  EARLY_PHASE1: '早期 I 期',
  PHASE1: 'I 期',
  PHASE2: 'II 期',
  PHASE3: 'III 期',
  PHASE4: 'IV 期',
  NA: '不适用',
};

export const STUDY_TYPE_MAP = {
  INTERVENTIONAL: '干预性',
  OBSERVATIONAL: '观察性',
  EXPANDED_ACCESS: '扩大准入',
};

export const CSV_COLUMNS = [
  'record_key', 'disease_code', 'source_id', 'registry_id', 'title', 'status',
  'phase', 'first_registered_on', 'source_url', 'snapshot_date', 'content_hash', 'payload',
];

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function canonicalHash(row) {
  return sha256(JSON.stringify(row));
}

export function normalizeStatus(raw) {
  const text = String(raw || '').trim();
  if (!text) return '状态未知';
  if (STATUS_MAP[text]) return STATUS_MAP[text];
  if (/招募中|进行中（招募中）|recruiting/i.test(text) && !/尚未|不再|未开始|not\s+yet|not\s+recruiting/i.test(text)) {
    return '招募中';
  }
  if (/尚未招募|未开始|not\s+yet/i.test(text)) return '尚未招募';
  if (/招募完成|活跃但不再招募|active.*not/i.test(text)) return '活跃但不再招募';
  if (/已完成|completed/i.test(text)) return '已完成';
  if (/终止|terminated/i.test(text)) return '已终止';
  if (/撤回|withdrawn/i.test(text)) return '已撤回';
  if (/暂停|suspended/i.test(text)) return '暂停';
  return text;
}

export function stripHtml(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildDbRecord(diseaseCode, row, snapshotDate) {
  const registryId = row.id.trim();
  const conditions = Array.isArray(row.conditions) ? row.conditions : [];
  const countries = Array.isArray(row.countries) ? row.countries : [];
  const modalities = Array.isArray(row.modalities) ? row.modalities : [];
  const targets = Array.isArray(row.targets) ? row.targets : [];
  const drugs = Array.isArray(row.drugs) ? row.drugs : [];
  return {
    record_key: `${diseaseCode}:${row.src}:${registryId}`,
    disease_code: diseaseCode,
    source_id: row.src,
    registry_id: registryId,
    title: row.title || registryId,
    status: row.status ?? null,
    phase: row.phase ?? null,
    first_registered_on: row.first ?? null,
    source_url: row.url ?? null,
    snapshot_date: snapshotDate,
    content_hash: canonicalHash(row),
    indications: conditions,
    sponsor: row.sponsor || null,
    countries,
    has_china_site: Boolean(row.cn),
    china_site_summary: row.cnSites || null,
    protocol_number: row.protocol || null,
    subtype: row.subtype || null,
    modalities,
    topic_keywords: targets,
    interventions: drugs,
    study_type: row.kind || null,
    date_type: row.label || null,
    display_date: row.date || null,
    first_public_or_registered_on: row.first || null,
    inclusion_basis: row.note || null,
    payload: row,
  };
}

function csvCell(value) {
  if (value === undefined || value === null) return '';
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export function toDeltaCsv(records) {
  return [
    CSV_COLUMNS.join(','),
    ...records.map((record) => CSV_COLUMNS.map((col) => csvCell(record[col])).join(',')),
  ].join('\n') + '\n';
}

export async function fetchWithRetry(url, init = {}, attempts = 3) {
  let lastError;
  for (let i = 0; i < attempts; i += 1) {
    try {
      const response = await fetch(url, {
        ...init,
        signal: init.signal || AbortSignal.timeout(25_000),
      });
      if (response.status === 429 || response.status >= 500) {
        throw new Error(`HTTP ${response.status} from ${url}`);
      }
      return response;
    } catch (error) {
      lastError = error;
      if (i < attempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, 800 * (i + 1)));
      }
    }
  }
  throw lastError;
}
