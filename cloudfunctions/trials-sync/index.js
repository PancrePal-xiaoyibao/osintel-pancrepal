var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// cloudfunctions/trials-sync/entry.mjs
var entry_exports = {};
__export(entry_exports, {
  main: () => main
});
module.exports = __toCommonJS(entry_exports);

// scripts/trials-adapters/common.mjs
var import_node_crypto = require("node:crypto");
var DISEASE_CONFIG = {
  pancreatic: {
    file: "pancreatic.json",
    queryCond: "Pancreatic Cancer OR Pancreatic Ductal Adenocarcinoma OR PDAC",
    cnKeywords: ["\u80F0\u817A\u764C", "\u80F0\u817A\u5BFC\u7BA1\u817A\u764C"],
    defaultSubtype: "\u80F0\u817A\u764C"
  },
  lung: {
    file: "lung.json",
    queryCond: "Lung Cancer OR Non-Small Cell Lung Cancer OR Small Cell Lung Cancer",
    cnKeywords: ["\u80BA\u764C", "\u975E\u5C0F\u7EC6\u80DE\u80BA\u764C"],
    defaultSubtype: "\u80BA\u764C"
  },
  ovarian: {
    file: "ovarian.json",
    queryCond: "Ovarian Cancer OR Fallopian Tube Cancer",
    cnKeywords: ["\u5375\u5DE2\u764C"],
    defaultSubtype: "\u5375\u5DE2\u764C"
  },
  breast: {
    file: "breast.json",
    queryCond: "Breast Cancer OR Triple Negative Breast Cancer",
    cnKeywords: ["\u4E73\u817A\u764C"],
    defaultSubtype: "\u4E73\u817A\u764C"
  },
  biliary: {
    file: "biliary.json",
    queryCond: "Biliary Tract Cancer OR Cholangiocarcinoma OR Gallbladder Cancer",
    cnKeywords: ["\u80C6\u7BA1\u764C", "\u80C6\u9053\u764C"],
    defaultSubtype: "\u80C6\u9053\u764C"
  },
  gastric: {
    file: "gastric.json",
    queryCond: "Gastric Cancer OR Stomach Cancer OR Gastroesophageal Junction Cancer",
    cnKeywords: ["\u80C3\u764C"],
    defaultSubtype: "\u80C3\u764C"
  }
};
var STATUS_MAP = {
  RECRUITING: "\u62DB\u52DF\u4E2D",
  NOT_YET_RECRUITING: "\u5C1A\u672A\u62DB\u52DF",
  ACTIVE_NOT_RECRUITING: "\u6D3B\u8DC3\u4F46\u4E0D\u518D\u62DB\u52DF",
  ENROLLING_BY_INVITATION: "\u9080\u8BF7\u62DB\u52DF",
  COMPLETED: "\u5DF2\u5B8C\u6210",
  TERMINATED: "\u5DF2\u7EC8\u6B62",
  WITHDRAWN: "\u5DF2\u64A4\u56DE",
  SUSPENDED: "\u6682\u505C",
  UNKNOWN: "\u72B6\u6001\u672A\u77E5"
};
var PHASE_MAP = {
  EARLY_PHASE1: "\u65E9\u671F I \u671F",
  PHASE1: "I \u671F",
  PHASE2: "II \u671F",
  PHASE3: "III \u671F",
  PHASE4: "IV \u671F",
  NA: "\u4E0D\u9002\u7528"
};
var STUDY_TYPE_MAP = {
  INTERVENTIONAL: "\u5E72\u9884\u6027",
  OBSERVATIONAL: "\u89C2\u5BDF\u6027",
  EXPANDED_ACCESS: "\u6269\u5927\u51C6\u5165"
};
function sha256(value) {
  return (0, import_node_crypto.createHash)("sha256").update(value).digest("hex");
}
function canonicalHash(row) {
  return sha256(JSON.stringify(row));
}
function normalizeStatus(raw) {
  const text = String(raw || "").trim();
  if (!text) return "\u72B6\u6001\u672A\u77E5";
  if (STATUS_MAP[text]) return STATUS_MAP[text];
  if (/招募中|进行中（招募中）|recruiting/i.test(text) && !/尚未|不再|未开始|not\s+yet|not\s+recruiting/i.test(text)) {
    return "\u62DB\u52DF\u4E2D";
  }
  if (/尚未招募|未开始|not\s+yet/i.test(text)) return "\u5C1A\u672A\u62DB\u52DF";
  if (/招募完成|活跃但不再招募|active.*not/i.test(text)) return "\u6D3B\u8DC3\u4F46\u4E0D\u518D\u62DB\u52DF";
  if (/已完成|completed/i.test(text)) return "\u5DF2\u5B8C\u6210";
  if (/终止|terminated/i.test(text)) return "\u5DF2\u7EC8\u6B62";
  if (/撤回|withdrawn/i.test(text)) return "\u5DF2\u64A4\u56DE";
  if (/暂停|suspended/i.test(text)) return "\u6682\u505C";
  return text;
}
function stripHtml(html) {
  return String(html || "").replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;/gi, "'").replace(/\s+/g, " ").trim();
}
function buildDbRecord(diseaseCode, row, snapshotDate) {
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
    payload: row
  };
}
async function fetchWithRetry(url, init = {}, attempts = 3) {
  let lastError;
  for (let i = 0; i < attempts; i += 1) {
    try {
      const response = await fetch(url, {
        ...init,
        signal: init.signal || AbortSignal.timeout(25e3)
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

// scripts/trials-adapters/ctgov.mjs
function normalizeCtgovStudy(study, diseaseCode) {
  const p = study?.protocolSection ?? {};
  const idMod = p.identificationModule ?? {};
  const statusMod = p.statusModule ?? {};
  const designMod = p.designModule ?? {};
  const condMod = p.conditionsModule ?? {};
  const armsMod = p.armsInterventionsModule ?? {};
  const sponsorMod = p.sponsorCollaboratorsModule ?? {};
  const locMod = p.contactsLocationsModule ?? {};
  const nctId = String(idMod.nctId || "").trim().toUpperCase();
  if (!nctId) return null;
  const phases = Array.isArray(designMod.phases) ? designMod.phases : [];
  const phaseText = phases.length ? phases.map((ph) => PHASE_MAP[ph] || ph).join(" / ") : "\u672A\u6CE8\u660E";
  const locations = Array.isArray(locMod.locations) ? locMod.locations : [];
  const countries = [...new Set(locations.map((loc) => loc?.country).filter((c) => typeof c === "string" && c.trim()))];
  const chinaLocations = locations.filter(
    (loc) => typeof loc?.country === "string" && /china|hong kong|taiwan|macau/i.test(loc.country)
  );
  const chinaFacilities = [...new Set(
    chinaLocations.map((loc) => loc?.facility).filter((f) => typeof f === "string" && f.trim())
  )];
  const cnSites = chinaFacilities.length > 6 ? `${chinaFacilities.slice(0, 6).join("\u3001")} \u7B49 ${chinaFacilities.length} \u5BB6` : chinaFacilities.join("\u3001");
  const interventions = Array.isArray(armsMod.interventions) ? [...new Set(armsMod.interventions.map((i) => i?.name).filter((n) => typeof n === "string" && n.trim()))] : [];
  const conditions = Array.isArray(condMod.conditions) ? condMod.conditions.filter((c) => typeof c === "string" && c.trim()) : [];
  const keywords = Array.isArray(condMod.keywords) ? condMod.keywords.filter((k) => typeof k === "string" && k.trim()) : [];
  const lastUpdate = statusMod.lastUpdatePostDateStruct?.date || "";
  const firstPost = statusMod.studyFirstPostDateStruct?.date || statusMod.startDateStruct?.date || "";
  const displayDate = lastUpdate || firstPost || "";
  return {
    id: nctId,
    src: "NCT",
    title: String(idMod.briefTitle || idMod.officialTitle || nctId).trim(),
    url: `https://clinicaltrials.gov/study/${nctId}`,
    status: STATUS_MAP[statusMod.overallStatus] || statusMod.overallStatus || "\u72B6\u6001\u672A\u77E5",
    kind: STUDY_TYPE_MAP[designMod.studyType] || designMod.studyType || "\u672A\u6CE8\u660E",
    phase: phaseText,
    label: lastUpdate ? "\u66F4\u65B0" : "\u9996\u6B21\u516C\u5F00",
    date: displayDate,
    first: firstPost || displayDate,
    protocol: String(idMod.orgStudyIdInfo?.id || "").trim(),
    subtype: DISEASE_CONFIG[diseaseCode]?.defaultSubtype || diseaseCode,
    modalities: [],
    targets: keywords.slice(0, 12),
    drugs: interventions,
    conditions,
    countries,
    cn: chinaLocations.length > 0,
    cnSites,
    sponsor: String(sponsorMod.leadSponsor?.name || "").trim(),
    note: "\u6536\u5F55\u4F9D\u636E \xB7 ClinicalTrials.gov v2 \u589E\u91CF\u540C\u6B65",
    other: ""
  };
}
async function fetchJson(url) {
  const response = await fetchWithRetry(url, {
    headers: { accept: "application/json", "user-agent": "OSIntel-PancrePal-TrialSync/2.0" }
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} from ${url}`);
  return response.json();
}
async function fetchCtgovChannel({ diseaseCode, sinceDate, maxPages = 5, trackedNctIds = [] }) {
  const cfg = DISEASE_CONFIG[diseaseCode];
  const rows = [];
  let pageToken = "";
  for (let page = 0; page < maxPages; page += 1) {
    const params = new URLSearchParams({
      "query.cond": cfg.queryCond,
      "filter.advanced": `AREA[LastUpdatePostDate]RANGE[${sinceDate},MAX]`,
      pageSize: "100",
      format: "json"
    });
    if (pageToken) params.set("pageToken", pageToken);
    const data = await fetchJson(`https://clinicaltrials.gov/api/v2/studies?${params.toString()}`);
    const batch = Array.isArray(data?.studies) ? data.studies : [];
    for (const study of batch) {
      const normalized = normalizeCtgovStudy(study, diseaseCode);
      if (normalized) rows.push(normalized);
    }
    if (!data?.nextPageToken) break;
    pageToken = data.nextPageToken;
  }
  if (diseaseCode === "pancreatic" && trackedNctIds.length > 0) {
    for (let i = 0; i < trackedNctIds.length; i += 20) {
      const chunk = trackedNctIds.slice(i, i + 20);
      const params = new URLSearchParams({
        "filter.ids": chunk.join(","),
        pageSize: "100",
        format: "json"
      });
      const data = await fetchJson(`https://clinicaltrials.gov/api/v2/studies?${params.toString()}`);
      const batch = Array.isArray(data?.studies) ? data.studies : [];
      for (const study of batch) {
        const normalized = normalizeCtgovStudy(study, diseaseCode);
        if (normalized) rows.push(normalized);
      }
    }
  }
  return { rows, sourceKey: "ctgov_v2", sourceId: "NCT" };
}

// scripts/trials-adapters/cde.mjs
var BASE_URL = "https://www.chinadrugtrials.org.cn";
var SEARCH_URL = `${BASE_URL}/clinicaltrials.searchlist.dhtml`;
var DETAIL_URL = `${BASE_URL}/clinicaltrials.searchlistdetail.dhtml`;
function parseCdeSearchHtml(html, diseaseCode) {
  if (/验证码|人机验证|captcha|滑动验证/i.test(html) && !/searchTable/i.test(html)) {
    const err = new Error("ChinaDrugTrials returned a human verification challenge; refusing to bypass.");
    err.code = "CDE_CHALLENGE_REQUIRED";
    throw err;
  }
  const tableMatch = html.match(/<table[^>]*class=["'][^"']*searchTable[^"']*["'][^>]*>([\s\S]*?)<\/table>/i) || html.match(/<table[^>]*>([\s\S]*?CTR\d{8}[\s\S]*?)<\/table>/i);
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
    const statusRaw = tds[regIdx + 1] || "";
    const drugName = tds[regIdx + 2] || "";
    const indication = tds[regIdx + 3] || "";
    const title = tds[regIdx + 4] || `${drugName} ${indication}`.trim() || regId;
    const dateCell = tds.find((cell) => /^\d{4}-\d{2}-\d{2}$/.test(cell.trim())) || "";
    rows.push({
      id: regId,
      src: "CDE",
      title,
      url: DETAIL_URL,
      status: normalizeStatus(statusRaw),
      kind: "\u5E72\u9884\u6027",
      phase: "\u672A\u6CE8\u660E",
      label: "\u9996\u6B21\u516C\u5F00",
      date: dateCell,
      first: dateCell,
      protocol: "",
      subtype: DISEASE_CONFIG[diseaseCode]?.defaultSubtype || diseaseCode,
      modalities: [],
      targets: [],
      drugs: drugName ? [drugName] : [],
      conditions: indication ? [indication] : [],
      countries: ["\u4E2D\u56FD"],
      cn: true,
      cnSites: "",
      sponsor: "",
      note: "\u6536\u5F55\u4F9D\u636E \xB7 CDE \u589E\u91CF\u540C\u6B65",
      other: ""
    });
  }
  return rows;
}
function buildForm(keyword, page) {
  return new URLSearchParams({
    keywords: keyword,
    sort: "desc",
    sort2: "",
    rule: "CTR",
    secondLevel: "1",
    currentpage: String(page),
    id: "",
    ckm_index: "",
    reg_no: "",
    indication: "",
    case_no: "",
    drugs_name: "",
    drugs_type: "",
    appliers: "",
    communities: "",
    researchers: "",
    agencies: "",
    state: ""
  }).toString();
}
async function fetchCdeChannel({ diseaseCode, maxPages = 2, cookie = process.env.CDE_COOKIE || "" }) {
  const cfg = DISEASE_CONFIG[diseaseCode];
  const keyword = cfg?.cnKeywords?.[0] || cfg?.defaultSubtype || diseaseCode;
  const headers = {
    "content-type": "application/x-www-form-urlencoded; charset=UTF-8",
    origin: BASE_URL,
    referer: `${BASE_URL}/index.html`,
    "user-agent": "Mozilla/5.0 (compatible; OSIntel-PancrePal-TrialSync/2.0)"
  };
  if (cookie.trim()) headers.cookie = cookie.trim();
  const seen = /* @__PURE__ */ new Map();
  for (let page = 1; page <= maxPages; page += 1) {
    const response = await fetchWithRetry(SEARCH_URL, {
      method: "POST",
      headers,
      body: buildForm(keyword, page)
    });
    if (response.status === 401 || response.status === 403) {
      const err = new Error(`ChinaDrugTrials returned HTTP ${response.status}; valid CDE_COOKIE may be required.`);
      err.code = "CDE_AUTH_OR_WAF_DENIED";
      throw err;
    }
    if (!response.ok) {
      const err = new Error(`ChinaDrugTrials returned HTTP ${response.status}.`);
      err.code = "CDE_HTTP_ERROR";
      throw err;
    }
    const html = await response.text();
    const batch = parseCdeSearchHtml(html, diseaseCode);
    for (const row of batch) seen.set(row.id, row);
    if (batch.length === 0) break;
  }
  return { rows: [...seen.values()], sourceKey: "cde_cn", sourceId: "CDE" };
}

// scripts/trials-adapters/chictr.mjs
var DEFAULT_SEARCH_URL = "https://www.chictr.org.cn/searchproj.html";
function parseChictrSearchHtml(html, diseaseCode) {
  if (/waf|forbidden|access denied|人机验证|滑动验证/i.test(html) && !/ChiCTR\d+/i.test(html)) {
    const err = new Error("ChiCTR returned WAF or challenge page.");
    err.code = "CHICTR_WAF_BLOCKED";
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
    const dateCell = tds.find((cell) => /^\d{4}[-/]\d{2}[-/]\d{2}$/.test(cell.trim()))?.replaceAll("/", "-") || "";
    const statusCell = tds.find((cell) => /招募|进行中|完成|终止|撤回|暂停/.test(cell)) || "";
    rows.push({
      id: regId,
      src: "ChiCTR",
      title,
      url: projMatch ? `https://www.chictr.org.cn/showproj.html?proj=${projMatch[1]}` : `https://www.chictr.org.cn/showproj.html?proj=${encodeURIComponent(regId)}`,
      status: normalizeStatus(statusCell),
      kind: "\u672A\u6CE8\u660E",
      phase: "\u672A\u6CE8\u660E",
      label: "\u6CE8\u518C\u65E5\u671F",
      date: dateCell,
      first: dateCell,
      protocol: "",
      subtype: DISEASE_CONFIG[diseaseCode]?.defaultSubtype || diseaseCode,
      modalities: [],
      targets: [],
      drugs: [],
      conditions: [DISEASE_CONFIG[diseaseCode]?.defaultSubtype || diseaseCode],
      countries: ["\u4E2D\u56FD"],
      cn: true,
      cnSites: "",
      sponsor: "",
      note: "\u6536\u5F55\u4F9D\u636E \xB7 ChiCTR \u589E\u91CF\u540C\u6B65",
      other: ""
    });
  }
  return rows;
}
async function fetchChictrChannel({
  diseaseCode,
  maxPages = 2,
  cookie = process.env.CHICTR_COOKIE || "",
  searchUrl = process.env.CHICTR_SEARCH_URL || DEFAULT_SEARCH_URL
}) {
  const cfg = DISEASE_CONFIG[diseaseCode];
  const keyword = cfg?.cnKeywords?.[0] || cfg?.defaultSubtype || diseaseCode;
  const headers = {
    accept: "text/html,application/xhtml+xml",
    "user-agent": "Mozilla/5.0 (compatible; OSIntel-PancrePal-TrialSync/2.0)"
  };
  if (cookie.trim()) headers.cookie = cookie.trim();
  const seen = /* @__PURE__ */ new Map();
  for (let page = 1; page <= maxPages; page += 1) {
    const params = new URLSearchParams({
      title: keyword,
      page: String(page)
    });
    const response = await fetchWithRetry(`${searchUrl}?${params.toString()}`, { headers });
    if (response.status === 405 || response.status === 403) {
      const err = new Error(`ChiCTR returned HTTP ${response.status} (WAF blocked).`);
      err.code = "CHICTR_WAF_405_BLOCKED";
      throw err;
    }
    if (!response.ok) {
      const err = new Error(`ChiCTR returned HTTP ${response.status}.`);
      err.code = "CHICTR_HTTP_ERROR";
      throw err;
    }
    const html = await response.text();
    const batch = parseChictrSearchHtml(html, diseaseCode);
    for (const row of batch) seen.set(row.id, row);
    if (batch.length === 0) break;
  }
  return { rows: [...seen.values()], sourceKey: "chictr_cn", sourceId: "ChiCTR" };
}

// scripts/trials-adapters/ictrp.mjs
function resolveSourceId(trialId, sourceRegister) {
  const id = String(trialId || "").trim();
  if (/^NCT\d+/i.test(id)) return "NCT";
  if (/^ChiCTR\d+/i.test(id)) return "ChiCTR";
  if (/^CTR\d+/i.test(id)) return "CDE";
  const reg = String(sourceRegister || "").toLowerCase();
  if (reg.includes("chictr")) return "ChiCTR";
  if (reg.includes("clinicaltrials.gov")) return "NCT";
  return null;
}
function normalizeIctrpRecord(item, diseaseCode) {
  const trialId = String(item?.trial_id || item?.TrialID || item?.id || "").trim();
  const src = resolveSourceId(trialId, item?.source_register || item?.Source_Register);
  if (!trialId || !src) return null;
  const countries = Array.isArray(item?.countries) ? item.countries : typeof item?.Countries === "string" ? item.Countries.split(/[;,、]/).map((c) => c.trim()).filter(Boolean) : [];
  const hasCn = countries.some((c) => /china|中国|hong kong|taiwan/i.test(c)) || src === "ChiCTR" || src === "CDE";
  const date = String(item?.date_registration || item?.Date_registration || item?.date || "").slice(0, 10);
  return {
    id: src === "NCT" ? trialId.toUpperCase() : trialId,
    src,
    title: String(item?.public_title || item?.Public_title || item?.scientific_title || trialId).trim(),
    url: String(item?.web_address || item?.url || (src === "NCT" ? `https://clinicaltrials.gov/study/${trialId}` : "")),
    status: normalizeStatus(item?.recruitment_status || item?.Recruitment_Status || item?.status),
    kind: String(item?.study_type || item?.Study_type || "\u672A\u6CE8\u660E").trim(),
    phase: String(item?.phase || item?.Phase || "\u672A\u6CE8\u660E").trim(),
    label: "\u6CE8\u518C\u65E5\u671F",
    date,
    first: date,
    protocol: "",
    subtype: DISEASE_CONFIG[diseaseCode]?.defaultSubtype || diseaseCode,
    modalities: [],
    targets: [],
    drugs: Array.isArray(item?.interventions) ? item.interventions : [],
    conditions: Array.isArray(item?.conditions) ? item.conditions : [],
    countries,
    cn: hasCn,
    cnSites: "",
    sponsor: String(item?.primary_sponsor || item?.Primary_sponsor || "").trim(),
    note: "\u6536\u5F55\u4F9D\u636E \xB7 WHO ICTRP \u4E0B\u754C\u8865\u5145\u6E90",
    other: ""
  };
}
async function fetchIctrpChannel({ diseaseCode, feedUrl = process.env.ICTRP_FEED_URL || "" }) {
  if (!feedUrl.trim()) {
    return {
      rows: [],
      sourceKey: "who_ictrp",
      sourceId: "NCT",
      skippedReason: "ICTRP_FEED_URL not configured (lower-bound optional source)"
    };
  }
  const url = `${feedUrl}${feedUrl.includes("?") ? "&" : "?"}disease=${encodeURIComponent(diseaseCode)}`;
  const response = await fetchWithRetry(url, {
    headers: { accept: "application/json", "user-agent": "OSIntel-PancrePal-TrialSync/2.0" }
  });
  if (!response.ok) {
    const err = new Error(`WHO ICTRP feed returned HTTP ${response.status}.`);
    err.code = "ICTRP_HTTP_ERROR";
    throw err;
  }
  const payload = await response.json();
  const list = Array.isArray(payload?.trials) ? payload.trials : Array.isArray(payload) ? payload : [];
  const rows = list.map((item) => normalizeIctrpRecord(item, diseaseCode)).filter(Boolean);
  return { rows, sourceKey: "who_ictrp", sourceId: "NCT" };
}

// scripts/trials-adapters/index.mjs
var CHANNEL_REGISTRY = {
  ctgov_v2: {
    sourceKey: "ctgov_v2",
    sourceId: "NCT",
    defaultEnabled: true,
    fetch: fetchCtgovChannel
  },
  cde_cn: {
    sourceKey: "cde_cn",
    sourceId: "CDE",
    defaultEnabled: true,
    fetch: fetchCdeChannel
  },
  chictr_cn: {
    sourceKey: "chictr_cn",
    sourceId: "ChiCTR",
    defaultEnabled: true,
    fetch: fetchChictrChannel
  },
  who_ictrp: {
    sourceKey: "who_ictrp",
    sourceId: "NCT",
    defaultEnabled: false,
    fetch: fetchIctrpChannel
  }
};
function mergeDiseaseSnapshot({ diseaseCode, baselineRows, incomingRows, snapshotDate }) {
  const byKey = /* @__PURE__ */ new Map();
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
    if (!incoming || typeof incoming.id !== "string" || !incoming.id.trim()) continue;
    if (!["NCT", "CDE", "ChiCTR"].includes(incoming.src)) continue;
    const key = `${incoming.src}:${incoming.id.trim()}`;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, incoming);
      added += 1;
      changedRecords.push(buildDbRecord(diseaseCode, incoming, snapshotDate));
      continue;
    }
    const merged = {
      ...existing,
      ...incoming,
      title: incoming.title || existing.title,
      url: incoming.url || existing.url,
      status: incoming.status && incoming.status !== "\u72B6\u6001\u672A\u77E5" ? incoming.status : existing.status,
      phase: incoming.phase && incoming.phase !== "\u672A\u6CE8\u660E" ? incoming.phase : existing.phase,
      kind: incoming.kind && incoming.kind !== "\u672A\u6CE8\u660E" ? incoming.kind : existing.kind,
      date: incoming.date || existing.date || "",
      first: existing.first || incoming.first || "",
      protocol: incoming.protocol || existing.protocol || "",
      subtype: existing.subtype || incoming.subtype,
      modalities: existing.modalities?.length ? existing.modalities : incoming.modalities || [],
      targets: existing.targets?.length ? existing.targets : incoming.targets || [],
      drugs: incoming.drugs?.length ? incoming.drugs : existing.drugs || [],
      conditions: incoming.conditions?.length ? incoming.conditions : existing.conditions || [],
      countries: incoming.countries?.length ? incoming.countries : existing.countries || [],
      cn: Boolean(existing.cn || incoming.cn),
      cnSites: incoming.cnSites || existing.cnSites || "",
      sponsor: incoming.sponsor || existing.sponsor || "",
      other: existing.other || incoming.other || "",
      note: existing.note || incoming.note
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
        to: merged.status || null
      });
    }
    byKey.set(key, merged);
    updated += 1;
    changedRecords.push(buildDbRecord(diseaseCode, merged, snapshotDate));
  }
  const mergedRows = [...byKey.values()].sort(
    (a, b) => String(b.date || b.first || "").localeCompare(String(a.date || a.first || "")) || String(a.id).localeCompare(String(b.id))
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
      statusChangesCount: statusChanges.length
    },
    statusChanges
  };
}

