import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

async function form(region, configured, language = 'ZH') {
  const env = configured ? { VITE_CLOUDBASE_ENV_ID: 'test', VITE_CLOUDBASE_ACCESS_KEY: 'test' } : {};
  const bundle = await build({
    entryPoints: ['src/components/UserAuth.tsx'], platform: 'node', format: 'cjs',
    bundle: true, write: false, packages: 'external',
    define: { 'import.meta.env': JSON.stringify(env), 'location.search': JSON.stringify('?account=' + region) },
  });
  const mod = {};
  new Function('module', 'require', bundle.outputFiles[0].text)(mod, createRequire(import.meta.url));
  return renderToStaticMarkup(React.createElement(mod.exports.default, { language, isInline: true }));
}

test('CloudBase shows email signup and login only in configured domestic builds', async () => {
  const html = await form('cn', true);
  assert.match(html, />邮箱注册</);
  assert.match(html, />邮箱登录</);
  assert.match(html, /type="password"/);
  assert.doesNotMatch(html, /使用 Google|暂未开放登录/);
  assert.match(await form('cn', true, 'EN'), />Sign up</);
  for (const other of [await form('cn', false), await form('global', true)]) {
    assert.match(other, /暂未开放登录/);
    assert.doesNotMatch(other, /type="password"/);
  }
});
