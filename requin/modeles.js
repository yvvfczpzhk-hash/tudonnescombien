// Tous les objets 3D du jeu. Chaque objet est fusionné en un seul maillage coloré par sommet : léger pour un téléphone.
import * as T from 'three';
export const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, side: T.DoubleSide });
const E = new T.Euler(), Q = new T.Quaternion();
// pièces : [géométrie, couleur, [x,y,z], [rx,ry,rz], [sx,sy,sz]]
export function fusion(pieces) {
  const pos = [], nor = [], col = [], c = new T.Color(), m = new T.Matrix4(), nm = new T.Matrix3(), v = new T.Vector3();
  for (const [g0, k, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]] of pieces) {
    const g = g0.index ? g0.toNonIndexed() : g0; m.compose(new T.Vector3(...p), Q.setFromEuler(E.set(...r)), new T.Vector3(...s)); nm.getNormalMatrix(m); c.set(k);
    const a = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b);
    }
  }
  const g = new T.BufferGeometry();
  for (const [n, d] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(n, new T.Float32BufferAttribute(d, 3));
  return g;
}
export function maille(pieces, m = mat) { const o = new T.Mesh(fusion(pieces), m); o.castShadow = o.receiveShadow = true; return o; }
const sph = (r, a = 18, b = 12, ...x) => new T.SphereGeometry(r, a, b, ...x), cyl = (a, b, h, n = 14) => new T.CylinderGeometry(a, b, h, n), cap = (r, l) => new T.CapsuleGeometry(r, l, 5, 12), boite = (x, y, z) => new T.BoxGeometry(x, y, z);
const PI = Math.PI;

