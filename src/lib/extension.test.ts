import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  EXTENSION_CHANNEL,
  fetchProfileViaExtension,
  probeExtension,
} from './extension';

let originalPostMessage: typeof window.postMessage;

beforeEach(() => {
  originalPostMessage = window.postMessage;
  // jsdom does not set MessageEvent.source/origin for postMessage, so emulate
  // the browser behaviour that the bridge's security checks rely on.
  window.postMessage = ((data: unknown) => {
    window.dispatchEvent(
      new MessageEvent('message', {
        data,
        origin: window.location.origin,
        source: window,
      }),
    );
  }) as typeof window.postMessage;
});

afterEach(() => {
  window.postMessage = originalPostMessage;
});

type HelperPayload = Record<string, unknown>;

function installFakeHelper(handler: (data: HelperPayload, reply: (payload: HelperPayload) => void) => void) {
  const onMessage = (event: MessageEvent) => {
    if (event.source !== window || event.origin !== window.location.origin) return;
    const data = event.data;
    if (!data || data.channel !== EXTENSION_CHANNEL || data.source !== 'web') return;
    handler(data as HelperPayload, (payload) => {
      window.postMessage(
        { channel: EXTENSION_CHANNEL, source: 'extension', ...payload },
        window.location.origin,
      );
    });
  };

  window.addEventListener('message', onMessage);
  return () => window.removeEventListener('message', onMessage);
}

describe('extension bridge', () => {
  it('reports missing when no helper answers', async () => {
    await expect(probeExtension(20)).resolves.toBe(false);
  });

  it('detects a helper that answers PING', async () => {
    const cleanup = installFakeHelper((data, reply) => {
      if (data.type === 'PING') reply({ type: 'PONG', version: '0.1.0' });
    });

    await expect(probeExtension(500)).resolves.toBe(true);
    cleanup();
  });

  it('returns the profile body from the helper', async () => {
    const cleanup = installFakeHelper((data, reply) => {
      if (data.type === 'PING') reply({ type: 'PONG' });
      if (data.type === 'FETCH_PROFILE') {
        reply({
          type: 'PROFILE_RESULT',
          requestId: data.requestId,
          response: { ok: true, status: 200, body: '{"Results":[]}' },
        });
      }
    });

    const result = await fetchProfileViaExtension(1_000);
    expect(result).toEqual({ ok: true, status: 200, body: '{"Results":[]}' });
    cleanup();
  });

  it('maps helper failures to the page-side error shape', async () => {
    const cleanup = installFakeHelper((data, reply) => {
      if (data.type === 'PING') reply({ type: 'PONG' });
      if (data.type === 'FETCH_PROFILE') {
        reply({
          type: 'PROFILE_RESULT',
          requestId: data.requestId,
          response: {
            ok: false,
            kind: 'not-logged-in',
            message: 'No gid cookie was found.',
          },
        });
      }
    });

    const result = await fetchProfileViaExtension(1_000);
    expect(result).toMatchObject({
      ok: false,
      kind: 'not-logged-in',
      message: 'No gid cookie was found.',
    });
    cleanup();
  });

  it('ignores messages that do not come from the helper channel', async () => {
    const cleanup = installFakeHelper((data, reply) => {
      if (data.type === 'PING') {
        reply({ type: 'PONG', source: 'not-the-extension' });
      }
    });

    await expect(probeExtension(20)).resolves.toBe(false);
    cleanup();
  });
});
