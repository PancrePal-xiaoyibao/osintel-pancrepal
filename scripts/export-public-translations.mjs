import {writeFile,rename} from 'node:fs/promises';
import {createCloudBaseRdbClient} from './trials-db-writer.mjs';
const kind = process.argv[2];
if (!['news','titles'].includes(kind)) throw Error('Unknown dataset');
const db = await createCloudBaseRdbClient();
const rows = [];
for (let offset=0; ;offset+=500) {
  const query = kind === 'news'
    ? db.from('osintel_news_items').select('news_id,source_key,title,published_at,canonical_url,updated_at,payload')
      .in('source_key',['news_pancan','news_pcuk']).gte('published_at',new Date(Date.now()-30*86400000).toISOString()).order('news_id')
    : db.from('v1_trial_titles_zh').select('record_key,title,title_zh').order('record_key');
  const {data,error} = await query.range(offset,offset+499);
  if (error || !Array.isArray(data)) throw Error('Public export failed');
  for (const item of data) {
    if (kind==='news') {
      if (!item.payload?.translationZh) throw Error('Missing news translation');
      item.payload={translationZh:item.payload.translationZh};
    }
    rows.push(item);
  }
  if (data.length<500) break;
}
if (!rows.length) throw Error('Refusing to replace snapshot with empty results');
const file = 'public/snapshots/'+kind+'.json';
await writeFile(file+'.tmp',JSON.stringify(rows,null,2)+'\n');
await rename(file+'.tmp',file);
console.log(kind,rows.length);
