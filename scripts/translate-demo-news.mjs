import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { INITIAL_OSINT_FEED } from '../src/seed-data.ts';
import { publicNews, translatePublic } from '../src/lib/publicTranslation.ts';
import { generateZh, glmKey, glmModel } from './lib/glmNews.ts';

const key = glmKey();
if (!key) throw Error('Missing GLM_API_KEY');
const output = new URL('../src/lib/news/demoZh.json', import.meta.url);
const previous = JSON.parse(await readFile(output, 'utf8'));
const rows = {};
const cache = new URL('../data/glm-demo/', import.meta.url);
await mkdir(cache, { recursive: true });
const revision = await readFile(new URL('./lib/glmNews.ts', import.meta.url));

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function generate(text) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await generateZh(text, key);
    } catch (error) {
      if ((error.message !== 'GLM HTTP 429' && error.name !== 'TimeoutError') || attempt >= 2) throw error;
      await wait(10000 * (attempt + 1));
    }
  }
}
for (const item of INITIAL_OSINT_FEED) {
  if (!item.id.startsWith('sample-') || !publicNews(item)) throw Error('Expected public demo news');
  const digest = createHash('sha256').update(revision).update(JSON.stringify([item.id,item.title,item.summary])).digest('hex');
  // Keep previously reviewed wording while the input and prompt are unchanged.
  if (previous[item.id]?.digest === digest) {
    rows[item.id] = previous[item.id];
    continue;
  }
  const path = new URL(digest + '.txt', cache);
  const saved = await readFile(path, 'utf8').catch(() => '');
  let translation;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      translation = await translatePublic(item, 'zh-CN', saved ? async () => saved : generate, glmModel);
      break;
    } catch (error) {
      if (error.message !== 'invalid' || attempt) throw error;
      await wait(3000);
    }
  }
  if (!saved) await writeFile(path, translation);
  rows[item.id] = { digest, title: item.title, summary: item.summary, translation };
  console.log(item.id, translation.length);
  if (!saved) await wait(3500);
}
const temp = new URL(output.href + '.tmp');
await writeFile(temp, JSON.stringify(rows, null, 2) + '\n');
await rename(temp, output);
