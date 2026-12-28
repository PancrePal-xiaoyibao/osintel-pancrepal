import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

async function form(region, configured, language = 'ZH') {
  const env = configured === 'edge' ? { VITE_EDGE_EMAIL_AUTH: 'true', VITE_CLOUDBASE_ENV_ID: 'test' } : configured ? { VITE_CLOUDBASE_ENV_ID: 'test', VITE_CLOUDBASE_ACCESS_KEY: 'test' } : {};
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
    assert.match(other, /暂未开放/);
    assert.doesNotMatch(other, /type="password"/);
  }
});

test('demo access stays visible with and without CloudBase', async () => {
  for (const configured of [true, false, 'edge']) {
    const html = await form('cn', configured);
    assert.match(html, /极速一键模拟登录/);
    assert.equal(html.includes('使用邮箱验证码'), Boolean(configured));
  }
});

async function emailFlow(client) {
  const bundle = await build({
    entryPoints: ['src/lib/cloudEmailAuth.ts'], platform: 'node', format: 'cjs',
    bundle: true, write: false, packages: 'external',
    define: {
      'import.meta.env': JSON.stringify({ VITE_CLOUDBASE_ENV_ID: 'test', VITE_CLOUDBASE_ACCESS_KEY: 'test' }),
      'location.search': JSON.stringify('?account=cn'),
    },
    supported: { 'dynamic-import': false },
  });
  const mod = {};
  new Function('module', 'require', bundle.outputFiles[0].text)(mod, name => {
    assert.equal(name, '@cloudbase/js-sdk');
    return { init: () => ({ auth: () => client }) };
  });
  return mod.exports.submitCloudEmail;
}

test('email code uses existing accounts only and requires a non-anonymous session', async () => {
  let user = { id: 'guest', is_anonymous: true };
  const submit = await emailFlow({
    signInWithOtp: async params => {
      assert.deepEqual(params, { email: 'tester@example.org', options: { shouldCreateUser: false } });
      return { data: { verifyOtp: async ({ token }) => token === '001234' ? { data: {} } : { error: Error('invalid') } } };
    },
    getSession: async () => ({ data: { session: { user } } }),
  });
  const challenge = await submit({ mode: 'code', email: ' tester@example.org ' });
  assert.equal(challenge.step, 'verify');
  const verify = token => submit({ mode: 'verify', verify: challenge.verify, registration: false, token });
  await assert.rejects(verify('  '), /Missing/);
  await assert.rejects(verify('111'), /invalid/);
  await assert.rejects(verify('001234'), /Session unavailable/);
  user = { id: 'real', email: 'tester@example.org' };
  const signedIn = await verify(' 001234 ');
  assert.equal(signedIn.account.uid, 'cloudbase:real');
});

test('registration with no session returns to login and password sign-in checks SDK errors', async () => {
  let session = null;
  const submit = await emailFlow({
    signUp: async () => ({ data: { verifyOtp: async () => ({ data: {} }) } }),
    signInWithPassword: async ({ password }) => {
      if (password !== 'fixture') return { error: Error('denied') };
      session = { user: { id: 'member' } };
      return { data: { session } };
    },
    getSession: async () => ({ data: { session } }),
  });
  const credentials = { email: 'tester@example.org', password: 'fixture' };
  const { verify } = await submit({ mode: 'register', ...credentials });
  assert.equal((await submit({ mode: 'verify', token: '123', verify, registration: true })).step, 'login');
  await assert.rejects(submit({ mode: 'login', ...credentials, password: 'wrong' }), /denied/);
  assert.equal((await submit({ mode: 'login', ...credentials })).step, 'signedIn');
});
