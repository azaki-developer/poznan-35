// Houses and apartment blocks: real footprints and heights, facades built bay by bay from the tiles.
import * as T from '../lib/three-game.js';
import { Geo, rng, mix, mul } from './geo.js';
import { TILE, atlas } from './tiles.js';
import { NOISE } from './ground.js';

const enc = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);      // colours stay in sRGB here, the shader converts
const SOLID = -1, TILES = -2, FELT = -3, PANEL = -4;
// real estates here are painted in pastels: base, accent, plinth
const PASTEL = [['#efe7d6', '#e0a06a', '#a8937c'], ['#ecebe4', '#8fb4c2', '#7d8f97'], ['#f2e6c4', '#d9a548', '#a08a60'], ['#ece9e0', '#a9bf8a', '#8a967a'], ['#f0e3d5', '#c97b62', '#9a7466'], ['#e8ecec', '#e3b93f', '#8b9294'], ['#f1ece0', '#7fa79a', '#7f8f88']];
const HOUSE = [['#f3ead6', '#c9b28a'], ['#e9d9bd', '#a88b62'], ['#f1f0ea', '#9a9a94'], ['#e6c9a0', '#9c7a52'], ['#dfe3d6', '#8d9780'], ['#f0d8c4', '#b07a5a'], ['#d9dfe2', '#7e8b92']];
const ROOF = ['#b85c3e', '#a34c36', '#8a4738', '#6e5148', '#c26b48', '#5f646a'];
const BAY = { slab: 3.3, tower: 3.4, dorm: 4.6, dorm11: 3.4, modern: 3.6, new: 3.7, shop: 3.8, market: 4.2, house: 3.1, office: 3.6, school: 3.8, garage: 3, church: 4.5 };

