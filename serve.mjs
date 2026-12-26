// Shadha: serves the built site in dist/ and takes payments through Stripe Checkout.
// Needs nothing but Node 20+. On Render, set STRIPE_SECRET_KEY under Environment.
import http from 'node:http';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';
import { DEVICES, DISCS, SHIP_TO, STAND, fullItem, sumBag } from './src/data/products.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, 'dist');
try { process.loadEnvFile(path.join(here, '.env')); } catch { /* no .env file: fine */ }

const HOSTED = !!process.env.RENDER || process.env.NODE_ENV === 'production';
const HOST = HOSTED ? '0.0.0.0' : 'localhost';
let port = Number(process.env.PORT) || 5173;

/* ---------------- Stripe ---------------- */
const KEY = (process.env.STRIPE_SECRET_KEY || '').trim();
const API = process.env.STRIPE_API_BASE || 'https://api.stripe.com';
const payments = /^(sk|rk)_(test|live)_/.test(KEY);
if (KEY && !payments) console.warn('STRIPE_SECRET_KEY should start with sk_test_ or sk_live_. A key starting with pk_ is the publishable one and will not work here.');

// Stripe takes nested form fields: { a: { b: 1 } } becomes a[b]=1
const form = (o, pre = '', out = new URLSearchParams()) => {
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined || v === null || v === '') continue;
    const name = pre ? `${pre}[${k}]` : k;
    if (typeof v === 'object') form(v, name, out); else out.append(name, String(v));
  }
  return out;
};
async function stripe(method, url, body) {
  const res = await fetch(API + url, { method, headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: body && form(body), signal: AbortSignal.timeout(20000) });
  const data = await res.json();
  if (!res.ok) { const e = new Error(data.error?.message || `Stripe ${res.status}`); e.stripe = res.status; e.param = data.error?.param; throw e; }
  return data;
}

// Tries the key once at start, so a wrong one shows up in Render's log before a customer finds it
async function tryKey() {
  if (!payments) return;
  try { await stripe('GET', '/v1/checkout/sessions?limit=1'); console.log('Stripe accepted the key: customers can pay'); }
  catch (e) { console.error(e.stripe === 401 ? 'STRIPE KEY REFUSED: copy the Secret key again from Stripe > Developers > API keys, and paste it into Render > Environment' : `Could not check the Stripe key: ${e.message}`); }
}

const fils = (aed) => Math.round(aed * 100);
const clip = (s, n) => (typeof s === 'string' ? s.trim().slice(0, n) : '');

// The site's own address, for links that need all of it
function address(req) {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/$/, '');
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim(), host = req.headers.host || '';
  return /^https?$/.test(proto) && /^[\w.:-]+$/.test(host) ? `${proto}://${host}` : '';
}

async function checkout(req, body) {
  if (!payments) throw Object.assign(new Error('payments off'), { status: 503 });
  let items;
  try {
    if (!Array.isArray(body.items) || !body.items.length || body.items.length > 60) throw new Error('empty');
    items = body.items.map(fullItem);
    if (items.filter((i) => i.free).length > 1) throw new Error('free pods');
    if (items.some((i) => i.type === 'device' && !DEVICES[i.size].inStock)) throw new Error('sold out');
  } catch (e) { throw Object.assign(new Error(`bag: ${e.message}`), { status: 400 }); }

  const ar = body.lang === 'ar', L = ar ? 'ar' : 'en', { subtotal, delivery } = sumBag(items);
  const names = (list) => list.map((s) => s.name[L]).join(ar ? '، ' : ', ');
  const lines = items.map((i) => {
    const what = i.type === 'stand' ? STAND.name[L] : i.type === 'disc' ? `${DISCS.name[L]} (${DEVICES[i.size].name[L]})` : i.type === 'pod' ? (ar ? `كبسولة ${DEVICES[i.size].name.ar}: ${names(i.scents)}` : `${DEVICES[i.size].name.en} pod: ${names(i.scents)}`) : DEVICES[i.size].name[L];
    const more = i.type !== 'device' ? undefined : (ar ? `داخل الجهاز: ${names(i.scents.slice(0, 1))}` : `Scent inside: ${names(i.scents.slice(0, 1))}`) + (i.free ? (ar ? `. كبسولتان هدية: ${names(i.scents.slice(1))}` : `. Free pods: ${names(i.scents.slice(1))}`) : '');
    const mixes = i.scents.filter((s) => s.mix).map((s) => `${s.name[L]} (${s.notes[L]})`).join('; ');
    return { quantity: i.qty, price_data: { currency: 'aed', unit_amount: fils(i.priceAed), product_data: { name: what, description: [i.engrave && (ar ? `محفور عليه: ${i.engrave}` : `Engraved: ${i.engrave}`), more, mixes].filter(Boolean).join('. ').slice(0, 480) || undefined } } };
  });

  const ref = `SHD-${randomBytes(4).toString('hex').toUpperCase()}`;
  const gift = body.gift && typeof body.gift === 'object' ? { gift: 'yes', gift_for: clip(body.gift.recipient, 120), gift_note: clip(body.gift.note, 480), hide_prices: body.gift.hidePrices ? 'yes' : 'no' } : {};
  const metadata = { order: ref, language: L, ...gift };
  const site = address(req);
  if (!site) throw Object.assign(new Error('host'), { status: 400 });

  const session = {
    mode: 'payment', locale: L, client_reference_id: ref, line_items: lines, metadata,
    payment_intent_data: { description: `Shadha order ${ref}`, metadata },
    shipping_address_collection: { allowed_countries: SHIP_TO }, phone_number_collection: { enabled: true },
    shipping_options: [{ shipping_rate_data: { type: 'fixed_amount', display_name: ar ? (delivery ? 'توصيل' : 'توصيل مجاني') : (delivery ? 'Delivery' : 'Free delivery'), fixed_amount: { amount: fils(delivery), currency: 'aed' } } }],
    success_url: `${site}/?order={CHECKOUT_SESSION_ID}#/checkout`, cancel_url: `${site}/?bag=1#/checkout`,
  };
  // Stripe's page in the shop's colours. If this account cannot use them, the payment still opens without them.
  const look = { display_name: 'Shadha شذا', background_color: '#FFFAF2', button_color: '#21120B', border_style: 'rounded' };
  const s = await stripe('POST', '/v1/checkout/sessions', { ...session, branding_settings: look }).catch((e) => {
    if (!/branding_settings/.test(`${e.param} ${e.message}`)) throw e;
    return stripe('POST', '/v1/checkout/sessions', session);
  });
  console.log(`checkout ${ref} AED ${(subtotal + delivery).toFixed(2)}`);
  return { url: s.url };
}

