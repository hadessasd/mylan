// HADAYA Skin Engine
// ------------------------------------------------------------
// 1. Finds the face with MediaPipe Face Landmarker (478 points) — falls back to skin-colour detection.
// 2. Levels and rescales the face to a canonical size so every photo is measured the same way.
// 3. Converts to CIELAB and measures, per facial zone, relative to the person's OWN skin
//    (so no skin tone is scored as better or worse than another):
//      oil (specular shine), redness (a*), spots (local dark blobs), texture (band-pass energy),
//      evenness (mottling after removing lighting gradient), dark circles, hydration (estimate).
// 4. Checks photo quality (blur, light, glare, angle, colour cast, filters) and reports confidence.
// Everything runs in the browser. Nothing is uploaded unless AI second opinion is switched on.

const MP_BASE = '/vendor/mediapipe';
const MODEL_URLS = [
  '/models/face_landmarker.task', // optional: drop the model file in public/models/ to self-host it
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'
];
export const FACE_W = 480; // canonical face width in px

let landmarkerPromise = null;

export function loadLandmarker() {
  if (landmarkerPromise) return landmarkerPromise;
  landmarkerPromise = (async () => {
    try {
      const vision = await import(`${MP_BASE}/vision_bundle.mjs`);
      const fileset = await vision.FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`);
      for (const url of MODEL_URLS) {
        try {
          if (url.startsWith('/')) {
            const head = await fetch(url, { method: 'HEAD' });
            if (!head.ok || (head.headers.get('content-type') || '').includes('text/html')) continue;
          }
          for (const delegate of ['GPU', 'CPU']) {
            try {
              return await vision.FaceLandmarker.createFromOptions(fileset, {
                baseOptions: { modelAssetPath: url, delegate },
                runningMode: 'IMAGE',
                numFaces: 2
              });
            } catch {}
          }
        } catch (e) { console.warn('[skin] model load failed:', url, e?.message || e); }
      }
    } catch (e) { console.warn('[skin] MediaPipe unavailable, using fallback detector', e?.message || e); }
    return null;
  })();
  return landmarkerPromise;
}

// ---------- helpers ----------
const clamp01 = v => Math.max(0, Math.min(1, v));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (p, q, t) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const mid = (p, q) => lerp(p, q, 0.5);
const soft = (x, k) => 1 - Math.exp(-Math.max(0, x) / k); // 0→1 saturating curve

export function toCanvas(source, maxDim = 1600) {
  const w = source.videoWidth || source.naturalWidth || source.width;
  const h = source.videoHeight || source.naturalHeight || source.height;
  const s = Math.min(1, maxDim / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * s); c.height = Math.round(h * s);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, c.width, c.height);
  return c;
}

// sRGB → linear lookup
const LIN = new Float32Array(256);
for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
const fLab = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

function toLab(img) {
  const n = img.width * img.height, d = img.data;
  const L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n), C = new Float32Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const r = LIN[d[j]], g = LIN[d[j + 1]], b = LIN[d[j + 2]];
    const x = fLab((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047);
    const y = fLab(r * 0.2126 + g * 0.7152 + b * 0.0722);
    const z = fLab((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
    L[i] = 116 * y - 16; A[i] = 500 * (x - y); B[i] = 200 * (y - z);
    C[i] = Math.hypot(A[i], B[i]);
  }
  return { L, A, B, C };
}

// separable running-sum box blur, applied `passes` times (≈ gaussian)
function boxBlur(src, w, h, r, passes = 2) {
  if (r < 1) return src.slice();
  let a = src.slice(), b = new Float32Array(src.length);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) {
      const row = y * w; let acc = 0;
      for (let x = -r; x <= r; x++) acc += a[row + clamp(x, 0, w - 1)];
      for (let x = 0; x < w; x++) {
        b[row + x] = acc / (2 * r + 1);
        acc += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += b[clamp(y, 0, h - 1) * w + x];
      for (let y = 0; y < h; y++) {
        a[y * w + x] = acc / (2 * r + 1);
        acc += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x];
      }
    }
  }
  return a;
}

function median(arr) {
  if (!arr.length) return NaN;
  const s = Float32Array.from(arr).sort();
  return s[s.length >> 1];
}
function robustSd(arr, med) {
  if (!arr.length) return 0;
  const dev = new Float32Array(arr.length);
  for (let i = 0; i < arr.length; i++) dev[i] = Math.abs(arr[i] - med);
  return median(dev) * 1.4826;
}

// ---------- face anchors ----------
// MediaPipe canonical face mesh indices (image-left = subject's right side)
const IDX = {
  top: 10, chin: 152, left: 234, right: 454,
  eyeLo: 33, eyeLi: 133, eyeRo: 263, eyeRi: 362,
  lidL: 145, lidR: 374, browMid: 9, bridge: 168, noseTip: 1,
  mouthL: 61, mouthR: 291, lowerLip: 17, cheekL: 50, cheekR: 280
};

function anchorsFromLandmarks(pts) {
  const a = {};
  for (const [k, i] of Object.entries(IDX)) a[k] = pts[i];
  a.eyeL = mid(a.eyeLo, a.eyeLi); a.eyeR = mid(a.eyeRo, a.eyeRi);
  return a;
}

function anchorsFromBox(x0, y0, w, h) {
  const P = (fx, fy) => ({ x: x0 + fx * w, y: y0 + fy * h });
  const a = {
    top: P(0.5, 0.03), chin: P(0.5, 0.99), left: P(0.02, 0.55), right: P(0.98, 0.55),
    eyeLo: P(0.2, 0.42), eyeLi: P(0.4, 0.42), eyeRo: P(0.8, 0.42), eyeRi: P(0.6, 0.42),
    lidL: P(0.3, 0.46), lidR: P(0.7, 0.46), browMid: P(0.5, 0.34), bridge: P(0.5, 0.44), noseTip: P(0.5, 0.63),
    mouthL: P(0.36, 0.79), mouthR: P(0.64, 0.79), lowerLip: P(0.5, 0.85), cheekL: P(0.29, 0.63), cheekR: P(0.71, 0.63)
  };
  a.eyeL = mid(a.eyeLo, a.eyeLi); a.eyeR = mid(a.eyeRo, a.eyeRi);
  return a;
}

// skin-colour face finder used when the landmark model can't load
function fallbackFace(canvas) {
  const s = Math.min(1, 200 / Math.max(canvas.width, canvas.height));
  const w = Math.round(canvas.width * s), h = Math.round(canvas.height * s);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(canvas, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  const mask = new Uint8Array(w * h);
  for (let i = 0, j = 0; i < w * h; i++, j += 4) {
    const r = d[j], g = d[j + 1], b = d[j + 2];
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    const yy = 0.299 * r + 0.587 * g + 0.114 * b;
    mask[i] = (cb > 77 && cb < 130 && cr > 132 && cr < 175 && yy > 35) ? 1 : 0;
  }
  // largest centre-weighted component
  const lab = new Int32Array(w * h).fill(-1);
  let best = null;
  for (let i = 0; i < w * h; i++) {
    if (!mask[i] || lab[i] >= 0) continue;
    const stack = [i]; lab[i] = i;
    let n = 0, x0 = w, y0 = h, x1 = 0, y1 = 0, sx = 0, sy = 0;
    while (stack.length) {
      const p = stack.pop(); const x = p % w, y = (p / w) | 0;
      n++; sx += x; sy += y;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const q of [p - 1, p + 1, p - w, p + w]) {
        if (q < 0 || q >= w * h) continue;
        if ((q % w === 0 && p % w === w - 1) || (p % w === 0 && q % w === w - 1)) continue;
        if (mask[q] && lab[q] < 0) { lab[q] = i; stack.push(q); }
      }
    }
    const cx = sx / n / w - 0.5, cy = sy / n / h - 0.5;
    const score = n * (1 - Math.min(0.8, Math.hypot(cx, cy)));
    if (!best || score > best.score) best = { score, n, x0, y0, x1, y1 };
  }
  if (!best || best.n < w * h * 0.04) return null;
  let bw = best.x1 - best.x0 + 1, bh = best.y1 - best.y0 + 1;
  bh = Math.min(bh, bw * 1.4); // trim neck
  return anchorsFromBox(best.x0 / s, best.y0 / s, bw / s, bh / s);
}

// ---------- normalisation ----------
function normalise(src, a) {
  const roll = Math.atan2(a.eyeR.y - a.eyeL.y, a.eyeR.x - a.eyeL.x);
  const faceW = dist(a.left, a.right);
  const faceH = dist(a.top, a.chin);
  const s = FACE_W / faceW;
  const W = Math.round(FACE_W * 1.25);
  const H = Math.round(faceH * s * 1.3);
  const c = { x: (a.left.x + a.right.x) / 2, y: (a.top.y + a.chin.y) / 2 };
  const cos = Math.cos(-roll), sin = Math.sin(-roll);
  const T = p => {
    const dx = (p.x - c.x) * s, dy = (p.y - c.y) * s;
    return { x: dx * cos - dy * sin + W / 2, y: dx * sin + dy * cos + H / 2 };
  };
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2, H / 2); ctx.rotate(-roll); ctx.scale(s, s); ctx.translate(-c.x, -c.y);
  ctx.drawImage(src, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const na = {};
  for (const [k, p] of Object.entries(a)) na[k] = T(p);
  return { canvas: cv, ctx, W, H, anchors: na, T, roll, faceWsrc: faceW, scale: s };
}

// ---------- zones ----------
function buildZones(a) {
  const F = FACE_W;
  const out = (p, q, t) => lerp(p, q, t);
  return [
    { id: 1, name: 'forehead', c: lerp(a.browMid, a.top, 0.48), rx: 0.21 * F, ry: Math.max(14, 0.32 * dist(a.browMid, a.top)) },
    { id: 2, name: 'nose', c: lerp(a.bridge, a.noseTip, 0.55), rx: 0.05 * F, ry: 0.38 * dist(a.bridge, a.noseTip) },
    { id: 3, name: 'cheekL', c: { ...out(a.cheekL, a.left, 0.18), y: a.cheekL.y + 0.015 * F }, rx: 0.1 * F, ry: 0.085 * F },
    { id: 4, name: 'cheekR', c: { ...out(a.cheekR, a.right, 0.18), y: a.cheekR.y + 0.015 * F }, rx: 0.1 * F, ry: 0.085 * F },
    { id: 5, name: 'chin', c: lerp(a.lowerLip, a.chin, 0.55), rx: 0.1 * F, ry: 0.3 * dist(a.lowerLip, a.chin) },
    { id: 6, name: 'underEyeL', c: { x: a.lidL.x, y: a.lidL.y + 0.05 * F }, rx: 0.07 * F, ry: 0.026 * F },
    { id: 7, name: 'underEyeR', c: { x: a.lidR.x, y: a.lidR.y + 0.05 * F }, rx: 0.07 * F, ry: 0.026 * F }
  ];
}

function buildExclusions(a) {
  const F = FACE_W;
  return [
    { c: a.eyeL, rx: 0.12 * F, ry: 0.055 * F },
    { c: a.eyeR, rx: 0.12 * F, ry: 0.055 * F },
    { c: mid(a.mouthL, a.mouthR), rx: 0.6 * dist(a.mouthL, a.mouthR), ry: 0.07 * F },
    { c: { x: a.noseTip.x, y: a.noseTip.y + 0.035 * F }, rx: 0.085 * F, ry: 0.035 * F }
  ];
}

const inEllipse = (x, y, e) => ((x - e.c.x) / e.rx) ** 2 + ((y - e.c.y) / e.ry) ** 2 <= 1;

// ---------- main analysis ----------
export async function analyzeSkin(source, { survey = {} } = {}) {
  const src = toCanvas(source, 1600);
  const issues = [];
  let penalty = 0;
  let method = 'landmarks';
  let anchors = null;
  let mesh = null;

  const lm = await loadLandmarker();
  if (lm) {
    let res;
    try { res = lm.detect(src); } catch (e) { res = null; }
    const faces = res?.faceLandmarks || [];
    if (!faces.length) {
      return { ok: false, code: 'no_face', message: 'We couldn’t find a face. Use a clear, front-facing photo in good light.' };
    }
    if (faces.length > 1) {
      const area = f => { const xs = f.map(p => p.x), ys = f.map(p => p.y); return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)); };
      faces.sort((p, q) => area(q) - area(p));
      if (area(faces[1]) > area(faces[0]) * 0.5) {
        return { ok: false, code: 'multi_face', message: 'There’s more than one face in this photo. Take one of just you.' };
      }
    }
    const pts = faces[0].map(p => ({ x: p.x * src.width, y: p.y * src.height }));
    anchors = anchorsFromLandmarks(pts);
    mesh = pts;
  } else {
    method = 'fallback';
    anchors = fallbackFace(src);
    if (!anchors) return { ok: false, code: 'no_face', message: 'We couldn’t find a face. Use a clear, front-facing photo in good light.' };
    issues.push({ level: 'info', msg: 'Precise face mapping couldn’t load on this device, so results are approximate.' });
    penalty += 0.25;
  }

  // pose & size checks
  const eyeDist = dist(anchors.eyeL, anchors.eyeR);
  const yaw = (anchors.noseTip.x - mid(anchors.eyeLo, anchors.eyeRo).x) / eyeDist;
  if (method === 'landmarks') {
    if (Math.abs(yaw) > 0.3) return { ok: false, code: 'angle', message: 'Your face is turned too far to the side. Look straight at the camera.' };
    if (Math.abs(yaw) > 0.13) { issues.push({ level: 'warn', msg: 'Face the camera straight on for a more accurate score.' }); penalty += 0.12; }
  }
  const faceWsrc = dist(anchors.left, anchors.right);
  if (faceWsrc < 160) return { ok: false, code: 'small', message: 'Your face is too small in the photo. Move closer or crop the photo.' };
  if (faceWsrc < 320) { issues.push({ level: 'warn', msg: 'Move closer to the camera so we can see skin detail.' }); penalty += 0.12; }

  // normalise
  const N = normalise(src, anchors);
  const { W, H, ctx } = N;
  const a = N.anchors;
  const img = ctx.getImageData(0, 0, W, H);
  const { L, A, B, C } = toLab(img);
  const n = W * H;

  // zone map
  const zones = buildZones(a);
  const excl = buildExclusions(a);
  const zone = new Uint8Array(n);
  for (const z of zones) {
    const x0 = Math.max(0, Math.floor(z.c.x - z.rx)), x1 = Math.min(W - 1, Math.ceil(z.c.x + z.rx));
    const y0 = Math.max(0, Math.floor(z.c.y - z.ry)), y1 = Math.min(H - 1, Math.ceil(z.c.y + z.ry));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!inEllipse(x, y, z)) continue;
      if (excl.some(e => inEllipse(x, y, e))) continue;
      zone[y * W + x] = z.id;
    }
  }

  // per-zone skin filter (drops hair, brows, glasses frames, deep shadow)
  const skin = new Uint8Array(n);
  const zoneStats = {};
  let clipped = 0, zoned = 0;
  for (const z of zones) {
    const Ls = [], As = [], Bs = [];
    for (let i = 0; i < n; i++) if (zone[i] === z.id) { Ls.push(L[i]); As.push(A[i]); Bs.push(B[i]); }
    const mL = median(Ls), mA = median(As), mB = median(Bs);
    let count = 0;
    for (let i = 0; i < n; i++) {
      if (zone[i] !== z.id) continue;
      zoned++;
      if (L[i] > 97) clipped++;
      if (Math.abs(A[i] - mA) < 16 && Math.abs(B[i] - mB) < 18 && L[i] > mL * 0.45 && L[i] < mL + 45) { skin[i] = 1; count++; }
    }
    zoneStats[z.name] = { mL, mA, mB, count, total: Ls.length };
  }

  const MAIN = new Set([1, 2, 3, 4, 5]);
  const mainL = [], mainA = [], mainC = [];
  for (let i = 0; i < n; i++) if (skin[i] && MAIN.has(zone[i])) { mainL.push(L[i]); mainA.push(A[i]); mainC.push(C[i]); }
  if (mainL.length < 1500) {
    return { ok: false, code: 'no_skin', message: 'We can’t see enough skin. Remove glasses or hair from your face and try again in brighter light.' };
  }
  const medL = median(mainL), sdL = robustSd(mainL, medL);
  const medA = median(mainA), sdA = Math.max(1.5, robustSd(mainA, medA));
  const medC = median(mainC);
  const medB = median((() => { const o = []; for (let i = 0; i < n; i++) if (skin[i] && MAIN.has(zone[i])) o.push(B[i]); return o; })());

  // ---- photo quality ----
  if (medL < 28) { issues.push({ level: 'warn', msg: 'The photo is quite dark. Face a window or turn on more light.' }); penalty += 0.18; }
  if (medL > 88) { issues.push({ level: 'warn', msg: 'The photo is overexposed. Step back from direct light.' }); penalty += 0.15; }
  const clipFrac = clipped / Math.max(1, zoned);
  if (clipFrac > 0.05) { issues.push({ level: 'warn', msg: 'Strong glare on your skin. Avoid direct flash or overhead spotlights.' }); penalty += 0.12; }
  const cl = zoneStats.cheekL, cr = zoneStats.cheekR;
  if (cl.count > 200 && cr.count > 200 && Math.abs(cl.mL - cr.mL) / medL > 0.16) {
    issues.push({ level: 'warn', msg: 'One side of your face is in shadow. Face the light evenly.' }); penalty += 0.1;
  }
  const hue = Math.atan2(medB, medA) * 180 / Math.PI;
  if (hue < 22 || hue > 88) { issues.push({ level: 'warn', msg: 'The light colour looks unusual. Daylight gives the truest result.' }); penalty += 0.1; }

  // sharpness: Laplacian variance around the eyes (always has edges)
  let lapSum = 0, lapSq = 0, lapN = 0;
  for (const e of [a.eyeL, a.eyeR]) {
    const r = Math.round(0.09 * FACE_W);
    for (let y = Math.max(1, Math.round(e.y - r / 2)); y < Math.min(H - 1, e.y + r / 2); y++)
      for (let x = Math.max(1, Math.round(e.x - r)); x < Math.min(W - 1, e.x + r); x++) {
        const i = y * W + x;
        const lap = 4 * L[i] - L[i - 1] - L[i + 1] - L[i - W] - L[i + W];
        lapSum += lap; lapSq += lap * lap; lapN++;
      }
  }
  const sharp = lapN ? lapSq / lapN - (lapSum / lapN) ** 2 : 0;
  if (sharp < 6) { issues.push({ level: 'warn', msg: 'The photo looks blurry. Hold still or wipe the lens.' }); penalty += 0.2; }

  const zMed = {}; zones.forEach(z => zMed[z.id] = zoneStats[z.name].mL);

  // ---- OIL / SHINE (desaturated highlights above the zone's own brightness) ----
  // Detected first so highlights can be removed before measuring tone, spots and texture.
  const spec = new Uint8Array(n);
  const shinePts = [];
  let shT = 0, nT = 0, shC = 0, nC = 0;
  const specDelta = Math.max(7, 1.6 * sdL);
  for (let i = 0; i < n; i++) {
    const z = zone[i];
    if (!z || z > 5) continue;
    const isSpec = L[i] > zMed[z] + specDelta && L[i] > medL + specDelta * 0.6 && C[i] < medC * 0.85;
    if (!(skin[i] || isSpec)) continue;
    const tz = z === 1 || z === 2 || z === 5;
    if (tz) { nT++; if (isSpec) shT++; } else { nC++; if (isSpec) shC++; }
    if (isSpec) { spec[i] = 1; skin[i] = 1; if (i % 3 === 0) shinePts.push([i % W, (i / W) | 0]); }
  }
  const shineT = shT / Math.max(1, nT), shineC = shC / Math.max(1, nC);
  const oilIdx = 0.65 * shineT + 0.35 * shineC;
  const oil = 100 - 75 * soft(oilIdx, 0.07);

  // ---- shared filtered planes: non-skin and highlights replaced with the zone median ----
  const Lf = new Float32Array(n);
  for (let i = 0; i < n; i++) Lf[i] = (skin[i] && !spec[i]) ? L[i] : (zone[i] ? zMed[zone[i]] : medL);
  const rBig = Math.round(0.022 * FACE_W);
  const Lbig = boxBlur(Lf, W, H, rBig, 2);
  const Lb1 = boxBlur(Lf, W, H, 1, 1);
  const Lb4 = boxBlur(Lf, W, H, 4, 2);
  const ok = i => skin[i] && !spec[i];

  // ---- REDNESS (cheeks/nose/chin vs. non-highlight forehead & chin reference) ----
  const refList = [];
  for (let i = 0; i < n; i++) if (ok(i) && (zone[i] === 1 || zone[i] === 5) && L[i] <= zMed[zone[i]] + sdL) refList.push(A[i]);
  const refA = refList.length > 300 ? median(refList) : medA;
  let aSum = 0, aN = 0, hot = 0;
  const redPts = [];
  const hotThresh = medA + Math.max(4, 2 * sdA);
  for (let i = 0; i < n; i++) {
    if (!ok(i)) continue;
    const z = zone[i];
    if (z === 2 || z === 3 || z === 4 || z === 5) {
      aSum += A[i]; aN++;
      if (A[i] > hotThresh) { hot++; if (i % 2 === 0) redPts.push([i % W, (i / W) | 0]); }
    } else if (z === 1 && A[i] > hotThresh) { hot++; aN++; }
  }
  const relRed = aN ? aSum / aN - refA : 0;
  const hotFrac = hot / Math.max(1, aN);
  const redIdx = Math.max(0, relRed) + 25 * hotFrac;
  const redness = 100 - 70 * soft(redIdx, 6);

  // ---- SPOTS (local dark blobs, relative contrast → fair on every skin tone) ----
  const spotMask = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const z = zone[i];
    if (!ok(i) || !(z === 1 || z === 3 || z === 4 || z === 5)) continue;
    const d = (Lbig[i] - L[i]) / Math.max(1, Lbig[i]);
    if (d > 0.08 && d < 0.6) spotMask[i] = 1;
  }
  const spotZoneArea = [1, 3, 4, 5].reduce((s, id) => s + zoneStats[zones[id - 1].name].count, 0);
  const seen = new Uint8Array(n);
  const spots = [];
  const maxArea = 0.004 * FACE_W * FACE_W;
  let spotArea = 0;
  for (let i = 0; i < n; i++) {
    if (!spotMask[i] || seen[i]) continue;
    const stack = [i]; seen[i] = 1;
    let cnt = 0, sx = 0, sy = 0, touchesEdge = false;
    while (stack.length) {
      const p = stack.pop(); const x = p % W, y = (p / W) | 0;
      cnt++; sx += x; sy += y;
      for (const q of [p - 1, p + 1, p - W, p + W]) {
        if (q < 0 || q >= n) continue;
        if (!zone[q]) touchesEdge = true;
        if (spotMask[q] && !seen[q]) { seen[q] = 1; stack.push(q); }
      }
    }
    if (cnt >= 6 && cnt <= maxArea && !(touchesEdge && cnt > 40)) {
      spots.push({ x: sx / cnt, y: sy / cnt, r: Math.max(3, Math.sqrt(cnt / Math.PI) + 2) });
      spotArea += cnt;
    }
  }
  const spotFrac = spotArea / Math.max(1, spotZoneArea);
  const spotsScore = 100 - 50 * soft(spotFrac, 0.015) - 20 * soft(spots.length, 25);

  // ---- TEXTURE (band-pass energy, contrast-normalised) ----
  // Normalised by a blend of relative and absolute brightness, and with the sensor-noise floor
  // (estimated from pixel-level differences) subtracted, so darker skin isn't scored rougher.
  let tSum = 0, tSq = 0, tN = 0, fSum = 0, fSq = 0;
  const cell = 16, cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
  const cellE = new Float32Array(cols * rows), cellN = new Uint16Array(cols * rows);
  for (let i = 0; i < n; i++) {
    const z = zone[i];
    if (!ok(i) || !z || z > 5) continue;
    const norm = Math.max(1, 0.6 * Lb4[i] + 20) / 100;
    const v = (Lb1[i] - Lb4[i]) / norm;
    const f = (L[i] - Lb1[i]) / norm;
    tSum += v; tSq += v * v; fSum += f; fSq += f * f; tN++;
    const ci = ((((i / W) | 0) / cell) | 0) * cols + (((i % W) / cell) | 0);
    cellE[ci] += Math.abs(v); cellN[ci]++;
  }
  const bandVar = tN ? tSq / tN - (tSum / tN) ** 2 : 0;
  const fineVar = tN ? fSq / tN - (fSum / tN) ** 2 : 0;
  let tex = Math.sqrt(Math.max(0, bandVar - fineVar / 8));
  if (faceWsrc < FACE_W) tex *= Math.pow(FACE_W / faceWsrc, 0.35); // upscaled photos lose fine detail
  const texture = 100 - 65 * clamp01((tex - 0.9) / 2.6);
  const texCells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const k = r * cols + c; if (cellN[k] > cell * cell * 0.5) texCells.push([c * cell, r * cell, cellE[k] / cellN[k]]);
  }
  if (tex < 0.45 && spots.length < 2) {
    issues.push({ level: 'warn', msg: 'Your skin looks unusually smooth. Turn off beauty filters and remove makeup for a true score.' });
    penalty += 0.2;
  }

  // ---- EVENNESS (mottling after removing the lighting gradient) ----
  let sxx = 0, sxy = 0, sx = 0, syy = 0, sy = 0, sl = 0, sxl = 0, syl = 0, m = 0;
  for (let i = 0; i < n; i++) {
    const z = zone[i];
    if (!ok(i) || !(z === 1 || z === 3 || z === 4 || z === 5)) continue;
    const x = (i % W) / W, y = ((i / W) | 0) / H, l = Lbig[i];
    sxx += x * x; sxy += x * y; sx += x; syy += y * y; sy += y; sl += l; sxl += x * l; syl += y * l; m++;
  }
  // solve 3x3 normal equations for plane l = p*x + q*y + r
  const M = [[sxx, sxy, sx], [sxy, syy, sy], [sx, sy, m]], V = [sxl, syl, sl];
  const det3 = k => k[0][0] * (k[1][1] * k[2][2] - k[1][2] * k[2][1]) - k[0][1] * (k[1][0] * k[2][2] - k[1][2] * k[2][0]) + k[0][2] * (k[1][0] * k[2][1] - k[1][1] * k[2][0]);
  const D = det3(M);
  let pl = [0, 0, medL];
  if (Math.abs(D) > 1e-9) pl = [0, 1, 2].map(c => det3(M.map((row, r) => row.map((v, j) => (j === c ? V[r] : v)))) / D);
  let rS = 0, rSq = 0, rN = 0;
  for (let i = 0; i < n; i++) {
    const z = zone[i];
    if (!ok(i) || !(z === 1 || z === 3 || z === 4 || z === 5)) continue;
    const res = Lbig[i] - (pl[0] * (i % W) / W + pl[1] * ((i / W) | 0) / H + pl[2]);
    rS += res; rSq += res * res; rN++;
  }
  const mott = rN ? Math.sqrt(Math.max(0, rSq / rN - (rS / rN) ** 2)) / medL * 100 : 0;
  const evenness = 100 - 60 * clamp01((mott - 1.5) / 6);

  // ---- DARK CIRCLES ----
  let darkCircles = null, dc = null;
  const ue = [], ck = [];
  for (let i = 0; i < n; i++) {
    if (!ok(i)) continue;
    if (zone[i] === 6 || zone[i] === 7) ue.push(L[i]);
    else if (zone[i] === 3 || zone[i] === 4) ck.push(L[i]);
  }
  if (ue.length > 150 && ck.length > 300) {
    const uL = median(ue), cL = median(ck);
    dc = (cL - uL) / cL;
    darkCircles = 100 - 60 * clamp01((dc - 0.05) / 0.15);
  }

  // ---- HYDRATION (estimate from texture + shine, refined by the skin survey) ----
  let hydration = 86 - 26 * clamp01((tex - 1.1) / 2.5) - (shineT < 0.008 ? 7 : 0);
  if (survey.feel === 'tight') hydration -= 14;
  else if (survey.feel === 'flaky') hydration -= 18;
  else if (survey.feel === 'oily') hydration += 4;
  if (Number(survey.acHours) >= 8) hydration -= 6;
  hydration = clamp(hydration, 30, 96);

  const scores = {
    oil: Math.round(oil), hydration: Math.round(hydration), redness: Math.round(redness),
    spots: Math.round(spotsScore), texture: Math.round(texture), evenness: Math.round(evenness),
    darkCircles: darkCircles == null ? null : Math.round(darkCircles)
  };
  const confidence = clamp(1 - penalty, 0.3, 1);

  // skin type
  let skinType = 'normal';
  if (oilIdx > 0.06 || survey.feel === 'oily') skinType = shineC < shineT * 0.45 ? 'combination' : 'oily';
  else if (shineT > 0.035 && shineC < 0.015) skinType = 'combination';
  else if (scores.hydration < 62 || survey.feel === 'tight' || survey.feel === 'flaky') skinType = 'dry';
  const sensitive = scores.redness < 62 || survey.sensitive === 'yes';

  const thumb = (() => {
    const t = document.createElement('canvas'); const s = 220 / W;
    t.width = 220; t.height = Math.round(H * s);
    t.getContext('2d').drawImage(N.canvas, 0, 0, t.width, t.height);
    return t.toDataURL('image/jpeg', 0.8);
  })();

  return {
    ok: true, method, confidence, issues,
    scores, overall: overallScore(scores),
    skinType, sensitive,
    raw: {
      shineT: +shineT.toFixed(4), shineC: +shineC.toFixed(4), relRed: +relRed.toFixed(2), hotFrac: +hotFrac.toFixed(4),
      spotCount: spots.length, spotFrac: +spotFrac.toFixed(4), texture: +tex.toFixed(3), mottling: +mott.toFixed(3),
      darkCircleRatio: dc == null ? null : +dc.toFixed(3), sharpness: +sharp.toFixed(1), medL: +medL.toFixed(1), yaw: +yaw.toFixed(3)
    },
    crop: N.canvas,
    thumb,
    overlays: {
      shine: shinePts, red: redPts, spots, texCells,
      zones: zones.map(z => ({ name: z.name, x: z.c.x, y: z.c.y, rx: z.rx, ry: z.ry })),
      mesh: mesh ? mesh.map(p => { const q = N.T(p); return [q.x, q.y]; }) : null
    }
  };
}

export const WEIGHTS = { oil: 0.14, hydration: 0.14, redness: 0.14, spots: 0.18, texture: 0.16, evenness: 0.14, darkCircles: 0.10 };

export function overallScore(scores) {
  let s = 0, w = 0;
  for (const [k, wt] of Object.entries(WEIGHTS)) if (scores[k] != null) { s += scores[k] * wt; w += wt; }
  return Math.round(s / w);
}

// blend with the AI second opinion (when enabled)
export function blendScores(cv, ai, confidence) {
  if (!ai) return cv;
  const wCv = confidence >= 0.75 ? 0.55 : 0.4;
  const out = {};
  for (const k of Object.keys(WEIGHTS)) {
    const c = cv[k], x = ai[k];
    out[k] = c == null ? (x ?? null) : x == null ? c : Math.round(c * wCv + x * (1 - wCv));
  }
  return out;
}

// ---------- live camera helpers ----------
export function frameSharpness(video) {
  const c = document.createElement('canvas'); const w = 240;
  const h = Math.round(w * (video.videoHeight / video.videoWidth || 0.75));
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(video, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  let s = 0, s2 = 0, k = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const g = i => d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
    const i = y * w + x;
    const lap = 4 * g(i) - g(i - 1) - g(i + 1) - g(i - w) - g(i + w);
    s += lap; s2 += lap * lap; k++;
  }
  return s2 / k - (s / k) ** 2;
}

// fast guidance + live 478-point AR telemetry while the camera is live
const FACE_OVAL_IDX = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
const KEY_MESH_IDX = [10,152,234,454,33,133,263,362,145,374,9,168,1,61,291,17,50,280,105,334,70,300,197,5,4,195,94,326,97,205,425,123,352,147,376,207,427];
let _liveCv = null, _liveCtx = null;

export async function liveCheck(video) {
  const lm = await loadLandmarker();
  const w = 320, h = Math.round(w * (video.videoHeight / video.videoWidth || 0.75));
  if (!_liveCv || _liveCv.width !== w || _liveCv.height !== h) {
    _liveCv = document.createElement('canvas'); _liveCv.width = w; _liveCv.height = h;
    _liveCtx = _liveCv.getContext('2d', { willReadFrequently: true });
  }
  _liveCtx.drawImage(video, 0, 0, w, h);

  // Measure center lighting & fast Laplacian sharpness
  const rw = Math.round(w * 0.4), rh = Math.round(h * 0.5);
  const d = _liveCtx.getImageData(Math.round(w * 0.3), Math.round(h * 0.25), rw, rh).data;
  let lum = 0, lapSum = 0, lapSq = 0, lapN = 0;
  const gAt = (x, y) => { const idx = (y * rw + x) * 4; return d[idx] * 0.3 + d[idx + 1] * 0.59 + d[idx + 2] * 0.11; };
  for (let i = 0; i < d.length; i += 4) lum += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
  lum /= d.length / 4;
  for (let y = 2; y < rh - 2; y += 3) for (let x = 2; x < rw - 2; x += 3) {
    const lap = 4 * gAt(x, y) - gAt(x - 1, y) - gAt(x + 1, y) - gAt(x, y - 1) - gAt(x, y + 1);
    lapSum += lap; lapSq += lap * lap; lapN++;
  }
  const sharpVal = lapN ? lapSq / lapN - (lapSum / lapN) ** 2 : 100;
  const lightState = lum <= 68 ? 'low' : lum >= 220 ? 'high' : 'ok';
  const sharpState = sharpVal >= 22 ? 'ok' : 'blur';

  const hint = {
    ready: false,
    light: lightState === 'ok',
    msg: '',
    checks: { light: lightState, distance: 'pending', pose: 'pending', sharp: sharpState },
    oval: null,
    points: null,
    zones: null,
    box: null
  };

  if (lightState === 'low') { hint.msg = 'More light, please — face a window'; }
  else if (lightState === 'high') { hint.msg = 'Too bright — step out of direct glare'; }

  if (!lm) {
    hint.checks.distance = 'ok'; hint.checks.pose = 'ok';
    hint.ready = lightState === 'ok';
    hint.msg = hint.msg || 'Centre your face in the frame';
    return hint;
  }

  let res; try { res = lm.detect(_liveCv); } catch { res = null; }
  const f = res?.faceLandmarks?.[0];
  if (!f) {
    hint.checks.distance = 'none'; hint.checks.pose = 'none';
    hint.msg = hint.msg || 'Position your face inside the oval';
    return hint;
  }

  // Extract normalized oval & landmark points for live AR overlay
  hint.oval = FACE_OVAL_IDX.map(i => [f[i].x, f[i].y]);
  hint.points = KEY_MESH_IDX.map(i => [f[i].x, f[i].y]);
  const a = anchorsFromLandmarks(f);
  hint.zones = [
    { name: 'Forehead', x: (a.browMid.x + a.top.x) / 2, y: (a.browMid.y + a.top.y) / 2 },
    { name: 'Left Cheek', x: a.cheekL.x, y: a.cheekL.y },
    { name: 'Right Cheek', x: a.cheekR.x, y: a.cheekR.y },
    { name: 'T-Zone', x: a.bridge.x, y: (a.bridge.y + a.noseTip.y) / 2 },
    { name: 'Chin', x: (a.lowerLip.x + a.chin.x) / 2, y: (a.lowerLip.y + a.chin.y) / 2 }
  ];

  const xs = f.map(p => p.x), ys = f.map(p => p.y);
  const fw = Math.max(...xs) - Math.min(...xs);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const eyeL = f[33], eyeR = f[263], nose = f[1];
  const eyeDx = Math.max(0.01, Math.abs(eyeR.x - eyeL.x));
  const yaw = (nose.x - (eyeL.x + eyeR.x) / 2) / eyeDx;
  const roll = Math.atan2(eyeR.y - eyeL.y, eyeR.x - eyeL.x) * (180 / Math.PI);

  const distOk = fw >= 0.30 && fw <= 0.76 && Math.abs(cx - 0.5) <= 0.14 && Math.abs(cy - 0.5) <= 0.16;
  const poseOk = Math.abs(yaw) <= 0.13 && Math.abs(roll) <= 10;
  hint.checks.distance = fw < 0.30 ? 'far' : fw > 0.76 ? 'close' : distOk ? 'ok' : 'center';
  hint.checks.pose = poseOk ? 'ok' : Math.abs(roll) > 10 ? 'tilt' : 'turn';
  hint.box = { cx, cy, fw, yaw, roll };

  if (lightState !== 'ok') return hint;
  if (fw < 0.30) hint.msg = 'Move a little closer';
  else if (fw > 0.76) hint.msg = 'Step back slightly';
  else if (!distOk) hint.msg = 'Centre your face inside the oval';
  else if (Math.abs(roll) > 10) hint.msg = 'Keep your head level';
  else if (Math.abs(yaw) > 0.13) hint.msg = 'Look straight at the camera';
  else if (sharpState !== 'ok') hint.msg = 'Hold steady for crisp focus';
  else { hint.ready = true; hint.msg = 'Aligned · Hold steady…'; }
  return hint;
}
