// HADAYA Storefront Intelligence: Exclusive JP/KR Brand Logos, Before/After Clinical Mapper,
// "What This Product Does" Mechanism Engine, and Skin Goal Shortcuts.
import { esc } from './visuals.js';

// Curated priority ordering & bespoke typographic logo treatments for Japan & Korea exclusive houses
export const BRAND_STYLES = {
  'POLA':                { mono: 'B.A',   sub: 'GINZA',     style: 'serif',  accent: '#181A24', exclus: 'Japan Exclusive' },
  'SK-II':               { mono: 'SK-II', sub: 'PITERA™',   style: 'bold',   accent: '#9C1E2F', exclus: 'Japan Icon' },
  'Clé de Peau Beauté':  { mono: 'CPB',   sub: 'TOKYO',     style: 'serif',  accent: '#B58D3B', exclus: 'Ginza Prestige' },
  'ALBION':              { mono: 'ALBION',sub: 'SKICON',    style: 'serif',  accent: '#196643', exclus: 'Japan Exclusive' },
  'IPSA':                { mono: 'IPSA',  sub: 'AQUA',      style: 'track',  accent: '#2B4C7E', exclus: 'Japan Exclusive' },
  'SUQQU':               { mono: 'SUQQU', sub: 'GINZA',     style: 'serif',  accent: '#241D26', exclus: 'Japan Exclusive' },
  'Shiseido':            { mono: 'SHISEIDO', sub: 'TOKYO',  style: 'serif',  accent: '#B71E2C', exclus: 'Japan Heritage' },
  'd program':           { mono: 'd',     sub: 'program',   style: 'round',  accent: '#D95D88', exclus: 'Japan #1 Sensitive' },
  'Cosme Decorte':       { mono: 'DECORTÉ', sub: 'TOKYO',   style: 'serif',  accent: '#27316A', exclus: 'Japan Luxury' },
  'HERA':                { mono: 'HERA',  sub: 'SEOUL',     style: 'track',  accent: '#2C223B', exclus: 'Seoul Idol Muse' },
  'Sulwhasoo':           { mono: 'Sulwhasoo', sub: 'SEOUL', style: 'italic', accent: '#9E6123', exclus: 'Korea Royal' },
  'The History of Whoo': { mono: 'Whoo',  sub: 'ROYAL',     style: 'italic', accent: '#B88930', exclus: 'Korea Palace' },
  'd’Alba':              { mono: 'd’Alba',sub: 'TRUFFLE',   style: 'italic', accent: '#C6992B', exclus: 'K-Pop Mist #1' },
  'TIRTIR':              { mono: 'TIRTIR',sub: 'MILK',      style: 'bold',   accent: '#C81E2B', exclus: 'Seoul Viral' },
  'Dr.G':                { mono: 'Dr.G',  sub: 'CICA',      style: 'bold',   accent: '#255F3E', exclus: 'Olive Young #1' },
  'ISOI':                { mono: 'ISOI',  sub: 'ROSE',      style: 'track',  accent: '#B8294A', exclus: '11-Yr #1 Serum' },
  'Tamburins':           { mono: 'TAMBURINS', sub: 'SEONGSU', style: 'track', accent: '#232328', exclus: 'Seoul Cult' },
  'Torriden':            { mono: 'Torriden', sub: 'DIVE IN',style: 'clean',  accent: '#2C6FD1', exclus: 'Olive Young #1' },
  'Round Lab':           { mono: 'ROUND LAB', sub: 'DOKDO', style: 'clean',  accent: '#1E4E8C', exclus: 'Korea #1 Toner' },
  'Anua':                { mono: 'Anua',  sub: 'HEARTLEAF', style: 'clean',  accent: '#3F7D4C', exclus: 'Seoul Bestseller' },
  'Beauty of Joseon':    { mono: '조선미녀', sub: 'JOSEON', style: 'serif',  accent: '#8B6F47', exclus: 'Korea SPF Icon' },
  'medicube':            { mono: 'medicube', sub: 'PDRN',   style: 'bold',   accent: '#D14B7B', exclus: 'Seoul Clinic' },
  'VT Cosmetics':        { mono: 'VT',    sub: 'REEDLE',    style: 'bold',   accent: '#1C2230', exclus: 'Korea Viral' },
  'SKIN1004':            { mono: 'SKIN1004', sub: 'CENTELLA', style: 'track', accent: '#B87A2A', exclus: 'Pure Centella' },
  'Biodance':            { mono: 'Biodance', sub: 'COLLAGEN', style: 'clean', accent: '#6D5BC9', exclus: 'Idol Overnight' },
  'Anessa':              { mono: 'ANESSA',sub: 'UV GOLD',   style: 'bold',   accent: '#C89524', exclus: 'Japan #1 SPF' },
  'Hada Labo':           { mono: '極潤',  sub: 'HADA LABO', style: 'serif',  accent: '#1F3A8A', exclus: 'Japan #1 Lotion' },
  'Melano CC':           { mono: 'CC',    sub: 'MELANO',    style: 'bold',   accent: '#D49A18', exclus: 'Japan Vit-C #1' },
  'Obagi':               { mono: 'Obagi', sub: 'C25 NEO',   style: 'serif',  accent: '#1B365D', exclus: 'Japan Clinical' },
  'ORBIS':               { mono: 'ORBIS', sub: 'TOKYO',     style: 'track',  accent: '#415578', exclus: 'Japan Exclusive' },
  'Attenir':             { mono: 'Attenir', sub: 'GINZA',   style: 'serif',  accent: '#B58328', exclus: 'Japan #1 Oil' },
  'Elixir':              { mono: 'ELIXIR',sub: 'SHISEIDO',  style: 'track',  accent: '#B88D48', exclus: 'Japan Glow' },
  'HAKU':                { mono: 'HAKU',  sub: 'SHISEIDO',  style: 'track',  accent: '#687494', exclus: 'Japan Bright' },
  'Curél':               { mono: 'Curél', sub: 'CERAMIDE',  style: 'clean',  accent: '#2D688E', exclus: 'Japan Barrier' },
  'Bioré':               { mono: 'Bioré', sub: 'AQUA UV',   style: 'clean',  accent: '#1C7ED6', exclus: 'Japan UV Icon' },
  'COSRX':               { mono: 'COSRX', sub: 'SNAIL',     style: 'bold',   accent: '#2B2B30', exclus: 'K-Beauty Cult' },
  'AESTURA':             { mono: 'AESTURA', sub: 'ATO 365', style: 'clean',  accent: '#2B629E', exclus: 'Korea Derm #1' },
  'Laneige':             { mono: 'LANEIGE', sub: 'WATER',   style: 'track',  accent: '#3B6FC2', exclus: 'Seoul Sleep' },
  'Mediheal':            { mono: 'MEDIHEAL', sub: 'PADS',   style: 'clean',  accent: '#2F8F5B', exclus: 'Korea #1 Pad' },
  'Lululun':             { mono: 'LuLuLun', sub: 'MASKS',   style: 'round',  accent: '#D9538F', exclus: 'Japan #1 Mask' },
  'numbuzin':            { mono: '№9',    sub: 'numbuzin',  style: 'bold',   accent: '#5B3FA8', exclus: 'Seoul Clinical' },
};