async function order(id) {
  if (!payments || !/^cs_(test|live)_\w+$/.test(id || '')) throw Object.assign(new Error('order'), { status: 404 });
  const s = await stripe('GET', `/v1/checkout/sessions/${id}`);
  return { paid: s.payment_status === 'paid', pending: s.status === 'complete' && s.payment_status !== 'paid', ref: s.client_reference_id, total: s.amount_total / 100, test: !s.livemode };
}

/* ---------------- web ---------------- */
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.bin': 'application/octet-stream', '.svg': 'image/svg+xml', '.png': 'image/png' };
const squeeze = new Set(['.html', '.js', '.css', '.bin', '.svg']), br = promisify(brotliCompress), gz = promisify(gzip), cache = new Map();

async function packed(file, body, accept) {
  const enc = /\bbr\b/.test(accept) ? 'br' : /\bgzip\b/.test(accept) ? 'gzip' : null;
  if (!enc || !squeeze.has(path.extname(file)) || body.length < 1400) return [body, null];
  const id = `${enc}:${file}:${path.extname(file) === '.html' ? body : body.length}`;
  if (cache.size > 200) cache.clear();
  if (!cache.has(id)) cache.set(id, enc === 'br' ? br(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } }) : gz(body));
  return [await cache.get(id), enc];
}

const hits = new Map();
function tooMany(req) { // 20 checkouts per visitor in 10 minutes
  const who = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0].trim(), now = Date.now();
  if (hits.size > 5000) hits.clear();
  const list = (hits.get(who) || []).filter((t) => now - t < 6e5); list.push(now); hits.set(who, list); return list.length > 20;
}
const readBody = (req) => new Promise((ok, no) => { let s = ''; req.setEncoding('utf8'); req.on('data', (c) => { s += c; if (s.length > 40000) { no(Object.assign(new Error('too big'), { status: 413 })); req.destroy(); } }); req.on('end', () => { try { ok(JSON.parse(s)); } catch { no(Object.assign(new Error('json'), { status: 400 })); } }); req.on('error', no); });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const json = (code, data) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Site': 'shadha' }); res.end(JSON.stringify(data)); };
  if (url.pathname.startsWith('/api/')) {
    try {
      if (url.pathname === '/api/status') return json(200, { payments, test: KEY.includes('_test_') });
      if (url.pathname === '/api/order') return json(200, await order(url.searchParams.get('id')));
      if (url.pathname === '/api/checkout' && req.method === 'POST') { if (tooMany(req)) return json(429, { error: 'slow down' }); return json(200, await checkout(req, await readBody(req))); }
      return json(404, { error: 'not found' });
    } catch (e) {
      if (!e.status) console.error('stripe:', e.message);
      return json(e.status || 502, { error: e.status ? e.message : 'payment provider' });
    }
  }
  try {
    const name = decodeURIComponent(url.pathname), file = path.join(root, name === '/' ? 'index.html' : name);
    if (!file.startsWith(root + path.sep)) throw new Error('outside dist');
    let raw = await readFile(file);
    if (path.extname(file) === '.html') raw = Buffer.from(raw.toString().replaceAll('https://site.invalid', address(req))); // link previews need full addresses
    const [body, enc] = await packed(file, raw, String(req.headers['accept-encoding'] || ''));
    res.writeHead(200, {
      'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'X-Site': 'shadha', 'X-Content-Type-Options': 'nosniff', Vary: 'Accept-Encoding', 'Content-Length': body.length,
      'Cache-Control': name.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache', ...(enc && { 'Content-Encoding': enc }),
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); }
});
server.on('error', (e) => { if (e.code === 'EADDRINUSE' && !HOSTED && port < 5200) server.listen(++port, HOST); else throw e; });
server.on('listening', () => { console.log(`READY http://localhost:${port}`); console.log(payments ? `Stripe is on (${KEY.includes('_test_') ? 'test' : 'live'} mode)` : 'Stripe is off: set STRIPE_SECRET_KEY to take payments'); tryKey(); });
server.listen(port, HOST);
