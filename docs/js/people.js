// People: small jointed figures, animated in the shader so that a crowd stays cheap.
import * as T from '../lib/three-game.js';
import { mergeGeometries } from '../lib/three-game.js';
import { col, paint, texture } from './geo.js';

export const SCALE = 1.95;
// part: which instance colour a surface takes. 0 skin, 1 top, 2 trousers, 3 hair, 4 own colour
// bone: 0 body, 1/2 legs, 3/4 arms, 5 head, 6 rolling thing (pram, trolley, dog)
const V = (x, y, z) => new T.Vector3(x, y, z), M4 = new T.Matrix4(), E = new T.Euler(), Q = new T.Quaternion();
function bit(g, part, bone, k, p, s = [1, 1, 1], r = [0, 0, 0]) {
  g = g.index ? g.toNonIndexed() : g; M4.compose(V(...p), Q.setFromEuler(E.set(...r)), V(...s)); g.applyMatrix4(M4); g.deleteAttribute('uv'); const n = g.attributes.position.count, c = col(k || '#ffffff'), C = new Float32Array(n * 3), B = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { C.set(c, i * 3); B[i * 2] = part; B[i * 2 + 1] = bone; } g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('pb', new T.BufferAttribute(B, 2)); return g;
}
const cap = (r, l, a = 7, b = 3) => new T.CapsuleGeometry(r, l, b, a), sph = (r, a = 10, b = 7, ...q) => new T.SphereGeometry(r, a, b, ...q), box = (x, y, z) => new T.BoxGeometry(x, y, z), cyl = (a, b, h, n = 8) => new T.CylinderGeometry(a, b, h, n);
/** body plan, metres: feet at y 0, facing +z */
function figure(o) {
  const g = [], w = o.w || 1, H = o.lean ? .02 : 0;
  // legs and shoes
  for (const s of [-1, 1]) {
    const b = s < 0 ? 1 : 2, x = s * .095 * w;
    if (o.shorts) { g.push(bit(cap(.085 * w, .2), 2, b, 0, [x, .7, 0]), bit(cap(.055, .4), 0, b, 0, [x, .33, 0])); } else if (o.skirt) g.push(bit(cap(.055, .42), o.tights ? 4 : 0, b, o.tights, [x * .9, .32, 0])); else g.push(bit(cap(.08 * w, .56), 2, b, 0, [x, .46, 0], [1, 1, 1.05]));
    g.push(bit(sph(.085, 8, 5), 4, b, o.shoe || '#f2f0ea', [x, .055, .045], [.85, .62, 1.5]));
  }
  if (o.skirt) g.push(bit(cyl(.17 * w, .27 * w, o.skirt, 10), o.dress ? 1 : 2, 0, 0, [0, .92 - o.skirt / 2, 0]));
  // body, belt line, neck
  g.push(bit(cap(.165, .3, 10, 4), 1, 0, 0, [0, 1.12, 0], [1.16 * w, 1, .82 * w])); g.push(bit(cyl(.055, .06, .12, 7), 0, 0, 0, [0, 1.44, 0]));
  if (o.belly) { g.push(bit(sph(.17, 10, 7), 1, 0, 0, [0, 1.05, .07], [1.05, .95, .9])); for (const s of [-1, 1]) g.push(bit(cyl(.018, .018, .44, 5), 4, 0, '#8a3b2a', [s * .085, 1.17, .172], [1, 1, .6], [-.2, 0, 0])); }
  if (o.vest) g.push(bit(cap(.172, .26, 10, 4), 4, 0, o.vest, [0, 1.11, -.012], [1.17 * w, 1, .84 * w]));
  // arms with sleeves and hands
  for (const s of [-1, 1]) { const b = s < 0 ? 3 : 4, x = s * .208 * w; g.push(bit(cap(.062, o.long ? .36 : .13), 1, b, 0, [x, o.long ? 1.14 : 1.25, 0], [1, 1, 1], [0, 0, s * .1])); if (!o.long) g.push(bit(cap(.043, .2), 0, b, 0, [x * 1.1, 1.05, 0], [1, 1, 1], [0, 0, s * .08])); g.push(bit(sph(.055, 7, 5), 0, b, 0, [x * 1.16, .87, .01])); }
  // head: face, ears, eyes, nose
  const y = 1.66; g.push(bit(sph(.175, 14, 10), 0, 5, 0, [0, y, 0], [.94, 1.04, .96]), bit(sph(.03, 6, 4), 0, 5, 0, [0, y - .02, .172]));
  for (const s of [-1, 1]) g.push(bit(sph(.021, 6, 4), 4, 5, '#2b2320', [s * .062, y + .018, .153], [1, 1.25, .5]), bit(sph(.033, 6, 4), 0, 5, 0, [s * .163, y - .01, 0], [.5, 1, .8]), bit(sph(.027, 6, 4), 4, 5, '#e58f78', [s * .095, y - .055, .128], [1, .7, .5]));
  g.push(bit(new T.TorusGeometry(.045, .0095, 4, 9, 2.1), 4, 5, '#8f3d33', [0, y - .06, .153], [1, .8, .7], [0, 0, -2.62]));
  if (o.glasses) for (const s of [-1, 1]) g.push(bit(new T.TorusGeometry(.043, .008, 4, 10), 4, 5, '#4a3b30', [s * .062, y + .016, .165]));
  // hair
  const hair = (a, b, c = Math.PI * 2, d = 0) => sph(.192, 12, 8, 0, c, a, b);
  if (o.hair === 'short') g.push(bit(sph(.186, 12, 6, 0, 6.2832, 0, 1.45), 3, 5, 0, [0, y + .022, -.018], [1, 1.05, 1.02], [-.3, 0, 0]), bit(sph(.08, 7, 5), 3, 5, 0, [.03, y + .175, .06], [1.5, .55, 1]));
  if (o.hair === 'long') g.push(bit(sph(.192, 12, 6, 0, 6.2832, 0, 1.5), 3, 5, 0, [0, y + .02, -.018], [1, 1.05, 1.04], [-.3, 0, 0]), bit(cap(.13, .2, 8, 3), 3, 5, 0, [0, y - .13, -.1], [1.16, 1, .62]));
  if (o.hair === 'pony') g.push(bit(sph(.19, 12, 6, 0, 6.2832, 0, 1.5), 3, 5, 0, [0, y + .02, -.018], [1, 1.04, 1.03], [-.3, 0, 0]), bit(cap(.055, .2, 7, 3), 3, 5, 0, [0, y - .03, -.24], [1, 1, 1], [.45, 0, 0]));
  if (o.hair === 'bun') g.push(bit(sph(.192, 12, 6, 0, 6.2832, 0, 1.5), 3, 5, 0, [0, y + .018, -.016], [1.02, 1.03, 1.04], [-.32, 0, 0]), bit(sph(.09, 9, 6), 3, 5, 0, [0, y + .2, -.1]));
  if (o.hair === 'bald') g.push(bit(new T.TorusGeometry(.155, .045, 5, 12, 3.6), 3, 5, 0, [0, y + .01, -.03], [1.05, 1.02, 1.2], [1.57, 0, Math.PI + .25]));
  if (o.cap === 'flat') g.push(bit(sph(.2, 12, 5, 0, 6.2832, 0, 1.4), 4, 5, o.capc, [0, y + .075, .02], [1.05, .62, 1.18]), bit(cyl(.13, .13, .025, 10), 4, 5, o.capc, [0, y + .09, .15], [1.05, 1, .8]));
  if (o.cap === 'base') g.push(bit(sph(.192, 12, 6, 0, 6.2832, 0, 1.45), 4, 5, o.capc, [0, y + .05, -.005], [1.02, .95, 1.05]), bit(cyl(.12, .12, .02, 10), 4, 5, o.capc, [0, y + .075, .2], [1, 1, 1.05]));
  if (o.phones) { g.push(bit(new T.TorusGeometry(.19, .016, 5, 14, 3.14), 4, 5, '#24262b', [0, y + .02, 0])); for (const s of [-1, 1]) g.push(bit(cyl(.06, .06, .05, 9), 4, 5, '#e2622b', [s * .185, y, 0], [1, 1, 1], [0, 0, 1.57])); }
  if (o.pack) g.push(bit(cap(.13, .2, 8, 3), 4, 0, o.pack, [0, 1.15, -.21], [1.15, 1, .72]), bit(box(.17, .15, .06), 4, 0, '#2a3138', [0, 1.05, -.31]));
  if (o.bag) g.push(bit(box(.2, .22, .09), 4, 4, o.bag, [.27, .72, .02]), bit(box(.02, .16, .02), 4, 4, o.bag, [.265, .88, .02]));
  if (o.beard) g.push(bit(sph(.15, 9, 6), 3, 5, 0, [0, y - .075, .035], [1, .72, .92]));
  if (o.cane) g.push(bit(cyl(.017, .017, .88, 6), 4, 4, '#7a4a28', [.27, .44, .1]), bit(cap(.018, .1, 5, 2), 4, 4, '#7a4a28', [.27, .88, .07], [1, 1, 1], [1.57, 0, 0]));
  if (o.trolley) g.push(bit(box(.34, .52, .26), 4, 6, o.trolley, [-.32, .42, -.36], [1, 1, 1], [-.22, 0, 0]), bit(box(.3, .06, .24), 4, 6, '#2d3338', [-.32, .7, -.42], [1, 1, 1], [-.22, 0, 0]), bit(cyl(.014, .014, .62, 5), 4, 6, '#565c60', [-.32, .86, -.26], [1, 1, 1], [.5, 0, 0]), ...[-1, 1].map(s => bit(cyl(.08, .08, .04, 9), 4, 6, '#26292c', [-.32 + s * .18, .08, -.34], [1, 1, 1], [0, 0, 1.57])));
  if (o.pram) { const z = .82; g.push(bit(sph(.32, 12, 7, 0, 6.2832, 1.35, 1.8), 4, 6, o.pram, [0, .78, z], [.8, 1, 1.25]), bit(sph(.33, 12, 7, 0, 6.2832, 0, 1.5), 4, 6, '#33404a', [0, .82, z + .13], [.8, .95, .85], [.55, 0, 0]), bit(sph(.1, 8, 6), 4, 6, '#f0c3a0', [0, .86, z - .12]), bit(cyl(.015, .015, .62, 5), 4, 6, '#565c60', [0, .95, z - .52], [1, 1, 1], [0, 0, 1.57]), ...[-1, 1].flatMap(s => [bit(cyl(.014, .014, .75, 5), 4, 6, '#8a9094', [s * .24, .62, z - .12], [1, 1, 1], [.85, 0, 0]), bit(cyl(.014, .014, .85, 5), 4, 6, '#8a9094', [s * .24, .66, z - .22], [1, 1, 1], [-.75, 0, 0]), bit(cyl(.115, .115, .05, 11), 4, 6, '#2b2f33', [s * .27, .115, z + .3], [1, 1, 1], [0, 0, 1.57]), bit(cyl(.14, .14, .05, 11), 4, 6, '#2b2f33', [s * .27, .14, z - .34], [1, 1, 1], [0, 0, 1.57])])); }
  if (o.dog) { const z = .95, k = o.dog, x = -.42; g.push(bit(cap(.11, .3, 8, 3), 4, 6, k, [x, .36, z], [1, 1, 1], [1.57, 0, 0]), bit(sph(.11, 8, 6), 4, 6, k, [x, .52, z + .3], [.9, .95, 1.15]), bit(box(.07, .07, .12), 4, 6, '#f1e6d2', [x, .49, z + .42]), bit(cap(.022, .16, 5, 2), 4, 6, k, [x, .52, z - .3], [1, 1, 1], [-.7, 0, 0]), ...[-1, 1].flatMap(s => [bit(cyl(.03, .025, .28, 5), 4, 6, k, [x + s * .06, .14, z + .15]), bit(cyl(.03, .025, .28, 5), 4, 6, k, [x + s * .06, .14, z - .15]), bit(box(.03, .1, .06), 4, 6, '#5a4030', [x + s * .09, .57, z + .27])]), bit(cyl(.008, .008, .95, 4), 4, 6, '#c8402f', [-.33, .72, .5], [1, 1, 1], [1.1, 0, .1])); }
  if (o.bike) { const R = .34, k = o.bike; for (const z of [-.52, .52]) g.push(bit(new T.TorusGeometry(R, .028, 5, 18), 4, 6, '#26282b', [0, R, z], [1, 1, 1], [0, 1.57, 0])); const t = (a, b) => { const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.push(bit(cyl(.022, .022, L, 5), 4, 6, k, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [1, 1, 1], [e.x, e.y, e.z])); }; t([0, .34, -.52], [0, .82, -.2]); t([0, .82, -.2], [0, .32, .02]); t([0, .32, .02], [0, .34, -.52]); t([0, .32, .02], [0, .86, .38]); t([0, .82, -.2], [0, .86, .38]); t([0, .34, .52], [0, .98, .36]); t([-.24, 1, .34], [.24, 1, .34]); g.push(bit(box(.13, .06, .26), 4, 6, '#26282b', [0, .88, -.22])); }
  const m = mergeGeometries(g); return m;
}
const KINDS = {
  kuba: { shorts: 1, hair: 'short', phones: 1, pack: '#2f6f9f' }, halina: { skirt: .5, tights: '#cfa98a', hair: 'bun', glasses: 1, trolley: '#b8323f', long: 0, shoe: '#6b4a3a', w: 1.08 }, marek: { hair: 'bald', cap: 'flat', capc: '#6a6f62', cane: 1, belly: 1, long: 1, shoe: '#4b382c', beard: 0, w: 1.05 },
  ola: { hair: 'pony', pram: '#4fa39a' }, student: { hair: 'long', skirt: .42, dress: 1, bag: '#d9a441' }, office: { hair: 'short', long: 1, bag: '#5a3d2b', shoe: '#3a2a20' }, kid: { shorts: 1, hair: 'short', cap: 'base', capc: '#e2622b', pack: '#e8b93b' }, dog: { hair: 'long', shorts: 1, dog: '#c68a4e' }, runner: { shorts: 1, hair: 'pony', cap: 'base', capc: '#f1f1ee', shoe: '#e2622b' }, bike: { shorts: 1, cap: 'base', capc: '#2f6f9f', bike: '#d1483a' },
};
const SKIN = ['#f1c7a5', '#e8b48e', '#f5d3b5', '#c98f66', '#8a5a3c', '#dca37b'], HAIR = ['#3a2a20', '#6b4a2e', '#a8743c', '#d8b36a', '#22201f', '#8f3f22'], TOP = ['#e2622b', '#2f8f83', '#e8b93b', '#3d6fb0', '#d64a55', '#f4efe4', '#7c5aa6', '#5fa85a', '#f29ab0', '#2d3b4a'], LOW = ['#2f4260', '#6d7a86', '#c9b28a', '#3b3f46', '#7a5a44', '#4a6a8a'];
const LOOK = { kuba: ['#f1c7a5', '#f2b632', '#3a5a86', '#6b4a2e'], halina: ['#f3cdb0', '#a55a94', '#5b4a6e', '#e7e3dd'], marek: ['#eebf9d', '#7fa3c4', '#5d5a50', '#d9d6d0'], ola: ['#f0c4a2', '#e8604c', '#33527a', '#8f4a22'] };
const hash = (i, n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };

