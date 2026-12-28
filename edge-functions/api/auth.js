// EdgeOne Makers. Only CloudBase user endpoints, never an admin key or caller URL.
const cookieName = '__Host-osintel';
const attempts = new Map();

function reply(status, data, cookie) {
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' };
  if (cookie !== undefined) {
    headers['Set-Cookie'] = cookieName + '=' + cookie + '; Path=/; Secure; HttpOnly; SameSite=Strict';
    if (!cookie) headers['Set-Cookie'] += '; Max-Age=0';
  }
  return new Response(JSON.stringify(data), { status, headers });
}

// Best-effort per isolate. Provider quotas and platform rate limits still apply.
function limited(key, max) {
  const now = Date.now();
  let entry = attempts.get(key);
  if (!entry || entry.until <= now) {
    if (attempts.size >= 2000) {
      for (const [id, item] of attempts) if (item.until <= now) attempts.delete(id);
      if (attempts.size >= 2000) return true;
    }
    entry = { count: 0, until: now + 60000 };
    attempts.set(key, entry);
  }
  return ++entry.count > max;
}

async function invoke(base, path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch(base + path, {
    method: body ? 'POST' : 'GET', redirect: 'error', headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const error = new Error('CloudBase rejected request');
    error.status = response.status;
    throw error;
  }
  if (path === 'revoke') return;
  const data = await response.json();
  if (!data || data.error) throw new Error('Invalid response');
  return data;
}

async function profile(base, token) {
  const user = await invoke(base, 'user/me', null, token);
  const id = user.sub || user.uid;
  if (!id || user.is_anonymous || user.name === 'anonymous' || !user.email) {
    throw new Error('Email account required');
  }
  return { uid: 'cloudbase:' + id, email: user.email, displayName: user.email };
}

export async function onRequest({ request, env }) {
  const id = env.VITE_CLOUDBASE_ENV_ID;
  if (env.VITE_EDGE_EMAIL_AUTH !== 'true' || !/^[a-z0-9-]{4,80}$/.test(id || '')) {
    return reply(503, { error: 'unavailable' });
  }
  // The Makers local runtime rewrites request.url to a generated edgeone.site URL.
  const origin = env.EDGE_AUTH_ORIGIN || new URL(request.url).origin;
  if (request.method !== 'POST' || request.headers.get('Origin') !== origin ||
      request.headers.get('X-OSIntel-Auth') !== '1' ||
      request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') {
    return reply(403, { error: 'forbidden' });
  }
  const invalid = () => reply(400, { error: 'invalid' });
  if (Number(request.headers.get('Content-Length')) > 4096) return invalid();
  let input;
  try {
    const text = await request.text();
    if (text.length > 4096) return invalid();
    input = JSON.parse(text);
  } catch { return invalid(); }
  const { action, email, password, code, verificationId } = input || {};
  const base = 'https://' + id + '.api.tcloudbasegateway.com/auth/v1/';
  const session = (request.headers.get('Cookie') || '').split(/;\s*/)
    .find(value => value.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
  try {
    if (action === 'logout') {
      if (session) {
        try { await invoke(base, 'revoke', { token: session }); }
        catch { return reply(200, { account: null, revoked: false }, ''); }
      }
      return reply(200, { account: null, revoked: true }, '');
    }
    if (action === 'session') {
      return reply(200, { account: session ? await profile(base, session) : null });
    }
    if (!['login', 'register', 'code', 'verify', 'confirm'].includes(action) ||
        typeof email !== 'string' || email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return invalid();
    const address = email.toLowerCase();
    if (limited('total', 120) || limited('account:' + address, 12)) return reply(429, { error: 'limit' });
    if (action === 'register' || action === 'code') {
      if (limited('send', 10) || limited('send:' + address, 1)) return reply(429, { error: 'limit' });
      const challenge = await invoke(base, 'verification', {
        email, usage: 'email', target: action === 'code' ? 'USER' : 'ANY',
      });
      if (!challenge.verification_id) throw new Error('Missing challenge');
      return reply(200, { verificationId: challenge.verification_id });
    }
    if (action !== 'verify' && (typeof password !== 'string' || !password || password.length > 256)) return invalid();
    let credentials;
    if (action === 'login') {
      credentials = await invoke(base, 'signin', { username: email, password });
    } else {
      if (typeof verificationId !== 'string' || !verificationId || verificationId.length > 1024 ||
          typeof code !== 'string' || !/^\d{4,10}$/.test(code)) return invalid();
      const { verification_token } = await invoke(base, 'verification/verify', {
        verification_id: verificationId, verification_code: code,
      });
      if (!verification_token) throw new Error('Missing verification');
      credentials = action === 'confirm'
        ? await invoke(base, 'signup', { email, password, verification_token })
        : await invoke(base, 'signin', { username: email, verification_token });
    }
    const token = credentials.access_token;
    if (typeof token !== 'string' || !/^[A-Za-z0-9_.~-]{1,3900}$/.test(token)) throw new Error('Missing session');
    const account = await profile(base, token);
    if (account.email.toLowerCase() !== address) throw new Error('Identity mismatch');
    return reply(200, { account }, token);
  } catch (error) {
    if (action === 'session' && [401, 403].includes(error.status)) return reply(200, { account: null }, '');
    if (error.status === 429) return reply(429, { error: 'limit' });
    if ([400, 401, 403, 404].includes(error.status)) return reply(401, { error: 'rejected' });
    return reply(503, { error: 'unavailable' });
  }
}
