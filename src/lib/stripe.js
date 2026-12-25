import { leanItem } from '../data/products';

// Payments run on Stripe's own page. The secret key lives on the server only (serve.mjs).
const call = async (url, opt) => {
  const res = await fetch(url, opt), data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || String(res.status));
  return data;
};

export const paymentStatus = () => call('/api/status').catch(() => ({ payments: false }));
export const findOrder = (id) => call(`/api/order?id=${encodeURIComponent(id)}`);
export const startCheckout = ({ cart, gift, lang }) => call('/api/checkout', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: cart.map(leanItem), gift, lang }),
});
