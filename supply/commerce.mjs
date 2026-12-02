import { commerce } from './config.mjs';

export function track(event, productId) {
  const detail = { event, productId };
  window.dispatchEvent(new CustomEvent('supply:analytics', { detail }));
  if (!commerce.analyticsEndpoint) return;
  const body = JSON.stringify(detail);
  if (!navigator.sendBeacon?.(commerce.analyticsEndpoint, body)) {
    void fetch(commerce.analyticsEndpoint, { method: 'POST', body, keepalive: true }).catch(() => {});
  }
}

export async function beginCheckout(productId, checkoutId) {
  if (!commerce.checkoutEndpoint) return null;
  const response = await fetch(commerce.checkoutEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ productId, checkoutId }),
  });
  if (!response.ok) throw new Error('Checkout session could not be created');
  const { url } = await response.json();
  const destination = new URL(url);
  if (destination.protocol !== 'https:' || !commerce.checkoutOrigins.includes(destination.origin)) {
    throw new Error('Unapproved checkout origin');
  }
  return destination.href;
}
