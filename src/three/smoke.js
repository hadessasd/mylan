import * as THREE from 'three';

/* Thick scented vapour. Each particle plays a 64-frame ray-marched puff (public/fx/smoke.webp):
   R = light from the front left, G = light from behind, A = density. */
const V = THREE.Vector3;
const rand = (a, b) => a + Math.random() * (b - a);

export class Smoke {
  constructor(max = 260) {
    this.max = max; this.p = []; this.debt = {};
    const quad = new THREE.PlaneGeometry(1, 1), g = (this.geo = new THREE.InstancedBufferGeometry());
    g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage); // xyz, size
    this.b = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage); // life 0-1, turn, alpha, mirror
    g.setAttribute('ia', this.a); g.setAttribute('ib', this.b); g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { map: { value: null }, lit: { value: new THREE.Color('#fffaf2') }, shade: { value: new THREE.Color('#a56a3c') }, rim: { value: new THREE.Color('#ffb060') }, k: { value: 1 }, top: { value: 1 } },
      vertexShader: `attribute vec4 ia,ib; varying vec2 vu; varying vec3 vb; varying float vy,vl;
        void main(){
          vl=abs(ib.w); vu=vec2(ib.w>0.?uv.x:1.-uv.x,uv.y); vb=ib.xyz;
          vec4 mv=modelViewMatrix*vec4(ia.xyz,1.); float c=cos(ib.y),s=sin(ib.y);
          mv.xy+=mat2(c,s,-s,c)*position.xy*ia.w; gl_Position=projectionMatrix*mv; vy=gl_Position.y/gl_Position.w;
        }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 lit,shade,rim; uniform float k,top; varying vec2 vu; varying vec3 vb; varying float vy,vl;
        vec4 cell(float f){ vec2 c=vec2(mod(f,8.),floor(f/8.)); return texture2D(map,(c+vec2(vu.x,1.-vu.y))/8.); }
        void main(){
          float f=clamp(vb.x,0.,.999)*62.; vec4 t=mix(cell(floor(f)),cell(floor(f)+1.),fract(f));
          float a=t.a*vb.z*k*(1.-top*smoothstep(.62,1.02,vy)); if(a<.003) discard;
          float key=smoothstep(.2,.92,t.r)*vl;
          vec3 col=mix(shade,lit,key); col+=rim*pow(t.g,2.4)*.26; col=min(col,vec3(1.04));
          // drawn into its own half-size layer, so encode here and stay premultiplied
          col=mix(col*12.92,1.055*pow(max(col,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,col)); a=min(a,1.); gl_FragColor=vec4(col*a,a);
        }`,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false;
    new THREE.TextureLoader().load('/fx/smoke.webp', (t) => { t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; this.mat.uniforms.map.value = t; this.ready = true; this.onReady?.(); });
  }

  /* e: { id, rate, at(): Vector3, dir: Vector3, speed, spread, size: [from, to], life, rise, alpha, swirl, drag } */
  emit(e, dt) {
    if (!(e.rate > 0)) return;
    let n = (this.debt[e.id] || 0) + e.rate * dt;
    while (n >= 1) {
      n -= 1; if (this.p.length >= this.max) break;
      const s = e.spread, v = e.dir.clone().add(new V(rand(-s, s), rand(-s, s) * 0.5, rand(-s, s) * 0.7)).normalize().multiplyScalar(e.speed * rand(0.75, 1.2));
      const pos = e.at(); // spread births along the frame so fast jets stay continuous
      pos.addScaledVector(v, Math.random() * dt);
      this.p.push({ x: pos, v, age: 0, life: e.life * rand(0.8, 1.25), s0: e.size[0], s1: e.size[1] * rand(0.75, 1.3), turn: rand(-0.7, 0.7), spin: rand(-0.35, 0.35), alpha: e.alpha * rand(0.75, 1), m: Math.random() < 0.5 ? 1 : -1, lum: rand(0.5, 1), rise: e.rise, swirl: e.swirl, drag: e.drag, seed: Math.random() * 100, push: e.push?.() });
    }
    this.debt[e.id] = n;
  }

  step(dt, time) {
    for (const q of this.p) {
      q.age += dt / q.life; const k = Math.exp(-dt * q.drag), w = q.swirl * Math.min(1, q.age * 3);
      // cheap curl-like turbulence: neighbours swirl together
      const { x, y, z } = q.x, f = 1.5 / (0.5 + q.s1);
      q.v.x = q.v.x * k + w * dt * (Math.sin(y * f * 2.1 + time * 0.7) + 0.6 * Math.sin(y * f * 4.3 - time * 1.1 + q.seed));
      q.v.y = q.v.y * k + dt * q.rise + w * dt * 0.5 * Math.sin(x * f * 2.6 - time * 0.9 + q.seed);
      q.v.z = q.v.z * k + w * dt * 0.7 * Math.cos(y * f * 1.9 + x * f - time * 0.6);
      if (q.push) q.push(q, dt);
      q.x.addScaledVector(q.v, dt); q.turn += q.spin * dt * (1 - q.age * 0.6);
    }
    this.p = this.p.filter((q) => q.age < 1); this.draw();
  }

  draw() {
    const A = this.a.array, B = this.b.array, n = this.p.length;
    for (let i = 0; i < n; i++) {
      const q = this.p[i], t = q.age, grow = 1 - Math.pow(1 - t, 2.4), j = i * 4;
      A[j] = q.x.x; A[j + 1] = q.x.y; A[j + 2] = q.x.z; A[j + 3] = (q.s0 + (q.s1 - q.s0) * grow) * 1.5;
      B[j] = 0.04 + t * 0.95; B[j + 1] = q.turn; B[j + 2] = q.alpha * Math.min(1, t * 9) * Math.pow(1 - t, 1.15); B[j + 3] = q.m * q.lum;
    }
    this.geo.instanceCount = n; this.a.needsUpdate = this.b.needsUpdate = true; this.mesh.visible = n > 0 && !!this.ready;
  }
  tint(scent) {
    const U = this.mat.uniforms, glow = new THREE.Color(scent.glow), deep = new THREE.Color(scent.deep);
    U.lit.value.set('#fffaf3').lerp(glow, scent.light ? 0.03 : 0.05); U.shade.value.copy(glow).lerp(deep, scent.light ? 0.7 : 0.5).lerp(new THREE.Color('#fff'), scent.light ? 0.3 : 0.12); U.rim.value.copy(glow);
  }
  clear() { this.p = []; this.draw(); }
  dispose() { this.mat.uniforms.map.value?.dispose(); }
}
