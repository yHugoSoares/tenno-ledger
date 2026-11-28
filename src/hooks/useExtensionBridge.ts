import { useEffect, useState } from 'react';
import { EXTENSION_CHANNEL, probeExtension } from '@/lib/extension';

export type ExtensionBridgeStatus = 'checking' | 'missing' | 'available';

/**
 * Detects the optional browser helper on this page. It probes once on mount,
 * listens for the helper's READY announcement, and re-probes when the window
 * regains focus (for example after enabling the helper from its popup).
 */
export function useExtensionBridge(): ExtensionBridgeStatus {
  const [status, setStatus] = useState<ExtensionBridgeStatus>('checking');

  useEffect(() => {
    let active = true;

    const markAvailable = () => {
      if (active) setStatus('available');
    };

    const onMessage = (event: MessageEvent) => {
      if (event.source !== window || event.origin !== window.location.origin) return;
      const data = event.data;
      if (typeof data !== 'object' || data === null) return;
      if (data.channel !== EXTENSION_CHANNEL || data.source !== 'extension') return;
      if (data.type === 'READY' || data.type === 'PONG') markAvailable();
    };

    const onFocus = () => {
      void probeExtension(500).then((found) => {
        if (found) markAvailable();
      });
    };

    window.addEventListener('message', onMessage);
    window.addEventListener('focus', onFocus);

    void probeExtension().then((found) => {
      if (!active) return;
      if (found) markAvailable();
      else setStatus((current) => (current === 'checking' ? 'missing' : current));
    });

    return () => {
      active = false;
      window.removeEventListener('message', onMessage);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  return status;
}
