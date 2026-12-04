const { test } = require('node:test');
const assert = require('node:assert/strict');
const { disconnectDiagnostic } = require('../src/services/whatsappDisconnectDiagnostic');
const reasons = { loggedOut: 401, connectionReplaced: 440, timedOut: 408, connectionLost: 408, restartRequired: 515 };

test('disconnect diagnostics distinguish terminal sessions and exhausted retries', () => {
  assert.equal(disconnectDiagnostic(401, reasons, 0).reason, 'loggedOut');
  assert.equal(disconnectDiagnostic(401, reasons, 0).action, 'stop');
  assert.equal(disconnectDiagnostic(440, reasons, 0).action, 'stop');
  assert.deepEqual(disconnectDiagnostic(515, reasons, 0), { statusCode: 515, reason: 'restartRequired', attempt: 1, action: 'retry' });
  assert.equal(disconnectDiagnostic(408, reasons, 4).action, 'retry');
  assert.equal(disconnectDiagnostic(408, reasons, 5).action, 'stop');
});

test('unknown statuses cannot put arbitrary data or session material in logs', () => {
  for (const status of [undefined, null, '401 private-token', { token: 'private-token' }, 700, NaN]) {
    assert.deepEqual(disconnectDiagnostic(status, reasons, 0), { statusCode: null, reason: 'unknown', attempt: 1, action: 'retry' });
  }
  assert.deepEqual(disconnectDiagnostic(503, reasons, 1), { statusCode: 503, reason: 'unknown', attempt: 2, action: 'retry' });
});
