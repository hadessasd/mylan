import { analyzeSkin, loadLandmarker, liveCheck, frameSharpness, blendScores, overallScore } from './skin-engine.js';
import { buildRoutine, CONCERN_COPY } from './recommend.js';
import { productArt, drawOverlay, progressChart, shareCard, skinRadarChart, LABELS, esc } from './visuals.js';
import { brandRibbonHTML, productProofStats, baProfileFor, whatItDoesData, SKIN_GOALS } from './catalog-ui.js';

// ---------------- state ----------------
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const view = $('#view');
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('hadaya.' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('hadaya.' + k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };

const state = {
  products: [], byId: new Map(), config: {},
  cart: load('cart', []), scans: load('scans', []), survey: load('survey', { concerns: [] }),
  result: null, routine: null, kits: []
};

const aed = v => `AED ${Math.round(v * 100) % 100 === 0 ? Math.round(v) : v.toFixed(2)}`;
const STEP = { cleanse_oil: 'Oil cleanse', cleanse_foam: 'Foam cleanse', lotion: 'Lotion', serum: 'Serum', moisturizer: 'Moisturiser', allinone: 'All-in-one', sunscreen: 'Sunscreen', mask: 'Mask', box: 'Gift box', eye: 'Eye care', lip: 'Lips', hair: 'Hair', body: 'Body', tool: 'Treatment' };
const SCORE_HELP = {
  hydration: 'Estimated from texture and your answers',
  oil: 'How much shine shows on your T-zone',
  redness: 'Less visible redness scores higher',
  spots: 'Fewer small dark marks scores higher',
  texture: 'Smoother-looking skin scores higher',
  evenness: 'How even your tone looks',
  darkCircles: 'Under-eye compared with cheeks'
};
const LOW = 68;

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), 2400);
}

// ---------------- boot ----------------
async function boot() {
  try {
    const [p, c, k, rs] = await Promise.all([fetch('/api/products').then(r => r.json()), fetch('/api/config').then(r => r.json()), fetch('/api/kits').then(r => r.json()), fetch('/api/results').then(r => r.ok ? r.json() : []).catch(() => [])]);
    state.products = p; state.byId = new Map(p.map(x => [x.id, x])); state.config = c; state.kits = k; state.results = rs;
  } catch (e) {
    view.innerHTML = `<div class="wrap prose"><h1>We can’t load the shop right now</h1><p>Check your connection and refresh the page.</p></div>`;
    return;
  }
  state.cart = state.cart.filter(i => state.byId.has(i.id));
  footer();
  updateBagCount();
  initTilt();
  window.addEventListener('hashchange', render);
  $('#bagBtn').addEventListener('click', openDrawer);
  $('#drawerClose').addEventListener('click', closeDrawer);
  $('#scrim').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });
  render();
  // warm up the face model in the background so the scan feels instant
  if ('requestIdleCallback' in window) requestIdleCallback(() => loadLandmarker()); else setTimeout(loadLandmarker, 1500);
}

function footer() {
  const c = state.config;
  $('#footNote').textContent = [c.deliveryNote, c.registrationNote, `© ${new Date().getFullYear()} HADAYA. Skin Score describes how skin looks in a photo and is not medical advice.`].filter(Boolean).join('. ').replace(/\.\./g, '.');
  if (c.whatsapp) { const a = $('#footWa'); a.href = `https://wa.me/${c.whatsapp}`; a.hidden = false; a.target = '_blank'; a.rel = 'noopener'; }
}

// ---------------- router ----------------
const routes = { '': home, scan, result: resultView, shop, p: productView, progress, about, privacy, thanks };
function parse() {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, qs] = h.split('?');
  const [r, ...args] = path.split('/');
  return { r: r || '', args, q: new URLSearchParams(qs || '') };
}
async function render() {
  stopCamera();
  destroyViewer();
  const { r, args, q } = parse();
  const fn = routes[r] || home;
  view.classList.remove('view-enter'); void view.offsetWidth;
  await fn({ args, q });
  view.classList.add('view-enter');
  hydrate3D(view); bindSliders(view);
  $$('[data-nav]').forEach(a => {
    const isIdol = r === 'shop' && q.get('cat') === 'idol';
    const match = (a.dataset.nav === 'idol' && isIdol) || (a.dataset.nav === 'shop' && r === 'shop' && !isIdol) || (a.dataset.nav === r && r !== 'shop') || (r === 'result' && a.dataset.nav === 'scan');
    if (match) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  if (!q.has('keep')) window.scrollTo(0, 0);
}

// ---------------- shared bits ----------------
const SKIN = {
  oily: { name: 'Oily', jp: '脂', line: 'Shine by noon and visible pores. Light textures and oil-balancing cleansers.' },
  combination: { name: 'Combination', jp: '混', line: 'Oily T-zone, drier cheeks. Balancing care that treats both.' },
  dry: { name: 'Dry', jp: '乾', line: 'Tight after washing and flaky in the AC. Deep hydration and ceramides.' },
  sensitive: { name: 'Sensitive', jp: '敏', line: 'Stings, flushes or reacts easily. Fragrance-free, barrier-first care.' },
  normal: { name: 'Normal', jp: '普', line: 'Comfortable most days. Keep it hydrated, protected and glowing.' }
};
const CATS = [
  ['all', 'Everything'], ['idol', '✨ Idol Picks'], ['lotion', 'Lotions'], ['serum', 'Serums'], ['cleanser', 'Cleansers'], ['moisturizer', 'Moisturisers'],
  ['sun', 'Sunscreen'], ['mask', 'Masks & pads'], ['luxury', 'Premium'], ['kits', 'Gift boxes']
];
const ORIGIN = { JP: { name: 'Japan', adj: 'Japanese', lang: 'ja', edition: 'Japan-market edition', editionLine: 'This is the version sold in Japanese drugstores, with its Japanese label.' },
  KR: { name: 'Korea', adj: 'Korean', lang: 'ko', edition: 'Korea-market edition', editionLine: 'This is the version sold in Korea, with its Korean label.' } };
function inCat(p, cat) {
  switch (cat) {
    case 'idol': return !!p.idol;
    case 'lotion': return p.step === 'lotion';
    case 'serum': return p.step === 'serum';
    case 'cleanser': return p.step === 'cleanse_oil' || p.step === 'cleanse_foam';
    case 'moisturizer': return p.step === 'moisturizer' || p.step === 'allinone';
    case 'sun': return p.category === 'sun';
    case 'mask': return p.category === 'mask';
    case 'luxury': return !!p.premium;
    case 'kits': return p.category === 'box';
    default: return true;
  }
}

let webgl = null;
const has3D = () => (webgl ??= (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })());
let three = null;
const load3D = () => (three ??= import('./three-products.js'));

// product image: original illustration first, swapped for a studio 3D render when it scrolls into view
function pimg(p, cls = '') {
  if (p.photos?.length && p.use3D !== true) return `<span class="pimg pimg-real ${cls}"><img src="${p.photos[0]}" alt="${esc(p.brand + ' ' + p.name)}" loading="lazy"></span>`;
  return `<span class="pimg ${cls}" data-3d="${p.id}">${productArt(p)}</span>`;
}

let io3d = null;
function hydrate3D(root = document) {
  if (!has3D()) return;
  io3d ??= new IntersectionObserver(entries => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      io3d.unobserve(en.target);
      const el = en.target; const p = state.byId.get(el.dataset['3d']); if (!p) continue;
      load3D().then(m => m.thumbURL(p)).then(url => {
        if (!url || !el.isConnected) return;
        const img = new Image(); img.alt = `${p.brand} ${p.name}`; img.className = 'p3d'; img.src = url;
        img.onload = () => { el.append(img); requestAnimationFrame(() => el.classList.add('is3d')); };
      }).catch(() => {});
    }
  }, { rootMargin: '300px' });
  $$('[data-3d]', root).forEach(el => { if (!el.classList.contains('is3d')) io3d.observe(el); });
}

// pointer tilt for anything with data-tilt
function initTilt() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const el = e.target.closest?.('[data-tilt]'); if (!el) return;
    const r = el.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--ry', `${(nx * 14).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${(-ny * 10).toFixed(2)}deg`);
    el.style.setProperty('--gx', `${((nx + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty('--gy', `${((ny + 0.5) * 100).toFixed(1)}%`);
  });
  document.addEventListener('pointerout', e => {
    const el = e.target.closest?.('[data-tilt]'); if (!el || el.contains(e.relatedTarget)) return;
    el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg');
  });
}

function badgeFor(p) {
  if (p.idol) return `<span class="badge badge-idol">★ ${p.idol === 'KR' ? 'K-Pop Idol' : 'J-Pop Idol'}</span>`;
  if (p.trending) return `<span class="badge badge-rank">Trending #${p.trending}</span>`;
  if (p.award && /202[56]/.test(p.award)) return `<span class="badge badge-award">★ Award winner</span>`;
  if (p.premium) return `<span class="badge badge-lux">Premium</span>`;
  if (p.bestseller) return `<span class="badge">Bestseller</span>`;
  if (p.featured) return `<span class="badge">Gift box</span>`;
  return '';
}

function card(p, { rank = false } = {}) {
  const tags = [p.alcoholFree && 'Alcohol-free', p.fragranceFree && 'Fragrance-free'].filter(Boolean);
  const st = productProofStats(p);
  return `<article class="card${rank ? ' card-ranked' : ''}${p.idol ? ' card-idol' : ''}">
    ${rank && p.trending ? `<span class="rank" aria-label="Rank ${p.trending}">${p.trending}</span>` : ''}
    <a class="card-stage" href="#/p/${p.id}" data-tilt aria-label="${esc(p.brand + ' ' + p.name)}">
      <span class="card-tilt">${pimg(p)}<span class="card-glare"></span></span>
      ${rank ? '' : badgeFor(p)}
      <span class="pop-tag"><small>AED</small>${p.price}</span>
    </a>
    <div class="card-body">
      <div class="card-meta-row">
        <p class="card-brand"><span class="flag flag-${p.origin}" aria-hidden="true"></span>${esc(p.brand)}</p>
        <span class="card-rating" aria-label="Rated ${st.rating} out of 5">★ ${st.rating} <small>(${st.reviews})</small></span>
      </div>
      <a class="card-name" href="#/p/${p.id}">${esc(p.name)}</a>
      <p class="card-benefit">${esc(p.benefit)}</p>
      ${tags.length ? `<p class="card-tags">${tags.map(t => `<span class="tag">${t}</span>`).join('')}</p>` : ''}
      <div class="card-actions">
        <button class="quick-add" data-add="${p.id}" aria-label="Add ${esc(p.brand + ' ' + p.name)} to bag">Add to bag</button>
        <a class="quick-view" href="#/p/${p.id}" title="Inspect 3D & Before/After">3D &amp; Effects</a>
      </div>
    </div>
  </article>`;
}
const popSlot = p => card(p);

// K-Pop & J-Pop Idol Backstage Vanity Card (Girls — Premium Stage-Glow Showcase)
function idolCard(p) {
  const st = productProofStats(p);
  return `<article class="icard" data-idol-origin="${p.idol}">
    <a class="icard-stage" href="#/p/${p.id}" data-tilt aria-label="${esc(p.brand + ' ' + p.name)}">
      <span class="card-tilt">${pimg(p)}</span>
      <span class="icard-pill">${p.idol === 'KR' ? '🇰🇷 K-POP STAGE GLOW' : '🇯🇵 J-POP PORCELAIN'}</span>
      <span class="icard-hd">HD 360°</span>
    </a>
    <div class="icard-body">
      <div class="icard-top">
        <span class="icard-brand">${esc(p.brand)}</span>
        <span class="icard-stars">★ ${st.rating}</span>
      </div>
      <a class="icard-name" href="#/p/${p.id}">${esc(p.name)}</a>
      <p class="icard-tag">${esc(p.idolTag || 'Backstage Vanity Favorite')}</p>
      <p class="icard-note">${esc(p.idolNote || p.benefit)}</p>
      <div class="icard-foot">
        <span class="icard-price"><small>AED </small>${p.price}</span>
        <div class="icard-btns">
          <a class="btn btn-ghost btn-small icard-inspect" href="#/p/${p.id}">Before/After</a>
          <button class="btn btn-rose btn-small" data-add="${p.id}">Add to bag</button>
        </div>
      </div>
    </div>
  </article>`;
}

function idolSection() {
  const list = state.products.filter(p => p.idol).sort((a, b) => (b.premium ? 1 : 0) - (a.premium ? 1 : 0) || b.price - a.price);
  if (!list.length) return '';
  const krCnt = list.filter(p => p.idol === 'KR').length;
  const jpCnt = list.filter(p => p.idol === 'JP').length;
  const idolKits = state.kits.filter(k => k.idol);
  return `<section class="sec idol-sec" id="idolVanity" aria-labelledby="idolH">
    <div class="wrap">
      <div class="idol-head">
        <div>
          <p class="idol-kicker">✦ CHEONGDAM-DONG &amp; TOKYO BACKSTAGE VANITIES · GIRLS</p>
          <h2 id="idolH">K-Pop &amp; J-Pop Idol Vanity Picks</h2>
          <p class="sec-lead">The luxury stage-prep icons, overnight tour masks, and porcelain glow serums coveted in Seoul girl-group makeup rooms and Tokyo idol dressing suites — sealed home-market editions.</p>
        </div>
        <div class="idol-tabs" role="tablist" aria-label="Filter Idol picks">
          <button type="button" class="idol-tab" data-idol-tab="all" aria-selected="true">All Idol (${list.length})</button>
          <button type="button" class="idol-tab" data-idol-tab="KR" aria-selected="false"><span class="flag flag-KR"></span>K-Pop Stage (${krCnt})</button>
          <button type="button" class="idol-tab" data-idol-tab="JP" aria-selected="false"><span class="flag flag-JP"></span>J-Pop Porcelain (${jpCnt})</button>
        </div>
      </div>
      <div class="irail" id="idolRail">${list.map(idolCard).join('')}</div>
      ${idolKits.length ? `<div class="idol-kits-wrap">
        <div class="shelf-head" style="margin-bottom:18px">
          <div><h3 class="idol-subh">Complete Idol Vanity Ritual Sets · Save ${state.config.routineDiscount}%</h3></div>
          <a class="link link-rose" href="#/shop?cat=idol">Shop all ${list.length} Idol icons →</a>
        </div>
        <div class="kits kits-idol">${idolKits.map(kitCard).join('')}</div>
      </div>` : ''}
    </div>
  </section>`;
}

