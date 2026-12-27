import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASELINE_GUIDELINES_SNAPSHOT } from '../src/lib/guidelinesData.ts';
import { glmKey, glmModel } from './lib/glmNews.ts';

const SNAPSHOT_PATH = path.resolve(process.cwd(), 'public/snapshots/guidelines.json');
const USER_AGENT = 'OSIntel-PancrePal-GuidelineMonitor/2.0 (+https://osintel.xiaoyibao.com.cn)';

export function computeNextMonthlyCheckIso(now = new Date()) {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const next = new Date(Date.UTC(year, month + 1, 1, 3, 15, 0));
  return next.toISOString();
}

export function isTrustedHost(urlString, trustedHosts = []) {
  try {
    const parsed = new URL(urlString);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    if (!trustedHosts.length) return true;
    const host = parsed.hostname.toLowerCase();
    return trustedHosts.some((allowed) => {
      const normalized = allowed.toLowerCase();
      return host === normalized || host.endsWith(`.${normalized}`);
    });
  } catch {
    return false;
  }
}

export function extractVersionFromText(text, versionRegex) {
  if (!text || !versionRegex) return null;
  try {
    const match = text.match(new RegExp(versionRegex, 'i'));
    return match ? match[0].trim() : null;
  } catch {
    return null;
  }
}

export async function verifyGuidelineUrl(url, autoCheck = {}, fetcher = fetch) {
  const trustedHosts = autoCheck.trustedHosts || [];
  const headers = {
    'User-Agent': USER_AGENT,
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  };

  let response;
  let bodySnippet = '';
  try {
    response = await fetcher(url, {
      method: 'HEAD',
      redirect: 'follow',
      headers,
      signal: AbortSignal.timeout(15000),
    });
    if ([403, 405, 501].includes(response.status)) {
      response = await fetcher(url, {
        method: 'GET',
        redirect: 'follow',
        headers,
        signal: AbortSignal.timeout(15000),
      });
    }
    if (response.ok && response.headers.get('content-type')?.includes('text/html') && autoCheck.versionRegex) {
      try {
        const html = await response.text();
        bodySnippet = html.slice(0, 60000);
      } catch {
        bodySnippet = '';
      }
    }
  } catch (err) {
    return {
      status: 'unreachable',
      httpStatus: null,
      resolvedUrl: url,
      detectedVersion: null,
      shouldUpdatePrimaryUrl: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }

  const resolvedUrl = response.url || url;
  const redirected = resolvedUrl !== url;
  const trustedRedirect = redirected && isTrustedHost(resolvedUrl, trustedHosts);
  const detectedVersion = extractVersionFromText(bodySnippet, autoCheck.versionRegex);

  // Many medical societies return 403 to automated bots even when the page is live; distinguish 403 vs 404/5xx
  const reachable = response.ok || response.status === 403;
  return {
    status: reachable ? (redirected ? 'redirect' : 'ok') : 'unreachable',
    httpStatus: response.status,
    resolvedUrl,
    detectedVersion,
    shouldUpdatePrimaryUrl: Boolean(response.ok && trustedRedirect),
    error: reachable ? null : `HTTP ${response.status}`,
  };
}

export async function checkLatestPubmedGuideline(query, fetcher = fetch) {
  if (!query) return null;
  try {
    const searchUrl =
      'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&sort=pub+date&retmax=3&term=' +
      encodeURIComponent(query);
    const searchRes = await fetcher(searchUrl, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(15000),
    });
    if (!searchRes.ok) return null;
    const searchJson = await searchRes.json();
    const idList = searchJson?.esearchresult?.idlist;
    if (!Array.isArray(idList) || idList.length === 0) return null;

    const topId = String(idList[0]);
    const summaryUrl =
      'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&retmode=json&id=' +
      encodeURIComponent(topId);
    const sumRes = await fetcher(summaryUrl, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(15000),
    });
    if (!sumRes.ok) return { pmid: topId, title: null, pubdate: null };
    const sumJson = await sumRes.json();
    const record = sumJson?.result?.[topId];
    return {
      pmid: topId,
      title: typeof record?.title === 'string' ? record.title.trim() : null,
      pubdate: typeof record?.pubdate === 'string' ? record.pubdate.trim() : null,
    };
  } catch {
    return null;
  }
}

