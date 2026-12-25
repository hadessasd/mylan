import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const V = THREE.Vector3;
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };

/* ---- Floor stand: weighted disc with a cradle ---- */
export function buildStand(M) {
  const g = new THREE.Group();
  const v = (a) => a.map((p) => new THREE.Vector2(...p));
  const disc = [[0, 0]]; const R = 1.12;
  for (let i = 0; i <= 14; i++) { const t = -Math.PI / 2 + (i / 14) * Math.PI; disc.push([R - 0.08 + Math.cos(t) * 0.08, 0.08 + Math.sin(t) * 0.08]); }
  disc.push([0.8, 0.16], [0, 0.16]);
  g.add(mesh(new THREE.LatheGeometry(v(disc), 128), M.shell, 0, -1.64, 0));
  const ring = mesh(new THREE.TorusGeometry(0.92, 0.016, 16, 128), M.brass, 0, -1.478, 0); ring.rotation.x = Math.PI / 2; g.add(ring);
  g.add(mesh(new RoundedBoxGeometry(1.36, 0.3, 0.78, 8, 0.14), M.shell, 0, -1.36, 0));
  g.add(mesh(new RoundedBoxGeometry(1.24, 0.03, 0.66, 4, 0.014), M.brass, 0, -1.215, 0));
  const sc = document.createElement('canvas'); sc.width = sc.height = 256; const c = sc.getContext('2d');
  const gr = c.createRadialGradient(128, 128, 30, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(0.55, 'rgba(0,0,0,.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
  const sh = mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }), 0, -1.65, 0); sh.rotation.x = -Math.PI / 2; g.add(sh);
  g.traverse((o) => { if (o.isMesh && !o.material.transparent) o.castShadow = o.receiveShadow = true; });
  return g;
}

/* ---- A bank-card-sized card (85.6 x 54 mm at the device's scale), to show how small the device is ---- */
export function buildCard(M) {
  const w = 1.499, h = 2.378, r = 0.088, g = new THREE.Group(), s = new THREE.Shape(), q = Math.PI / 2;
  s.absarc(w / 2 - r, -h / 2 + r, r, -q, 0, false); s.absarc(w / 2 - r, h / 2 - r, r, 0, q, false); s.absarc(-w / 2 + r, h / 2 - r, r, q, 2 * q, false); s.absarc(-w / 2 + r, -h / 2 + r, r, 2 * q, 3 * q, false);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.017, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelOffset: -0.002, bevelSegments: 1, curveSegments: 16 });
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1624; const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 1024, 1624); gr.addColorStop(0, '#f3e6cf'); gr.addColorStop(0.5, '#e4cfa9'); gr.addColorStop(1, '#cfb385'); x.fillStyle = gr; x.fillRect(0, 0, 1024, 1624);
  x.strokeStyle = 'rgba(120,80,30,.16)'; x.lineWidth = 3; for (let i = 0; i < 26; i++) { x.beginPath(); x.arc(1100, 1500, 120 + i * 62, 0, 7); x.stroke(); }
  x.fillStyle = 'rgba(70,42,16,.75)'; x.font = '500 60px Alexandria'; x.save(); x.translate(130, 1500); x.rotate(-q); x.fillText('0000  0000  0000  0000', 0, 0); x.restore();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16; map.repeat.set(1 / w, 1 / h); map.offset.set(0.5, 0.5);
  g.add(mesh(geo, new THREE.MeshPhysicalMaterial({ map, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25 })));
  const chip = new RoundedBoxGeometry(0.25, 0.33, 0.008, 3, 0.003); g.add(mesh(chip, M.satin, 0, 0.72, 0.019));
  for (const [a, b, u, v] of [[0, 0.72, 0.004, 0.33], [0, 0.78, 0.25, 0.004], [0, 0.66, 0.25, 0.004]]) g.add(mesh(new THREE.BoxGeometry(u, v, 0.002), M.dark, a, b, 0.0236));
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return g;
}

/* ---- Kandura and abaya. Both were cut from flat patterns and draped on a hanger in a cloth
   simulation; public/fx/*.bin holds the settled cloth (metres), its pattern UVs and baked occlusion. ---- */
const K = 4.4; // metres to scene units

