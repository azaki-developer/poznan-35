// Ground, streets, tram line, bridge, stairs and tunnels.
import * as T from '../lib/three-game.js?v=88e8826e';
import { Geo, col, mul, mix, rng, ribbon, paint, texture } from './geo.js?v=5c2f1185';

export const G = { GRASS: 0, DRY: 1, WOOD: 2, ALLOT: 3, ASPH: 4, PAVE: 5, RED: 6, CONC: 7, BALLAST: 8, PLAT: 9, PARK: 10, PITCH: 11, TARTAN: 12, SAND: 13, DIRT: 14, YARD: 15 };
const COLORS = ['#96ab66', '#bdb179', '#759858', '#9ca970', '#7b7a7c', '#d3cabb', '#b5705c', '#b9b4aa', '#8c8278', '#d5b98d', '#918f8f', '#4c9a58', '#bf6248', '#dcc98f', '#b59d78', '#cfc6b6'];
export const NOISE = `
float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;

function groundMaterial() {
  const m = new T.MeshLambertMaterial();
  m.onBeforeCompile = s => {
    s.uniforms.uC = { value: COLORS.map(c => new T.Color(c)) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float mat;varying float vM;varying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=mat;vW=position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vM;varying vec2 vW;uniform vec3 uC[16];${NOISE}
vec3 groundCol(){int m=int(vM+.5);vec2 p=vW+400.;vec3 c=uC[m];float fw=length(fwidth(vW)),d=1.-smoothstep(.12,.55,fw);
 float a=vn(p*.045),b=vn(p*.31+9.),e=vn(p*2.7);
 if(m==0||m==2||m==1){c=mix(c,uC[1],smoothstep(.5,.85,a)*(m==0?.42:.2));c*=.9+.2*b;c*=1.+(e-.5)*.26*d;}
 else if(m==3){vec2 q=vec2(p.x*.97+p.y*.24,p.y*.97-p.x*.24);vec2 id=floor(q/vec2(15.,11.));vec2 f=fract(q/vec2(15.,11.));float r=h21(id);
  c=mix(c,r<.35?vec3(.30,.20,.12):r<.7?uC[0]:uC[2],.55);c*=r<.55?(.82+.3*step(.5,fract(q.x*(r<.3?.9:.6)))):1.;c*=.92+.18*e;c=mix(c,uC[14],step(f.x,.07)*.8);}
 else if(m==4||m==10){c*=.93+.14*b;c*=1.+(h21(floor(p*7.))-.5)*.13*d;c*=1.-.1*smoothstep(.62,.7,vn(p*.12+40.));}
 else if(m==5||m==7||m==15){vec2 q=p/(m==7?2.:1.);vec2 f=abs(fract(q)-.5);c*=.95+.1*h21(floor(q));c*=.96+.08*b;c*=1.-.16*d*smoothstep(.455,.49,max(f.x,f.y));}
 else if(m==6||m==9){vec2 q=p*vec2(1.6,.8);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);c*=.93+.14*h21(floor(q));c*=1.-.14*d*smoothstep(.43,.48,max(f.x,f.y));}
 else if(m==8){c*=.74+.5*mix(.5,h21(floor(p*4.)),d);c*=.92+.16*b;}
 else if(m==11){c*=.95+.1*step(.5,fract((p.x*.3+p.y*.95)/9.));}
 else c*=.93+.14*e;
 return c;}`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=groundCol();');
  };
  return m;
}
export function buildGround(W, bin, scene) {
  const g = W.ground, mat = groundMaterial();
  for (const [off, n, ni] of g.chunks) {
    let o = off; const X = new Uint16Array(bin, o, n); o += n * 2; const Z = new Uint16Array(bin, o, n); o += n * 2; const Y = new Uint16Array(bin, o, n); o += n * 2;
    const I = new Uint16Array(bin, o, ni); o += ni * 2; const A = new Int8Array(bin, o, n); o += n; const B = new Int8Array(bin, o, n); o += n; const M = new Uint8Array(bin, o, n);
    const p = new Float32Array(n * 3), q = new Float32Array(n * 3), m = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      p[i * 3] = X[i] / 60 + g.x0; p[i * 3 + 1] = Y[i] / 1000 - 5; p[i * 3 + 2] = Z[i] / 60 + g.z0; const a = A[i] / 127, b = B[i] / 127;
      q[i * 3] = a; q[i * 3 + 1] = Math.sqrt(Math.max(.01, 1 - a * a - b * b)); q[i * 3 + 2] = b; m[i] = M[i];
    }
    const e = new T.BufferGeometry(); e.setAttribute('position', new T.BufferAttribute(p, 3)); e.setAttribute('normal', new T.BufferAttribute(q, 3)); e.setAttribute('mat', new T.BufferAttribute(m, 1)); e.setIndex(new T.BufferAttribute(I, 1));
    const k = new T.Mesh(e, mat); k.receiveShadow = true; k.matrixAutoUpdate = false; scene.add(k);
  }
}
const railTex = () => texture(paint(64, 64, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, 7); c.fillRect(0, h - 13, w, 5); for (let i = 0; i < 4; i++) c.fillRect(i * 16 + 5, 0, 5, h); }));
const meshTex = () => texture(paint(64, 64, (c, w, h) => { c.strokeStyle = '#fff'; c.lineWidth = 3; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 8, 0); c.lineTo(i * 8, h); c.stroke(); } for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(0, i * 16); c.lineTo(w, i * 16); c.stroke(); } c.fillStyle = '#fff'; c.fillRect(0, 0, 7, h); }));
const trackTex = () => texture(paint(128, 128, (c, w, h) => {
  const r = rng(5); for (let j = 0; j < 4; j++) { const y = j * 32 + 8; c.fillStyle = ['#b9b1a4', '#aaa295', '#c1b9ac', '#b1a99b'][j]; c.fillRect(8, y, w - 16, 13); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(8, y + 13, w - 16, 3); }
}));
/** points every few metres along x,z,y triples, with direction */
export function sampleLine(a) { const o = []; let d = 0; for (let i = 0; i < a.length; i += 3) { if (i) d += Math.hypot(a[i] - a[i - 3], a[i + 1] - a[i - 2]); o.push([a[i], a[i + 2], a[i + 1], d]); } return o; }
function strip(g, line, off, w, k, lift, uv) {
  const n = line.length / 3, L = [], R = []; let d = 0; const D = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3; let dx = line[b] - line[a], dz = line[b + 1] - line[a + 1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const x = line[i * 3], z = line[i * 3 + 1], y = line[i * 3 + 2] + lift; if (i) d += Math.hypot(x - line[i * 3 - 3], z - line[i * 3 - 2]); D.push(d);
    L.push([x + dz * (off - w / 2) * -1, y, z + dx * (off - w / 2)]); R.push([x + dz * (off + w / 2) * -1, y, z + dx * (off + w / 2)]);   // + = right of travel
  }
  for (let i = 1; i < n; i++) g.quad(L[i - 1], R[i - 1], R[i], L[i], k, uv ? [0, D[i - 1] / uv, 1, D[i - 1] / uv, 1, D[i] / uv, 0, D[i] / uv] : 0);
}
export function buildStreets(W, gr, scene) {
  const out = {}, solid = new Geo(), rails = new Geo(), mesh = new Geo(), marks = new Geo(), track = new Geo(), white = col('#eeeae0'), yellow = col('#f0b92d');
  // kerbs
  const kc = col('#d9d4c8'), kd = col('#a9a498');
  for (const k of W.kerb) for (let i = 3; i < k.length; i += 3) {
    const ax = k[i - 3], az = k[i - 2], ay = k[i - 1], bx = k[i], bz = k[i + 1], by = k[i + 2], l = Math.hypot(bx - ax, bz - az); if (l < .1) continue;
    const nx = -(bz - az) / l * .16, nz = (bx - ax) / l * .16, t = .15;
    solid.quad([ax - nx, ay + t, az - nz], [ax + nx, ay + t, az + nz], [bx + nx, by + t, bz + nz], [bx - nx, by + t, bz - nz], kc);
    solid.quad([ax + nx, ay - .2, az + nz], [bx + nx, by - .2, bz + nz], [bx + nx, by + t, bz + nz], [ax + nx, ay + t, az + nz], kd);
    solid.quad([bx - nx, by - .2, bz - nz], [ax - nx, ay - .2, az - nz], [ax - nx, ay + t, az - nz], [bx - nx, by + t, bz - nz], kd);
  }
  // lane dashes, zebra crossings
  const crossed = (x, z) => W.zebra.some(([ax, az, , bx, bz]) => { const dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * u, z - az - dz * u) < 4; });
  W.mark.forEach(m => {
    const s = sampleLine(m); for (let i = 1; i < s.length - 1; i += 2) { const a = s[i], b = s[i + 1]; if (crossed((a[0] + b[0]) / 2, (a[2] + b[2]) / 2)) continue; const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / l * .13, nz = (b[0] - a[0]) / l * .13; marks.quad([a[0] - nx, a[1] + .05, a[2] - nz], [a[0] + nx, a[1] + .05, a[2] + nz], [b[0] + nx, b[1] + .05, b[2] + nz], [b[0] - nx, b[1] + .05, b[2] - nz], white); }
  });
  for (const [ax, az, ay, bx, bz, by] of W.zebra) {
    const l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, vx = -uz * 2.1, vz = ux * 2.1;
    for (let d = .6; d < l - .5; d += 1.15) { const y = ay + (by - ay) * d / l + .055, x0 = ax + ux * d, z0 = az + uz * d, x1 = x0 + ux * .58, z1 = z0 + uz * .58; marks.quad([x0 - vx, y, z0 - vz], [x0 + vx, y, z0 + vz], [x1 + vx, y, z1 + vz], [x1 - vx, y, z1 - vz], white); }
  }
  // tram track, rails, platform edges
  const steel = col('#6d625a'), shine = col('#a39c94'), lt = W.low;
  W.tram.forEach((t, k) => {
    strip(track, t, 0, 2.7, [1, 1, 1], .07, 2.8);
    for (const o of [-.75, .75]) { strip(solid, t, o, .15, shine, .24); for (const s of [-1, 1]) strip(solid, t, o + s * .1, .06, steel, .15); }
    const p = []; for (let i = 0; i < t.length; i += 3) if (t[i + 1] > 79 && t[i + 1] < 128.5) p.push(t[i], t[i + 1], lt.plat);
    const side = k ? 1 : 1; strip(marks, p, side * 1.75, .34, yellow, .06); strip(solid, p, side * 1.52, .16, col('#d8d2c6'), .03);
    for (let i = 3; i < p.length; i += 3) { const dx = p[i] - p[i - 3], dz = p[i + 1] - p[i - 2], l = Math.hypot(dx, dz), nx = -dz / l * 1.44 * side, nz = dx / l * 1.44 * side; const a = [p[i - 3] + nx, lt.track - .2, p[i - 2] + nz], b = [p[i] + nx, lt.track - .2, p[i + 1] + nz], q = [b[0], lt.plat + .03, b[2]], r = [a[0], lt.plat + .03, a[2]]; solid.quad(b, a, r, q, col('#a29b8f')); }
  });
  // bridge: walls below, edge beams, railings
  const D = W.deck, dn = D.length / 3, conc = col('#cbc5b8'), dark = col('#8f897e'), orange = col('#e2622b'), teal = col('#1f8a70'); let xmin = 1e9, xmax = -1e9; for (let i = 0; i < D.length; i += 3) { xmin = Math.min(xmin, D[i]); xmax = Math.max(xmax, D[i]); }
  const cap = [];
  for (let i = 0; i < dn; i++) {
    let a = [D[i * 3], D[i * 3 + 2], D[i * 3 + 1]], j = (i + 1) % dn, b = [D[j * 3], D[j * 3 + 2], D[j * 3 + 1]]; cap.push(a[0], a[2]); const l = Math.hypot(b[0] - a[0], b[2] - a[2]); if (l < .2) continue;
    const mx = (a[0] + b[0]) / 2, side = mx < xmin + 3 || mx > xmax - 3;
    const lo = side ? lt.plat - .6 : null, f = (p, y) => [p[0], y, p[2]];
    const q = (u, v, y0, y1, c) => { solid.quad(f(u, y0), f(v, y0), f(v, v[1] + y1), f(u, u[1] + y1), c); solid.quad(f(v, y0), f(u, y0), f(u, u[1] + y1), f(v, v[1] + y1), c); };
    if (side) q(a, b, lo, -.02, conc); else q(a, b, Math.min(a[1], b[1]) - 1.3, .12, conc);
  }
  const fake = new Geo(); fake.flat(cap, D[2] - .3, [1, 1, 1]); const sh = new T.Mesh(fake.build(), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide })); sh.castShadow = true; scene.add(sh);
  // outdoor steps on a slope: they follow the higher side of the ground, so nothing sticks out of it
  const slope = f => {
    let q = []; for (let i = 0; i < f.length; i += 3) q.push([f[i], f[i + 1]]); for (let k = 0; k < 2; k++) { const o = [q[0]]; for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(q.at(-1)); q = o; }
    const w = 1.5, S = []; let len = 0; for (let i = 1; i < q.length; i++) len += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); const n = Math.round(len / .62), at = d => { for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l || i === q.length - 1) return [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; d -= l; } };
    for (let i = 0; i < n; i++) { const [x, z, ux, uz] = at((i + .5) / n * len), g = []; for (let o = -2.2; o < 2.3; o += .4) for (const e of [-.7, 0, .7]) g.push(gr.y(x - uz * o + ux * e, z + ux * o + uz * e)); S.push({ x, z, ux, uz, y: Math.max(...g) + .16, lo: Math.min(...g) - .5 }); }
    for (let i = n - 2; i >= 0; i--) S[i].y = Math.max(S[i].y, S[i + 1].y + .04);
    for (const s of S) solid.box(s.x, s.lo, s.z, len / n + .24, s.y - s.lo, w * 2, Math.atan2(s.uz, s.ux), dark, 0, true, conc);
    for (const o of [-1, 1]) ribbon(rails, S.filter((s, i) => i % 2 === 0 || i === n - 1).flatMap(s => [s.x - s.uz * w * o, s.z + s.ux * w * o, s.y]), 1.35, orange, 1.6);
  };
  // stairs: solid steps with orange railings, like at the real stop
  for (const f of W.stairs) {
    const n = f.length / 3, base = Math.min(f[2], f[f.length - 1]) - .5, w = 2.5;
    if (n > 4) { slope(f); continue; }
    for (let i = 1; i < n; i++) {
      const a = f.slice(i * 3 - 3, i * 3), b = f.slice(i * 3, i * 3 + 3), l = Math.hypot(b[0] - a[0], b[1] - a[1]), rot = Math.atan2(b[1] - a[1], b[0] - a[0]), flat = Math.abs(b[2] - a[2]) < .1, m = flat ? 1 : Math.max(2, Math.round(Math.abs(b[2] - a[2]) / .3));
      for (let s = 0; s < m; s++) { const t = (s + .5) / m, y = flat ? a[2] : a[2] + (b[2] - a[2]) * (b[2] > a[2] ? (s + 1) / m : s / m); solid.box(a[0] + (b[0] - a[0]) * t, base, a[1] + (b[1] - a[1]) * t, l / m + (flat ? w : .02), y - base, w, rot, dark, 0, true, conc); }
      if (!flat) for (const s of [-1, 1]) { const nx = -(b[1] - a[1]) / l * w / 2 * s, nz = (b[0] - a[0]) / l * w / 2 * s; ribbon(rails, [a[0] + nx, a[1] + nz, a[2], b[0] + nx, b[1] + nz, b[2]], 1.35, orange, 1.6); }
    }
  }
  // railings on the bridge edges beside the stairs
  const dy = D[2], E = (x0, z0, x1, z1, k = orange) => ribbon(rails, [x0, z0, gr.y(x0, z0) + .1, x1, z1, gr.y(x1, z1) + .1], 1.35, k, 1.6);
  for (const z of [80.2, 126.8]) for (const [a, b] of z < 100 ? [[22, 29.2], [36, 48.3], [55.2, 62]] : [[22, 26.6], [33.4, 45.8], [52.4, 58]]) ribbon(rails, [a, z, dy + .1, b, z, dy + .1], 1.35, teal, 1.6);
  // tunnel mouths
  const mouth = (x, z, y, ux, uz, wd) => {   // u points out of the tunnel; the frame runs back into the embankment
    const r = Math.atan2(uz, ux) + Math.PI / 2, H = 3.9, P = (s, u, h) => [x - uz * s + ux * u, y + h, z + ux * s + uz * u], dp = 8, tp = col('#d8d2c5');
    for (const s of [-1, 1]) {
      const q = P(s * (wd / 2 + .4), .3 - dp / 2, -1); solid.box(q[0], q[1], q[2], .8, H + 1.6, dp, r, conc, 0, true, tp);
      for (let i = 0; i < 4; i++) { const w = P(s * (wd / 2 + 1.4 + i * 1.3), -.55 - i * .25, -1), h = H + 1.45 - i * .62; solid.box(w[0], w[1], w[2], 1.36, h, .5, r, mul(conc, .95 - i * .015), 0, true, tp); }
    }
    const c = P(0, .3 - dp / 2, H - .12); solid.box(c[0], c[1], c[2], wd + 1.6, .75, dp, r, conc, 0, true, tp);
    const k = col('#0f1013'), k2 = col('#3a3a40'); for (const f of [1, -1]) solid.quad(P(-wd / 2 * f, .12, 0), P(wd / 2 * f, .12, 0), P(wd / 2 * f, .12, H - .1), P(-wd / 2 * f, .12, H - .1), k2, 0, 0, k);
    const l = P(0, .5, H + .1); solid.box(l[0], l[1], l[2], 1.8, .24, .25, r, col('#ffe9a8')); ribbon(rails, [...[P(-wd / 2 - .8, .2, 0), P(wd / 2 + .8, .2, 0)].flatMap(q => [q[0], q[2], y + H + .6])], 1.35, teal, 1.6);
  };
  out.mouths = [];
  for (const [ax, az, ay, bx, bz, by] of W.portal) { const l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l; mouth(ax - ux * 2.6, az - uz * 2.6, ay, -ux, -uz, 5.2); mouth(bx + ux * 2.6, bz + uz * 2.6, by, ux, uz, 5.2); }
  // retaining walls
  for (const w of W.wall) for (let i = 4; i < w.length; i += 4) {
    const [ax, az, al, ah] = w.slice(i - 4, i), [bx, bz, bl, bh] = w.slice(i, i + 4), l = Math.hypot(bx - ax, bz - az); if (l < .2) continue; const nx = -(bz - az) / l * .2, nz = (bx - ax) / l * .2, t = Math.max(ah, al + .5) + .25, s = Math.max(bh, bl + .5) + .25, c = mul(conc, .92);
    solid.quad([ax + nx, al - .5, az + nz], [bx + nx, bl - .5, bz + nz], [bx + nx, s, bz + nz], [ax + nx, t, az + nz], c); solid.quad([bx - nx, bl - .5, bz - nz], [ax - nx, al - .5, az - nz], [ax - nx, t, az - nz], [bx - nx, s, bz - nz], c);
    solid.quad([ax + nx, t, az + nz], [bx + nx, s, bz + nz], [bx - nx, s, bz - nz], [ax - nx, t, az - nz], mul(conc, 1.08));
  }
  // fences, hedges
  const green = col('#3f6f4d'); W.fence.forEach((f, i) => ribbon(mesh, f, i % 3 ? 1.7 : 1.4, i % 4 ? green : col('#8a8f8c'), 2.4));
  for (const h of W.hedge) for (let i = 3; i < h.length; i += 3) { const dx = h[i] - h[i - 3], dz = h[i + 1] - h[i - 2], l = Math.hypot(dx, dz); solid.box((h[i] + h[i - 3]) / 2, (h[i + 2] + h[i - 1]) / 2 - .2, (h[i + 1] + h[i - 2]) / 2, l, 1.4, 1, Math.atan2(dz, dx), col('#4c7a38'), 0, true, col('#6b9a4a')); }
  // wires and masts of the tram line
  const mast = col('#7f8a8c'), pts = [], c1 = sampleLine(W.tram[0]), c2 = sampleLine(W.tram[1]).reverse(); let prev = null;
  for (let i = 4; i < c1.length; i += 9) {
    const a = c1[i], b = c2.reduce((m, q) => Math.hypot(q[0] - a[0], q[2] - a[2]) < Math.hypot(m[0] - a[0], m[2] - a[2]) ? q : m), x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2, y = a[1];
    if (z > 76 && z < 131) { continue; }
    solid.tube(x, y - .3, z, .19, .14, 8.2, 6, mast); const r = Math.atan2(b[2] - a[2], b[0] - a[0]); solid.box(x, y + 6.7, z, Math.hypot(b[0] - a[0], b[2] - a[2]) + 1.2, .14, .14, r, mast);
    if (prev) for (const [p, q] of [[prev.a, a], [prev.b, b]]) {
      if ((p[2] - 100) * (q[2] - 100) < 0) { const at = z => { const u = (z - p[2]) / (q[2] - p[2]); return [p[0] + (q[0] - p[0]) * u, lt.track + 4, z]; }, [e, f] = p[2] < q[2] ? [at(74.5), at(128.5)] : [at(128.5), at(74.5)]; pts.push(p[0], p[1] + 5.8, p[2], ...e, ...e, ...f, ...f, q[0], q[1] + 5.8, q[2]); continue; }   // low under the bridge
      const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 5.2, (p[2] + q[2]) / 2]; pts.push(p[0], p[1] + 5.8, p[2], ...m, ...m, q[0], q[1] + 5.8, q[2]); }
    prev = { a, b };
  }
  const wl = new T.BufferGeometry(); wl.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); scene.add(new T.LineSegments(wl, new T.LineBasicMaterial({ color: 0x3a3d40, transparent: true, opacity: .55 })));
  // lamps, bins, benches that already stand there
  const pole = col('#8d9696'), head = col('#f4f1e6');
  for (let i = 0; i < W.lamp.length; i += 3) { const [x, z, y] = W.lamp.slice(i, i + 3), r = (x * 7.3 + z) % 6.28; solid.tube(x, y - .2, z, .13, .08, 8, 6, pole); solid.box(x + Math.cos(r) * .8, y + 7.75, z + Math.sin(r) * .8, 1.9, .12, .34, r, head); }
  for (let i = 0; i < W.bin.length; i += 3) { const [x, z, y] = W.bin.slice(i, i + 3); solid.tube(x, y, z, .32, .36, 1.1, 7, col('#3b6b55')); }
  for (let i = 0; i < W.bench.length; i += 4) { const [x, z, y, d] = W.bench.slice(i, i + 4); benchGeo(solid, x, y, z, (d - 90) * Math.PI / 180, 1.25); }
  // stop shelters
  for (const [x, z, y, l, w, r] of W.shelter) shelter(solid, rails, x, y, z, Math.max(3.4, l), Math.max(1.5, w), r * Math.PI / 180, teal);
  const lam = new T.MeshLambertMaterial({ vertexColors: true }), add = (g, m, cast, rec = true) => { const k = new T.Mesh(g.build(), m); k.castShadow = cast; k.receiveShadow = rec; scene.add(k); return k; };
  add(solid, lam, true); add(marks, new T.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), false);
  add(track, new T.MeshLambertMaterial({ map: trackTex(), alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -1 }), false);
  add(rails, new T.MeshLambertMaterial({ map: railTex(), vertexColors: true, alphaTest: .4, side: T.DoubleSide }), true, false);
  add(mesh, new T.MeshLambertMaterial({ map: meshTex(), vertexColors: true, alphaTest: .4, side: T.DoubleSide }), false, false);
  return out;
}
/** park bench: wooden slats on dark legs. Also used for the benches the player builds. */
export function benchGeo(g, x, y, z, r, s = 1.5) {
  const w = col('#b9793f'), w2 = col('#a5682f'), k = col('#3b3f42'), C = Math.cos(r), S = Math.sin(r), at = (a, b) => [x + a * C - b * S, z + a * S + b * C];
  for (const a of [-.75, .75]) { const [px, pz] = at(a * s, 0); g.box(px, y, pz, .1 * s, .44 * s, .5 * s, r, k); const [qx, qz] = at(a * s, -.27 * s); g.box(qx, y + .4 * s, qz, .1 * s, .5 * s, .08 * s, r, k); }
  for (let i = 0; i < 3; i++) { const [px, pz] = at(0, (-.17 + i * .18) * s); g.box(px, y + .44 * s, pz, 1.9 * s, .06 * s, .15 * s, r, i % 2 ? w2 : w); }
  for (let i = 0; i < 2; i++) { const [px, pz] = at(0, -.3 * s); g.box(px, y + (.6 + i * .2) * s, pz, 1.9 * s, .15 * s, .06 * s, r, i ? w : w2); }
}
function shelter(g, rails, x, y, z, l, w, r, k) {
  const C = Math.cos(r), S = Math.sin(r), at = (a, b) => [x + a * C - b * S, z + a * S + b * C], glass = col('#a9cfd0'), H = 3.1;
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const [px, pz] = at(a * (l / 2 - .1), b * (w / 2 - .1)); g.box(px, y, pz, .14, H, .14, r, k); }
  { const [px, pz] = at(0, 0); g.box(px, y + H, pz, l + .5, .2, w + .6, r, k, 0, false, col('#2c9c80')); }
  { const [px, pz] = at(0, -w / 2 + .12); g.box(px, y + .35, pz, l - .3, H - .8, .05, r, glass); g.box(px, y + .75, pz, l * .7, .12, .7, r, col('#b9793f')); }
}