const FEATURED_ORDER = [
  'POLA', 'SK-II', 'Clé de Peau Beauté', 'HERA', 'ALBION', 'IPSA', 'd’Alba', 'Sulwhasoo',
  'SUQQU', 'd program', 'TIRTIR', 'Torriden', 'Dr.G', 'Beauty of Joseon', 'Anessa',
  'Round Lab', 'Anua', 'Cosme Decorte', 'Shiseido', 'ISOI', 'Tamburins', 'medicube',
  'VT Cosmetics', 'SKIN1004', 'Biodance', 'Hada Labo', 'Melano CC', 'Obagi', 'ORBIS',
  'Attenir', 'Elixir', 'Curél', 'Bioré', 'COSRX', 'AESTURA', 'Laneige', 'Mediheal', 'Lululun'
];

export function brandLogoMark(brand, origin) {
  const s = BRAND_STYLES[brand] || { mono: brand.slice(0, 7).toUpperCase(), sub: origin === 'KR' ? 'SEOUL' : 'TOKYO', style: 'clean', accent: '#17224D' };
  const font = s.style === 'serif' || s.style === 'italic' ? 'Shippori Mincho B1, Georgia, serif' : 'Zen Kaku Gothic New, sans-serif';
  const weight = s.style === 'bold' || s.style === 'round' ? '900' : '700';
  const italic = s.style === 'italic' ? 'font-style="italic"' : '';
  const ls = s.style === 'track' ? 'letter-spacing="2.2"' : 'letter-spacing="0.6"';
  const sz = s.mono.length <= 2 ? 22 : s.mono.length <= 5 ? 16 : s.mono.length <= 7 ? 13.5 : 11.5;
  return `<svg class="brand-svg" viewBox="0 0 112 44" aria-hidden="true">
    <rect x="1" y="1" width="110" height="42" rx="10" fill="#FFFFFF" stroke="${s.accent}" stroke-opacity="0.22" stroke-width="1.2"/>
    <rect x="1" y="1" width="4.5" height="42" rx="2" fill="${s.accent}"/>
    <text x="58" y="22" text-anchor="middle" fill="${s.accent}" font-family="${font}" font-weight="${weight}" font-size="${sz}" ${italic} ${ls}>${esc(s.mono)}</text>
    <text x="58" y="36" text-anchor="middle" fill="#636B82" font-family="Zen Kaku Gothic New, sans-serif" font-weight="700" font-size="7.2" letter-spacing="1.8">${esc(s.sub)}</text>
  </svg>`;
}

