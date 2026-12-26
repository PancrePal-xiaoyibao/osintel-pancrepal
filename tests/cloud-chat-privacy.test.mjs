import test from 'node:test';
import assert from 'node:assert/strict';
import { redactLikelyApiKeys } from '../src/lib/chatPrivacy.ts';

test('cloud chat persistence redacts common API key formats', () => {
  const text = `sk-${'A'.repeat(28)} api_key=${'B'.repeat(24)} Bearer ${'C'.repeat(30)} AIza${'D'.repeat(35)} ghp_${'E'.repeat(20)} ${'F'.repeat(44)}`;
  const redacted = redactLikelyApiKeys(text);
  assert.equal(redacted.includes('A'.repeat(28)), false);
  assert.equal(redacted.includes('B'.repeat(24)), false);
  assert.equal(redacted.includes('C'.repeat(30)), false);
  assert.equal(redacted.includes('D'.repeat(35)), false);
  assert.equal(redacted.includes('E'.repeat(20)), false);
  assert.equal(redacted.includes('F'.repeat(44)), false);
  assert.equal((redacted.match(/\[API key removed\]/g) || []).length, 6);
});

test('cloud chat persistence leaves ordinary conversation text unchanged', () => {
  assert.equal(redactLikelyApiKeys('Please summarize this trial record.'), 'Please summarize this trial record.');
});
