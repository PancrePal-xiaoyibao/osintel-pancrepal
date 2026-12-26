import type { OSINTItem } from '../../types';
import { cloudPublicDatabase } from '../accountRegion';

const sources = {
  news_pancan: {host:'pancan.org', name:'PanCAN', country:'US'},
  news_pcuk: {host:'www.pancreaticcancer.org.uk', name:'Pancreatic Cancer UK', country:'UK'},
};

async function fromDatabase() {
  const db = await cloudPublicDatabase();
  const {data,error} = await db.from('osintel_news_items')
    .select('news_id,source_key,canonical_url,title,published_at,payload,updated_at')
    .in('source_key',Object.keys(sources))
    .gte('published_at',new Date(Date.now()-30*86400000).toISOString())
    .order('published_at',{ascending:false}).limit(100);
  if (error) throw error;
  return data;
}

export async function loadNewsSnapshot() {
  const data = await fromDatabase().catch(async () => {
    const response = await fetch('/snapshots/news.json', {cache:'no-cache'});
    if (!response.ok) throw Error('News snapshot unavailable');
    return response.json();
  });
  const items: OSINTItem[] = [];
  let updated = 0;
  for (const row of data || []) {
    if (!(Date.parse(row.published_at) >= Date.now()-30*86400000)) continue;
    const source = sources[row.source_key];
    if (!source || !row.title || !URL.canParse(row.canonical_url) ||
        new URL(row.canonical_url).origin !== 'https://'+source.host || typeof row.payload?.translationZh !== 'string') continue;
    items.push({
      id:'rss-'+row.news_id,title:row.title,url:row.canonical_url,publishedAt:row.published_at,
      summary:'',source:source.name,country:source.country,category:'patient_resource',
      entities:['PDAC'],importanceScore:0,evidenceLevel:'C',clickable:true,
      translationZh:row.payload.translationZh,glmPretranslated:true,
    });
    updated = Math.max(updated,Date.parse(row.updated_at)||0);
  }
  return {items, updatedAt:updated ? new Date(updated).toISOString() : null};
}
