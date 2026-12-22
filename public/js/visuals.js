// Illustrated product renders, scan overlays, progress chart and the shareable Skin Score card.

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function jpMark(p, max = 6) {
  const seg = (p.jp || '').split(/\s+/).pop() || '';
  return seg.slice(0, max);
}

// Original illustrations (no brand artwork). Swap in a photo with product.image.
export function productArt(p, { size = 'md' } = {}) {
  if (p.image) return `<img class="pimg" src="${esc(p.image)}" alt="${esc(p.brand + ' ' + p.name)}" loading="lazy">`;
  const { body, cap, band } = p.art || { body: '#EEE', cap: '#333', band: '#999' };
  const id = 'g' + p.id.replace(/[^a-z0-9]/gi, '');
  const mark = esc(jpMark(p));
  const brand = esc(p.brand);
  const gloss = `<linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset=".85" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>`;
  const ink = '#17224D';
  const vtext = (x, y, bandH = 60) => `<text x="${x}" y="${y}" class="art-jp" fill="${ink}" writing-mode="vertical-rl" font-size="12">${esc(jpMark(p, Math.max(2, Math.floor((bandH - 6) / 13))))}</text>`;
  const btxt = (x, y, fill = ink) => `<text x="${x}" y="${y}" class="art-brand" fill="${fill}" text-anchor="middle" font-size="9.5">${brand}</text>`;
  let shape = '';
  const pack = { dropper: 'bottle', spray: 'bottle_slim', mascara: 'bottle_slim', lipstick: 'bottle_slim', lipgloss: 'bottle_slim', compact: 'jar', mini_jar: 'jar', bottle_lux: 'bottle', pump_lux: 'pump', jar_lux: 'jar' }[p.pack] || p.pack;
  switch (pack) {
    case 'bottle': case 'bottle_tall': case 'bottle_big': case 'bottle_slim': {
      const dims = { bottle: [64, 150, 40], bottle_tall: [58, 168, 22], bottle_big: [84, 160, 32], bottle_slim: [50, 150, 46] }[pack];
      const [w, h, top] = dims; const x = 100 - w / 2, y = 228 - h;
      const capH = pack === 'bottle_slim' ? 42 : 30, capW = pack === 'bottle_big' ? 40 : w * 0.56;
      shape = `
        <rect x="${100 - capW / 2}" y="${y - capH + 6}" width="${capW}" height="${capH}" rx="5" fill="${cap}"/>
        <path d="M${x} ${y + 18} Q${x} ${y} ${x + 14} ${y} H${x + w - 14} Q${x + w} ${y} ${x + w} ${y + 18} V${y + h - 10} Q${x + w} ${y + h} ${x + w - 10} ${y + h} H${x + 10} Q${x} ${y + h} ${x} ${y + h - 10}Z" fill="${body}"/>
        <rect x="${x}" y="${y + h * 0.36}" width="${w}" height="${h * 0.34}" fill="${band}" opacity=".9"/>
        ${vtext(100 + 6, y + h * 0.39, h * 0.34)}
        ${btxt(100, y + h * 0.82)}
        <path d="M${x} ${y + 18} Q${x} ${y} ${x + 14} ${y} H${x + w - 14} Q${x + w} ${y} ${x + w} ${y + 18} V${y + h - 10} Q${x + w} ${y + h} ${x + w - 10} ${y + h} H${x + 10} Q${x} ${y + h} ${x} ${y + h - 10}Z" fill="url(#${id})"/>`;
      break;
    }
    case 'pump': case 'pump_tall': {
      const w = pack === 'pump' ? 68 : 58, h = pack === 'pump' ? 128 : 150; const x = 100 - w / 2, y = 228 - h;
      shape = `
        <rect x="92" y="${y - 40}" width="16" height="34" fill="${cap}"/>
        <path d="M92 ${y - 40} h44 a6 6 0 0 1 0 12 h-30" fill="${cap}"/>
        <rect x="${100 - w * 0.32}" y="${y - 10}" width="${w * 0.64}" height="16" rx="4" fill="${cap}"/>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${body}"/>
        <rect x="${x}" y="${y + h * 0.3}" width="${w}" height="${h * 0.36}" fill="${band}" opacity=".85"/>
        ${vtext(106, y + h * 0.33, h * 0.36)}
        ${btxt(100, y + h * 0.84)}
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="url(#${id})"/>`;
      break;
    }
    case 'tube': case 'mini_tube': {
      const big = pack === 'tube'; const w = big ? 62 : 44, h = big ? 150 : 104;
      const x = 100 - w / 2, y = 222 - h;
      shape = `
        <path d="M${x - 6} ${y} H${x + w + 6} L${x + w} ${y + h - 18} H${x} Z" fill="${body}"/>
        <rect x="${x - 6}" y="${y - 8}" width="${w + 12}" height="10" fill="${body}" opacity=".85"/>
        <path d="M${x - 6} ${y - 8} h${w + 12}" stroke="#0002" stroke-dasharray="2 3"/>
        <rect x="${x + 2}" y="${y + h - 20}" width="${w - 4}" height="26" rx="6" fill="${cap}"/>
        <rect x="${x - 3}" y="${y + h * 0.18}" width="${w + 6}" height="${h * 0.4}" fill="${band}" opacity=".9"/>
        ${vtext(106, y + h * 0.21, h * 0.4)}
        ${btxt(100, y + h * 0.7)}
        <path d="M${x - 6} ${y} H${x + w + 6} L${x + w} ${y + h - 18} H${x} Z" fill="url(#${id})"/>`;
      break;
    }
    case 'jar': {
      shape = `
        <rect x="52" y="120" width="96" height="30" rx="8" fill="${cap}"/>
        <rect x="56" y="146" width="88" height="80" rx="14" fill="${body}"/>
        <rect x="56" y="170" width="88" height="30" fill="${band}" opacity=".85"/>
        ${btxt(100, 190)}
        <text x="100" y="216" class="art-jp" fill="${ink}" text-anchor="middle" font-size="12">${mark}</text>
        <rect x="56" y="146" width="88" height="80" rx="14" fill="url(#${id})"/>`;
      break;
    }
    case 'pouch': {
      shape = `
        <path d="M54 64 H146 V222 H54 Z" fill="${body}"/>
        <path d="M54 64 H146 V78 H54Z" fill="${cap}" opacity=".85"/>
        <circle cx="140" cy="71" r="3" fill="#fff"/>
        <rect x="54" y="110" width="92" height="64" fill="${band}" opacity=".7"/>
        ${vtext(106, 118, 64)}
        ${btxt(100, 204)}
        <path d="M54 64 H146 V222 H54 Z" fill="url(#${id})"/>`;
      break;
    }
    case 'box': {
      shape = `
        <path d="M46 96 L70 80 H160 L136 96Z" fill="${band}"/>
        <path d="M136 96 L160 80 V206 L136 222Z" fill="${cap}" opacity=".8"/>
        <rect x="46" y="96" width="90" height="126" fill="${body}"/>
        <rect x="46" y="130" width="90" height="40" fill="${band}" opacity=".8"/>
        ${btxt(91, 200)}
        <text x="91" y="156" class="art-jp" fill="${ink}" text-anchor="middle" font-size="12">${mark}</text>`;
      break;
    }
    case 'giftbox': default: {
      shape = `
        <rect x="40" y="110" width="120" height="112" rx="4" fill="${body}"/>
        <rect x="34" y="94" width="132" height="26" rx="4" fill="${band}"/>
        <rect x="94" y="94" width="12" height="128" fill="${cap}"/>
        <path d="M100 94 C80 64 58 78 72 92 Z M100 94 C120 64 142 78 128 92 Z" fill="${cap}"/>
        <text x="74" y="176" class="art-jp" fill="#17224D" text-anchor="middle" font-size="16">東京</text><text x="128" y="176" class="art-brand" fill="#17224D" text-anchor="middle" font-size="9">HADAYA</text>`;
    }
  }
  return `<svg class="part part-${size}" viewBox="0 0 200 240" role="img" aria-label="${esc(p.brand + ' ' + p.name)}"><defs>${gloss}</defs><ellipse cx="100" cy="230" rx="62" ry="6" fill="#17224D" opacity=".08"/>${shape}</svg>`;
}

