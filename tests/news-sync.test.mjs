import test from 'node:test';
import assert from 'node:assert/strict';
import { feeds, selectNews, prepareNews } from '../scripts/sync-news.mjs';
const now = Date.parse('2026-12-27');
const item = {title:'Pancreatic cancer 2026',link:'https://pancan.org/news/t?utm_source=feed',isoDate:'2026-12-22'};
test('source allowlist, dates, relevance and canonical dedup',()=>{
  const rows = selectNews(feeds[0],[item,item,...[{link:'https://other.example/'},{title:'Pancreatic cancer fundraiser'},
    {title:'Holiday message'},{isoDate:'2027-01-01'},{isoDate:'2020-01-01'}].map(x=>({...item,...x}))],now);
  assert.equal(rows.length,1);
  assert.equal(rows[0].canonical_url,'https://pancan.org/news/t');
});
test('unchanged news skips GLM and invalid new versions preserve the previous row',async()=>{
  const rows=selectNews(feeds[0],[item],now);
  const {changed}=await prepareNews(rows,[],async()=> '胰腺癌 2026');
  assert.equal(changed.length,1);
  assert.deepEqual(await prepareNews(rows,changed,assert.fail),{changed:[],failures:0});
  const update=selectNews(feeds[0],[{...item,title:'Pancreatic cancer 2025'}],now);
  assert.deepEqual(await prepareNews(update,changed,async()=> '缺失数字'),{changed:[],failures:1});
});

import { trialTitles, validateLine, titleModel } from '../scripts/lib/glmTitles.ts';
test('reject appended paragraphs and lost drug names or trial identifiers', async()=>{
  assert.throws(()=>validateLine('Research','研究\n\n额外摘要'));
  assert.throws(()=>validateLine('Access to daraxonrasib','新药准入'));
  const mock = values => async()=>Response.json({model:titleModel,choices:[{finish_reason:'stop',message:{content:JSON.stringify(values)}}]});
  const input=['KRAS G12D study','Trial NCT12345678'];
  await assert.rejects(trialTitles(input,'mock',mock(['研究'])));
  assert.deepEqual(await trialTitles(input,'mock',mock(['KRAS G12D 研究','临床试验'])),['KRAS G12D 研究',null]);
});

test('realtime function rejects non-registry IDs and arbitrary user text before any request', async()=>{
  const {main} = await import('../cloudfunctions/translate-trial/entry.ts');
  for (const request of [{recordKey:'manual-1'},{recordKey:'pancreatic:NCT:NCT00001254',text:'private'}, {recordKey:'pancreatic:NCT:NCT00001254&select=*'}]) {
    assert.deepEqual(await main(request),{error:'invalid'});
  }
});

test('static fallback publish includes only relevant public titles and fields',async()=>{
  const {readFile}=await import('node:fs/promises');
  const read=async name=>JSON.parse(await readFile(new URL('../public/snapshots/'+name+'.json',import.meta.url),'utf8'));
  const titles=await read('titles');
  assert.ok(titles.length>0);
  for(const row of titles){
    assert.deepEqual(Object.keys(row).sort(),['record_key','title','title_zh']);
    assert.match(row.record_key,/:NCT:NCT\d{8}$/);
    assert.match(row.title_zh,/[一-鿿]/);
  }
  for (const row of await read('news')){
    assert.deepEqual(Object.keys(row.payload),['translationZh']);
    assert.ok(feeds.some(f=>f.key===row.source_key && new URL(f.url).origin===new URL(row.canonical_url).origin));
  }
});