// scripts/trials-db-writer.mjs
var BATCH_SIZE = 100;
async function createCloudBaseRdbClient(config = {}) {
  const envId = config.envId || process.env.CLOUDBASE_ENV_ID || process.env.VITE_CLOUDBASE_ENV_ID;
  const region = config.region || process.env.CLOUDBASE_REGION || process.env.VITE_CLOUDBASE_REGION || "ap-shanghai";
  const accessKey = config.accessKey || process.env.CLOUDBASE_SERVICE_KEY || process.env.CLOUDBASE_ACCESS_KEY || process.env.VITE_CLOUDBASE_ACCESS_KEY;
  if (!envId || !accessKey) {
    throw new Error("Missing CLOUDBASE_ENV_ID or CLOUDBASE_SERVICE_KEY/CLOUDBASE_ACCESS_KEY for database write");
  }
  const { default: cloudbase } = await import("@cloudbase/js-sdk");
  const app = cloudbase.init({ env: envId, region, accessKey });
  const adminEmail = config.adminEmail || process.env.CLOUDBASE_ADMIN_EMAIL;
  const adminPassword = config.adminPassword || process.env.CLOUDBASE_ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    const auth = app.auth();
    const { error } = await auth.signInWithPassword({ email: adminEmail, password: adminPassword });
    if (error) {
      throw new Error(`CloudBase admin sign-in failed: ${error.message || String(error)}`);
    }
  }
  return app.rdb();
}
function toEntryRow(record, nowIso) {
  return {
    record_key: record.record_key,
    disease_code: record.disease_code,
    source_id: record.source_id,
    registry_id: record.registry_id,
    title: record.title,
    status: record.status,
    phase: record.phase,
    first_registered_on: record.first_registered_on,
    source_url: record.source_url,
    snapshot_date: record.snapshot_date,
    content_hash: record.content_hash,
    indications: record.indications || [],
    sponsor: record.sponsor || null,
    countries: record.countries || [],
    has_china_site: Boolean(record.has_china_site),
    china_site_summary: record.china_site_summary || null,
    protocol_number: record.protocol_number || null,
    subtype: record.subtype || null,
    modalities: record.modalities || [],
    topic_keywords: record.topic_keywords || [],
    interventions: record.interventions || [],
    study_type: record.study_type || null,
    date_type: record.date_type || null,
    display_date: record.display_date || null,
    first_public_or_registered_on: record.first_public_or_registered_on || null,
    inclusion_basis: record.inclusion_basis || null,
    payload: record.payload,
    updated_at: nowIso
  };
}
async function writeSyncResultsToDb({
  db,
  changedRecords,
  channelTelemetry,
  triggerKind = "schedule",
  startedAt,
  finishedAt,
  dryRun = false
}) {
  const nowIso = finishedAt || (/* @__PURE__ */ new Date()).toISOString();
  const entryRows = changedRecords.map((record) => toEntryRow(record, nowIso));
  const historyRows = changedRecords.map((record) => ({
    record_key: record.record_key,
    content_hash: record.content_hash,
    observed_at: nowIso,
    payload: record.payload
  }));
  if (dryRun) {
    return {
      written: false,
      dryRun: true,
      plannedEntriesUpsert: entryRows.length,
      plannedHistoryUpsert: historyRows.length,
      plannedSourceUpdates: channelTelemetry.length,
      plannedSyncRuns: channelTelemetry.length
    };
  }
  if (!db) {
    throw new Error("Database client is required when dryRun is false");
  }
  let entriesUpserted = 0;
  for (let i = 0; i < entryRows.length; i += BATCH_SIZE) {
    const batch = entryRows.slice(i, i + BATCH_SIZE);
    const { error } = await db.from("osintel_trial_entries").upsert(batch, { onConflict: "record_key" });
    if (error) {
      throw new Error(`osintel_trial_entries upsert failed: ${error.message || JSON.stringify(error)}`);
    }
    entriesUpserted += batch.length;
  }
  let historyUpserted = 0;
  for (let i = 0; i < historyRows.length; i += BATCH_SIZE) {
    const batch = historyRows.slice(i, i + BATCH_SIZE);
    const { error } = await db.from("osintel_trial_history").upsert(batch, { onConflict: "record_key,content_hash", ignoreDuplicates: true });
    if (error) {
      throw new Error(`osintel_trial_history upsert failed: ${error.message || JSON.stringify(error)}`);
    }
    historyUpserted += batch.length;
  }
  let sourcesUpdated = 0;
  let syncRunsInserted = 0;
  for (const ch of channelTelemetry) {
    const sourcePatch = {
      freshness_status: ch.freshnessStatus,
      last_attempt_at: nowIso,
      last_error_code: ch.errorCode || null,
      updated_at: nowIso
    };
    if (ch.freshnessStatus === "fresh") {
      sourcePatch.last_success_at = nowIso;
      if (ch.cursorDate) sourcePatch.cursor = { cursorDate: ch.cursorDate };
    }
    const { error: srcError } = await db.from("osintel_data_sources").update(sourcePatch).eq("source_key", ch.sourceKey);
    if (srcError) {
      throw new Error(`osintel_data_sources update (${ch.sourceKey}) failed: ${srcError.message || JSON.stringify(srcError)}`);
    }
    sourcesUpdated += 1;
    const { error: runError } = await db.from("osintel_sync_runs").insert({
      source_key: ch.sourceKey,
      dataset_kind: "trial",
      trigger_kind: triggerKind,
      status: ch.runStatus,
      records_seen: ch.recordsSeen,
      records_changed: ch.recordsChanged,
      error_code: ch.errorCode || null,
      started_at: startedAt || nowIso,
      finished_at: nowIso
    });
    if (runError) {
      throw new Error(`osintel_sync_runs insert (${ch.sourceKey}) failed: ${runError.message || JSON.stringify(runError)}`);
    }
    syncRunsInserted += 1;
  }
  return {
    written: true,
    dryRun: false,
    entriesUpserted,
    historyUpserted,
    sourcesUpdated,
    syncRunsInserted
  };
}

