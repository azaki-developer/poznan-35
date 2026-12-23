// Trees: a trunk, a soft core and leaf clusters around it. The same crowns are used for trees the player plants.
import * as T from '../lib/three-game.js';
import { Geo, rng, paint, texture, mul } from './geo.js';
import { kindOf, treeSeed, crownR } from './field.js';

const leafTex = () => { const t = texture(paint(256, 256, (c, w) => {
  const r = rng(11); c.fillStyle = '#fff'; c.fillRect(0, 0, 12, 12);      // solid corner for trunk and core
  for (let i = 0; i < 150; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 96, x = 136 + Math.cos(a) * d, y = 136 + Math.sin(a) * d, s = 13 + r() * 10, v = 205 + r() * 50; c.save(); c.translate(x, y); c.rotate(r() * 6.28); c.fillStyle = `rgb(${v},${v},${v})`; c.beginPath(); c.ellipse(0, 0, s, s * .52, 0, 0, 7); c.fill(); c.restore(); }
}), false); return t; };
/** unit tree: height 1, crown radius 1 (x,z scaled separately from y) */
function shape(kind, cards) {
  const g = new Geo(true), r = rng(kind * 13 + 5), O = [.02, .02, .02, .02, .02, .02, .02, .02], dark = [.80, .86, .70], bark = kind === 1 ? [.55, .52, .47] : [.42, .33, .25];
  const cy = [.64, .56, .52][kind], ry = [.37, .45, .47][kind], tr = [.07, .09, .07][kind];
  { const n = 6; for (let j = 0; j < n; j++) { const a = j / n * 6.2832, b = (j + 1) / n * 6.2832, s = g.count, f = (t, w, y) => g.v(Math.cos(t) * w, y, Math.sin(t) * w, Math.cos(t), 0, Math.sin(t), bark, .02, .02, 0); f(a, tr, 0); f(b, tr, 0); f(b, tr * .6, cy); f(a, tr * .6, cy); g.i.push(s, s + 2, s + 1, s, s + 3, s + 2); } }
  // core blob
  const ico = new T.IcosahedronGeometry(1, 1), P = ico.attributes.position; const prof = y => kind === 2 ? Math.max(.12, (1 - y) * .5) * 1.25 : 1;
  for (let i = 0; i < P.count; i += 3) { const s = g.count; for (let j = 0; j < 3; j++) { const x = P.getX(i + j), y = P.getY(i + j), z = P.getZ(i + j), q = prof(y) * .84, k = mul(dark, .82 + .28 * (y * .5 + .5)); g.v(x * q, cy + y * ry * .84, z * q, x, y, z, k, .02, .02, 1); } g.i.push(s, s + 1, s + 2); }
  // leaf clusters
  for (let i = 0; i < cards; i++) {
    const y = 1 - 2 * (i + .5) / cards, a = i * 2.39996 + r() * .5, h = Math.sqrt(1 - y * y), nx = Math.cos(a) * h, nz = Math.sin(a) * h, ny = y, q = prof(y) * (.84 + .16 * r()), c = [nx * q, cy + ny * ry * (.86 + .12 * r()), nz * q];
    const sz = (kind === 2 ? .36 : .52) * (.85 + .4 * r()) * Math.sqrt(26 / cards) * 1.12, t = r() * 6.28; let ux = -Math.sin(a), uz = Math.cos(a), vx = -nx * ny, vy = h, vz = -nz * ny; const l = Math.hypot(vx, vy, vz) || 1; vx /= l; vy /= l; vz /= l;
    const tilt = (r() - .5) * .9, C = Math.cos(t), S = Math.sin(t), ax = [ux * C + vx * S + nx * tilt * .4, (vy * S) * 1 + ny * tilt * .4, uz * C + vz * S + nz * tilt * .4], bx = [-ux * S + vx * C, vy * C, -uz * S + vz * C], L = .96 + .3 * (y * .5 + .5) + .08 * r(), k = [L, L, L], s = g.count, asp = ry * 1.05;
    for (const [i1, j1] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.v(c[0] + (ax[0] * i1 + bx[0] * j1) * sz, c[1] + (ax[1] * i1 + bx[1] * j1) * sz * asp, c[2] + (ax[2] * i1 + bx[2] * j1) * sz, nx * .5, ny * .5 + .75, nz * .5, k, .53 + i1 * .45, .53 - j1 * .45 - .06, 1);
    g.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
  }
  return g.build('leaf');
}
let MAT, SH = {};
export const time = { value: 0 };
export function treeMaterial() {
  if (MAT) return MAT;
  MAT = new T.MeshLambertMaterial({ map: leafTex(), vertexColors: true, alphaTest: .45, side: T.DoubleSide });
  MAT.onBeforeCompile = s => {
    s.uniforms.uT = time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float leaf;uniform float uT;varying float vLf;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvLf=leaf;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
float w0=instanceMatrix[3].x*.13+instanceMatrix[3].z*.17;transformed.x+=leaf*position.y*(sin(uT*1.4+w0+position.z*2.)*.03);transformed.z+=leaf*position.y*(cos(uT*1.1+w0+position.x*2.)*.025);
#endif`);
    // leaves look the same from both sides; bark keeps its own colour
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLf;').replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;').replace('#include <color_fragment>', `
#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
diffuseColor.rgb*=vLf>.5?vColor.rgb:vec3(.30,.22,.15);
#endif`).replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*.26;\n#include <opaque_fragment>');
  };
  return MAT;
}
export const treeShape = (kind, cards) => SH[kind + '_' + cards] ??= shape(kind, cards);
export const GREENS = ['#b3d47c', '#a3c96e', '#c0d886', '#98c072', '#c9da8e', '#abce80'].map(c => new T.Color(c)), PINE = ['#83b07c', '#8dba84', '#77a374'].map(c => new T.Color(c));
export function buildTrees(W, scene, quality) {
  const t = W.t, cells = new Map(), M = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0); let n = 0;
  for (let i = 0; i < t.length; i += 6) { const [x, z, y, h, r, near] = t.slice(i, i + 6), s = treeSeed(x, z), k = kindOf(h, r, s), key = `${Math.floor((x + 600) / 95)}_${Math.floor((z + 600) / 95)}_${k}_${near ? 1 : 0}`; let c = cells.get(key); if (!c) cells.set(key, c = { k, near, a: [] }); c.a.push([x, z, y, h, r, s]); n++; }
  for (const c of cells.values()) {
    const g = treeShape(c.k, c.near ? (quality > 1 ? 34 : 24) : 12), m = new T.InstancedMesh(g, treeMaterial(), c.a.length);
    c.a.forEach(([x, z, y, h, r, s], i) => { q.setFromAxisAngle(up, s % 63 / 10); const R = crownR(c.k, h, r); M.compose(new T.Vector3(x, y - .1, z), q, new T.Vector3(R, h, R)); m.setMatrixAt(i, M); m.setColorAt(i, (c.k === 2 ? PINE : GREENS)[s % (c.k === 2 ? 3 : 6)]); });
    m.castShadow = true; m.computeBoundingSphere(); scene.add(m);
  }
  return { n, meshes: cells.size };
}