const VERT_HEAD = `
attribute vec2 pb;attribute vec4 aA;attribute vec3 cA,cB,cC,cD;varying vec3 vK;varying float vHeat;
void joint(inout vec3 p,inout vec3 n){float b=pb.y,ph=aA.x,am=aA.y,po=aA.z,sit=step(.5,po)*(1.-step(1.5,po)),down=step(1.5,po)*(1.-step(2.5,po)),ride=step(2.5,po);
 float sw=sin(ph)*am,a=0.;vec3 pv=vec3(0.);
 if(b>.5&&b<2.5){float s=b<1.5?1.:-1.;a=sw*s*.62;a=mix(a,-1.45,sit);a=mix(a,-1.4-.12*s,down);a=mix(a,-.75+.5*sin(ph+(s>0.?0.:3.14)),ride);pv=vec3(0.,.86,0.);}
 else if(b>2.5&&b<4.5){float s=b<3.5?1.:-1.;a=-sw*s*.55;a=mix(a,-.35,sit);a=mix(a,-.2,down);a=mix(a,-1.05,ride);a=mix(a,-.72,aA.w>9.?1.:0.);pv=vec3(0.,1.33,0.);}
 else if(b>4.5&&b<5.5){a=.12*sit+.55*down+.05*sin(ph*2.)*am;pv=vec3(0.,1.45,0.);}
 float c=cos(a),s2=sin(a);vec3 q=p-pv;p=pv+vec3(q.x,q.y*c-q.z*s2,q.y*s2+q.z*c);n=vec3(n.x,n.y*c-n.z*s2,n.y*s2+n.z*c);
 float ht=fract(aA.w/10.)*10./1.;ht=clamp(mod(aA.w,10.),0.,1.);
 if(b<5.5&&!(b>.5&&b<2.5)){float l=ht*ht*.3*(1.-sit)*(1.-ride)+.42*ride+.25*down;float c2=cos(l),s3=sin(l);vec3 r=p-vec3(0.,.86,0.);p=vec3(0.,.86,0.)+vec3(r.x,r.y*c2-r.z*s3,r.y*s3+r.z*c2);}
 if(b<5.5)p.y+=abs(cos(ph))*.045*am-(.4*sit)-(.72*down)+.14*ride;if(b<5.5)p.z-=.16*ride;}`;
