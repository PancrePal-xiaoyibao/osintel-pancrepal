import { createCloudBaseRdbClient } from './trials-db-writer.mjs';
import { trialTitles, titleModel } from './lib/glmTitles.ts';
import { glmKey } from './lib/glmNews.ts';

async function run() {
  const key = glmKey();
  const write = process.argv.includes('--write-db');
  const limit = Number(process.env.TRIAL_TITLE_LIMIT || 8);
  if (!key || !process.env.CLOUDBASE_ENV_ID || !process.env.CLOUDBASE_SERVICE_KEY || !Number.isInteger(limit) || limit < 1 || limit > 160) throw Error('configuration');
  const db = await createCloudBaseRdbClient();
  const result = await db.from('v1_trial_translation_queue').select('title,title_hash,pancreatic,snapshot_date')
    .order('pancreatic',{ascending:false}).order('snapshot_date',{ascending:false}).order('title_hash').limit(limit);
  if (result.error || !Array.isArray(result.data)) throw Error('queue');
  let accepted = 0;
  for (let offset=0;offset<result.data.length;offset+=8) {
    const batch = result.data.slice(offset,offset+8);
    let values;
    for (let attempt=0;attempt<3;attempt++) {
      try {
        values = await trialTitles(batch.map(row=>row.title),key);
        break;
      } catch (error) {
        if (attempt===2) throw Error(error.message==='GLM HTTP 429'?'rate limit':'translation');
        await new Promise(resolve=>setTimeout(resolve,15000*(attempt+1)));
      }
    }
    const rows = batch.map((item,i)=>({title_hash:item.title_hash,original_title:item.title,title_zh:values[i],
      model:titleModel,updated_at:new Date().toISOString()}));
    if (write) {
      const {error} = await db.from('osintel_trial_translations').upsert(rows,{onConflict:'title_hash'});
      if (error) throw Error('write');
    }
    accepted += values.filter(Boolean).length;
    console.log(JSON.stringify({write,processed:offset+batch.length,accepted}));
    if (offset+8<result.data.length) await new Promise(resolve=>setTimeout(resolve,4000));
  }
  if (accepted < result.data.length) process.exitCode=1;
}
run().catch(error=>{
  console.error(['configuration','queue','translation','rate limit','write'].includes(error.message)?error.message:'Trial translation failed');
  process.exitCode=1;
});
