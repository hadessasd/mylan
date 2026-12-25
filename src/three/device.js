import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// The device stands on the y axis, front face towards +z.
// Pocket slab: wide and thin, so it lies flat in a thobe pocket.
const H = 0.56; // half width
const D = 0.27; // half depth
const R = 0.2; // corner radius
const hpi = Math.PI / 2;
const F = H - R; // half width of the flat front
const WALL = 0.05;

const canvasTex = (w, h, draw, srgb = true) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
};

function roundRect(shape, x, y, w, h, rad) {
  // a hair under half the width, so arcs never share a point (that breaks triangulation)
  const r = Math.min(rad, w / 2 - 0.001, h / 2 - 0.001), q = Math.PI / 2;
  shape.absarc(x + w - r, y + r, r, -q, 0, false);
  shape.absarc(x + w - r, y + h - r, r, 0, q, false);
  shape.absarc(x + r, y + h - r, r, q, q * 2, false);
  shape.absarc(x + r, y + r, r, q * 2, q * 3, false);
  return shape;
}

/* Exact lofts: every normal is computed from the curve, so highlights stay clean at any zoom.
   outline() walks a rounded rectangle; loft() sweeps a profile [radius, height, normalOut, normalUp] round it. */
function outline(hw, hd, r, seg = 40) {
  const out = [], cx = hw - r, cz = hd - r;
  [[cx, cz, 0], [-cx, cz, 1], [-cx, -cz, 2], [cx, -cz, 3]].forEach(([x, z, q]) => {
    for (let i = 0; i <= seg; i++) { const t = (q + i / seg) * hpi; out.push([x, z, Math.cos(t), Math.sin(t)]); }
  });
  return out;
}
function loft(line, profile, closed = false) {
  const pos = [], nor = [], uv = [], idx = [], n = line.length, m = profile.length, len = [0], R0 = profile[0][0];
  for (let i = 1; i <= n; i++) { const a = line[i - 1], b = line[i % n]; len.push(len[i - 1] + Math.hypot(b[0] + b[2] * R0 - a[0] - a[2] * R0, b[1] + b[3] * R0 - a[1] - a[3] * R0)); } // texture runs evenly round the edge
  for (let j = 0; j < m; j++) for (let i = 0; i <= n; i++) {
    const [x, z, nx, nz] = line[i % n], [r, y, o, u] = profile[j];
    pos.push(x + nx * r, y, z + nz * r); nor.push(nx * o, u, nz * o); uv.push((len[i] / len[n]) * 4, y);
  }
  for (let j = 0; j < (closed ? m : m - 1); j++) for (let i = 0; i < n; i++) {
    const a = j * (n + 1) + i, b = a + 1, c = ((j + 1) % m) * (n + 1) + i, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
// Rounded slab standing on y = 0 with soft edges and an optional pill-shaped opening
function slab(hw, hd, r, height, bevel, material, hole = null) {
  const b = Math.min(bevel, height / 2 - 0.001), g = new THREE.Group(), prof = [], n = 12;
  for (let i = 0; i <= n; i++) { const t = (-1 + i / n) * hpi; prof.push([r - b + b * Math.cos(t), b + b * Math.sin(t), Math.cos(t), Math.sin(t)]); }
  for (let i = 0; i <= n; i++) { const t = (i / n) * hpi; prof.push([r - b + b * Math.cos(t), height - b + b * Math.sin(t), Math.cos(t), Math.sin(t)]); }
  g.add(new THREE.Mesh(loft(outline(hw, hd, r), prof), material));
  const cap = new THREE.Shape(outline(hw, hd, r).map(([x, z, nx, nz]) => new THREE.Vector2(x + nx * (r - b), z + nz * (r - b))));
  if (hole) {
    const [w, d] = hole, line = outline(w, d, d - 0.0005);
    cap.holes.push(new THREE.Path(line.map(([x, z, nx, nz]) => new THREE.Vector2(x + nx * d, z + nz * d))));
    g.add(new THREE.Mesh(loft(line, [[d, height, -1, 0], [d, 0, -1, 0]]), material));
  }
  const cg = new THREE.ShapeGeometry(cap);
  const top = new THREE.Mesh(cg, material); top.rotation.x = -hpi; top.position.y = height; g.add(top);
  const bottom = new THREE.Mesh(cg, material); bottom.rotation.x = hpi; g.add(bottom);
  return g;
}
// Polished trim: an oval bead swept round a pill shape, lying in the xz plane
function trim(hw, hd, out, up) {
  const rad = Math.min(hw, hd), prof = [], n = 28, k = 0.75;
  for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), l = Math.hypot(c / out, s / up); prof.push([rad + out * Math.sign(c) * Math.abs(c) ** k, up * Math.sign(s) * Math.abs(s) ** k, c / out / l, s / up / l]); }
  return loft(outline(hw, hd, rad - 0.0005, 64), prof, true);
}
// The same bead round a rounded rectangle
function frame(hw, hd, r, out, up) {
  const prof = [], n = 20; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; prof.push([r + out * Math.cos(t), up * Math.sin(t), Math.cos(t), Math.sin(t)]); }
  return loft(outline(hw, hd, r - 0.0005, 24), prof, true);
}
const put = (o, y) => { o.position.y = y; return o; };

// Creased normals, but large flat faces stay perfectly flat
function crease(geo, angle, axis) {
  const g = toCreasedNormals(geo, angle);
  const p = g.attributes.position, n = g.attributes.normal;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a);
    b.cross(c).normalize();
    if (Math.abs(b.dot(axis)) > 0.99) for (let k = 0; k < 3; k++) n.setXYZ(i + k, b.x, b.y, b.z);
  }
  return g;
}
const UP = new THREE.Vector3(0, 1, 0), OUT = new THREE.Vector3(0, 0, 1);

const mesh = (g, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  return o;
};

