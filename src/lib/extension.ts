export const EXTENSION_CHANNEL = 'tenno-ledger-helper';

export type ExtensionProfileFailureKind =
  | 'extension-missing'
  | 'not-logged-in'
  | 'throttled'
  | 'not-found'
  | 'upstream'
  | 'timeout'
  | 'invalid-response'
  | 'extension-error';

export interface ExtensionProfileSuccess {
  ok: true;
  status: number;
  body: string;
}

export interface ExtensionProfileFailure {
  ok: false;
  kind: ExtensionProfileFailureKind;
  message: string;
  status?: number;
}

export type ExtensionProfileResult = ExtensionProfileSuccess | ExtensionProfileFailure;

const FAILURE_KINDS = new Set<ExtensionProfileFailureKind>([
  'extension-missing',
  'not-logged-in',
  'throttled',
  'not-found',
  'upstream',
  'timeout',
  'invalid-response',
  'extension-error',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isExtensionEnvelope(value: unknown): value is Record<string, unknown> {
  return isRecord(value) && value.channel === EXTENSION_CHANNEL && value.source === 'extension';
}

function postToExtension(payload: Record<string, unknown>): void {
  window.postMessage(
    { channel: EXTENSION_CHANNEL, source: 'web', ...payload },
    window.location.origin,
  );
}

/**
 * Returns true when the content script is present on this page.
 * The helper announces itself with READY, and answers PING, so either path works
 * whether the page loaded before or after the extension was enabled.
 */
export function probeExtension(timeoutMs = 700): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);

  return new Promise((resolve) => {
    let settled = false;
    let timer = 0;

    function finish(found: boolean) {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      window.removeEventListener('message', onMessage);
      resolve(found);
    }

    function onMessage(event: MessageEvent) {
      if (event.source !== window || event.origin !== window.location.origin) return;
      if (!isExtensionEnvelope(event.data)) return;
      if (event.data.type === 'PONG' || event.data.type === 'READY') finish(true);
    }

    window.addEventListener('message', onMessage);
    timer = window.setTimeout(() => finish(false), timeoutMs);
    postToExtension({ type: 'PING', requestId: `ping-${Date.now().toString(36)}` });
  });
}

/**
 * Asks the helper for the profile. The helper reads only the public gid cookie
 * and fetches the public profile endpoint from the extension background, where
 * CORS does not apply.
 */
export async function fetchProfileViaExtension(timeoutMs = 40_000): Promise<ExtensionProfileResult> {
  if (typeof window === 'undefined') {
    return { ok: false, kind: 'extension-missing', message: 'The browser helper is not available here.' };
  }

  if (!(await probeExtension(600))) {
    return {
      ok: false,
      kind: 'extension-missing',
      message:
        'The browser helper is not connected on this site. Open the helper popup, choose “Enable on this site”, then reload this page.',
    };
  }

  return new Promise((resolve) => {
    const requestId = `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    let settled = false;
    let timer = 0;

    function finish(result: ExtensionProfileResult) {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      window.removeEventListener('message', onMessage);
      resolve(result);
    }

    function onMessage(event: MessageEvent) {
      if (event.source !== window || event.origin !== window.location.origin) return;
      if (!isExtensionEnvelope(event.data)) return;
      if (event.data.type !== 'PROFILE_RESULT' || event.data.requestId !== requestId) return;
      finish(readResponse(event.data.response));
    }

    window.addEventListener('message', onMessage);
    timer = window.setTimeout(
      () =>
        finish({
          ok: false,
          kind: 'timeout',
          message: 'The browser helper did not respond. Reload the page and try again.',
        }),
      timeoutMs,
    );
    postToExtension({ type: 'FETCH_PROFILE', requestId });
  });
}

function readResponse(value: unknown): ExtensionProfileResult {
  if (!isRecord(value)) {
    return {
      ok: false,
      kind: 'invalid-response',
      message: 'The browser helper returned an unreadable response. Reload the page and try again.',
    };
  }

  if (value.ok === true) {
    if (typeof value.body !== 'string' || typeof value.status !== 'number') {
      return {
        ok: false,
        kind: 'invalid-response',
        message: 'The browser helper returned an incomplete profile response.',
      };
    }
    return { ok: true, status: value.status, body: value.body };
  }

  if (value.ok === false) {
    const kind =
      typeof value.kind === 'string' && FAILURE_KINDS.has(value.kind as ExtensionProfileFailureKind)
        ? (value.kind as ExtensionProfileFailureKind)
        : 'extension-error';
    return {
      ok: false,
      kind,
      message:
        typeof value.message === 'string'
          ? value.message
          : 'The browser helper reported an error without a message.',
      status: typeof value.status === 'number' ? value.status : undefined,
    };
  }

  return {
    ok: false,
    kind: 'invalid-response',
    message: 'The browser helper returned an unrecognised response.',
  };
}