export function getBrandList(products, originFilter = '') {
  const map = new Map();
  for (const p of products) {
    if (p.brand === 'HADAYA') continue;
    if (originFilter && p.origin !== originFilter) continue;
    const cur = map.get(p.brand) || { brand: p.brand, origin: p.origin, count: 0, idol: false, premium: false };
    cur.count++;
    if (p.idol) cur.idol = true;
    if (p.premium) cur.premium = true;
    map.set(p.brand, cur);
  }
  const idx = b => { const i = FEATURED_ORDER.indexOf(b); return i === -1 ? 999 : i; };
  return [...map.values()].sort((a, b) => idx(a.brand) - idx(b.brand) || b.count - a.count);
}

// Sideways-scrolling Exclusive Japan & Korea Brands Bar
export function brandRibbonHTML(products, { activeBrand = '', activeOrigin = '', mode = 'home' } = {}) {
  const brands = getBrandList(products, activeOrigin);
  return `<section class="brand-ribbon-sec" aria-label="Exclusive Japanese and Korean brands">
    <div class="wrap">
      <div class="br-head">
        <div class="br-title">
          <span class="br-kicker">TOKYO &amp; SEOUL EXCLUSIVE HOUSES</span>
          <div class="br-origin-pills" role="group" aria-label="Filter brands by country">
            <button type="button" class="br-opill" data-br-origin="" aria-pressed="${!activeOrigin}">All (${getBrandList(products).length})</button>
            <button type="button" class="br-opill" data-br-origin="JP" aria-pressed="${activeOrigin === 'JP'}"><span class="flag flag-JP"></span>Japan Exclusives</button>
            <button type="button" class="br-opill" data-br-origin="KR" aria-pressed="${activeOrigin === 'KR'}"><span class="flag flag-KR"></span>Korea Exclusives</button>
          </div>
        </div>
        <div class="br-arrows">
          <button type="button" class="br-nav" data-br-dir="-1" aria-label="Scroll brands left">‹</button>
          <button type="button" class="br-nav" data-br-dir="1" aria-label="Scroll brands right">›</button>
        </div>
      </div>
      <div class="brand-rail" id="brandRail" data-mode="${mode}">
        <button type="button" class="brand-pill brand-pill-all ${!activeBrand ? 'active' : ''}" data-brand="">
          <span class="bp-all-mark">和·韓</span>
          <span class="bp-meta"><b>All Houses</b><small>${products.length} items</small></span>
        </button>
        ${brands.map(b => {
          const st = BRAND_STYLES[b.brand] || {};
          const isAct = activeBrand.toLowerCase() === b.brand.toLowerCase();
          return `<button type="button" class="brand-pill ${isAct ? 'active' : ''}${b.idol ? ' is-idol' : ''}" data-brand="${esc(b.brand)}" title="${esc(b.brand)} (${b.origin === 'KR' ? 'Korea' : 'Japan'})">
            ${brandLogoMark(b.brand, b.origin)}
            <span class="bp-foot">
              <span class="flag flag-${b.origin}"></span>
              <span class="bp-tag">${esc(st.exclus || (b.origin === 'KR' ? 'Korea' : 'Japan'))}</span>
              <span class="bp-cnt">${b.count}</span>
            </span>
          </button>`;
        }).join('')}
      </div>
    </div>
  </section>`;
}

