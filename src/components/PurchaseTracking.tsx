'use client';

import { useEffect } from 'react';

type GoogleWindow = Window & { gtag?: (...args: unknown[]) => void };
type Purchase = { transaction_id: string; currency: string; value: number; items: unknown[] };
const sent = new Set<string>();

export default function PurchaseTracking({ orderId, curbsideToken, readSquareReturn = false }: {
  orderId?: string; curbsideToken?: string; readSquareReturn?: boolean;
}) {
  useEffect(() => {
    const gaId = process.env.NEXT_PUBLIC_GA_ID;
    if (!gaId) return;
    const id = orderId || (readSquareReturn ? new URLSearchParams(window.location.search).get('orderId') : null);
    if (!id && !curbsideToken) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let event: Purchase | undefined;
    let attempts = 0;

    async function track() {
      attempts++;
      if (controller.signal.aborted) return;
      try {
        if (!event) {
          const response = await fetch('/api/analytics/purchase', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: id, curbsideToken }),
            signal: controller.signal,
          });
          if (response.status === 404) return;
          if (response.status === 200) event = await response.json();
        }
        if (controller.signal.aborted) return;
        const gtag = (window as GoogleWindow).gtag;
        if (event && gtag) {
          const key = 'chunki-ga-purchase:' + event.transaction_id;
          if (sent.has(key)) return;
          try { if (localStorage.getItem(key)) return; } catch {}
          gtag('event', 'purchase', { ...event, send_to: gaId });
          sent.add(key);
          try { localStorage.setItem(key, '1'); } catch {}
          return;
        }
      } catch {}
      if (attempts < 5 && !controller.signal.aborted) timer = setTimeout(track, 2000);
    }
    void track();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [orderId, curbsideToken, readSquareReturn]);

  return null;
}
