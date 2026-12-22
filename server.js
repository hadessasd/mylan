// HADAYA server — static site + catalog, AI skin analysis, and checkout.
// Run: npm install && npm start   (Render: see render.yaml)

import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { PRODUCTS, KITS } from './data/products.js';
import { marginReport } from './data/sourcing.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

const cfg = {
  siteUrl: (process.env.SITE_URL || '').replace(/\/$/, ''),
  stripeKey: process.env.STRIPE_SECRET_KEY || '',
  anthropicKey: process.env.ANTHROPIC_API_KEY || '',
  anthropicModel: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
  whatsapp: (process.env.WHATSAPP_NUMBER || '').replace(/[^\d]/g, ''),
  welcomeCode: process.env.WELCOME_CODE || '',
  welcomeOff: Number(process.env.WELCOME_DISCOUNT_AED || 30),
  freeShipping: Number(process.env.FREE_SHIPPING_FROM_AED || 150),
  shippingFee: Number(process.env.SHIPPING_FEE_AED || 15),
  deliveryNote: process.env.DELIVERY_NOTE || 'Delivery across the UAE in 1–3 days',
  registrationNote: process.env.REGISTRATION_NOTE || '',
  adminToken: process.env.ADMIN_TOKEN || '',
  subscriptionDiscount: Number(process.env.SUBSCRIPTION_DISCOUNT_PCT || 15),
  routineDiscount: Number(process.env.ROUTINE_DISCOUNT_PCT || 10)
};

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=()');
  next();
});
app.use(express.json({ limit: '3mb' }));

// MediaPipe runtime served locally so the scanner never depends on a third-party CDN.
app.use('/vendor/mediapipe', express.static(path.join(__dirname, 'node_modules/@mediapipe/tasks-vision'), {
  maxAge: '30d', immutable: true
}));
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules/three'), { maxAge: '30d', immutable: true }));
// Code and pages always revalidate (ETag), so customers get updates immediately; photos cache for a day
app.use(express.static(path.join(__dirname, 'public'), {
  extensions: ['html'],
  setHeaders(res, file) {
    res.setHeader('Cache-Control', /\.(jpe?g|png|webp|avif|task)$/i.test(file) ? 'public, max-age=86400' : 'no-cache');
  }
}));

// Real product photos: public/img/products/<product-id>/*.jpg|png|webp (sorted by name)
const PHOTO_DIR = path.join(__dirname, 'public/img/products');
function photosFor(id) {
  try {
    return fs.readdirSync(path.join(PHOTO_DIR, id))
      .filter(f => /\.(jpe?g|png|webp|avif)$/i.test(f)).sort()
      .map(f => `/img/products/${id}/${encodeURIComponent(f)}`);
  } catch { return []; }
}

// Real customer results (only with written consent, unedited):
// public/img/results/<product-id>/<n>-before.jpg + <n>-after.jpg, optional <n>.txt = "weeks|caption"
const RESULTS_DIR = path.join(__dirname, 'public/img/results');
function resultsFor(id) {
  let files; try { files = fs.readdirSync(path.join(RESULTS_DIR, id)); } catch { return []; }
  const out = [];
  for (const f of files.sort()) {
    const m = f.match(/^(.+)-before\.(jpe?g|png|webp|avif)$/i); if (!m) continue;
    const after = files.find(x => x.toLowerCase().startsWith(`${m[1]}-after.`.toLowerCase()) && /\.(jpe?g|png|webp|avif)$/i.test(x));
    if (!after) continue;
    let weeks = null, caption = '';
    try {
      const [w, ...rest] = fs.readFileSync(path.join(RESULTS_DIR, id, `${m[1]}.txt`), 'utf8').trim().split('|');
      if (rest.length) { weeks = Number(w) || null; caption = rest.join('|').trim(); } else caption = w.trim();
    } catch { /* no caption */ }
    const url = n => `/img/results/${id}/${encodeURIComponent(n)}`;
    out.push({ product: id, before: url(f), after: url(after), weeks, caption });
  }
  return out;
}

// ---------- Catalog & config ----------
app.get('/api/products', (req, res) => res.json(PRODUCTS.map(p => ({ ...p, photos: photosFor(p.id), results: resultsFor(p.id) }))));
app.get('/api/results', (req, res) => res.json(PRODUCTS.flatMap(p => resultsFor(p.id))));
app.get('/api/kits', (req, res) => res.json(KITS));