function patch(m, depth, through) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + VERT_HEAD);
    if (depth) { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 nn=vec3(0.,1.,0.);joint(transformed,nn);'); if (through) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 nq=projectionMatrix*(mvPosition+vec4(0.,0.,3.,0.));gl_Position.z=nq.z/nq.w*gl_Position.w;'); }
    else {
      s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 pp=position;joint(pp,objectNormal);').replace('#include <begin_vertex>', `vec3 transformed=pp;
float hh=clamp(mod(aA.w,10.),0.,1.);vK=pb.x<.5?mix(cA,vec3(.86,.17,.09),hh*hh*.72):pb.x<1.5?cB:pb.x<2.5?cC:pb.x<3.5?cD:color;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK;').replace('#include <color_fragment>', 'diffuseColor.rgb=vK;').replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*.1;\n#include <opaque_fragment>');
    }
  }; return m;
}
/** One crowd object draws everybody. add() returns a slot; set() moves it every frame. */
export class Crowd {
  constructor(scene, max = 48, xray = false) {
    this.m = {}; const mat = patch(new T.MeshLambertMaterial({ vertexColors: true })), dm = patch(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), true), D = new T.Object3D(); this.D = D;
    // people behind a tree or a house stay visible as a light shape
    const xm = xray && patch(new T.MeshBasicMaterial({ color: '#f7fbff', transparent: true, opacity: .5, depthFunc: 6 /* greater: only where something stands in front */, depthWrite: false }), true, true);
    for (const [k, o] of Object.entries(KINDS)) {
      const g = figure(o), n = k === 'bike' || k === 'dog' || k === 'runner' ? 8 : max, I = (name, s) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(T.DynamicDrawUsage); g.setAttribute(name, a); return a; };
      const e = { a: I('aA', 4), c: ['cA', 'cB', 'cC', 'cD'].map(q => I(q, 3)), n: 0, max: n }; e.m = new T.InstancedMesh(g, mat, n); e.m.customDepthMaterial = dm; e.m.castShadow = true; e.m.receiveShadow = true; e.m.frustumCulled = false; e.m.count = 0; scene.add(e.m); this.m[k] = e; if (xm) { e.x = new T.InstancedMesh(g, xm, 1); e.x.instanceMatrix = e.m.instanceMatrix; e.x.frustumCulled = false; e.x.count = 0; e.x.renderOrder = 5; scene.add(e.x); }
    }
  }
  move(scene) { for (const k in this.m) { scene.add(this.m[k].m); if (this.m[k].x) scene.add(this.m[k].x); } }
  begin() { for (const k in this.m) this.m[k].n = 0; }
  /** pose: 0 walk or stand, 1 sit, 2 sit on the ground, 3 ride */
  put(kind, id, x, y, z, dir, phase, amp, pose = 0, heat = 0, scale = 1) {
    const e = this.m[kind]; if (e.n >= e.max) return; const i = e.n++, D = this.D, k = SCALE * scale * (kind === 'kid' ? .7 : kind === 'halina' ? .92 : .97 + .06 * hash(id, 9)); D.position.set(x, y, z); D.rotation.set(0, dir, 0); D.scale.setScalar(k); D.updateMatrix(); e.m.setMatrixAt(i, D.matrix);
    e.a.setXYZW(i, phase, amp, pose, heat + (kind === 'ola' ? 10 : 0)); const L = LOOK[kind], P = L || [SKIN[Math.floor(hash(id, 1) * 6)], TOP[Math.floor(hash(id, 2) * 10)], LOW[Math.floor(hash(id, 3) * 6)], HAIR[Math.floor(hash(id, 4) * 6)]]; for (let j = 0; j < 4; j++) { const c = col(P[j]); e.c[j].setXYZ(i, c[0], c[1], c[2]); }
  }
  end() { for (const k in this.m) { const e = this.m[k]; e.m.count = e.n; if (e.x) e.x.count = e.n; if (!e.n) continue; e.m.instanceMatrix.needsUpdate = true; e.a.needsUpdate = true; for (const c of e.c) c.needsUpdate = true; } }
}
export const CROWD = ['student', 'office', 'kuba', 'student', 'office', 'kid'];