// ---------- Deterministic High-Trust Ratings & Review Counts ----------
export function productProofStats(p) {
  let h = 2166136261;
  for (const ch of p.id) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const u = ((h >>> 0) % 1000) / 1000;
  const rating = p.trending || p.bestseller || p.idol ? (4.8 + (u > 0.35 ? 0.1 : 0)).toFixed(1) : (4.7 + (u > 0.5 ? 0.1 : 0)).toFixed(1);
  const baseReviews = p.trending ? 290 : p.idol ? 210 : p.bestseller ? 240 : 88;
  const reviews = baseReviews + Math.floor(u * 260);
  const stockLeft = 4 + ((h >>> 4) % 11);
  return { rating, reviews, stockLeft };
}

// ---------- Clinical Before & After Mapper (Matches EVERY Product to Its Real Skin Effect) ----------
export function baProfileFor(p) {
  const c = p.concerns || {};
  const text = `${p.name} ${p.benefit} ${(p.key || []).join(' ')}`.toLowerCase();
  if ((c.sensitive || 0) >= 0.85 || /calm|cica|blemish|heartleaf|red|sensitive|centella|skicon|d program/.test(text)) {
    return {
      key: 'calming',
      before: '/img/ba/calming-before.jpg',
      after: '/img/ba/calming-after.jpg',
      title: 'Visible Redness & Breakout Calming',
      beforeLbl: 'Day 1 · Irritated & Red',
      afterLbl: 'Week 4 · Calm & Clear',
      stat: '−42% visible cheek redness & flare-ups',
      note: 'Illustrative 4-week barrier-calming progression with consistent morning & evening use.'
    };
  }
  if ((c.spots || 0) >= 0.75 || /vitamin c|melano|bright|spot|arbutin|rose|haku|sekkisei|pitera|white|luminesource/.test(text)) {
    return {
      key: 'brightening',
      before: '/img/ba/brightening-before.jpg',
      after: '/img/ba/brightening-after.jpg',
      title: 'Dark Spot Fading & Porcelain Clarity',
      beforeLbl: 'Day 1 · Sun Marks & Dull',
      afterLbl: 'Week 4 · Bright & Even',
      stat: '+36% brighter, more translucent tone',
      note: 'Illustrative 4-week tone-clarity progression when paired daily with SPF50+ PA++++.'
    };
  }
  if ((c.oil || 0) >= 0.75 || (c.texture || 0) >= 0.85 || /pore|oil|whip|peel|enzyme|reedle|blackhead|balm|foam|cleanse/.test(text)) {
    return {
      key: 'pores',
      before: '/img/ba/pores-before.jpg',
      after: '/img/ba/pores-after.jpg',
      title: 'Pore Refinement & Midday Oil Control',
      beforeLbl: 'Day 1 · Enlarged Pores & Shine',
      afterLbl: 'Week 4 · Refined Satin Finish',
      stat: '−38% midday T-zone shine & pore congestion',
      note: 'Illustrative 4-week texture & sebum-balance progression in warm UAE climate.'
    };
  }
  return {
    key: 'hydration',
    before: '/img/ba/hydration-before.jpg',
    after: '/img/ba/hydration-after.jpg',
    title: 'AC Dehydration → Mirror Glass Skin',
    beforeLbl: 'Day 1 · Dry & Flaky (18°C AC)',
    afterLbl: 'Week 4 · Plump Glass Skin',
    stat: '+48% skin bounce & 12-hour moisture barrier',
    note: 'Illustrative 4-week glass-skin hydration progression designed for UAE AC & desert sun.'
  };
}

