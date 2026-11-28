// Tenno Ledger Helper — background script (service worker on Chrome, event page on Firefox).
//
// It does exactly two things:
//   1. Reads the public `gid` cookie from warframe.com (never session/remember-me/XSRF).
//   2. Fetches the public profile JSON, which the page cannot read because of CORS.
//
// The fetched data is returned to the Tenno Ledger tab only. Nothing is stored,
// logged, or sent anywhere else.

// Firefox exposes promise-based `browser.*`; Chromium's `browser` shim (148+)
// is not guaranteed to cover every API, so prefer `chrome.*` there.
const api =
  typeof globalThis.browser?.runtime?.getBrowserInfo === 'function'
    ? globalThis.browser
    : globalThis.chrome;

const PROFILE_ENDPOINT = 'https://api.warframe.com/cdn/getProfileViewingData.php';
const GID_PATTERN = /^[a-f0-9]{24}$/i;
const REQUEST_TIMEOUT_MS = 30_000;

api.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== 'TENNO_LEDGER_FETCH_PROFILE') return undefined;
  if (sender.id !== api.runtime.id) return undefined;

  fetchProfileForUser().then(sendResponse, (error) => {
    sendResponse({
      ok: false,
      kind: 'extension-error',
      message: `The helper could not run: ${error instanceof Error ? error.message : String(error)}`,
    });
  });
  return true;
});

async function fetchProfileForUser() {
  const gid = await readGid();
  if (!gid) {
    return {
      ok: false,
      kind: 'not-logged-in',
      message:
        'No gid cookie was found. Make sure you already have a warframe.com session in this browser, then try again. The helper never asks for your password and never reads session, remember-me, or XSRF cookies.',
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${PROFILE_ENDPOINT}?playerId=${encodeURIComponent(gid)}`, {
      method: 'GET',
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'follow',
      referrerPolicy: 'no-referrer',
      headers: { Accept: 'application/json, text/plain, */*' },
      signal: controller.signal,
    });

    const body = await response.text();
    const status = response.status;

    if (status === 409) {
      const message = plainText(body);
      if (message) {
        return { ok: false, kind: 'not-found', status, message: `Account not found. ${message}` };
      }
      return {
        ok: false,
        kind: 'throttled',
        status,
        message:
          'Digital Extremes returned an empty 409. That usually means the profile endpoint is throttling this IP. Wait at least 12 hours. Pasting the profile JSON always works.',
      };
    }

    if (status === 403 || status === 429) {
      return {
        ok: false,
        kind: 'throttled',
        status,
        message:
          'Digital Extremes is rate-limiting profile requests right now. Wait at least 12 hours, then try again. Do not retry in a loop.',
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        kind: 'upstream',
        status,
        message: `The profile endpoint returned HTTP ${status}. Try again later, or paste the profile JSON instead.`,
      };
    }

    return { ok: true, status, body };
  } catch (error) {
    const aborted = error instanceof DOMException && error.name === 'AbortError';
    return {
      ok: false,
      kind: aborted ? 'timeout' : 'upstream',
      message: aborted
        ? 'The profile request timed out after 30 seconds. Try again later, or paste the profile JSON instead.'
        : 'The helper could not reach the profile endpoint. Check your connection, or paste the profile JSON instead.',
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function readGid() {
  const urls = ['https://www.warframe.com/', 'https://warframe.com/'];
  for (const url of urls) {
    try {
      const cookie = await api.cookies.get({ url, name: 'gid' });
      const value = cookie?.value?.trim();
      if (value && GID_PATTERN.test(value)) return value.toLowerCase();
    } catch {
      // A missing host permission or an unavailable cookie store is not fatal;
      // the next URL or the not-logged-in message covers it.
    }
  }
  return null;
}

function plainText(body) {
  return body
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300);
}
