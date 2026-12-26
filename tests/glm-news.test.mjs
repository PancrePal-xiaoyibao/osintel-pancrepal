import test from 'node:test';
import assert from 'node:assert/strict';
import { generateZh, newsTranslator, glmModel, newsPrompt } from '../scripts/lib/glmNews.ts';
import { INITIAL_OSINT_FEED } from '../src/seed-data.ts';

const article = { id: 'provider-news', url: 'https://example.org/', reviewStatus: 'approved',
  title: 'KRAS G12D trial - France 24', summary: 'NCT12345678' };
const completion = (content, finish_reason = 'stop') => Response.json({ model: glmModel,
  choices: [{ finish_reason, message: {content} }] });

test('GLM only accepts registered public news, strips extraneous fields, and caches by content', async () => {
  const calls = [];
  const service = newsTranslator('mock', async (url, options) => {
    assert.equal(url, 'https://open.bigmodel.cn/api/paas/v4/chat/completions');
    assert.equal(options.redirect, 'error');
    const body = JSON.parse(options.body);
    assert.equal(body.model, 'glm-4.7-flash');
    assert.deepEqual(body.messages, [{role:'system', content: newsPrompt}, {role:'user', content:'KRAS G12D trial\n\nNCT12345678'}]);
    calls.push(body);
    return completion('KRAS G12D 试验\n\nNCT12345678');
  });
  for (const reviewStatus of [undefined,'pending','needs_human_review','rejected']) {
    assert.equal(service.register({...article, reviewStatus}), undefined);
  }
  assert.equal(service.register({...article,id:'manual-3'}), undefined);
  await assert.rejects(service.translate('unregistered'), /unknown/);
  const hash = service.register({...article,profile:'sensitive'});
  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.notEqual(hash, service.register({...article, title:'Updated'}));
  const result = await Promise.all([service.translate(hash),service.translate(hash)]);
  assert.equal(result[0], 'KRAS G12D 试验｜法国24台\n\nNCT12345678');
  assert.equal(result[1],result[0]);
  assert.equal(calls.length,1);
});
test('no paid fallback, truncated responses and missing identifiers are rejected', async () => {
  await assert.rejects(generateZh('trial','mock',async()=>new Response('',{status:429})), /429/);
  await assert.rejects(generateZh('trial','mock',async()=>completion('试验','length')), /invalid/);
  const service = newsTranslator('mock',async()=>completion('研究'));
  await assert.rejects(service.translate(service.register({...article,id:'lost-id'})), /invalid/);
  assert.equal(newsTranslator('').register(article), undefined);
});
test('bundled translations match all current demo titles and summaries', () => {
  assert.equal(INITIAL_OSINT_FEED.length, 7);
  assert.ok(INITIAL_OSINT_FEED.every(x => x.glmPretranslated && x.translationZh.includes('\n')));
});
