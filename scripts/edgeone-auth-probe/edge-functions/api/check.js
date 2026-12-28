// Isolated diagnostic fixture. Never forward a caller's headers, body or URL.
const base = 'https://adequate-crane-d9g1u83s670d801d0.api.tcloudbasegateway.com/auth/v1/';
const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };

export async function onRequest({ request }) {
  if (request.method !== 'POST' || request.headers.get('x-probe') !== 'empty-payload') {
    return new Response(null, { status: 404 });
  }
  const results = {};
  for (const operation of ['signin', 'verification', 'signup']) {
    try {
      const response = await fetch(base + operation, {
        method: 'POST', body: '{}', redirect: 'error',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await response.json();
      results[operation] = {
        status: response.status,
        validated: response.status === 400 && data.code === 'INVALID_ARGUMENT',
      };
    } catch {
      results[operation] = { validated: false };
    }
  }
  const passed = Object.values(results).every(item => item.validated);
  return new Response(JSON.stringify(results), { status: passed ? 200 : 502, headers });
}
