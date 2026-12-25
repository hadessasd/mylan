import * as THREE from 'three';
import { buildDevice, buildPodInto } from './device';
import { buildCard, buildStand, buildWardrobe, readCloth } from './props';
import { Smoke } from './smoke';

const V = THREE.Vector3;
const lerp = (a, b, t) => a + (b - a) * t;
const UP = new V(0, 1, 0);
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

// How far each part travels when the device opens: [along the axis, out of the front]
const TRAVEL = { crown: [1.85, 0], disc: [1.33, 0], core: [0.74, 0], pod: [0.2, 0], board: [-0.1, 0], battery: [-1.0, 0], fan: [-1.24, 0], base: [-1.55, 0], front: [0, 2.3], back: [0, -1.45] };
export const ANCHOR = { crown: 1.1, disc: 1.05, core: 0.92, pod: 0.41, board: -0.42, battery: -0.48, fan: -0.98 };
/* One entry per scroll stop.
   y: point on the device to centre, d: camera distance, ox/oy: where that point sits (fraction of half the screen),
   tilt/lean/spin: rotation, open: 0 closed to 1 apart, clear: everything but the subject slides out of view, drop: the pod too, panel: front off,
   lid: vent and oud disc lifted off for cleaning, card: a bank card beside it for scale,
   heat: coil glow, mist: how much vapour, plume: how big it gets, dock: on the floor stand, away: device out of view,
   gx/gy/gs/gv: clothes position, scale and visibility */
const REST = { ox: 0.4, oy: 0, open: 0, clear: 0, panel: 0, mist: 0, plume: 1, heat: 0.3, dock: 0, away: 0, drop: 0, lid: 0, card: 0, word: 0, gx: 0.36, gy: 0.3, gs: 1, gv: 0 };
const WIDE = [
  { ...REST, y: 0.35, d: 6.1, ox: 0.1, oy: -0.34, tilt: 0.2, lean: -0.2, spin: -0.5, mist: 1.2, plume: 1.08, heat: 0.8, word: 1 },
  { ...REST, y: 0.12, d: 8.8, ox: 0, oy: -0.07, tilt: -0.46, lean: 1.5708, spin: 0, open: 1, heat: 0.5 },
  { ...REST, y: 0, d: 10.6, ox: 0.36, oy: -0.44, tilt: 0.1, lean: 0, spin: -0.22, panel: 1, heat: 1.4, mist: 1.5, plume: 1.35 },
  { ...REST, y: 'pod', d: 2.7, tilt: 0.12, lean: 0.36, spin: 0.2, open: 1, clear: 1 },
  { ...REST, y: 2.04, d: 2.75, oy: -0.02, drop: 1, tilt: 0.62, lean: -0.16, spin: 0.35, open: 1, clear: 1, heat: 1.5 },
  { ...REST, y: -0.1, d: 6.2, ox: 0.36, oy: -0.12, tilt: 0.06, lean: 0.07, spin: -0.24, heat: 1, mist: 1.1 },
  { ...REST, y: 0, d: 21.5, ox: 0.4, oy: -0.62, tilt: 0.09, lean: 0, spin: -0.35, dock: 1, heat: 1, mist: 1.6, plume: 2.3, gx: 0.4, gy: 0.75, gv: 1 },
  { ...REST, y: 0, d: 12, ox: 0.06, oy: -0.5, tilt: 0.1, lean: -0.8, spin: -0.4, heat: 1.2, mist: 1.3, plume: 1.3, gx: 0.52, gy: 0.76, gs: 0.96, gv: 1 },
  { ...REST, y: 0, d: 18.5, ox: 0.1, oy: -0.44, tilt: 0.1, lean: -0.4, spin: -0.4, heat: 0, away: 1, gx: 0.4, gy: 0.68, gv: 1 },
  { ...REST, y: 0.55, d: 8, ox: 0.34, oy: -0.02, tilt: 0.5, lean: 0.05, spin: -0.42, heat: 0.2, lid: 1 },
  { ...REST, y: 0, d: 8.2, ox: 0.2, oy: 0, tilt: 0.1, lean: 0, spin: -0.36, heat: 0.2, card: 1 },
  { ...REST, y: 0, d: 7.4, ox: 0.32, oy: -0.16, tilt: 0.02, lean: -0.07, spin: -0.12, heat: 0 },
];
const TALL = [
  { ...WIDE[0], y: 0.1, d: 10, ox: 0.02, oy: 0.08, lean: -0.13, plume: 1.05, mist: 1.05 },
  { ...WIDE[1], y: 0.02, d: 17.6, ox: -0.06, oy: 0.09, tilt: 0.16, lean: 0, spin: -0.62 },
  { ...WIDE[2], d: 12.5, ox: 0, oy: 0.06 }, { ...WIDE[3], d: 4.2, ox: 0, oy: 0.36 }, { ...WIDE[4], d: 4.2, ox: 0, oy: 0.38 },
  { ...WIDE[5], d: 10.8, ox: 0, oy: 0.36 },
  { ...WIDE[6], d: 32.5, ox: 0, oy: -0.1, gx: 0, gy: 0.82 }, { ...WIDE[7], d: 17, ox: -0.4, oy: -0.02, gx: 0.04, gy: 0.86 },
  { ...WIDE[8], d: 31, gx: 0, gy: 0.78 }, { ...WIDE[9], d: 10.5, ox: -0.06, oy: 0.34 }, { ...WIDE[10], y: 0, d: 15.2, ox: -0.4, oy: 0.3 }, { ...WIDE[11], d: 10.4, ox: 0, oy: 0.2 },
];
const KEYS = Object.keys(WIDE[0]).filter((k) => k !== 'y');
export const STOPS = WIDE.length;
const AT = { timer: 5, stand: 6, puff: 7, days: 8 }; // scroll stops that other code refers to

const NOISE = `
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}`;

// one softbox: bright core, feathered edge
let softbox;
const soft = () => (softbox ??= (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createImageData(128, 128);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const f = (t) => smooth(Math.min(t, 1 - t) / 0.2), v = 255 * f((i + 0.5) / 128) * f((j + 0.5) / 128); d.data.set([v, v, v, 255], (j * 128 + i) * 4); }
  x.putImageData(d, 0, 0); return new THREE.CanvasTexture(c);
})());

