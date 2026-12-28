// Run with Node after an isolated Makers dev build. No real credentials or email.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const file = process.argv[2];
if (!file) throw Error('Pass the path to the compiled Makers edge-functions/index.js');
let handler;
globalThis.addEventListener = (type, fn) => {
  if (type === 'fetch') handler = fn;
};
const timer = setTimeout(() => process.exit(2), 15000);
try {
  await import(pathToFileURL(file).href);
  assert.equal(typeof handler, 'function');
  for (const [method, headers, status] of [
    ['GET', {}, 404],
    ['POST', {}, 404],
    ['POST', { 'x-probe': 'empty-payload' }, 200],
  ]) {
    const request = new Request('https://localhost/api/check', { method, headers });
    let response;
    handler({ request, waitUntil() {}, respondWith(value) { response = value; } });
    const result = await response;
    assert.equal(result.status, status);
    if (status === 200) {
      const data = await result.json();
      for (const operation of ['signin', 'verification', 'signup']) {
        assert.deepEqual(data[operation], { status: 400, validated: true });
        console.log(operation, 'reached CloudBase input validation');
      }
    }
  }
} finally {
  clearTimeout(timer);
}
