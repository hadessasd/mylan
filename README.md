# Shadha

The website and its payment server are one app. Prices, scents and devices are in `src/data/products.js`. Words are in `src/i18n.js`.

## Put it online with Render and Stripe

1. Make a **private** repository on GitHub. Unzip this file, open the folder, then drag everything inside it into **Add file > Upload files** and press **Commit**. `package.json` must be at the top of the repository, not inside another folder.
2. In Render: **New > Blueprint**, choose the repository. Render reads `render.yaml`.
3. In Stripe: **Developers > API keys**, copy the **Secret key**. Start with the test one (`sk_test_...`).
4. Paste it into Render as `STRIPE_SECRET_KEY` and deploy. The log in Render then says `Stripe accepted the key: customers can pay`, or tells you what is wrong.
5. Place an order with Stripe's test card `4242 4242 4242 4242`, any future date, any CVC.
6. When you are ready for real payments, replace the key with `sk_live_...` under **Environment**.

If you make the service by hand instead of using the Blueprint: a **Web Service** (not a Static Site), build `npm ci --include=dev && npm run build`, start `npm start`.

Only the secret key is needed. Without it the checkout page sends the bag to you on WhatsApp instead of taking a card.

## Your details

At the top of `src/data/products.js`:

- `WHATSAPP`: the number customers write to.
- `RETURN_DAYS` and `WARRANTY_MONTHS`: put your numbers in and the Help page shows your returns and warranty. While they are 0 it says nothing about them. Read the wording in `src/i18n.js` first.
- `inStock: false` on a device shows "Sold out" and stops anyone buying it.
- `SHIP_TO`: the countries you deliver to. It is the UAE only for now.

## Orders

Each order is in Stripe under **Payments**: what was bought, the scents, the address, the phone number and any gift note. Turn on **Settings > Personal details > Successful payments** in Stripe to get an email for each one.

## On your computer

`npm install`, `npm run build`, `npm start`, then open http://localhost:5173. To test payments locally, copy `.env.example` to `.env` and paste a test key.
