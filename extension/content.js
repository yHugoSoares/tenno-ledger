// Bridge between the Tenno Ledger page and the extension service worker.
//
// The page posts a window message; this content script relays it to the worker
// and posts the answer back. It never reads the DOM or any cookies itself.

(() => {
  if (globalThis.__tennoLedgerHelperInstalled) return;
  globalThis.__tennoLedgerHelperInstalled = true;

  const CHANNEL = 'tenno-ledger-helper';
  const version = chrome.runtime.getManifest().version;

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

      chrome.runtime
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
