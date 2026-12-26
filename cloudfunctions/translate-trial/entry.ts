import { trialTitles } from '../../scripts/lib/glmTitles.ts';

const cache = new Map<string, string>();
let busy = false;
let lastStarted = 0;

export async function main(event: {recordKey?:string}) {
  const id = event?.recordKey;
  if (!id || typeof id !== 'string' || Object.keys(event).length !== 1 ||
    !/^(pancreatic|lung|ovarian|breast|biliary|gastric):NCT:NCT\d{8}$/.test(id)) return {error:'invalid'};
  if (busy) return {error:'busy'};
  busy = true;
  try {
    const base = 'https://adequate-crane-d9g1u83s670d801d0.api.tcloudbasegateway.com/v1/rdb/rest/';
    const headers = {Authorization:'Bearer '+process.env.PUBLIC_READ_KEY};
    const query = new URLSearchParams({select:'title',record_key:'eq.'+id,limit:'1'});
    const res = await fetch(base+'osintel_trial_entries?'+query,{headers,signal:AbortSignal.timeout(6000)});
    if (!res.ok) return {error:'lookup'};
    const title = (await res.json())[0]?.title;
    if (typeof title !== 'string' || !title.trim() || title.length>1000) return {error:'unknown'};
    let translation = cache.get(title);
    if (!translation) {
      if (Date.now()-lastStarted < 3000) return {error:'busy'};
      lastStarted = Date.now();
      [translation] = await trialTitles([title],process.env.GLM_API_KEY);
      if (!translation) return {error:'invalid'};
      if (cache.size>=200) cache.delete(cache.keys().next().value);
      cache.set(title,translation);
    }
    return {title,translation};
  } catch(e) {
    return {error:e.message==='GLM HTTP 429'?'busy':'unavailable'};
  } finally { busy=false; }
}