// mini: the 20K body, with a smaller screen
export function buildDevice({ mini = false } = {}) {
  const grain = canvasTex(256, 256, (c, w, h) => {
    const d = c.createImageData(w, h);
    for (let i = 0; i < d.data.length; i += 4) { const v = 110 + Math.random() * 36; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    c.putImageData(d, 0, 0);
  }, false);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(5, 5);

  const knurl = canvasTex(512, 128, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    const n = 8;
    for (let y = 0; y < h; y += n) for (let x = 0; x < w; x += n) {
      const g = c.createRadialGradient(x + n / 2, y + n / 2, 0, x + n / 2, y + n / 2, n * 0.62);
      g.addColorStop(0, '#fff'); g.addColorStop(1, '#000');
      c.fillStyle = g;
      c.beginPath(); c.moveTo(x + n / 2, y); c.lineTo(x + n, y + n / 2); c.lineTo(x + n / 2, y + n); c.lineTo(x, y + n / 2); c.fill();
    }
  }, false);
  knurl.wrapS = knurl.wrapT = THREE.RepeatWrapping; knurl.repeat.set(2, 1);

  const M = {
    shell: new THREE.MeshPhysicalMaterial({ color: '#131114', metalness: 0.62, roughness: 0.36, bumpMap: grain, bumpScale: 0.025, clearcoat: 1, clearcoatRoughness: 0.09 }),
    inner: new THREE.MeshStandardMaterial({ color: '#1b1a1c', metalness: 0.5, roughness: 0.6 }),
    brass: new THREE.MeshStandardMaterial({ color: '#DDB169', metalness: 1, roughness: 0.17 }),
    satin: new THREE.MeshStandardMaterial({ color: '#C99B4E', metalness: 1, roughness: 0.4 }),
    knurl: new THREE.MeshStandardMaterial({ color: '#D9AE62', metalness: 1, roughness: 0.28, bumpMap: knurl, bumpScale: 3 }),
    dark: new THREE.MeshStandardMaterial({ color: '#070707', metalness: 0.3, roughness: 0.7 }),
    coil: new THREE.MeshStandardMaterial({ color: '#4a1c0c', metalness: 0.5, roughness: 0.5, emissive: '#ff3300', emissiveIntensity: 1 }),
    coilLow: new THREE.MeshStandardMaterial({ color: '#6a4212', metalness: 0.6, roughness: 0.4, emissive: '#ff9a1c', emissiveIntensity: 0.4 }),
    hold: null,
    ceramic: new THREE.MeshPhysicalMaterial({ color: '#F4EEE2', roughness: 0.35, clearcoat: 0.5 }),
    copper: new THREE.MeshStandardMaterial({ color: '#D27A4A', metalness: 1, roughness: 0.25 }),
    blade: new THREE.MeshPhysicalMaterial({ color: '#2b2a2d', metalness: 0.6, roughness: 0.3, clearcoat: 0.6, side: THREE.DoubleSide }),
    chip: new THREE.MeshStandardMaterial({ color: '#0c0c0e', metalness: 0.2, roughness: 0.45 }),
    // glass adds reflections and nothing else, so what is behind it stays clear
    glass: new THREE.MeshPhysicalMaterial({ color: '#000', roughness: 0.02, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, clearcoat: 1, clearcoatRoughness: 0.01, depthWrite: false }),
    rubber: new THREE.MeshStandardMaterial({ color: '#141212', roughness: 0.82 }),
    red: new THREE.MeshStandardMaterial({ color: '#a8231c', roughness: 0.45 }),
    kapton: new THREE.MeshPhysicalMaterial({ color: '#c9780f', roughness: 0.25, transparent: true, opacity: 0.72, clearcoat: 0.8 }),
    steel: new THREE.MeshStandardMaterial({ color: '#b9b4ad', metalness: 1, roughness: 0.28 }),
    pane: new THREE.MeshPhysicalMaterial({ color: '#000', roughness: 0.03, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false }),
  };

  // fine milled ridges round the collar, like the edge of a coin
  const mill = canvasTex(1024, 8, (c, w, h) => { const d = c.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + 127 * Math.sin(((i / 4) % w) / w * Math.PI * 2 * 64); d.data.set([v, v, v, 255], i); } c.putImageData(d, 0, 0); }, false);
  mill.wrapS = mill.wrapT = THREE.RepeatWrapping;
  M.milled = new THREE.MeshStandardMaterial({ color: '#DDB169', metalness: 1, roughness: 0.2, bumpMap: mill, bumpScale: 0.6 });

  M.oil = new THREE.ShaderMaterial({
    uniforms: { uOil: { value: new THREE.Color('#C26A12') }, uTime: { value: 0 }, uHeat: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ vP=position; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uOil; uniform float uTime,uHeat; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        float f=clamp(dot(normalize(vN),normalize(vV)),0.,1.);
        vec3 deep=uOil*uOil*.55; vec3 bright=min(uOil*1.25+.01,vec3(1.));
        vec3 c=mix(deep*.55,uOil*.92,smoothstep(.02,.72,f));
        c=mix(c,bright,smoothstep(.6,1.,f)*(.5+.5*smoothstep(-.2,.2,vP.y)));
        // light bent through round glass: a soft bright band on the far side, a thin one by the edge
        float s=normalize(vN).x; c+=bright*(.34*exp(-pow((s-.52)/.13,2.))+.22*exp(-pow((s+.78)/.05,2.)));
        c*=.86+.14*smoothstep(-.19,-.1,vP.y);
        float swirl=sin(vP.y*9.+sin(vP.x*7.+uTime*.5)*1.6+uTime*.35)*.5+.5;
        c+=uOil*.16*swirl*f;
        c+=vec3(1.,.32,.04)*uHeat*smoothstep(-.15,.32,vP.y);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });

  M.hold = M.oil.clone(); M.hold.uniforms.uOil.value.set('#e6cfc4'); // flower water

  const root = new THREE.Group();
  const part = (name) => { const g = new THREE.Group(); g.name = name; root.add(g); return g; };
  const P = { crown: part('crown'), core: part('core'), disc: part('disc'), pod: part('pod'), board: part('board'), battery: part('battery'), fan: part('fan'), base: part('base'), front: part('front'), back: part('back') };

  /* ---- shell back: everything except the flat front ---- */
  const Y0 = -1.15, Y1 = 0.92, SH = Y1 - Y0;
  {
    const s = new THREE.Shape();
    const hp = Math.PI / 2, E = D - R;
    // shape y is -z, so the open front is at shape y = -D
    s.moveTo(F, -D);
    s.absarc(F, -E, R, -hp, 0, false);
    s.absarc(F, E, R, 0, hp, false);
    s.absarc(-F, E, R, hp, Math.PI, false);
    s.absarc(-F, -E, R, Math.PI, Math.PI * 1.5, false);
    const r = R - WALL;
    s.absarc(-F, -E, r, Math.PI * 1.5, Math.PI, true);
    s.absarc(-F, E, r, Math.PI, hp, true);
    s.absarc(F, E, r, hp, 0, true);
    s.absarc(F, -E, r, 0, -hp, true);
    const g = new THREE.ExtrudeGeometry(s, { depth: SH, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelOffset: -0.003, bevelSegments: 1, curveSegments: 28 });
    g.rotateX(-Math.PI / 2);
    P.back.add(mesh(crease(g, 0.5, UP), M.shell, 0, Y0, 0));
    for (const x of [-0.42, 0.42]) P.back.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, SH - 0.1, 12), M.satin, x, (Y0 + Y1) / 2, -0.15));
    for (const y of [-0.85, 0.02, 0.7]) P.back.add(mesh(new RoundedBoxGeometry(0.86, 0.04, 0.05, 3, 0.015), M.inner, 0, y, -0.19));
    // the puff button, under your thumb
    P.button = mesh(new RoundedBoxGeometry(0.06, 0.36, 0.15, 8, 0.028), M.brass, H + 0.004, 0.42, 0);
    P.back.add(P.button);
    for (let i = -3; i <= 3; i++) P.button.add(mesh(new RoundedBoxGeometry(0.008, 0.012, 0.1, 2, 0.003), M.satin, 0.031, i * 0.034, 0)); // thumb grip
    P.back.add(mesh(new RoundedBoxGeometry(0.02, 0.4, 0.185, 4, 0.009), M.dark, H - 0.004, 0.42, 0));

    // the name, carved into the back and filled with gold
    const carve = document.createElement('canvas'); carve.width = 1536; carve.height = 768; const relief = document.createElement('canvas'); relief.width = 768; relief.height = 384;
    const ct = new THREE.CanvasTexture(carve), rt = new THREE.CanvasTexture(relief); ct.colorSpace = THREE.SRGBColorSpace; ct.anisotropy = 16;
    const plate = mesh(new THREE.PlaneGeometry(0.8, 0.4), new THREE.MeshStandardMaterial({ map: ct, emissiveMap: ct, emissive: '#fff', emissiveIntensity: 0.16, bumpMap: rt, bumpScale: 1.6, transparent: true, metalness: 0.45, roughness: 0.34, polygonOffset: true, polygonOffsetFactor: -1 }), 0, 0.12, -D - 0.0015); plate.rotation.y = Math.PI; plate.visible = false; P.back.add(plate);
    P.engrave = (text) => {
      const c = carve.getContext('2d'), w = carve.width, h = carve.height, word = (text || '').trim(); plate.visible = !!word; if (!word) return;
      const ar = /[\u0600-\u06ff]/.test(word), font = (n) => (ar ? `700 ${n}px "Amiri Name", "Plex Arabic"` : `500 ${n}px Alexandria`); let n = ar ? 660 : 400;
      c.clearRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.direction = ar ? 'rtl' : 'ltr'; c.font = font(n);
      const wide = c.measureText(word).width; if (wide > w * 0.9) { n *= (w * 0.9) / wide; c.font = font(n); }
      const y = h * 0.5 + n * (ar ? 0.16 : 0.35), draw = (dx, dy, col) => { c.fillStyle = col; c.fillText(word, w / 2 + dx, y + dy); };
      draw(-4, -5, '#1d0f05'); draw(4, 5, '#fff0c4'); // the cut: dark upper wall, bright lower wall
      const g = c.createLinearGradient(0, y - n * 0.8, 0, y + n * 0.3); g.addColorStop(0, '#b98336'); g.addColorStop(0.5, '#f0c877'); g.addColorStop(1, '#c08a3c'); draw(0, 0, g);
      const r = relief.getContext('2d'); r.fillStyle = '#fff'; r.fillRect(0, 0, 768, 384); r.save(); r.scale(0.5, 0.5); r.filter = 'blur(3px)'; r.textAlign = 'center'; r.direction = c.direction; r.font = font(n); r.fillStyle = '#000'; r.fillText(word, w / 2, y); r.restore();
      ct.needsUpdate = rt.needsUpdate = true;
    };
    // small print
    const print = canvasTex(1024, 256, (c) => { c.fillStyle = '#8d8178'; c.textAlign = 'center'; c.font = '450 46px Alexandria'; c.fillText(mini ? 'Shadha Mini   72 × 32 × 16 mm' : 'Shadha Pocket   90 × 40 × 19 mm', 512, 90); c.font = '400 38px Alexandria'; c.fillText('USB-C 5 V    For clothes and rooms. Do not inhale.', 512, 165); });
    const small = mesh(new THREE.PlaneGeometry(0.7, 0.175), new THREE.MeshStandardMaterial({ map: print, transparent: true, roughness: 0.6 }), 0, -0.98, -D - 0.0015); small.rotation.y = Math.PI; P.back.add(small);
  }

  // a star lattice etched into the lacquer: matt lines that only show when light moves over them
  const etch = canvasTex(1024, 1024, (c, w) => {
    c.fillStyle = 'rgb(0,72,0)'; c.fillRect(0, 0, w, w); c.strokeStyle = 'rgb(0,150,0)'; c.lineWidth = 5; const n = 4, u = w / n;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const x = i * u, y = j * u;
      for (const t of [0, Math.PI / 4]) { c.save(); c.translate(x, y); c.rotate(t); c.strokeRect(-u * 0.27, -u * 0.27, u * 0.54, u * 0.54); c.restore(); }
      c.save(); c.translate(x + u / 2, y + u / 2); c.rotate(Math.PI / 4); c.strokeRect(-u * 0.135, -u * 0.135, u * 0.27, u * 0.27); c.restore();
      for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { c.beginPath(); c.moveTo(x + a * u * 0.38, y + b * u * 0.38); c.lineTo(x + a * u * 0.62, y + b * u * 0.62); c.stroke(); }
    }
  }, false); etch.wrapS = etch.wrapT = THREE.RepeatWrapping; etch.repeat.set(1.55, 1.55); etch.offset.set(0.5, 0);
  M.front = M.shell.clone(); Object.assign(M.front, { roughness: 1, roughnessMap: etch, bumpMap: etch, bumpScale: -0.35, clearcoat: 0.35, clearcoatRoughness: 0.2 });

  /* ---- shell front with real openings ---- */
  const WIN = { y: 0.43, w: 0.32, h: 0.78 }, SCR = mini ? { y: -0.38, w: 0.5, h: 0.36 } : { y: -0.42, w: 0.5, h: 0.6 };
  {
    const s = new THREE.Shape();
    s.moveTo(-F, Y0); s.lineTo(F, Y0); s.lineTo(F, Y1); s.lineTo(-F, Y1);
    s.holes.push(roundRect(new THREE.Path(), -WIN.w / 2, WIN.y - WIN.h / 2, WIN.w, WIN.h, WIN.w / 2));
    s.holes.push(roundRect(new THREE.Path(), -SCR.w / 2, SCR.y - SCR.h / 2, SCR.w, SCR.h, 0.08));
    const g = new THREE.ExtrudeGeometry(s, { depth: WALL - 0.008, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelOffset: -0.004, bevelSegments: 2, curveSegments: 28 });
    P.front.add(mesh(crease(g, 0.5, OUT), M.front, 0, 0, D - WALL + 0.004));
    const lip = mesh(trim(WIN.w / 2, WIN.h / 2, 0.021, 0.02), M.brass, 0, WIN.y, D + 0.002); lip.rotation.x = hpi; P.front.add(lip);
    const pane = roundRect(new THREE.Shape(), -WIN.w / 2, WIN.y - WIN.h / 2, WIN.w, WIN.h, WIN.w / 2);
    P.front.add(mesh(new THREE.ShapeGeometry(pane, 24), M.pane, 0, 0, D - 0.012));
    const bezel = mesh(frame(SCR.w / 2, SCR.h / 2, 0.08, 0.009, 0.008), M.brass, 0, SCR.y, D + 0.001); bezel.rotation.x = hpi; P.front.add(bezel);
    const mark = canvasTex(768, 384, (c, w, h) => { c.scale(3, 3); w /= 3; h /= 3; c.fillStyle = '#E3BD78'; c.font = '700 80px "Plex Arabic"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('شذا', w / 2, h / 2); });
    P.front.add(mesh(new THREE.PlaneGeometry(0.3, 0.15), new THREE.MeshStandardMaterial({ map: mark, transparent: true, metalness: 0.7, roughness: 0.35 }), 0, -0.94, D + 0.002));
  }

  /* ---- crown: the smoke vent ---- */
  {
    const vent = [0.33, 0.13];
    P.crown.add(put(slab(H + 0.006, D + 0.006, R + 0.006, 0.08, 0.014, M.milled), 0.92)); // milled collar
    for (const y of [0.915, 1.0]) P.crown.add(put(slab(H - 0.006, D - 0.006, R - 0.006, 0.007, 0.002, M.dark), y - 0.0035)); // shadow gaps
    P.crown.add(put(slab(H, D, R, 0.27, 0.06, M.shell, vent), 1.0));
    P.crown.add(mesh(new RoundedBoxGeometry(0.72, 0.03, 0.32, 3, 0.012), M.dark, 0, 1.12, 0));
    P.crown.add(mesh(trim(vent[0], vent[1], 0.022, 0.018), M.brass, 0, 1.27, 0));
    // mashrabiya grille: eight-pointed stars cut from one brass plate
    const plate = roundRect(new THREE.Shape(), -vent[0] + 0.002, -vent[1] + 0.002, vent[0] * 2 - 0.004, vent[1] * 2 - 0.004, vent[1]);
    const star = (x, y, r0, r1, n, turn) => { const h = new THREE.Path(); for (let i = n * 2 - 1; i >= 0; i--) { const q = i % 2 ? r1 : r0, a = turn + (i * Math.PI) / n; h[i === n * 2 - 1 ? 'moveTo' : 'lineTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } h.closePath(); plate.holes.push(h); };
    const fits = (x, y, r) => Math.hypot(Math.max(0, Math.abs(x) - (vent[0] - vent[1])), y) + r < vent[1] - 0.008;
    for (let i = -3; i <= 3; i++) for (let j = -1; j <= 1; j++) { const x = i * 0.088, y = j * 0.088; if (fits(x, y, 0.036)) star(x, y, 0.037, 0.027, 8, 0); }
    for (let i = -4; i < 4; i++) for (let j = -2; j < 2; j++) { const x = (i + 0.5) * 0.088, y = (j + 0.5) * 0.088; if (fits(x, y, 0.016)) star(x, y, 0.018, 0.0085, 4, 0); }
    const lattice = new THREE.ExtrudeGeometry(plate, { depth: 0.022, bevelEnabled: true, bevelSize: 0.0025, bevelThickness: 0.003, bevelOffset: -0.0025, bevelSegments: 1, curveSegments: 24 });
    lattice.rotateX(-hpi); P.crown.add(mesh(crease(lattice, 0.4, UP), M.brass, 0, 1.232, 0));
  }

  /* ---- the burner: ceramic cup with two glowing coils ---- */
  const COIL_Y = 0.9;
  {
    const cup = new THREE.LatheGeometry([[0, -0.07], [0.19, -0.07], [0.215, -0.05], [0.215, 0.06], [0.2, 0.075], [0.18, 0.075], [0.165, 0.06], [0.165, -0.01], [0, -0.01]].map((p) => new THREE.Vector2(...p)), 72);
    P.core.add(mesh(toCreasedNormals(cup, 0.6), M.ceramic, 0, COIL_Y, 0));
    // two coils: a gentle one for the rosewater, a warmer one for the oil
    [[-0.062, M.coilLow], [0.062, M.coil]].forEach(([z, mat]) => {
      const pts = [new THREE.Vector3(-0.125, -0.02, z)];
      for (let i = 0; i <= 320; i++) { const t = i / 320, a = t * Math.PI * 2 * 11; pts.push(new THREE.Vector3(-0.11 + t * 0.22, 0.045 + Math.cos(a) * 0.034, z + Math.sin(a) * 0.034)); }
      pts.push(new THREE.Vector3(0.125, -0.02, z));
      P.core.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 620, 0.0062, 8), mat, 0, COIL_Y, 0));
      const wick = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.27, 24), M.ceramic, 0, COIL_Y + 0.045, z); wick.rotation.z = hpi; P.core.add(wick);
      for (const x of [-0.125, 0.125]) P.core.add(mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.08, 20), M.brass, x, COIL_Y + 0.015, z));
    });
    const seat = mesh(new THREE.TorusGeometry(0.217, 0.012, 12, 72), M.brass, 0, COIL_Y - 0.045, 0); seat.rotation.x = hpi; P.core.add(seat);
    const halo = canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,190,90,1)'); g.addColorStop(0.25, 'rgba(255,100,20,.55)'); g.addColorStop(1, 'rgba(255,60,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
    M.halo = new THREE.SpriteMaterial({ map: halo, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.6 });
    const sp = new THREE.Sprite(M.halo); sp.scale.set(0.75, 0.5, 1); sp.position.set(0, COIL_Y + 0.07, 0); P.core.add(sp);
    P.ember = new THREE.PointLight('#ff6a1c', 0, 2.2, 1.6); P.ember.position.set(0, COIL_Y + 0.14, 0.05); P.core.add(P.ember);
  }

  /* ---- bakhoor disc: the warm vapour passes through it on the way out ---- */
  {
    // pressed wood chips with grains of amber resin
    const chips = canvasTex(512, 512, (c, w, h) => {
      c.fillStyle = '#9a8070'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { const v = 95 + Math.random() * 120, amber = Math.random() < 0.13; c.save(); c.translate(Math.random() * w, Math.random() * h); c.rotate(Math.random() * 7); c.fillStyle = amber ? `rgb(255,${190 + Math.random() * 40},${90 + Math.random() * 50})` : `rgb(${v * 1.1},${v * 0.86},${v * 0.72})`; c.beginPath(); c.ellipse(0, 0, amber ? 4 + Math.random() * 5 : 6 + Math.random() * 16, amber ? 4 : 2 + Math.random() * 3.5, 0, 0, 7); c.fill(); c.restore(); }
    }); chips.wrapS = chips.wrapT = THREE.RepeatWrapping; chips.repeat.set(2.4, 2.4); chips.offset.set(0.5, 0.5);
    const r = 0.205, shape = new THREE.Shape(); shape.absarc(0, 0, r, 0, Math.PI * 2, false);
    const cut = (x, y, k) => { const h = new THREE.Path(); for (let i = 15; i >= 0; i--) { const q = i % 2 ? k * 0.7 : k, a = (i * Math.PI) / 8; h[i === 15 ? 'moveTo' : 'lineTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } h.closePath(); shape.holes.push(h); };
    cut(0, 0, 0.042); for (let i = 0; i < 6; i++) cut(Math.cos((i * Math.PI) / 3) * 0.088, Math.sin((i * Math.PI) / 3) * 0.088, 0.031); for (let i = 0; i < 12; i++) cut(Math.cos((i + 0.5) * Math.PI / 6) * 0.155, Math.sin((i + 0.5) * Math.PI / 6) * 0.155, 0.025);
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.006, bevelOffset: -0.005, bevelSegments: 3, curveSegments: 48 }); g.rotateX(-hpi);
M.resin = new THREE.MeshPhysicalMaterial({ color: '#4a2310', roughness: 0.72, clearcoat: 0.12, clearcoatRoughness: 0.35, emissive: '#ff5a10', emissiveIntensity: 0.1, map: chips, bumpMap: chips, bumpScale: 0.9 });
    P.disc.add(mesh(crease(g, 0.6, UP), M.resin, 0, 1.03, 0));
    const ring = new THREE.LatheGeometry([[0.207, -0.014], [0.226, -0.014], [0.231, -0.008], [0.231, 0.05], [0.226, 0.056], [0.207, 0.056], [0.207, -0.014]].map((q) => new THREE.Vector2(...q)), 96);
    P.disc.add(mesh(toCreasedNormals(ring, 0.4), M.brass, 0, 1.033, 0));
  }

  /* ---- pod ---- */
  buildPodInto(P.pod, M, 0);
  P.pod.children.forEach((o) => { o.scale.set(0.72, 0.8, 0.72); o.position.y = 0.41 + o.position.y * 0.8; o.position.z = 0.02; });

  /* ---- board + screen ---- */
  const screen = document.createElement('canvas'); screen.width = mini ? 1000 : 900; screen.height = mini ? 720 : 1080;
  const screenTex = new THREE.CanvasTexture(screen); screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = 16;
  {
    const BH = 0.84, z = 0.14, top = z + 0.0125;
    const pcb = canvasTex(1024, 1024, (c, w, h) => {
      c.fillStyle = '#0a2a22'; c.fillRect(0, 0, w, h); let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      c.lineCap = 'round'; c.lineJoin = 'round';
      for (let i = 0; i < 90; i++) { // traces run in 45 degree steps
        let x = rnd() * w, y = rnd() * h; c.strokeStyle = i % 4 ? '#17503f' : '#1f6650'; c.lineWidth = i % 7 ? 4 : 9; c.beginPath(); c.moveTo(x, y); let a = Math.floor(rnd() * 4) * hpi;
        for (let k = 0; k < 4; k++) { const l = 30 + rnd() * 150; x += Math.cos(a) * l; y += Math.sin(a) * l; c.lineTo(x, y); a += (rnd() < 0.5 ? -1 : 1) * Math.PI / 4; } c.stroke();
        c.fillStyle = '#d9b26a'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.fillStyle = '#0a2a22'; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill();
      }
      c.fillStyle = '#d9b26a'; for (let i = 0; i < 16; i++) c.fillRect(120 + i * 50, 8, 30, 44);
      for (const [x, y] of [[52, 52], [972, 52], [52, 972], [972, 972]]) { c.beginPath(); c.arc(x, y, 34, 0, 7); c.fill(); }
      c.fillStyle = '#cfe3da'; c.font = '500 26px Alexandria'; c.fillText('SHADHA-MB  REV 3', 110, 985); c.fillText('BT1', 820, 940); c.fillText('U1', 110, 110); c.fillText('HEAT', 800, 110);
    });
    P.board.add(mesh(new RoundedBoxGeometry(0.86, BH, 0.025, 2, 0.006), new THREE.MeshStandardMaterial({ map: pcb, metalness: 0.35, roughness: 0.42 }), 0, -0.42, z));
    const text = (t) => canvasTex(256, 128, (c) => { c.fillStyle = '#0d0d0f'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#8b8b90'; c.font = '500 34px Alexandria'; c.textAlign = 'center'; c.fillText(t, 128, 58); c.font = '400 24px Alexandria'; c.fillText('2612', 128, 94); c.beginPath(); c.arc(24, 24, 7, 0, 7); c.fill(); });
    // chips, connectors and small parts on both faces, kept clear of the screen module
    for (const [x, y, w, h, t, f] of [[-0.12, -0.30, 0.22, 0.18, 'SH-M4', -1], [0.2, -0.32, 0.13, 0.15, 'PWR', -1], [0.05, -0.62, 0.28, 0.1, 'HEAT', -1], [-0.335, -0.2, 0.09, 0.09, 'S1', 1], [0.335, -0.62, 0.09, 0.1, 'S2', 1]]) {
      P.board.add(mesh(new RoundedBoxGeometry(w, h, 0.032, 2, 0.006), M.chip, x, y, z + f * 0.028)); const l = mesh(new THREE.PlaneGeometry(w * 0.92, h * 0.86), new THREE.MeshStandardMaterial({ map: text(t), roughness: 0.6 }), x, y, z + f * 0.0445); if (f < 0) l.rotation.y = Math.PI; P.board.add(l);
    }
    const smd = [], pads = []; for (let i = 0; i < 46; i++) { const col = i % 2 ? 1 : -1, row = Math.floor(i / 2), x = col * (0.29 + ((i * 7) % 4) * 0.032), y = -0.05 - row * 0.034; if (Math.abs(y + 0.2) < 0.07 && col < 0 || Math.abs(y + 0.62) < 0.075 && col > 0) continue; smd.push([x, y]); }
    const m4 = new THREE.Matrix4(), cap = new THREE.InstancedMesh(new THREE.BoxGeometry(0.013, 0.012, 0.012), M.satin, smd.length), end = new THREE.InstancedMesh(new THREE.BoxGeometry(0.022, 0.0125, 0.0115), M.steel, smd.length);
    smd.forEach(([x, y], i) => { m4.makeTranslation(x, y, top + 0.006); cap.setMatrixAt(i, m4); end.setMatrixAt(i, m4); }); P.board.add(cap, end);
    for (const [x, y] of [[-0.388, -0.042], [0.388, -0.042], [-0.388, -0.798], [0.388, -0.798]]) { const sc = screw(M, 0.026); sc.rotation.x = hpi; sc.position.set(x, y, top + 0.004); P.board.add(sc); }
    P.board.add(mesh(new RoundedBoxGeometry(0.16, 0.05, 0.05, 3, 0.01), M.ceramic, 0.24, -0.815, z - 0.03));
    // flexible ribbon from the screen to the board
    P.board.add(mesh(new RoundedBoxGeometry(0.2, 0.09, 0.006, 2, 0.003), M.kapton, 0, SCR.y + SCR.h / 2 + 0.03, 0.17));
    // screen module: black glass over a lit panel
    P.board.add(mesh(new RoundedBoxGeometry(SCR.w - 0.012, SCR.h - 0.012, 0.11, 5, 0.05), M.chip, 0, SCR.y, 0.203));
    const shape = roundRect(new THREE.Shape(), -SCR.w / 2 + 0.006, -SCR.h / 2 + 0.006, SCR.w - 0.012, SCR.h - 0.012, 0.074), face = new THREE.ShapeGeometry(shape, 24);
    const uv = face.attributes.uv, ps = face.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / SCR.w + 0.5, ps.getY(i) / SCR.h + 0.5);
    P.board.add(mesh(face, new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }), 0, SCR.y, 0.2605));
    M.lens = new THREE.MeshPhysicalMaterial({ color: '#000', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0.01, envMapIntensity: 0.7, depthWrite: false });
    P.board.add(mesh(face, M.lens, 0, SCR.y, 0.2645));
  }

  /* ---- battery: a flat cell, which is what keeps the body thin ---- */
  {
    P.battery.add(mesh(new RoundedBoxGeometry(0.84, 0.66, 0.2, 8, 0.05), new THREE.MeshPhysicalMaterial({ color: '#EFE6D3', roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.2 }), 0, -0.48, -0.03));
    const label = canvasTex(1680, 1320, (c) => {
      c.fillStyle = '#1b1411'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '600 340px Alexandria'; c.fillText('2,800', 840, 520); c.font = '450 120px Alexandria'; c.fillText('mAh  3.7 V  Li-ion', 840, 780);
      c.font = '400 54px Alexandria'; c.fillText('Charge with USB-C only. Do not puncture or heat above 60 °C.', 840, 960); c.lineWidth = 6; c.strokeStyle = '#1b1411'; c.strokeRect(70, 70, 1540, 1180);
      c.font = '600 90px Alexandria'; c.fillText('+', 480, 150); c.fillText('−', 1200, 150);
      for (let i = 0; i < 46; i++) c.fillRect(560 + i * 12, 1080, i % 3 ? 4 : 8, 90);
    });
    P.battery.add(mesh(new THREE.PlaneGeometry(0.76, 0.597), new THREE.MeshStandardMaterial({ map: label, transparent: true, roughness: 0.55 }), 0, -0.48, 0.0715));
    P.battery.add(mesh(new RoundedBoxGeometry(0.845, 0.1, 0.205, 6, 0.05), M.chip, 0, -0.2, -0.03));
    P.battery.add(mesh(new RoundedBoxGeometry(0.846, 0.075, 0.207, 4, 0.05), M.kapton, 0, -0.77, -0.03));
    // leads to the board
    [[-0.2, M.red], [0.2, M.rubber]].forEach(([x, m]) => P.battery.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[x, -0.12, -0.03], [x * 0.9, -0.05, 0.02], [x * 0.5, -0.02, 0.05], [x * 0.35, 0.03, 0.05]].map((p) => new THREE.Vector3(...p))), 30, 0.014, 10), m)));
    P.battery.add(mesh(new RoundedBoxGeometry(0.19, 0.05, 0.05, 3, 0.01), M.ceramic, 0, 0.045, 0.05));
    for (const x of [-0.2, 0.2]) P.battery.add(mesh(new RoundedBoxGeometry(0.12, 0.07, 0.02, 3, 0.008), M.brass, x, -0.13, -0.03));
  }

  /* ---- fan: pulls air in at the sides and pushes it up past the coils ---- */
  {
    const y = -0.98, rim = [];
    for (let i = 0; i <= 10; i++) { const t = -hpi + (i / 10) * Math.PI; rim.push(new THREE.Vector2(0.212 + Math.cos(t) * 0.014, Math.sin(t) * 0.06)); }
    for (let i = 0; i <= 10; i++) { const t = hpi + (i / 10) * Math.PI; rim.push(new THREE.Vector2(0.204 + Math.cos(t) * 0.01, Math.sin(t) * 0.06)); }
    rim.push(rim[0].clone());
    for (const x of [-0.245, 0.245]) {
      P.fan.add(mesh(new THREE.LatheGeometry(rim, 96), M.brass, x, y, 0));
      const rotor = new THREE.Group(); rotor.position.set(x, y, 0);
      rotor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.066, 0.1, 40), M.shell), mesh(new THREE.SphereGeometry(0.03, 24, 12), M.brass, 0, 0.05, 0));
      for (let i = 0; i < 9; i++) {
        const b = new THREE.PlaneGeometry(0.135, 0.085, 10, 6), p = b.attributes.position;
        for (let k = 0; k < p.count; k++) { const u = p.getX(k) / 0.135 + 0.5, w = p.getY(k), tw = 1.05 - u * 0.45; p.setXYZ(k, 0.055 + u * 0.135, Math.cos(tw) * w * 0.9, Math.sin(tw) * w + u * u * 0.05); }
        b.computeVertexNormals(); const m = new THREE.Mesh(b, M.blade); m.rotation.y = (i / 9) * Math.PI * 2; rotor.add(m);
      }
      P.fan.add(rotor); (P.rotors ||= []).push(rotor);
    }
    P.fan.add(mesh(new RoundedBoxGeometry(0.94, 0.03, 0.4, 4, 0.014), M.shell, 0, y - 0.075, 0));
  }

  /* ---- base ---- */
  {
    P.base.add(put(slab(H, D, R, 0.1, 0.04, M.shell), -1.26));
    P.base.add(put(slab(H + 0.005, D + 0.005, R + 0.005, 0.024, 0.01, M.brass), -1.172));
    // USB-C port with its tongue and contacts, two screws, a soft foot
    const rim = mesh(trim(0.118, 0.04, 0.008, 0.008), M.brass, 0, -1.261, 0); P.base.add(rim);
    P.base.add(mesh(new RoundedBoxGeometry(0.232, 0.01, 0.076, 5, 0.0045), M.dark, 0, -1.258, 0), mesh(new RoundedBoxGeometry(0.165, 0.012, 0.018, 3, 0.004), M.rubber, 0, -1.262, 0));
    for (let i = 0; i < 9; i++) P.base.add(mesh(new THREE.BoxGeometry(0.009, 0.003, 0.02), M.brass, -0.064 + i * 0.016, -1.2675, 0));
    for (const x of [-0.27, 0.27]) { const k = screw(M, 0.03); k.rotation.x = Math.PI; k.position.set(x, -1.261, 0); P.base.add(k); }
    const foot = mesh(frame(0.44, 0.17, 0.12, 0.012, 0.008), M.rubber, 0, -1.262, 0); P.base.add(foot);
  }

  /* What the screen shows. mode: ready (puffs left), hold (you press the button) or timer (minutes left) */
  const view = { mode: 'ready', name: '', unit: 'puffs', puffs: '2,000', accent: '#F0D9B0', words: ['Manual', 'min left'], minutes: 10, left: 600 };
  const setScreen = (next = {}) => {
    Object.assign(view, next);
    const c = screen.getContext('2d'), w = screen.width, h = screen.height, F = '"Alexandria", "Plex Arabic"', S = '#FFF3DC', dim = 'rgba(255,243,220,.42)';
    const ring = mini ? [270, 340, 205] : [450, 420, 300], on = view.mode === 'timer', part = on ? view.left / (view.minutes * 60) : 1;
    const say = (t, x, y, n, wt, col, max = 1e9) => { c.font = `${wt} ${n}px ${F}`; const k = c.measureText(t).width; if (k > max) { n *= max / k; c.font = `${wt} ${n}px ${F}`; } c.fillStyle = col; c.fillText(t, x, y); };
    c.fillStyle = '#040404'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineCap = 'round';
    // ring
    c.lineWidth = mini ? 18 : 22; c.strokeStyle = 'rgba(255,243,220,.13)'; c.beginPath(); c.arc(...ring, 0, 7); c.stroke();
    c.strokeStyle = view.accent; c.beginPath(); c.arc(ring[0], ring[1], ring[2], -hpi, -hpi + Math.PI * 2 * Math.max(0.004, part) - (part >= 1 ? 0.0001 : 0)); c.stroke();
    if (on) { const s = Math.max(0, Math.ceil(view.left)); say(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, ring[0], ring[1] - 14, mini ? 128 : 178, 550, S); say(view.words[1], ring[0], ring[1] + (mini ? 80 : 112), mini ? 42 : 54, 400, dim); }
    else if (view.mode === 'hold') { cloud(c, ring[0], ring[1] - (mini ? 40 : 55), mini ? 1.05 : 1.5, view.accent); say(view.words[0], ring[0], ring[1] + (mini ? 82 : 118), mini ? 56 : 78, 500, S, ring[2] * 1.6); }
    else { say(view.puffs, ring[0], ring[1] - 14, mini ? 92 : 132, 550, S, ring[2] * 1.72); say(view.unit, ring[0], ring[1] + (mini ? 66 : 90), mini ? 42 : 58, 400, dim); }
    // battery level
    const bx = mini ? 860 : 760, by = mini ? 80 : 60; c.lineWidth = 4; c.strokeStyle = dim; c.strokeRect(bx, by - 15, 58, 30); c.fillStyle = dim; c.fillRect(bx + 61, by - 7, 6, 14); c.fillStyle = S; c.fillRect(bx + 6, by - 9, 40, 18);
    // scent name and the four modes
    say(view.name, mini ? 745 : w / 2, mini ? 270 : 850, mini ? 66 : 76, 550, view.accent, mini ? 430 : 780);
    const chips = ['•', '5', '10', '15'], cur = view.mode === 'timer' ? chips.indexOf(String(view.minutes)) : view.mode === 'hold' ? 0 : -1;
    chips.forEach((t, i) => { const x = mini ? 580 + i * 110 : 195 + i * 170, y = mini ? 440 : 975, r = mini ? 44 : 56; c.beginPath(); c.arc(x, y, r, 0, 7); if (i === cur) { c.fillStyle = view.accent; c.fill(); } else { c.lineWidth = 3; c.strokeStyle = 'rgba(255,243,220,.28)'; c.stroke(); } if (i) say(t, x, y + 3, mini ? 42 : 52, 550, i === cur ? '#120a05' : S); else cloud(c, x, y, mini ? 0.3 : 0.38, i === cur ? '#120a05' : S); });
    screenTex.needsUpdate = true;
  };

  root.traverse((o) => { if (o.isMesh && !o.material.transparent) o.castShadow = o.receiveShadow = true; });
  return { root, P, M, setScreen };
}

