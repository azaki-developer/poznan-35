// Things drawn on top of the city: the walk, energy bars, rings, shade outlines, free spots, mist, leaves.
import * as T from '../lib/three-game.js?v=88e8826e';
import { shadeOval } from './field.js?v=9b4532af';
import { atlas } from './sprites.js?v=9b4532af';

const BEHIND = 6, FRONT = 3;                  // three.js depth tests: greater, less or equal
// the colours of the walk: sun, sun on wide hot paving, shade, avenue, sail
export const LINE = { sun: '#ff6a1f', hot: '#d11a2a', shade: '#2f86e0', avenue: '#17a86b', sail: '#9a8fe0' };
export class Walks {
  constructor(scene) { this.g = new T.Group(); this.m = []; scene.add(this.g); this.t = { value: 0 }; this.a = { value: 1 }; }
  set(routes) {
    for (const o of this.m) { o.g.dispose(); this.g.remove(...o.o); } this.m = []; const list = Object.values(routes);
    list.forEach((r, n) => {
      const twin = list.some(q => q !== r && Math.abs(q.len - r.len) < 1 && Math.hypot(q.a[0] - r.a[(r.n - 1) * 4], q.a[1] - r.a[(r.n - 1) * 4 + 1]) < 2), w = twin ? .95 : 1.35, off = twin ? -1.05 : 0, P = new Float32Array(r.n * 6), U = new Float32Array(r.n * 4), S = new Float32Array(r.n * 6), I = [], hot = r.hot || []; for (let i = 0; i < r.n; i++) S[i * 6 + 2] = S[i * 6 + 5] = hot[i] ? 1 : 0;
      for (let i = 0; i < r.n; i++) { const a = r.a, j = Math.max(0, i - 1), k = Math.min(r.n - 1, i + 1), dx = a[k * 4] - a[j * 4], dz = a[k * 4 + 1] - a[j * 4 + 1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; for (const s of [0, 1]) { const o = off + (s ? w : -w), c = i * 2 + s; P.set([a[i * 4] + nx * o, a[i * 4 + 2] + .2 + n * .03, a[i * 4 + 1] + nz * o], c * 3); U.set([r.s[i], s ? 1 : -1], c * 2); } if (i) { const c = i * 2; I.push(c - 2, c, c - 1, c - 1, c, c + 1); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); const sa = new T.BufferAttribute(S, 3); sa.setUsage(T.DynamicDrawUsage); g.setAttribute('sunA', sa); g.setIndex(I);
      const o = [false, true].map(x => { const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, depthFunc: x ? BEHIND : FRONT, polygonOffset: true, polygonOffsetFactor: x ? 0 : -3, polygonOffsetUnits: x ? 0 : -8, uniforms: { t: this.t, al: this.a, L: { value: r.len }, k: { value: x ? .3 : 1 }, K: { value: ['sun', 'hot', 'shade', 'avenue', 'sail'].map(k => new T.Color(LINE[k])) } },
        vertexShader: 'attribute vec3 sunA;varying vec2 q;varying vec3 s;void main(){q=uv;s=sunA;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec2 q;varying vec3 s;uniform float t,al,L,k;uniform vec3 K[5];void main(){vec3 H=mix(K[0],K[1],smoothstep(.3,.7,s.z)),C=s.y<.5?K[2]:s.y<1.5?K[3]:K[4];float c=fract((q.x+abs(q.y)*1.3-t*4.)/5.),w=smoothstep(0.,.05,c)*(1.-smoothstep(.36,.42,c)),e=1.-smoothstep(.82,1.,abs(q.y));vec3 b=mix(C,H,smoothstep(.35,.65,s.x));b=mix(b,vec3(1.),w*.62);float f=smoothstep(0.,4.,q.x)*smoothstep(0.,3.,L-q.x);gl_FragColor=vec4(b,al*k*f*max(e*.72,w*.95*e));\n#include <colorspace_fragment>\n}' })); m.renderOrder = x ? 3 : 2; m.frustumCulled = false; this.g.add(m); return m; });
      this.m.push({ r, g, sa, o });
    });
  }
  /** at(name, i) gives [share of sun, kind of shade: 0 normal, 1 avenue, 2 sail] at point i of a walk */
  update(at) { for (const o of this.m) { const a = o.sa.array; for (let i = 0; i < o.r.n; i++) { const [s, k] = at(o.r.name, i); a[i * 6] = a[i * 6 + 3] = s; a[i * 6 + 1] = a[i * 6 + 4] = k; } o.sa.needsUpdate = true; } }
}
/** energy bars above the heads, always the same size on the screen. put() them in order: the last one lies on top */
const BW = 40, BH = 11, IC = 19;                       // pixels: bar, icon of the need
export class Bars {
  constructor(scene, max = 60) {
    const g = new T.PlaneGeometry(1, 1), A = this.A = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4), B = this.B = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4), map = new T.CanvasTexture(atlas()); map.colorSpace = T.NoColorSpace; map.anisotropy = 4; g.setAttribute('pA', A); g.setAttribute('pB', B); this.u = { px: { value: 1 }, t: { value: 0 }, map: { value: map } }; const W = BW + 30, H = 24;
    // pA: place, energy 0-1. pB: 1 recovers, need (0 none, 1 water, 2 seat, 3 both), opacity, size
    this.m = new T.InstancedMesh(g, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: `attribute vec4 pA,pB;uniform float px,t;varying vec2 q;varying float e;varying vec4 v;void main(){q=(uv-.5)*vec2(${W}.,${H}.);e=pA.w;v=pB;vec4 c=viewMatrix*vec4(pA.xyz,1.);float k=-c.z*px*pB.w*(1.+.17*step(pA.w,.22)*sin(t*14.));c.xy+=q*k;c.y+=9.*k;gl_Position=projectionMatrix*c;}`,
      fragmentShader: `varying vec2 q;varying float e;varying vec4 v;uniform float t;uniform sampler2D map;float box(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
void main(){float need=v.y,r=box(q,vec2(${BW / 2}.,${BH / 2}),4.),a=1.-smoothstep(-.5,.5,r),i=1.-smoothstep(-2.7,-1.7,r),x=(q.x+${BW / 2 - 2}.)/${BW - 4}.;vec3 f=mix(mix(vec3(1.,.2,.14),vec3(1.,.66,.1),smoothstep(.2,.26,e)),vec3(.23,.8,.32),smoothstep(.43,.49,e));f*=.82+.3*smoothstep(-3.5,3.5,q.y);f+=v.x*.32*smoothstep(.55,1.,sin(q.x*.55-t*9.));
float D=step(e,.22);vec3 c=mix(mix(vec3(.06,.07,.09),vec3(1.),D),x<e&&D<.5?f:mix(vec3(.3,.32,.35),x<e?vec3(1.,.86,.2):vec3(.62+.3*sin(t*14.),.05,.04),D),i);if(need>.5){for(int n=0;n<2;n++){float on=n==0?(need<1.5||need>2.5?1.:0.):(need>1.5?1.:0.);if(on<.5)continue;vec2 p=q-vec2(n==1&&need<2.5||n==0?${-BW / 2 - 4}.:${BW / 2 + 4}.,0.);if(abs(p.x)<${IC / 2}&&abs(p.y)<${IC / 2}){vec4 m=texture2D(map,vec2((p.x/${IC}.+.5+float(n))*.5,p.y/${IC}.+.5));c=mix(c,m.rgb,m.a);a=max(a,m.a);}}}gl_FragColor=vec4(c,a*v.z);
}` }), max); this.m.frustumCulled = false; this.m.renderOrder = 9; this.m.count = 0; scene.add(this.m); this.max = max;
  }
  begin() { this.n = 0; }
  put(x, y, z, energy, better, need, a = 1, size = 1) { if (this.n >= this.max) return; this.A.setXYZW(this.n, x, y, z, energy); this.B.setXYZW(this.n++, better, need, a, size); }
  end(px, t) { this.u.px.value = px; this.u.t.value = t; this.m.count = this.n; this.A.needsUpdate = this.B.needsUpdate = true; }
}
export class Rings {
  constructor(scene, max = 60) { const g = new T.RingGeometry(.95, 1.3, 26); g.rotateX(-Math.PI / 2); this.m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12 }), max); this.m.setColorAt(0, new T.Color(1, 1, 1)); this.m.frustumCulled = false; this.m.count = 0; this.m.renderOrder = 4; scene.add(this.m); this.M = new T.Matrix4(); this.max = max; this.c = [new T.Color('#ffffff'), new T.Color('#ff8a2b'), new T.Color('#ff2f1f'), new T.Color('#7cc4ff')]; }
  begin() { this.n = 0; } put(x, y, z, s, c) { if (this.n >= this.max) return; this.M.makeScale(s, 1, s).setPosition(x, y + .26, z); this.m.setMatrixAt(this.n, this.M); this.m.setColorAt(this.n++, this.c[c]); } end() { this.m.count = this.n; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; }
}
/** outline of the shade a tree will give: now, and at the end of the round */
export class ShadePlan {
  constructor(scene, F) { this.F = F; this.N = 44; this.o = [0, 1].map(i => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.N * 6), 3)); const I = []; for (let k = 0; k < this.N; k++) { if (i && k % 2) continue; const a = k * 2, b = (k + 1) % this.N * 2; I.push(a, b, a + 1, a + 1, b, b + 1); } g.setIndex(I); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: i ? '#ffffff' : '#ffffff', transparent: true, opacity: i ? .75 : .95, depthTest: false, depthWrite: false, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scene.add(m); return m; }); }
  /** f(angle) gives the outline point and a point a bit further in */
  ring(i, f, color) { const m = this.o[i], p = m.geometry.attributes.position; for (let k = 0; k < this.N; k++) { const q = f(k / this.N * 6.2832); for (const e of [0, 1]) p.setXYZ(k * 2 + e, q[e * 2], this.F.y(q[e * 2], q[e * 2 + 1]) + .3, q[e * 2 + 1]); } p.needsUpdate = true; m.material.color.set(color); m.visible = true; }
  /** where the shade of a tree or a sail lies: now (white) and at the end (yellow, dashed) */
  show(it, s0, s1, bad) {
    [s0, s1].forEach((s, i) => {
      const color = bad ? '#ff3b2e' : i ? '#ffe28a' : '#ffffff'; let c; if (it.t === 'sail') { const k = (it.h - 1.6) / s.y, X = it.x - s.x * k, Z = it.z - s.z * k, S = Math.sin(it.dir), C = Math.cos(it.dir), a = it.w / 2, b = it.d / 2; c = [X, Z]; this.ring(i, t => { const u = Math.cos(t), v = Math.sin(t), m = 1 / Math.max(Math.abs(u), Math.abs(v)), o = []; for (const n of [0, i ? .3 : .42]) { const l = u * m * (a - n), w = v * m * (b - n); o.push(X + S * l + C * w, Z + C * l - S * w); } return o; }, color); }
      else { const o = shadeOval(it.h, it.r, s), L = Math.min(o.L, 26); c = [it.x + o.dx, it.z + o.dz]; this.ring(i, t => { const q = []; for (const e of [0, 1]) { const f = 1 - e * (i ? .28 : .34) / o.W * 1.1, u = Math.cos(t) * L * f, w = Math.sin(t) * o.W * f; q.push(c[0] + o.ux * u - o.uz * w, c[1] + o.uz * u + o.ux * w); } return q; }, color); } this['c' + i] = c; }); if (bad) this.o[1].visible = false;
  }
  disc(x, z, R, bad) { const m = this.o[0], p = m.geometry.attributes.position; for (let k = 0; k < this.N; k++) { const a = k / this.N * 6.2832; for (const e of [0, 1]) { const f = R - e * .4, X = x + Math.cos(a) * f, Z = z + Math.sin(a) * f; p.setXYZ(k * 2 + e, X, this.F.y(X, Z) + .3, Z); } } p.needsUpdate = true; m.material.color.set(bad ? '#ff3b2e' : '#ffffff'); m.visible = true; this.o[1].visible = false; }
  hide() { for (const m of this.o) m.visible = false; }
}
/** small dots where the thing in your hand can stand */
export class Dots {
  constructor(scene, max = 900) { const g = new T.CircleGeometry(.34, 8); g.rotateX(-Math.PI / 2); this.m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12 }), max); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 4; scene.add(this.m); this.max = max; this.M = new T.Matrix4(); }
  set(P, k = 1) { const n = Math.min(this.max, P.length); for (let i = 0; i < n; i++) this.m.setMatrixAt(i, this.M.makeScale(k, 1, k).setPosition(P[i][0], P[i][1] + .22, P[i][2])); this.m.count = n; this.m.instanceMatrix.needsUpdate = true; this.m.visible = n > 0; } hide() { this.m.visible = false; }
}
/** soft white puffs: fine mist */
export class Mist {
  constructor(scene, max = 90) {
    const g = new T.PlaneGeometry(1, 1), A = this.A = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4), B = this.B = new T.InstancedBufferAttribute(new Float32Array(max), 1); g.setAttribute('pA', A); g.setAttribute('pB', B); this.m = new T.InstancedMesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute vec4 pA;attribute float pB;varying vec2 q;varying float v;void main(){q=uv*2.-1.;v=pB;vec4 c=viewMatrix*vec4(pA.xyz,1.);c.xy+=position.xy*pA.w;gl_Position=projectionMatrix*c;}', fragmentShader: 'varying vec2 q;varying float v;void main(){float d=1.-dot(q,q);if(d<0.)discard;gl_FragColor=vec4(.96,.99,1.,d*d*v);}' }), max); this.m.frustumCulled = false; this.m.renderOrder = 7; this.m.count = 0; scene.add(this.m); this.p = []; this.max = max;
  }
  puff(x, y, z, n = 1, v = 1, zoom = 1) { for (let i = 0; i < n && this.p.length < this.max; i++) { const r = Math.random; this.p.push({ x: x + (r() - .5) * 3.2 * zoom, y: y + r() * 1.2, z: z + (r() - .5) * 1.6 * zoom, vx: (r() - .5) * 1.5 * v, vy: -1.3 - r() * 1.3, vz: (r() - .5) * 1.5 * v, l: 1, k: .75 + r() * .5, s: (1.3 + r() * 1.3) * zoom }); } }
  step(dt) { let n = 0; this.p = this.p.filter(p => (p.l -= dt * p.k) > 0); for (const p of this.p) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; this.A.setXYZW(n, p.x, p.y, p.z, p.s * (2 - p.l)); this.B.setX(n++, .5 * Math.min(1, p.l * 2) * Math.min(1, (1 - p.l) * 6)); } this.m.count = n; if (n) this.A.needsUpdate = this.B.needsUpdate = true; }
}
/** little leaves that fly up when something is planted or won */
export class Leaves {
  constructor(scene, max = 160) { this.m = new T.InstancedMesh(new T.PlaneGeometry(.55, .34), new T.MeshBasicMaterial({ side: T.DoubleSide }), max); this.m.setColorAt(0, new T.Color(1, 1, 1)); this.m.frustumCulled = false; this.m.count = 0; scene.add(this.m); this.p = []; this.max = max; this.D = new T.Object3D(); }
  burst(x, y, z, n, k = ['#8fc255', '#b8dc72', '#5f9a3c'], v = 1) { for (let i = 0; i < n && this.p.length < this.max; i++) { const a = Math.random() * 6.28, s = (2 + Math.random() * 5) * v; this.p.push({ x, y, z, vx: Math.cos(a) * s, vy: (4 + Math.random() * 7) * v, vz: Math.sin(a) * s, a: Math.random() * 6, b: Math.random() * 6, l: 1.1 + Math.random() * .7, s: .7 + Math.random() * .9, c: new T.Color(k[i % k.length]) }); } }
  step(dt) { let n = 0; for (const p of this.p) { p.l -= dt; if (p.l <= 0) continue; p.vy -= 13 * dt; p.vx *= .97; p.vz *= .97; if (p.vy < -2.4) p.vy = -2.4; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += 5 * dt; p.b += 3 * dt; const D = this.D; D.position.set(p.x, p.y, p.z); D.rotation.set(p.a, p.b, 0); D.scale.setScalar(p.s * Math.min(1, p.l * 3)); D.updateMatrix(); this.m.setMatrixAt(n, D.matrix); this.m.setColorAt(n++, p.c); } this.p = this.p.filter(p => p.l > 0); this.m.count = n; if (n) { this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; } }
}