export function readCloth(buf, unit = K / 16000) {
  const [n, m] = new Uint32Array(buf, 0, 2); let o = 8;
  const take = (T, len) => { const a = new T(buf.slice(o, o + len * T.BYTES_PER_ELEMENT)); o += len * T.BYTES_PER_ELEMENT; return a; };
  const p16 = take(Int16Array, n * 3), uv = take(Uint16Array, n * 2), idx = take(Uint16Array, m), ao = take(Uint8Array, n), side = take(Uint8Array, n);
  const pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = p16[i] * unit;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('ao', new THREE.BufferAttribute(ao, 1, true));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
  return { g, pos, uv, side, n, idx, ao };
}

function fabric(trim, black) {
  const U = { uCol: { value: new THREE.Color('#ff9a3c') }, uHeld: { value: 0 }, uT: { value: 0 }, uSway: { value: 1 }, trimMap: { value: trim } };
  const m = new THREE.MeshPhysicalMaterial({
    color: black ? '#0b0a0c' : '#e8e2d7', roughness: black ? 0.5 : 0.78, side: THREE.DoubleSide, bumpMap: trim, bumpScale: black ? 1.6 : -2.2,
    sheen: black ? 0.9 : 0.35, sheenRoughness: black ? 0.38 : 0.6, sheenColor: black ? '#4d4a52' : '#fff4e4', envMapIntensity: black ? 0.95 : 0.52,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ao; varying float vAo; varying vec2 vPat; uniform float uT,uSway;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vAo=ao; vPat=uv; float hang=clamp(-position.y/6.4,0.,1.); hang*=hang;
        transformed.x+=hang*uSway*.05*sin(uT*.8+position.y*.7); transformed.z+=hang*uSway*(.06*sin(uT*1.1+position.x*2.2)+.03*sin(uT*1.9+position.x*4.6));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAo; varying vec2 vPat; uniform vec3 uCol; uniform float uHeld; uniform sampler2D trimMap; float thr;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        thr=texture2D(trimMap,vPat).g; float occ=pow(vAo,${black ? '1.1' : '1.25'});
        vec2 w=vPat*vec2(1240.,1520.)*1.1; float px=max(fwidth(w.x),fwidth(w.y)); float weave=(sin(w.x*3.14159)*sin(w.y*3.14159))*(1.-smoothstep(.25,.8,px));
        diffuseColor.rgb*=1.+weave*${black ? '.5' : '.06'};
        ${black ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.76,.36),thr);' : 'diffuseColor.rgb*=1.-thr*.34;'}
        diffuseColor.rgb*=mix(vec3(${black ? '.25' : '.42,.33,.27'}),vec3(1.),occ);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(uCol*1.25+.1),uHeld*${black ? '.1' : '.42'});`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>${black ? '\nroughnessFactor=mix(roughnessFactor,.34,thr);' : ''}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>${black ? '\nmetalnessFactor=mix(metalnessFactor,.45,thr);' : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rimK=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.);
        totalEmissiveRadiance+=uCol*uHeld*rimK*${black ? '.6' : '.3'};${black ? 'totalEmissiveRadiance+=vec3(.2,.115,.03)*thr*occ;' : ''}`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=mix(.35,1.,occ); reflectedLight.indirectSpecular*=occ; reflectedLight.directSpecular*=occ;');
  };
  return { m, U };
}

// height of the front of the cloth at a pattern point (x, y in metres)
function onCloth(c, x, y) {
  const u = ((x + 0.62) / 1.24) * 65535, v = ((y + 1.5) / 1.52) * 65535; let best = 1e9, k = 0;
  for (let i = 0; i < c.n; i++) { if (c.side[i]) continue; const a = (c.uv[i * 2] - u) * 1.24, b = (c.uv[i * 2 + 1] - v) * 1.52, d = a * a + b * b; if (d < best) { best = d; k = i; } }
  return new V(c.pos[k * 3], c.pos[k * 3 + 1], c.pos[k * 3 + 2]);
}