// cloudfunctions/trials-sync/entry.mjs
var TRACKED_THERAPY_NCT_IDS = [
  "NCT06625320",
  "NCT07621718",
  "NCT07232875",
  "NCT06500676",
  "NCT07262567",
  "NCT07198321",
  "NCT06922591",
  "NCT02184195",
  "NCT06057922",
  "NCT07803783",
  "NCT07066098",
  "NCT07415525",
  "NCT05870319",
  "NCT03874897",
  "NCT04581473",
  "NCT03816163",
  "NCT02628067",
  "NCT05968326",
  "NCT05726864",
  "NCT04083235"
];
var READ_PAGE_SIZE = 1e3;
async function loadBaselineByDiseaseFromDb(db, diseases) {
  const byDisease = Object.fromEntries(diseases.map((d) => [d, []]));
  for (let offset = 0; ; offset += READ_PAGE_SIZE) {
    const { data, error } = await db.from("osintel_trial_entries").select("disease_code,payload").order("record_key").range(offset, offset + READ_PAGE_SIZE - 1);
    if (error) throw new Error(`Failed reading baseline from osintel_trial_entries: ${error.message || JSON.stringify(error)}`);
    const batch = Array.isArray(data) ? data : [];
    for (const row of batch) {
      if (row?.disease_code && byDisease[row.disease_code] && row?.payload) {
        byDisease[row.disease_code].push(row.payload);
      }
    }
    if (batch.length < READ_PAGE_SIZE) break;
  }
  return byDisease;
}
async function loadSourceCursors(db) {
  const cursors = {};
  const { data, error } = await db.from("osintel_data_sources").select("source_key,cursor,enabled").eq("dataset_kind", "trial");
  if (!error && Array.isArray(data)) {
    for (const row of data) {
      cursors[row.source_key] = {
        cursorDate: row?.cursor?.cursorDate || null,
        enabled: row.enabled !== false
      };
    }
  }
  return cursors;
}
async function main(event = {}) {
  const startedAt = /* @__PURE__ */ new Date();
  const today = startedAt.toISOString().slice(0, 10);
  const dryRun = Boolean(event?.dryRun);
  const triggerKind = event?.Type === "Timer" ? "schedule" : event?.triggerKind || "manual";
  const lookbackDays = Math.max(1, Number(event?.lookbackDays) || 14);
  const maxPages = Math.max(1, Number(event?.maxPages) || 3);
  const diseases = Array.isArray(event?.diseases) && event.diseases.length ? event.diseases.filter((d) => d in DISEASE_CONFIG) : Object.keys(DISEASE_CONFIG);
  const hasDbKey = Boolean(process.env.CLOUDBASE_SERVICE_KEY || process.env.CLOUDBASE_ACCESS_KEY || process.env.VITE_CLOUDBASE_ACCESS_KEY);
  let db = null;
  let sourceCursors = {};
  let baselineByDisease = Object.fromEntries(diseases.map((d) => [d, []]));
  if (hasDbKey || !dryRun) {
    db = await createCloudBaseRdbClient();
    sourceCursors = await loadSourceCursors(db);
    baselineByDisease = await loadBaselineByDiseaseFromDb(db, diseases);
  }
  const requestedChannels = Array.isArray(event?.channels) && event.channels.length ? event.channels.filter((c) => c in CHANNEL_REGISTRY) : Object.values(CHANNEL_REGISTRY).filter((ch) => sourceCursors[ch.sourceKey] ? sourceCursors[ch.sourceKey].enabled : ch.defaultEnabled).map((ch) => ch.sourceKey);
  const fallbackSinceDate = new Date(startedAt.getTime() - lookbackDays * 864e5).toISOString().slice(0, 10);
  const channelStats = new Map(
    requestedChannels.map((chKey) => [
      chKey,
      {
        sourceKey: chKey,
        sourceId: CHANNEL_REGISTRY[chKey].sourceId,
        recordsSeen: 0,
        recordsChanged: 0,
        errors: [],
        skippedReasons: []
      }
    ])
  );
  const allChangedRecords = [];
  const allStatusChanges = [];
  const diseaseReports = [];
  for (const diseaseCode of diseases) {
    const baselineRows = baselineByDisease[diseaseCode] || [];
    const incomingRows = [];
    for (const chKey of requestedChannels) {
      const adapter = CHANNEL_REGISTRY[chKey];
      const stat = channelStats.get(chKey);
      const sinceDate = sourceCursors[chKey]?.cursorDate || fallbackSinceDate;
      try {
        const res = await adapter.fetch({
          diseaseCode,
          sinceDate,
          maxPages,
          trackedNctIds: diseaseCode === "pancreatic" ? TRACKED_THERAPY_NCT_IDS : []
        });
        if (res.skippedReason) stat.skippedReasons.push(res.skippedReason);
        const fetched = Array.isArray(res.rows) ? res.rows : [];
        stat.recordsSeen += fetched.length;
        incomingRows.push(...fetched);
      } catch (error) {
        stat.errors.push({
          diseaseCode,
          code: error?.code || "FETCH_ERROR",
          message: error instanceof Error ? error.message : String(error)
        });
      }
    }
    const merged = mergeDiseaseSnapshot({
      diseaseCode,
      baselineRows,
      incomingRows,
      snapshotDate: today
    });
    diseaseReports.push(merged.stats);
    allChangedRecords.push(...merged.changedRecords);
    allStatusChanges.push(...merged.statusChanges);
    for (const rec of merged.changedRecords) {
      const owner = [...channelStats.values()].find((s) => s.sourceId === rec.source_id);
      if (owner) owner.recordsChanged += 1;
    }
  }
  const channelTelemetry = [...channelStats.values()].map((stat) => {
    const hasErrors = stat.errors.length > 0;
    const allFailed = hasErrors && stat.recordsSeen === 0;
    return {
      sourceKey: stat.sourceKey,
      sourceId: stat.sourceId,
      recordsSeen: stat.recordsSeen,
      recordsChanged: stat.recordsChanged,
      freshnessStatus: hasErrors ? "stale" : "fresh",
      runStatus: allFailed ? "failed" : hasErrors ? "partial" : "success",
      cursorDate: !hasErrors ? today : sourceCursors[stat.sourceKey]?.cursorDate || fallbackSinceDate,
      errorCode: stat.errors[0]?.code || null,
      skippedReason: stat.skippedReasons[0] || null
    };
  });
  const finishedAt = (/* @__PURE__ */ new Date()).toISOString();
  const dbWrite = await writeSyncResultsToDb({
    db,
    changedRecords: allChangedRecords,
    channelTelemetry,
    triggerKind,
    startedAt: startedAt.toISOString(),
    finishedAt,
    dryRun
  });
  return {
    ok: channelTelemetry.some((c) => c.runStatus === "success"),
    dryRun,
    triggerKind,
    snapshotDate: today,
    channels: channelTelemetry,
    diseaseReports,
    statusChangesCount: allStatusChanges.length,
    dbWrite
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  main
});
