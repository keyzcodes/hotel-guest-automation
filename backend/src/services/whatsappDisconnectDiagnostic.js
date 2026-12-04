// Emit only a bounded numeric status and a known library reason. Never accept
// error messages, stacks, credentials, phone numbers or arbitrary payloads.
function disconnectDiagnostic(status, reasons, attempts) {
  const statusCode = Number.isInteger(status) && status >= 100 && status <= 599 ? status : null;
  const names = ['loggedOut', 'connectionReplaced', 'connectionClosed', 'connectionLost',
    'timedOut', 'restartRequired', 'badSession', 'multideviceMismatch', 'forbidden', 'unavailableService'];
  const reason = statusCode === null ? 'unknown' : names.find(name => reasons[name] === statusCode) || 'unknown';
  const terminal = statusCode !== null && [reasons.loggedOut, reasons.connectionReplaced].includes(statusCode);
  return { statusCode, reason, attempt: attempts + 1,
    action: terminal || attempts >= 5 ? 'stop' : 'retry' };
}
module.exports = { disconnectDiagnostic };
