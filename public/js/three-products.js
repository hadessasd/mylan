// HADAYA 3D Product Renderer v2 — Exact Silhouette & Brand-Accurate PBR Packaging (three.js)
// Preserves full API: webglOK(), buildModel(p, opts), decoFor(p), thumbURL(p, w, h), mountViewer(container, p, opts)
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch { return false; }
}

// ---------- fonts, colour, randomness ----------
let fontsReady = null;
function loadFonts() {
  if (!fontsReady) {
    const want = [
      '700 40px "Zen Kaku Gothic New"',
      '500 40px "Zen Kaku Gothic New"',
      '600 40px "Shippori Mincho B1"'
    ];
    fontsReady = Promise.race([
      Promise.all(want.map(f => document.fonts?.load(f, '肌ABC和韓極潤') || Promise.resolve())),
      new Promise(r => setTimeout(r, 1800))
    ]).catch(() => {});
  }
  return fontsReady;
}
const SANS = '"Zen Kaku Gothic New", "Apple SD Gothic Neo", "Noto Sans KR", "Helvetica Neue", sans-serif';
const SERIF = '"Shippori Mincho B1", "Apple SD Gothic Neo", "Noto Serif KR", Georgia, serif';

function hexToRgb(hex) {
  const clean = (hex || '#FFFFFF').replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function hexA(hex, a) { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; }
function lum(hex) {
  const [r, g, b] = hexToRgb(hex).map(v => v / 255);
  const f = c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function shade(hex, amt) {
  const [r, g, b] = hexToRgb(hex);
  const t = amt < 0 ? 0 : 255, k = Math.abs(amt);
  return `rgb(${Math.round(r + (t - r) * k)},${Math.round(g + (t - g) * k)},${Math.round(b + (t - b) * k)})`;
}
const inkOn = bg => (lum(bg) > 0.44 ? '#17224D' : '#FFFFFF');
const shortName = p => p.name.replace(/\s*SPF.*$/i, '').replace(/\s*\(.*\)$/, '').replace(/:.*$/, '').trim();

function rng(seedStr) {
  let h = 2166136261;
  for (const ch of seedStr) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => {
    h += 0x6D2B79F5; let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function fitText(ctx, text, maxW, size, weight, family) {
  let s = size;
  do { ctx.font = `${weight} ${s}px ${family}`; s -= 2; } while (ctx.measureText(text).width > maxW && s > 10);
  return s + 2;
}
function wrapLines(ctx, text, maxW, maxLines = 2) {
  const words = text.split(' '); const lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] += '…'; }
  return lines;
}
function draw360BackAndSides(c, p) {
  const w = c.width, h = c.height;
  const x = c.getContext('2d');
  // Sample rear background luminance to pick crisp contrasting ink automatically
  const px = x.getImageData(Math.min(16, w - 1), Math.floor(h * 0.5), 1, 1).data;
  const bgLum = (0.2126 * px[0] + 0.7152 * px[1] + 0.0722 * px[2]) / 255;
  const isDark = bgLum < 0.48;
  const ink = isDark ? 'rgba(255, 250, 240, 0.92)' : 'rgba(23, 34, 77, 0.88)';
  const mute = isDark ? 'rgba(240, 232, 218, 0.72)' : 'rgba(58, 68, 92, 0.74)';
  const line = isDark ? 'rgba(245, 224, 168, 0.42)' : 'rgba(23, 34, 77, 0.22)';
  const r = rng('back-' + p.id);
  const bw = w * 0.26; // back panel width

  // --- 1. Authentic Home-Market BACK LABEL (drawn at bx=0 and bx=w for seamless 360° wrap!) ---
  const batchLetters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const batchCode = `LOT 26${batchLetters[Math.floor(r() * batchLetters.length)]}${10 + Math.floor(r() * 89)}${batchLetters[Math.floor(r() * batchLetters.length)]}`;
  const digits = (p.origin === 'KR' ? '8809' : '4901') + Array.from({ length: 9 }, () => Math.floor(r() * 10)).join('');
  const barWidths = Array.from({ length: 38 }, () => (r() > 0.62 ? 2 : 1));

  for (const bx of [0, w]) {
    x.save();
    x.textAlign = 'center'; x.textBaseline = 'middle';

    // Top brand & local title
    x.fillStyle = ink;
    x.font = `700 ${Math.round(h * 0.046)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '4px';
    x.fillText(p.brand.toUpperCase(), bx, h * 0.145);
    if ('letterSpacing' in x) x.letterSpacing = '0px';

    x.fillStyle = mute;
    x.font = `500 ${Math.round(h * 0.032)}px ${SANS}`;
    x.fillText((p.jp || p.name).slice(0, 24), bx, h * 0.20);

    // Fine top divider
    x.fillStyle = line;
    x.fillRect(bx - bw * 0.46, h * 0.24, bw * 0.92, Math.max(2, h * 0.003));

    // Directions / How to use block
    x.fillStyle = ink;
    x.font = `700 ${Math.round(h * 0.030)}px ${SANS}`;
    x.fillText(p.origin === 'KR' ? '사용법  ·  HOW TO USE' : '使用方法  ·  HOW TO USE', bx, h * 0.295);

    x.fillStyle = mute;
    const howSz = Math.round(h * 0.027);
    x.font = `400 ${howSz}px ${SANS}`;
    const howLines = wrapLines(x, p.howTo || p.benefit || 'Apply gently to clean skin morning and night.', bw * 0.86, 3);
    howLines.forEach((l, idx) => x.fillText(l, bx, h * 0.348 + idx * howSz * 1.32));

    // Key actives block
    x.fillStyle = ink;
    x.font = `700 ${Math.round(h * 0.029)}px ${SANS}`;
    x.fillText(p.origin === 'KR' ? '주요성분  ·  KEY ACTIVES' : '主要成分  ·  KEY ACTIVES', bx, h * 0.495);

    x.fillStyle = mute;
    const keySz = Math.round(h * 0.026);
    x.font = `500 ${keySz}px ${SANS}`;
    const keyLines = wrapLines(x, (p.key || []).join('  ·  '), bw * 0.86, 2);
    keyLines.forEach((l, idx) => x.fillText(l, bx, h * 0.545 + idx * keySz * 1.3));

    // Hairline before regulatory & barcode zone
    x.fillStyle = line;
    x.fillRect(bx - bw * 0.46, h * 0.625, bw * 0.92, Math.max(2, h * 0.0025));

    // Crisp EAN/JAN Barcode box on right-of-back + PAO/Batch icons on left-of-back
    const bcW = bw * 0.46, bcH = h * 0.145;
    const bcX = bx + bw * 0.02, bcY = h * 0.655;
    x.fillStyle = 'rgba(255,255,255,0.94)';
    x.beginPath(); x.roundRect(bcX, bcY, bcW, bcH, 8); x.fill();
    x.fillStyle = '#141720';
    let curX = bcX + bcW * 0.08;
    const usableW = bcW * 0.84;
    const totalUnits = barWidths.reduce((a, b) => a + b, 0) * 1.85;
    const unitW = usableW / totalUnits;
    for (let k = 0; k < barWidths.length; k++) {
      const bwPx = barWidths[k] * unitW;
      x.fillRect(curX, bcY + bcH * 0.12, bwPx, bcH * 0.58);
      curX += bwPx + unitW * 0.85;
    }
    x.font = `600 ${Math.round(h * 0.024)}px monospace`;
    x.fillText(digits.slice(0, 1) + ' ' + digits.slice(1, 7) + ' ' + digits.slice(7, 13), bcX + bcW * 0.5, bcY + bcH * 0.84);

    // Left regulatory column: PAO 12M jar icon + recycling mark + Batch Code
    const icX = bx - bw * 0.24, icY = h * 0.705;
    x.strokeStyle = ink; x.lineWidth = Math.max(2, h * 0.003);
    // Open jar PAO icon
    const jr = h * 0.032;
    x.strokeRect(icX - jr * 1.1, icY - jr * 0.35, jr * 2.2, jr * 1.25);
    x.beginPath(); x.moveTo(icX - jr * 1.15, icY - jr * 0.55); x.lineTo(icX + jr * 1.05, icY - jr * 0.95); x.stroke();
    x.fillStyle = ink; x.font = `700 ${Math.round(h * 0.024)}px ${SANS}`;
    x.fillText('12M', icX, icY + jr * 0.3);

    // Home-market eco badge (プラ / PET)
    const ecoX = icX + bw * 0.15;
    x.strokeRect(ecoX - jr * 0.95, icY - jr * 0.5, jr * 1.9, jr * 1.4);
    x.font = `700 ${Math.round(h * 0.024)}px ${SANS}`;
    x.fillText(p.origin === 'KR' ? 'PET' : 'プラ', ecoX, icY + jr * 0.22);

    // Stamped Maker Batch Code
    x.fillStyle = ink;
    x.font = `700 ${Math.round(h * 0.026)}px monospace`;
    x.fillText(batchCode, bx - bw * 0.19, h * 0.785);

    // Footer: Maker + Origin + Size
    x.fillStyle = mute;
    x.font = `600 ${Math.round(h * 0.028)}px ${SANS}`;
    x.fillText(`${p.maker || p.brand}  ·  ${p.size}  ·  ${p.origin === 'KR' ? 'MADE IN KOREA' : 'MADE IN JAPAN'}`, bx, h * 0.865);
    x.restore();
  }

  // --- 2. Subtle Editorial Side Flank Accents (at 90° left u=0.25 and 90° right u=0.75) ---
  for (const [fx, label] of [[w * 0.255, p.origin === 'KR' ? 'SEOUL HOME-MARKET' : 'TOKYO HOME-MARKET'], [w * 0.745, `${p.brand.toUpperCase()}  ·  ${p.size}`]]) {
    x.save();
    x.strokeStyle = line; x.lineWidth = Math.max(1.5, h * 0.0025);
    x.beginPath(); x.moveTo(fx, h * 0.18); x.lineTo(fx, h * 0.33); x.stroke();
    x.beginPath(); x.moveTo(fx, h * 0.67); x.lineTo(fx, h * 0.82); x.stroke();
    x.translate(fx, h * 0.5);
    x.rotate(-Math.PI / 2);
    x.fillStyle = mute;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `600 ${Math.round(h * 0.028)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '5px';
    x.fillText(label, 0, 0);
    if ('letterSpacing' in x) x.letterSpacing = '0px';
    x.restore();
  }
}

function makeCanvasTex(c, p = null, { wrap = false } = {}) {
  if (wrap && p) draw360BackAndSides(c, p);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}
function foil(x, x0, y0, x1, y1) {
  const g = x.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#8E6B28'); g.addColorStop(0.32, '#F5DFA0'); g.addColorStop(0.55, '#B78D3D');
  g.addColorStop(0.82, '#FBECC0'); g.addColorStop(1, '#987530');
  return g;
}

// ---------- Bespoke Brand-Accurate Packaging Textures ----------
function exactLabelTexture(p, { w = 2048, h = 1024 } = {}) {
  const id = p.id;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  const cx = w * 0.5;
  const fw = w * 0.27; // front face span on 360° wrap cylinder

  // 1. Shiseido d program Moist Care Lotion EX / Emulsion EX
  if (id === 'dprogram-lotion' || id === 'dprogram-emulsion') {
    const isEmul = id === 'dprogram-emulsion';
    const bg = isEmul ? '#FCEBF0' : '#F4F7FA';
    const accent = isEmul ? '#D86B8F' : '#D95D88'; // iconic d program moist care soft pink/coral accent
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.55, bg); g.addColorStop(1, shade(bg, -0.04));
    x.fillStyle = g; x.fillRect(0, 0, w, h);

    // Subtle soft pastel pink blush mist on front
    const rad = x.createRadialGradient(cx, h * 0.42, 10, cx, h * 0.42, fw * 0.72);
    rad.addColorStop(0, 'rgba(235,142,175,0.22)'); rad.addColorStop(1, 'rgba(235,142,175,0)');
    x.fillStyle = rad; x.fillRect(cx - fw, 0, fw * 2, h);

    // Iconic giant lowercase "d"
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = accent;
    x.font = `700 ${Math.round(h * 0.34)}px ${SANS}`;
    x.fillText('d', cx, h * 0.34);
    x.fillStyle = '#555A6B';
    x.font = `500 ${Math.round(h * 0.068)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '6px';
    x.fillText('program', cx, h * 0.52);
    if ('letterSpacing' in x) x.letterSpacing = '0px';

    // Horizontal clean hairline
    x.strokeStyle = 'rgba(217, 93, 136, 0.45)'; x.lineWidth = 3;
    x.beginPath(); x.moveTo(cx - fw * 0.36, h * 0.585); x.lineTo(cx + fw * 0.36, h * 0.585); x.stroke();

    x.fillStyle = '#2B3042';
    x.font = `500 ${Math.round(h * 0.052)}px ${SANS}`;
    x.fillText(isEmul ? 'moist care emulsion EX' : 'moist care lotion EX', cx, h * 0.66);
    x.fillStyle = '#73798C';
    x.font = `500 ${Math.round(h * 0.038)}px ${SANS}`;
    x.fillText(isEmul ? 'モイストケア エマルジョン EX' : 'モイストケア ローション EX', cx, h * 0.735);
    x.fillStyle = '#4B5063';
    x.font = `700 ${Math.round(h * 0.036)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '8px';
    x.fillText('SHISEIDO', cx, h * 0.84);
    if ('letterSpacing' in x) x.letterSpacing = '0px';
    x.font = `400 ${Math.round(h * 0.032)}px ${SANS}`;
    x.fillStyle = '#808699';
    x.fillText(p.size + '  ·  医薬部外品', cx, h * 0.905);
    return makeCanvasTex(c, p, { wrap: true });
  }

  // 2. Torriden DIVE-IN Low Molecular Hyaluronic Acid Serum
  if (id === 'torriden-divein-serum') {
    x.clearRect(0, 0, w, h); // transparent wrap on frosted blue glass!
    // Clean subtle translucent frost white panel on front
    const g = x.createLinearGradient(0, h * 0.06, 0, h * 0.94);
    g.addColorStop(0, 'rgba(246,251,255,0.92)'); g.addColorStop(1, 'rgba(232,244,255,0.88)');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);

    // Subtle pastel sky accent stripe at bottom
    x.fillStyle = '#8CC4F5';
    x.fillRect(0, h * 0.89, w, h * 0.11);

    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.fillStyle = '#1E3C72';
    x.font = `700 ${Math.round(h * 0.092)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '4px';
    x.fillText('Torriden', cx, h * 0.24);
    if ('letterSpacing' in x) x.letterSpacing = '0px';

    // Signature blue horizontal divider
    x.fillStyle = '#5BA4E6';
    x.fillRect(cx - fw * 0.42, h * 0.285, fw * 0.84, 5);

    x.fillStyle = '#142B59';
    x.font = `900 ${Math.round(h * 0.125)}px ${SANS}`;
    x.fillText('DIVE IN', cx, h * 0.44);
    x.fillStyle = '#2B6CB0';
    x.font = `700 ${Math.round(h * 0.062)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '10px';
    x.fillText('SERUM', cx, h * 0.53);
    if ('letterSpacing' in x) x.letterSpacing = '0px';

    x.fillStyle = '#3B567D';
    x.font = `500 ${Math.round(h * 0.044)}px ${SANS}`;
    x.fillText('Low Molecular', cx, h * 0.64);
    x.fillText('Hyaluronic Acid', cx, h * 0.70);

    x.fillStyle = '#5B7699';
    x.font = `500 ${Math.round(h * 0.038)}px ${SANS}`;
    x.fillText('다이브인 저분자 히알루론산 세럼', cx, h * 0.79);

    x.fillStyle = '#FFFFFF';
    x.font = `700 ${Math.round(h * 0.04)}px ${SANS}`;
    x.fillText('50 ml / 1.69 fl. oz.  ·  5D COMPLEX', cx, h * 0.96);
    return makeCanvasTex(c, p, { wrap: true });
  }

  // 3. Melano CC Premium Brightening Essence / Intensive Anti-Spot Essence
  if (id === 'melano-premium' || id === 'melano-cc') {
    const prem = id === 'melano-premium';
    const g = x.createLinearGradient(0, 0, w, h);
    if (prem) {
      g.addColorStop(0, '#D4A12A'); g.addColorStop(0.28, '#FCE48B');
      g.addColorStop(0.5, '#FFF2BA'); g.addColorStop(0.72, '#F3C74D'); g.addColorStop(1, '#B8841B');
    } else {
      g.addColorStop(0, '#D0D6DE'); g.addColorStop(0.35, '#F4F7FA');
      g.addColorStop(0.55, '#FFFFFF'); g.addColorStop(1, '#C5CCD6');
    }
    x.fillStyle = g; x.fillRect(0, 0, w, h);

    // Top Rohto red/gold band
    x.fillStyle = prem ? '#A32018' : '#E6A800';
    x.fillRect(0, h * 0.06, w, h * 0.085);
    x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `700 ${Math.round(h * 0.044)}px ${SANS}`;
    x.fillText(prem ? 'PREMIUM · 薬用しみ集中対策' : '薬用しみ集中対策 美容液', cx, h * 0.102);

    // Big signature glowing lemon-yellow circle burst behind title
    const cg = x.createRadialGradient(cx, h * 0.38, 10, cx, h * 0.38, fw * 0.56);
    cg.addColorStop(0, 'rgba(255, 226, 72, 0.95)'); cg.addColorStop(1, 'rgba(255, 200, 30, 0)');
    x.fillStyle = cg; x.beginPath(); x.arc(cx, h * 0.38, fw * 0.56, 0, Math.PI * 2); x.fill();

    // Bold Melano CC title
    x.fillStyle = '#8C1D13';
    x.font = `900 ${Math.round(h * 0.11)}px ${SANS}`;
    x.fillText('メラノCC', cx, h * 0.34);
    x.fillStyle = '#1E1A12';
    x.font = `800 ${Math.round(h * 0.072)}px ${SANS}`;
    x.fillText('Melano CC', cx, h * 0.455);

    // Pill badge
    x.fillStyle = '#1B1810';
    x.beginPath(); x.roundRect(cx - fw * 0.42, h * 0.52, fw * 0.84, h * 0.1, 24); x.fill();
    x.fillStyle = '#FFD95A';
    x.font = `800 ${Math.round(h * 0.048)}px ${SANS}`;
    x.fillText(prem ? 'PREMIUM ESSENCE' : 'VITAMIN C ESSENCE', cx, h * 0.57);

    // Vitamin C drop icon & active callout
    x.fillStyle = '#6B4200';
    x.font = `700 ${Math.round(h * 0.044)}px ${SANS}`;
    x.fillText('PURE VITAMIN C + E', cx, h * 0.70);
    x.font = `500 ${Math.round(h * 0.036)}px ${SANS}`;
    x.fillText('ROHTO PHARMACEUTICAL · 20 mL', cx, h * 0.82);
    return makeCanvasTex(c, p, { wrap: true });
  }

  // 4. Bioré UV Aqua Rich Watery Essence
  if (id === 'biore-watery-essence') {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#72C8FF'); g.addColorStop(0.32, '#2887E6');
    g.addColorStop(0.68, '#105EC2'); g.addColorStop(1, '#093B85');
    x.fillStyle = g; x.fillRect(0, 0, w, h);

    // Shimmering aqua water-ripple arcs
    x.strokeStyle = 'rgba(255,255,255,0.22)'; x.lineWidth = 5;
    for (let i = 0; i < 6; i++) {
      x.beginPath(); x.arc(cx, h * 0.16, 120 + i * 90, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
    }
    // Glossy water bubble highlights
    for (const [bx, by, br] of [[cx - 170, h * 0.25, 28], [cx + 165, h * 0.62, 34], [cx - 140, h * 0.72, 18]]) {
      const bg = x.createRadialGradient(bx - br * 0.3, by - br * 0.3, 2, bx, by, br);
      bg.addColorStop(0, 'rgba(255,255,255,0.75)'); bg.addColorStop(1, 'rgba(255,255,255,0.05)');
      x.fillStyle = bg; x.beginPath(); x.arc(bx, by, br, 0, Math.PI * 2); x.fill();
    }

    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#FFFFFF';
    x.font = `italic 800 ${Math.round(h * 0.125)}px ${SERIF}`;
    x.fillText('Bioré', cx, h * 0.23);

    x.fillStyle = '#D9F1FF';
    x.font = `700 ${Math.round(h * 0.068)}px ${SANS}`;
    x.fillText('UV Aqua Rich', cx, h * 0.355);

    x.fillStyle = '#FFFFFF';
    x.font = `800 ${Math.round(h * 0.052)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '4px';
    x.fillText('WATERY ESSENCE', cx, h * 0.44);
    if ('letterSpacing' in x) x.letterSpacing = '0px';

    // Crisp silver-white SPF50+ PA++++ capsule
    x.fillStyle = '#FFFFFF';
    x.beginPath(); x.roundRect(cx - fw * 0.43, h * 0.51, fw * 0.86, h * 0.125, 22); x.fill();
    x.fillStyle = '#0C4EA8';
    x.font = `900 ${Math.round(h * 0.062)}px ${SANS}`;
    x.fillText('SPF50+ PA++++', cx, h * 0.573);

    x.fillStyle = '#D4EEFF';
    x.font = `600 ${Math.round(h * 0.04)}px ${SANS}`;
    x.fillText('MICRO DEFENSE · 水感エッセンス', cx, h * 0.72);
    x.fillStyle = 'rgba(255,255,255,0.82)';
    x.font = `500 ${Math.round(h * 0.036)}px ${SANS}`;
    x.fillText('70 g · Kao Japan', cx, h * 0.82);
    return makeCanvasTex(c, p, { wrap: true });
  }

  // 5. Beauty of Joseon Relief Sun: Rice + Probiotics
  if (id === 'boj-relief-sun') {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#FBF7EE'); g.addColorStop(0.5, '#F5EFE1'); g.addColorStop(1, '#EDE4D1');
    x.fillStyle = g; x.fillRect(0, 0, w, h);

    // Subtle hanji paper grain
    const r = rng('boj-hanji');
    x.fillStyle = 'rgba(140, 122, 92, 0.055)';
    for (let i = 0; i < 650; i++) x.fillRect(r() * w, r() * h, 3 + r() * 4, 2);

    // Minimalist golden-tan botanical rice stalk line illustration on right edge of front
    x.save();
    x.strokeStyle = 'rgba(174, 146, 98, 0.42)'; x.lineWidth = 4;
    x.beginPath(); x.moveTo(cx + fw * 0.34, h * 0.82);
    x.quadraticCurveTo(cx + fw * 0.28, h * 0.55, cx + fw * 0.38, h * 0.30); x.stroke();
    x.fillStyle = 'rgba(174, 146, 98, 0.42)';
    for (let k = 0; k < 6; k++) {
      const py = h * (0.33 + k * 0.055);
      x.beginPath(); x.ellipse(cx + fw * 0.32, py, 16, 7, -0.5, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.ellipse(cx + fw * 0.41, py + 12, 16, 7, 0.5, 0, Math.PI * 2); x.fill();
    }
    x.restore();

    x.textAlign = 'center'; x.textBaseline = 'middle';
    // Signature vertical Hangul stamp top-center
    x.fillStyle = '#3B342B';
    x.font = `600 ${Math.round(h * 0.046)}px ${SERIF}`;
    x.fillText('조선미녀', cx, h * 0.16);

    x.fillStyle = '#1E1A15';
    x.font = `600 ${Math.round(h * 0.068)}px ${SERIF}`;
    x.fillText('Beauty of Joseon', cx, h * 0.27);

    // Hairline
    x.strokeStyle = 'rgba(42, 36, 28, 0.3)'; x.lineWidth = 2.5;
    x.beginPath(); x.moveTo(cx - fw * 0.32, h * 0.335); x.lineTo(cx + fw * 0.32, h * 0.335); x.stroke();

    x.fillStyle = '#1D1914';
    x.font = `700 ${Math.round(h * 0.088)}px ${SERIF}`;
    x.fillText('Relief Sun', cx, h * 0.44);
    x.fillStyle = '#5A4E3F';
    x.font = `500 ${Math.round(h * 0.045)}px ${SANS}`;
    x.fillText('Rice + Probiotics', cx, h * 0.53);

    x.fillStyle = '#1E1A15';
    x.font = `700 ${Math.round(h * 0.054)}px ${SANS}`;
    x.fillText('SPF50+  PA++++', cx, h * 0.65);

    x.fillStyle = '#6E6251';
    x.font = `500 ${Math.round(h * 0.036)}px ${SANS}`;
    x.fillText('맑은쌀 선크림 · 50 ml / 1.69 fl. oz.', cx, h * 0.79);
    return makeCanvasTex(c, p, { wrap: true });
  }

  // 6. Round Lab 1025 Dokdo Toner (with iconic black fine-line Dokdo Island peaks!)
  if (id === 'roundlab-dokdo-toner') {
    x.fillStyle = '#F9FBFE'; x.fillRect(0, 0, w, h);

    // Signature minimalist black ink Dokdo Island mountain & waves line-art wrapping bottom half!
    x.save();
    x.strokeStyle = '#1B2230'; x.lineWidth = 3.5; x.lineJoin = 'round';
    // Horizon ocean wave line
    x.beginPath();
    x.moveTo(0, h * 0.72);
    for (let xx = 0; xx <= w; xx += 40) {
      x.lineTo(xx, h * 0.72 + Math.sin(xx * 0.04) * 5);
    }
    x.stroke();
    // Two rocky Dokdo island peaks on the front panel
    x.fillStyle = '#FFFFFF';
    x.beginPath();
    x.moveTo(cx - fw * 0.44, h * 0.72);
    x.lineTo(cx - fw * 0.28, h * 0.53);
    x.lineTo(cx - fw * 0.14, h * 0.59);
    x.lineTo(cx - fw * 0.03, h * 0.72);
    x.closePath(); x.fill(); x.stroke();

    x.beginPath();
    x.moveTo(cx + fw * 0.04, h * 0.72);
    x.lineTo(cx + fw * 0.18, h * 0.57);
    x.lineTo(cx + fw * 0.30, h * 0.62);
    x.lineTo(cx + fw * 0.42, h * 0.72);
    x.closePath(); x.fill(); x.stroke();

    // Fine pen-hatching shading lines on the rocks
    x.lineWidth = 1.8; x.strokeStyle = 'rgba(27,34,48,0.55)';
    for (let k = 0; k < 7; k++) {
      x.beginPath();
      x.moveTo(cx - fw * 0.28 + k * 8, h * (0.55 + k * 0.02));
      x.lineTo(cx - fw * 0.34 + k * 9, h * 0.71);
      x.stroke();
    }
    x.restore();

    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#141923';
    x.font = `800 ${Math.round(h * 0.095)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '6px';
    x.fillText('1025', cx, h * 0.21);
    if ('letterSpacing' in x) x.letterSpacing = '0px';

    x.font = `700 ${Math.round(h * 0.072)}px ${SANS}`;
    x.fillText('DOKDO TONER', cx, h * 0.325);
    x.fillStyle = '#535D6E';
    x.font = `500 ${Math.round(h * 0.038)}px ${SANS}`;
    x.fillText('Deep Sea Water · Ulleungdo', cx, h * 0.415);

    x.fillStyle = '#141923';
    x.font = `700 ${Math.round(h * 0.052)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '10px';
    x.fillText('ROUND LAB', cx, h * 0.835);
    if ('letterSpacing' in x) x.letterSpacing = '0px';
    x.fillStyle = '#6A7280';
    x.font = `500 ${Math.round(h * 0.034)}px ${SANS}`;
    x.fillText('라운드랩 독도 토너 · 200 mL', cx, h * 0.91);
    return makeCanvasTex(c, p, { wrap: true });
  }

  // 7. Anua Heartleaf Pore Control Cleansing Oil / Heartleaf 77% Toner
  if (id === 'anua-cleansing-oil' || id === 'anua-heartleaf-toner') {
    const isOil = id === 'anua-cleansing-oil';
    x.fillStyle = isOil ? 'rgba(252,253,248,0.86)' : '#F8FAF6';
    x.fillRect(0, 0, w, h);

    // Iconic sage-green editorial top bar
    x.fillStyle = isOil ? '#6F8F64' : '#53764D';
    x.fillRect(0, 0, w, h * 0.055);

    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#1E2A1E';
    x.font = `700 ${Math.round(h * 0.115)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '5px';
    x.fillText('Anua', cx, h * 0.24);
    if ('letterSpacing' in x) x.letterSpacing = '0px';

    // Delicate botanical heartleaf emblem
    x.save();
    x.strokeStyle = '#5F8457'; x.lineWidth = 4;
    x.beginPath();
    x.moveTo(cx, h * 0.41);
    x.bezierCurveTo(cx - 45, h * 0.37, cx - 42, h * 0.31, cx, h * 0.34);
    x.bezierCurveTo(cx + 42, h * 0.31, cx + 45, h * 0.37, cx, h * 0.41);
    x.stroke();
    x.restore();

    x.fillStyle = '#253324';
    x.font = `700 ${Math.round(h * 0.064)}px ${SANS}`;
    x.fillText(isOil ? 'HEARTLEAF' : 'HEARTLEAF 77%', cx, h * 0.50);
    x.fillStyle = '#4E604B';
    x.font = `500 ${Math.round(h * 0.048)}px ${SANS}`;
    x.fillText(isOil ? 'PORE CONTROL' : 'SOOTHING TONER', cx, h * 0.59);
    if (isOil) x.fillText('CLEANSING OIL', cx, h * 0.665);

    x.fillStyle = '#5B6D57';
    x.font = `500 ${Math.round(h * 0.036)}px ${SANS}`;
    x.fillText(isOil ? '어성초 포어 컨트롤 클렌징 오일' : '어성초 77% 수딩 토너', cx, h * 0.79);
    x.fillStyle = '#2F3E2D';
    x.font = `600 ${Math.round(h * 0.036)}px ${SANS}`;
    x.fillText(p.size + '  ·  MADE IN KOREA', cx, h * 0.885);
    return makeCanvasTex(c, p, { wrap: true });
  }

  // 8. SK-II Facial Treatment Essence (Direct print on ruby/frosted glass)
  if (id === 'sk2-fte') {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#A01D2D'); g.addColorStop(0.55, '#821423'); g.addColorStop(1, '#5C0D18');
    x.fillStyle = g; x.fillRect(0, 0, w, h);

    x.textAlign = 'center'; x.textBaseline = 'middle';
    // Iconic crisp white SK-II wordmark
    x.fillStyle = '#FFFFFF';
    x.font = `700 ${Math.round(h * 0.19)}px ${SERIF}`;
    if ('letterSpacing' in x) x.letterSpacing = '12px';
    x.fillText('SK-II', cx, h * 0.30);
    if ('letterSpacing' in x) x.letterSpacing = '0px';

    // Hairline silver-white rule
    x.fillStyle = 'rgba(255,255,255,0.55)';
    x.fillRect(cx - fw * 0.34, h * 0.43, fw * 0.68, 3);

    x.fillStyle = '#FCEFEF';
    x.font = `600 ${Math.round(h * 0.056)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '5px';
    x.fillText('FACIAL TREATMENT', cx, h * 0.53);
    x.fillText('ESSENCE', cx, h * 0.615);
    if ('letterSpacing' in x) x.letterSpacing = '0px';

    x.fillStyle = foil(x, cx - 160, 0, cx + 160, 0);
    x.font = `600 ${Math.round(h * 0.048)}px ${SERIF}`;
    x.fillText('PITERA™  >90%', cx, h * 0.745);

    x.fillStyle = 'rgba(255,255,255,0.72)';
    x.font = `400 ${Math.round(h * 0.036)}px ${SANS}`;
    x.fillText('230 mL · MADE IN JAPAN', cx, h * 0.86);
    return makeCanvasTex(c, p, { wrap: true });
  }

  // 9. Clé de Peau Beauté Le Sérum
  if (id === 'cpb-le-serum') {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#FDF8EC'); g.addColorStop(0.5, '#F6EBD2'); g.addColorStop(1, '#E8D3A2');
    x.fillStyle = g; x.fillRect(0, 0, w, h);

    // Delicate gold-foil border lines
    x.fillStyle = foil(x, 0, 0, w, 0);
    x.fillRect(cx - fw * 0.38, h * 0.14, fw * 0.76, 4);
    x.fillRect(cx - fw * 0.38, h * 0.86, fw * 0.76, 4);

    x.textAlign = 'center'; x.textBaseline = 'middle';
    // Signature gold key emblem
    x.strokeStyle = '#9E7B34'; x.lineWidth = 4;
    x.beginPath(); x.arc(cx, h * 0.25, 22, 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.moveTo(cx, h * 0.272); x.lineTo(cx, h * 0.33); x.stroke();

    x.fillStyle = '#4B3A18';
    x.font = `600 ${Math.round(h * 0.072)}px ${SERIF}`;
    x.fillText('clé de peau', cx, h * 0.44);
    x.font = `700 ${Math.round(h * 0.046)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '14px';
    x.fillText('BEAUTÉ', cx, h * 0.53);
    if ('letterSpacing' in x) x.letterSpacing = '0px';

    x.fillStyle = '#8C6A2B';
    x.font = `italic 600 ${Math.round(h * 0.068)}px ${SERIF}`;
    x.fillText('le sérum', cx, h * 0.675);

    x.fillStyle = '#6C5932';
    x.font = `400 ${Math.round(h * 0.035)}px ${SANS}`;
    x.fillText('50 mL · TOKYO', cx, h * 0.785);
    return makeCanvasTex(c, p, { wrap: true });
  }

  // 10. Sulwhasoo Concentrated Ginseng Rejuvenating Cream / First Care
  if (id === 'sulwhasoo-ginseng-cream' || id === 'sulwhasoo-first-care') {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#9E6123'); g.addColorStop(0.5, '#7E4A16'); g.addColorStop(1, '#59310C');
    x.fillStyle = g; x.fillRect(0, 0, w, h);

    x.fillStyle = foil(x, 0, 0, w, 0);
    x.fillRect(0, h * 0.06, w, 5);
    x.fillRect(0, h * 0.93, w, 5);

    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = foil(x, cx - 220, 0, cx + 220, 0);
    x.font = `italic 600 ${Math.round(h * 0.16)}px ${SERIF}`;
    x.fillText('Sulwhasoo', cx, h * 0.36);

    x.fillStyle = '#F7E7BE';
    x.font = `500 ${Math.round(h * 0.065)}px ${SERIF}`;
    x.fillText(id === 'sulwhasoo-ginseng-cream' ? 'CONCENTRATED GINSENG CREAM' : 'FIRST CARE ACTIVATING SERUM', cx, h * 0.61);

    x.fillStyle = 'rgba(247,231,190,0.82)';
    x.font = `500 ${Math.round(h * 0.052)}px ${SERIF}`;
    x.fillText(id === 'sulwhasoo-ginseng-cream' ? '설화수 자음생크림 · 50 mL' : '설화수 윤조에센스 · 60 mL', cx, h * 0.78);
    return makeCanvasTex(c, p, { wrap: true });
  }

  // 11. Hada Labo Gokujyun / Premium Lotion
  if (id === 'hl-premium-lotion' || id === 'hl-gokujyun-lotion') {
    const prem = id === 'hl-premium-lotion';
    const g = x.createLinearGradient(0, 0, 0, h);
    if (prem) {
      g.addColorStop(0, '#E8BA46'); g.addColorStop(0.5, '#D49E24'); g.addColorStop(1, '#A67510');
    } else {
      g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.6, '#F4F6FA'); g.addColorStop(1, '#E2E9F2');
    }
    x.fillStyle = g; x.fillRect(0, 0, w, h);

    // Iconic red/navy top collar stripe
    x.fillStyle = prem ? '#8C1D18' : '#1E4A9A';
    x.fillRect(0, h * 0.06, w, h * 0.08);
    x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `700 ${Math.round(h * 0.044)}px ${SANS}`;
    x.fillText(prem ? 'HADA LABO · 7種ヒアルロン酸' : 'HADA LABO · SUPER HYALURONIC', cx, h * 0.10);

    // Giant brush calligraphy 極潤
    x.fillStyle = prem ? '#2B1600' : '#17224D';
    x.font = `700 ${Math.round(h * 0.23)}px ${SERIF}`;
    x.fillText('極潤', cx, h * 0.39);

    x.fillStyle = prem ? '#7D1914' : '#C82333';
    x.font = `800 ${Math.round(h * 0.064)}px ${SANS}`;
    x.fillText(prem ? 'PREMIUM LOTION' : 'GOKUJYUN LOTION', cx, h * 0.62);

    x.fillStyle = prem ? '#3A2306' : '#4E586B';
    x.font = `600 ${Math.round(h * 0.04)}px ${SANS}`;
    x.fillText('ROHTO JAPAN · 170 mL', cx, h * 0.79);
    return makeCanvasTex(c, p, { wrap: true });
  }

  // 12. POLA B.A Lotion N (architectural obsidian-black Ginza prestige)
  if (id === 'pola-ba-lotion') {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1B1C24'); g.addColorStop(0.5, '#0F1016'); g.addColorStop(1, '#191B23');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(235,238,246,0.18)';
    x.fillRect(0, h * 0.08, w, 3); x.fillRect(0, h * 0.91, w, 3);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#F7F8FC';
    x.font = `600 ${Math.round(h * 0.24)}px ${SERIF}`;
    x.fillText('B.A', cx, h * 0.38);
    x.fillStyle = '#D5D9E6';
    x.font = `500 ${Math.round(h * 0.056)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '8px';
    x.fillText('LOTION N', cx, h * 0.56);
    x.fillStyle = '#9EA5B8';
    x.font = `600 ${Math.round(h * 0.048)}px ${SANS}`;
    x.fillText('POLA', cx, h * 0.78);
    if ('letterSpacing' in x) x.letterSpacing = '0px';
    x.font = `400 ${Math.round(h * 0.032)}px ${SANS}`;
    x.fillText('TOKYO GINZA · 120 mL', cx, h * 0.855);
    return makeCanvasTex(c, p, { wrap: true });
  }

  // 13. ALBION Skin Conditioner Essential N (iconic emerald apothecary + crisp vintage white oval plaque)
  if (id === 'albion-skin-conditioner') {
    x.fillStyle = '#195E3E'; x.fillRect(0, 0, w, h);
    // Iconic crisp white apothecary oval medallion plaque on front
    x.fillStyle = '#FAF9F4';
    x.beginPath(); x.roundRect(cx - fw * 0.44, h * 0.14, fw * 0.88, h * 0.72, 34); x.fill();
    x.strokeStyle = '#1E6F49'; x.lineWidth = 5;
    x.beginPath(); x.roundRect(cx - fw * 0.40, h * 0.175, fw * 0.80, h * 0.65, 26); x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#174E34';
    x.font = `700 ${Math.round(h * 0.088)}px ${SERIF}`;
    if ('letterSpacing' in x) x.letterSpacing = '5px';
    x.fillText('ALBION', cx, h * 0.32);
    if ('letterSpacing' in x) x.letterSpacing = '0px';
    x.fillStyle = '#2A6B4B';
    x.font = `600 ${Math.round(h * 0.056)}px ${SERIF}`;
    x.fillText('Skin Conditioner', cx, h * 0.48);
    x.font = `500 ${Math.round(h * 0.048)}px ${SERIF}`;
    x.fillText('Essential N', cx, h * 0.56);
    x.fillStyle = '#567867';
    x.font = `500 ${Math.round(h * 0.034)}px ${SANS}`;
    x.fillText('薬用スキンコンディショナー', cx, h * 0.68);
    x.fillText('165 mL · MADE IN JAPAN', cx, h * 0.75);
    return makeCanvasTex(c, p, { wrap: true });
  }

  // 14. IPSA The Time Reset Aqua (minimal translucent Tokyo water typography)
  if (id === 'ipsa-time-reset-aqua') {
    x.clearRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,0.22)'; x.fillRect(0, 0, w, h);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#1B2436';
    x.font = `700 ${Math.round(h * 0.105)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '14px';
    x.fillText('IPSA', cx, h * 0.34);
    if ('letterSpacing' in x) x.letterSpacing = '0px';
    x.fillStyle = '#33415C';
    x.font = `500 ${Math.round(h * 0.048)}px ${SANS}`;
    x.fillText('THE TIME RESET', cx, h * 0.49);
    x.font = `700 ${Math.round(h * 0.068)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '6px';
    x.fillText('AQUA', cx, h * 0.58);
    if ('letterSpacing' in x) x.letterSpacing = '0px';
    x.fillStyle = '#5C6982';
    x.font = `500 ${Math.round(h * 0.032)}px ${SANS}`;
    x.fillText('ザ・タイムR アクア · 200 mL', cx, h * 0.74);
    return makeCanvasTex(c, p, { wrap: true });
  }

  // 15. d'Alba White Truffle First Spray Serum (transparent clear luxury gold-foil typography!)
  if (id === 'dalba-truffle-spray') {
    x.clearRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,252,244,0.16)'; x.fillRect(0, 0, w, h);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#1E1B16';
    x.font = `italic 600 ${Math.round(h * 0.115)}px ${SERIF}`;
    x.fillText('d’Alba', cx, h * 0.30);
    x.fillStyle = '#8C6B1F';
    x.font = `600 ${Math.round(h * 0.036)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '5px';
    x.fillText('PIEDMONT', cx, h * 0.39);
    if ('letterSpacing' in x) x.letterSpacing = '0px';
    x.strokeStyle = '#C9A23F'; x.lineWidth = 4;
    x.beginPath(); x.moveTo(cx - fw * 0.32, h * 0.45); x.lineTo(cx + fw * 0.32, h * 0.45); x.stroke();
    x.fillStyle = '#1E1B16';
    x.font = `700 ${Math.round(h * 0.048)}px ${SANS}`;
    x.fillText('WHITE TRUFFLE', cx, h * 0.54);
    x.font = `500 ${Math.round(h * 0.042)}px ${SANS}`;
    x.fillText('FIRST SPRAY SERUM', cx, h * 0.61);
    x.fillStyle = '#735A20';
    x.font = `500 ${Math.round(h * 0.032)}px ${SANS}`;
    x.fillText('100 mL · SEOUL', cx, h * 0.78);
    return makeCanvasTex(c, p, { wrap: true });
  }

  // 16. TIRTIR Milk Skin Toner (bold crimson wordmark on milky porcelain)
  if (id === 'tirtir-milk-skin-toner') {
    x.fillStyle = '#FBF9F4'; x.fillRect(0, 0, w, h);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#C81E2B';
    x.font = `900 ${Math.round(h * 0.13)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '8px';
    x.fillText('TIRTIR', cx, h * 0.34);
    if ('letterSpacing' in x) x.letterSpacing = '0px';
    x.fillStyle = '#2B2B30';
    x.font = `700 ${Math.round(h * 0.058)}px ${SANS}`;
    x.fillText('MILK SKIN TONER', cx, h * 0.52);
    x.fillStyle = '#7A7873';
    x.font = `500 ${Math.round(h * 0.036)}px ${SANS}`;
    x.fillText('RICE BRAN · NIACINAMIDE 2%', cx, h * 0.61);
    x.fillText('티르티르 밀크 스킨 토너 · 150 mL', cx, h * 0.78);
    return makeCanvasTex(c, p, { wrap: true });
  }

  // 17. VT Reedle Shot 100 (clinical monochrome Swiss-Seoul typography)
  if (id === 'vt-reedle-shot-100') {
    x.fillStyle = '#F7F8FA'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#181A20'; x.fillRect(0, h * 0.05, w, h * 0.03);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#111318';
    x.font = `900 ${Math.round(h * 0.095)}px ${SANS}`;
    x.fillText('VT', cx, h * 0.22);
    x.font = `900 ${Math.round(h * 0.088)}px ${SANS}`;
    x.fillText('REEDLE', cx, h * 0.42);
    x.fillText('SHOT', cx, h * 0.53);
    x.fillStyle = '#17224D';
    x.font = `900 ${Math.round(h * 0.15)}px ${SANS}`;
    x.fillText('100', cx, h * 0.70);
    x.fillStyle = '#5D6370';
    x.font = `600 ${Math.round(h * 0.034)}px ${SANS}`;
    x.fillText('CICA REEDLE™ · 50 mL', cx, h * 0.85);
    return makeCanvasTex(c, p, { wrap: true });
  }

  // 18. Dr.G R.E.D Blemish Clear Soothing Cream (clinical pharmacy white + forest botanical green band)
  if (id === 'drg-red-blemish-cream') {
    x.fillStyle = '#FAFCF9'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#255F3E'; x.fillRect(0, h * 0.04, w, h * 0.14);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#FFFFFF';
    x.font = `800 ${Math.round(h * 0.085)}px ${SANS}`;
    x.fillText('Dr.G', cx, h * 0.11);
    x.fillStyle = '#1B4B30';
    x.font = `900 ${Math.round(h * 0.115)}px ${SANS}`;
    x.fillText('R.E.D BLEMISH', cx, h * 0.42);
    x.fillStyle = '#335E45';
    x.font = `600 ${Math.round(h * 0.068)}px ${SANS}`;
    x.fillText('Clear Soothing Cream', cx, h * 0.60);
    x.fillStyle = '#5D7968';
    x.font = `500 ${Math.round(h * 0.048)}px ${SANS}`;
    x.fillText('10-CICA COMPLEX · 70 mL · SEOUL', cx, h * 0.80);
    return makeCanvasTex(c, p, { wrap: true });
  }

  // 19. HERA Signia / SUQQU Vialume (obsidian-luxury gold foil)
  if (id === 'hera-signia-serum' || id === 'suqqu-vialume-serum') {
    const isHera = id === 'hera-signia-serum';
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, isHera ? '#2B2238' : '#1E1A20');
    g.addColorStop(0.5, isHera ? '#1B1424' : '#120F14');
    g.addColorStop(1, isHera ? '#2D243C' : '#221D24');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = foil(x, 0, 0, w, 0);
    x.fillRect(0, h * 0.06, w, 5); x.fillRect(0, h * 0.93, w, 5);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = foil(x, cx - 220, 0, cx + 220, 0);
    x.font = `700 ${Math.round(h * 0.125)}px ${SERIF}`;
    if ('letterSpacing' in x) x.letterSpacing = '12px';
    x.fillText(isHera ? 'HERA' : 'SUQQU', cx, h * 0.34);
    if ('letterSpacing' in x) x.letterSpacing = '0px';
    x.fillStyle = '#F7E7BE';
    x.font = `600 ${Math.round(h * 0.072)}px ${SERIF}`;
    x.fillText(isHera ? 'SIGNIA' : 'VIALUME', cx, h * 0.52);
    x.font = `500 ${Math.round(h * 0.042)}px ${SANS}`;
    x.fillStyle = 'rgba(247,231,190,0.82)';
    x.fillText(isHera ? 'LUMINESOURCE SERUM · SEOUL' : 'THE SERUM · TOKYO GINZA', cx, h * 0.64);
    x.fillText('50 mL', cx, h * 0.80);
    return makeCanvasTex(c, p, { wrap: true });
  }

  // 20. SKIN1004 Madagascar Centella Ampoule (iconic amber minimalism — crisp front card!)
  if (id === 'skin1004-centella-ampoule') {
    const fwLocal = w * 0.82;
    x.fillStyle = '#FCF9F2'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#C48124'; x.fillRect(0, 0, w, h * 0.045);
    x.strokeStyle = 'rgba(184, 122, 42, 0.35)'; x.lineWidth = 4;
    x.strokeRect(w * 0.04, h * 0.07, w * 0.92, h * 0.89);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#6B4212';
    x.font = `800 ${Math.round(h * 0.085)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '6px';
    x.fillText('SKIN1004', cx, h * 0.22);
    if ('letterSpacing' in x) x.letterSpacing = '0px';
    x.fillStyle = '#2B2218';
    x.font = `600 ${Math.round(h * 0.068)}px ${SERIF}`;
    x.fillText('Madagascar', cx, h * 0.42);
    x.font = `900 ${Math.round(h * 0.11)}px ${SANS}`;
    x.fillText('CENTELLA', cx, h * 0.55);
    x.font = `600 ${Math.round(h * 0.064)}px ${SANS}`;
    x.fillText('AMPOULE', cx, h * 0.67);
    x.fillStyle = '#8B6232';
    x.font = `600 ${Math.round(h * 0.042)}px ${SANS}`;
    x.fillText('100% CENTELLA · 100 mL', cx, h * 0.83);
    return makeCanvasTex(c, p, { wrap: false });
  }

  // 20b. Tamburins Shell Cream (crisp Seongsu gallery minimalism — dark charcoal on warm alabaster!)
  if (id === 'tamburins-shell-cream') {
    x.fillStyle = '#F4EFE4'; x.fillRect(0, 0, w, h);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#1B1917';
    x.font = `800 ${Math.round(h * 0.11)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '10px';
    x.fillText('TAMBURINS', cx, h * 0.28);
    if ('letterSpacing' in x) x.letterSpacing = '0px';
    x.strokeStyle = 'rgba(27,25,23,0.35)'; x.lineWidth = 3;
    x.beginPath(); x.moveTo(w * 0.22, h * 0.39); x.lineTo(w * 0.78, h * 0.39); x.stroke();
    x.fillStyle = '#2A2622';
    x.font = `600 ${Math.round(h * 0.085)}px ${SERIF}`;
    x.fillText('THE SHELL', cx, h * 0.51);
    x.font = `500 ${Math.round(h * 0.06)}px ${SANS}`;
    x.fillText('CHAMO · PERFUME HAND', cx, h * 0.64);
    x.fillStyle = '#6A6258';
    x.font = `600 ${Math.round(h * 0.045)}px ${SANS}`;
    x.fillText('30 mL · SEONGSU SEOUL', cx, h * 0.80);
    return makeCanvasTex(c, p, { wrap: false });
  }

  // 21. Anessa Perfect UV Skincare Milk / Gel (metallic gold sun emblem)
  if (id === 'anessa-milk' || id === 'anessa-gel') {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#F5D67B'); g.addColorStop(0.5, '#DCAA38'); g.addColorStop(1, '#B3831E');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#123A82'; x.fillRect(0, h * 0.04, w, h * 0.05);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#0E2E6B';
    x.font = `800 ${Math.round(h * 0.115)}px ${SANS}`;
    if ('letterSpacing' in x) x.letterSpacing = '8px';
    x.fillText('ANESSA', cx, h * 0.30);
    if ('letterSpacing' in x) x.letterSpacing = '0px';
    x.fillStyle = '#1A3B7A';
    x.font = `700 ${Math.round(h * 0.052)}px ${SANS}`;
    x.fillText('PERFECT UV', cx, h * 0.47);
    x.fillText(id === 'anessa-milk' ? 'SKINCARE MILK' : 'SKINCARE GEL', cx, h * 0.55);
    x.fillStyle = '#FFFFFF';
    x.beginPath(); x.roundRect(cx - fw * 0.36, h * 0.64, fw * 0.72, h * 0.11, 14); x.fill();
    x.fillStyle = '#0E2E6B';
    x.font = `900 ${Math.round(h * 0.056)}px ${SANS}`;
    x.fillText('SPF50+ PA++++', cx, h * 0.695);
    x.fillStyle = '#3B2804';
    x.font = `600 ${Math.round(h * 0.036)}px ${SANS}`;
    x.fillText('SHISEIDO JAPAN · ' + p.size, cx, h * 0.84);
    return makeCanvasTex(c, p, { wrap: true });
  }

  return null;
}

// ---------- Upgraded Editorial Label Texture (for all remaining 55+ products) ----------
function drawPattern(x, w, h, origin, color) {
  x.save(); x.strokeStyle = color; x.fillStyle = color; x.lineWidth = Math.max(1, h * 0.003);
  if (origin === 'KR') {
    const s = h * 0.11; x.globalAlpha = 0.09;
    for (let yy = 0; yy < h + s; yy += s) for (let xx = 0; xx < w + s; xx += s) {
      x.strokeRect(xx + s * 0.2, yy + s * 0.2, s * 0.6, s * 0.6);
    }
  } else {
    const R = h * 0.08; x.globalAlpha = 0.09;
    for (let row = 0, yy = h + R; yy > -R; row++, yy -= R * 0.5) {
      for (let xx = (row % 2) * R - R; xx < w + R; xx += R * 2) {
        for (let k = 1; k <= 2; k++) { x.beginPath(); x.arc(xx, yy, R * (k / 2.5), Math.PI, 2 * Math.PI); x.stroke(); }
      }
    }
  }
  x.restore();
}

function seal(x, cx, cy, r, origin, color) {
  x.save(); x.globalAlpha = 0.88; x.strokeStyle = color; x.fillStyle = color; x.lineWidth = r * 0.11;
  x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.stroke();
  x.font = `700 ${Math.round(r * 1.04)}px ${SERIF}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(origin === 'KR' ? '韓' : '和', cx, cy + r * 0.04);
  x.restore();
}

function rosette(x, cx, cy, r) {
  x.save(); x.fillStyle = foil(x, cx - r, cy - r, cx + r, cy + r);
  x.beginPath();
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2; const rr = i % 2 ? r * 0.88 : r;
    x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  x.closePath(); x.fill();
  x.fillStyle = '#17224D'; x.font = `800 ${Math.round(r * 0.48)}px ${SANS}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('No.1', cx, cy - r * 0.08);
  x.font = `700 ${Math.round(r * 0.24)}px ${SANS}`; x.fillText('AWARD', cx, cy + r * 0.36);
  x.restore();
}

function labelTexture(p, { wrap = true, w = 2048, h = 1024, bg } = {}) {
  if (wrap || p.id === 'skin1004-centella-ampoule' || p.id === 'tamburins-shell-cream') {
    const exact = exactLabelTexture(p, { w, h });
    if (exact) return exact;
  }

  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  const { cap, band } = p.art;
  bg = bg || band;
  const lux = !!(p.premium || p.art.capMetal);

  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, shade(bg, 0.22)); g.addColorStop(0.5, bg); g.addColorStop(1, shade(bg, -0.05));
  x.fillStyle = g; x.fillRect(0, 0, w, h);

  const ink = inkOn(bg);
  const cx = w / 2;
  const fw = wrap ? w * 0.26 : w * 0.82;
  if (!lux) drawPattern(x, w, h, p.origin, ink);

  // Clean architectural top & bottom accent hairlines (editorial, no clunky box frames)
  const px0 = cx - fw * 0.52, px1 = cx + fw * 0.52;
  x.fillStyle = lux ? foil(x, 0, 0, w, 0) : cap;
  x.fillRect(0, h * 0.04, w, h * 0.022);
  x.fillRect(0, h * 0.938, w, h * 0.022);

  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const brand = p.brand.toUpperCase();
  const bs = fitText(x, brand, fw * 0.78, h * 0.12, 700, SANS);
  x.font = `700 ${bs}px ${SANS}`;
  if ('letterSpacing' in x) x.letterSpacing = `${Math.round(bs * 0.09)}px`;
  x.fillStyle = lux ? foil(x, cx - fw * 0.4, h * 0.2, cx + fw * 0.3, h * 0.3) : ink;
  x.fillText(brand, cx, h * 0.28);
  if ('letterSpacing' in x) x.letterSpacing = '0px';

  // Fine rule
  x.strokeStyle = lux ? foil(x, px0, 0, px1, 0) : ink;
  x.globalAlpha = 0.45; x.lineWidth = h * 0.004;
  x.beginPath(); x.moveTo(cx - fw * 0.32, h * 0.335); x.lineTo(cx + fw * 0.32, h * 0.335); x.stroke();
  x.globalAlpha = 1;

  // Product name
  x.fillStyle = ink;
  let ns = h * 0.068, lines;
  do { x.font = `600 ${Math.round(ns)}px ${SERIF}`; lines = wrapLines(x, shortName(p), fw * 0.78, 9); ns -= 2; } while (lines.length > 3 && ns > h * 0.038);
  if (lines.length > 3) lines = wrapLines(x, shortName(p), fw * 0.78, 3);
  lines.forEach((l, i) => x.fillText(l, cx, h * 0.45 + i * ns * 1.18));

  // Local Japanese / Korean line
  const local = p.jp || '';
  x.font = `500 ${Math.round(h * 0.044)}px ${SANS}`; x.globalAlpha = 0.78;
  x.fillText(local.slice(0, 18), cx, h * 0.75);
  x.globalAlpha = 1;

  x.font = `600 ${Math.round(h * 0.04)}px ${SANS}`; x.globalAlpha = 0.85;
  x.fillText(`${p.size}  ·  ${p.origin === 'KR' ? 'SEOUL' : 'TOKYO'}`, cx, h * 0.855);
  x.globalAlpha = 1;

  if (!lux) seal(x, cx + fw * 0.42, h * 0.82, h * 0.048, p.origin, p.origin === 'KR' ? '#B3263A' : '#C0392B');
  if (p.award && !lux) rosette(x, cx + fw * 0.42, h * 0.22, h * 0.058);
  return makeCanvasTex(c, p, { wrap });
}

function radialTexture(inner, outer, stops = [0, 0.6, 1]) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(stops[0], inner); g.addColorStop(stops[1], outer); g.addColorStop(stops[2], 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function marbleTexture(seed) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#F5F2EC'; x.fillRect(0, 0, 512, 512);
  const r = rng(seed);
  for (let i = 0; i < 16; i++) {
    x.strokeStyle = `rgba(145,136,125,${0.06 + r() * 0.11})`; x.lineWidth = 0.6 + r() * 2.0;
    x.beginPath(); let px = r() * 512, py = r() * 512; x.moveTo(px, py);
    for (let k = 0; k < 8; k++) { px += (r() - 0.3) * 120; py += (r() - 0.5) * 90; x.quadraticCurveTo(px - 30, py + 20, px, py); }
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function citrusTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#E8A21B'; x.beginPath(); x.arc(128, 128, 126, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#FFF6DA'; x.beginPath(); x.arc(128, 128, 112, 0, Math.PI * 2); x.fill();
  for (let i = 0; i < 10; i++) {
    const a0 = i / 10 * Math.PI * 2 + 0.04, a1 = (i + 1) / 10 * Math.PI * 2 - 0.04;
    x.fillStyle = i % 2 ? '#F7B733' : '#F9C24A';
    x.beginPath(); x.moveTo(128, 128); x.arc(128, 128, 104, a0, a1); x.closePath(); x.fill();
  }
  x.fillStyle = '#FFF6DA'; x.beginPath(); x.arc(128, 128, 10, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- Physically-Based Materials ----------
const plastic = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0, clearcoat: 0.85, clearcoatRoughness: 0.14, ...o });
const matte = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.52, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.45, ...o });
const metal = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.16, metalness: 0.96, clearcoat: 0.6, ...o });
const glass = (tint = '#ffffff', o = {}) => new THREE.MeshPhysicalMaterial({
  color: tint, roughness: 0.04, metalness: 0, transmission: 0.92, thickness: 0.42, ior: 1.5,
  clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, ...o
});
const frostedGlass = (tint = '#ffffff', o = {}) => new THREE.MeshPhysicalMaterial({
  color: tint, roughness: 0.22, metalness: 0.02, transmission: 0.72, thickness: 0.65, ior: 1.48,
  clearcoat: 0.65, clearcoatRoughness: 0.18, transparent: true, ...o
});
const heavyGlass = (tint, o = {}) => new THREE.MeshPhysicalMaterial({
  color: tint, roughness: 0.06, metalness: 0, transmission: 0.58, thickness: 1.25, ior: 1.52,
  clearcoat: 1, clearcoatRoughness: 0.03, attenuationColor: new THREE.Color(tint), attenuationDistance: 0.9, ...o
});
const capMaterial = p => (p.art.capMetal ? metal(p.art.cap) : plastic(p.art.cap, { roughness: 0.22 }));

// ---------- Geometry Helpers ----------
function lathe(points, seg = 84) {
  return new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg);
}
function bottleProfile(r, h, neck = 0.42) {
  return [
    [0, 0], [r - 0.07, 0], [r, 0.07], [r, h - 0.26],
    [r * 0.94, h - 0.12], [r * 0.64, h - 0.03], [r * neck, h],
    [r * neck, h + 0.1], [0, h + 0.1]
  ];
}

function ridgedCap(p, r, h, ridges = 64, customMat = null) {
  const geo = new THREE.CylinderGeometry(r, r * 1.008, h, ridges * 2, 1, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i);
    const rr = Math.hypot(x, z); if (rr < 1e-4) continue;
    const a = Math.atan2(z, x);
    if (Math.abs(Math.abs(y) - h / 2) <= 1e-4 && rr <= r * 0.98) continue;
    const k = 1 + 0.014 * Math.sign(Math.sin(a * ridges));
    pos.setX(i, x * k); pos.setZ(i, z * k);
  }
  geo.computeVertexNormals();
  const g = new THREE.Group();
  const mat = customMat || capMaterial(p);
  g.add(new THREE.Mesh(geo, mat));
  const top = new THREE.Mesh(new THREE.CircleGeometry(r * 0.85, 64), mat);
  top.rotation.x = -Math.PI / 2; top.position.y = h / 2 + 0.002; g.add(top);
  return g;
}

function labelBand(p, r, y0, y1, opts = {}) {
  const g = new THREE.CylinderGeometry(r * 1.005, r * 1.005, y1 - y0, 96, 1, true, -Math.PI, Math.PI * 2);
  const m = plastic('#ffffff', {
    map: labelTexture(p, opts), roughness: opts.roughness ?? 0.34,
    clearcoat: opts.clearcoat ?? 0.65, transparent: !!opts.transparent
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.position.y = (y0 + y1) / 2;
  return mesh;
}

function bottleBody(p, profile, r, h, { dipTube = false, pipette = false } = {}) {
  const g = new THREE.Group();
  if (p.art.clear) {
    g.add(new THREE.Mesh(lathe(profile), glass('#ffffff')));
    const lr = r * 0.89, lh = h * 0.82;
    const liquid = new THREE.Mesh(
      lathe([[0, 0.06], [lr - 0.05, 0.06], [lr, 0.11], [lr, lh], [lr * 0.96, lh + 0.015], [0, lh]]),
      new THREE.MeshPhysicalMaterial({
        color: p.art.liquid || p.art.band, roughness: 0.08, transmission: 0.58,
        thickness: 0.7, ior: 1.36, transparent: true, opacity: 0.94
      })
    );
    g.add(liquid);
    if (dipTube) {
      // Realistic curved transparent pump dip-tube descending to bottom edge
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, h + 0.06, 0),
        new THREE.Vector3(0.02, h * 0.52, 0),
        new THREE.Vector3(r * 0.42, 0.09, 0.04)
      ]);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.026, 12, false), glass('#F2F7FA', { opacity: 0.72 }));
      g.add(tube);
    }
    if (pipette) {
      // Authentic internal glass dropper pipette tapering to a precision tip
      const pip = new THREE.Mesh(
        lathe([[0, 0.18], [0.02, 0.22], [0.042, 0.38], [0.042, h + 0.08], [0, h + 0.08]], 24),
        glass('#FFFFFF', { opacity: 0.82 })
      );
      g.add(pip);
    }
  } else {
    g.add(new THREE.Mesh(lathe(profile), plastic(p.art.body)));
  }
  return g;
}

// =========================================================================
// EXACT BESPOKE HERO SILHOUETTES (Iconic J- & K-Beauty Packaging)
// =========================================================================

// 1. Shiseido d program Moist Care Lotion EX / Emulsion EX (sleek oval pharmaceutical pump + clear overcap)
function buildDProgram(p) {
  const g = new THREE.Group();
  const r = 0.50, h = 1.62;
  const prof = [[0, 0], [r * 0.85, 0], [r, 0.09], [r, h - 0.1], [r * 0.88, h], [0, h]];
  const body = new THREE.Mesh(lathe(prof, 96), plastic('#F9FAFC', { roughness: 0.2, clearcoat: 1 }));
  body.scale.set(1.06, 1, 0.72); // iconic oval cross-section!
  g.add(body);

  const lbl = labelBand(p, r, h * 0.08, h * 0.90, { roughness: 0.26, clearcoat: 0.9 });
  lbl.scale.set(1.06, 1, 0.72);
  g.add(lbl);

  // Subtle pastel pink metallic shoulder collar
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.52, r * 0.56, 0.12, 64), plastic('#EBA6BE', { roughness: 0.22 }));
  collar.position.y = h + 0.06; g.add(collar);

  // Precision hygienic white pump actuator inside clear overcap
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.14, 24), plastic('#FFFFFF'));
  stem.position.y = h + 0.18; g.add(stem);
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.12, 0.22, 3, 0.04), plastic('#FFFFFF'));
  head.position.set(0.06, h + 0.28, 0); g.add(head);

  // Iconic crystal-clear oval acrylic overcap
  const overcap = new THREE.Mesh(
    lathe([[0, 0], [r * 0.88, 0], [r * 0.92, 0.03], [r * 0.88, 0.44], [r * 0.78, 0.49], [0, 0.49]], 72),
    glass('#FFFFFF', { opacity: 0.42, transmission: 0.88 })
  );
  overcap.scale.set(1.04, 1, 0.72);
  overcap.position.y = h - 0.01;
  g.add(overcap);
  return g;
}

// 2. Torriden DIVE-IN Serum (frosted pastel blue cylindrical bottle + visible glass pipette + WHITE ribbed collar & white bulb)
function buildTorriden(p) {
  const g = new THREE.Group();
  const r = 0.44, h = 1.24;
  const prof = [[0, 0], [r - 0.06, 0], [r, 0.06], [r, h - 0.18], [r * 0.92, h - 0.06], [r * 0.56, h], [r * 0.5, h + 0.08], [0, h + 0.08]];
  // Frosted pastel blue outer bottle
  g.add(new THREE.Mesh(lathe(prof, 84), frostedGlass('#D8EDFF')));
  // Cool sky-blue hyaluronic serum core
  const liq = new THREE.Mesh(
    lathe([[0, 0.07], [r * 0.86, 0.07], [r * 0.89, 0.12], [r * 0.89, h * 0.78], [0, h * 0.78]], 64),
    new THREE.MeshPhysicalMaterial({ color: '#B5DCFF', roughness: 0.08, transmission: 0.5, thickness: 0.6, transparent: true, opacity: 0.92 })
  );
  g.add(liq);
  // Visible internal glass pipette
  const pip = new THREE.Mesh(lathe([[0, 0.18], [0.022, 0.22], [0.046, 0.36], [0.046, h + 0.08], [0, h + 0.08]], 24), glass('#FFFFFF'));
  g.add(pip);

  // Clean wrap label
  g.add(labelBand(p, r, h * 0.10, h * 0.80, { roughness: 0.36, clearcoat: 0.35 }));

  // Authentic crisp WHITE ribbed dropper collar + WHITE matte silicone bulb!
  const whiteMat = plastic('#FAFCFF', { roughness: 0.22 });
  const collar = ridgedCap(p, 0.27, 0.26, 56, whiteMat);
  collar.position.y = h + 0.20; g.add(collar);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.015, 10, 48), plastic('#9AC9F5'));
  ring.rotation.x = Math.PI / 2; ring.position.y = h + 0.33; g.add(ring);
  const bulb = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.28, 12, 36), matte('#F5F8FC', { roughness: 0.55 }));
  bulb.position.y = h + 0.56; g.add(bulb);
  return g;
}

// 3. Melano CC Premium / Classic Essence (metallic foil squeeze tube + clear faceted twist cap + narrow precision nozzle)
function buildMelanoCC(p) {
  const g = new THREE.Group();
  const prem = p.id === 'melano-premium';
  const r = 0.29, h = 1.44, capH = 0.34;
  // Tapered metallic squeeze tube standing on its twist cap
  const geo = new THREE.CylinderGeometry(r, r * 0.92, h, 72, 48, true, -Math.PI, Math.PI * 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, (pos.getY(i) + h / 2) / h));
    pos.setX(i, pos.getX(i) * (1 + 0.42 * Math.pow(t, 1.3)));
    pos.setZ(i, pos.getZ(i) * (1 - 0.88 * Math.pow(t, 1.65)));
  }
  geo.computeVertexNormals();
  const tubeMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', map: labelTexture(p),
    metalness: prem ? 0.52 : 0.38, roughness: prem ? 0.26 : 0.32,
    clearcoat: 0.85, side: THREE.DoubleSide
  });
  const tube = new THREE.Mesh(geo, tubeMat);
  tube.position.y = capH + h / 2 - 0.02; g.add(tube);

  // Metallic crimped seal at top
  const crimp = new THREE.Mesh(new RoundedBoxGeometry(r * 2.88, 0.14, 0.06, 2, 0.015), metal(prem ? '#E5BC4B' : '#D4DAE2'));
  crimp.position.y = capH + h; g.add(crimp);
  // Subtle crimp grooves
  for (let k = -1; k <= 1; k++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(r * 2.86, 0.01, 0.066), metal('#997319'));
    s.position.y = capH + h + k * 0.032; g.add(s);
  }
  // Golden-clear faceted cylindrical twist cap
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.86, r * 0.92, capH, 24),
    prem ? metal('#D8A82C', { roughness: 0.22 }) : plastic('#F2C230', { roughness: 0.2 })
  );
  cap.position.y = capH / 2; g.add(cap);
  return g;
}

// 4. Bioré UV Aqua Rich Watery Essence (metallic pearl-blue sleek tube + angled pearl-white flip cap)
function buildBioreUV(p) {
  const g = new THREE.Group();
  const r = 0.40, h = 1.78, capH = 0.38;
  const geo = new THREE.CylinderGeometry(r, r * 0.94, h, 84, 52, true, -Math.PI, Math.PI * 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, (pos.getY(i) + h / 2) / h));
    pos.setX(i, pos.getX(i) * (1 + 0.38 * Math.pow(t, 1.3)));
    pos.setZ(i, pos.getZ(i) * (1 - 0.86 * Math.pow(t, 1.65)));
  }
  geo.computeVertexNormals();
  const tube = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
    color: '#ffffff', map: labelTexture(p), metalness: 0.22, roughness: 0.2,
    clearcoat: 1.0, clearcoatRoughness: 0.08, side: THREE.DoubleSide
  }));
  tube.position.y = capH + h / 2 - 0.02; g.add(tube);

  const crimp = new THREE.Mesh(new RoundedBoxGeometry(r * 2.8, 0.14, 0.068, 2, 0.02), plastic('#5BB7F8', { roughness: 0.25 }));
  crimp.position.y = capH + h; g.add(crimp);

  // Pearlescent white sleek oval flip-top cap with hinge slit
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.86, capH, 64), plastic('#F4F8FD', { roughness: 0.18, clearcoat: 1 }));
  cap.scale.set(1.06, 1, 0.78);
  cap.position.y = capH / 2; g.add(cap);
  const seam = new THREE.Mesh(new THREE.BoxGeometry(r * 1.9, 0.012, r * 1.56), plastic('#B8D6F0'));
  seam.position.y = capH * 0.22; g.add(seam);
  return g;
}

// 5. Beauty of Joseon Relief Sun (matte warm-ivory minimalist tube + flat bottom cream flip-cap)
function buildBojSun(p) {
  const g = new THREE.Group();
  const r = 0.41, h = 1.72, capH = 0.34;
  const geo = new THREE.CylinderGeometry(r, r * 0.95, h, 84, 48, true, -Math.PI, Math.PI * 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, (pos.getY(i) + h / 2) / h));
    pos.setX(i, pos.getX(i) * (1 + 0.34 * Math.pow(t, 1.35)));
    pos.setZ(i, pos.getZ(i) * (1 - 0.88 * Math.pow(t, 1.7)));
  }
  geo.computeVertexNormals();
  const tube = new THREE.Mesh(geo, matte('#ffffff', { map: labelTexture(p), roughness: 0.55, clearcoat: 0.12, side: THREE.DoubleSide }));
  tube.position.y = capH + h / 2 - 0.02; g.add(tube);

  const crimp = new THREE.Mesh(new RoundedBoxGeometry(r * 2.74, 0.14, 0.068, 2, 0.02), matte('#F5EFE1'));
  crimp.position.y = capH + h; g.add(crimp);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.94, capH, 64), matte('#EFE7D6', { roughness: 0.42 }));
  cap.position.y = capH / 2; g.add(cap);
  const slit = new THREE.Mesh(new THREE.TorusGeometry(r * 0.945, 0.008, 6, 64), matte('#D4C7AE'));
  slit.rotation.x = Math.PI / 2; slit.position.y = capH * 0.2; g.add(slit);
  return g;
}

// 6. Round Lab 1025 Dokdo Toner (matte frosted white minimalist cylinder + clean white flat cap)
function buildDokdoToner(p) {
  const g = new THREE.Group();
  const r = 0.50, h = 1.88;
  const prof = [[0, 0], [r - 0.06, 0], [r, 0.06], [r, h - 0.14], [r * 0.92, h - 0.04], [r * 0.46, h], [r * 0.46, h + 0.08], [0, h + 0.08]];
  g.add(new THREE.Mesh(lathe(prof, 96), matte('#F8FAFD', { roughness: 0.34, clearcoat: 0.35 })));
  g.add(labelBand(p, r, h * 0.06, h * 0.88, { roughness: 0.38, clearcoat: 0.2 }));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.46, r * 0.46, 0.34, 64), matte('#FFFFFF', { roughness: 0.25 }));
  cap.position.y = h + 0.19; g.add(cap);
  return g;
}

// 7. Anua Heartleaf Cleansing Oil (clear tall pump bottle + golden oil + dip tube + white long-neck pump)
function buildAnuaOil(p) {
  const g = new THREE.Group();
  const r = 0.48, h = 1.82;
  const prof = [[0, 0], [r - 0.06, 0], [r, 0.06], [r, h - 0.12], [r * 0.88, h - 0.02], [r * 0.48, h], [0, h]];
  g.add(bottleBody(p, prof, r, h, { dipTube: true }));
  g.add(labelBand(p, r, h * 0.14, h * 0.82, { roughness: 0.36, clearcoat: 0.28, transparent: true }));

  const wMat = plastic('#FAFCF9', { roughness: 0.22 });
  const collar = ridgedCap(p, 0.27, 0.18, 48, wMat); collar.position.y = h + 0.09; g.add(collar);
  const lockRing = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 32), wMat); lockRing.position.y = h + 0.26; g.add(lockRing);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.20, 24), wMat); stem.position.y = h + 0.38; g.add(stem);
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.11, 0.18, 3, 0.04), wMat); head.position.set(0.14, h + 0.50, 0); g.add(head);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.26, 16), wMat);
  spout.rotation.z = Math.PI / 2; spout.position.set(0.44, h + 0.49, 0); g.add(spout);
  return g;
}

// 8. SK-II Facial Treatment Essence (iconic frosted ruby-crimson glass + thick base + brushed silver smooth cap)
function buildSK2(p) {
  const g = new THREE.Group();
  const r = 0.56, h = 1.92;
  const prof = [[0, 0], [r - 0.05, 0], [r, 0.06], [r, h - 0.22], [r * 0.94, h - 0.08], [r * 0.56, h], [r * 0.42, h + 0.06], [0, h + 0.06]];
  g.add(new THREE.Mesh(lathe(prof, 96), frostedGlass('#9C1E2F', { roughness: 0.18, transmission: 0.45 })));
  // Heavy crystal bottom refraction base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, 0.20, 96), glass('#F5D7DC', { transmission: 0.85 }));
  base.position.y = 0.10; g.add(base);
  g.add(labelBand(p, r, h * 0.22, h * 0.84, { roughness: 0.22, clearcoat: 0.85 }));
  // Smooth brushed champagne-silver metallic tall cap
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.58, r * 0.58, 0.56, 96), metal('#D8DCE2', { roughness: 0.14 }));
  cap.position.y = h + 0.30; g.add(cap);
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(r * 0.56, 0.014, 12, 96), metal('#E8ECF0'));
  topRing.rotation.x = Math.PI / 2; topRing.position.y = h + 0.58; g.add(topRing);
  return g;
}

// 9. Clé de Peau Beauté Le Sérum (12-faceted diamond jewel crystal bottle + champagne-gold sculptural crown cap!)
function buildCPB(p) {
  const g = new THREE.Group();
  const r = 0.52, h = 1.56;
  // Iconic 12-faceted crystal glass body (flatShading catches studio reflections like real cut crystal!)
  const facets = 12;
  const prof = [[0, 0], [r * 0.78, 0], [r, 0.16], [r * 1.03, h * 0.55], [r * 0.94, h - 0.12], [r * 0.62, h], [0, h]];
  const crystal = new THREE.Mesh(lathe(prof, facets), new THREE.MeshPhysicalMaterial({
    color: '#FFF9EA', roughness: 0.05, metalness: 0.08, transmission: 0.76,
    thickness: 1.1, ior: 1.56, clearcoat: 1, iridescence: 0.85, iridescenceIOR: 1.4,
    flatShading: true
  }));
  g.add(crystal);

  // Golden iridescent pearl-serum core inside crystal
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.66, r * 0.58, h * 0.74, 48),
    new THREE.MeshPhysicalMaterial({ color: '#F5E1AF', roughness: 0.12, metalness: 0.25, clearcoat: 1, sheen: 1 })
  );
  core.position.y = h * 0.46; g.add(core);

  // Subtle front crystal label plaque (clears 12-facet crystal corners cleanly)
  g.add(labelBand(p, r * 1.055, h * 0.28, h * 0.78, { roughness: 0.16, clearcoat: 1 }));

  // Sculptural champagne-gold crown collar & faceted jewel cap
  const goldMat = metal('#E4C77B', { roughness: 0.12 });
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.54, r * 0.62, 0.18, facets), goldMat);
  neck.position.y = h + 0.09; g.add(neck);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.50, r * 0.56, 0.54, facets), new THREE.MeshPhysicalMaterial({
    color: '#EAD08B', metalness: 0.94, roughness: 0.12, clearcoat: 0.8, flatShading: true
  }));
  crown.position.y = h + 0.44; g.add(crown);
  const topGem = new THREE.Mesh(new THREE.TorusGeometry(r * 0.46, 0.018, 12, facets), goldMat);
  topGem.rotation.x = Math.PI / 2; topGem.position.y = h + 0.71; g.add(topGem);
  return g;
}

// 10. Sulwhasoo Concentrated Ginseng Rejuvenating Cream (sculpted curved double-walled amber crystal jar + gold dome lid)
function buildSulwhasooJar(p) {
  const g = new THREE.Group();
  const r = 0.84, h = 0.76;
  // Iconic rounded belly clear outer glass wall
  const prof = [[0, 0], [r * 0.68, 0], [r * 0.86, 0.08], [r, h * 0.45], [r * 0.98, h * 0.85], [r * 0.88, h], [0, h]];
  g.add(new THREE.Mesh(lathe(prof, 96), heavyGlass('#C48238', { transmission: 0.66, roughness: 0.08 })));
  // Rich glowing ginseng-amber inner ceramic chamber
  const inner = new THREE.Mesh(
    lathe([[0, 0.12], [r * 0.68, 0.12], [r * 0.78, h * 0.5], [r * 0.74, h * 0.94], [0, h * 0.94]], 64),
    plastic('#B56E22', { roughness: 0.24, clearcoat: 0.9 })
  );
  g.add(inner);

  // Subtle gold-foil Sulwhasoo front band
  g.add(labelBand(p, r * 0.995, h * 0.28, h * 0.72, { w: 2800, h: 640, roughness: 0.22 }));

  // Iconic satin champagne-gold stepped dome lid
  const goldMat = metal('#D6B265', { roughness: 0.18 });
  const lidBase = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.94, 0.16, 96), goldMat);
  lidBase.position.y = h + 0.08; g.add(lidBase);
  const lidDome = new THREE.Mesh(
    lathe([[r * 0.90, 0], [r * 0.90, 0.18], [r * 0.84, 0.26], [r * 0.55, 0.30], [0, 0.31]], 96),
    goldMat
  );
  lidDome.position.y = h + 0.16; g.add(lidDome);
  const lidRing = new THREE.Mesh(new THREE.TorusGeometry(r * 0.92, 0.015, 10, 96), metal('#F2DC9F'));
  lidRing.rotation.x = Math.PI / 2; lidRing.position.y = h + 0.16; g.add(lidRing);
  return g;
}

// 11. Hada Labo Gokujyun / Premium Lotion (ergonomic teardrop waisted bottle + hinged flip-top oval cap)
function buildHadaLabo(p) {
  const g = new THREE.Group();
  const prem = p.id === 'hl-premium-lotion';
  const r = 0.52, h = 1.72;
  const prof = [[0, 0], [r * 0.86, 0], [r, 0.1], [r * 0.96, h * 0.55], [r * 1.02, h * 0.78], [r * 0.86, h - 0.08], [r * 0.54, h], [0, h]];
  const body = new THREE.Mesh(lathe(prof, 96), prem ? metal('#E3B642', { metalness: 0.55, roughness: 0.24 }) : plastic('#F9FAFC'));
  body.scale.set(1.06, 1, 0.76);
  g.add(body);
  const lbl = labelBand(p, r * 0.985, h * 0.12, h * 0.82, { roughness: 0.26 });
  lbl.scale.set(1.06, 1, 0.76);
  g.add(lbl);
  // Iconic oval flip-top cap
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.52, r * 0.58, 0.32, 64), prem ? metal('#C89524', { metalness: 0.6 }) : plastic('#FFFFFF'));
  cap.scale.set(1.06, 1, 0.76);
  cap.position.y = h + 0.16; g.add(cap);
  return g;
}

// 12. Shiseido Ultimune (sculpted crimson-to-black curved glass bottle)
function buildUltimune(p) {
  const g = new THREE.Group();
  const r = 0.52, h = 1.56;
  const prof = [[0, 0], [r * 0.76, 0], [r * 0.96, 0.14], [r * 1.04, h * 0.52], [r * 0.88, h - 0.14], [r * 0.46, h], [0, h]];
  g.add(new THREE.Mesh(lathe(prof, 96), heavyGlass('#A61B2B', { roughness: 0.08 })));
  g.add(labelBand(p, r * 1.01, h * 0.26, h * 0.74, { bg: '#8C1523', roughness: 0.18 }));
  const col = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.46, r * 0.52, 0.26, 64), metal('#D8DCE2'));
  col.position.y = h + 0.13; g.add(col);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.38, r * 0.44, 0.42, 64), metal('#C4C8D0'));
  cap.position.y = h + 0.44; g.add(cap);
  return g;
}

// 13. POLA B.A Lotion N (iconic matte-obsidian architectural 6-faceted sculpture + mirror platinum neck)
function buildPolaBA(p) {
  const g = new THREE.Group();
  const r = 0.52, h = 1.90;
  const prof = [[0, 0], [r * 0.86, 0], [r * 0.94, 0.14], [r * 1.02, h * 0.55], [r * 0.92, h - 0.16], [r * 0.62, h], [0, h]];
  const body = new THREE.Mesh(lathe(prof, 6), new THREE.MeshPhysicalMaterial({
    color: '#121318', roughness: 0.34, metalness: 0.18, clearcoat: 0.55, flatShading: true
  }));
  g.add(body);
  g.add(labelBand(p, r * 0.96, h * 0.16, h * 0.84, { roughness: 0.28, clearcoat: 0.7 }));
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.60, 0.12, 64), metal('#DCE0E8', { roughness: 0.08 }));
  neck.position.y = h + 0.06; g.add(neck);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.68, r * 0.64, 0.42, 6), new THREE.MeshPhysicalMaterial({
    color: '#14161D', roughness: 0.22, metalness: 0.25, clearcoat: 0.85, flatShading: true
  }));
  cap.position.y = h + 0.33; g.add(cap);
  return g;
}

// 14. ALBION Skin Conditioner (8-faceted emerald-jade apothecary crystal + white medallion + ridged cream cap)
function buildAlbion(p) {
  const g = new THREE.Group();
  const r = 0.54, h = 1.76;
  const prof = [[0, 0], [r * 0.86, 0], [r, 0.08], [r, h - 0.26], [r * 0.92, h - 0.10], [r * 0.46, h], [0, h]];
  g.add(new THREE.Mesh(lathe(prof, 8), new THREE.MeshPhysicalMaterial({
    color: '#196643', roughness: 0.12, transmission: 0.48, thickness: 0.9, ior: 1.52, clearcoat: 1, flatShading: true
  })));
  g.add(labelBand(p, r * 1.01, h * 0.14, h * 0.78, { roughness: 0.34, clearcoat: 0.5 }));
  const cap = ridgedCap(p, r * 0.48, 0.38, 48, plastic('#F6F4EE', { roughness: 0.24 }));
  cap.position.y = h + 0.20; g.add(cap);
  return g;
}

// 15. IPSA The Time Reset Aqua (organic sculptural wave crystal bottle + glowing aqua core + mirror chrome cap)
function buildIPSA(p) {
  const g = new THREE.Group();
  const r = 0.52, h = 1.78;
  const prof = [[0, 0], [r * 0.82, 0], [r * 0.98, 0.16], [r * 0.90, h * 0.42], [r * 1.04, h * 0.72], [r * 0.86, h - 0.12], [r * 0.56, h], [0, h]];
  g.add(new THREE.Mesh(lathe(prof, 96), glass('#F2F9FF', { transmission: 0.94, roughness: 0.03 })));
  const liq = new THREE.Mesh(
    lathe([[0, 0.08], [r * 0.76, 0.08], [r * 0.86, 0.18], [r * 0.80, h * 0.42], [r * 0.92, h * 0.72], [r * 0.78, h * 0.84], [0, h * 0.84]], 64),
    new THREE.MeshPhysicalMaterial({ color: '#DDF0FF', transmission: 0.72, roughness: 0.05, transparent: true, opacity: 0.85 })
  );
  g.add(liq);
  g.add(labelBand(p, r * 0.99, h * 0.20, h * 0.76, { transparent: true, roughness: 0.22 }));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, 0.28, 72), metal('#E4E8F0', { roughness: 0.06 }));
  cap.position.y = h + 0.14; g.add(cap);
  return g;
}

// 16. d'Alba White Truffle First Spray Serum (GENUINE BI-PHASE DUAL LIQUID + gold atomizer + crystal overcap!)
function buildDalbaSpray(p) {
  const g = new THREE.Group();
  const r = 0.42, h = 1.66;
  const prof = [[0, 0], [r * 0.9, 0], [r, 0.06], [r, h - 0.12], [r * 0.88, h - 0.02], [r * 0.46, h], [0, h]];
  g.add(new THREE.Mesh(lathe(prof, 84), glass('#FFFFFF', { transmission: 0.92, roughness: 0.04 })));
  // Lower crystal-clear aqueous serum layer (opaque inner core so Three.js transmission refracts it vividly!)
  const serumLayer = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.87, r * 0.87, h * 0.60, 64),
    new THREE.MeshPhysicalMaterial({ color: '#FAF4E4', roughness: 0.14, clearcoat: 0.8 })
  );
  serumLayer.position.y = 0.08 + (h * 0.60) / 2; g.add(serumLayer);
  // Upper floating glowing golden Italian White Truffle Oil layer!
  const oilLayer = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.875, r * 0.875, h * 0.25, 64),
    new THREE.MeshPhysicalMaterial({ color: '#F2B828', emissive: '#946200', emissiveIntensity: 0.18, roughness: 0.08, clearcoat: 1 })
  );
  oilLayer.position.y = 0.08 + h * 0.60 + (h * 0.25) / 2; g.add(oilLayer);
  // Visible straight mist dip-tube
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, h * 0.94, 14), plastic('#FBF8F0', { roughness: 0.2 }));
  tube.position.y = h * 0.5; g.add(tube);
  g.add(labelBand(p, r * 1.006, h * 0.16, h * 0.74, { transparent: true, roughness: 0.2 }));
  // Gold metallic collar + atomizer spray head + crystal overcap!
  const gold = metal('#DFBE66', { roughness: 0.12 });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.48, r * 0.52, 0.16, 48), gold);
  collar.position.y = h + 0.08; g.add(collar);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.34, r * 0.34, 0.22, 40), gold);
  nozzle.position.y = h + 0.25; g.add(nozzle);
  const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 16), plastic('#FFFFFF'));
  dot.rotation.x = Math.PI / 2; dot.position.set(0, h + 0.27, r * 0.34); g.add(dot);
  const overcap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.98, 0.46, 72), glass('#FFFFFF', { opacity: 0.38, transmission: 0.90 }));
  overcap.position.y = h + 0.23; g.add(overcap);
  return g;
}

// 17. SKIN1004 Madagascar Centella Ampoule (iconic 4-sided square heavy amber crystal glass dropper!)
function buildSkin1004(p) {
  const g = new THREE.Group();
  const w = 0.76, h = 1.32;
  const outer = new THREE.Mesh(new RoundedBoxGeometry(w, h, w, 5, 0.08), glass('#FFFDF6', { transmission: 0.88, roughness: 0.05 }));
  outer.position.y = h / 2; g.add(outer);
  // Warm honey-amber Centella core (opaque physical shader so glass transmission refracts golden amber edges!)
  const amber = new THREE.Mesh(
    new RoundedBoxGeometry(w * 0.84, h * 0.80, w * 0.84, 4, 0.06),
    new THREE.MeshPhysicalMaterial({ color: '#DC9526', emissive: '#6E4004', emissiveIntensity: 0.16, roughness: 0.12, clearcoat: 1 })
  );
  amber.position.y = 0.08 + (h * 0.80) / 2; g.add(amber);
  const pip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.018, h * 0.84, 18), plastic('#F5EFE4'));
  pip.position.y = h * 0.54; g.add(pip);
  // Crisp centered front label card (leaves glowing amber crystal borders visible on all 4 sides!)
  const frontLbl = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.76, h * 0.68), plastic('#ffffff', { map: labelTexture(p, { wrap: false, w: 1200, h: 1400 }), roughness: 0.32 }));
  frontLbl.position.set(0, h * 0.48, w / 2 + 0.006); g.add(frontLbl);
  const collar = ridgedCap(p, 0.24, 0.22, 48, plastic('#FFFFFF', { roughness: 0.22 }));
  collar.position.y = h + 0.11; g.add(collar);
  const bulb = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.26, 12, 32), matte('#FAF8F5', { roughness: 0.5 }));
  bulb.position.y = h + 0.44; g.add(bulb);
  return g;
}

// 18. Anessa Perfect UV Milk (flattened metallic-gold ergonomic oval flask + royal cobalt cap!)
function buildAnessa(p) {
  const g = new THREE.Group();
  const r = 0.52, h = 1.48;
  const prof = [[0, 0], [r * 0.82, 0], [r, 0.12], [r * 0.98, h - 0.24], [r * 0.78, h - 0.06], [r * 0.42, h], [0, h]];
  const body = new THREE.Mesh(lathe(prof, 84), metal('#DFB13E', { metalness: 0.65, roughness: 0.22, clearcoat: 0.9 }));
  body.scale.set(1.18, 1, 0.54); g.add(body);
  const lbl = labelBand(p, r * 0.995, h * 0.10, h * 0.82, { roughness: 0.24, clearcoat: 0.85 });
  lbl.scale.set(1.18, 1, 0.54); g.add(lbl);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.44, r * 0.48, 0.34, 64), plastic('#153C87', { roughness: 0.2, clearcoat: 1 }));
  cap.scale.set(1.16, 1, 0.62); cap.position.y = h + 0.17; g.add(cap);
  return g;
}

// 19. VT Reedle Shot 100 (clinical metallic-silver & matte-white tall airless cylinder!)
function buildVTReedle(p) {
  const g = new THREE.Group();
  const r = 0.36, h = 1.98;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 84), matte('#F6F7FA', { roughness: 0.36, clearcoat: 0.4 }));
  body.position.y = h / 2; g.add(body);
  g.add(labelBand(p, r * 1.004, h * 0.08, h * 0.88, { roughness: 0.32 }));
  const silver = metal('#D6DCE4', { roughness: 0.14 });
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.01, r * 1.01, 0.12, 72), silver);
  ring.position.y = h + 0.06; g.add(ring);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.98, r * 0.98, 0.44, 72), silver);
  cap.position.y = h + 0.34; g.add(cap);
  return g;
}

// 20. TIRTIR Milk Skin Toner (soft milky-porcelain curved bottle + domed gloss white cap!)
function buildTirtirMilk(p) {
  const g = new THREE.Group();
  const r = 0.54, h = 1.52;
  const prof = [[0, 0], [r * 0.82, 0], [r, 0.14], [r * 0.98, h - 0.28], [r * 0.74, h - 0.08], [r * 0.44, h], [0, h]];
  g.add(new THREE.Mesh(lathe(prof, 96), plastic('#FAF8F2', { roughness: 0.16, clearcoat: 1 })));
  g.add(labelBand(p, r * 0.995, h * 0.16, h * 0.78, { roughness: 0.24 }));
  const cap = new THREE.Mesh(lathe([[0, 0], [r * 0.48, 0], [r * 0.48, 0.28], [r * 0.38, 0.38], [0, 0.40]], 72), plastic('#FFFFFF', { roughness: 0.14, clearcoat: 1 }));
  cap.position.y = h; g.add(cap);
  return g;
}

// 21. Tamburins Shell Cream (sculptural organic pinched pebble-shell vessel!)
function buildTamburins(p) {
  const g = new THREE.Group();
  const r = 0.56, h = 1.24;
  const geo = new THREE.CylinderGeometry(r * 0.82, r * 0.92, h, 84, 36);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const ny = (y + h / 2) / h;
    const pinch = 1 + 0.14 * Math.sin(ny * Math.PI) + 0.05 * Math.sin(x * 7 + y * 5);
    pos.setX(i, x * 1.18 * pinch);
    pos.setZ(i, z * 0.52 * pinch);
  }
  geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, matte('#F5EFE4', { roughness: 0.56, clearcoat: 0.12 }));
  body.position.y = h / 2 + 0.02; g.add(body);
  const cap = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.22, 0.28, 3, 0.06), matte('#19191E', { roughness: 0.34 }));
  cap.position.y = h + 0.12; g.add(cap);
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.72), matte('#ffffff', { map: labelTexture(p, { wrap: false, w: 1000, h: 900, bg: '#F5EFE4' }), roughness: 0.55 }));
  lbl.position.set(0, h * 0.52, r * 0.52 * 1.14 + 0.01); g.add(lbl);
  return g;
}

// 22. Cosme Decorte Liposome (deep-indigo-violet faceted crystal luxury pump!)
function buildDecorte(p) {
  const g = new THREE.Group();
  const r = 0.46, h = 1.62;
  const prof = [[0, 0], [r * 0.82, 0], [r, 0.10], [r * 1.02, h * 0.72], [r * 0.82, h - 0.10], [r * 0.48, h], [0, h]];
  g.add(new THREE.Mesh(lathe(prof, 10), new THREE.MeshPhysicalMaterial({
    color: '#232856', roughness: 0.10, metalness: 0.22, clearcoat: 1, iridescence: 0.45, flatShading: true
  })));
  g.add(labelBand(p, r * 1.025, h * 0.22, h * 0.78, { bg: '#1D224A', roughness: 0.2 }));
  const col = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.52, r * 0.58, 0.24, 64), metal('#DFC47B', { roughness: 0.12 }));
  col.position.y = h + 0.12; g.add(col);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.46, r * 0.50, 0.44, 10), metal('#E4E7F0', { roughness: 0.12, flatShading: true }));
  cap.position.y = h + 0.46; g.add(cap);
  return g;
}

// ---------- Upgraded Standard Builders (Per-Brand Silhouette DNA for Maximum Product Differentiation!) ----------
function buildBottle(p, kind) {
  const D = {
    bottle: { r: 0.54, h: 1.74, capR: 0.29, capH: 0.38 },
    bottle_tall: { r: 0.46, h: 1.98, capR: 0.26, capH: 0.34 },
    bottle_big: { r: 0.62, h: 2.08, capR: 0.32, capH: 0.3 },
    bottle_slim: { r: 0.40, h: 1.65, capR: 0.39, capH: 0.54 }
  }[kind];
  const r0 = rng('dna-' + p.brand)();
  const g = new THREE.Group();
  // Distinct per-brand silhouette DNA: classic round, waisted apothecary, oval pharmacy, or beveled cylinder
  const ovalZ = r0 < 0.28 ? 0.74 : 1.0;
  const prof = r0 > 0.65
    ? [[0, 0], [D.r * 0.86, 0], [D.r, 0.09], [D.r * 0.94, D.h * 0.52], [D.r * 1.02, D.h * 0.78], [D.r * 0.82, D.h - 0.08], [D.r * 0.46, D.h], [0, D.h]]
    : bottleProfile(D.r, D.h, kind === 'bottle_slim' ? 0.7 : 0.45);
  const body = bottleBody(p, prof, D.r, D.h);
  body.scale.set(1, 1, ovalZ); g.add(body);
  const lbl = labelBand(p, D.r * (r0 > 0.65 ? 0.985 : 1.005), D.h * 0.14, D.h * 0.76);
  lbl.scale.set(1, 1, ovalZ); g.add(lbl);
  // Subtle metallic collar accent ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(D.capR * 1.04, 0.012, 10, 56), metal(p.art.capMetal ? '#E5C87B' : '#DCE2EC'));
  ring.rotation.x = Math.PI / 2; ring.position.y = D.h + 0.02; ring.scale.set(1, ovalZ, 1); g.add(ring);
  const cap = ridgedCap(p, D.capR, D.capH); cap.scale.set(1, 1, ovalZ); cap.position.y = D.h + D.capH / 2 + 0.02; g.add(cap);
  return g;
}

function buildPump(p, tall) {
  const r = tall ? 0.47 : 0.55, h = tall ? 1.84 : 1.44;
  const g = new THREE.Group();
  g.add(bottleBody(p, [[0, 0], [r - 0.07, 0], [r, 0.07], [r, h - 0.12], [r * 0.86, h - 0.02], [r * 0.48, h], [0, h]], r, h, { dipTube: true }));
  g.add(labelBand(p, r, h * 0.15, h * 0.76));
  const cm = capMaterial(p);
  const collar = ridgedCap(p, 0.27, 0.18, 48); collar.position.y = h + 0.09; g.add(collar);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 24), cm); stem.position.y = h + 0.28; g.add(stem);
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.13, 0.19, 3, 0.045), cm); head.position.set(0.12, h + 0.44, 0); g.add(head);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 16), cm);
  nozzle.rotation.z = Math.PI / 2; nozzle.position.set(0.42, h + 0.43, 0); g.add(nozzle);
  return g;
}

function buildDropper(p) {
  const r = 0.43, h = 1.2;
  const g = new THREE.Group();
  const prof = bottleProfile(r, h, 0.54);
  if (p.art.clear) g.add(bottleBody(p, prof, r, h, { pipette: true }));
  else g.add(new THREE.Mesh(lathe(prof), plastic(p.art.body, { roughness: 0.16, clearcoat: 1 })));
  g.add(labelBand(p, r, h * 0.16, h * 0.76));
  const collar = ridgedCap(p, 0.26, 0.28, 48); collar.position.y = h + 0.22; g.add(collar);
  const bulbColor = lum(p.art.cap) > 0.65 ? '#F4F6F9' : '#252834';
  const bulb = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.28, 10, 32), matte(bulbColor, { roughness: 0.52 }));
  bulb.position.y = h + 0.58; g.add(bulb);
  return g;
}

function buildTube(p, mini) {
  const r = mini ? 0.27 : 0.41, h = mini ? 1.28 : 1.82, capH = mini ? 0.26 : 0.34;
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(r, r * 0.94, h, 72, 48, true, -Math.PI, Math.PI * 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, (pos.getY(i) + h / 2) / h));
    pos.setX(i, pos.getX(i) * (1 + 0.35 * Math.pow(t, 1.38)));
    pos.setZ(i, pos.getZ(i) * (1 - 0.88 * Math.pow(t, 1.68)));
  }
  geo.computeVertexNormals();
  const tube = new THREE.Mesh(geo, plastic('#ffffff', { map: labelTexture(p, { bg: p.art.body }), roughness: 0.36, side: THREE.DoubleSide }));
  tube.position.y = capH + h / 2 - 0.02; g.add(tube);
  const crimp = new THREE.Mesh(new RoundedBoxGeometry(r * 2.74 + 0.04, 0.14, 0.068, 2, 0.02), plastic(p.art.body, { roughness: 0.48 }));
  crimp.position.y = capH + h; g.add(crimp);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.94, capH, 64), capMaterial(p));
  cap.position.y = capH / 2; g.add(cap);
  return g;
}

function buildJar(p) {
  const r = 0.78, h = 0.72;
  const g = new THREE.Group();
  g.add(new THREE.Mesh(lathe([[0, 0], [r - 0.1, 0], [r, 0.1], [r, h], [r * 0.92, h + 0.04], [0, h + 0.04]]), plastic(p.art.body, { roughness: 0.18, clearcoat: 1 })));
  g.add(labelBand(p, r, h * 0.14, h * 0.90, { w: 2800, h: 800 }));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, 0.012, 10, 72), metal('#DFC78B'));
  rim.rotation.x = Math.PI / 2; rim.position.y = h + 0.03; g.add(rim);
  const lid = ridgedCap(p, r * 1.01, 0.32, 96); lid.position.y = h + 0.19; g.add(lid);
  return g;
}

function flatMaterials(p, front) {
  const side = plastic(p.art.band, { roughness: 0.45, clearcoat: 0.4 });
  const top = plastic(p.art.cap, { roughness: 0.42 });
  return [side, side, top, top, front, plastic(p.art.body, { roughness: 0.48 })];
}
function buildPouch(p) {
  // Sculpted glossy foil gusseted sheet-mask pillow pouch (real soft center curve + crimped sealed edges!)
  const w = 1.36, h = 1.92;
  const geo = new THREE.BoxGeometry(w, h, 0.16, 20, 24, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = Math.abs(x) / (w / 2), ny = Math.abs(y) / (h / 2);
    const bulge = Math.cos(nx * Math.PI * 0.48) * Math.cos(ny * Math.PI * 0.46);
    const flatEdge = (ny > 0.88 || nx > 0.90) ? 0.18 : 1.0;
    pos.setZ(i, z * (0.28 + 1.15 * bulge) * flatEdge);
  }
  geo.computeVertexNormals();
  const front = plastic('#ffffff', { map: labelTexture(p, { wrap: false, w: 1400, h: 2000, bg: p.art.body }), roughness: 0.18, clearcoat: 1, metalness: 0.14 });
  const m = new THREE.Mesh(geo, flatMaterials(p, front)); m.position.y = h / 2;
  const g = new THREE.Group(); g.add(m);
  const tear = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, 0.05, 0.045), metal('#E4E8F0', { roughness: 0.25 })); tear.position.y = h - 0.14; g.add(tear);
  return g;
}
function buildBox(p) {
  const geo = new RoundedBoxGeometry(1.3, 1.7, 0.55, 3, 0.03);
  const front = plastic('#ffffff', { map: labelTexture(p, { wrap: false, w: 1520, h: 2000, bg: p.art.body }), roughness: 0.38, clearcoat: 0.5 });
  const m = new THREE.Mesh(geo, flatMaterials(p, front)); m.position.y = 0.85;
  const g = new THREE.Group(); g.add(m);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.31, 0.03, 0.56), metal('#D9C27E')); trim.position.y = 1.55; g.add(trim);
  return g;
}
function buildGift(p) {
  const g = new THREE.Group();
  const front = plastic('#ffffff', { map: labelTexture(p, { wrap: false, w: 1800, h: 1400, bg: p.art.body }), roughness: 0.42 });
  const box = new THREE.Mesh(new RoundedBoxGeometry(1.6, 1.2, 1.4, 3, 0.03), [plastic(p.art.body), plastic(p.art.body), plastic(p.art.body), plastic(p.art.body), front, plastic(p.art.body)]);
  box.position.y = 0.6; g.add(box);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.26, 1.5, 3, 0.03), plastic(p.art.band)); lid.position.y = 1.3; g.add(lid);
  const rib = plastic(p.art.cap, { roughness: 0.25, clearcoat: 1, sheen: 1, sheenColor: new THREE.Color('#ffffff') });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.48, 1.52), rib); r1.position.y = 0.74; g.add(r1);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.27, 0.18), rib); r2.position.y = 1.3; g.add(r2);
  for (const s of [-1, 1]) {
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 16, 40), rib);
    bow.position.set(s * 0.2, 1.55, 0); bow.rotation.set(0, 0, s * 0.5); bow.scale.set(1.1, 0.75, 1); g.add(bow);
  }
  return g;
}

function luxCap(p, r, h) {
  const g = new THREE.Group();
  const m = metal(p.art.cap);
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 96), m));
  const bevel = new THREE.Mesh(new THREE.TorusGeometry(r * 0.985, r * 0.03, 12, 96), m);
  bevel.rotation.x = Math.PI / 2; bevel.position.y = h / 2; g.add(bevel);
  return g;
}
function buildBottleLux(p) {
  const r = 0.58, h = 1.72;
  const g = new THREE.Group();
  const prof = [[0, 0], [r - 0.05, 0], [r, 0.05], [r, h - 0.16], [r * 0.96, h - 0.05], [r * 0.55, h], [r * 0.42, h + 0.02], [r * 0.42, h + 0.12], [0, h + 0.12]];
  g.add(new THREE.Mesh(lathe(prof, 96), heavyGlass(p.art.body)));
  const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.94, 0.22, 96), heavyGlass(shade(p.art.body, 0.25)));
  base.position.y = 0.11; g.add(base);
  g.add(labelBand(p, r, h * 0.28, h * 0.76, { bg: p.art.band }));
  const cap = luxCap(p, r * 0.60, 0.58); cap.position.y = h + 0.12 + 0.29; g.add(cap);
  return g;
}
function buildPumpLux(p) {
  const r = 0.50, h = 1.60;
  const g = new THREE.Group();
  const prof = [[0, 0], [r - 0.05, 0], [r, 0.05], [r, h - 0.2], [r * 0.9, h - 0.06], [r * 0.5, h], [0, h]];
  g.add(new THREE.Mesh(lathe(prof, 96), heavyGlass(p.art.body)));
  const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.93, r * 0.93, 0.2, 96), heavyGlass(shade(p.art.body, 0.2)));
  base.position.y = 0.1; g.add(base);
  g.add(labelBand(p, r, h * 0.26, h * 0.78, { bg: p.art.band }));
  const collar = luxCap(p, r * 0.60, 0.26); collar.position.y = h + 0.13; g.add(collar);
  const m = metal(p.art.cap);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.16, 32), m); stem.position.y = h + 0.34; g.add(stem);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.48, r * 0.48, 0.24, 64), m); head.position.y = h + 0.54; g.add(head);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 16), m);
  nozzle.rotation.z = Math.PI / 2; nozzle.position.set(r * 0.48 + 0.08, h + 0.58, 0); g.add(nozzle);
  return g;
}
function buildJarLux(p) {
  const r = 0.82, h = 0.66;
  const g = new THREE.Group();
  g.add(new THREE.Mesh(lathe([[0, 0], [r - 0.06, 0], [r, 0.06], [r, h], [r * 0.96, h + 0.03], [0, h + 0.03]], 96), heavyGlass(p.art.body)));
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.72, h * 0.7, 64), plastic(shade(p.art.body, 0.55), { roughness: 0.5 }));
  cup.position.y = h * 0.5; g.add(cup);
  const lid = luxCap(p, r * 1.02, 0.42); lid.position.y = h + 0.24; g.add(lid);
  g.add(labelBand(p, r * 1.022, h + 0.1, h + 0.38, { w: 3200, h: 600, bg: p.art.band }));
  return g;
}

function buildPackage(p) {
  // Route 26 flagship icons to their exact bespoke 3D silhouette builders
  switch (p.id) {
    case 'dprogram-lotion':
    case 'dprogram-emulsion': return buildDProgram(p);
    case 'torriden-divein-serum': return buildTorriden(p);
    case 'melano-premium':
    case 'melano-cc': return buildMelanoCC(p);
    case 'biore-watery-essence': return buildBioreUV(p);
    case 'boj-relief-sun': return buildBojSun(p);
    case 'roundlab-dokdo-toner': return buildDokdoToner(p);
    case 'anua-cleansing-oil': return buildAnuaOil(p);
    case 'sk2-fte': return buildSK2(p);
    case 'cpb-le-serum': return buildCPB(p);
    case 'sulwhasoo-ginseng-cream': return buildSulwhasooJar(p);
    case 'hl-premium-lotion':
    case 'hl-gokujyun-lotion': return buildHadaLabo(p);
    case 'shiseido-ultimune': return buildUltimune(p);
    case 'pola-ba-lotion': return buildPolaBA(p);
    case 'albion-skin-conditioner': return buildAlbion(p);
    case 'ipsa-time-reset-aqua': return buildIPSA(p);
    case 'dalba-truffle-spray': return buildDalbaSpray(p);
    case 'skin1004-centella-ampoule': return buildSkin1004(p);
    case 'anessa-milk':
    case 'anessa-gel': return buildAnessa(p);
    case 'vt-reedle-shot-100': return buildVTReedle(p);
    case 'tirtir-milk-skin-toner': return buildTirtirMilk(p);
    case 'tamburins-shell-cream': return buildTamburins(p);
    case 'decorte-liposome': return buildDecorte(p);
  }
  switch (p.pack) {
    case 'bottle_lux': return buildBottleLux(p);
    case 'pump_lux': return buildPumpLux(p);
    case 'jar_lux': return buildJarLux(p);
    case 'bottle': case 'bottle_tall': case 'bottle_big': case 'bottle_slim': return buildBottle(p, p.pack);
    case 'pump': return buildPump(p, false);
    case 'pump_tall': return buildPump(p, true);
    case 'dropper': return buildDropper(p);
    case 'tube': return buildTube(p, false);
    case 'mini_tube': return buildTube(p, true);
    case 'jar': return buildJar(p);
    case 'pouch': return buildPouch(p);
    case 'box': return buildBox(p);
    case 'spray': return buildBottle(p, 'bottle_slim');
    default: return buildGift(p);
  }
}

// ---------- Decoration Props ----------
export function decoFor(p) {
  const t = `${p.key.join(' ')} ${p.name} ${p.desc}`.toLowerCase();
  if (p.step === 'sunscreen') return 'sun';
  if (/vitamin c|tangerine|citrus/.test(t)) return 'citrus';
  if (/centella|heartleaf|cica|green tea|madecass|tea tree|herbal|coix|hatomugi/.test(t)) return 'leaf';
  if (/rice|sake|soy/.test(t)) return 'rice';
  if (/propolis|honey|snail|ginseng/.test(t)) return 'honey';
  if (/pdrn|collagen|peptide|ceramide|liposome|pearl/.test(t)) return 'pearl';
  if (/hyaluron|water|hydrat|moist|dokdo|birch/.test(t)) return 'water';
  return 'pearl';
}

function leafGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.bezierCurveTo(0.18, 0.12, 0.2, 0.42, 0, 0.62); s.bezierCurveTo(-0.2, 0.42, -0.18, 0.12, 0, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 18 });
  geo.translate(0, -0.3, 0);
  return geo;
}

function makeProps(p, footR, height) {
  const kind = decoFor(p);
  const r = rng(p.id);
  const group = new THREE.Group(); group.userData.floaters = [];
  const place = (mesh, i, n, { float = false } = {}) => {
    const side = i % 2 === 0 ? 1 : -1;
    const rad = footR * (1.16 + r() * 0.26);
    if (float) {
      // Float strictly flanking/behind the bottle — NEVER blocking the front label!
      const px = side * (footR * (1.08 + r() * 0.28));
      const py = height * (0.28 + r() * 0.52);
      const pz = -(0.14 + r() * 0.32);
      mesh.position.set(px, py, pz);
      group.userData.floaters.push({ mesh, base: mesh.position.y, phase: r() * 6.28, speed: 0.6 + r() * 0.55 });
    } else {
      // Ground props sit neatly along the marble podium outer crescent, never masking the label
      const a = (i / Math.max(1, n)) * Math.PI * 1.45 - Math.PI * 0.72 + (r() - 0.5) * 0.2;
      const px = Math.sin(a) * rad * 1.05;
      const pz = Math.cos(a) > 0.45 ? -Math.abs(Math.cos(a)) * rad * 0.45 : Math.cos(a) * rad * 0.58;
      mesh.position.set(px, 0.022, pz);
    }
    group.add(mesh);
  };
  const N = 5;
  if (kind === 'water') {
    const m = glass('#E9F4FF');
    for (let i = 0; i < N; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.075 + r() * 0.06, 32, 24), m);
      d.scale.y = 1.25; place(d, i, N, { float: i % 2 === 0 });
    }
  } else if (kind === 'sun') {
    const sun = new THREE.Mesh(new THREE.SphereGeometry(0.17, 40, 30), new THREE.MeshStandardMaterial({ color: '#FFD45A', emissive: '#FFB800', emissiveIntensity: 0.85, roughness: 0.25 }));
    sun.position.set(footR * 1.1, height * 0.8, 0.1); group.add(sun);
    group.userData.floaters.push({ mesh: sun, base: sun.position.y, phase: 0, speed: 0.5 });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(255,210,90,0.58)', 'rgba(255,190,60,0.1)', [0, 0.45, 1]), transparent: true, depthWrite: false }));
    halo.position.copy(sun.position); halo.position.z -= 0.05; group.add(halo);
    group.userData.floaters.push({ mesh: halo, base: halo.position.y, phase: 0, speed: 0.5 });
    const m = glass('#FFF4D6');
    for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.065 + r() * 0.045, 28, 20), m); d.scale.y = 1.25; place(d, i, 3); }
  } else if (kind === 'leaf') {
    const geo = leafGeometry();
    const greens = ['#4E8F4A', '#6BAA5B', '#3F7A45'];
    for (let i = 0; i < N; i++) {
      const l = new THREE.Mesh(geo, plastic(greens[i % 3], { roughness: 0.48, clearcoat: 0.3, side: THREE.DoubleSide }));
      l.scale.setScalar(0.5 + r() * 0.42);
      l.rotation.set(-Math.PI / 2 + r() * 0.8, r() * Math.PI * 2, r() * 0.6);
      place(l, i, N, { float: i % 2 === 1 });
    }
  } else if (kind === 'citrus') {
    const tex = citrusTexture();
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.045, 48), [plastic('#E8A21B', { roughness: 0.4 }), plastic('#ffffff', { map: tex, roughness: 0.35 }), plastic('#ffffff', { map: tex, roughness: 0.35 })]);
      s.rotation.set(Math.PI / 2 * (0.4 + r() * 0.6), r() * 3, 0);
      place(s, i, 3, { float: i === 1 });
    }
    const leaf = new THREE.Mesh(leafGeometry(), plastic('#4E8F4A', { side: THREE.DoubleSide })); leaf.scale.setScalar(0.55); leaf.rotation.set(-1.2, 0.5, 0); place(leaf, 3, 4);
  } else if (kind === 'rice') {
    const m = plastic('#FBF8F0', { roughness: 0.3, clearcoat: 0.6 });
    const geo = new THREE.CapsuleGeometry(0.025, 0.055, 4, 10);
    for (let i = 0; i < 22; i++) {
      const gr = new THREE.Mesh(geo, m);
      const a = r() * Math.PI * 2, rad = footR * (0.95 + r() * 0.4);
      gr.position.set(Math.cos(a) * rad, 0.03, Math.abs(Math.sin(a)) * rad * 0.78);
      gr.rotation.set(Math.PI / 2, 0, r() * Math.PI); group.add(gr);
    }
  } else if (kind === 'honey') {
    const m = new THREE.MeshPhysicalMaterial({ color: '#E7A321', roughness: 0.05, transmission: 0.62, thickness: 0.5, clearcoat: 1, transparent: true });
    for (let i = 0; i < N; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.065 + r() * 0.06, 32, 24), m);
      d.scale.y = 1.28; place(d, i, N, { float: i % 2 === 0 });
    }
  } else {
    const pink = /pdrn|collagen/i.test(p.key.join(' '));
    const m = new THREE.MeshPhysicalMaterial({ color: pink ? '#F7D3DE' : '#F6F1EA', roughness: 0.16, metalness: 0.1, clearcoat: 1, sheen: 1, sheenColor: new THREE.Color(pink ? '#FFE6EE' : '#FFFFFF'), iridescence: 0.65 });
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.055 + r() * 0.05, 32, 24), m);
      place(s, i, 6, { float: i % 3 === 0 });
    }
  }
  return group;
}

// Full studio display: veined marble podium + gold ring + exact package + floating props + radial halo
export async function buildModel(p, { decorated = true } = {}) {
  await loadFonts();
  const pkg = buildPackage(p);
  if (!decorated) return pkg;
  const size = new THREE.Box3().setFromObject(pkg).getSize(new THREE.Vector3());
  const footR = Math.max(size.x, size.z) * 0.5 + 0.12;
  const podH = 0.16;
  const root = new THREE.Group();
  const marble = plastic('#ffffff', { map: marbleTexture(p.id), roughness: 0.26, clearcoat: 0.95 });
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(footR * 1.44, footR * 1.5, podH, 96), marble);
  pod.position.y = podH / 2; root.add(pod);
  const step = new THREE.Mesh(new THREE.CylinderGeometry(footR * 1.05, footR * 1.08, 0.055, 96), plastic(p.art.band, { roughness: 0.28, clearcoat: 1 }));
  step.position.y = podH + 0.028; root.add(step);
  const goldRing = new THREE.Mesh(new THREE.TorusGeometry(footR * 1.44, 0.012, 10, 120), metal('#DEC67F'));
  goldRing.rotation.x = Math.PI / 2; goldRing.position.y = podH; root.add(goldRing);

  pkg.position.y = podH + 0.055; root.add(pkg);
  root.userData.pkg = pkg; root.userData.podH = podH; root.userData.podR = footR * 1.5;

  const props = makeProps(p, footR, size.y);
  props.position.y = podH + 0.055; root.add(props);
  root.userData.floaters = props.userData.floaters;

  const hs = Math.max(size.y, Math.max(size.x, size.z)) * 1.15;
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(hs, hs),
    new THREE.MeshBasicMaterial({ map: radialTexture(hexA(p.art.band, 0.45), hexA(p.art.band, 0.08), [0, 0.45, 0.85]), transparent: true, depthWrite: false })
  );
  halo.position.set(0, podH + size.y * 0.55, -Math.max(size.z, 0.4) - 0.6); root.add(halo);
  root.userData.halo = halo;
  return root;
}

// ---------- Stage & Camera ----------
const envCache = new WeakMap();
function makeStage(renderer) {
  const scene = new THREE.Scene();
  if (!envCache.has(renderer)) {
    const pm = new THREE.PMREMGenerator(renderer);
    envCache.set(renderer, pm.fromScene(new RoomEnvironment(), 0.04).texture);
    pm.dispose();
  }
  scene.environment = envCache.get(renderer);
  // 4-point HD luxury beauty softbox lighting rig!
  const key = new THREE.DirectionalLight(0xFFFDF8, 1.48); key.position.set(3.2, 5.4, 4.4); scene.add(key);
  const fill = new THREE.DirectionalLight(0xDCEBFF, 0.85); fill.position.set(-3.8, 3.2, 3.0); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xF6E5BE, 1.15); rim.position.set(-2.5, 3.6, -4.2); scene.add(rim);
  const warm = new THREE.PointLight(0xFFE8BE, 1.05, 10); warm.position.set(2.0, 1.3, 2.8); scene.add(warm);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(23,34,77,0.34)', 'rgba(23,34,77,0.08)', [0, 0.35, 0.72]), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002; scene.add(shadow);
  return { scene, shadow };
}

function fitShadow(shadow, obj) {
  const pod = obj.userData.podR;
  const d = pod ? pod * 2 * 1.35 : (() => { const sz = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3()); return Math.max(sz.x, sz.z) * 1.3; })();
  shadow.scale.set(d, d * 0.8, 1); shadow.userData.base = d;
}

function frameCamera(camera, obj, aspect, pad = 1.1) {
  obj.updateMatrixWorld(true);
  const pkg = obj.userData.pkg || obj;
  const pb = new THREE.Box3().setFromObject(pkg);
  const top = pb.max.y, bottom = 0;
  const h = top - bottom;
  const pw = Math.max(pb.max.x - pb.min.x, pb.max.z - pb.min.z);
  const wide = pw > h * 0.9;
  const w = pw * (wide ? 1.22 : 1.55);
  const cy = bottom + h * 0.5;
  const fov = THREE.MathUtils.degToRad(camera.fov);
  const fitH = (h * 1.08) / 2 / Math.tan(fov / 2);
  const fitW = w / 2 / Math.tan(fov / 2) / aspect;
  const depth = Math.max(pb.max.z - pb.min.z, 0.6) / 2;
  const d = Math.max(fitH, fitW) * pad + depth;
  camera.position.set(0, cy + (wide ? pw * 0.42 : h * 0.14), d);
  camera.lookAt(0, cy - h * 0.02, 0);
  camera.updateProjectionMatrix();
}

function disposeTree(o) {
  o.traverse(n => {
    if (n.geometry) n.geometry.dispose();
    const ms = Array.isArray(n.material) ? n.material : n.material ? [n.material] : [];
    for (const m of ms) { m.map?.dispose(); m.dispose(); }
  });
}

function newRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas: canvas || undefined, antialias: true, alpha: true, preserveDrawingBuffer: !canvas });
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
  r.setClearColor(0x000000, 0);
  return r;
}

// ---------- Supersampled HD Thumbnails (360x432 @ 2x DPR = 720x864 razor-sharp fast PNGs!) ----------
let thumbR = null, chain = Promise.resolve();
const thumbs = new Map();
export function thumbURL(p, w = 360, h = 432) {
  const key = p.id + w + 'x' + h;
  if (thumbs.has(key)) return thumbs.get(key);
  const job = chain = chain.then(async () => {
    if (!thumbR) thumbR = newRenderer(null);
    thumbR.setPixelRatio(Math.min(2, Math.max(1.75, window.devicePixelRatio || 2)));
    thumbR.setSize(w, h, false);
    const { scene, shadow } = makeStage(thumbR);
    const model = await buildModel(p);
    model.rotation.y = -0.22;
    scene.add(model); fitShadow(shadow, model);
    const cam = new THREE.PerspectiveCamera(27, w / h, 0.1, 50);
    frameCamera(cam, model, w / h, 1.02);
    model.userData.halo?.lookAt(cam.position);
    thumbR.render(scene, cam);
    const blob = await new Promise(res => thumbR.domElement.toBlob(res, 'image/png'));
    disposeTree(scene);
    return URL.createObjectURL(blob);
  }).catch(e => { console.warn('[3d] thumb failed', p.id, e); return null; });
  thumbs.set(key, job);
  return job;
}

// ---------- Interactive Viewer ----------
export async function mountViewer(container, p, { onTap } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'viewer3d-canvas';
  canvas.setAttribute('aria-label', `3D view of ${p.brand} ${p.name}. Drag to turn.`);
  canvas.setAttribute('role', 'img');
  container.append(canvas);
  const renderer = newRenderer(canvas);
  renderer.setPixelRatio(Math.min(2.5, Math.max(1.5, window.devicePixelRatio || 1)));
  const { scene, shadow } = makeStage(renderer);
  const model = await buildModel(p);
  const pivot = new THREE.Group(); pivot.add(model); scene.add(pivot); fitShadow(shadow, model);
  const halo = model.userData.halo;
  if (halo) { model.remove(halo); scene.add(halo); }
  const floaters = model.userData.floaters || [];
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 50);

  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight || w;
    renderer.setSize(w, h, false); cam.aspect = w / h; frameCamera(cam, model, w / h, 1.12);
    halo?.lookAt(cam.position);
  };
  resize();
  const ro = new ResizeObserver(resize); ro.observe(container);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rotY = -0.32, targetRotY = null, velY = 0, tiltX = 0, tiltY = 0, tgtX = 0, tgtY = 0;
  let dragging = false, lastX = 0, downY = 0, moved = 0, hover = false, autoSpin = !reduce, zoomPad = 1.12;
  const t0 = performance.now();

  canvas.addEventListener('pointerenter', () => { hover = true; });
  canvas.addEventListener('pointerleave', () => { hover = false; tgtX = tgtY = 0; });
  canvas.addEventListener('pointerdown', e => { dragging = true; targetRotY = null; lastX = e.clientX; downY = e.clientY; moved = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
    if (dragging) {
      const dx = e.clientX - lastX; lastX = e.clientX;
      velY = dx * 0.012; rotY += velY; moved += Math.abs(dx) + Math.abs(e.clientY - downY) * 0.2;
    } else if (e.pointerType === 'mouse') { tgtY = nx * 0.85; tgtX = ny * 0.28; }
  });
  const up = e => {
    if (!dragging) return; dragging = false;
    if (moved < 6 && onTap) onTap();
    try { canvas.releasePointerCapture(e.pointerId); } catch {}
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.tabIndex = 0;
  canvas.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { targetRotY = null; rotY -= 0.3; }
    if (e.key === 'ArrowRight') { targetRotY = null; rotY += 0.3; }
    if ((e.key === 'Enter' || e.key === ' ') && onTap) { e.preventDefault(); onTap(); }
  });

  let visible = true, raf = 0, alive = true;
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !raf) loop(); });
  io.observe(container);

  function loop() {
    if (!alive || !visible) { raf = 0; return; }
    raf = requestAnimationFrame(loop);
    const t = (performance.now() - t0) / 1000;
    if (!dragging) {
      if (targetRotY !== null) {
        rotY += (targetRotY - rotY) * 0.12;
        if (Math.abs(targetRotY - rotY) < 0.005) { rotY = targetRotY; targetRotY = null; }
      } else {
        velY *= 0.94; rotY += velY;
        if (!hover && autoSpin && Math.abs(velY) < 0.002) rotY += 0.0045;
      }
    }
    tiltX += (tgtX - tiltX) * 0.08; tiltY += (tgtY - tiltY) * 0.08;
    pivot.rotation.set(tiltX, rotY + tiltY, 0);
    if (!reduce) for (const f of floaters) {
      f.mesh.position.y = f.base + Math.sin(t * f.speed + f.phase) * 0.06;
      f.mesh.rotation.y += 0.004;
    }
    renderer.render(scene, cam);
  }
  loop();

  return {
    setView(mode) {
      const w = container.clientWidth, h = container.clientHeight || w;
      if (mode === 'front') { autoSpin = false; targetRotY = -0.18; zoomPad = 1.12; }
      else if (mode === 'back') { autoSpin = false; targetRotY = Math.PI - 0.12; zoomPad = 1.10; }
      else if (mode === 'zoom') { autoSpin = false; targetRotY = -0.06; zoomPad = 0.78; }
      else if (mode === 'spin') { autoSpin = true; targetRotY = null; zoomPad = 1.12; }
      frameCamera(cam, model, w / h, zoomPad);
      halo?.lookAt(cam.position);
    },
    destroy() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      disposeTree(scene); renderer.dispose(); canvas.remove();
    }
  };
}