const HABITS = [0xef4b3f, 0x5a4bd6, 0x20a464, 0xffc23a, 0xf27bb5, 0x2aa7e0, 0xff8a3c, 0x7a4b2a, 0xf4f1ea, 0x14b8a6], CHEV = [0x3a2618, 0xe0b04a, 0x17181c, 0x8a3b1c, 0xdedee6], PEAU = [0xf0b78d, 0x9a6238, 0xf4c9a6, 0x6f4427, 0xd99a6c];
const cache = [];
export function perso(i) {
  i %= 20;
  if (!cache[i]) {
    const h = HABITS[i % 10], c = CHEV[(i * 3) % 5], p = PEAU[(i * 7 + (i >> 2)) % 5];
    const corps = [[cap(.34, .5), h, [0, .55, 0]], [sph(.4), p, [0, 1.36, 0]], [sph(.43, 18, 10, 0, 7, 0, 1.45), c, [0, 1.4, -.04], [-.25, 0, 0]], [sph(.09, 10, 8), 0x5a1512, [0, 1.2, .36], [0, 0, 0], [1, 1.35, .5]]], bras = [];
    for (const s of [-1, 1]) {
      corps.push([sph(.105, 12, 8), 0xffffff, [s * .155, 1.4, .34]], [sph(.052, 8, 6), 0x111418, [s * .155, 1.39, .435]]);
      bras.push([cap(.1, .5), h, [s * .5, .28, .05], [0, 0, -s * .4]], [sph(.13, 10, 8), p, [s * .62, .66, .05]]);
    }
    cache[i] = [fusion(corps), fusion(bras)];
  }
  const g = new T.Group(), a = new T.Mesh(cache[i][0], mat), b = new T.Mesh(cache[i][1], mat); a.castShadow = b.castShadow = a.receiveShadow = true; b.position.y = .77; g.add(a, b); g.bras = b; return g;
}
export function radeau() {
  const g = new T.Group(), p = [];
  for (let i = 0; i < 7; i++) p.push([cyl(.29, .29, 4.9 + (i % 3) * .16), i % 2 ? 0xb9793f : 0xa56731, [-1.62 + i * .54, 0, 0], [PI / 2, 0, 0]]);
  for (const z of [-1.7, 0, 1.7]) p.push([boite(3.8, .14, .28), 0x7a4620, [0, .31, z]]);
  p.push([cyl(.05, .06, 1.5, 8), 0x7a4620, [1.55, .95, -2.05]], [boite(.7, .44, .04), 0xe5342b, [1.18, 1.45, -2.05]]);
  g.add(maille(p));
  g.moteur = maille([[boite(.5, .6, .45), 0xe5342b, [0, .55, 0]], [boite(.42, .16, .38), 0xffffff, [0, .92, 0]], [cyl(.08, .08, 1, 8), 0x46505f, [0, 0, -.05]]]); g.moteur.position.set(0, .1, -2.7); g.moteur.visible = false; g.add(g.moteur);
  g.rame = maille([[cyl(.06, .06, 2.6, 8), 0xd8a867, [0, 0, 0]], [boite(.42, .8, .07), 0xffd23f, [0, -1.5, 0]]]); g.rame.visible = false; g.add(g.rame);
  return g;
}
export function requin() {
  const k = new T.Group(), gris = 0x5d7487, bl = 0xf1f4f2;
  const ail = new T.Shape(); ail.moveTo(0, 0); ail.quadraticCurveTo(.4, 2, -.7, 2.9); ail.quadraticCurveTo(-1.6, 1.4, -2.5, 0);
  const aileron = new T.ExtrudeGeometry(ail, { depth: .18, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 2, curveSegments: 8 });
  k.add(maille([[sph(2.1, 28, 20), gris, [0, .5, -2.6], [0, 0, 0], [1, .98, 2.1]], [sph(2.02, 28, 20), bl, [0, .1, -2.45], [0, 0, 0], [.97, .92, 2.05]],
    [aileron, gris, [.09, 2.1, -1.9], [0, -PI / 2, 0], [.8, .8, .8]], [sph(1.5), 0x3a0a12, [0, .25, -.55], [0, 0, 0], [1, .85, .8]],
    [boite(2.6, .16, 1.1), gris, [2.5, -.1, -2.2], [0, .5, -.35]], [boite(2.6, .16, 1.1), gris, [-2.5, -.1, -2.2], [0, -.5, .35]]]));
  const haut = [[sph(1.75, 30, 14, 0, PI * 2, 0, PI / 2), gris, [0, 0, 0], [0, 0, 0], [1, .95, 1.75]], [new T.CircleGeometry(1.72, 30), 0xb3323c, [0, 0, 0], [PI / 2, 0, 0], [.98, 1.72, 1]]];
  const bas = [[sph(1.45, 30, 14, 0, PI * 2, PI / 2, PI / 2), bl, [0, 0, 0], [0, 0, 0], [1, .7, 1.6]], [new T.CircleGeometry(1.42, 30), 0xc94450, [0, .01, 0], [-PI / 2, 0, 0], [1, 1.58, 1]], [sph(.62), 0xe8707a, [0, .12, .4], [0, 0, 0], [1, .4, 1.7]]];
  for (let i = 0; i < 13; i++) {
    const a = PI * (.05 + .9 * i / 12), x = Math.cos(a), z = Math.sin(a);
    haut.push([new T.ConeGeometry(.21, .66, 7), 0xffffff, [x * 1.55, -.26, z * 2.75], [PI, 0, 0]]); bas.push([new T.ConeGeometry(.16, .5, 7), 0xffffff, [x * 1.28, .22, z * 2.08]]);
  }
  for (const s of [-1, 1]) haut.push([boite(.85, .2, .26), 0x465a6a, [s * 1, 1.62, 1.12], [.2, -s * .2, s * .45]], [sph(.36, 14, 10), 0xffffff, [s * 1.02, 1.24, 1]], [sph(.3, 14, 10), 0xffffff, [s * .3, .62, 2.55], [0, 0, 0], [.12, .12, .12]]);
  k.haut = new T.Group(); k.haut.position.set(0, .95, .9); k.haut.add(maille(haut)); k.add(k.haut);
  k.bas = new T.Group(); k.bas.position.set(0, -.42, .75); k.bas.add(maille(bas)); k.add(k.bas);
  k.pupille = new T.MeshStandardMaterial({ color: 0x0c0f14, roughness: .1 });
  for (const s of [-1, 1]) { const o = new T.Mesh(sph(.2, 12, 10), k.pupille); o.position.set(s * 1.06, 1.26, 1.23); k.haut.add(o); }
  k.scale.setScalar(1.3); return k;
}
export const baleine = () => maille([[sph(1, 28, 18), 0x2f62a8, [0, .2, 0], [0, 0, 0], [2.5, 2, 4.4]], [sph(1, 28, 18), 0xe9f1f7, [0, -.25, .25], [0, 0, 0], [2.3, 1.75, 4.1]],
  [boite(2.4, .25, 1.3), 0x2f62a8, [1.2, .5, -5], [0, -.5, 0]], [boite(2.4, .25, 1.3), 0x2f62a8, [-1.2, .5, -5], [0, .5, 0]], [boite(2.6, .22, 1.2), 0x24508c, [2.9, -.6, .8], [0, .4, -.5]], [boite(2.6, .22, 1.2), 0x24508c, [-2.9, -.6, .8], [0, -.4, .5]],
  ...[-1, 1].flatMap(s => [[sph(.32, 12, 8), 0xffffff, [s * 1.75, .5, 2.7]], [sph(.18, 10, 8), 0x101318, [s * 1.92, .5, 2.92]]])]);
export const poisson = () => maille([[sph(.3, 12, 8), 0xff9a2e, [0, 0, 0], [0, 0, 0], [.6, .8, 1.5]], [new T.ConeGeometry(.28, .4, 4), 0xff7a1a, [0, 0, -.55], [PI / 2, 0, 0], [.4, 1, 1]]]);
export function rocher() { const p = []; for (let i = 0; i < 5; i++) p.push([new T.IcosahedronGeometry(.5 + (i * .37 % .4), 0), i % 2 ? 0x59606e : 0x717a89, [(i - 2) * .42, .1 + (i % 2) * .35, (i * .7 % 1) - .5], [i, i * 2, i]]); return maille(p, matPlat); }
const matPlat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, flatShading: true });
export function bouee() { const p = []; for (let i = 0; i < 8; i++) p.push([new T.TorusGeometry(.6, .22, 10, 6, PI / 4), i % 2 ? 0xffffff : 0xe5342b, [0, .15, 0], [PI / 2, 0, i * PI / 4]]); return maille(p); }
export const buche = () => maille([[cyl(.26, .26, 2.2), 0xa56731]]);