// ---------- scan overlays ----------
export function drawOverlay(canvas, result, layer) {
  const { crop, overlays } = result;
  canvas.width = crop.width; canvas.height = crop.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(crop, 0, 0);
  if (layer === 'photo') return;
  ctx.save();
  ctx.fillStyle = 'rgba(23,34,77,.28)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'destination-out';
  // reveal the zones
  for (const z of overlays.zones) { ctx.beginPath(); ctx.ellipse(z.x, z.y, z.rx, z.ry, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  ctx.save();
  if (layer === 'zones') {
    const zLabels = { forehead: 'FOREHEAD', nose: 'T-ZONE', cheekL: 'CHEEK', cheekR: 'CHEEK', chin: 'CHIN', underEyeL: 'EYE', underEyeR: 'EYE' };
    ctx.strokeStyle = 'rgba(242,194,48,.92)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 2;
    for (const z of overlays.zones) {
      ctx.beginPath(); ctx.ellipse(z.x, z.y, z.rx, z.ry, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.setLineDash([]);
    if (overlays.mesh) {
      ctx.fillStyle = 'rgba(207,224,242,.72)';
      overlays.mesh.forEach(([x, y], i) => { if (i % 2 === 0) { ctx.beginPath(); ctx.arc(x, y, 1.35, 0, 7); ctx.fill(); } });
    }
    ctx.font = '700 10px "Zen Kaku Gothic New", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const z of overlays.zones) {
      const txt = zLabels[z.name]; if (!txt || z.name === 'underEyeL' || z.name === 'underEyeR') continue;
      const tw = ctx.measureText(txt).width + 12;
      ctx.fillStyle = 'rgba(23,34,77,.82)';
      roundRect(ctx, z.x - tw / 2, z.y - 9, tw, 18, 9); ctx.fill();
      ctx.fillStyle = '#F2C230';
      ctx.fillText(txt, z.x, z.y + 0.5);
    }
  } else if (layer === 'spots') {
    ctx.strokeStyle = '#F2C230'; ctx.lineWidth = 2;
    for (const s of overlays.spots) { ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 3, 0, Math.PI * 2); ctx.stroke(); }
  } else if (layer === 'shine') {
    ctx.fillStyle = 'rgba(120,200,255,.55)';
    for (const [x, y] of overlays.shine) ctx.fillRect(x - 1, y - 1, 3, 3);
  } else if (layer === 'redness') {
    ctx.fillStyle = 'rgba(255,70,90,.45)';
    for (const [x, y] of overlays.red) ctx.fillRect(x - 1, y - 1, 3, 3);
  } else if (layer === 'texture') {
    const vals = overlays.texCells.map(c => c[2]); const max = Math.max(...vals, 0.01), min = Math.min(...vals, 0);
    for (const [x, y, v] of overlays.texCells) {
      const t = (v - min) / (max - min || 1);
      ctx.fillStyle = `rgba(242,194,48,${(t * 0.6).toFixed(2)})`; ctx.fillRect(x, y, 16, 16);
    }
  }
  ctx.restore();
}

// ---------- progress chart ----------
export function progressChart(scans) {
  if (!scans.length) return '';
  const W = 640, H = 220, P = 32;
  const xs = scans.map((_, i) => P + (scans.length === 1 ? (W - 2 * P) / 2 : i * (W - 2 * P) / (scans.length - 1)));
  const lo = Math.min(40, ...scans.map(s => s.overall)) , hi = 100;
  const y = v => H - P - (v - lo) / (hi - lo) * (H - 2 * P);
  const path = scans.map((s, i) => `${i ? 'L' : 'M'}${xs[i].toFixed(1)} ${y(s.overall).toFixed(1)}`).join(' ');
  const fmt = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return `<svg class="pchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Skin Score over time">
    ${[50, 70, 90].map(v => `<line x1="${P}" x2="${W - P}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${P - 8}" y="${y(v) + 4}" text-anchor="end" class="axis">${v}</text>`).join('')}
    <path d="${path}" class="line"/>
    ${scans.map((s, i) => `<circle cx="${xs[i]}" cy="${y(s.overall)}" r="5" class="dot"/><text x="${xs[i]}" y="${y(s.overall) - 12}" text-anchor="middle" class="val">${s.overall}</text><text x="${xs[i]}" y="${H - 8}" text-anchor="middle" class="axis">${fmt(s.date)}</text>`).join('')}
  </svg>`;
}

// ---------- shareable card ----------
const LABELS = { hydration: 'Hydration', oil: 'Oil balance', redness: 'Calm', spots: 'Clarity', texture: 'Smoothness', evenness: 'Even tone', darkCircles: 'Bright eyes' };

export async function shareCard({ overall, scores, delta, days, code, off, host }) {
  await document.fonts?.ready;
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d');
  x.fillStyle = '#17224D'; x.fillRect(0, 0, 1080, 1350);
  // sun arc
  x.strokeStyle = 'rgba(207,224,242,.14)'; x.lineWidth = 2;
  for (let r = 380; r < 900; r += 60) { x.beginPath(); x.arc(540, 560, r, Math.PI, 2 * Math.PI); x.stroke(); }
  // ring
  const cx = 540, cy = 520, R = 250;
  x.lineWidth = 34; x.lineCap = 'round';
  x.strokeStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.stroke();
  x.strokeStyle = '#F2C230'; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * overall / 100); x.stroke();
  x.fillStyle = '#F3F5F8'; x.textAlign = 'center';
  x.font = '600 230px "Shippori Mincho B1", serif'; x.fillText(String(overall), cx, cy + 80);
  x.font = '500 40px "Zen Kaku Gothic New", sans-serif'; x.fillStyle = '#CFE0F2';
  x.fillText('my Skin Score', cx, cy + 150);
  if (delta) {
    const t = `${delta > 0 ? '+' : ''}${delta} in ${days} days`;
    x.font = '700 44px "Zen Kaku Gothic New", sans-serif';
    const tw = x.measureText(t).width + 64;
    x.fillStyle = '#F2C230'; roundRect(x, cx - tw / 2, 120, tw, 76, 38); x.fill();
    x.fillStyle = '#17224D'; x.fillText(t, cx, 172);
  }
  // bars
  const keys = Object.keys(LABELS).filter(k => scores[k] != null);
  const top = 860, rowH = 52;
  keys.forEach((k, i) => {
    const yy = top + i * rowH;
    x.textAlign = 'left'; x.font = '500 30px "Zen Kaku Gothic New", sans-serif'; x.fillStyle = '#CFE0F2';
    x.fillText(LABELS[k], 140, yy + 22);
    x.fillStyle = 'rgba(255,255,255,.12)'; roundRect(x, 420, yy, 440, 18, 9); x.fill();
    x.fillStyle = '#F3F5F8'; roundRect(x, 420, yy, 440 * scores[k] / 100, 18, 9); x.fill();
    x.textAlign = 'right'; x.fillStyle = '#F3F5F8'; x.fillText(String(scores[k]), 940, yy + 22);
  });
  x.textAlign = 'center';
  x.font = '600 50px "Shippori Mincho B1", serif'; x.fillStyle = '#F3F5F8';
  x.fillText('HADAYA', cx, 1260);
  x.font = '400 28px "Zen Kaku Gothic New", sans-serif'; x.fillStyle = '#CFE0F2';
  x.fillText(code ? `Scan yours free at ${host}  ·  code ${code} = AED ${off} off` : `Scan yours free at ${host}`, cx, 1305);
  return c;
}

function roundRect(x, X, Y, w, h, r) {
  x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r);
  x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath();
}

