// Portraits and card pictures, photographed once at the start with the same 3D models as in the game.
import * as T from '../lib/three-game.js';
import { extra } from './things.js';
import { TOOLS } from './sim.js';

export const PEOPLE = { kuba: '#7fb7d6', halina: '#e9c46a', marek: '#8fbf9a', ola: '#f0a58c', student: '#b8a7d9', office: '#9ec5c9', kid: '#f2b36b' };
/** crowd, things and cloud have to be in `scene` while this runs. Leaves the renderer at pixel ratio 1 */
export function shoot(R, canvas, scene, crowd, things, cloud, color) {
  const pic = {}, cam = new T.PerspectiveCamera(26, 1, .1, 300), L1 = new T.HemisphereLight('#ffffff', '#c9b08a', 1.7), L2 = new T.DirectionalLight('#fff3dc', 1.9), blob = new T.Mesh(new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#20342a', transparent: true, opacity: .3, depthWrite: false })), lawn = new T.Mesh(new T.CircleGeometry(1, 60).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff' })), path = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff' }));
  L2.position.set(3, 6, 7); lawn.position.y = -.03; path.position.y = -.015; scene.add(L1, L2); R.setPixelRatio(1);
  const shot = (w, h, bg, pos, look, q = .86, zoom = 1) => { R.setSize(w, h, false); cam.aspect = w / h; cam.zoom = zoom; cam.position.set(...pos); cam.lookAt(...look); cam.updateProjectionMatrix(); scene.background = new T.Color(bg); R.render(scene, cam); return canvas.toDataURL('image/jpeg', q); };
  for (const k in PEOPLE) { crowd.begin(); crowd.put(k, 3, 0, 0, 0, .38, .6, .3, 0, 0); crowd.end(); const y = 3.08 * (k === 'kid' ? .7 : k === 'halina' ? .92 : 1); pic[k] = shot(160, 160, PEOPLE[k], [0, y + .25, 4.3], [0, y, 0]); }
  /** two pictures of each thing: k for the tray and half-time, k_w (wide) for the item cards. items: what stands there, folk: [kind, x, z, dir, pose], shade: [x, z, rx, rz] dark patch, road: turn of the grey path or null */
  const scenePic = (k, zoom, items, folk, shade, bg, pos, look, road = null) => {
    things.begin(); for (const i of items) things.put({ y: 0, id: 0, ...i }); crowd.begin(); folk.forEach(([who, x, z, dir, pose = 0, y = 0, br], i) => { crowd.put(who, i * 3 + 2, x, y, z, dir, .7 + i, pose ? 0 : .7, pose, 0); if (br) things.brolly(x, y, z, dir, 1, new T.Color(br)); }); things.end(); crowd.end();
    lawn.material.color.set(bg[1]); lawn.scale.setScalar(60); path.material.color.set('#e4dccb'); path.visible = road != null; path.rotation.y = road || 0; path.scale.set(4.4, 1, 80); blob.visible = !!shade; if (shade) { blob.position.set(shade[0], .02, shade[1]); blob.scale.set(shade[2], 1, shade[3]); blob.rotation.y = shade[4] || 0; } scene.add(lawn, path, blob); pic[k] = shot(420, 300, bg[0], pos, look); pic[k + '_w'] = shot(840, 240, bg[0], pos, look, .84, zoom); scene.remove(lawn, path, blob);
  };
  const fog = new T.Group(), puff = new T.MeshBasicMaterial({ color: '#f4fbff', transparent: true, opacity: .34, depthWrite: false }); for (let i = 0; i < 26; i++) { const a = i * 2.4, m = new T.Mesh(new T.SphereGeometry(.34 + (i % 5) * .11, 12, 9), puff); m.position.set(Math.cos(a) * (.3 + (i % 7) * .26), 3.9 - (i % 9) * .36, .2 + Math.sin(a) * .9); fog.add(m); }
  const S = TOOLS, sky = '#bfe0ef', grass = ['#cfe6ee', '#a9cd78'], stone = ['#d8e6ea', '#cbbf9f'];
  scenePic('row', 1.24, [-9, 0, 9].map(x => ({ t: 'tree', x, z: -3.4, h: S.tree.h, r: S.tree.r })), [['student', -6.5, .2, 1.57], ['ola', -.5, .4, 1.57], ['office', 6, -.2, 1.57]], [0, .1, 13.5, 2.9], grass, [2.4, 11, 40], [.6, 5.6, 0], 1.571);
  scenePic('tree', 1, [{ t: 'tree', x: 0, z: 0, h: S.tree.h, r: S.tree.r }], [['student', 4.6, 3.4, -.9]], [3.6, -.6, 4, 3.4], grass, [2.2, 10, 33], [1.6, 5.9, 0]); pic.tree_w = pic.row_w;
  scenePic('big', 1.2, [{ t: 'big', x: 0, z: 0, h: S.big.h, r: S.big.r }], [['office', 7.4, 4, -1], ['kid', 9.4, 3.2, -1], ['ola', 4.4, 1.2, 1.2]], [5.4, -1, 7.4, 5.8], grass, [2.2, 10, 35.5], [2, 6.3, 0]);
  scenePic('bench', 1.35, [{ t: 'bench', x: 0, z: 0, dir: .35 }], [['halina', -.95, .55, .35, 1], ['marek', 1.2, -.2, .35, 1]], [.6, -.2, 4.6, 2.6], grass, [2.6, 4.1, 12.6], [.2, 1.75, 0]);
  scenePic('fountain', 1.12, [{ t: 'fountain', x: 0, z: 0, dir: .2 }], [['kid', -2.05, .5, 1.75], ['kuba', -4.8, .9, 1.6]], [.5, 0, 1.9, 1.5], stone, [1.4, 4.4, 17.5], [-1.3, 2.75, 0]);
  scenePic('sail', 1.12, [{ t: 'sail', x: 0, z: 0, dir: .78 }], [['ola', -.6, .6, .78], ['office', 2.6, 3, .78], ['student', -3.4, -2, .78]], [1, -.4, 7.4, 4.6, .78], stone, [3, 11.5, 31], [0, 2.7, 0], .78);
  scene.add(fog); scenePic('mist', 1.12, [{ t: 'mist', x: 0, z: 0, dir: .55 }], [['student', .7, 1.3, .55], ['kid', -1.4, -2.6, .55]], null, stone, [1, 5, 18.5], [0, 2.35, 0], .55); scene.remove(fog); fog.children.forEach(m => m.geometry.dispose());
  scenePic('brolly', 1.2, [], [['student', -1.7, 0, .3, 0, 0, '#e2475a'], ['office', 1.5, -.6, -.1, 0, 0, '#2f86e0']], [.3, 0, 3.8, 1.6], stone, [.6, 4, 15], [0, 2.95, 0]);
  for (const [k, g, bg, pos, look] of [['icecream', extra.ice, '#bfe6df', [0, 3.6, 12.4], [0, 2.3, 0]], ['coins', extra.gold, '#d9ecc6', [0, 4.6, 9.4], [.1, .95, 0]]]) { const m = new T.Mesh(g(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); m.rotation.y = .4; things.begin(); things.end(); crowd.begin(); crowd.end(); scene.add(m); pic[k] = shot(420, 300, bg, pos, look); pic[k + '_w'] = shot(840, 240, bg, pos, look, .84); scene.remove(m); m.geometry.dispose(); }
  const both = (k, bg, d = 78) => { pic[k] = shot(420, 300, bg, [0, 10, d], [0, 0, 0]); pic[k + '_w'] = shot(840, 240, bg, [0, 10, d], [0, 0, 0], .84, 1.1); };
  things.begin(); things.end(); crowd.begin(); crowd.end(); cloud.G.visible = true; cloud.G.position.set(0, 0, 0); cloud.G.scale.setScalar(1); scene.add(cloud.G); both('cloud', '#7fbce4', 88); cloud.G.scale.setScalar(1.35); both('bigcloud', '#5ba3d6'); cloud.G.scale.setScalar(.62); cloud.G.position.x = -13; both('fastcloud', '#a8d5ef'); cloud.G.visible = false; cloud.G.scale.setScalar(1); pic.benches = pic.bench; pic.benches_w = pic.bench_w; scene.remove(L1, L2); return pic;
}
