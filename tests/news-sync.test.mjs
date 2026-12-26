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