export function studioEnv(pmrem, deep, glow) {
  const s = new THREE.Scene();
  // the room is dark at the bottom and warm at the horizon, so black lacquer still shows its shape
  const room = new THREE.SphereGeometry(14, 32, 24), cols = [], a = new THREE.Color(deep), b = new THREE.Color(glow), p = room.attributes.position, c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 14; c.copy(a).multiplyScalar(0.34).lerp(b, 0.42 * Math.exp(-((h + 0.12) ** 2) * 14)); cols.push(c.r, c.g, c.b); }
  room.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); s.add(new THREE.Mesh(room, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const panel = (w, h, x, y, z, color, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: soft(), color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(4.2, 17, -9, 1.5, 3, '#fff4e4', 11);
  panel(1.3, 17, -5.4, 0, 8.4, '#ffffff', 5);
  panel(3.2, 17, 9, 1, 0.5, '#ffeedd', 10);
  panel(1.0, 13, 6.2, 0, 7.6, '#fff1dc', 3);
  panel(10, 6, 0, 9.5, 2, '#ffffff', 9);
  panel(8, 10, 3, 0, 9.6, glow, 1.3);
  panel(16, 5, 0, -9, 4, glow, 2.2);
  const rt = pmrem.fromScene(s, 0.004, 0.1, 100, { size: 512 }); // sharp reflections
  s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return rt;
}

export class Stage {
  constructor(host, scent, { rtl = false, label = scent.name, unit = 'puffs', words = ['Manual', 'min left'], catalog = false } = {}) {
    this.host = host; this.dir = rtl ? -1 : 1; this.label = label; this.unit = unit; this.words = words;
    this.phone = Math.min(innerWidth, innerHeight) < 600;
    this.still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = !this.phone; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    host.appendChild(r.domElement);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
    this.pmrem = new THREE.PMREMGenerator(r);

    this.key = new THREE.DirectionalLight('#fff2df', 2.1); this.key.position.set(-4, 5, 6);
    if (!this.phone) { const k = this.key; k.castShadow = true; k.shadow.mapSize.set(2048, 2048); Object.assign(k.shadow.camera, { left: -3.6, right: 3.6, top: 3.6, bottom: -3.6, near: 1, far: 20 }); k.shadow.normalBias = 0.012; k.shadow.bias = -0.0004; k.shadow.radius = 5; }
    this.rim = new THREE.DirectionalLight('#fff', 3); this.rim.position.set(5, 2, -4);
    this.scene.add(this.key, this.key.target, this.rim);

    const dev = buildDevice();
    Object.assign(this, { dev, live: dev, P: dev.P });
    this.gx = new THREE.Group(); this.gz = new THREE.Group();
    this.gx.add(this.gz); this.gz.add(dev.root); this.scene.add(this.gx);

    this.boost = 0; this.target = 0; this.pos = 0; this.pointer = { x: 0, y: 0, sx: 0, sy: 0 };
    this.time = 0; this.wipe = 1; this.active = true; this.listeners = new Set();

    this.stand = buildStand(dev.M); dev.root.add(this.stand);
    if (!catalog) { this.card = buildCard(dev.M); this.card.visible = false; dev.root.add(this.card); }
    this.minutes = 10; this.left = 600;
    this.clothes = buildWardrobe(dev.M); this.scene.add(this.clothes.group); this.clothes.group.visible = false;
    this.smoke = new Smoke(this.phone ? 150 : 260);
    this.makeBackdrop(); this.makeLayers(); this.makeCloth();
    if (catalog) this.makeCatalog();
    this.setScent(scent, true);

    this.resize = this.resize.bind(this); this.frame = this.frame.bind(this);
    this.ro = new ResizeObserver(this.resize); this.ro.observe(host); this.resize();
    this.onMove = (e) => { this.pointer.x = (e.clientX / innerWidth) * 2 - 1; this.pointer.y = (e.clientY / innerHeight) * 2 - 1; };
    if (!this.still && matchMedia('(hover: hover)').matches) window.addEventListener('pointermove', this.onMove, { passive: true });
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  /* Vapour is soft, so it is drawn at half size in its own layer and laid over the sharp picture.
     That frees the graphics chip to keep the device itself at full screen resolution. */
  makeLayers() {
    this.fog = new THREE.Scene(); this.fog.add(this.smoke.mesh);
    this.fogRT = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true, generateMipmaps: false });
    this.mask = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
    this.lay = new THREE.Scene(); this.layCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.lay.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: { value: this.fogRT.texture }, ...Object.fromEntries(['w1', 'r1', 'at', 'word', 'asp', 'wipe'].map((k) => [k, this.bg.uniforms[k]])) },
      vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}', // the vapour thins over the scent's name, so its middle letters can still be read
      fragmentShader: `varying vec2 u; uniform sampler2D t,w1; uniform vec2 r1,at; uniform float word,asp,wipe;
        void main(){ vec2 q=((u*2.-1.)*vec2(asp,1.)-at)/(2.*r1)+.5; vec2 s=step(vec2(0.),q)*step(q,vec2(1.));
          gl_FragColor=texture2D(t,u)*(1.-.62*texture2D(w1,q).r*s.x*s.y*word*smoothstep(.3,.75,wipe)); }`,
    })));
  }

  draw() {
    const r = this.renderer; r.shadowMap.needsUpdate = r.shadowMap.enabled; r.render(this.scene, this.camera);
    if (!this.smoke.mesh.visible) return;
    const back = this.backdrop.visible; this.backdrop.visible = false; this.scene.overrideMaterial = this.mask;
    r.setRenderTarget(this.fogRT); r.setClearColor(0, 0); r.clear(); r.autoClear = false; r.render(this.scene, this.camera);
    this.scene.overrideMaterial = null; this.backdrop.visible = back; r.render(this.fog, this.camera);
    r.setRenderTarget(null); r.render(this.lay, this.layCam); r.autoClear = true;
  }

  /* The scent's name in large Arabic lettering on the wall: one line, centred, with the device standing in front of it.
     Two textures, so a new name can sweep over the old one. */
  drawWord(text) {
    const W = this.words2.reverse()[1], f = '700 80px "Amiri Name"'; W.text = text;
    if (!document.fonts.check(f, text)) document.fonts.load(f, text).then(() => this.words2.forEach((w) => this.paintWord(w)), () => {});
    this.paintWord(W);
  }
  paintWord(W) {
    const w = this.host.clientWidth, h = this.host.clientHeight; if (this.cat || !W.text || !w || !h) return;
    const asp = w / h, tall = asp < 0.95, px = Math.min(3072, w * this.best) / (2 * asp);
    // in half-screens: across the whole width, centred, from the menu down to where it goes behind the device
    const y0 = this.host.getBoundingClientRect().top, tops = [...document.querySelectorAll('.hero-pick h2, .hero h1')].map((e) => e.getBoundingClientRect().top - y0).filter((y) => y > h * 0.2);
    const half = asp * (tall ? 0.94 : 0.93), top = 1 - (2 * (tall ? 70 : 78)) / h, foot = tall ? 0.44 : Math.min(top - 0.35, 1 - (2 * (Math.min(h * 0.54, ...tops) - 12)) / h);
    const x = W.canvas.getContext('2d'), bold = (n) => (x.font = `700 ${n}px "Amiri Name"`), box = (t) => { const m = x.measureText(t); return { t, l: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent }; };
    const cw = Math.round(2 * asp * px), ch = Math.round((top - foot) * px); if (W.canvas.width !== cw || W.canvas.height !== ch) { W.canvas.width = cw; W.canvas.height = ch; W.tex.dispose(); }
    x.fillStyle = '#000'; x.fillRect(0, 0, cw, ch); x.fillStyle = '#fff'; x.textAlign = 'left'; x.direction = 'rtl';
    bold(100); let b = box(W.text); const n = 100 * Math.min((2 * half) / b.w, (top - foot) / (b.a + b.d)) * px * 0.985;
    bold(n); b = box(W.text); x.fillText(W.text, (cw - b.w) / 2 + b.l, (ch - b.a - b.d) / 2 + b.a);
    W.r = [asp, (top - foot) / 2]; W.y = (top + foot) / 2; W.tex.needsUpdate = true;
  }
  placeWords(o) {
    const U = this.bg.uniforms;
    this.words2.forEach((W, i) => { U['w' + i].value = W.tex; U['r' + i].value.fromArray(W.r); });
    U.at.value.set(this.pointer.sx * -0.02, this.words2[1].y + this.pointer.sy * 0.012 + (1 - o.word) * 0.3); U.word.value = o.word;
  }

  makeBackdrop() {
    this.words2 = [0, 1].map(() => { const canvas = document.createElement('canvas'); canvas.width = canvas.height = 2; const tex = new THREE.CanvasTexture(canvas); return { canvas, tex, r: [1, 1], y: 0, text: '' }; });
    const C = () => ({ value: new THREE.Color() });
    this.bg = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { d0: C(), g0: C(), d1: C(), g1: C(), w0: { value: null }, w1: { value: null }, r0: { value: new THREE.Vector2(1, 1) }, r1: { value: new THREE.Vector2(1, 1) }, i0: C(), i1: C(), at: { value: new THREE.Vector2() }, word: { value: 0 }, wipe: { value: 1 }, asp: { value: 1 }, glow: { value: new THREE.Vector2() }, shift: { value: new THREE.Vector2() }, shade: { value: 1 }, dir: { value: 1 }, t: { value: 0 } },
      vertexShader: `varying vec2 u; void main(){u=position.xy; gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `varying vec2 u; uniform vec3 d0,g0,d1,g1; uniform vec3 i0,i1; uniform sampler2D w0,w1; uniform vec2 r0,r1,at; uniform float word,wipe,asp,t,shade,dir; uniform vec2 glow,shift; ${NOISE}
        float ink(sampler2D w,vec2 r,vec2 p){ vec2 q=(p-at)/(2.*r)+.5; vec2 s=step(vec2(0.),q)*step(q,vec2(1.)); return texture2D(w,q).r*s.x*s.y*word; }
        vec3 world(vec3 d,vec3 g,vec3 n,float a,vec2 p){
          float side=asp>1.?(1.-smoothstep(-1.,-.05,u.x*dir))*shade:0.; float foot=(1.-smoothstep(-1.,-.3,u.y))*.75;
          float dark=max(side,foot)*.85;
          float r=length((p-glow)*vec2(.78,.92));
          float k=exp(-r*r*1.0)*1.08;
          k+=.10*(fbm(p*1.3+vec2(0.,-t*.03))-.5);
          vec3 c=mix(d,g,clamp(k,0.,1.));
          return mix(mix(c,d,dark),n,a);
        }
        void main(){
          vec2 p=u*vec2(asp,1.);
          float edge=length(p-glow)+(fbm(p*2.2)-.5)*.9;
          float m=wipe>=1.?1.:smoothstep(edge-.35,edge+.05,wipe*(asp+2.2)-.4);
          vec3 c=mix(world(d0,g0,i0,ink(w0,r0,p)*(1.-smoothstep(0.,.28,wipe)),p),world(d1,g1,i1,ink(w1,r1,p)*smoothstep(.3,.75,wipe),p),m);
          c+=(h(gl_FragCoord.xy)-.5)/200.;
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    });
    const m = (this.backdrop = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bg)); m.frustumCulled = false; m.renderOrder = -10;
    this.scene.add(m);
  }

  setScent(s, instant = false, keepOil = false) {
    const U = this.bg.uniforms;
    U.d0.value.copy(U.d1.value); U.g0.value.copy(U.g1.value);
    U.d1.value.set(s.deep); U.g1.value.set(s.glow); U.i0.value.copy(U.i1.value);
    if (s.light) { const c = {}; U.i1.value.set(s.deep).getHSL(c); U.i1.value.setHSL(c.h, Math.min(0.62, c.s * 1.25), c.l * 0.66); } else U.i1.value.set(s.glow).lerp(new THREE.Color('#fff0d8'), 0.55);
    this.drawWord(s.arabic);
    if (instant) { U.d0.value.set(s.deep); U.g0.value.set(s.glow); }
    this.wipe = instant || this.still ? 1 : 0;
    this.scent = s;
    if (!keepOil) this.oilGoal = new THREE.Color(s.oil);
    if (instant) this.dev.M.oil.uniforms.uOil.value.set(s.oil);
    this.rim.color.set(s.glow); this.scentLight = new THREE.Color(s.light ? s.deep : s.glow); for (const u of this.clothes.U) u.uCol.value.copy(this.scentLight); this.smoke.tint(s);
    // the pocket is always kandura white, warmed a touch by the scent
    const cl = new THREE.Color('#efe9df').lerp(new THREE.Color(s.glow), 0.06);
    this.clothMat.color.copy(cl); this.patchMat.color.copy(cl).lerp(new THREE.Color('#fff'), 0.25); this.threadMat.color.set('#d9cfbf');
    const env = studioEnv(this.pmrem, s.deep, s.glow);
    this.scene.environment = env.texture; this.env?.dispose(); this.env = env;
    this.refreshScreen();
    if (!instant && !keepOil) this.boost = Math.max(this.boost, 0.8);
  }

  refreshScreen() {
    const accent = this.scent.light ? '#F0D9B0' : '#' + new THREE.Color(this.scent.oil).lerp(new THREE.Color('#fff'), 0.35).getHexString();
    for (const d of [this.dev, this.cat?.mini]) d?.setScreen({ name: this.label, unit: this.unit, words: this.words, accent });
  }
  setLanguage(rtl, label, unit, words) { this.dir = rtl ? -1 : 1; this.label = label; this.unit = unit; this.words = words; this.refreshScreen(); requestAnimationFrame(() => { this.wordFit = ''; this.resize(); }); }
  setTimer(min) { this.minutes = min; this.left = min * 60; this.said = null; if (!min) this.puff(); }
  // the screen follows what the device is doing
  tellTime(dt) {
    const p = this.pos, live = this.cat ? !!this.cat.size && this.cat.timed : p > AT.timer - 0.55 && p < AT.stand + 0.5;
    const mode = !live ? (this.cat && this.boost > 0.9 ? 'hold' : 'ready') : this.minutes ? 'timer' : 'hold';
    if (mode === 'timer') { this.left -= this.still ? 0 : dt; if (this.left <= 0) this.left = this.minutes * 60; }
    const key = mode + (mode === 'timer' ? Math.ceil(this.left) + '/' + this.minutes : ''); if (key === this.said) return; this.said = key;
    for (const d of [this.live, this.live === this.dev ? null : this.dev]) d?.setScreen({ mode, minutes: this.minutes || 10, left: this.left });
  }
  puff() { this.boost = 1.8; }

  dress(o, half, dt) {
    const w = this.clothes, g = w.group; g.visible = w.ready && o.gv > 0.005; if (!g.visible) return;
    g.scale.setScalar(o.gs); g.position.set(o.gx * half * this.camera.aspect, o.gy * half + (1 - o.gv) * half * 2.6, -1.6);
    g.rotation.set(0, this.pointer.sx * 0.06, 0); g.updateMatrixWorld(true);
    this.held = lerp(this.held || 0, o.held || 0, 1 - Math.exp(-dt * 3));
    for (const u of w.U) { u.uCol.value.copy(this.scentLight); u.uHeld.value = this.held; u.uT.value = this.time; u.uSway.value = this.still ? 0 : 0.6 + Math.min(1.6, o.mist) * 0.7; }
  }

  /* Vapour: a fast dense jet from the vent, a slow body that rolls and spreads, and scent lifting off the clothes */
  puffOut(o, dt) {
    const S = this.smoke, on = this.still ? Math.min(1, o.mist) : o.mist + this.boost * (this.cat && !this.cat.size ? 0 : 0.9), P = o.plume, root = this.live.root, m = root.matrixWorld;
    const top = new V(0, 1.24, 0).applyMatrix4(m), dir = new V(0, 1, 0).transformDirection(m), side = new V(1, 0, 0).transformDirection(m);
    const at = () => top.clone().addScaledVector(side, (Math.random() - 0.5) * 0.42).addScaledVector(dir, 0.03);
    const n = (this.phone ? 0.62 : 1) * (this.thin || 1);
    if (on > 0.03 && o.open < 0.05 && o.away < 0.1) {
      const w = smooth(o.dock); // on the stand the cloud fans out, half of it behind the clothes
      const fan = w > 0.4 ? () => { const x = (Math.random() - 0.5) * 7.4, z = Math.random() < 0.5 ? -1.9 : 0.9; return (q, d) => { const k = Math.min(1, q.age * 2.2); q.v.x += (top.x + x - q.x.x) * d * 1.5 * k; q.v.z += (z - q.x.z) * d * 2 * k; }; } : undefined;
      S.emit({ id: 'jet', rate: 24 * n * Math.min(1.5, on), at, dir, speed: 2.1 * P, spread: 0.12, size: [0.2, (0.95 - 0.35 * w) * P], life: 1.35 - 0.45 * w, rise: 0.25 * P, alpha: 0.85, swirl: 0.7 * P, drag: 1.25 }, dt);
      S.emit({ id: 'body', rate: (21 + 13 * w) * n * Math.min(1.5, on), at, dir, speed: (1.75 - 0.35 * w) * P, spread: 0.26, size: [0.24, (1.75 - 0.75 * w) * P], life: 2.9 + 1.1 * w, rise: (0.34 + 0.12 * w) * P, alpha: 0.6 - 0.2 * w, swirl: 1.15 * P, drag: 1.05, push: fan }, dt);
    }
    if (this.held > 0.03 && o.away > 0.5 && this.clothes.ready) {
      S.emit({ id: 'cloth', rate: 34 * n * this.held ** 1.5, at: () => this.clothes.point().add(new V(0, 0, 0.35)), dir: UP, speed: 0.35, spread: 0.6, size: [0.7, 2.3], life: 3.2, rise: 0.32, alpha: 0.12 + 0.34 * this.held, swirl: 0.55, drag: 0.8 }, dt);
    }
    if (dt > 0) S.step(dt, this.time);
  }

  /* The pocket at the end of the story: kandura cotton simulated with the device's weight in it (public/fx/pocket.bin) */
  makeCloth() {
    const weave = document.createElement('canvas'); weave.width = weave.height = 128;
    const c = weave.getContext('2d'); c.fillStyle = '#777'; c.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 4) for (let x = 0; x < 128; x += 4) { const v = ((x + y) / 4) % 2 ? 165 : 90; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x, y, 3.4, 3.4); }
    const wt = new THREE.CanvasTexture(weave); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(60, 41); wt.anisotropy = 8;
    const wp = wt.clone(); wp.repeat.set(7.6, 8.2);
    this.clothMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, bumpMap: wt, bumpScale: 0.22, roughness: 0.85, sheen: 0.35, sheenRoughness: 0.6, sheenColor: '#fff6ea', envMapIntensity: 0.56, side: THREE.DoubleSide });
    this.patchMat = this.clothMat.clone(); this.patchMat.bumpMap = wp;
    this.threadMat = new THREE.MeshStandardMaterial({ roughness: 0.7 });
    this.cloth = new THREE.Group(); this.cloth.visible = false; this.scene.add(this.cloth);
    fetch('/fx/pocket.bin').then((r) => { if (!r.ok) throw new Error('pocket'); return r.arrayBuffer(); }).then((buf) => {
      const d = readCloth(buf, 1 / 3200), first = d.side.indexOf(1), split = d.idx.findIndex((i) => i >= first), tone = new Float32Array(d.n * 3);
      for (let i = 0; i < d.n; i++) { const v = Math.pow(d.ao[i] / 255, 1.35); tone[i * 3] = 0.42 + 0.58 * v; tone[i * 3 + 1] = 0.34 + 0.66 * v; tone[i * 3 + 2] = 0.28 + 0.72 * v; }
      d.g.setAttribute('color', new THREE.BufferAttribute(tone, 3)); d.g.addGroup(0, split, 0); d.g.addGroup(split, Infinity, 1);
      this.cloth.add(new THREE.Mesh(d.g, [this.clothMat, this.patchMat]));
      // stitching follows the settled patch: 49 x 52 points, rows from the opening down
      const NX = 48, NY = (d.n - first) / (NX + 1) - 1, P = (i, j) => { const k = (first + j * (NX + 1) + i) * 3; return new V(d.pos[k], d.pos[k + 1], d.pos[k + 2]); };
      const at = (u, v) => { const x = Math.min(NX - 1e-4, Math.max(0, u * NX)), y = Math.min(NY - 1e-4, Math.max(0, v * NY)), i = Math.floor(x), j = Math.floor(y); return P(i, j).lerp(P(i + 1, j), x - i).lerp(P(i, j + 1).lerp(P(i + 1, j + 1), x - i), y - j).add(new V(0, 0, 0.007)); };
      const run = (f, n) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), e = 0.035, spots = [];
      for (const line of [run((t) => at(e, t * 0.965), 50), run((t) => at(e + t * (1 - 2 * e), 0.965), 40), run((t) => at(1 - e, 0.965 * (1 - t)), 50), run((t) => at(e + t * (1 - 2 * e), 0.105), 60), run((t) => at(e + t * (1 - 2 * e), 0.016), 60)]) {
        const cv = new THREE.CatmullRomCurve3(line), n = Math.round(cv.getLength() / 0.034); for (let i = 0; i < n; i++) spots.push([cv.getPointAt((i + 0.5) / n), cv.getTangentAt((i + 0.5) / n)]);
      }
      const inst = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.0042, 0.02, 3, 6), this.threadMat, spots.length), m = new THREE.Matrix4(), qt = new THREE.Quaternion();
      spots.forEach(([a, t], i) => { qt.setFromUnitVectors(UP, t); m.compose(a, qt, new V(1, 1, 1)); inst.setMatrixAt(i, m); });
      inst.frustumCulled = false; this.cloth.add(inst); this.clothReady = true;
    }).catch((x) => console.warn('pocket', x));
  }

  resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    // Sharp on every screen: match the display (up to 2x, 2.5x on phones) and draw standard displays at 1.5x
    this.best = this.phone ? Math.min(2.5, Math.max(1.5, devicePixelRatio)) : Math.min(2, Math.max(1.5, devicePixelRatio));
    this.ratio = Math.min(this.ratio ?? this.best, this.best);
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(w, h); const b = this.renderer.getDrawingBufferSize(new THREE.Vector2()); this.fogRT.setSize(Math.ceil(b.x / 2), Math.ceil(b.y / 2));
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.bg.uniforms.asp.value = w / h;
    const fit = [w, h, this.dir].join(); if (fit !== this.wordFit) { this.wordFit = fit; this.words2.forEach((W) => this.paintWord(W)); }
  }

  pose(p) {
    const K = this.camera.aspect > 0.95 ? WIDE : TALL;
    const i = Math.min(STOPS - 2, Math.max(0, Math.floor(p))), t = smooth((p - i - 0.14) / 0.72);
    const at = (k) => (typeof k.y === 'string' ? ANCHOR[k.y] + TRAVEL[k.y][0] : k.y);
    const a = K[i], b = K[i + 1], o = { y: lerp(at(a), at(b), t) };
    // in Arabic the text sits on the right, so close-ups lean the other way
    const lean = (k, n) => (n > 1 && n < STOPS - 1 ? k.lean * this.dir : k.lean);
    for (const k of KEYS) o[k] = lerp(a[k], b[k], t);
    o.lean = lerp(lean(a, i), lean(b, i + 1), t); o.ox *= this.dir; if (K === WIDE && this.dir > 0) o.ox -= 0.075 * o.word; o.gx *= this.dir;
    const L = STOPS - 1;
    // the clothes take up scent at the stand and the puff, then give it back day by day
    o.held = p > AT.days - 0.55 ? [1, 0.68, 0.42, 0.22][this.day ?? 0] : 0.45 * smooth((p - AT.stand + 0.2) / 0.8);
    // the pocket arrives, then the device drops in
    o.cloth = smooth((p - L + 0.7) / 0.36); o.tuck = smooth((p - L + 0.4) / 0.34);
    // squarer laptops: keep the wide views inside the screen
    if (K === WIDE && this.camera.aspect < 1.6) o.d *= lerp(1, 1.6 / this.camera.aspect, i === 1 ? 1 - t : i === 0 ? t : 0);
    return o;
  }

  frame(now) {
    this.raf = requestAnimationFrame(this.frame);
    const real = (now - this.last) / 1000, dt = Math.min(0.05, real); this.last = now;
    if (!this.active) return;
    this.pace(real);
    this.step(dt); this.draw();
  }

  /* Keep it smooth: thin the vapour first, then ease resolution, and go back up when there is room.
     Long gaps (background tab, page still loading) say nothing about speed, so they are ignored. */
  pace(real) {
    if (real > 0.1 || document.hidden) { this.calm = 0; return; }
    this.slow = (this.slow || 0.016) * 0.96 + real * 0.04; this.calm = (this.calm || 0) + 1;
    if (this.calm < 120) return;
    const low = Math.max(1, Math.min(this.best, 1.5));
    if (this.slow > 0.027) { if ((this.thin || 1) > 0.55) this.thin = (this.thin || 1) - 0.22; else if (this.ratio > low) { this.ratio = Math.max(low, this.ratio - 0.25); this.dips = (this.dips || 0) + 1; this.resize(); } this.calm = 0; }
    else if (this.slow < 0.0195 && this.calm > 300 && this.ratio < this.best && (this.dips || 0) < 3) { this.ratio = Math.min(this.best, this.ratio + 0.25); this.calm = 0; this.resize(); }
  }

  step(dt) {
    if (!this.still) this.time += dt;
    const ease = (k) => 1 - Math.exp(-dt * k);
    this.pos = this.still ? this.target : lerp(this.pos, this.target, ease(7));
    const o = this.cat ? this.catalogPose(dt, ease) : this.pose(this.pos), U = this.bg.uniforms;
    this.pointer.sx = lerp(this.pointer.sx, this.pointer.x, ease(3)); this.pointer.sy = lerp(this.pointer.sy, this.pointer.y, ease(3));
    this.boost = Math.max(0, this.boost - dt * 0.55);
    if (this.wipe < 1) this.wipe = Math.min(1, this.wipe + dt / 1.3);

    for (const [k, [ay, az]] of Object.entries(TRAVEL)) {
      // the two shell halves slide off along the axis for the close-ups
      this.P[k].position.set(0, (ay - (k === 'pod' ? o.drop * 2.2 : 0) + (Math.sign(az) * 9 + (k === 'crown' ? 2.5 : 'board battery fan base'.includes(k) ? -3 : 0)) * o.clear) * o.open - (k === 'front' ? o.panel * 6 : 0), az * o.open + (k === 'front' ? smooth(o.panel * 5) * 0.8 : 0));
    }
    const P = this.P;
    if (!this.cat) for (const [k, part] of [['crown', P.crown], ['disc', P.disc]]) { // lift the vent, take out the oud disc
      const l = smooth(o.lid); part.position.x += k === 'disc' ? l * 0.98 * this.dir * -1 : 0; part.position.y += l * (k === 'disc' ? 0.12 : 0.86); part.position.z += k === 'disc' ? l * 0.55 : 0; part.rotation.x = k === 'disc' ? l * 0.75 : 0;
    }
    if (this.card) { const k = smooth(o.card); this.card.visible = k > 0.01; this.card.position.set((1.36 + (1 - k) * 3) * this.dir, -0.071, -0.1); }
    if (this.cat) this.arrange(o);
    const float = this.still ? 0 : Math.sin(this.time * 0.8) * 0.02;
    this.gx.rotation.x = o.tilt + this.pointer.sy * 0.06;
    this.gz.rotation.z = o.lean + float * 0.5 * (1 - o.dock);
    this.dev.root.rotation.y = o.spin + this.pointer.sx * 0.16 * (1 - o.dock * 0.6) + float * (1 - o.dock);

    this.placeWords(o);
    const cam = this.camera, half = Math.tan((cam.fov * Math.PI) / 360) * o.d;
    cam.position.set(0, 0, o.d); cam.updateMatrixWorld();
    this.gx.position.set(0, 0, 0); this.gx.updateMatrixWorld(true);
    const f = new V(0, o.y, 0).applyMatrix4(this.dev.root.matrixWorld);
    this.gx.position.set(o.ox * half * cam.aspect - f.x, o.oy * half - f.y + float * (1 - o.dock) - o.away * half * 2.2 + o.cloth * (0.12 + (1 - o.tuck) * 1.9), -f.z);
    this.gx.updateMatrixWorld(true);

    this.cloth.visible = o.cloth > 0.002;
    if (this.cloth.visible) {
      this.cloth.position.set(o.ox * half * cam.aspect, o.oy * half + 0.15 - (1 - o.cloth) * 11, 0);
      this.cloth.rotation.z = -0.02;
    }

    const flicker = this.still ? 1 : 0.9 + 0.1 * Math.sin(this.time * 9) * Math.sin(this.time * 5.3);
    const heat = (o.heat + this.boost * 0.9) * flicker, D = this.dev;
    D.M.coil.emissiveIntensity = 0.3 + heat * 0.75; D.M.coilLow.emissiveIntensity = 0.2 + heat * 0.38; D.M.halo.opacity = Math.min(0.9, heat * 0.26); this.P.ember.intensity = heat * 0.12;
    if (D.M.resin) D.M.resin.emissiveIntensity = 0.015 + heat * 0.03; D.M.hold.uniforms.uTime.value = this.time; D.M.oil.uniforms.uHeat.value = Math.min(0.55, heat * 0.12 + this.boost * 0.16) * (1 - o.open * 0.7);

    if (this.cat) this.follow(o, float);
    this.tellTime(dt);
    const at = this.live.root.getWorldPosition(new V()); this.key.target.position.copy(at); this.key.position.set(at.x - 4, at.y + 5, at.z + 6);

    this.day = this.dayPick ?? Math.min(3, Math.max(0, Math.floor((this.pos - AT.days + 0.38) / 0.19)));
    if (this.day !== this.lastDay) { this.lastDay = this.day; this.onDay?.(this.day); }
    const work = Math.max(o.panel, Math.min(1, o.mist * 0.6), this.boost * 0.6);
    this.spinning = lerp(this.spinning || 0, this.still ? 0 : work, ease(3));
    for (const r of this.live.P.rotors) r.rotation.y += dt * (1.5 + this.spinning * 16);
    this.stand.visible = o.dock > 0.01; this.stand.position.y = -(1 - o.dock) * 9;
    this.dress(o, half, dt);
    if (!this.still) this.puffOut(o, dt);
    else { // reduced motion: one settled cloud per view, no movement
      const key = [this.pos.toFixed(1), this.day, this.cat?.size, this.cat?.view, this.smoke.ready, this.clothes.ready, this.scent.id].join();
      if (key !== this.stillKey) { this.stillKey = key; this.smoke.clear(); for (let i = 0; i < 70; i++) this.puffOut(o, 0.05); }
    }

    U.glow.value.set(o.ox * cam.aspect * 0.9, o.oy * 0.5 + 0.05); U.wipe.value = this.wipe; U.dir.value = this.dir; U.shade.value = 1 - 0.75 * smooth(1 - Math.abs(this.pos - 1)) * (this.pos > 0.5 ? 1 : 0.6); if (this.cat) U.shade.value = 0; U.t.value = this.time;
    U.shift.value.set(this.pointer.sx * 0.03, -this.pointer.sy * 0.03 - 0.08);
    if (!this.cat) this.dev.M.oil.uniforms.uOil.value.lerp(this.oilGoal, ease(4)); this.dev.M.oil.uniforms.uTime.value = this.time;

    if (this.onLabels) {
      const on = smooth(1 - Math.abs(this.pos - 1) * 3.2), w = this.host.clientWidth, h = this.host.clientHeight;
      this.onLabels(on, Object.keys(ANCHOR).map((k) => {
        const v = new V(0, ANCHOR[k] + TRAVEL[k][0], 0).applyMatrix4(this.dev.root.matrixWorld).project(cam);
        return [(v.x * 0.5 + 0.5) * w, (-v.y * 0.5 + 0.5) * h];
      }));
    }
  }

  /* ---------------- catalog page ---------------- */
  makeCatalog() {
    const mini = buildDevice({ mini: true });
    this.gm = new THREE.Group(); this.gm.scale.setScalar(0.8); this.gm.add(mini.root); this.scene.add(this.gm);
    this.sides = [0, 1, 2, 3].map(() => {
      const g = new THREE.Group(), M = { ...this.dev.M, oil: this.dev.M.oil.clone() };
      buildPodInto(g, M, 0); g.scale.setScalar(0.001); this.scene.add(g);
      return { g, M, k: 0, want: 0 };
    });
    this.cat = { mini, size: null, xP: -0.72, xM: 0.8, d: 9.5, swap: 2, demo: -1, spin: -0.45, drag: 0, vel: 0, lift: 0, rise: 0, panel: 0, press: 0, heat: 0.15, mist: 0, wear: 0, soak: 0, view: 'device', timed: false, back: false };
    const el = this.renderer.domElement; el.style.touchAction = 'pan-y'; el.style.cursor = 'grab';
    let last = null;
    el.addEventListener('pointerdown', (e) => { last = e.clientX; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; });
    el.addEventListener('pointermove', (e) => { if (last === null) return; const dx = (e.clientX - last) * 0.011; last = e.clientX; this.cat.drag += dx; this.cat.vel = dx; });
    const up = () => { last = null; el.style.cursor = 'grab'; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }

  chooseDevice(size) { const c = this.cat; if (c.size === size) return; c.size = size; this.live = size === 'mini' ? c.mini : this.dev; c.drag = 0; if (size) this.boost = 1.2; }

  // The pod physically swaps: crown swings away, old pod out, new one in, crown back, a puff to finish.
  insert(s, label) {
    const c = this.cat; this.label = label; this.setScent(s, false, true);
    c.next = s.oil; if (this.still) { this.paint(s.oil); return; }
    if (c.swap >= 1) c.swap = 0; else if (c.swap > 0.45) c.swap = 0.3;
  }
  engrave(text) { for (const d of [this.dev, this.cat.mini]) d.P.engrave(text); }
  face(back) { this.cat.back = back; this.cat.drag = 0; if (back) this.view('device'); }
  timer(min) { this.cat.timed = min !== null; if (min !== null) this.setTimer(min); }
  paint(oil) { this.oilGoal = new THREE.Color(oil); for (const d of [this.dev, this.cat.mini]) d.M.oil.uniforms.uOil.value.set(oil); }
  showPods(oils) { this.sides.forEach((s, i) => { s.want = oils[i] ? 1 : 0; if (oils[i]) s.M.oil.uniforms.uOil.value.set(oils[i]); }); }
  demo() { this.view('device'); this.cat.back = false; this.cat.demo = 0; this.cat.drag = 0; }
  view(v) { this.cat.view = v; if (v === 'clothes') { this.cat.demo = -1; this.cat.gap = 0; this.cat.step = -1; this.onDemo?.(-1); } }

  catalogPose(dt, ease) {
    const c = this.cat, one = !!c.size, tall = this.camera.aspect < 0.95, wide = this.camera.aspect;
    c.vel *= Math.exp(-dt * 5); c.drag += c.vel * 0.5; if (!c.vel || Math.abs(c.vel) < 0.0004) c.drag *= Math.exp(-dt * 0.5);

    let lift = 0, rise = 0, panel = 0, press = 0, heat = 0.15, mist = one ? (c.back ? 0.35 : c.timed && this.minutes ? 1.4 : 0.85) : 0, zoom = c.back && !tall ? 0.86 : 1;
    if (c.swap < 1) {
      const before = c.swap; c.swap += dt / 1.7; const t = c.swap;
      lift = smooth(t / 0.28) * (1 - smooth((t - 0.76) / 0.22));
      rise = smooth((t - 0.16) / 0.28) * (1 - smooth((t - 0.52) / 0.26)); mist = 0;
      if (before < 0.48 && t >= 0.48) this.paint(c.next);
      if (t >= 1) this.boost = 1.3;
    }
    if (c.demo >= 0) {
      c.demo += dt; const t = c.demo;
      panel = smooth(t / 1.1) * (1 - smooth((t - 9) / 1)); lift = Math.max(lift, 0); zoom = 1 + 0.06 * panel;
      press = smooth((t - 1.6) / 0.35) * (1 - smooth((t - 8.4) / 0.4));
      heat = 0.15 + 1.5 * smooth((t - 2.6) / 1.4) * (1 - smooth((t - 8.4) / 0.8));
      mist = 1.8 * smooth((t - 5) / 1.4) * (1 - smooth((t - 8.8) / 1)); c.gap = 0.3 * panel;
      const step = t > 10 ? -1 : t < 2.6 ? 0 : t < 5 ? 1 : t < 7.4 ? 2 : 3;
      if (step !== c.step) { c.step = step; this.onDemo?.(step); }
      if (t > 10) { c.demo = -1; c.gap = 0; }
    }
    Object.assign(c, { lift, rise, panel, press });
    c.heat = lerp(c.heat, heat, ease(8)); c.mist = lerp(c.mist, mist, ease(6));
    c.xP = lerp(c.xP, one ? (c.size === 'pocket' ? 0 : -4.5 - c.wear * 9) : -0.74, ease(4));
    c.xM = lerp(c.xM, one ? (c.size === 'mini' ? 0 : 4.5 + c.wear * 9) : 0.72, ease(4));
    // fit devices and side pods to whatever shape the panel is
    const need = one ? (this.sides.some((s) => s.want) ? 1.5 : 1.0) : 1.55, high = one ? 2.2 : 1.6;
    const tan = Math.tan((this.camera.fov * Math.PI) / 360);
    c.d = lerp(c.d, (Math.max(high, need / wide) / tan) * zoom, ease(3.5));
    c.spin = lerp(c.spin, c.back ? Math.PI - 0.16 + (this.still ? 0 : Math.sin(this.time * 0.5) * 0.16) : c.demo >= 0 ? -0.3 : -0.45 + (this.still ? 0 : Math.sin(this.time * 0.35) * 0.25), ease(3));
    // on-clothes view: the chosen device on its stand under a kandura
    c.wear = lerp(c.wear, c.view === 'clothes' && one ? 1 : 0, ease(2.6)); const w = smooth(c.wear);
    c.soak = c.view === 'clothes' && one ? Math.min(1, c.soak + dt / 6) : 0;
    const far = Math.max(tall ? 7.4 : 6.1, 2.1 / wide) / tan;
    return { ...REST, y: 0, d: lerp(c.d, far, w), ox: 0, oy: lerp(one ? (tall ? 0.09 : 0.02) : -0.1, tall ? -0.22 : -0.42, w), dock: w, plume: 1 + w * 1.2, gx: 0, gy: tall ? 0.8 : 0.82, gs: 1, gv: w, held: 0.5 * c.soak * w, tilt: 0.16, lean: 0, spin: c.spin + c.drag, open: 0, clear: 0, mist: c.mist * (1 + w * 1.4), heat: c.heat, cloth: 0, tuck: 1 };
  }

  arrange() {
    const c = this.cat;
    for (const d of [this.dev, c.mini]) {
      const on = d === this.live && c.size, P = d.P, k = on ? 1 : 0;
      const L = c.lift * k, g = (c.gap || 0) * k;
      for (const part of [P.crown, P.disc, P.core]) { part.position.set(L * 1.25, L * 0.95 + (part === P.crown ? g * 2.1 : part === P.disc ? g * 1.3 : g * 0.4), 0); part.rotation.z = -L * 0.6; }
      P.pod.position.y = c.rise * k * 1.15;
      P.front.position.set(-c.panel * k * 1.25, -c.panel * k * 0.35, c.panel * k * 0.7); P.front.rotation.y = -c.panel * k * 0.5;
      P.button.position.x = 0.564 - c.press * k * 0.028;
    }
  }

  follow(o, float) {
    const c = this.cat, base = this.gx.position.clone();
    this.gx.position.x += c.xP; this.gx.updateMatrixWorld(true);
    this.gm.position.set(base.x + c.xM, base.y - (c.size ? 0 : 0.25), base.z); this.gm.rotation.x = o.tilt;
    c.mini.root.rotation.y = this.dev.root.rotation.y; this.gm.updateMatrixWorld(true);
    this.gx.visible = c.xP > -4; this.gm.visible = c.xM < 4;
    for (const part of [this.stand]) if (part.parent !== this.live.root) this.live.root.add(part);
    const M = c.mini.M; M.hold.uniforms.uTime.value = this.time; M.coilLow.emissiveIntensity = 0.2 + o.heat * 0.38; M.oil.uniforms.uTime.value = this.time; M.coil.emissiveIntensity = 0.3 + o.heat * 0.75; M.halo.opacity = Math.min(0.9, o.heat * 0.26);
    c.mini.P.ember.intensity = this.live === c.mini ? o.heat * 0.12 : 0; if (this.live !== this.dev) this.P.ember.intensity = 0;
    const spot = [[-1.08, -0.72], [1.08, -0.72], [-1.12, 0.5], [1.12, 0.5]];
    this.sides.forEach((s, i) => {
      const hide = c.demo >= 0 || c.lift > 0.02 && i % 2; s.k = lerp(s.k, s.want && c.size && !(c.demo >= 0) && c.wear < 0.05 ? 1 : 0, 0.12);
      s.g.visible = s.k > 0.01; s.g.scale.setScalar(Math.max(0.001, s.k * (hide ? 0.62 : 0.68)));
      s.g.position.set(spot[i][0], spot[i][1] + base.y + Math.sin(this.time * 1.1 + i * 1.7) * 0.03 - (1 - s.k) * 0.6, 0.1);
      s.g.rotation.set(0.2, this.time * 0.25 + i, (i % 2 ? -1 : 1) * 0.14); s.M.oil.uniforms.uTime.value = this.time;
    });
  }

  dispose() {
    cancelAnimationFrame(this.raf); this.ro.disconnect(); window.removeEventListener('pointermove', this.onMove);
    this.scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => m.dispose()); });
    this.env?.dispose(); this.fogRT.dispose(); this.mask.dispose(); this.lay.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); this.smoke.dispose(); this.smoke.geo.dispose(); this.smoke.mat.dispose(); this.pmrem.dispose(); this.renderer.dispose(); this.renderer.domElement.remove();
  }
}