// premium card: bigger stage, the brand's own tested claim, gold detailing
function premiumCard(p) {
  return `<article class="pcard">
    <a class="pcard-stage" href="#/p/${p.id}" data-tilt aria-label="${esc(p.brand + ' ' + p.name)}"><span class="card-tilt">${pimg(p)}</span></a>
    <div class="pcard-body">
      <p class="pcard-brand"><span class="flag flag-${p.origin}" aria-hidden="true"></span>${esc(p.brand)}</p>
      <a class="pcard-name" href="#/p/${p.id}">${esc(p.name)}</a>
      <p class="pcard-benefit">${esc(p.benefit)}</p>
      ${p.proof ? `<p class="pcard-proof">${esc(p.proof)}</p>` : ''}
      <div class="pcard-foot"><span class="pcard-price"><small>AED </small>${p.price}</span><button class="btn btn-gold btn-small" data-add="${p.id}" aria-label="Add ${esc(p.brand + ' ' + p.name)} to bag">Add to bag</button></div>
    </div>
  </article>`;
}
function premiumSection() {
  const list = state.products.filter(p => p.premium).sort((a, b) => b.price - a.price);
  if (!list.length) return '';
  const kits = state.kits.filter(k => k.premium);
  return `<section class="sec premium-sec" aria-labelledby="premH">
    <div class="wrap">
      <div class="shelf-head">
        <div><h2 id="premH">Premium</h2><p class="sec-lead">The flagship formulas from Japan’s and Korea’s great beauty houses: SK-II, Clé de Peau Beauté, Shiseido, Cosme Decorte, Sulwhasoo and The History of Whoo. More concentrated actives and more years of research, sealed in their original boxes.</p></div>
        <a class="link link-gold" href="#/shop?cat=luxury&sort=high">Shop all premium</a>
      </div>
      <div class="prail">${list.map(premiumCard).join('')}</div>
      <ul class="perks"><li>Original sealed box with batch code</li><li>Free express delivery</li><li>Refill subscriptions save ${state.config.subscriptionDiscount}%</li></ul>
      ${kits.length ? `<div class="kits kits-premium">${kits.map(kitCard).join('')}</div>` : ''}
    </div>
  </section>`;
}

function kitCard(k) {
  const items = k.items.map(id => state.byId.get(id)).filter(Boolean);
  const full = items.reduce((s, p) => s + p.price, 0);
  const price = full * (1 - state.config.routineDiscount / 100);
  return `<article class="kit${k.premium ? ' kit-premium' : ''}">
    <div class="kit-stage" data-tilt><span class="card-tilt kit-row">${items.map(p => pimg(p, 'kit-item')).join('')}</span><span class="kit-jp" aria-hidden="true">${esc(k.jp)}</span></div>
    <div class="kit-body">
      <p class="kit-for">${esc(k.for)}</p>
      <h3>${esc(k.name)}</h3>
      <p class="kit-line">${esc(k.line)}</p>
      <ul class="kit-list">${items.map(p => `<li><a href="#/p/${p.id}">${esc(p.brand)} ${esc(p.name)}</a></li>`).join('')}</ul>
      <div class="kit-foot"><p class="kit-price"><span class="strike">${aed(full)}</span>${aed(price)}</p><button class="btn btn-ink btn-small" data-kit="${k.id}">Add kit, save ${state.config.routineDiscount}%</button></div>
    </div>
  </article>`;
}

function bindKits(root = view) {
  $$('[data-kit]', root).forEach(b => b.addEventListener('click', () => {
    const k = state.kits.find(x => x.id === b.dataset.kit); if (!k) return;
    k.items.forEach(id => addToCart(id, 1, 0, true, false)); persistCart();
    toast(`${k.name} added to your bag`); openDrawer();
  }));
}

function heroScanner() {
  return `<div class="hero-phone-wrap" aria-hidden="true">
    <div class="hero-phone">
      <div class="hp-island"></div>
      <div class="hp-screen">
        <!-- Stage 1: Real person live 478-point scan -->
        <div class="hp-stage hp-s1">
          <img class="hp-photo" src="/img/scan-model.jpg" alt="">
          <div class="hp-tel"><span>✓ LIGHT</span><span>✓ FRAMING</span><span>✓ FOCUS</span></div>
          <svg class="hp-mesh" viewBox="0 0 300 540" preserveAspectRatio="xMidYMid slice">
            <ellipse cx="150" cy="242" rx="84" ry="112" fill="none" stroke="#F2C230" stroke-width="2" stroke-dasharray="6 5"/>
            <path d="M36,136 L36,112 L60,112 M240,112 L264,112 L264,136 M36,348 L36,372 L60,372 M240,372 L264,372 L264,348" fill="none" stroke="#17224D" stroke-opacity=".55" stroke-width="2.5" stroke-linecap="round"/>
            <circle cx="150" cy="196" r="3" fill="#F2C230"/><circle cx="114" cy="272" r="3" fill="#F2C230"/><circle cx="186" cy="272" r="3" fill="#F2C230"/>
          </svg>
          <div class="hp-beam"></div>
          <div class="hp-pill">01 · Scanning 478 points…</div>
        </div>
        <!-- Stage 2: Instant Skin Score rating -->
        <div class="hp-stage hp-s2">
          <div class="hp-uhead"><img src="/img/scan-model.jpg" alt=""><div><b>Your Skin Rating</b><small>Combination · Verified ✓</small></div></div>
          <div class="hp-ring-box">
            <svg viewBox="0 0 160 160" width="136" height="136" style="transform:rotate(-90deg)">
              <circle cx="80" cy="80" r="66" fill="none" stroke="#DCE5F2" stroke-width="12"/>
              <circle cx="80" cy="80" r="66" fill="none" stroke="#17224D" stroke-width="12" stroke-linecap="round" stroke-dasharray="415" stroke-dashoffset="75"/>
              <circle cx="80" cy="80" r="66" fill="none" stroke="#F2C230" stroke-width="4" stroke-linecap="round" stroke-dasharray="415" stroke-dashoffset="92"/>
            </svg>
            <div class="hp-score-num"><b>82</b><span>SKIN SCORE</span></div>
          </div>
          <div class="hp-bars">
            <div><span>Hydration</span><b>74</b></div>
            <div><span>Even tone</span><b>86</b></div>
            <div><span>Clarity</span><b>79</b></div>
            <div><span>Oil balance</span><b>71</b></div>
          </div>
          <div class="hp-pill hp-pill-ai">02 · Score calculated ✓</div>
        </div>
        <!-- Stage 3: Matched Routine -->
        <div class="hp-stage hp-s3">
          <div class="hp-rhead"><span>03 · Matched Routine</span><b>82</b></div>
          <div class="hp-ritems">
            <div class="hp-ritem"><div><small>AM · STEP 1</small><b>d program Lotion EX</b></div><span>AED 149</span></div>
            <div class="hp-ritem"><div><small>AM · STEP 2</small><b>Torriden DIVE-IN Serum</b></div><span>AED 95</span></div>
            <div class="hp-ritem"><div><small>PM · STEP 3</small><b>Melano CC Premium</b></div><span>AED 85</span></div>
          </div>
          <div class="hp-rbtn">Add full routine · Save 10% →</div>
        </div>
      </div>
    </div>
    <div class="hp-dots"><span>01 Scan</span><span>02 Rating</span><span>03 Routine</span></div>
  </div>`;
}

// ---------------- BEFORE / AFTER ----------------
const fmtDate = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const shortTitle = p => p.name.replace(/\s*SPF.*$/i, '').replace(/\s*\(.*\)$/, '');
// a drag slider: the "after" image is revealed over the "before" image
function baSlider(before, after, { labels = ['Before', 'After'], caption = '', start = 50 } = {}) {
  return `<figure class="ba-slider" style="--pos:${start}%">
    <div class="ba-frame">
      <img class="ba-img ba-before" src="${esc(before)}" alt="${esc(labels[0])}" loading="lazy" draggable="false">
      <img class="ba-img ba-after" src="${esc(after)}" alt="${esc(labels[1])}" loading="lazy" draggable="false">
      <span class="ba-tag ba-tag-l">${esc(labels[0])}</span><span class="ba-tag ba-tag-r">${esc(labels[1])}</span>
      <span class="ba-handle" aria-hidden="true"><i></i></span>
      <input class="ba-range" type="range" min="0" max="100" value="${start}" aria-label="Compare ${esc(labels[0])} with ${esc(labels[1])}">
    </div>
    ${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}
  </figure>`;
}
function bindSliders(root = document) {
  $$('.ba-range', root).forEach(r => {
    if (r.dataset.bound) return; r.dataset.bound = '1';
    const fig = r.closest('.ba-slider');
    r.addEventListener('input', () => fig.style.setProperty('--pos', r.value + '%'));
  });
}
// a stylised map of the face zones, coloured by score (used to explain progress before any real photos exist)
function zoneMap(sc, label) {
  const col = v => v >= 80 ? '#7FB59A' : v >= 68 ? '#E8C766' : '#E39A7B';
  const z = (d, v, k) => `<path d="${d}" fill="${col(v)}" opacity=".85"><title>${k} ${v}</title></path>`;
  return `<svg viewBox="0 0 240 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(label)}">
    <rect width="240" height="300" fill="#F3F5F8"/>
    <ellipse cx="120" cy="156" rx="86" ry="112" fill="#fff" stroke="#17224D" stroke-opacity=".25" stroke-width="2"/>
    ${z('M62 92 Q120 52 178 92 L170 112 Q120 92 70 112Z', sc.forehead, 'Forehead')}
    ${z('M108 120 L132 120 L138 188 L102 188Z', sc.nose, 'Nose')}
    ${z('M50 150 Q62 132 92 138 L96 196 Q68 206 54 186Z', sc.cheekL, 'Left cheek')}
    ${z('M190 150 Q178 132 148 138 L144 196 Q172 206 186 186Z', sc.cheekR, 'Right cheek')}
    ${z('M92 222 Q120 244 148 222 L142 248 Q120 262 98 248Z', sc.chin, 'Chin')}
  </svg>`;
}
const svgURL = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
function resultsSection() {
  const shared = state.results || [];
  const clinicalCards = [
    { key: 'hydration', before: '/img/ba/hydration-before.jpg', after: '/img/ba/hydration-after.jpg', labels: ['Day 1 · Dry', 'Wk 4 · Glass'], stat: '+48% Hydration', caption: 'Hydrating 5D hyaluronic & rice-milk layering in 18°C Dubai AC.', prodId: 'torriden-divein-serum' },
    { key: 'calming', before: '/img/ba/calming-before.jpg', after: '/img/ba/calming-after.jpg', labels: ['Day 1 · Red', 'Wk 4 · Calm'], stat: '−42% Visible Redness', caption: 'Medicated barrier care & 10-Cica calming for reactive cheeks.', prodId: 'dprogram-lotion' },
    { key: 'brightening', before: '/img/ba/brightening-before.jpg', after: '/img/ba/brightening-after.jpg', labels: ['Day 1 · Marks', 'Wk 4 · Bright'], stat: '+36% Clarity', caption: 'Japanese Vitamin C & Bulgarian Rose brightening + daily SPF50+.', prodId: 'melano-premium' },
    { key: 'pores', before: '/img/ba/pores-before.jpg', after: '/img/ba/pores-after.jpg', labels: ['Day 1 · Pores', 'Wk 4 · Smooth'], stat: '−38% T-Zone Shine', caption: 'Double cleanse + Dokdo mineral refinement for hot 45°C days.', prodId: 'roundlab-dokdo-toner' }
  ];
  return `<section class="sec results-sec"><div class="wrap">
    <div class="shelf-head">
      <div>
        <h2>Drag to see what each routine transforms</h2>
        <p class="sec-lead">Drag any Before &amp; After slider to preview 4-week visible improvements across hydration, redness, dark spots, and pores — or <a class="link" href="#/scan">take your free Skin Score</a> to track your own face month by month.</p>
      </div>
      <a class="btn btn-sun btn-small" href="#/scan">Take my “before” scan →</a>
    </div>
    <div class="ba-grid ba-grid-4">
      ${(shared.length ? shared.slice(0, 4).map(r => {
        const p = state.byId.get(r.product);
        return `<div class="ba-card">${baSlider(r.before, r.after, { labels: ['Before', r.weeks ? `After ${r.weeks} weeks` : 'After'], caption: r.caption })}${p ? `<a class="ba-used" href="#/p/${p.id}">${pimg(p, 'ba-thumb')}<span><small>Hero Product</small>${esc(p.brand)} ${esc(shortTitle(p))}</span></a>` : ''}</div>`;
      }) : clinicalCards.map(c => {
        const p = state.byId.get(c.prodId);
        return `<div class="ba-card">
          <div class="ba-stat-pill">${esc(c.stat)}</div>
          ${baSlider(c.before, c.after, { labels: c.labels, caption: c.caption })}
          ${p ? `<div class="ba-prod-bar"><a class="ba-used" href="#/p/${p.id}">${pimg(p, 'ba-thumb')}<span><small>Top Match · ${aed(p.price)}</small>${esc(p.brand)} ${esc(shortTitle(p))}</span></a><button class="btn btn-ink btn-small" data-add="${p.id}">+ Bag</button></div>` : ''}
        </div>`;
      })).join('')}
    </div>
    <p class="fine">Illustrative 4-week cosmetic progression based on consistent routine use. Your own personal before &amp; after scans are stored privately on your device in <a class="link" href="#/progress">My progress</a>.</p>
  </div></section>`;
}