// a small cloud, used as the manual-mode icon
function cloud(c, x, y, k, col) { c.fillStyle = col; c.beginPath(); for (const [a, b, r] of [[-52, 18, 34], [-12, -14, 48], [44, 4, 40]]) { c.moveTo(x + a * k + r * k, y + b * k); c.arc(x + a * k, y + b * k, r * k, 0, 7); } c.rect(x - 52 * k, y + 14 * k, 100 * k, 38 * k); c.fill(); }

// Torx screw lying on the xz plane
function screw(M, r) {
  const g = new THREE.Group(), s = new THREE.Shape(); s.absarc(0, 0, r, 0, Math.PI * 2, false);
  const h = new THREE.Path(); for (let i = 23; i >= 0; i--) { const a = (i / 24) * Math.PI * 2, q = r * (0.5 + 0.11 * Math.cos(a * 6)); h[i === 23 ? 'moveTo' : 'lineTo'](Math.cos(a) * q, Math.sin(a) * q); } h.closePath(); s.holes.push(h);
  const e = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2, curveSegments: 28 }); e.rotateX(-hpi); g.add(new THREE.Mesh(e, M.steel));
  const f = new THREE.Mesh(new THREE.CircleGeometry(r * 0.64, 24), M.dark); f.rotation.x = -hpi; f.position.y = 0.0005; g.add(f); return g;
}

