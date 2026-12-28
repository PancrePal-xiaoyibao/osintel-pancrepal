import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequest } from '../edge-functions/api/auth.js';
import { edgeEmailClient, edgeEmail } from '../src/lib/edgeEmail.ts';

const origin = 'https://test.example.org';
const env = { VITE_CLOUDBASE_ENV_ID: 'test-env', VITE_EDGE_EMAIL_AUTH: 'true' };
const headers = { Origin: origin, 'X-OSIntel-Auth': '1', 'Content-Type': 'application/json' };
const submit = (data, extra = {}, config = env) => onRequest({
  request: new Request(origin + '/api/auth', {
    method: 'POST', headers: { ...headers, ...extra }, body: JSON.stringify(data),
  }), env: config,
});

test('deny disabled, foreign, invalid and unknown actions without outbound requests', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', () => assert.fail('unexpected request'));
  assert.equal((await submit({}, {}, {})).status, 503);
  assert.equal((await submit({}, { Origin: 'https://other.example.org' })).status, 403);
  assert.equal((await submit({}, { 'X-OSIntel-Auth': '' })).status, 403);
  assert.equal((await submit({ action: 'redirect', email: 'a@example.org' })).status, 400);
  assert.equal((await submit({ action: 'session' })).status, 200);
  assert.equal(upstream.mock.callCount(), 0);
});

test('client and edge handle login, refresh, verification, register and logout without exposing tokens', async t => {
  let cookie = '';
  const calls = [];
  const email = 'demo@example.org';
  let accountEmail = email;
  const client = edgeEmailClient();
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === '/api/auth') {
      const result = await submit(JSON.parse(options.body), { ...options.headers, Cookie: cookie });
      const set = result.headers.get('Set-Cookie');
      if (set) {
        assert.match(set, /Secure; HttpOnly; SameSite=Strict/);
        cookie = set.split(';')[0];
      }
      assert.match(result.headers.get('Cache-Control'), /no-store/);
      assert.doesNotMatch(await result.clone().text(), /fixture-token|private-refresh/);
      return result;
    }
    const base = 'https://test-env.api.tcloudbasegateway.com/auth/v1/';
    assert.ok(url.startsWith(base));
    const path = url.slice(base.length);
    const body = options.body && JSON.parse(options.body);
    calls.push({ path, body });
    if (path === 'user/me') {
      assert.equal(options.headers.Authorization, 'Bearer fixture-token');
      return Response.json({ sub: 'member', email: accountEmail });
    }
    if (path === 'verification') return Response.json({ verification_id: 'test-id' });
    if (path === 'verification/verify') {
      assert.deepEqual(body, { verification_id: 'test-id', verification_code: '001234' });
      return Response.json({ verification_token: 'test-verified' });
    }
    if (path === 'revoke') return new Response(null, { status: 204 });
    assert.ok(['signin', 'signup'].includes(path));
    return Response.json({ access_token: 'fixture-token', refresh_token: 'private-refresh' });
  });
  await client.signInWithPassword({ email, password: 'example' });
  assert.deepEqual(calls[0].body, { username: email, password: 'example' });
  assert.equal((await edgeEmail({ action: 'session' })).account.uid, 'cloudbase:member');
  await client.signOut();
  assert.equal((await edgeEmail({ action: 'session' })).account, null);
  const login = await client.signInWithOtp({ email });
  assert.equal(calls.at(-1).body.target, 'USER');
  await login.data.verifyOtp({ token: '001234' });
  assert.equal(calls.at(-2).path, 'signin');
  await assert.rejects(client.signInWithOtp({ email }), /limit/);
  const register = await client.signUp({ email: 'new@example.org', password: 'example' });
  assert.equal(calls.at(-1).body.target, 'ANY');
  assert.ok(!calls.at(-1).body.password);
  accountEmail = 'new@example.org';
  await register.data.verifyOtp({ token: '001234' });
  assert.equal(calls.at(-2).path, 'signup');
  assert.equal((await edgeEmail({ action: 'session' })).account.email, accountEmail);
  await assert.rejects(client.signInWithPassword({ email, password: 'example' }), /unavailable/);
});

test('reject anonymous identities, drop expired cookies and hide upstream errors', async t => {
  const body = { action: 'login', email: 'other@example.org', password: 'example' };
  t.mock.method(globalThis, 'fetch', async url => url.endsWith('/signin')
    ? Response.json({ access_token: 'test' })
    : Response.json({ sub: 'guest', name: 'anonymous', email: body.email }));
  assert.equal((await submit(body)).status, 503);
  globalThis.fetch.mock.mockImplementation(() => Response.json({ error: 'sensitive' }, { status: 401 }));
  const result = await submit({ action: 'session' }, { Cookie: '__Host-osintel=expired' });
  assert.match(result.headers.get('Set-Cookie'), /Max-Age=0/);
  assert.deepEqual(await result.json(), { account: null });
  const denied = await submit(body);
  assert.equal(denied.status, 401);
  assert.doesNotMatch(await denied.text(), /sensitive/);
});