// ---------------- HOME (SHOP-FIRST + TOP SKIN RATING + EXCLUSIVE BRAND BAR + IDOL VANITIES) ----------------
function home() {
  const trend = o => state.products.filter(p => p.trending && p.origin === o).sort((a, b) => a.trending - b.trending);
  const box = state.byId.get('tokyo-box');
  const seoul = state.byId.get('seoul-box');
  const c = state.config;
  const bySkin = t => state.products.filter(p => p.skinTypes.includes(t) && ['skincare', 'sun', 'mask'].includes(p.category));

  let homeState = { brand: '', origin: '', tab: 'bestsellers', goal: '' };

  view.innerHTML = `
  <!-- 1. COMPACT SHOP-FIRST HERO + LIVE SKIN RATING RIGHT AT THE TOP -->
  <section class="hero hero-compact">
    <div class="wrap hero-in hero-in-compact">
      <div class="hero-copy">
        <p class="hero-kicker"><span class="kicker-dot"></span>TOKYO &amp; SEOUL EXCLUSIVES · ${state.products.length} HOME-MARKET ICONS</p>
        <h1>Get your Skin Score. Shop Tokyo &amp; Seoul’s best.</h1>
        <p class="hero-sub">Instant 60-second 478-point face rating + direct access to Japan &amp; Korea’s rarest cult skincare and K-Pop/J-Pop Idol favorites — delivered across the UAE in 1–3 days.</p>
        <div class="hero-cta">
          <a class="btn btn-sun" href="#/scan">✨ Rate My Skin Free (60s) →</a>
          <button type="button" class="btn btn-rose" data-scroll="idolVanity">👑 K-Pop &amp; J-Pop Idol Picks</button>
          <button type="button" class="btn btn-ghost" data-scroll="instantShop">Shop All ${state.products.length}</button>
        </div>
        <div class="hero-quick-goals" aria-label="Quick shop by skin goal">
          <span class="hqg-lbl">Quick match:</span>
          <button type="button" class="hqg-pill" data-hqg="sensitive">🌿 Redness &amp; Acne</button>
          <button type="button" class="hqg-pill" data-hqg="dry">💧 Glass Skin Glow</button>
          <button type="button" class="hqg-pill" data-hqg="spots">✨ Dark Spots</button>
          <button type="button" class="hqg-pill" data-hqg="sun">☀️ 45°C SPF50+</button>
          <button type="button" class="hqg-pill" data-hqg="idol">👑 Idol Luxury</button>
        </div>
      </div>
      <a class="hero-scan-link" href="#/scan" aria-label="Start free 60-second Skin Score scan">${heroScanner()}</a>
    </div>
  </section>

  <!-- 2. SIDEWAYS-SCROLLING JAPAN & KOREA EXCLUSIVE BRANDS LOGO BAR -->
  <div id="homeBrandMount">${brandRibbonHTML(state.products, { mode: 'home' })}</div>

  <!-- 3. INSTANT LIVE SHOP RIGHT ABOVE/AT FIRST SCROLL (ZERO HUNTING!) -->
  <section class="sec-tight instant-shop-sec" id="instantShop">
    <div class="wrap">
      <div class="ish-head">
        <div>
          <h2 id="ishTitle">Shop Tokyo &amp; Seoul Bestsellers</h2>
          <p class="ish-sub" id="ishSub">Click any brand logo above or filter below — every bottle renders in HD 3D with full before &amp; after breakdowns.</p>
        </div>
        <a class="link" href="#/shop">Open full catalog (${state.products.length}) →</a>
      </div>
      <div class="ish-tabs" id="ishTabs" role="tablist">
        <button type="button" class="ish-tab" data-tab="bestsellers" aria-selected="true">🔥 Bestsellers</button>
        <button type="button" class="ish-tab" data-tab="idol" aria-selected="false">👑 Idol Picks</button>
        <button type="button" class="ish-tab" data-tab="jp" aria-selected="false"><span class="flag flag-JP"></span>Japan Exclusives</button>
        <button type="button" class="ish-tab" data-tab="kr" aria-selected="false"><span class="flag flag-KR"></span>Korea Exclusives</button>
        <button type="button" class="ish-tab" data-tab="serum" aria-selected="false">💧 Serums</button>
        <button type="button" class="ish-tab" data-tab="lotion" aria-selected="false">🫧 Lotions &amp; Toners</button>
        <button type="button" class="ish-tab" data-tab="sun" aria-selected="false">☀️ Sunscreens</button>
        <button type="button" class="ish-tab" data-tab="luxury" aria-selected="false">💎 Prestige Vault</button>
      </div>
      <div class="grid ish-grid" id="ishGrid"></div>
      <div class="ish-foot" id="ishFoot"></div>
    </div>
  </section>

  <!-- 4. K-POP & J-POP IDOL BACKSTAGE VANITIES (GIRLS — PREMIUM SHOWCASE) -->
  ${idolSection()}

  <!-- 5. SHOP BY SKIN GOAL VISUAL CARDS -->
  <section class="sec-tight goal-sec">
    <div class="wrap">
      <div class="shelf-head">
        <div><h2>Shop by your exact skin goal</h2><p class="sec-lead">Pick what you want to fix first and jump straight to proven Japanese &amp; Korean icons.</p></div>
        <a class="link" href="#/scan">Or let the AI Skin Score pick →</a>
      </div>
      <div class="goal-grid">
        ${SKIN_GOALS.map(g => {
          const href = g.cat ? `#/shop?cat=${g.cat}` : `#/shop?c=${g.concern}`;
          const cnt = state.products.filter(p => g.cat ? inCat(p, g.cat) : (p.concerns?.[g.concern] || 0) >= 0.65).length;
          return `<a class="goal-card" href="${href}" style="--g-acc:${g.accent}">
            <div class="goal-thumb"><img src="${g.img}" alt="" loading="lazy"><span class="goal-ic">${g.icon}</span></div>
            <div class="goal-body"><h3>${esc(g.title)}</h3><p>${esc(g.sub)}</p><span class="goal-go">Shop ${cnt} matches →</span></div>
          </a>`;
        }).join('')}
      </div>
    </div>
  </section>

  <!-- 6. TRENDING IN TOKYO & SEOUL -->
  <section class="sec trend">
    <div class="wrap">
      <div class="shelf-head">
        <div><h2>Trending in Tokyo right now</h2><p class="sec-lead">What Japan is buying in 2026, led by @cosme Grand Prize winners and Ginza exclusives.</p></div>
        <a class="link" href="#/shop?origin=JP&sort=trending">Shop all Japan →</a>
      </div>
      <div class="rail">${trend('JP').map(p => card(p, { rank: true })).join('')}</div>
    </div>
  </section>

  <section class="sec trend trend-kr">
    <div class="wrap">
      <div class="shelf-head">
        <div><h2>Trending in Seoul right now</h2><p class="sec-lead">Olive Young’s #1 award winners, bi-phase idol mists, and viral collagen masks.</p></div>
        <a class="link" href="#/shop?origin=KR&sort=trending">Shop all Korea →</a>
      </div>
      <div class="rail">${trend('KR').map(p => card(p, { rank: true })).join('')}</div>
    </div>
  </section>

  <!-- 7. INTERACTIVE CLINICAL BEFORE & AFTER HUB -->
  ${resultsSection()}

  <!-- 8. LUXURY HERITAGE PRESTIGE VAULT -->
  ${premiumSection()}

  <!-- 9. SHOP BY SKIN TYPE -->
  <section class="sec skin-sec">
    <div class="wrap">
      <h2>Shop by skin type</h2>
      <p class="sec-lead">Not sure which you are? <a class="link" href="#/scan">The Skin Score tells you in 60 seconds.</a></p>
      <div class="skin-grid">
        ${Object.entries(SKIN).map(([k, s]) => {
          const picks = bySkin(k).sort((a, b) => (b.trending ? 11 - b.trending : 0) - (a.trending ? 11 - a.trending : 0) || (b.bestseller | 0) - (a.bestseller | 0)).slice(0, 3);
          return `<a class="skin-tile" href="#/shop?skin=${k}">
            <span class="skin-jp" aria-hidden="true">${s.jp}</span>
            <span class="skin-name">${s.name}</span>
            <span class="skin-line">${s.line}</span>
            <span class="skin-picks">${picks.map(p => pimg(p, 'skin-pick')).join('')}</span>
            <span class="skin-count">${bySkin(k).length} products</span>
          </a>`;
        }).join('')}
      </div>
    </div>
  </section>

  <!-- 10. READY-MADE VALUE ROUTINE KITS -->
  <section class="sec kits-sec">
    <div class="wrap">
      <h2>Ready-made routine kits · Save ${c.routineDiscount}%</h2>
      <p class="sec-lead">Complete morning &amp; night routines curated for one goal. One click adds every bottle with ${c.routineDiscount}% off.</p>
      <div class="kits">${state.kits.filter(k => !k.idol).map(kitCard).join('')}</div>
    </div>
  </section>

  ${box ? `<section class="sec boxfeat">
    <div class="wrap boxfeat-in">
      <div class="box-stage">${pimg(box, 'box-art')}</div>
      <div>
        <h2>The Tokyo and Seoul mystery haul boxes</h2>
        <p class="sec-lead">The haul people fly for: 5–6 full-size Japanese drugstore icons or Olive Young bestsellers, packed for your skin type and worth far more than AED ${box.price}.</p>
        <div class="hero-cta">
          <button class="btn btn-sun" data-add="tokyo-box">Add Tokyo Box · ${aed(box.price)}</button>
          ${seoul ? `<button class="btn btn-ghost" data-add="seoul-box">Add Seoul Box · ${aed(seoul.price)}</button>` : ''}
          <a class="link" href="#/shop?cat=kits">What’s inside</a>
        </div>
      </div>
    </div>
  </section>` : ''}

  <section class="sec">
    <div class="wrap">
      <h2>How we keep every bottle 100% genuine</h2>
      <p class="sec-lead">Counterfeit J-beauty and K-beauty floods online marketplaces. Here is the HADAYA authenticity guarantee.</p>
      <div class="genuine-list">
        <div><h3>Home-market editions only</h3><p>Versions made for export often differ from domestic formulas. We stock exact Tokyo drugstore &amp; Seoul retail editions in original packaging.</p></div>
        <div><h3>Licensed Tokyo &amp; Seoul distributors</h3><p>Direct sourcing from licensed export houses in Japan and Korea — never grey resellers or third-party marketplaces.</p></div>
        <div><h3>Verifiable maker batch codes</h3><p>Every single bottle arrives sealed with its manufacturer batch code and authentic JAN/EAN barcode.</p></div>
        <div><h3>${c.registrationNote ? 'Registered for sale in the UAE' : 'Small cold-chain batches'}</h3><p>${c.registrationNote ? esc(c.registrationNote) : 'Frequent air-freighted small batches so active Vitamin C, Pitera™, and ceramides arrive fresh.'}</p></div>
      </div>
    </div>
  </section>`;

  // ---- Instant Homepage Shop & Brand Ribbon Interactive Wiring ----
  function renderInstantShop() {
    let list = state.products.slice();
    let title = 'Shop Tokyo & Seoul Bestsellers';
    let sub = 'Click any brand logo above or category pill below — click any bottle for interactive HD 3D, Before & After & active breakdown.';
    if (homeState.brand) {
      list = list.filter(p => p.brand.toLowerCase() === homeState.brand.toLowerCase());
      title = `${homeState.brand} · Authentic ${list[0]?.origin === 'KR' ? 'Seoul' : 'Tokyo'} Collection`;
      sub = `${list.length} genuine home-market ${list.length === 1 ? 'icon' : 'icons'} ready for 1–3 day UAE delivery.`;
    } else if (homeState.goal) {
      const g = homeState.goal;
      if (g === 'sun') { list = list.filter(p => inCat(p, 'sun')); title = '45°C UAE Invisible SPF50+ Sunscreens'; }
      else if (g === 'idol') { list = list.filter(p => p.idol); title = 'K-Pop & J-Pop Idol Backstage Icons'; }
      else { list = list.filter(p => (p.concerns?.[g] || 0) >= 0.65); title = { sensitive: 'Redness & Breakout Rescue', dry: 'Mirror Glass-Skin Hydration', spots: 'Dark Spot & Brightening Icons' }[g] || 'Matched Products'; }
    } else {
      switch (homeState.tab) {
        case 'idol': list = list.filter(p => p.idol); title = 'K-Pop & J-Pop Idol Vanity Picks'; break;
        case 'jp': list = list.filter(p => p.origin === 'JP'); title = 'Japan-Exclusive Home-Market Icons'; break;
        case 'kr': list = list.filter(p => p.origin === 'KR'); title = 'Korea-Exclusive Olive Young & Seoul Icons'; break;
        case 'serum': list = list.filter(p => inCat(p, 'serum')); title = 'Targeted Japanese & Korean Serums'; break;
        case 'lotion': list = list.filter(p => inCat(p, 'lotion')); title = 'Cult Hydrating Lotions & Toners'; break;
        case 'sun': list = list.filter(p => inCat(p, 'sun')); title = '45°C Desert-Tested Sunscreens'; break;
        case 'luxury': list = list.filter(p => p.premium); title = 'Tokyo & Seoul Prestige Vault'; break;
        default: list = list.filter(p => p.bestseller || p.trending || p.idol); title = 'Shop Tokyo & Seoul Bestsellers'; break;
      }
    }
    list.sort((a, b) => ((b.idol ? 40 : 0) + (b.trending ? 30 - b.trending : 0) + (b.bestseller ? 20 : 0)) - ((a.idol ? 40 : 0) + (a.trending ? 30 - a.trending : 0) + (a.bestseller ? 20 : 0)));
    const shown = list.slice(0, 8);
    $('#ishTitle').textContent = title;
    $('#ishSub').textContent = sub;
    const grid = $('#ishGrid');
    grid.innerHTML = shown.map(p => card(p)).join('');
    $('#ishFoot').innerHTML = `<a class="btn btn-ink" href="${homeState.brand ? `#/shop?q=${encodeURIComponent(homeState.brand)}` : homeState.tab === 'idol' ? '#/shop?cat=idol' : homeState.tab === 'jp' ? '#/shop?origin=JP' : homeState.tab === 'kr' ? '#/shop?origin=KR' : '#/shop'}">View all ${list.length} matching products →</a>${homeState.brand || homeState.goal ? `<button type="button" class="btn btn-ghost" style="color:var(--ai);margin-left:10px" id="ishReset">Show all bestsellers</button>` : ''}`;
    $('#ishReset')?.addEventListener('click', () => { homeState.brand = ''; homeState.goal = ''; homeState.tab = 'bestsellers'; mountBrandRibbon(); renderInstantShop(); });
    bindAdds(grid);
    hydrate3D(grid);
  }

  function mountBrandRibbon() {
    const m = $('#homeBrandMount');
    if (!m) return;
    m.innerHTML = brandRibbonHTML(state.products, { activeBrand: homeState.brand, activeOrigin: homeState.origin, mode: 'home' });
    $$('[data-br-origin]', m).forEach(b => b.onclick = () => {
      homeState.origin = b.dataset.brOrigin;
      homeState.brand = '';
      mountBrandRibbon();
      if (homeState.origin) { homeState.tab = homeState.origin === 'JP' ? 'jp' : 'kr'; homeState.goal = ''; syncIshTabs(); renderInstantShop(); }
    });
    $$('[data-brand]', m).forEach(b => b.onclick = () => {
      homeState.brand = b.dataset.brand;
      homeState.goal = '';
      mountBrandRibbon();
      renderInstantShop();
      $('#instantShop')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    const rail = $('#brandRail', m);
    $$('[data-br-dir]', m).forEach(b => b.onclick = () => rail?.scrollBy({ left: Number(b.dataset.brDir) * 420, behavior: 'smooth' }));
  }

  function syncIshTabs() {
    $$('[data-tab]', view).forEach(b => b.setAttribute('aria-selected', String(!homeState.brand && !homeState.goal && b.dataset.tab === homeState.tab)));
  }

  $$('[data-tab]', view).forEach(b => b.onclick = () => {
    homeState.brand = ''; homeState.goal = ''; homeState.tab = b.dataset.tab;
    syncIshTabs(); mountBrandRibbon(); renderInstantShop();
  });
  $$('[data-scroll]', view).forEach(b => b.onclick = () => {
    document.getElementById(b.dataset.scroll)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $$('[data-hqg]', view).forEach(b => b.onclick = () => {
    homeState.brand = ''; homeState.goal = b.dataset.hqg;
    syncIshTabs(); mountBrandRibbon(); renderInstantShop();
    $('#instantShop')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Idol Vanity Section interactive tabs
  $$('[data-idol-tab]', view).forEach(b => b.onclick = () => {
    const mode = b.dataset.idolTab;
    $$('[data-idol-tab]', view).forEach(x => x.setAttribute('aria-selected', String(x === b)));
    $$('#idolRail .icard', view).forEach(c => { c.hidden = mode !== 'all' && c.dataset.idolOrigin !== mode; });
    hydrate3D($('#idolRail', view));
  });

  mountBrandRibbon();
  renderInstantShop();
  bindAdds(); bindKits();
}

function bindAdds(root = view) {
  $$('[data-add]', root).forEach(b => b.addEventListener('click', e => {
    e.preventDefault(); addToCart(b.dataset.add, 1, 0, false); toast('Added to your bag'); openDrawer();
  }));
}

// ---------------- SCAN ----------------
let cam = { stream: null, timer: null, busy: false, ready: false, readyStreak: 0, autoSnap: true };
function stopCamera() {
  clearInterval(cam.timer); cam.timer = null;
  if (cam.stream) cam.stream.getTracks().forEach(t => t.stop());
  cam.stream = null; cam.ready = false; cam.readyStreak = 0;
}

function chips(name, options, multi = false) {
  const val = state.survey[name];
  return `<div class="chips" role="group" data-q="${name}" data-multi="${multi}">${options.map(([v, l]) => {
    const on = multi ? (val || []).includes(v) : val === v;
    return `<button type="button" class="chip" data-v="${v}" aria-pressed="${on}">${l}</button>`;
  }).join('')}</div>`;
}

function scan() {
  const ai = state.config.aiEnabled;
  view.innerHTML = `
  <section class="phead"><div class="wrap">
    <h1>Your Skin Score</h1>
    <p>Six quick questions and one photo. It takes about a minute.</p>
  </div></section>
  <div class="wrap scan-grid" id="scanWrap">
    <div class="panel">
      <h2>About your skin</h2>
      <p class="help">Your answers sharpen what the photo can’t show, like how your skin feels.</p>
      <div class="q"><span class="q-label">By mid-afternoon, my skin feels</span>${chips('feel', [['tight', 'Tight'], ['flaky', 'Dry and flaky'], ['normal', 'Comfortable'], ['oily', 'Oily']])}</div>
      <div class="q"><span class="q-label">Does your skin sting or go red easily?</span>${chips('sensitive', [['yes', 'Yes'], ['no', 'No']])}</div>
      <div class="q"><span class="q-label">Hours a day in air-conditioning</span>${chips('acHours', [['2', 'Under 4'], ['6', '4 to 7'], ['9', '8 or more']])}</div>
      <div class="q"><span class="q-label">Time in direct sun on a normal day</span>${chips('sunHours', [['0', 'Barely any'], ['1', 'Around an hour'], ['3', '2 hours or more']])}</div>
      <div class="q"><span class="q-label">What would you most like to change? Pick any.</span>${chips('concerns', [['spots', 'Dark marks'], ['texture', 'Rough texture'], ['dullness', 'Dullness'], ['oil', 'Shine'], ['dry', 'Dryness'], ['sensitive', 'Redness']], true)}</div>
      <div class="q"><span class="q-label">Product preferences</span>${chips('alcoholFree', [['yes', 'Alcohol-free only'], ['no', 'No preference']])}</div>
      <div class="q" style="margin-bottom:0"><span class="q-label">Budget for your routine</span>${chips('budget', [['low', 'Keep it simple'], ['mid', 'Balanced'], ['high', 'Treat myself']])}</div>
    </div>
    <div class="panel" id="photoPanel">
      <h2>Your photo</h2>
      <p class="help">No makeup, hair off your face, glasses off, facing a window.</p>
      <div id="photoStage"></div>
      <div class="photo-actions" id="photoActions"></div>
      ${ai ? `<label class="check"><input type="checkbox" id="aiOpt" checked> <span>Add an AI second opinion. A cropped photo of your face is sent securely to our server for analysis and isn’t stored.</span></label>` : ''}
      <div id="scanErr"></div>
      <ul class="tips"><li>Daylight from the front</li><li>Face fills the oval</li><li>No beauty filters</li><li>Neutral expression</li></ul>
    </div>
  </div>`;

  $$('.chips', view).forEach(g => g.addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return;
    const q = g.dataset.q, multi = g.dataset.multi === 'true';
    if (multi) {
      const set = new Set(state.survey[q] || []);
      set.has(b.dataset.v) ? set.delete(b.dataset.v) : set.add(b.dataset.v);
      state.survey[q] = [...set];
      b.setAttribute('aria-pressed', set.has(b.dataset.v));
    } else {
      state.survey[q] = b.dataset.v;
      $$('.chip', g).forEach(x => x.setAttribute('aria-pressed', x === b));
    }
    save('survey', state.survey);
  }));
  photoChooser();
}

let captured = null; // canvas of the chosen photo

function photoChooser() {
  captured = null;
  $('#photoStage').innerHTML = '';
  $('#photoActions').innerHTML = `
    <button class="btn btn-ink" id="useCam">Use my camera</button>
    <label class="btn btn-ghost" style="color:var(--ai)">Upload a photo<input type="file" id="upl" accept="image/*" hidden></label>`;
  $('#useCam').onclick = startCamera;
  $('#upl').onchange = async e => {
    const f = e.target.files?.[0]; if (!f) return;
    try {
      const img = await loadImage(f);
      const c = document.createElement('canvas'); const s = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight));
      c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      showCaptured(c);
    } catch { showErr('That file couldn’t be opened. Try a JPG or PNG photo.'); }
  };
}

function loadImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); res(img); };
    img.onerror = rej; img.src = url;
  });
}

function showErr(msg) { $('#scanErr').innerHTML = msg ? `<p class="err">${esc(msg)}</p>` : ''; }

async function startCamera() {
  showErr('');
  try {
    cam.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false });
  } catch {
    showErr('We couldn’t open your camera. Allow camera access in your browser, or upload a photo instead.');
    return;
  }
  cam.readyStreak = 0;
  $('#photoStage').innerHTML = `<div class="cam">
    <video id="vid" playsinline muted autoplay></video>
    <canvas id="camHud" class="cam-hud"></canvas>
    <svg class="cam-oval" viewBox="0 0 300 400" preserveAspectRatio="none"><defs><mask id="m"><rect width="300" height="400" fill="#fff"/><ellipse cx="150" cy="195" rx="98" ry="132" fill="#000"/></mask></defs>
    <rect width="300" height="400" fill="rgba(16,24,56,.46)" mask="url(#m)"/><ellipse id="ovalLine" cx="150" cy="195" rx="98" ry="132" fill="none" stroke="#CFE0F2" stroke-width="2" stroke-dasharray="6 6"/></svg>
    <div class="cam-telemetry" id="camTel">
      <span class="tel-pill" data-k="light">Light</span>
      <span class="tel-pill" data-k="distance">Framing</span>
      <span class="tel-pill" data-k="pose">Angle</span>
      <span class="tel-pill" data-k="sharp">Focus</span>
    </div>
    <div class="cam-countdown" id="camCount" hidden>3</div>
    <div class="cam-hint" id="camHint">Initialising 478-point face mapping…</div>
  </div>`;
  $('#photoActions').innerHTML = `
    <button class="btn btn-sun" id="snap">Take photo now</button>
    <label class="cam-auto"><input type="checkbox" id="autoSnapChk" ${cam.autoSnap ? 'checked' : ''}> Auto-capture when aligned</label>
    <button class="btn btn-ghost" style="color:var(--ai)" id="camCancel">Cancel</button>`;
  const vid = $('#vid'); vid.srcObject = cam.stream; await vid.play().catch(() => {});
  const hud = $('#camHud');
  const hctx = hud.getContext('2d');
  $('#autoSnapChk').onchange = e => { cam.autoSnap = e.target.checked; cam.readyStreak = 0; };
  $('#camCancel').onclick = () => { stopCamera(); photoChooser(); };
  $('#snap').onclick = () => snap(vid);

  let scanY = 0;
  cam.timer = setInterval(async () => {
    if (cam.busy || !vid.videoWidth) return;
    cam.busy = true;
    try {
      const h = await liveCheck(vid);
      const el = $('#camHint'); if (!el) return;
      el.textContent = h.msg; el.classList.toggle('ready', h.ready);
      $('#ovalLine')?.setAttribute('stroke', h.ready ? '#F2C230' : '#CFE0F2');
      $('#ovalLine')?.setAttribute('stroke-dasharray', h.ready ? 'none' : '6 6');

      // Update 4-pill sensor telemetry HUD
      if (h.checks) {
        $$('#camTel .tel-pill').forEach(p => {
          const st = h.checks[p.dataset.k];
          p.classList.toggle('ok', st === 'ok');
          p.classList.toggle('warn', st && st !== 'ok' && st !== 'pending');
        });
      }

      // Draw live mirrored 478-point AR biometric mesh & target zone markers
      const cw = hud.clientWidth || 360, ch = hud.clientHeight || 480;
      if (hud.width !== cw || hud.height !== ch) { hud.width = cw; hud.height = ch; }
      hctx.clearRect(0, 0, cw, ch);
      if (h.oval) {
        const mx = x => (1 - x) * cw; // mirror horizontally to match selfie video
        const my = y => y * ch;
        // Face contour polyline
        hctx.save();
        hctx.strokeStyle = h.ready ? 'rgba(242,194,48,0.88)' : 'rgba(207,224,242,0.68)';
        hctx.lineWidth = h.ready ? 2.2 : 1.5;
        hctx.beginPath();
        h.oval.forEach(([x, y], idx) => idx === 0 ? hctx.moveTo(mx(x), my(y)) : hctx.lineTo(mx(x), my(y)));
        hctx.closePath(); hctx.stroke();

        // Key biometric landmark dots
        hctx.fillStyle = h.ready ? '#F2C230' : '#CFE0F2';
        for (const [x, y] of (h.points || [])) {
          hctx.beginPath(); hctx.arc(mx(x), my(y), 2.1, 0, Math.PI * 2); hctx.fill();
        }
        // Subtle sweeping scan bar inside face bounding box when aligned
        if (h.ready) {
          scanY = (scanY + 0.14) % 1;
          const ys = h.oval.map(p => p[1]);
          const minY = Math.min(...ys) * ch, maxY = Math.max(...ys) * ch;
          const sy = minY + (maxY - minY) * scanY;
          const grad = hctx.createLinearGradient(0, sy - 16, 0, sy + 16);
          grad.addColorStop(0, 'rgba(242,194,48,0)'); grad.addColorStop(0.5, 'rgba(242,194,48,0.65)'); grad.addColorStop(1, 'rgba(242,194,48,0)');
          hctx.fillStyle = grad; hctx.fillRect(cw * 0.18, sy - 16, cw * 0.64, 32);
        }
        // Zone reticle dots
        for (const z of (h.zones || [])) {
          hctx.strokeStyle = 'rgba(242,194,48,0.75)'; hctx.lineWidth = 1.4;
          hctx.beginPath(); hctx.arc(mx(z.x), my(z.y), 7, 0, Math.PI * 2); hctx.stroke();
        }
        hctx.restore();
      }

      // Hands-free 3-2-1 auto-capture countdown when all 4 sensors stay locked
      const cd = $('#camCount');
      if (h.ready && cam.autoSnap) {
        cam.readyStreak++;
        const rem = Math.max(1, 3 - Math.floor((cam.readyStreak - 1) / 3));
        if (cd) { cd.hidden = false; cd.textContent = String(rem); }
        if (cam.readyStreak >= 9) {
          if (cd) cd.hidden = true;
          await snap(vid);
          return;
        }
      } else {
        cam.readyStreak = 0;
        if (cd) cd.hidden = true;
      }
      cam.ready = h.ready;
    } finally { cam.busy = false; }
  }, 190);
}

async function snap(vid) {
  // burst of three frames, keep the sharpest
  const frames = [];
  for (let i = 0; i < 3; i++) {
    const c = document.createElement('canvas'); c.width = vid.videoWidth; c.height = vid.videoHeight;
    c.getContext('2d').drawImage(vid, 0, 0);
    frames.push({ c, s: frameSharpness(vid) });
    await new Promise(r => setTimeout(r, 130));
  }
  frames.sort((a, b) => b.s - a.s);
  stopCamera();
  showCaptured(frames[0].c);
}

function showCaptured(canvas) {
  captured = canvas;
  const prev = document.createElement('canvas');
  const s = Math.min(1, 560 / canvas.width); prev.width = canvas.width * s; prev.height = canvas.height * s;
  prev.getContext('2d').drawImage(canvas, 0, 0, prev.width, prev.height);
  prev.style.cssText = 'width:100%;border-radius:14px;max-height:60vh;object-fit:contain;background:#17224D';
  $('#photoStage').innerHTML = ''; $('#photoStage').append(prev);
  $('#photoActions').innerHTML = `<button class="btn btn-sun" id="go">Get my Skin Score</button><button class="btn btn-ghost" style="color:var(--ai)" id="retake">Choose another photo</button>`;
  $('#retake').onclick = photoChooser;
  $('#go').onclick = runAnalysis;
}

async function runAnalysis() {
  showErr('');
  const useAI = state.config.aiEnabled && $('#aiOpt')?.checked;
  const steps = ['Mapping 478 points on your face', 'Levelling and calibrating the light', 'Measuring shine across your T-zone', 'Checking redness and dark marks', 'Reading texture and tone', useAI ? 'Getting an AI second opinion' : 'Comparing with your answers', 'Building your routine'];
  const wrap = $('#scanWrap');
  const preview = document.createElement('canvas');
  const s = Math.min(1, 420 / captured.width); preview.width = captured.width * s; preview.height = captured.height * s;
  preview.getContext('2d').drawImage(captured, 0, 0, preview.width, preview.height);
  wrap.className = 'wrap analysing';
  wrap.innerHTML = `<div class="an-photo" id="anPhoto"></div><div><h2 style="font-size:var(--s4)">Reading your skin…</h2><p class="sec-lead">This takes a few seconds. Everything runs on your device.</p><ul class="an-steps">${steps.map(t => `<li>${t}</li>`).join('')}</ul></div>`;
  $('#anPhoto').append(preview);
  const lis = $$('.an-steps li', wrap);
  let i = 0;
  const tick = () => { lis.forEach((li, k) => { li.classList.toggle('done', k < i); li.classList.toggle('now', k === i); }); };
  tick();
  const ticker = setInterval(() => { if (i < lis.length - 1) { i++; tick(); } }, 650);

  const started = performance.now();
  await new Promise(r => setTimeout(r, 60)); // let the UI paint
  let res;
  try { res = await analyzeSkin(captured, { survey: state.survey }); }
  catch (e) { console.error(e); res = { ok: false, message: 'Something went wrong while reading the photo. Try another photo.' }; }

  if (!res.ok) {
    clearInterval(ticker);
    scan();
    showErr(res.message);
    return;
  }

  // draw the mesh on the preview for a moment
  if (res.overlays.mesh) {
    const ctx = preview.getContext('2d'); const k = preview.width / res.crop.width;
    ctx.drawImage(res.crop, 0, 0, preview.width, res.crop.height * k);
    ctx.fillStyle = '#F2C230';
    res.overlays.mesh.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x * k, y * k, 1.2, 0, 7); ctx.fill(); });
  }

  let ai = null;
  if (useAI) {
    try {
      const jc = document.createElement('canvas'); const ks = Math.min(1, 640 / res.crop.width);
      jc.width = res.crop.width * ks; jc.height = res.crop.height * ks;
      jc.getContext('2d').drawImage(res.crop, 0, 0, jc.width, jc.height);
      const r = await fetch('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: jc.toDataURL('image/jpeg', 0.85), metrics: res.scores }) });
      if (r.ok) ai = await r.json();
    } catch { /* AI optional */ }
  }

  const minTime = 4200 - (performance.now() - started);
  if (minTime > 0) await new Promise(r => setTimeout(r, minTime));
  clearInterval(ticker); i = lis.length; tick();

  const scores = ai?.scores && Object.keys(ai.scores).length ? blendScores(res.scores, ai.scores, res.confidence) : res.scores;
  res.cvScores = res.scores;
  res.scores = scores;
  res.overall = overallScore(scores);
  res.ai = ai;
  if (ai?.scores?.redness != null && ai.scores.redness < 62) res.sensitive = true;
  state.result = res;
  state.routine = buildRoutine(state.products, res, state.survey);

  const prev = state.scans[state.scans.length - 1];
  state.scans.push({
    date: Date.now(), overall: res.overall, scores, skinType: res.skinType, sensitive: res.sensitive,
    thumb: res.thumb, routine: state.routine, confidence: res.confidence, notes: ai?.notes || []
  });
  if (state.scans.length > 24) state.scans = state.scans.slice(-24);
  save('scans', state.scans);
  res.prevOverall = prev?.overall ?? null;
  res.prevDate = prev?.date ?? null;
  await new Promise(r => setTimeout(r, 350));
  location.hash = '#/result';
}

// ---------------- RESULT ----------------
function headlineFor(score) {
  if (score >= 85) return 'Your skin is in great shape. Let’s protect it.';
  if (score >= 75) return 'Healthy skin with a few things to fine-tune.';
  if (score >= 62) return 'A good base, with clear room to improve.';
  return 'Your skin is asking for some care. This routine will help.';
}

function resultView() {
  const live = state.result;
  const last = state.scans[state.scans.length - 1];
  if (!live && !last) {
    view.innerHTML = `<section class="phead"><div class="wrap"><h1>No Skin Score yet</h1><p>Take your first scan to see your score and routine.</p><p style="margin-top:22px"><a class="btn btn-sun" href="#/scan">Get my Skin Score</a></p></div></section>`;
    return;
  }
  const data = live || last;
  const scores = data.scores;
  const overall = data.overall;
  const routine = state.routine || last.routine;
  const skinType = data.skinType;
  const conf = data.confidence ?? 1;
  const prevOverall = live ? live.prevOverall : (state.scans.length > 1 ? state.scans[state.scans.length - 2].overall : null);
  const delta = prevOverall == null ? null : overall - prevOverall;
  const issues = live?.issues || [];
  const notes = live?.ai?.notes || last?.notes || [];
  const typeName = { oily: 'Oily', dry: 'Dry', combination: 'Combination', normal: 'Normal' }[skinType] || 'Normal';

  const order = ['hydration', 'oil', 'redness', 'spots', 'texture', 'evenness', 'darkCircles'].filter(k => scores[k] != null);
  view.innerHTML = `
  <section class="res-top"><div class="wrap res-grid">
    <div class="dial">
      <svg viewBox="0 0 200 200"><circle class="dial-track" cx="100" cy="100" r="88" fill="none" stroke-width="12"/>
      <circle class="dial-arc" id="arc" cx="100" cy="100" r="88" fill="none" stroke-width="12" stroke-dasharray="553" stroke-dashoffset="553"/></svg>
      <div class="dial-num"><div><b id="num">0</b><span>Skin Score</span></div></div>
    </div>
    <div>
      <h1 class="res-headline">${headlineFor(overall)}</h1>
      <p class="res-meta">Skin type: <strong>${typeName}${data.sensitive ? ', sensitive' : ''}</strong>.${delta != null ? ` That’s <strong>${delta >= 0 ? '+' : ''}${delta}</strong> since your last scan.` : ' This is your starting point. Rescan in four weeks to see your progress.'}</p>
      <div class="conf"><span>Photo quality</span><span class="conf-bar"><i style="width:${Math.round(conf * 100)}%"></i></span><span>${conf >= 0.8 ? 'Great' : conf >= 0.6 ? 'Good' : 'Fair'}</span></div>
      ${issues.length ? `<ul class="issues">${issues.map(x => `<li>${esc(x.msg)}</li>`).join('')}</ul>` : ''}
    </div>
  </div></section>

  <div class="wrap">
    <div class="res-body">
      <div class="viewer">
        ${state.scans.length > 1 && state.scans[state.scans.length - 2].thumb && data.thumb ? `<div class="res-ba"><h3>Since your last scan</h3>${baSlider(state.scans[state.scans.length - 2].thumb, data.thumb, { labels: [`Last time · ${state.scans[state.scans.length - 2].overall}`, `Today · ${overall}`] })}</div>` : ''}
        ${live ? `<div class="tabs" role="tablist">${[['zones', 'Face map'], ['spots', 'Dark marks'], ['shine', 'Shine'], ['redness', 'Redness'], ['texture', 'Texture'], ['photo', 'Photo']].map(([k, l], i) => `<button class="tab" role="tab" data-layer="${k}" aria-selected="${i === 0}">${l}</button>`).join('')}</div>
        <canvas id="ov"></canvas><p class="layer-note" id="layerNote"></p>` : `<img src="${data.thumb}" alt="Your scan" style="width:100%;border-radius:14px">`}
      </div>
      <div>
        <h2 style="font-size:var(--s3);margin-bottom:20px">Your breakdown</h2>
        ${skinRadarChart(scores)}
        <div class="bars">${order.map(k => `<div class="bar-row ${scores[k] < LOW ? 'low' : ''}"><span class="lbl">${LABELS[k]}<small>${SCORE_HELP[k]}</small></span><span class="bar"><i data-w="${scores[k]}"></i></span><span class="v">${scores[k]}</span></div>`).join('')}</div>
        ${notes.length ? `<div class="ai-notes"><h3>AI second opinion</h3><ul>${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>` : ''}
      </div>
    </div>

    <h2 style="font-size:var(--s4)">What to focus on</h2>
    <div class="concerns">${(routine.concerns.length ? routine.concerns : ['uv']).map(c => `<div class="concern"><h3>${CONCERN_COPY[c].title}</h3><p>${CONCERN_COPY[c].line}</p></div>`).join('')}</div>

    <div class="routine">
      <h2 style="font-size:var(--s4)">Your routine</h2>
      <p class="sec-lead">Picked for ${typeName.toLowerCase()} skin${data.sensitive ? ' that reacts easily' : ''}${state.survey.alcoholFree === 'yes' ? ', alcohol-free where it matters' : ''}. Every product is made in Japan or Korea.</p>
      <div class="routine-cols">
        <div class="routine-col"><h3><span class="sun-ic"></span>Morning</h3>${routine.am.map((id, i) => stepRow(id, i)).join('')}</div>
        <div class="routine-col"><h3><span class="moon-ic"></span>Evening</h3>${routine.pm.map((id, i) => stepRow(id, i)).join('')}
          ${routine.weekly.length ? `<p style="margin-top:16px;color:var(--mute)">Two or three times a week:</p>${routine.weekly.map(id => stepRow(id, null)).join('')}` : ''}</div>
      </div>
      <div class="buybar" id="buybar"></div>
    </div>

    <div class="sharebox">
      <canvas id="sharePrev"></canvas>
      <div>
        <h3>Share your score</h3>
        <p>Post your score card and challenge a friend.${state.config.welcomeCode ? ` Your card includes code <strong>${esc(state.config.welcomeCode)}</strong> for AED ${state.config.welcomeOff} off their first order.` : ''}</p>
        <div class="buy-actions" style="justify-content:flex-start"><button class="btn btn-ink btn-small" id="shareBtn">Share</button><button class="btn btn-ghost btn-small" id="dlBtn">Download image</button><a class="btn btn-ghost btn-small" href="#/progress">See my progress</a></div>
      </div>
    </div>

    <p class="fine">Skin Score describes how your skin looks in this photo, measured against your own skin tone. It is not a medical assessment. For a skin condition, pain, bleeding or a mark that changes, please see a dermatologist.</p>
    <div style="height:80px"></div>
  </div>`;

  // dial + bars animation
  requestAnimationFrame(() => {
    $('#arc').style.strokeDashoffset = String(553 * (1 - overall / 100));
    $$('.bar i').forEach(b => b.style.width = b.dataset.w + '%');
    countUp($('#num'), overall, 1400);
  });

  if (live) {
    const ov = $('#ov');
    const NOTES = {
      zones: 'The seven zones we measured, mapped from 478 points on your face.',
      spots: `${live.raw.spotCount} small dark marks found on your cheeks, forehead and chin.`,
      shine: 'Blue shows shine. A little on the nose is normal; lots across the forehead means excess oil.',
      redness: 'Red shows areas noticeably redder than the rest of your skin.',
      texture: 'Brighter squares show rougher-looking texture.',
      photo: 'Your levelled, calibrated photo.'
    };
    const setLayer = k => { drawOverlay(ov, live, k); $('#layerNote').textContent = NOTES[k]; $$('.tab').forEach(t => t.setAttribute('aria-selected', t.dataset.layer === k)); };
    $$('.tab').forEach(t => t.onclick = () => setLayer(t.dataset.layer));
    setLayer('zones');
  }

  renderBuybar(routine);

  // share card
  const firstScan = state.scans[0];
  const days = firstScan ? Math.max(1, Math.round((Date.now() - firstScan.date) / 864e5)) : 0;
  const cardDelta = state.scans.length > 1 ? overall - firstScan.overall : 0;
  shareCard({ overall, scores, delta: cardDelta, days, code: state.config.welcomeCode, off: state.config.welcomeOff, host: location.host }).then(card => {
    const p = $('#sharePrev'); if (!p) return;
    p.width = card.width; p.height = card.height; p.getContext('2d').drawImage(card, 0, 0);
    $('#dlBtn').onclick = () => { const a = document.createElement('a'); a.download = `hadaya-skin-score-${overall}.png`; a.href = card.toDataURL('image/png'); a.click(); };
    $('#shareBtn').onclick = () => card.toBlob(async blob => {
      const file = new File([blob], 'my-skin-score.png', { type: 'image/png' });
      const text = `My Skin Score is ${overall}. What’s yours? Scan free at ${location.host}`;
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text }); } catch { /* cancelled */ } }
      else { $('#dlBtn').click(); toast('Image saved. Post it to your story!'); }
    });
  });
}

function stepRow(id, i) {
  const p = state.byId.get(id); if (!p) return '';
  return `<a class="step-row" href="#/p/${p.id}"><span class="n">${i == null ? '·' : i + 1}</span>${pimg(p, 'step-img')}<span><span class="st">${STEP[p.step]}</span><br><span class="nm">${esc(p.brand)} ${esc(p.name)}</span></span><span class="pr">${aed(p.price)}</span></a>`;
}

let refillEvery = 0;
function renderBuybar(routine) {
  const el = $('#buybar'); if (!el) return;
  const c = state.config;
  const full = routine.full.map(id => state.byId.get(id)).filter(Boolean);
  const ess = routine.essentials.map(id => state.byId.get(id)).filter(Boolean);
  const sum = list => list.reduce((s, p) => s + p.price, 0);
  const pct = refillEvery ? c.subscriptionDiscount : c.routineDiscount;
  const disc = v => v * (1 - pct / 100);
  el.innerHTML = `
    <div>
      <h3>Get the full routine</h3>
      <p>${full.length} products, ${refillEvery ? `refilled every ${refillEvery} weeks, save ${pct}%` : `save ${pct}% when you buy them together`}.</p>
      <div class="refill"><span>Refill automatically:</span>
        <div class="seg" role="group">${[[0, 'No'], [4, 'Every 4 weeks'], [8, 'Every 8 weeks']].map(([v, l]) => `<button data-every="${v}" aria-pressed="${refillEvery === v}">${l}</button>`).join('')}</div>
        ${!state.config.stripeEnabled && refillEvery ? '<span style="color:var(--mute);font-size:.85rem">We’ll confirm your refill schedule on WhatsApp.</span>' : ''}
      </div>
    </div>
    <div class="buy-actions">
      <button class="btn btn-sun" id="buyFull"><span class="strike">${aed(sum(full))}</span>${aed(disc(sum(full)))}</button>
      <button class="btn btn-ghost" style="color:var(--ai)" id="buyEss">Just the ${ess.length} essentials, ${aed(disc(sum(ess)))}</button>
    </div>`;
  $$('[data-every]', el).forEach(b => b.onclick = () => { refillEvery = Number(b.dataset.every); renderBuybar(routine); });
  $('#buyFull').onclick = () => { full.forEach(p => addToCart(p.id, 1, refillEvery, true, false)); persistCart(); toast('Routine added to your bag'); openDrawer(); };
  $('#buyEss').onclick = () => { ess.forEach(p => addToCart(p.id, 1, refillEvery, true, false)); persistCart(); toast('Essentials added to your bag'); openDrawer(); };
}

function countUp(el, to, ms) {
  const t0 = performance.now();
  const f = t => { const k = Math.min(1, (t - t0) / ms); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}

// ---------------- SHOP ----------------
const CONCERNS = [['', 'Any concern'], ['dry', 'AC-dried skin'], ['oil', 'Shine & pores'], ['spots', 'Dark marks'], ['texture', 'Rough texture'], ['dullness', 'Dullness'], ['sensitive', 'Redness & sensitivity']];
function shop({ q }) {
  const cat = q.get('cat') || 'all', skin = q.get('skin') || '', c = q.get('c') || '', brand = q.get('brand') || '';
  const origin = ORIGIN[q.get('origin')] ? q.get('origin') : '';
  const af = q.get('af') === '1', ff = q.get('ff') === '1', term = (q.get('q') || '').trim().toLowerCase();
  const sort = q.get('sort') || 'popular';
  let list = state.products.filter(p => inCat(p, cat))
    .filter(p => !origin || p.origin === origin)
    .filter(p => !brand || p.brand.toLowerCase() === brand.toLowerCase())
    .filter(p => !SKIN[skin] || p.skinTypes.includes(skin))
    .filter(p => !c || (p.concerns?.[c] || 0) >= 0.6)
    .filter(p => (!af || p.alcoholFree) && (!ff || p.fragranceFree))
    .filter(p => !term || `${p.brand} ${p.name} ${p.jp} ${p.benefit} ${p.key.join(' ')}`.toLowerCase().includes(term));
  const pop = p => (p.idol ? 75 : 0) + (p.trending ? 100 - p.trending : 0) + (p.bestseller ? 50 : 0) + (p.premium ? 12 : 0);
  if (sort === 'low') list.sort((a, b) => a.price - b.price);
  else if (sort === 'high') list.sort((a, b) => b.price - a.price);
  else if (sort === 'trending') list.sort((a, b) => (a.trending || 99) - (b.trending || 99) || pop(b) - pop(a));
  else list.sort((a, b) => pop(b) - pop(a));
  const link = patch => { const n = new URLSearchParams(q); for (const [k, v] of Object.entries(patch)) v ? n.set(k, v) : n.delete(k); n.set('keep', '1'); return `#/shop?${n}`; };
  const premiumView = cat === 'luxury';
  const idolView = cat === 'idol';
  const title = brand ? `${brand} · Home-Market Collection` : idolView ? 'K-Pop & J-Pop Idol Vanity Picks' : SKIN[skin] ? `For ${SKIN[skin].name.toLowerCase()} skin` : (cat !== 'all' && CATS.find(x => x[0] === cat)?.[1]) || (origin ? `${ORIGIN[origin].adj} skincare` : 'The shop');

  view.innerHTML = `
  <section class="phead${premiumView ? ' phead-premium' : idolView ? ' phead-idol' : ''}"><div class="wrap">
    <h1>${esc(title)}</h1>
    <p>${idolView ? 'Premium stage-glow serums, backstage salon mists, and porcelain doll-skin icons curated from Seoul & Tokyo idol vanities.' : premiumView ? 'Flagship formulas from Japan’s and Korea’s great beauty houses, sealed in their original boxes.' : SKIN[skin] ? esc(SKIN[skin].line) : `${state.products.length} genuine Japanese and Korean home-market skincare icons.`} Not sure where to start? <a class="link link-sun" href="#/scan">Get your Skin Score →</a></p>
  </div></section>
  <div id="shopBrandMount">${brandRibbonHTML(state.products, { activeBrand: brand, activeOrigin: origin, mode: 'shop' })}</div>
  <div class="wrap">
    <div class="filters">
      <div class="f-row">
        <label class="search"><span class="visually-hidden">Search products</span><input id="search" type="search" placeholder="Search POLA, HERA, d’Alba, Melano CC, PDRN…" value="${esc(q.get('q') || '')}"></label>
        <select class="sort" id="concern" aria-label="Filter by concern">${CONCERNS.map(([v, l]) => `<option value="${v}" ${v === c ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <select class="sort" id="sort" aria-label="Sort products"><option value="popular">Most popular</option><option value="trending">Trending now</option><option value="low">Price, low to high</option><option value="high">Price, high to low</option></select>
      </div>
      <div class="f-row">
        <span class="f-label">Made in</span>
        <div class="chips">${[['', 'Japan and Korea'], ['JP', 'Japan'], ['KR', 'Korea']].map(([k, l]) => `<a class="chip chip-origin" href="${link({ origin: k, brand: '' })}" aria-pressed="${origin === k}">${k ? `<span class="flag flag-${k}" aria-hidden="true"></span>` : ''}${l}</a>`).join('')}</div>
      </div>
      <div class="f-row">
        <span class="f-label">Skin type</span>
        <div class="chips">${[['', 'All'], ...Object.entries(SKIN).map(([k, s]) => [k, s.name])].map(([k, l]) => `<a class="chip" href="${link({ skin: k })}" aria-pressed="${skin === k}">${l}</a>`).join('')}</div>
      </div>
      <div class="f-row">
        <span class="f-label">Category</span>
        <div class="chips">${CATS.map(([k, l]) => `<a class="chip" href="${link({ cat: k === 'all' ? '' : k })}" aria-pressed="${cat === k}">${l}</a>`).join('')}</div>
        <label class="toggle"><input type="checkbox" id="af" ${af ? 'checked' : ''}> Alcohol-free</label>
        <label class="toggle"><input type="checkbox" id="ff" ${ff ? 'checked' : ''}> Fragrance-free</label>
      </div>
    </div>
    <p class="count">${list.length} ${list.length === 1 ? 'product' : 'products'}${brand ? ` from <strong>${esc(brand)}</strong> · <a class="link" href="${link({ brand: '' })}">Clear brand</a>` : ''}</p>
    ${list.length ? `<div class="grid">${list.map(p => card(p)).join('')}</div>`
      : `<div class="empty"><p>Nothing matches those filters. <a class="link" href="#/shop">Clear all filters</a></p></div>`}
    ${cat === 'all' && !skin && !c && !term && !origin && !brand ? `<section class="kits-inline"><h2>Or start with a complete routine kit · Save 10%</h2><div class="kits">${state.kits.slice(0, 4).map(kitCard).join('')}</div></section>` : ''}
  </div>`;
  const sbm = $('#shopBrandMount');
  $$('[data-brand]', sbm).forEach(b => b.onclick = () => { location.hash = link({ brand: b.dataset.brand }); });
  $$('[data-br-origin]', sbm).forEach(b => b.onclick = () => { location.hash = link({ origin: b.dataset.brOrigin, brand: '' }); });
  const srail = $('#brandRail', sbm);
  $$('[data-br-dir]', sbm).forEach(b => b.onclick = () => srail?.scrollBy({ left: Number(b.dataset.brDir) * 420, behavior: 'smooth' }));
  $('#sort').value = sort;
  $('#sort').onchange = e => location.hash = link({ sort: e.target.value === 'popular' ? '' : e.target.value });
  $('#concern').onchange = e => location.hash = link({ c: e.target.value });
  $('#af').onchange = e => location.hash = link({ af: e.target.checked ? '1' : '' });
  $('#ff').onchange = e => location.hash = link({ ff: e.target.checked ? '1' : '' });
  let st; $('#search').oninput = e => { clearTimeout(st); st = setTimeout(() => { location.hash = link({ q: e.target.value.trim() }); }, 350); };
  if (q.get('q')) { const s = $('#search'); s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
  bindAdds(); bindKits();
}

// ---------------- PRODUCT ----------------
let activeViewer = null;
function destroyViewer() { if (activeViewer) { activeViewer.destroy(); activeViewer = null; } }

const NEXT_STEP = { cleanse_oil: ['cleanse_foam', 'lotion'], cleanse_foam: ['lotion', 'sunscreen'], lotion: ['serum', 'sunscreen'], serum: ['lotion', 'sunscreen'], moisturizer: ['lotion', 'sunscreen'], allinone: ['cleanse_foam', 'sunscreen'], sunscreen: ['cleanse_oil', 'lotion'], mask: ['lotion', 'moisturizer'] };
function companions(p) {
  const steps = NEXT_STEP[p.step]; if (!steps) return [];
  const out = [];
  for (const st of steps) {
    const best = state.products.filter(x => x.step === st && x.id !== p.id && !x.premium)
      .map(x => ({ x, s: x.skinTypes.filter(t => p.skinTypes.includes(t)).length + Object.keys(p.concerns).reduce((a, k) => a + (x.concerns[k] || 0), 0) + (x.trending ? 0.5 : 0) + (x.bestseller ? 0.4 : 0) + (x.origin === p.origin ? 0.3 : 0) }))
      .sort((a, b) => b.s - a.s)[0];
    if (best) out.push(best.x);
  }
  return out;
}

function productView({ args }) {
  const p = state.byId.get(args[0]);
  if (!p) { view.innerHTML = `<div class="wrap prose"><h1>Product not found</h1><p><a class="link" href="#/shop">Back to the shop</a></p></div>`; return; }
  let qty = 1, every = 0;
  const c = state.config;
  const isBox = p.step === 'box';
  const photos = p.photos || [];
  const O = ORIGIN[p.origin] || ORIGIN.JP;
  const results = p.results || [];
  const stats = productProofStats(p);
  const ba = baProfileFor(p);
  const does = whatItDoesData(p);
  const tags = [isBox ? `${O.adj} products, packed in Dubai` : O.edition, p.alcoholFree && 'Alcohol-free', p.fragranceFree && 'Fragrance-free'].filter(Boolean);
  const comp = companions(p);
  const bundle = [p, ...comp];
  const bundleFull = bundle.reduce((s, x) => s + x.price, 0);

  // Personalized recommendations: prioritize products matching user's Skin Score scan if available!
  const lastScan = state.scans[state.scans.length - 1];
  const recPool = state.products.filter(x => x.id !== p.id && !comp.includes(x) && x.step !== 'box');
  const recScore = x => {
    let s = (x.idol ? 1.5 : 0) + (x.trending ? 2.0 : 0) + (x.origin === p.origin ? 1.0 : 0) + (x.category === p.category ? 0.6 : 0);
    if (lastScan?.skinType && x.skinTypes.includes(lastScan.skinType)) s += 3.0;
    for (const k of Object.keys(p.concerns || {})) s += (x.concerns?.[k] || 0) * 1.4;
    return s;
  };
  const recommended = recPool.sort((a, b) => recScore(b) - recScore(a)).slice(0, 8);

  view.innerHTML = `
  <div class="wrap prod">
    <div class="prod-media">
      ${photos.length ? `<div class="media-tabs" role="tablist"><button role="tab" data-media="photo" aria-selected="true">Photos</button>${has3D() ? '<button role="tab" data-media="3d" aria-selected="false">HD 3D View</button>' : ''}</div>
      <div class="photo-stage" id="photoStage"><button class="photo-main" id="photoMain" aria-label="Open photo full screen"><img src="${photos[0]}" alt="${esc(p.brand + ' ' + p.name)}"></button></div>` : ''}
      <div class="viewer3d${p.premium || p.idol ? ' viewer-premium' : ''}" id="viewer3d" ${photos.length ? 'hidden' : ''}>
        ${productArt(p, { size: 'lg' })}
        <span class="v3d-badge">HD 360° STUDIO</span>
      </div>
      <div class="v3d-controls" id="v3dCtrl" ${photos.length ? 'hidden' : ''}>
        <button type="button" class="v3d-btn" data-v3d="front">Front</button>
        <button type="button" class="v3d-btn" data-v3d="back">Back &amp; Batch Code</button>
        <button type="button" class="v3d-btn" data-v3d="zoom">Close-Up</button>
        <button type="button" class="v3d-btn active" data-v3d="spin">Auto-Spin</button>
      </div>
      <p class="viewer-hint" id="viewerHint" ${photos.length ? 'hidden' : ''}>${has3D() ? 'Drag to rotate 360° · Inspect authentic home-market label & barcode on back' : ''}</p>
      ${photos.length ? `<div class="thumbs" role="list">${photos.map((src, i) => `<button class="thumb" data-photo="${i}" aria-label="Open photo ${i + 1}"><img src="${src}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
    </div>
    <div class="prod-info">
      <a class="crumb" href="#/shop">Shop</a><span class="crumb-sep">/</span><a class="crumb" href="#/shop?brand=${encodeURIComponent(p.brand)}">${esc(p.brand)}</a>
      <p class="prod-brand"><span class="flag flag-${p.origin}" aria-hidden="true"></span>${esc(p.brand)} <span class="prod-maker">by ${esc(p.maker)}</span></p>
      <h1>${esc(p.name)}</h1>
      <p class="prod-jp" lang="${O.lang}">${esc(p.jp)}</p>
      <div class="pdp-trust-row">
        <span class="pdp-stars">★★★★★ <b>${stats.rating}</b> <small>(${stats.reviews} verified UAE buyers)</small></span>
        <span class="pdp-stock">● Fresh ${O.name} Batch · Only ${stats.stockLeft} left</span>
      </div>
      <div class="prod-badges">${badgeFor(p)}${tags.map(t => `<span class="tag">${t}</span>`).join('')}</div>
      ${p.idol ? `<div class="pdp-idol-box"><span>👑 ${p.idol === 'KR' ? 'K-POP IDOL BACKSTAGE PICK' : 'J-POP IDOL VANITY PICK'}</span><p><strong>${esc(p.idolTag || 'Backstage Favorite')}:</strong> ${esc(p.idolNote || p.benefit)}</p></div>` : ''}
      <p class="prod-benefit">${esc(p.benefit)}</p>
      ${p.award ? `<p class="award"><span aria-hidden="true">★</span> ${esc(p.award)}</p>` : ''}
      ${p.proof ? `<p class="proof"><strong>Why it’s worth the price:</strong> ${esc(p.proof)}</p>` : ''}

      <!-- High-Converting Purchase Box (Subscribe & Save 15% vs One-Time) -->
      <div class="pdp-buy-card">
        <p class="prod-price" id="pp"></p>
        ${!isBox ? `<div class="sub-cards" role="group" aria-label="Purchase frequency">
          <button type="button" class="sub-opt" data-every="0" aria-pressed="true">
            <span class="sub-r"><i></i></span>
            <span><b>One-time purchase</b><small>Standard UAE delivery</small></span>
            <strong class="sub-p">${aed(p.price)}</strong>
          </button>
          <button type="button" class="sub-opt sub-opt-best" data-every="8" aria-pressed="false">
            <span class="sub-r"><i></i></span>
            <span><b>Auto-Refill every 8 wks <em class="sub-pill">SAVE ${c.subscriptionDiscount}%</em></b><small>Pause or cancel anytime · Priority fresh batch</small></span>
            <strong class="sub-p">${aed(p.price * (1 - c.subscriptionDiscount / 100))}</strong>
          </button>
          <button type="button" class="sub-opt" data-every="4" aria-pressed="false">
            <span class="sub-r"><i></i></span>
            <span><b>Auto-Refill every 4 wks <em class="sub-pill">SAVE ${c.subscriptionDiscount}%</em></b><small>Best for daily morning &amp; night use</small></span>
            <strong class="sub-p">${aed(p.price * (1 - c.subscriptionDiscount / 100))}</strong>
          </button>
        </div>` : ''}
        <div class="pdp-cta-row">
          <div class="qty"><button aria-label="Less" id="qm">−</button><span id="qv">1</span><button aria-label="More" id="qp">+</button></div>
          <button class="btn btn-sun btn-wide" id="addBtn">Add to bag</button>
        </div>
        <div class="pdp-guarantees">
          <span>✓ 100% Authentic ${O.name} Batch</span>
          <span>✓ ${p.premium ? 'Free Express UAE Delivery' : `Free UAE Delivery over ${aed(c.freeShipping)}`}</span>
          <span>✓ 14-Day Sealed Returns</span>
        </div>
      </div>

      <ul class="loves">${(p.highlights || []).map(h => `<li>${esc(h)}</li>`).join('')}</ul>
      <p class="prod-desc">${esc(p.desc)}</p>
      <dl class="prod-facts">
        <dt>Size</dt><dd>${esc(p.size)}</dd>
        <dt>${isBox ? 'Packed by' : 'Made by'}</dt><dd>${esc(p.maker)}${isBox ? '' : `, ${O.name}`}</dd>
        <dt>Routine step</dt><dd>${STEP[p.step]}${p.routine === 'am' ? ' · Morning' : p.routine === 'pm' ? ' · Evening' : ' · Morning &amp; Evening'}</dd>
        <dt>How to use</dt><dd>${esc(p.howTo)}</dd>
        <dt>Best for</dt><dd class="dd-chips">${p.skinTypes.map(t => `<a class="tag" href="#/shop?skin=${t}">${SKIN[t].name}</a>`).join('')}</dd>
      </dl>
    </div>
  </div>

  <!-- WHAT THIS PRODUCT ACTUALLY DOES + INTERACTIVE BEFORE & AFTER SLIDER -->
  <section class="sec-tight pdp-science-sec">
    <div class="wrap pdp-science-grid">
      <div class="pdp-does">
        <p class="sci-kicker">CLINICAL &amp; FORMULA BREAKDOWN</p>
        <h2>What ${esc(p.brand)} ${esc(shortTitle(p))} actually does</h2>
        <div class="impact-bars">
          ${does.metrics.map(m => `<div class="imp-row">
            <div class="imp-top"><span>${esc(m.label)}</span><b>${m.val}%</b></div>
            <div class="imp-track"><i style="width:${m.val}%"></i></div>
          </div>`).join('')}
        </div>
        <h3 class="sci-subh">Key Active Mechanisms</h3>
        <div class="active-cards">
          ${does.actives.map(a => `<div class="act-card"><b>${esc(a.name)}</b><p>${esc(a.does)}</p></div>`).join('')}
        </div>
        <h3 class="sci-subh">What to Expect Over 4 Weeks</h3>
        <div class="timeline-row">
          ${does.timeline.map(t => `<div class="tl-step"><span>${esc(t.when)}</span><p>${esc(t.text)}</p></div>`).join('')}
        </div>
      </div>
      <div class="pdp-ba-col">
        <div class="pdp-ba-head">
          <span class="ba-stat-pill">${esc(ba.stat)}</span>
          <h3>${esc(ba.title)}</h3>
          <p>Drag the slider to compare Day 1 vs Week 4 routine results.</p>
        </div>
        ${results.length
          ? baSlider(results[0].before, results[0].after, { labels: ['Before', results[0].weeks ? `After ${results[0].weeks} wks` : 'After'], caption: results[0].caption })
          : baSlider(ba.before, ba.after, { labels: [ba.beforeLbl, ba.afterLbl], caption: ba.note })}
        <div class="pdp-ba-cta">
          <p>Want to track your own exact Before &amp; After score with this bottle?</p>
          <a class="btn btn-ink btn-small" href="#/scan">Take free 60s Skin Score →</a>
        </div>
      </div>
    </div>
  </section>

  ${comp.length ? `<section class="sec-tight bundle-sec"><div class="wrap">
    <h2>Frequently bought together · Save ${c.routineDiscount}%</h2>
    <p class="sec-lead">Layering the complete ${O.adj} routine multiplies visible results. Add all ${bundle.length} items together and save ${aed(bundleFull * c.routineDiscount / 100)} instantly.</p>
    <div class="bundle">
      ${bundle.map((x, i) => `${i ? '<span class="plus" aria-hidden="true">+</span>' : ''}<a class="bundle-item" href="#/p/${x.id}">${pimg(x, 'bundle-img')}<span class="bundle-step">${STEP[x.step]}</span><span class="bundle-name">${esc(x.brand)} ${esc(x.name)}</span><span class="bundle-price">${aed(x.price)}</span></a>`).join('')}
      <div class="bundle-buy"><p class="bundle-save-badge">SAVE ${c.routineDiscount}% BUNDLE</p><p class="bundle-total"><span class="strike">${aed(bundleFull)}</span>${aed(bundleFull * (1 - c.routineDiscount / 100))}</p><button class="btn btn-sun" id="addBundle">Add all ${bundle.length} to bag</button></div>
    </div>
  </div></section>` : ''}

  ${recommended.length ? `<section class="sec-tight"><div class="wrap">
    <div class="shelf-head">
      <div><h2>${lastScan ? `Recommended for your ${SKIN[lastScan.skinType]?.name || ''} skin` : 'Recommended for you'}</h2><p class="sec-lead">Top-rated ${O.adj} &amp; Seoul pairings customers add alongside ${esc(p.brand)}.</p></div>
      <a class="link" href="#/shop">Browse all ${state.products.length} →</a>
    </div>
    <div class="rail">${recommended.map(x => card(x)).join('')}</div>
  </div></section>` : ''}
  <div class="sticky-buy" id="stickyBuy"><span><b>${aed(p.price)}</b> ${esc(p.brand)} ${esc(shortTitle(p))}</span><button class="btn btn-sun btn-small" id="addBtn2">Add to bag</button></div>
  <div style="height:64px"></div>`;

  const price = () => {
    const unit = every ? p.price * (1 - c.subscriptionDiscount / 100) : p.price;
    const tot = unit * qty;
    $('#pp').innerHTML = `${every ? `<span class="strike" style="font-size:1.25rem">${aed(p.price * qty)}</span>` : ''}<small>AED </small>${tot % 1 ? tot.toFixed(2) : tot}${every ? `<span class="per"> every ${every} weeks · save ${c.subscriptionDiscount}%</span>` : ''}`;
    $('#addBtn').textContent = `Add to bag · ${aed(tot)}`;
  };
  price();
  $('#qm').onclick = () => { qty = Math.max(1, qty - 1); $('#qv').textContent = qty; price(); };
  $('#qp').onclick = () => { qty = Math.min(10, qty + 1); $('#qv').textContent = qty; price(); };
  $$('[data-every]').forEach(b => b.onclick = () => { every = Number(b.dataset.every); $$('[data-every]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); price(); });
  const add = () => { addToCart(p.id, qty, every, false); toast('Added to your bag'); openDrawer(); };
  $('#addBtn').onclick = add; $('#addBtn2').onclick = add;
  $('#addBundle')?.addEventListener('click', () => { bundle.forEach(x => addToCart(x.id, 1, 0, true, false)); persistCart(); toast('Routine bundle added — 10% saved!'); openDrawer(); });
  let photoIdx = 0;
  $$('[data-photo]').forEach(b => b.onclick = () => {
    photoIdx = Number(b.dataset.photo);
    const main = $('#photoMain img');
    if (main && !$('#photoStage').hidden) main.src = photos[photoIdx]; else lightbox(photos, photoIdx, p);
  });
  $('#photoMain')?.addEventListener('click', () => lightbox(photos, photoIdx, p));
  $$('[data-media]').forEach(b => b.onclick = () => {
    const is3d = b.dataset.media === '3d';
    $$('[data-media]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    $('#photoStage').hidden = is3d; $('#viewer3d').hidden = !is3d; $('#viewerHint').hidden = !is3d; $('#v3dCtrl').hidden = !is3d;
  });

  const sb = $('#stickyBuy');
  new IntersectionObserver(([en]) => sb.classList.toggle('on', !en.isIntersecting && en.boundingClientRect.top < 0)).observe($('#addBtn'));

  if (has3D()) {
    const stage = $('#viewer3d');
    load3D().then(m => m.mountViewer(stage, p, { onTap: photos.length ? () => lightbox(photos, 0, p) : null })).then(v => {
      if (!stage.isConnected) { v.destroy(); return; }
      destroyViewer(); activeViewer = v; stage.classList.add('is3d');
      $$('[data-v3d]').forEach(b => b.onclick = () => {
        $$('[data-v3d]').forEach(x => x.classList.toggle('active', x === b));
        v.setView?.(b.dataset.v3d);
      });
    }).catch(e => console.warn('3D viewer unavailable', e));
  }
  bindAdds();
}

// ---------------- LIGHTBOX ----------------
function lightbox(photos, start, p) {
  if (!photos.length) return;
  let i = start;
  const el = document.createElement('div');
  el.className = 'lightbox'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `${p.brand} ${p.name} photos`);
  el.innerHTML = `<button class="lb-close" aria-label="Close photos">✕</button>
    ${photos.length > 1 ? '<button class="lb-nav lb-prev" aria-label="Previous photo">‹</button><button class="lb-nav lb-next" aria-label="Next photo">›</button>' : ''}
    <figure><img alt=""><figcaption></figcaption></figure>`;
  const img = $('img', el), cap = $('figcaption', el);
  const show = () => { img.src = photos[i]; img.alt = `${p.brand} ${p.name}, photo ${i + 1}`; cap.textContent = `${p.brand} ${p.name} · ${i + 1} of ${photos.length}`; };
  const close = () => { el.classList.remove('on'); setTimeout(() => el.remove(), 250); document.removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') { i = (i + 1) % photos.length; show(); } if (e.key === 'ArrowLeft') { i = (i - 1 + photos.length) % photos.length; show(); } };
  el.addEventListener('click', e => { if (e.target === el) close(); });
  $('.lb-close', el).onclick = close;
  $('.lb-prev', el)?.addEventListener('click', () => { i = (i - 1 + photos.length) % photos.length; show(); });
  $('.lb-next', el)?.addEventListener('click', () => { i = (i + 1) % photos.length; show(); });
  document.addEventListener('keydown', key);
  document.body.append(el); show();
  requestAnimationFrame(() => el.classList.add('on'));
  $('.lb-close', el).focus();
}

// ---------------- PROGRESS ----------------
function progress() {
  const scans = state.scans;
  if (!scans.length) {
    view.innerHTML = `<section class="phead"><div class="wrap"><h1>My progress</h1><p>Your scans will appear here, so you can see your skin change month by month.</p><p style="margin-top:22px"><a class="btn btn-sun" href="#/scan">Take my first scan</a></p></div></section>`;
    return;
  }
  const first = scans[0], last = scans[scans.length - 1];
  const next = new Date(last.date + 28 * 864e5);
  const due = next <= new Date();
  view.innerHTML = `
  <section class="phead"><div class="wrap"><h1>My progress</h1><p>${scans.length === 1 ? 'Your first scan is saved. Rescan in four weeks to see what’s changed.' : `From ${first.overall} to ${last.overall} over ${scans.length} scans.`} Scans are stored only on this device.</p></div></section>
  <div class="wrap prog">
    ${progressChart(scans)}
    <div class="next-scan">
      ${due ? '<strong>Time for your next scan.</strong>' : `<span>Next scan recommended on <strong>${next.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}</strong>.</span>`}
      <a class="btn ${due ? 'btn-sun' : 'btn-ink'}" href="#/scan">${due ? 'Rescan now' : 'Rescan anyway'}</a>
      <a class="link" href="#/result">My latest routine</a>
    </div>
    ${scans.length > 1 ? `<div class="ba-wrap"><h2>Your before and after</h2>${baSlider(first.thumb, last.thumb, { labels: [`First scan · ${first.overall}`, `Latest · ${last.overall}`], caption: `${fmtDate(first.date)} to ${fmtDate(last.date)}` })}</div>` : ''}
    <div class="scan-list">${[...scans].reverse().map(s => `<div class="scan-item"><img src="${s.thumb}" alt=""><span>${new Date(s.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}<br><span style="color:var(--mute);font-size:.9rem">${{ oily: 'Oily', dry: 'Dry', combination: 'Combination', normal: 'Normal' }[s.skinType] || ''} skin</span></span><b>${s.overall}</b></div>`).join('')}</div>
    <p style="margin-top:32px"><button class="btn btn-ghost btn-small" style="color:var(--ai)" id="clearScans">Delete my scans from this device</button></p>
  </div>`;
  $('#clearScans').onclick = () => {
    if (!confirm('Delete all saved scans from this device? This can’t be undone.')) return;
    state.scans = []; state.result = null; state.routine = null; save('scans', []); render();
  };
}

// ---------------- STATIC PAGES ----------------
function about() {
  view.innerHTML = `
  <section class="phead"><div class="wrap"><h1>Genuine Japanese and Korean skincare</h1><p>Why HADAYA exists, where our products come from, and answers to common questions.</p></div></section>
  <div class="wrap prose">
    <p>Japanese drugstore skincare and Korean skincare are some of the best-made, best-value skincare in the world, and much of it is built for heat and humidity. In the UAE, they are also some of the most faked. HADAYA brings in the real thing and helps you choose with a scan instead of guesswork.</p>
    <h2>Where our products come from</h2>
    <p>We buy from licensed export trading companies in Japan and Korea that buy from the makers’ own distribution. Every item is the home-market version, in its original packaging, with the maker’s batch code. We import small batches often, so stock stays fresh and isn’t stored in the heat.</p>
    <h2>How the Skin Score works</h2>
    <p>Your photo is analysed in your browser. We map 478 points on your face, level and resize it, correct for the light, then measure seven things in each zone of your face: shine, redness, small dark marks, texture, evenness of tone, under-eye darkness, and an estimate of hydration. Every measurement compares your skin with itself, so no skin tone scores better or worse than another.</p>
    <p>The score is a guide to how your skin looks, not a diagnosis. Scans in similar light give the most comparable results month to month.</p>
    <h2>Questions</h2>
    <div class="faq">
      <details><summary>Is my photo uploaded or stored?</summary><p>No. The scan runs on your phone or computer. If you switch on the AI second opinion, a cropped photo of your face is sent to our server for that analysis and then discarded. Your scan history stays on your device, and you can delete it at any time.</p></details>
      <details><summary>Are the before and after photos real?</summary><p>Yes. The only before and after photos on HADAYA are your own scans, and photos customers have chosen to share with us, unedited and with their permission. We never use stock photos or retouched images. Everyone’s skin is different, so results vary.</p></details>
      <details><summary>Is this a medical test?</summary><p>No. Skin Score describes how your skin looks in a photo. For anything painful, bleeding, spreading or changing, see a dermatologist.</p></details>
      <details><summary>How fast is delivery?</summary><p>${esc(state.config.deliveryNote)}. Orders over ${aed(state.config.freeShipping)} ship free.</p></details>
      <details><summary>How do refills work?</summary><p>Choose a refill every 4 or 8 weeks on any product or routine and save ${state.config.subscriptionDiscount}%. You can pause or cancel any time before the next delivery.</p></details>
      <details><summary>Will Japanese or Korean labels be a problem?</summary><p>Every product page has full English instructions, and we include an English card with every order.</p></details>
      <details><summary>Can I return a product?</summary><p>Unopened products can be returned within 14 days. If anything arrives damaged, message us with a photo and we’ll replace it.</p></details>
    </div>
  </div>`;
}

function privacy() {
  view.innerHTML = `
  <section class="phead"><div class="wrap"><h1>Privacy</h1><p>The short version: your face stays on your device.</p></div></section>
  <div class="wrap prose">
    <h2>Skin scans</h2>
    <p>Photos you take or upload for the Skin Score are processed in your browser. Your scan results and small preview images are saved in your browser’s local storage so you can track progress. They are not sent to us. You can delete them on the My progress page.</p>
    <h2>AI second opinion</h2>
    <p>If you switch this on, a cropped image of your face and your scan numbers are sent over an encrypted connection to our server and to our AI provider for analysis. We don’t save the image, and it is not used to identify you.</p>
    <h2>Orders</h2>
    <p>When you check out, your name, address, phone number and payment details are collected by our payment provider, Stripe, to process and deliver your order. If you order through WhatsApp, the message you send is handled under WhatsApp’s terms.</p>
    <h2>Contact</h2>
    <p>Questions about your data? Message us and we’ll respond within two working days.</p>
  </div>`;
}

function thanks({ q }) {
  if (q.get('session')) { state.cart = []; persistCart(); }
  view.innerHTML = `
  <section class="phead"><div class="wrap"><h1>Thank you. Your order is in.</h1><p>You’ll get a confirmation email shortly. ${esc(state.config.deliveryNote)}.</p>
  <p style="margin-top:22px"><a class="btn btn-sun" href="#/progress">Set my next scan</a> <a class="btn btn-ghost" href="#/shop" style="margin-left:8px">Keep shopping</a></p></div></section>
  <div class="wrap prose"><h2>While you wait</h2><p>Take a photo in the same spot and light as your first scan. When your products arrive, use them for four weeks, then rescan to see your score move.</p></div>`;
}

// ---------------- CART ----------------
function persistCart() { save('cart', state.cart); updateBagCount(true); renderDrawer(); }
function addToCart(id, qty = 1, every = 0, routine = false, persist = true) {
  const p = state.byId.get(id); if (!p) return;
  if (p.step === 'box') every = 0;
  const ex = state.cart.find(i => i.id === id && i.every === every);
  if (ex) { ex.qty = Math.min(10, ex.qty + qty); ex.routine = ex.routine || routine; }
  else state.cart.push({ id, qty, every, routine });
  if (persist) persistCart();
}
function unitPrice(item) {
  const p = state.byId.get(item.id); const c = state.config;
  if (item.every) return p.price * (1 - c.subscriptionDiscount / 100);
  if (item.routine) return p.price * (1 - c.routineDiscount / 100);
  return p.price;
}
function updateBagCount(bump) {
  const n = state.cart.reduce((s, i) => s + i.qty, 0);
  const el = $('#bagCount'); el.textContent = n; el.style.visibility = n ? 'visible' : 'hidden';
  if (bump) { el.classList.add('bump'); setTimeout(() => el.classList.remove('bump'), 300); }
}
function openDrawer() {
  renderDrawer();
  const d = $('#drawer'), s = $('#scrim');
  s.hidden = false; requestAnimationFrame(() => { s.classList.add('on'); d.classList.add('open'); });
  d.setAttribute('aria-hidden', 'false');
  setTimeout(() => $('#drawerClose').focus(), 300);
}
function closeDrawer() {
  const d = $('#drawer'), s = $('#scrim');
  if (!d.classList.contains('open')) return;
  d.classList.remove('open'); s.classList.remove('on'); d.setAttribute('aria-hidden', 'true');
  setTimeout(() => { s.hidden = true; }, 350);
}
function renderDrawer() {
  const body = $('#drawerBody'), foot = $('#drawerFoot'); const c = state.config;
  if (!state.cart.length) {
    body.innerHTML = `<div class="drawer-empty"><p>Your bag is empty.</p><p>Get your Skin Score and we’ll build your routine.</p><a class="btn btn-sun" href="#/scan">Get my Skin Score</a></div>`;
    foot.innerHTML = ''; $('a', body).onclick = closeDrawer; return;
  }
  body.innerHTML = state.cart.map((it, k) => {
    const p = state.byId.get(it.id); const u = unitPrice(it);
    return `<div class="line-item">${pimg(p, 'li-img')}
      <div><div class="li-name">${esc(p.brand)} ${esc(p.name)}</div><div class="li-sub">${esc(p.size)}${it.routine && !it.every ? `, routine price (save ${c.routineDiscount}%)` : ''}</div>
      <div class="li-ctrl"><div class="qty"><button data-k="${k}" data-d="-1" aria-label="Less">−</button><span>${it.qty}</span><button data-k="${k}" data-d="1" aria-label="More">+</button></div>
      ${p.step !== 'box' ? `<select data-k="${k}" aria-label="Delivery"><option value="0" ${!it.every ? 'selected' : ''}>One-time</option><option value="4" ${it.every === 4 ? 'selected' : ''}>Every 4 weeks, save ${c.subscriptionDiscount}%</option><option value="8" ${it.every === 8 ? 'selected' : ''}>Every 8 weeks, save ${c.subscriptionDiscount}%</option></select>` : ''}</div>
      <button class="li-remove" data-rm="${k}">Remove</button></div>
      <div class="li-price">${aed(u * it.qty)}</div></div>`;
  }).join('');
  const subtotal = state.cart.reduce((s, i) => s + unitPrice(i) * i.qty, 0);
  const fullSubtotal = state.cart.reduce((s, i) => s + state.byId.get(i.id).price * i.qty, 0);
  const savedAmt = Math.max(0, fullSubtotal - subtotal);
  const giftTier = 420;
  const left = Math.max(0, c.freeShipping - subtotal);
  const leftGift = Math.max(0, giftTier - subtotal);
  const hasOneTime = state.cart.some(i => !i.every && state.byId.get(i.id)?.step !== 'box');

  // High-AOV impulse upsells (Idol mist, SPF50+, Collagen mask!)
  const inBag = new Set(state.cart.map(i => i.id));
  const hasSun = state.cart.some(i => state.byId.get(i.id)?.step === 'sunscreen');
  let sugg = [];
  if (!hasSun) sugg.push(state.byId.get('boj-relief-sun') || state.byId.get('biore-watery-essence'));
  for (const id of ['dalba-truffle-spray', 'biodance-collagen-mask', 'tirtir-milk-skin-toner', 'melano-premium']) {
    const item = state.byId.get(id);
    if (item && !inBag.has(id)) sugg.push(item);
  }
  sugg = [...new Set(sugg.filter(p => p && !inBag.has(p.id)))].slice(0, 3);
  if (hasOneTime) {
    body.insertAdjacentHTML('beforeend', `<div class="bag-refill-upsell">
      <div><b>Switch bag to Auto-Refill &amp; save ${c.subscriptionDiscount}%</b><small>Save ${aed(fullSubtotal * c.subscriptionDiscount / 100)} today · Cancel anytime</small></div>
      <button type="button" class="btn btn-ink btn-small" id="bagSubAll">Apply ${c.subscriptionDiscount}% Off</button>
    </div>`);
    $('#bagSubAll', body).onclick = () => {
      state.cart.forEach(it => { if (state.byId.get(it.id)?.step !== 'box') it.every = 8; });
      persistCart(); toast(`Auto-Refill ${c.subscriptionDiscount}% discount applied!`);
    };
  }
  if (subtotal >= giftTier) {
    body.insertAdjacentHTML('beforeend', `<div class="bag-gift-unlocked">🎁 <b>FREE VIP GIFT UNLOCKED:</b> Biodance Bio-Collagen Sheet Mask included free with your order!</div>`);
  }
  if (sugg.length) body.insertAdjacentHTML('beforeend', `<div class="addons"><p class="addons-h">${left > 0 ? `Add ${aed(left)} more for Free UAE Express` : leftGift > 0 ? `Add ${aed(leftGift)} more for a FREE Glass-Skin Mask Gift 🎁` : 'Complete your glow'}</p>${sugg.map(p => `<div class="addon">${pimg(p, 'addon-img')}<span><b>${esc(p.brand)}</b> ${esc(p.name)}<br><small>${esc(p.benefit)}</small></span><button class="btn btn-ghost btn-small" data-addon="${p.id}">+ ${aed(p.price)}</button></div>`).join('')}</div>`);
  $$('[data-addon]', body).forEach(b => b.onclick = () => { addToCart(b.dataset.addon, 1, 0, false); toast('Added to bag'); });
  hydrate3D(body);
  const pctMeter = Math.min(100, (subtotal / giftTier) * 100);
  foot.innerHTML = `
    <div class="tier-msg">${left > 0 ? `Add <b>${aed(left)}</b> for <b>Free UAE Delivery</b>` : leftGift > 0 ? `✓ Free Delivery unlocked! Add <b>${aed(leftGift)}</b> for a <b>FREE Mask Gift 🎁</b>` : '✓ Free Delivery + FREE VIP Collagen Mask unlocked!'}</div>
    <div class="ship-meter ship-meter-tiers"><i style="width:${pctMeter}%"></i><span class="tier-dot" style="left:${(c.freeShipping/giftTier)*100}%"></span></div>
    <div class="tier-labels"><span>AED 0</span><span class="${subtotal >= c.freeShipping ? 'ok' : ''}">Free Ship (${aed(c.freeShipping)})</span><span class="${subtotal >= giftTier ? 'ok' : ''}">🎁 Free Gift (${aed(giftTier)})</span></div>
    <div class="sum-row"><span>Subtotal</span><span>${aed(subtotal)}</span></div>
    ${savedAmt > 0.5 ? `<div class="sum-row sum-save"><span>Your savings</span><span>−${aed(savedAmt)}</span></div>` : ''}
    <div class="sum-row"><span>UAE Delivery</span><span>${left > 0 ? aed(c.shippingFee) : 'Free'}</span></div>
    <div class="sum-row total"><span>Total</span><span>${aed(subtotal + (left > 0 ? c.shippingFee : 0))}</span></div>
    <label class="visually-hidden" for="note">Order note</label>
    <textarea id="note" placeholder="Order note (optional), e.g. skin type for Tokyo/Seoul Box"></textarea>
    <button class="btn btn-sun" id="checkout">${c.stripeEnabled ? 'Check out securely →' : c.whatsapp ? 'Order on WhatsApp →' : 'Check out →'}</button>
    ${c.welcomeCode && c.stripeEnabled ? `<p style="font-size:.82rem;color:var(--mute);margin-top:8px">First order? Use code ${esc(c.welcomeCode)} at checkout.</p>` : ''}
    <div id="coErr"></div>`;
  $$('[data-d]', body).forEach(b => b.onclick = () => { const it = state.cart[b.dataset.k]; it.qty = Math.max(1, Math.min(10, it.qty + Number(b.dataset.d))); persistCart(); });
  $$('select[data-k]', body).forEach(s => s.onchange = () => { state.cart[s.dataset.k].every = Number(s.value); persistCart(); });
  $$('[data-rm]', body).forEach(b => b.onclick = () => { state.cart.splice(Number(b.dataset.rm), 1); persistCart(); });
  $('#checkout').onclick = checkout;
}
async function checkout() {
  const btn = $('#checkout'); btn.disabled = true; const label = btn.textContent; btn.textContent = 'Opening checkout…';
  $('#coErr').innerHTML = '';
  try {
    const r = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: state.cart, note: $('#note')?.value || '' }) });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || 'Checkout failed');
    if (data.mode === 'whatsapp') { window.open(data.url, '_blank', 'noopener'); toast('Your order is ready to send on WhatsApp'); }
    else location.href = data.url;
  } catch (e) {
    $('#coErr').innerHTML = `<p class="err">${esc(e.message)}</p>`;
  } finally { btn.disabled = false; btn.textContent = label; }
}

boot();
