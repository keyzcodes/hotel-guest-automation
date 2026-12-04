const { test } = require('node:test');
const assert = require('node:assert/strict');
const { selectWebVersion } = require('../src/services/whatsappWebVersion');
const bundled = [2, 3000, 100];

test('live WhatsApp version overrides bundled version without editing it', async () => {
  const result = await selectWebVersion(async options => {
    assert.ok(options.signal instanceof AbortSignal);
    return { version: [2, 3000, 200], isLatest: true };
  }, bundled);
  assert.deepEqual(result, { source: 'live', version: [2, 3000, 200] });
  assert.deepEqual(bundled, [2, 3000, 100]);
});

test('failed, stale or invalid lookups fall back without exposing raw errors', async () => {
  const invalid = [null, { version: [2, 3000, 200], isLatest: false },
    { version: [2, 3000, 'private'], isLatest: true },
    { version: [2, 3000, 200], isLatest: true, error: Error('private') }];
  for (const value of invalid) assert.deepEqual(await selectWebVersion(async () => value, bundled), { source: 'bundled_fallback', version: bundled });
  assert.deepEqual(await selectWebVersion(async () => { throw Error('private'); }, bundled), { source: 'bundled_fallback', version: bundled });
});

test('a lookup ignoring abort cannot block startup indefinitely', async () => {
  let signal;
  const result = await selectWebVersion(options => {
    signal = options.signal;
    return new Promise(() => {});
  }, bundled, 20);
  assert.deepEqual(result, { source: 'bundled_fallback', version: bundled });
  assert.equal(signal.aborted, true);
});

test('invalid bundled version is rejected', async () => {
  await assert.rejects(selectWebVersion(async () => ({}), ['private']), /Invalid bundled/);
});
