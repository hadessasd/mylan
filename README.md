# HADAYA — Japanese skincare, matched to your skin

**HADAYA** joins *hada* (肌, Japanese for skin) and *hadaya* (هدايا, Arabic for gifts).

An online shop for genuine Japanese drugstore skincare in the UAE. It's built around the **Skin Score**: a free selfie scan that scores the skin, builds a morning and evening routine from the catalogue, and asks the customer back every month to rescan and refill.

## What's inside

| Part | File |
|---|---|
| Server (Express): catalogue, checkout, AI second opinion | `server.js` |
| Product catalogue (69 real Japanese products + 7 kits) | `data/products.js` |
| 3D product renderer (three.js) | `public/js/three-products.js` |
| Real product photos | `public/img/products/<product-id>/` |
| Customer before/after photos (with consent) | `public/img/results/<product-id>/` |
| Private costs and margins (never sent to the browser) | `data/sourcing.js`, `SOURCING.md` |
| Skin analysis engine | `public/js/skin-engine.js` |
| Routine builder | `public/js/recommend.js` |
| Product illustrations, overlays, share card | `public/js/visuals.js` |
| App (pages, scan flow, bag, checkout) | `public/js/app.js` |
| Design | `public/css/styles.css` |

### How the Skin Score works
1. **Face mapping:** Google's MediaPipe Face Landmarker finds 478 points on the face, in the browser.
2. **Normalisation:** the face is levelled, scaled to a fixed size and measured in CIELAB colour.
3. **Seven measurements**, each across forehead, nose, cheeks, chin and under-eyes:
   oil (shine), redness, dark marks (blob detection), texture (band-pass, with sensor noise removed), evenness (after removing the lighting gradient), dark circles, and hydration (estimated, refined by the survey).
   Every measurement compares the skin with **itself**, so no skin tone scores better or worse than another.
4. **Photo quality checks:** blur, darkness, glare, uneven light, head angle, colour cast and beauty filters. These lower the confidence score and tell the user how to fix the photo.
5. **Live camera guidance:** an oval guide with "move closer", "more light" and similar prompts. Three photos are taken in a burst and the sharpest is kept.
6. **Optional AI second opinion:** set `ANTHROPIC_API_KEY` and a cropped face is also rated by Claude, then blended with the on-device result.

Photos never leave the device unless the customer switches on the AI second opinion.

## Deploy on Render

1. Put this folder in a GitHub repo (`node_modules` and the model file are ignored).
2. On Render, choose **New → Web Service** and connect the repo.
   - Runtime: **Node**
   - Build command: `npm install && npm run build`
   - Start command: `npm start`
   - Health check path: `/healthz`
   - Instance: **Starter** or above. The free plan sleeps, so the first visit after a quiet spell takes about a minute to load.
   (Or use **New → Blueprint**, which reads `render.yaml` automatically.)
3. Add environment variables (see `.env.example`). To take orders on day one, you only need **one** of these:
   - `WHATSAPP_NUMBER`: checkout sends a ready-written order to your WhatsApp.
   - `STRIPE_SECRET_KEY`: real card checkout with AED pricing, UAE address and phone collection, promo codes and automatic refills.
4. Add your domain under **Settings → Custom Domains**, then set `SITE_URL`.

`npm run build` downloads the face model into `public/models/`, so it's served from your own domain. If that download fails, browsers fetch it from Google instead.

### Stripe setup
- Create a promotion code matching `WELCOME_CODE` (e.g. `HADAYA30`, AED 30 off, first order only).
- Refill orders become Stripe subscriptions billed every 4 or 8 weeks. Customers manage them through Stripe's customer portal (turn it on under Settings → Billing → Customer portal).
- Turn on email notifications for successful payments so every order reaches you.

### See your margins
Visit `/api/admin/margins?token=YOUR_ADMIN_TOKEN` to see estimated profit per product. Edit `data/sourcing.js` with your real supplier prices.

## Before you go live: your checklist
- [ ] **Dubai Municipality (Montaji) registration** for every product you sell. Then set `REGISTRATION_NOTE`.
- [ ] Trade licence that covers cosmetics trading and e-commerce.
- [ ] Confirm the policies on the site match how you actually work: **14-day returns on unopened items, an English card in every order, refills can be paused or cancelled, delivery in 1–3 days** (`DELIVERY_NOTE`). Edit them in `public/js/app.js` (the `about()` function) if they don't.
- [ ] Make sure everything in "How we keep it genuine" stays true (exporter invoices, batch codes, Japanese packaging).
- [ ] Add real product photos: put them in `public/img/products/<product-id>/` (e.g. `melano-premium/1.jpg`). Once a product has a photo, the site shows the real photo first everywhere (cards, kits, product page), with the 3D model one tap away under "3D view". This is the most accurate way to show each product. Use photos you have the right to use (your own, or images your supplier or the brand provides for resellers).
- [ ] Collect real before/after photos: ask customers who rescan for permission in writing, then add them to `public/img/results/<product-id>/` (see the README there). They appear on the home page and product pages with a "Results vary" note. Never use stock, AI-generated or retouched faces.
- [ ] Check sizes and prices of the newer products (Lululun Hydra PD, d program emulsion, Ihada) against your supplier's list.
- [ ] Update prices in `data/products.js` against your supplier quotes and competitors.
- [ ] Add real customer reviews only once you have them. Never invent them.

## Run on your Mac
Double-click **Start HADAYA.command**. The first run installs everything, then the site opens at http://localhost:3000. Keep the Terminal window open while you use it. Put your WhatsApp number or Stripe test key in `.env` to try checkout.

Or from Terminal:
```bash
npm install
npm run build   # optional: self-host the face model
npm start       # http://localhost:3000
```
The camera only works on `https://` or `localhost`.