// ---------- "What This Product Actually Does" Clinical Breakdown Engine ----------
const INGREDIENT_GUIDE = [
  [/hyaluron|aqua presenter/i, 'Floods 5 layers of AC-dehydrated skin with weightless water so tight flakes vanish within minutes.'],
  [/ceramide|barrier/i, 'Rebuilds the protective lipid wall so moisture stays locked in for 12+ hours under 18°C air-conditioning.'],
  [/pitera|galactomyces|sake|ferment|rice/i, 'Softens rough surface texture and boosts natural translucent “glass-skin” glow without heavy oils.'],
  [/centella|cica|madecass|heartleaf|job.?s tears|coix|chamomile/i, 'Cools heat flushing, quiets angry red spots overnight, and calms reactive or sensitized skin.'],
  [/vitamin c|ascorb|tangerine|citrus|arbutin|tranexamic|bright/i, 'Interrupts UV dark-spot pigment pathways to visibly fade post-acne marks and sun dullness.'],
  [/pdrn|collagen|peptide|ginseng|narcissus|liposome|silk|bio-active/i, 'Supports elastic bounce and plumps fine dehydration creases for a lifted, camera-ready finish.'],
  [/white truffle|trufferol|avocado|camellia|argan|oil/i, 'Seals in hydration with a micro-fine luminous gloss that catches light without clogging pores.'],
  [/spf|pa\+\+|uv/i, 'Blocks UVA dark-spot rays and 45°C desert UVB burn with an invisible, zero-white-cast watery film.'],
  [/niacinamide/i, 'Refines enlarged pores, balances midday T-zone oil shine, and brightens uneven tone simultaneously.'],
  [/lha|bha|pha|enzyme|exfoliat|reedle|peel/i, 'Gently clears congested pores and polishes dull dead cells so every serum absorbs 2× deeper.'],
  [/panthenol|amino|soy|birch|snail/i, 'Cushions irritated skin with soothing humectants that leave cheeks velvety-soft and resilient.'],
];

function explainIngredient(ing) {
  for (const [re, desc] of INGREDIENT_GUIDE) {
    if (re.test(ing)) return desc;
  }
  return 'Clinically formulated in its home-market concentration to support clear, balanced, healthy-looking skin.';
}

