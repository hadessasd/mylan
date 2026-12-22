// Turns a Skin Score (+ survey) into a morning and evening routine from the catalog.

// score key → product concern key
const SCORE_TO_CONCERN = {
  oil: 'oil', hydration: 'dry', redness: 'sensitive', spots: 'spots',
  texture: 'texture', evenness: 'dullness', darkCircles: 'dullness'
};

export const CONCERN_COPY = {
  oil: { title: 'Shine by midday', line: 'Your T-zone shows more shine than the rest of your face.' },
  dry: { title: 'Thirsty skin', line: 'Signs that your skin is losing water, a classic effect of AC.' },
  sensitive: { title: 'Visible redness', line: 'Some redness on the cheeks and nose. Gentle, fragrance-free care helps.' },
  spots: { title: 'Dark marks', line: 'Small darker marks, often from sun or old breakouts.' },
  texture: { title: 'Uneven texture', line: 'Skin looks a little rough or congested in places.' },
  dullness: { title: 'Dull, uneven tone', line: 'Tone varies across your face and could look brighter.' },
  uv: { title: 'Daily UV', line: 'In the UAE, sunscreen is the single best thing for your skin.' }
};

export function concernSeverity(scores, survey = {}) {
  const sev = { oil: 0, dry: 0, sensitive: 0, spots: 0, texture: 0, dullness: 0, uv: 0.7 };
  for (const [k, c] of Object.entries(SCORE_TO_CONCERN)) {
    const s = scores[k];
    if (s == null) continue;
    sev[c] = Math.max(sev[c], Math.max(0, (88 - s) / 50)); // 88+ = no concern, 38 = full concern
  }
  for (const c of survey.concerns || []) if (c in sev) sev[c] = Math.max(sev[c], 0.6);
  if (survey.sensitive === 'yes') sev.sensitive = Math.max(sev.sensitive, 0.7);
  if (Number(survey.sunHours) >= 2) sev.uv = 1;
  return sev;
}

export function topConcerns(sev, n = 3) {
  return Object.entries(sev).filter(([k]) => k !== 'uv').sort((a, b) => b[1] - a[1])
    .filter(([, v]) => v > 0.12).slice(0, n).map(([k]) => k);
}

function scoreProduct(p, sev, skinType, prefs) {
  if (prefs.alcoholFree && !p.alcoholFree && ['lotion', 'serum', 'moisturizer'].includes(p.step)) return -1;
  if (prefs.fragranceFree && !p.fragranceFree && prefs.strictFragrance) return -1;
  let s = 0;
  for (const [c, w] of Object.entries(p.concerns || {})) s += w * (sev[c] || 0);
  if (p.skinTypes?.includes(skinType)) s += 0.5;
  if (prefs.sensitive) {
    if (p.fragranceFree) s += 0.6;
    if (p.alcoholFree) s += 0.4;
    if (p.step === 'serum' && p.id === 'melano-cc') s -= 0.5; // strong vitamin C: not first pick for reactive skin
  }
  if (prefs.budget === 'low') s -= p.price / 120 + (p.premium ? 2 : 0);
  else if (prefs.budget === 'high') s += p.premium ? 0.5 : 0;
  else s -= p.premium ? 0.9 : p.price / 400;
  if (!['skincare', 'sun', 'mask', undefined].includes(p.category)) return -1;
  return s;
}

function pick(products, step, sev, skinType, prefs, exclude = new Set()) {
  let best = null, bestS = -Infinity;
  for (const p of products) {
    if (p.step !== step || exclude.has(p.id)) continue;
    const s = scoreProduct(p, sev, skinType, prefs);
    if (s > bestS) { best = p; bestS = s; }
  }
  return bestS < 0 ? null : best;
}

export function buildRoutine(products, { scores, skinType, sensitive }, survey = {}) {
  const sev = concernSeverity(scores, survey);
  const prefs = {
    alcoholFree: survey.alcoholFree === 'yes',
    fragranceFree: sensitive || survey.sensitive === 'yes',
    sensitive: sensitive || survey.sensitive === 'yes',
    budget: survey.budget || 'mid'
  };

  const foam = pick(products, 'cleanse_foam', sev, skinType, prefs);
  const oilC = pick(products, 'cleanse_oil', sev, skinType, prefs);
  const lotion = pick(products, 'lotion', sev, skinType, prefs);
  const sunscreen = pick(products, 'sunscreen', sev, skinType, prefs);
  const needsSerum = sev.spots > 0.25 || sev.dullness > 0.35;
  const serum = needsSerum && !(prefs.sensitive && sev.sensitive > 0.5) ? pick(products, 'serum', sev, skinType, prefs) : null;
  const needsCream = skinType === 'dry' || sev.dry > 0.35 || sev.sensitive > 0.45;
  const cream = needsCream ? pick(products, 'moisturizer', sev, skinType, prefs) : null;
  const mask = pick(products, 'mask', sev, skinType, prefs);

  const am = [foam, lotion, cream && sev.dry > 0.5 ? cream : null, sunscreen].filter(Boolean);
  const pm = [oilC, foam, lotion, serum, cream].filter(Boolean);

  const essentials = [foam, lotion, sunscreen].filter(Boolean);
  const full = [...new Set([...am, ...pm])];

  return {
    concerns: topConcerns(sev),
    severity: sev,
    am: am.map(p => p.id),
    pm: pm.map(p => p.id),
    weekly: mask ? [mask.id] : [],
    essentials: essentials.map(p => p.id),
    full: full.map(p => p.id),
    prefs
  };
}