app.get('/api/config', (req, res) => res.json({
  aiEnabled: Boolean(cfg.anthropicKey),
  stripeEnabled: Boolean(cfg.stripeKey),
  whatsapp: cfg.whatsapp,
  welcomeCode: cfg.welcomeCode,
  welcomeOff: cfg.welcomeOff,
  freeShipping: cfg.freeShipping,
  shippingFee: cfg.shippingFee,
  deliveryNote: cfg.deliveryNote,
  registrationNote: cfg.registrationNote,
  subscriptionDiscount: cfg.subscriptionDiscount,
  routineDiscount: cfg.routineDiscount
}));

app.get('/healthz', (req, res) => res.send('ok'));

// Private margin report: /api/admin/margins?token=YOUR_ADMIN_TOKEN
app.get('/api/admin/margins', (req, res) => {
  if (!cfg.adminToken || req.query.token !== cfg.adminToken) return res.status(404).end();
  res.json(marginReport(PRODUCTS));
});

// ---------- Simple per-IP rate limiter ----------
function limiter(max, windowMs) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip;
    const list = (hits.get(key) || []).filter(t => now - t < windowMs);
    if (list.length >= max) return res.status(429).json({ error: 'Too many requests. Try again later.' });
    list.push(now);
    hits.set(key, list);
    if (hits.size > 5000) hits.clear();
    next();
  };
}

// ---------- AI second opinion (optional) ----------
const AI_PROMPT = `You are a cosmetic skin-appearance assessor for a skincare shop. You see one face photo plus measurements from a computer-vision pass.
Rate visible skin APPEARANCE only. Never diagnose or name medical conditions (no acne vulgaris, rosacea, eczema, melasma, etc.). Do not comment on identity, age, ethnicity, gender or attractiveness. Judge relative to the person's own skin tone; darker or lighter skin is never better or worse.
Return ONLY JSON, no prose, in exactly this shape:
{"scores":{"oil":0-100,"hydration":0-100,"redness":0-100,"spots":0-100,"texture":0-100,"evenness":0-100,"darkCircles":0-100},
 "notes":["max 3 short, friendly, practical observations about appearance"],
 "photoUsable":true|false}
Higher score = better-looking skin for that attribute (e.g. redness 90 = very little visible redness; oil 90 = well balanced, little shine).
If the photo is unusable (no clear face, heavy filter, very dark, makeup hides skin), set photoUsable false and give your best estimates anyway.`;

app.post('/api/analyze', limiter(12, 60 * 60 * 1000), async (req, res) => {
  if (!cfg.anthropicKey) return res.status(503).json({ error: 'AI analysis is not configured.' });
  const { image, metrics } = req.body || {};
  if (typeof image !== 'string' || !image.startsWith('data:image/jpeg;base64,')) {
    return res.status(400).json({ error: 'Send a JPEG data URL.' });
  }
  const b64 = image.slice('data:image/jpeg;base64,'.length);
  if (b64.length > 2_500_000) return res.status(413).json({ error: 'Image too large.' });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': cfg.anthropicKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: cfg.anthropicModel,
        max_tokens: 500,
        system: AI_PROMPT,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } },
            { type: 'text', text: `Computer-vision measurements (0-100, higher is better): ${JSON.stringify(metrics || {}).slice(0, 1500)}\nReturn the JSON now.` }
          ]
        }]
      })
    });
    if (!r.ok) {
      const t = await r.text();
      console.error('Anthropic error', r.status, t.slice(0, 300));
      return res.status(502).json({ error: 'AI analysis unavailable right now.' });
    }
    const data = await r.json();
    const text = (data.content || []).map(c => c.text || '').join('');
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return res.status(502).json({ error: 'AI returned no result.' });
    const parsed = JSON.parse(match[0]);
    const clean = { scores: {}, notes: [], photoUsable: parsed.photoUsable !== false };
    for (const k of ['oil', 'hydration', 'redness', 'spots', 'texture', 'evenness', 'darkCircles']) {
      const v = Number(parsed?.scores?.[k]);
      if (Number.isFinite(v)) clean.scores[k] = Math.max(0, Math.min(100, Math.round(v)));
    }
    if (Array.isArray(parsed.notes)) clean.notes = parsed.notes.slice(0, 3).map(n => String(n).slice(0, 160));
    res.json(clean);
  } catch (e) {
    console.error('AI analyze failed', e.name, e.message);
    res.status(502).json({ error: 'AI analysis timed out.' });
  } finally {
    clearTimeout(timer);
  }
});