function material() {
  const m = new T.MeshLambertMaterial({ vertexColors: true }), at = atlas();
  m.onBeforeCompile = s => {
    s.uniforms.uA = { value: at };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float layer;varying float vL;varying vec2 vQ;varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=layer;vQ=uv;vP=position;');
    s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>').replace('#include <common>', '#include <common>\n#ifndef USE_UV\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform highp sampler2DArray uA;varying float vL;varying vec2 vQ;varying vec3 vP;${NOISE}`).replace('#include <color_fragment>', `
vec3 k=vColor.rgb;float fw=length(fwidth(vP));
k*=.965+.07*vn(vP.xz*.5+vP.y*.37);
if(vL>-.5){vec4 t=texture(uA,vec3(vQ,floor(vL+.5)));k=k*(1.-t.a)+t.rgb;}
else if(vL>-1.5){}
else if(vL>-2.5){float d=1.-smoothstep(.08,.4,fw);k*=1.-.22*d*smoothstep(.55,1.,fract(vQ.y/.42));k*=.93+.14*h21(floor(vec2(vQ.x/.34,vQ.y/.42)));}
else if(vL>-3.5){k*=.95+.1*vn(vP.xz*.8);}
else{float d=1.-smoothstep(.1,.5,fw);vec2 f=abs(fract(vQ*vec2(1.,1.))-.5);k=mix(k,vec3(.75),.35*d*smoothstep(.44,.48,max(f.x,f.y)));}
diffuseColor.rgb=k*(k*(k*.305306011+.682171111)+.012522878);`);
  };
  return m;
}
function frame(g, b) {      // building site: slabs, columns, a stair core and a tower crane
  const m = mbr(b.p), k = enc('#c9c4b8'), d = enc('#a7a196'), fh = 3.05, y = b.b, rot = m.rot, ye = enc('#e9b521'), yd = enc('#c8951a');
  for (let f = 0; f <= b.f; f++) { const s = f === b.f ? .62 : 1, q = m.at(.5 * s, .5); g.box(q[0], y + f * fh - (f ? .3 : 1.2), q[1], m.L * s, f ? .3 : 1.3, m.w, rot, d, SOLID, false, k); }
  for (let f = 0; f < b.f; f++) { const s = f === b.f - 1 ? .62 : 1; for (let i = 0; i <= 10; i++) for (const t of [.05, .5, .95]) { const u = .02 + i * .096; if (u > s) continue; const q = m.at(u, t); g.box(q[0], y + f * fh, q[1], .45, fh - .3, .45, rot, k, SOLID); } const q = m.at(.33, .5); g.box(q[0], y + f * fh, q[1], 5, fh, 5, rot, k, SOLID); }
  for (let i = 0; i < 14; i++) { const q = m.at(.06 + (i % 7) * .08, i < 7 ? .06 : .94); g.box(q[0], y + b.f * fh, q[1], .08, 1.4, .08, rot, enc('#8c5a3c'), SOLID); }
  const c = m.at(.62, -.42), H = 38; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.box(c[0] + i * .8, y - .5, c[1] + j * .8, .22, H, .22, 0, ye, SOLID);
  for (let h = 1; h < H; h += 1.9) { g.box(c[0], y + h, c[1] - .8, 1.6, .14, .14, 0, yd, SOLID); g.box(c[0], y + h, c[1] + .8, 1.6, .14, .14, 0, yd, SOLID); g.box(c[0] - .8, y + h, c[1], .14, .14, 1.6, 0, yd, SOLID); g.box(c[0] + .8, y + h, c[1], .14, .14, 1.6, 0, yd, SOLID); }
  const a = rot + .55, C = Math.cos(a), S = Math.sin(a), at = (s, o = 0) => [c[0] + s * C - o * S, c[1] + s * S + o * C]; { const q = at(14); g.box(q[0], y + H, q[1], 44, .3, 1.3, a, ye, SOLID, false); g.box(q[0], y + H + 1.2, q[1], 44, .2, .2, a, ye, SOLID, false); }
  for (let s = -6; s < 36; s += 2.6) { const q = at(s); g.box(q[0], y + H, q[1], .14, 1.3, .14, a, yd, SOLID); } { const q = at(-6); g.box(q[0], y + H - 1.6, q[1], 3, 2.2, 1.8, a, enc('#8d8a84'), SOLID, false); const p = at(1.2, 1.5); g.box(p[0], y + H - 1.9, p[1], 1.6, 1.9, 1.6, a, enc('#f2f0ea'), SOLID, false); const h = at(24); g.box(h[0], y + H - 14, h[1], .08, 14, .08, a, enc('#444444'), SOLID); g.box(h[0], y + H - 14.8, h[1], 2.6, .8, 1.2, a, enc('#b65f3c'), SOLID, false); }
  g.box(c[0], y - .5, c[1], 4.4, 1, 4.4, 0, d, SOLID, true, k);
}
const pick = (n, r) => { const a = TILE[n]; return a[Math.floor(r() * a.length)]; };

function wall(g, a, b, y0, y1, c, layer, u0 = 0, u1 = 1) { g.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], c, [u0, 0, u1, 0, u1, 1, u0, 1], layer); }
function balcony(g, a, b, nx, nz, y, fh, k, glass) {   // slab, front and sides
  const d = 1.25, i = .07, L = (p, q) => [p[0] + (q[0] - p[0]) * i, p[1] + (q[1] - p[1]) * i], A = L(a, b), B = L(b, a), C = [B[0] + nx * d, B[1] + nz * d], D = [A[0] + nx * d, A[1] + nz * d], h = fh * .36, s = enc('#d6d0c2'), dk = mul(k, .86);
  const q = (p, r, y0, y1, c) => g.quad([p[0], y0, p[1]], [r[0], y0, r[1]], [r[0], y1, r[1]], [p[0], y1, p[1]], c, 0, SOLID);
  q(D, C, y - .16, y + h, k); q(A, D, y - .16, y + h, dk); q(C, B, y - .16, y + h, dk);
  g.quad([A[0], y, A[1]], [D[0], y, D[1]], [C[0], y, C[1]], [B[0], y, B[1]], s, 0, SOLID); q(C, D, y, y + h, mul(k, .7));
  g.quad([D[0], y + h, D[1]], [C[0], y + h, C[1]], [C[0] - nx * .1, y + h, C[1] - nz * .1], [D[0] - nx * .1, y + h, D[1] - nz * .1], mix(k, [1, 1, 1], .5), 0, SOLID);
}
function facades(g, b, r) {
  const p = b.p, n = p.length / 2, st = b.s, near = !b.o, F = b.f, y0 = b.b, H = b.h, fh = H / F, bw = BAY[st] || 3.4, S = b.i, pal = PASTEL[S % PASTEL.length], hp = HOUSE[S % HOUSE.length];
  let base, acc, pl; if (st === 'house' || st === 'garage' || st === 'church') { base = enc(hp[0]); acc = enc(hp[1]); pl = mul(acc, .8); } else if (st === 'dorm') { base = enc(b.i % 2 ? '#d9dac6' : '#e6dfcb'); acc = enc('#c9a987'); pl = enc('#8f9184'); }
  else if (st === 'new') { base = enc('#f1efe9'); acc = enc('#5a5d63'); pl = enc('#5a5d63'); } else if (st === 'modern') { base = enc(S % 2 ? '#f0ece2' : '#efe6d6'); acc = enc(S % 2 ? '#c98a5a' : '#b9674a'); pl = enc('#8d8478'); }
  else if (st === 'market') { base = enc('#ddd8cc'); acc = enc('#c8b89a'); pl = enc('#8a8377'); } else if (st === 'shop' || st === 'office') { base = enc(S % 2 ? '#e8e0cf' : '#dfe2df'); acc = enc('#a9b2ac'); pl = enc('#7f8079'); } else { base = enc(pal[0]); acc = enc(pal[1]); pl = enc(pal[2]); }
  const E = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = [p[i * 2], p[i * 2 + 1]], q = [p[j * 2], p[j * 2 + 1]]; E.push({ a, b: q, L: Math.hypot(q[0] - a[0], q[1] - a[1]) }); }
  const Lm = Math.max(...E.map(e => e.L)), scheme = S % 4, bcol = [mix(base, [1, 1, 1], .4), acc, mix(acc, base, .5)][S % 3];
  let doors = st === 'house' ? 1 : 9, gar = st === 'house' && S % 3 === 0 ? 1 : 0; const order = E.map((e, i) => i).sort((u, v) => E[v].L - E[u].L);
  const doorEdge = st === 'house' ? order[S % Math.min(2, n)] : -1;
  E.forEach((e, ei) => {
    if (e.L < .15) return; const ux = (e.b[0] - e.a[0]) / e.L, uz = (e.b[1] - e.a[1]) / e.L, nx = -uz, nz = ux;    // outward normal
    const at = t => [e.a[0] + ux * t, e.a[1] + uz * t], long = e.L > Lm * .55, m = e.L < 1.7 ? 1 : Math.max(1, Math.round(e.L / bw)), w = e.L / m, ph = st === 'garage' ? 0 : st === 'shop' || st === 'market' ? .3 : .55;
    const out = [nx, nz]; wall(g, [e.a[0], e.a[1]], [e.b[0], e.b[1]], y0 - 3.5, y0 + ph, pl, SOLID);
    if (near && ph) { const o = .06, A = [e.a[0] + nx * o, e.a[1] + nz * o], B = [e.b[0] + nx * o, e.b[1] + nz * o]; wall(g, A, B, y0 - .5, y0 + ph, pl, SOLID); }
    const stairs = i => long && m >= 5 && i % 6 === (S % 3) + 1, top = y0 + H, vary = r();
    for (let i = 0; i < m; i++) for (let f = 0; f < F; f++) {
      let c = base, t, bal = false; const A = at(i * w), B = at((i + 1) * w), ya = f ? y0 + f * fh : y0 + ph, yb = y0 + (f + 1) * fh;
      if (e.L < 1.7) t = SOLID;
      else if (st === 'slab' || st === 'tower' || st === 'dorm11') {
        const sw = stairs(i), balc = long && !sw && st !== 'dorm11' && (i + S) % 3 === 0;
        if (sw) t = f ? TILE.stair[S % 2] : pick('door', r);
        else if (!long) t = m > 2 && (i === 0 || i === m - 1) ? pick('smallwin', r) : f === 0 && r() < .12 ? TILE.tag[0] : pick('blank', r);
        else if (balc && f) { if (near) { const gl = r() < .16; t = pick(gl ? 'glazed' : 'balc', r); bal = !gl; } else t = r() < .15 ? pick('glazed', r) : TILE.far[(S + (scheme === 1 ? 0 : 0)) % 4]; }
        else t = pick('panel', r);
        if (scheme === 0 && sw) c = acc; else if (scheme === 1 && long && Math.floor((i + 1) / 3) % 2) c = mix(base, acc, .62); else if (scheme === 2 && (f === F - 1 || f === 0)) c = mix(base, acc, .75); else if (scheme === 3 && !long && i <= f * m / F) c = mix(base, acc, .8); else if (!long && scheme === 0) c = mix(base, acc, .35);
      } else if (st === 'dorm') {
        if (long) { const sw = i === Math.floor(m * .3); t = sw ? (f ? TILE.dormstair[0] : TILE.dormdoor[0]) : pick('dorm', r); if (f === 0 && !sw) c = mul(base, .93); if ((i * 7 + f * 3 + S) % 11 === 0 && !sw) c = mix(base, acc, .55); }
        else { const mid = i >= 1 && i < m - 1 || m < 3 && i === 0; t = mid && f ? TILE.loggia[0] : f === 0 && mid ? TILE.dormdoor[0] : pick('smallwin', r); }
      } else if (st === 'new' || st === 'modern') {
        const sw = long && m >= 6 && i % 7 === 3; t = f === 0 ? sw ? TILE.mdoor[0] : pick(st === 'new' && r() < .5 ? 'modern' : 'modern', r) : pick('modern', r);
        if (f && !sw && (i + (st === 'new' ? Math.floor(f / 2) : 0) + S) % 3 === 0) { t = pick('mbalc', r); bal = near; }
        if (f === F - 1 && st === 'modern' || sw && st === 'modern') c = mix(base, acc, .8); if (st === 'new' && (i + Math.floor(f / 3) * 2 + S) % 5 === 0) c = mix(base, acc, .85);
      } else if (st === 'shop') { t = f === 0 ? long ? (i === Math.floor(m / 2) ? TILE.shopdoor[0] : r() < .55 ? TILE.shop[1 + 0] : pick('shop', r)) : pick('blank', r) : pick('office', r); }
      else if (st === 'market') t = long && i % 2 ? TILE.market[0] : SOLID; else if (st === 'office') t = f === 0 && i === 1 && long ? pick('door', r) : pick('office', r); else if (st === 'school') t = f === 0 && i === 2 && long ? pick('door', r) : pick('school', r);
      else if (st === 'garage') t = long && ei % 2 === (S % 2) ? pick('garage', r) : pick('blank', r); else if (st === 'church') t = f === 0 && !long ? TILE.hdoor[0] : pick('round', r);
      else { t = f === 0 && ei === doorEdge && i === Math.floor(m / 2) ? pick('hdoor', r) : f === 0 && gar && ei === doorEdge && i === 0 && m > 2 ? (gar = 0, TILE.garage[1]) : !long && r() < .3 ? SOLID : pick('house', r); }
      wall(g, A, B, ya, yb, c, t); if (bal) balcony(g, A, B, nx, nz, ya + .1, fh, st === 'new' || st === 'modern' ? enc(S % 2 ? '#8ea3a8' : '#c3cdcd') : bcol);
    }
    if (!b.r) { const cap = st === 'new' ? acc : mix(base, [1, 1, 1], .3), ht = .7; wall(g, e.a, e.b, top, top + ht, base, SOLID); const I = .3, A = [e.a[0] - nx * I, e.a[1] - nz * I], B = [e.b[0] - nx * I, e.b[1] - nz * I]; wall(g, B, A, top - .1, top + ht, mul(base, .8), SOLID); g.quad([e.a[0] + nx * .1, top + ht, e.a[1] + nz * .1], [e.b[0] + nx * .1, top + ht, e.b[1] + nz * .1], [B[0], top + ht, B[1]], [A[0], top + ht, A[1]], cap, 0, SOLID); }
  });
  return { E, base, acc, order };
}
function mbr(p) { // rough frame: longest edge direction
  let L = 0, u = [1, 0]; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], l = Math.hypot(dx, dz); if (l > L) { L = l; u = [dx / l, dz / l]; } }
  let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { const s = p[i] * u[0] + p[i + 1] * u[1], t = -p[i] * u[1] + p[i + 1] * u[0]; a = Math.min(a, s); b = Math.max(b, s); c = Math.min(c, t); d = Math.max(d, t); }
  return { u, L: b - a, w: d - c, at: (s, t) => { const x = a + (b - a) * s, y = c + (d - c) * t; return [x * u[0] - y * u[1], x * u[1] + y * u[0]]; }, rot: Math.atan2(u[1], u[0]) };
}
const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
function roof(g, b, f, r) {
  const y = b.b + b.h, rc = enc(ROOF[b.i % ROOF.length]);
  if (b.g) {
    const c = [0, 1, 2, 3].map(i => [b.g[i * 2], b.g[i * 2 + 1]]), R = b.r, m1 = [(c[1][0] + c[2][0]) / 2, (c[1][1] + c[2][1]) / 2], m0 = [(c[3][0] + c[0][0]) / 2, (c[3][1] + c[0][1]) / 2], L = Math.hypot(m1[0] - m0[0], m1[1] - m0[1]), W = Math.hypot(c[1][0] - c[2][0], c[1][1] - c[2][1]), ux = (m1[0] - m0[0]) / L, uz = (m1[1] - m0[1]) / L, o = .45, k = o / (W / 2), sl = Math.hypot(W / 2, R);
    const P = (q, h) => [q[0], y + h, q[1]], ex = (q, s) => [q[0] + ux * o * s, q[1] + uz * o * s], out = (q, m) => [q[0] + (q[0] - m[0]) * k, q[1] + (q[1] - m[1]) * k];
    const A0 = ex(out(c[0], m0), -1), A1 = ex(out(c[1], m1), 1), B1 = ex(out(c[2], m1), 1), B0 = ex(out(c[3], m0), -1), r0 = ex(m0, -1), r1 = ex(m1, 1), dn = -R * k;
    const face = (a, q, s, t) => { const up = (q[0] - a[0]) * (s[1] - a[1]) - (q[1] - a[1]) * (s[0] - a[0]) < 0, uv = [0, 0, L, 0, L, sl, 0, sl]; up ? g.quad(P(a, dn), P(q, dn), P(s, R), P(t, R), rc, uv, TILES) : g.quad(P(q, dn), P(a, dn), P(t, R), P(s, R), rc, uv, TILES); };
    face(A0, A1, r1, r0); face(B1, B0, r0, r1);
    const d = .14, low = (p, h) => [p[0], y + h - d, p[1]]; for (const [a, q] of [[A0, r0], [r0, B0], [A1, r1], [r1, B1]]) { const h0 = a === r0 || a === r1 ? R : dn, h1 = q === r0 || q === r1 ? R : dn; for (const s of [0, 1]) s ? g.quad(low(a, h0), low(q, h1), P(q, h1), P(a, h0), mul(rc, .7), 0, SOLID) : g.quad(low(q, h1), low(a, h0), P(a, h0), P(q, h1), mul(rc, .7), 0, SOLID); }
    for (const [a, q, m] of [[c[1], c[2], m1], [c[3], c[0], m0]]) { g.tri(P(a, 0), P(q, 0), P(m, R), f.base, SOLID); g.tri(P(q, 0), P(a, 0), P(m, R), f.base, SOLID); }
    if (b.s === 'house') { const s = .25 + .5 * r(), q = [m0[0] + ux * L * s, m0[1] + uz * L * s]; g.box(q[0], y + R - .7, q[1], .75, 1.7, .75, Math.atan2(uz, ux), enc('#a5573f'), SOLID, true, enc('#5a5552'));
      for (let i = 0; i < 2; i++) { const t = .3 + .4 * i, h = .45, sx = c[i ? 2 : 0], sm = i ? m1 : m0, bx = [sm[0] + (sx[0] - sm[0]) * h, sm[1] + (sx[1] - sm[1]) * h], px = bx[0] + ux * L * (i ? -t : t), pz = bx[1] + uz * L * (i ? -t : t); g.box(px, y + R * (1 - h) - .12, pz, 1, .3, 1.2, Math.atan2(uz, ux), enc('#4a5b66'), SOLID); } }
  } else if (b.t) { for (let i = 0; i < b.t.length; i += 9) { const v = [0, 3, 6].map(o => [b.t[i + o], y + (b.t[i + o + 2] ? b.r : -.15), b.t[i + o + 1]]); g.tri(v[0], v[1], v[2], rc, FELT); } }
  else {
    const st = b.s, green = st === 'market', k = enc(green ? '#8fa65a' : ['#a9a69e', '#8f8f8d', '#b8b2a4', '#7d7f82'][b.i % 4]); g.flat(b.p, y + .05, k, FELT); const m = mbr(b.p), wh = enc('#d9d6cc'), gy = enc('#9a9d9e');
    const put = (s, t, a, h, c, kk) => { const q = m.at(s, t); if ([[a / 2, c / 2], [-a / 2, c / 2], [a / 2, -c / 2], [-a / 2, -c / 2]].every(([i, j]) => inside(b.p, q[0] + i * m.u[0] - j * m.u[1], q[1] + i * m.u[1] + j * m.u[0]))) g.box(q[0], y, q[1], a, h, c, m.rot, kk, SOLID, true, mix(kk, [1, 1, 1], .25)); };
    if (green) { put(.5, .82, m.L * .5, 1.2, 2.2, gy); return; }
    if (b.s === 'dorm') {   // the raised roof terrace canopy, and solar panels like on the aerial photo
      const q = m.at(.62, .5); g.box(q[0], y, q[1], 9, 2.6, 6, m.rot, f.base, SOLID); g.box(q[0], y + 3.1, q[1], 17, .4, m.w + .6, m.rot, enc('#77705f'), SOLID, false, enc('#a39c8a')); for (const s of [-7.4, 7.4]) for (const t of [-1, 1]) g.box(q[0] + s * m.u[0] - t * m.w * .42 * m.u[1], y, q[1] + s * m.u[1] + t * m.w * .42 * m.u[0], .35, 3.2, .35, m.rot, enc('#77705f'), SOLID);
      panels(g, m, y, .04, .42); return;
    }
    if (m.L > 14 && b.h > 11) { const nB = Math.min(6, Math.max(1, Math.round(m.L / 24))); for (let i = 0; i < nB; i++) put((i + .5) / nB, .5, 4.6, 2.4, 3.6, wh); for (let i = 0; i < nB * 2; i++) put((i + .3) / (nB * 2), .28 + .4 * r(), 1.1, 1, 1.1, gy); if (st === 'new') panels(g, m, y, .55, .92, b.p); }
    else if (m.L > 8) for (let i = 0; i < 3; i++) put(.2 + .3 * i, .3 + .3 * r(), 1.4, .9, 1.2, gy);
  }
}
function panels(g, m, y, s0, s1, p) {
  const k = enc('#27405f'); for (const t of [.26, .74]) for (let s = s0; s < s1; s += 2.4 / m.L) { const q = m.at(s, t); if (p && !inside(p, ...m.at(s, t > .5 ? .98 : .02)) && !inside(p, ...q)) continue; const ux = m.u[0], uz = m.u[1], P = (a, c, h) => [q[0] + a * ux - c * uz, y + h, q[1] + a * uz + c * ux]; g.quad(P(-1, 1.5, .35), P(1, 1.5, .35), P(1, -1.5, 1.15), P(-1, -1.5, 1.15), k, [0, 0, 1, 0, 1, 2, 0, 2], PANEL); }
}
export function buildBuildings(W, scene) {
  const mat = material(), groups = new Map(); let tris = 0;
  W.b.forEach((b, i) => {
    const key = b.o ? 'o' + Math.floor((b.p[0] + 500) / 170) + '_' + Math.floor((b.p[1] + 500) / 170) : 'n' + i; let g = groups.get(key); if (!g) groups.set(key, g = new Geo(true));
    if (b.s === 'frame') { frame(g, b); return; }
    const r = rng(b.i + 3), f = facades(g, b, r); roof(g, b, f, r);
    if (b.u && !b.g && !b.t) { const m = mbr(b.p), q = m.at(.5, .5); if (inside(b.p, q[0], q[1])) g.box(q[0], b.b + b.h, q[1], Math.min(m.L * .3, 14), b.u, m.w * .55, m.rot, f.base, SOLID); }
  });
  for (const g of groups.values()) { const m = new T.Mesh(g.build('layer'), mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); tris += g.i.length / 3; }
  return { tris: Math.round(tris), meshes: groups.size };
}