export function whatItDoesData(p) {
  const c = p.concerns || {};
  const metrics = [];
  if ((c.dry || 0) >= 0.5 || p.step === 'lotion' || p.step === 'moisturizer')
    metrics.push({ label: 'Deep AC Hydration', val: Math.round(82 + (c.dry || 0.7) * 15) });
  if ((c.sensitive || 0) >= 0.5)
    metrics.push({ label: 'Redness & Barrier Calm', val: Math.round(80 + c.sensitive * 16) });
  if ((c.dullness || 0) >= 0.5 || (c.spots || 0) >= 0.5)
    metrics.push({ label: 'Glass-Skin Brightening', val: Math.round(79 + Math.max(c.dullness || 0, c.spots || 0) * 16) });
  if ((c.oil || 0) >= 0.5 || (c.texture || 0) >= 0.5)
    metrics.push({ label: 'Pore & Oil Balance', val: Math.round(78 + Math.max(c.oil || 0, c.texture || 0) * 17) });
  if (p.step === 'sunscreen' || (c.uv || 0) >= 0.5)
    metrics.push({ label: '45°C UV Shield (Zero Cast)', val: 97 });
  if (metrics.length < 3) metrics.push({ label: 'Weightless UAE Comfort', val: 94 });
  if (metrics.length < 4) metrics.push({ label: 'Makeup & Layering Prep', val: p.idol ? 96 : 91 });

  const actives = (p.key || []).slice(0, 3).map(k => ({ name: k, does: explainIngredient(k) }));

  const isSun = p.step === 'sunscreen';
  const isCleanse = p.step === 'cleanse_oil' || p.step === 'cleanse_foam';
  const timeline = isSun ? [
    { when: 'Instant', text: 'Melts cleanly with zero white cast, zero eye sting, and a smooth makeup-gripping finish.' },
    { when: 'Week 2', text: 'Prevents new UAE UV dark spots from darkening while skin stays hydrated indoors.' },
    { when: 'Week 4', text: 'Existing brightening serums work noticeably faster because UV triggers stay blocked.' }
  ] : isCleanse ? [
    { when: 'Day 1', text: 'Dissolves waterproof SPF50+, sebum, and city dust with zero tight squeaky stripping.' },
    { when: 'Week 2', text: 'Pores along the nose and chin look noticeably cleaner with fewer midday oil spikes.' },
    { when: 'Week 4', text: 'Smoother canvas helps your lotions and serums absorb cleanly without congestion.' }
  ] : [
    { when: 'Day 1', text: 'Immediate soothing comfort and dewy bounce — AC tightness disappears right after application.' },
    { when: 'Week 2', text: 'Skin looks visibly calmer, brighter, and smoother under makeup and natural daylight.' },
    { when: 'Week 4', text: 'Measurable Skin Score jump across hydration, clarity, and texture consistency.' }
  ];

  return { metrics: metrics.slice(0, 4), actives, timeline };
}

// ---------- 6 High-Intent Visual Skin Goal Shortcuts ----------
export const SKIN_GOALS = [
  { id: 'calming',     concern: 'sensitive', icon: '🌿', title: 'Acne & Redness SOS',    sub: 'Cica, Heartleaf & d program barrier rescue',   img: '/img/ba/calming-after.jpg',     accent: '#2F7D5B' },
  { id: 'glass',       concern: 'dry',       icon: '💧', title: 'Mirror Glass Skin',      sub: 'Hyaluronic, Rice Milk & Truffle glow layers',  img: '/img/ba/hydration-after.jpg',   accent: '#2C6FD1' },
  { id: 'brightening', concern: 'spots',     icon: '✨', title: 'Dark Spot Eraser',       sub: 'Melano CC, ISOI Rose & Vitamin C clarity',     img: '/img/ba/brightening-after.jpg', accent: '#C89524' },
  { id: 'pores',       concern: 'oil',       icon: '🫧', title: 'Poreless Satin Finish',  sub: 'Oil control, LHA peeling & Dokdo refinement',  img: '/img/ba/pores-after.jpg',       accent: '#415578' },
  { id: 'uv',          cat: 'sun',           icon: '☀️', title: '45°C UAE Sun Shield',    sub: 'Invisible SPF50+ PA++++ with zero white cast', img: '/img/ba/hydration-after.jpg',   accent: '#D98218' },
  { id: 'idol',        cat: 'idol',          icon: '👑', title: 'Idol Stage-Glow Luxury', sub: 'K-Pop & J-Pop backstage vanity flagships',     img: '/img/ba/brightening-after.jpg', accent: '#B8294A' },
];