export function skinRadarChart(scores) {
  const keys = Object.keys(LABELS).filter(k => scores[k] != null);
  if (keys.length < 3) return '';
  const cx = 190, cy = 175, R = 118, N = keys.length;
  const pt = (i, frac) => {
    const a = -Math.PI / 2 + (i / N) * Math.PI * 2;
    return [cx + Math.cos(a) * R * frac, cy + Math.sin(a) * R * frac];
  };
  const rings = [0.25, 0.5, 0.75, 1].map(f => {
    const d = keys.map((_, i) => pt(i, f).map(v => v.toFixed(1)).join(',')).join(' ');
    return `<polygon points="${d}" fill="none" stroke="rgba(23,34,77,0.12)" stroke-width="1.2"/>`;
  }).join('');
  const spokes = keys.map((_, i) => {
    const [x, y] = pt(i, 1);
    return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(23,34,77,0.12)" stroke-width="1.2"/>`;
  }).join('');
  const dataPts = keys.map((k, i) => pt(i, Math.max(0.12, scores[k] / 100)));
  const poly = dataPts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');
  const dots = dataPts.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="#F2C230" stroke="#17224D" stroke-width="2"/>`).join('');
  const labels = keys.map((k, i) => {
    const [x, y] = pt(i, 1.24);
    const anchor = Math.abs(x - cx) < 12 ? 'middle' : x > cx ? 'start' : 'end';
    return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${anchor}" font-size="11.5" font-weight="700" fill="#17224D" font-family="Zen Kaku Gothic New, sans-serif">${esc(LABELS[k])} · ${scores[k]}</text>`;
  }).join('');
  return `<div class="radar-card">
    <div class="radar-head"><span>7-Axis Biometric Profile</span><small>Measured against your own baseline</small></div>
    <svg viewBox="0 0 380 350" class="radar-svg" role="img" aria-label="Skin score biometric radar chart">
      ${rings}${spokes}
      <polygon points="${poly}" fill="rgba(23,34,77,0.18)" stroke="#17224D" stroke-width="2.5" stroke-linejoin="round"/>
      ${dots}${labels}
    </svg>
  </div>`;
}

export { LABELS, esc };