export async function draftBilingualUpdateNoteWithGlm(guidelineName, newTitle, pubdate, key, fetcher = fetch) {
  if (!key || !newTitle) return null;
  const system =
    'You are a bilingual (Simplified Chinese and English) oncology guideline editor. Given an official newly indexed guideline publication title and date, output a JSON object {"zh":"...","en":"..."} with one concise factual bullet each summarizing the newly detected edition. Keep English generic drug names (e.g. daraxonrasib, NALIRIFOX) verbatim in Chinese text. Do not invent clinical outcomes or drugs not present in the title. Return JSON only.';
  const user = JSON.stringify({ guideline: guidelineName, title: newTitle, pubdate: pubdate || '' });

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetcher('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(25000),
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: glmModel,
          temperature: 0.1,
          thinking: { type: 'disabled' },
          max_tokens: 512,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
        }),
      });
      if ((response.status === 429 || response.status === 503) && attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, (attempt + 1) * 2000));
        continue;
      }
      if (!response.ok) return null;
      const data = await response.json();
      const raw = data?.choices?.[0]?.message?.content;
      if (typeof raw !== 'string') return null;
      const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleaned);
      if (typeof parsed?.zh === 'string' && typeof parsed?.en === 'string' && parsed.zh.trim() && parsed.en.trim()) {
        return { zh: parsed.zh.trim(), en: parsed.en.trim() };
      }
      return null;
    } catch {
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, (attempt + 1) * 1500));
        continue;
      }
      return null;
    }
  }
  return null;
}

