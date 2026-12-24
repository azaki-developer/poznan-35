// The cloud the player steers, and its shadow.
import * as T from '../lib/three-game.js?v=88e8826e';
import { Geo } from './geo.js?v=5c2f1185';
export function makeCloud(S) {
  const M = [[0, 0, 0, 9], [9, -1.5, 2, 6.5], [-9, -1.5, -1, 7], [3, 3.5, -4, 7], [-4, 3, 4, 6.5], [15, -3, -1, 4.5], [-15.5, -3, 1, 5]], g = new Geo(); for (const [x, y, z, r] of M) { const b = new T.IcosahedronGeometry(r, 3), P = b.attributes.position; for (let k = 0; k < P.count; k += 3) { const s = g.count; for (let q = 0; q < 3; q++) { const X1 = P.getX(k + q) / r, Y1 = P.getY(k + q) / r, Z1 = P.getZ(k + q) / r, v = .8 + .2 * Math.min(1, Math.max(0, Y1 * .7 + .55 + y * .03)); g.v(x + X1 * r, y + Math.max(-.55, Y1) * r * .78, z + Z1 * r, X1, Y1, Z1, [v * .97, v * .985, v]); } g.i.push(s, s + 1, s + 2); } }
  const geo = g.build(), G = new T.Group(), m = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#9fb2bd', emissiveIntensity: .42, transparent: true, opacity: .9 }), pre = new T.Mesh(geo, new T.MeshBasicMaterial({ colorWrite: false })), top = new T.Mesh(geo, m); pre.renderOrder = 20; top.renderOrder = 21; pre.material.transparent = true; G.add(pre, top);
  const d = new T.Mesh(new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#1d3142', transparent: true, opacity: .38, depthWrite: false, depthTest: false })); d.renderOrder = 1; G.visible = d.visible = false; S.add(G, d); return { G, d, m };
}
