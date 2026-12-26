import test from 'node:test';
import assert from 'node:assert/strict';
import { therapies, matchesTherapy, groups } from '../src/lib/therapyEvidence.ts';
import { localTranslator } from '../src/lib/localTranslator.ts';
import { publicNews, translatePublic, translationPrompt } from '../src/lib/publicTranslation.ts';
import { TRANSLATIONS } from '../src/translations.ts';

test('each therapy has bilingual evidence and a source, and name search preserves distinct mechanisms', () => {
  assert.equal(new Set(therapies.map(d => d.name)).size, therapies.length);
  for (const row of therapies) {
    assert.ok(groups[row.group]);
    assert.ok(row.evidence[0] && row.evidence[1]);
    assert.ok(row.refs.length);
    for (const [, url] of row.refs) assert.equal(new URL(url).protocol, 'https:');
  }
  const find = q => therapies.filter(d => matchesTherapy(d,q));
  assert.match(find('GF375')[0].name, /GFH375/);
  assert.match(find('gf276')[0].name, /GFH276/);
  assert.equal(find('B7H3')[0].group, 'adc');
  assert.deepEqual(find('CLDN18.2').map(d => d.group).sort(), ['adc','cell','immune']);
  assert.equal(find('NCT06625320')[0].target, 'RAS(ON) · Multi-RAS');
  assert.equal(find('RMC-055').length, 0);
});

test('language catalog parity and public item boundary', () => {
  assert.deepEqual(Object.keys(TRANSLATIONS.ZH).sort(), Object.keys(TRANSLATIONS.EN).sort());
  const news = {id:'news1', url:'https://pubmed.ncbi.nlm.nih.gov/'};
  assert.equal(publicNews(news),true);
  assert.equal(publicNews({...news, reviewStatus:'pending'}),false);
  assert.equal(publicNews({...news, id:'manual-1'}),false);
});

test('deduplicate concurrent translations and invalidate on language or text changes', async () => {
  const item = {id:'study',title:'KRAS G12D NCT12345678', profile:'private', apiKey:'sensitive'};
  const prompts = [];
  const generate = async prompt => { prompts.push(prompt); return '译文 KRAS G12D NCT12345678'; };
  await Promise.all([1,2].map(() => translatePublic(item, 'zh-CN', generate)));
  assert.equal(prompts.length,1);
  assert.doesNotMatch(prompts[0], /private|sensitive/);
  await translatePublic(item, 'en', generate);
  await translatePublic({...item,summary:'Changed'}, 'zh-CN', generate);
  assert.equal(prompts.length,3);
});

test('reject lost identifiers, do not cache failure or truncate long inputs', async () => {
  const item = {id:'test',title:'KRAS G12D NCT12345678'};
  await assert.rejects(translatePublic(item, 'en', async () => 'missing'));
  assert.equal(await translatePublic(item, 'en', async () => item.title),item.title);
  assert.throws(() => translatePublic({...item,summary:'x'.repeat(4100)}, 'en', assert.fail), /tooLong/);
});

test('local model requires explicit download consent and releases the translator', async () => {
  let created = 0;
  let destroyed = 0;
  const api = {
    availability: async () => 'downloadable',
    async create(pair) {
      created++;
      assert.deepEqual(pair, {sourceLanguage:'en',targetLanguage:'zh'});
      return { translate: async () => '试验', destroy() { destroyed++; } };
    },
  };
  await assert.rejects(localTranslator('trial', 'zh-CN', false, api), /download/);
  assert.equal(created, 0);
  assert.equal(await localTranslator('trial', 'zh-CN', true, api), '试验');
  assert.equal(destroyed, 1);
  assert.match(translationPrompt('试验', 'en'), /翻译成英文/);
  assert.match(translationPrompt('trial', 'zh-CN'), /翻译成简体中文/);
});

test('pending public results stay local and private submissions are excluded', async () => {
  const {localNewsOnly} = await import('../src/lib/publicTranslation.ts');
  const news = { id: 'cached-1', reviewStatus: 'pending', url: 'https://example.org/article' };
  assert.equal(localNewsOnly(news), true);
  assert.equal(publicNews(news), false);
  assert.equal(localNewsOnly({...news, id: 'manual-2'}), false);
  assert.equal(localNewsOnly({...news, reviewStatus: 'rejected'}), false);
});