export function buildPodInto(g, M, y) {
  const r = 0.27;
  const v = (a) => a.map((p) => new THREE.Vector2(...p));
  g.add(mesh(new THREE.CylinderGeometry(r, r, 0.7, 72, 1, true), M.glass, 0, y, 0));
  // two chambers that never mix: perfume oil below, rosewater above, a brass seal between them
  g.add(mesh(new THREE.CylinderGeometry(r - 0.013, r - 0.013, 0.37, 96), M.oil, 0, y - 0.125, 0));
  g.add(mesh(new THREE.CylinderGeometry(r - 0.013, r - 0.013, 0.17, 96), M.hold, 0, y + 0.195, 0));
  g.add(mesh(new THREE.CylinderGeometry(r - 0.006, r - 0.006, 0.026, 96), M.brass, 0, y + 0.083, 0));
  for (const k of [y + 0.066, y + 0.1, y + 0.296, y - 0.292]) { const o = mesh(new THREE.TorusGeometry(r - 0.008, 0.0075, 10, 96), M.rubber, 0, k, 0); o.rotation.x = hpi; g.add(o); } // silicone seals
  // printed fill marks
  M.marks ||= new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(2048, 512, (c, w, h) => { c.fillStyle = 'rgba(255,248,235,.85)'; for (let k = 0; k < 2; k++) for (let i = 0; i <= 10; i++) c.fillRect(300 + k * 1024, 60 + i * 38, i % 5 ? 34 : 66, 5); }) });
  const marks = mesh(new THREE.CylinderGeometry(r + 0.002, r + 0.002, 0.34, 96, 1, true), M.marks, 0, y - 0.125, 0); marks.renderOrder = 2; g.add(marks);
  const cap = new THREE.LatheGeometry(v([[0.24, -0.03], [0.285, -0.03], [0.285, 0.015], [0.275, 0.02], [0.275, 0.15], [0.25, 0.17], [0, 0.17]]), 96);
  g.add(mesh(toCreasedNormals(cap, 0.5), M.brass, 0, y + 0.35, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.283, 0.283, 0.1, 96, 1, true), M.knurl, 0, y + 0.445, 0));
  const foot = new THREE.LatheGeometry(v([[0, -0.09], [0.265, -0.09], [0.285, -0.07], [0.285, 0.05], [0.24, 0.05]]), 96);
  g.add(mesh(toCreasedNormals(foot, 0.5), M.brass, 0, y - 0.35, 0));
}
