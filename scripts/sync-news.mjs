import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import Parser from 'rss-parser';
import { completeTitles, headlinePrompt, validateLine } from './lib/glmTitles.ts';
import { glmKey, glmModel } from './lib/glmNews.ts';
import { translatePublic } from '../src/lib/publicTranslation.ts';
import { createCloudBaseRdbClient } from './trials-db-writer.mjs';

export const feeds = [
  { key: 'news_pancan', name: 'PanCAN', url: 'https://pancan.org/feed/' },
  { key: 'news_pcuk', name: 'Pancreatic Cancer UK', url: 'https://www.pancreaticcancer.org.uk/feed/' },
];
const hash = value => createHash('sha256').update(value).digest('hex');

export function selectNews(feed, items, now = Date.now()) {
  const rows = new Map();
  for (const item of items) {
    const title = item.title?.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    const time = Date.parse(item.isoDate);
    if (!title || title.length > 350 || !Number.isFinite(time) || time > now || now-time > 30*86400000) continue;
    if (!/pancreatic cancer|PDAC|treatment|daraxonrasib|clinical trial|diagnos|symptom|screening|chemotherapy|patient care|KRAS|surgery/i.test(title)) continue;
    if (/fundrais|donat|funding|marathon|volunteer|affiliate|awards?|in memory|raised|giving tuesday|in vitro|mice|cell lines?/i.test(title)) continue;
    if (!URL.canParse(item.link)) continue;
    const url = new URL(item.link);
    if (url.origin !== new URL(feed.url).origin || url.username || url.password || url.pathname === '/') continue;
    url.hash = '';
    for (const param of [...url.searchParams.keys()]) if (/^(utm_|fbclid|gclid)/i.test(param)) url.searchParams.delete(param);
    const id = hash(url.href);
    rows.set(id, {
      news_id: id, source_key: feed.key, canonical_url: url.href, title,
      language_code: 'en', published_at: new Date(time).toISOString(), content_hash: hash(title),
    });
  }
  return [...rows.values()].sort((a,b) => b.published_at.localeCompare(a.published_at));
}

async function checked(query) {
  const result = await query;
  if (result.error) throw Error('database');
  return result.data || [];
}

export async function prepareNews(rows, previous, translate) {
  const changed = [];
  let failures = 0;
  for (const row of rows) {
    const old = previous.find(x => x.news_id === row.news_id);
    const reuse = old?.content_hash === row.content_hash && old.payload?.translationZh;
    if (reuse && Date.parse(old.published_at) === Date.parse(row.published_at)) continue;
    try {
      const translationZh = reuse || await translatePublic({id:row.news_id,title:row.title}, 'zh-CN', translate, glmModel);
      changed.push({...row, payload: {translationZh, model: glmModel}, updated_at:new Date().toISOString()});
    } catch {
      failures++;
    }
  }
  return {changed, failures};
}

async function main() {
  const write = process.argv.includes('--write-db');
  const key = glmKey();
  if (!key || !process.env.CLOUDBASE_SERVICE_KEY || !process.env.CLOUDBASE_ENV_ID) throw Error('configuration');
  const db = await createCloudBaseRdbClient();
  const parser = new Parser();
  let incomplete = false;
  for (const feed of feeds) {
    const started = new Date().toISOString();
    const source = {source_key:feed.key,dataset_kind:'news',display_name:feed.name,endpoint_url:feed.url,check_interval_minutes:720};
    let seen = 0, count = 0, error = null;
    try {
      const response = await fetch(feed.url, {signal:AbortSignal.timeout(20000), redirect:'error'});
      if (!response.ok) throw Error('source');
      const {items} = await parser.parseString(await response.text());
      if (!items?.some(x=>x.title && x.link && x.isoDate)) throw Error('source');
      const rows = selectNews(feed,items);
      seen = rows.length;
      const previous = seen ? await checked(db.from('osintel_news_items')
        .select('news_id,content_hash,published_at,payload').in('news_id',rows.map(row=>row.news_id))) : [];
      const {changed,failures} = await prepareNews(rows,previous,async text => {
        for (let attempt=0; ; attempt++) {
          try { return validateLine(text,await completeTitles(key,headlinePrompt,text)); }
          catch (e) {
            if (attempt >= 2 || !['GLM HTTP 429','invalid'].includes(e.message) && e.name !== 'TimeoutError') throw e;
            await new Promise(resolve=>setTimeout(resolve,15000*(attempt+1)));
          }
        }
      });
      if (write) {
        await checked(db.from('osintel_data_sources').upsert(source,{onConflict:'source_key'}));
        if (changed.length) await checked(db.from('osintel_news_items').upsert(changed,{onConflict:'news_id'}));
      }
      count = changed.length;
      if (failures) error = 'TRANSLATION_FAILED';
    } catch (e) {
      error = e.message === 'database' ? 'DATABASE_ERROR' : 'FEED_ERROR';
    }
    console.log(JSON.stringify({source:feed.key,write,eligible:seen,changed:count,error}));
    if (error) incomplete = true;
    if (write) {
      const now = new Date().toISOString();
      await checked(db.from('osintel_data_sources').upsert({...source, last_attempt_at:now,updated_at:now,
        freshness_status:error?'stale':'fresh',last_error_code:error,...(!error?{last_success_at:now}:{})},{onConflict:'source_key'}));
      await checked(db.from('osintel_sync_runs').insert({source_key:feed.key,dataset_kind:'news',
        trigger_kind:process.env.GITHUB_EVENT_NAME==='schedule'?'schedule':'manual',
        status:error?(count?'partial':'failed'):'success',records_seen:seen,records_changed:count,
        started_at:started,finished_at:now,error_code:error}));
    }
  }
  if (incomplete) process.exitCode=1;
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch(e => {console.error(e.message==='configuration'?'Missing secrets':'News sync failed');process.exitCode=1;});
}