function hanger(M) {
  const g = new THREE.Group(), wood = new THREE.MeshPhysicalMaterial({ color: '#4b2816', roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2 }), pts = [];
  for (let i = 0; i <= 24; i++) { const x = -0.178 + (i / 24) * 0.356; pts.push(new V(x * K, (-0.03 - Math.max(0, Math.abs(x) - 0.07) * 0.4 + 0.012 * Math.exp(-((x / 0.05) ** 2))) * K, 0)); }
  const arm = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.052, 14); g.add(mesh(arm, wood));
  const hook = [new V(0, -0.03 * K, 0), new V(0, 0.045 * K, 0)]; for (let i = 0; i <= 26; i++) { const a = -Math.PI / 2 + (i / 26) * Math.PI * 1.42; hook.push(new V(Math.cos(a) * 0.026 * K, (0.095 + Math.sin(a) * 0.03) * K, 0)); }
  g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hook), 90, 0.018, 12), M.brass));
  return g;
}

export function buildWardrobe(M) {
  const g = new THREE.Group(), out = { group: g, U: [], pieces: [], ready: false };
  const load = new THREE.TextureLoader();
  const piece = async (kind, x, turn, z) => {
    const [buf, trim] = await Promise.all([fetch(`/fx/${kind}.bin`).then((r) => { if (!r.ok) throw new Error(kind); return r.arrayBuffer(); }), load.loadAsync(`/fx/${kind}-trim.webp`)]);
    trim.anisotropy = 8; const c = readCloth(buf), f = fabric(trim, kind === 'abaya'), h = new THREE.Group();
    h.add(mesh(c.g, f.m), hanger(M)); h.position.set(x, 0, z); h.rotation.y = turn; g.add(h); out.U.push(f.U); out.pieces.push({ kind, h, c });
    if (kind === 'kandura') {
      // buttons and the tarboosha
      const pearl = new THREE.MeshPhysicalMaterial({ color: '#efe8da', roughness: 0.25, clearcoat: 1 }), cord = new THREE.MeshStandardMaterial({ color: '#efe7d8', roughness: 0.75 });
      for (const y of [-0.135, -0.205, -0.275]) { const p = onCloth(c, 0, y), b = mesh(new THREE.SphereGeometry(0.026, 20, 14), pearl, p.x, p.y, p.z + 0.012); b.scale.z = 0.5; h.add(b); }
      const line = [-0.078, -0.13, -0.19, -0.25, -0.30].map((y, i) => onCloth(c, 0.026 + Math.sin(i * 1.4) * 0.002, y).add(new V(0, 0, 0.035)));
      h.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 60, 0.017, 10), cord));
      const e = line.at(-1), bead = mesh(new THREE.SphereGeometry(0.045, 24, 18), cord, e.x, e.y - 0.02, e.z + 0.02); bead.scale.y = 1.25; h.add(bead);
      const ring = mesh(new THREE.TorusGeometry(0.036, 0.009, 10, 28), M.brass, e.x, e.y - 0.07, e.z + 0.02); ring.rotation.x = Math.PI / 2; h.add(ring);
      const strands = []; for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.034 * Math.sqrt((i + 0.5) / 46), c0 = Math.cos(a) * r, s0 = Math.sin(a) * r; strands.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V(e.x + c0, e.y - 0.06, e.z + 0.02 + s0), new V(e.x + c0 * 1.5, e.y - 0.25, e.z + 0.03 + s0), new V(e.x + c0 * 1.8, e.y - 0.45 - Math.random() * 0.02, e.z + 0.03 + s0 * 1.1)]), 10, 0.0065, 5)); }
      h.add(mesh(mergeGeometries(strands), cord));
    }
    return h;
  };
  out.done = Promise.all([piece('kandura', -1.72, 0.2, -0.5), piece('abaya', 1.62, -0.16, 0)]).then(() => { out.ready = true; }).catch((e) => console.warn('garments', e));
  const rail = mesh(new THREE.CylinderGeometry(0.05, 0.05, 70, 32), M.satin, 0, 0.128 * K, -0.12); rail.rotation.z = Math.PI / 2; g.add(rail);
  // a random point on the cloth, for scent lifting off it
  const tmp = new V();
  out.point = (which) => { const p = out.pieces[which ?? (Math.random() < 0.5 ? 0 : 1)]; if (!p) return tmp.set(0, 0, 0).clone(); const i = Math.floor(Math.random() * p.c.n) * 3; return new V(p.c.pos[i], p.c.pos[i + 1], p.c.pos[i + 2]).applyMatrix4(p.h.matrixWorld); };
  return out;
}