export async function syncGuidelinesSnapshot(snapshot, options = {}) {
  const {
    fetcher = fetch,
    now = new Date(),
    apiKey = glmKey(),
  } = options;

  const checkedAt = now.toISOString();
  const nextGuidelines = [];
  const summary = {
    total: snapshot.guidelines.length,
    ok: 0,
    redirect: 0,
    unreachable: 0,
    urlUpdates: 0,
    versionUpdates: 0,
  };

  for (const item of snapshot.guidelines) {
    const urlResult = await verifyGuidelineUrl(item.primaryURL, item.autoCheck, fetcher);
    const pubmed = await checkLatestPubmedGuideline(item.autoCheck?.pubmedQuery, fetcher);

    const updatedItem = structuredClone(item);
    if (urlResult.shouldUpdatePrimaryUrl && urlResult.resolvedUrl) {
      updatedItem.primaryURL = urlResult.resolvedUrl;
      summary.urlUpdates += 1;
    }

    const pubmedVersion = pubmed?.title
      ? extractVersionFromText(pubmed.title, item.autoCheck?.versionRegex)
      : null;
    const detectedVersion = urlResult.detectedVersion || pubmedVersion || item.verification?.detectedVersion || null;

    const prevPmid = item.verification?.latestPubmedId || null;
    const pubmedChanged = Boolean(pubmed?.pmid && prevPmid && pubmed.pmid !== prevPmid);
    const prevDetected = (item.verification?.detectedVersion || '').toLowerCase();
    const currentLabel = `${item.latestVersion?.zh || ''} ${item.latestVersion?.en || ''}`.toLowerCase();
    const detectedDiffers = Boolean(
      detectedVersion &&
        prevDetected &&
        detectedVersion.toLowerCase() !== prevDetected &&
        !currentLabel.includes(detectedVersion.toLowerCase())
    );
    const versionChanged = Boolean(pubmedChanged || detectedDiffers);

    if (versionChanged) {
      summary.versionUpdates += 1;
      if (detectedVersion && /^Version\s+\d+\.20\d{2}$/i.test(detectedVersion)) {
        updatedItem.latestVersion = { zh: detectedVersion, en: detectedVersion };
      }
      if (pubmed?.pubdate) {
        updatedItem.releaseDate = {
          zh: `${pubmed.pubdate}（自动监测更新）`,
          en: `${pubmed.pubdate} (Auto-detected)`,
        };
      }
      if (pubmed?.pmid && pubmed?.title) {
        const note = await draftBilingualUpdateNoteWithGlm(item.name, pubmed.title, pubmed.pubdate, apiKey, fetcher);
        if (note) {
          updatedItem.keyUpdates.zh = [note.zh, ...updatedItem.keyUpdates.zh].slice(0, 5);
          updatedItem.keyUpdates.en = [note.en, ...updatedItem.keyUpdates.en].slice(0, 5);
        }
        const pmidUrl = `https://pubmed.ncbi.nlm.nih.gov/${pubmed.pmid}/`;
        const existingLinks = updatedItem.secondaryURLs || [];
        if (!existingLinks.some((link) => link.url === pmidUrl)) {
          updatedItem.secondaryURLs = [
            {
              label: {
                zh: `最新 PubMed 索引 (PMID ${pubmed.pmid})`,
                en: `Latest PubMed Record (PMID ${pubmed.pmid})`,
              },
              url: pmidUrl,
            },
            ...existingLinks,
          ];
        }
      }
    }

    updatedItem.verification = {
      checkedAt,
      status: urlResult.status,
      httpStatus: urlResult.httpStatus,
      resolvedUrl: urlResult.resolvedUrl,
      detectedVersion,
      versionChanged,
      latestPubmedId: pubmed?.pmid || item.verification?.latestPubmedId || null,
      latestPubmedTitle: pubmed?.title || item.verification?.latestPubmedTitle || null,
      error: urlResult.error,
    };

    if (urlResult.status === 'ok') summary.ok += 1;
    else if (urlResult.status === 'redirect') summary.redirect += 1;
    else summary.unreachable += 1;

    nextGuidelines.push(updatedItem);
  }

  return {
    snapshot: {
      schemaVersion: snapshot.schemaVersion || 2,
      updatedAt: checkedAt,
      schedule: 'monthly',
      nextScheduledCheck: computeNextMonthlyCheckIso(now),
      guidelines: nextGuidelines,
    },
    summary,
  };
}

function loadCurrentSnapshot() {
  if (existsSync(SNAPSHOT_PATH)) {
    try {
      const parsed = JSON.parse(readFileSync(SNAPSHOT_PATH, 'utf8'));
      if (Array.isArray(parsed?.guidelines) && parsed.guidelines.length > 0) {
        return parsed;
      }
    } catch {
      // Fall back to baseline
    }
  }
  return structuredClone(BASELINE_GUIDELINES_SNAPSHOT);
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const shouldWrite = args.has('--write');
  const initOnly = args.has('--init');

  if (initOnly) {
    mkdirSync(path.dirname(SNAPSHOT_PATH), { recursive: true });
    writeFileSync(SNAPSHOT_PATH, `${JSON.stringify(BASELINE_GUIDELINES_SNAPSHOT, null, 2)}\n`, 'utf8');
    console.log(`Initialized ${SNAPSHOT_PATH} (${BASELINE_GUIDELINES_SNAPSHOT.guidelines.length} guidelines)`);
    return;
  }

  const current = loadCurrentSnapshot();
  const { snapshot, summary } = await syncGuidelinesSnapshot(current);
  console.log(JSON.stringify({ mode: shouldWrite ? 'write' : 'dry-run', summary }, null, 2));

  if (shouldWrite) {
    mkdirSync(path.dirname(SNAPSHOT_PATH), { recursive: true });
    writeFileSync(SNAPSHOT_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
    console.log(`Wrote updated snapshot to ${SNAPSHOT_PATH}`);
  }
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  main().catch((err) => {
    console.error('Guidelines sync failed:', err);
    process.exitCode = 1;
  });
}
