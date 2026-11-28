// Bridge between the Tenno Ledger page and the extension background.
//
// The page posts a window message; this content script relays it to the
// background and posts the answer back. It never reads the DOM or any cookies
// itself.

(() => {
  if (globalThis.__tennoLedgerHelperInstalled) return;
  globalThis.__tennoLedgerHelperInstalled = true;

  // Content scripts do not get runtime.getBrowserInfo, so detect the
  // promise-based namespace by the messaging method we actually use.
  const api =
    typeof globalThis.browser?.runtime?.sendMessage === 'function'
      ? globalThis.browser
      : globalThis.chrome;
  const CHANNEL = 'tenno-ledger-helper';
  const version = api.runtime.getManifest().version;

  function reply(payload) {
    window.postMessage({ channel: CHANNEL, source: 'extension', ...payload }, window.location.origin);
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window) return;
    if (event.origin !== window.location.origin) return;

    const data = event.data;
    if (!data || data.channel !== CHANNEL || data.source !== 'web') return;

    if (data.type === 'PING') {
      reply({ type: 'PONG', version });
      return;
    }

    if (data.type === 'FETCH_PROFILE') {
      const requestId = typeof data.requestId === 'string' ? data.requestId.slice(0, 64) : '';
      if (!requestId) return;

      api.runtime
        .sendMessage({ type: 'TENNO_LEDGER_FETCH_PROFILE' })
        .then((response) => reply({ type: 'PROFILE_RESULT', requestId, response }))
        .catch((error) => {
          reply({
            type: 'PROFILE_RESULT',
            requestId,
            response: {
              ok: false,
              kind: 'extension-error',
              message: `The helper is not responding: ${error instanceof Error ? error.message : String(error)}`,
            },
          });
        });
    }
  });

  // Announce availability so an already-open app can switch to the helper
  // without a reload.
  reply({ type: 'READY', version });
})();