// ---------- Checkout ----------
const byId = new Map(PRODUCTS.map(p => [p.id, p]));

function priceLines(items) {
  const lines = [];
  for (const it of Array.isArray(items) ? items.slice(0, 40) : []) {
    const p = byId.get(String(it.id));
    const qty = Math.max(1, Math.min(10, parseInt(it.qty, 10) || 1));
    if (!p) continue;
    const interval = [4, 8].includes(Number(it.every)) ? Number(it.every) : 0;
    let unit = p.price;
    if (interval) unit = unit * (1 - cfg.subscriptionDiscount / 100);
    else if (it.routine) unit = unit * (1 - cfg.routineDiscount / 100);
    lines.push({ p, qty, interval, unitFils: Math.round(unit * 100) });
  }
  return lines;
}

function formEncode(obj, prefix = '', out = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') formEncode(v, key, out);
    else out.push(`${encodeURIComponent(key)}=${encodeURIComponent(v)}`);
  }
  return out.join('&');
}

app.post('/api/checkout', limiter(30, 10 * 60 * 1000), async (req, res) => {
  const lines = priceLines(req.body?.items);
  if (!lines.length) return res.status(400).json({ error: 'Your bag is empty.' });
  const subtotal = lines.reduce((s, l) => s + l.unitFils * l.qty, 0) / 100;
  const origin = cfg.siteUrl || `${req.protocol}://${req.get('host')}`;

  // No Stripe key yet → hand the order to WhatsApp so you can still take orders on day one.
  if (!cfg.stripeKey) {
    if (!cfg.whatsapp) return res.status(503).json({ error: 'Checkout is not set up yet. Add STRIPE_SECRET_KEY or WHATSAPP_NUMBER.' });
    const text = ['Hi HADAYA, I’d like to order:',
      ...lines.map(l => `• ${l.qty} × ${l.p.brand} ${l.p.name}${l.interval ? ` (refill every ${l.interval} weeks)` : ''} — AED ${(l.unitFils * l.qty / 100).toFixed(2)}`),
      `Subtotal: AED ${subtotal.toFixed(2)}`, req.body?.note ? `Note: ${String(req.body.note).slice(0, 200)}` : ''
    ].filter(Boolean).join('\n');
    return res.json({ mode: 'whatsapp', url: `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(text)}` });
  }

  const hasSub = lines.some(l => l.interval);
  const params = {
    mode: hasSub ? 'subscription' : 'payment',
    success_url: `${origin}/#/thanks?session={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/#/shop`,
    allow_promotion_codes: 'true',
    'shipping_address_collection': { allowed_countries: { 0: 'AE' } },
    'phone_number_collection': { enabled: 'true' },
    line_items: {}
  };
  lines.forEach((l, i) => {
    const li = {
      quantity: l.qty,
      price_data: {
        currency: 'aed',
        unit_amount: l.unitFils,
        product_data: { name: `${l.p.brand} ${l.p.name}`, description: `${l.p.size} · Made in Japan`, metadata: { id: l.p.id } }
      }
    };
    if (l.interval) li.price_data.recurring = { interval: 'week', interval_count: l.interval };
    params.line_items[i] = li;
  });
  if (!hasSub) {
    const fee = subtotal >= cfg.freeShipping ? 0 : Math.round(cfg.shippingFee * 100);
    params.shipping_options = { 0: { shipping_rate_data: {
      type: 'fixed_amount', display_name: fee ? 'UAE delivery' : 'Free UAE delivery',
      fixed_amount: { amount: fee, currency: 'aed' }
    } } };
  }
  if (req.body?.note) params.metadata = { note: String(req.body.note).slice(0, 400) };

  try {
    const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.stripeKey}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formEncode(params)
    });
    const data = await r.json();
    if (!r.ok) {
      console.error('Stripe error', data?.error?.message);
      return res.status(502).json({ error: 'Payment page could not be opened. Please try again.' });
    }
    res.json({ mode: 'stripe', url: data.url });
  } catch (e) {
    console.error('Stripe failed', e.message);
    res.status(502).json({ error: 'Payment page could not be opened. Please try again.' });
  }
});

// SPA fallback only for page routes, never for missing files (so /models/*.task 404s correctly)
app.get('*', (req, res) => {
  if (path.extname(req.path) || req.path.startsWith('/api/')) return res.status(404).send('Not found');
  res.sendFile(path.join(__dirname, 'public/index.html'));
});

app.listen(PORT, () => console.log(`HADAYA running on http://localhost:${PORT}`));
