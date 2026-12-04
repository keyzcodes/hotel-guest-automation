const validVersion = value => Array.isArray(value) && value.length === 3 &&
  value.every(part => Number.isSafeInteger(part) && part >= 0) && value[0] > 0;

// The bundled protocol version can be rejected with 405 while the linked
// session remains valid. Fetch WhatsApp's live revision once per startup.
async function selectWebVersion(fetchLive, bundled, timeoutMs = 8000) {
  if (!validVersion(bundled)) throw Error('Invalid bundled WhatsApp version.');
  const controller = new AbortController();
  let timer;
  try {
    const result = await Promise.race([
      Promise.resolve().then(() => fetchLive({ signal: controller.signal })),
      new Promise((_, reject) => { timer = setTimeout(() => {
        controller.abort(); reject(Error('Version lookup timed out.'));
      }, timeoutMs); }),
    ]);
    if (result?.isLatest === true && !result.error && validVersion(result.version)) {
      return { source: 'live', version: [...result.version] };
    }
  } catch { /* No raw provider errors: they may include request information. */ }
  finally { clearTimeout(timer); controller.abort(); }
  return { source: 'bundled_fallback', version: [...bundled] };
}
module.exports = { selectWebVersion };
