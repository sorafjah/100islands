import * as T from '../lib/three.module.min.js';
import { RoundedBoxGeometry } from '../lib/RoundedBoxGeometry.js';
export { T };
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const rint = (a, b) => Math.floor(rnd(a, b + 1));
export const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rint(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

export const ease = {
  io: t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2,
  out: t => 1 - (1 - t) ** 3,
  in: t => t * t,
  lin: t => t,
  back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  bounce: t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; },
};
// 動きの管理。owner ごとにまとめて止められる
const tweens = [];
export function tween(owner, dur, fn, e = ease.io) {
  return new Promise(res => { tweens.push({ owner, dur, fn, e, t: 0, res }); fn(e(0), 0); });
}
export const wait = (owner, dur) => tween(owner, dur, () => {});
export function tickTweens(dt) {
  for (const w of tweens.slice()) {
    if (w.dead) continue;
    w.t += dt; const k = clamp(w.t / w.dur);
    w.fn(w.e(k), k);
    if (k >= 1) { w.dead = true; w.res(); }
  }
  for (let i = tweens.length - 1; i >= 0; i--) if (tweens[i].dead) tweens.splice(i, 1);
}
export const killTweens = owner => tweens.forEach(w => { if (w.owner === owner) w.dead = true; });

export const C = {
  ink: 0x1d3557, white: 0xfffdf7, coral: 0xff5a4f, sun: 0xffc21f, orange: 0xff8c2b, leaf: 0x5fbf3f, leaf2: 0x2f9e5b,
  sky: 0x4cc3ff, blue: 0x2a7de1, violet: 0x8d6bf0, pink: 0xff9ebb, wood: 0x9a5b34, sand: 0xffe0a0, stone: 0xb9c2cf, mud: 0x8a5a35,
};
const mats = new Map();
export function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial({ color, roughness: .72, metalness: 0, ...o }));
  return mats.get(k);
}
export function mesh(geo, color, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, color && color.isMaterial ? color : mat(color));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
}
const gc = new Map();
const cached = (k, f) => { if (!gc.has(k)) gc.set(k, f()); return gc.get(k); };
let lod = 0; export const setLod = v => { lod = v; }; // 島に置くときは形をあらくして軽くする
const SPH = r => lod ? (r < .16 ? cached('l1', () => new T.SphereGeometry(1, 8, 6)) : r < .45 ? cached('l2', () => new T.SphereGeometry(1, 14, 10)) : cached('l3', () => new T.SphereGeometry(1, 22, 16))) : r < .3 ? cached('s1', () => new T.SphereGeometry(1, 14, 10)) : r < .8 ? cached('s2', () => new T.SphereGeometry(1, 22, 16)) : cached('s3', () => new T.SphereGeometry(1, 34, 24));
export const sph = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = mesh(SPH(r), c, x, y, z); m.scale.set(r * sx, r * sy, r * sz); return m; };
export const box = (w, h, d, c, x, y, z, r = .08) => mesh(cached(`b${w},${h},${d},${r},${lod}`, () => new RoundedBoxGeometry(w, h, d, lod ? 1 : 3, r)), c, x, y, z);
export const cyl = (a, b, h, c, x, y, z, n = 28) => mesh(cached(`c${a},${b},${h},${n},${lod}`, () => new T.CylinderGeometry(a, b, h, lod ? Math.min(n, 14) : n)), c, x, y, z);
export const cone = (r, h, c, x, y, z, n = 28) => mesh(cached(`k${r},${h},${n},${lod}`, () => new T.ConeGeometry(r, h, lod ? Math.min(n, 14) : n)), c, x, y, z);
export const caps = (r, h, c, x, y, z) => mesh(cached(`p${r},${h},${lod}`, () => new T.CapsuleGeometry(r, h, lod ? 4 : 8, lod ? 10 : 18)), c, x, y, z);
export const tor = (R, r, c, x, y, z, arc = TAU) => mesh(cached(`t${R},${r},${arc},${lod}`, () => new T.TorusGeometry(R, r, lod ? 6 : 12, lod ? 22 : 48, arc)), c, x, y, z);
export const tube = (pts, r, c, n = 32) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), lod ? Math.ceil(n / 2) : n, r, lod ? 6 : 12), c);
export const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
export const G = (...k) => { const g = new T.Group(); k.flat(9).forEach(m => g.add(m)); return g; };
export const at = (g, x, y, z, s = 1) => { g.position.set(x, y, z); g.scale.setScalar(s); return g; };

// 動かない部品を1つの形にまとめて軽くする（userData.anim の部品はそのまま動かせる）
const bakedMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .72 });
export function bake(root) {
  const list = [], keep = []; root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), M = new T.Matrix4(), N = new T.Matrix3();
  const walk = o => { for (const c of o.children.slice()) { if (c.userData.anim) { keep.push(c); if (c.isGroup) bake(c); continue; } if (c.isMesh && !c.isInstancedMesh && !c.material.transparent && !c.material.vertexColors && c.material.side === T.FrontSide && c.material.emissive?.getHex() === 0 && c.castShadow) list.push(c); walk(c); } }; walk(root);
  if (list.length < 2) return root; let nv = 0, ni = 0; for (const m of list) { nv += m.geometry.attributes.position.count; ni += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; }
  const P = new Float32Array(nv * 3), Q = new Float32Array(nv * 3), K = new Float32Array(nv * 3), X = new Uint32Array(ni), v = V(); let a = 0, b = 0;
  for (const m of list) { M.multiplyMatrices(inv, m.matrixWorld); N.getNormalMatrix(M); const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, ix = m.geometry.index, c = m.material.color;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(P, (a + i) * 3); v.fromBufferAttribute(n, i).applyMatrix3(N).normalize().toArray(Q, (a + i) * 3); K[(a + i) * 3] = c.r; K[(a + i) * 3 + 1] = c.g; K[(a + i) * 3 + 2] = c.b; }
    const k = ix ? ix.count : p.count; for (let i = 0; i < k; i++) X[b + i] = a + (ix ? ix.getX(i) : i); a += p.count; b += k; m.removeFromParent(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Q, 3)); g.setAttribute('color', new T.BufferAttribute(K, 3)); g.setIndex(new T.BufferAttribute(X, 1)); const o = new T.Mesh(g, bakedMat); o.castShadow = o.receiveShadow = true; root.add(o); return root;
}
export const anim = (...o) => o.forEach(x => { x.userData.anim = true; });

export function label(text, { size = 1, bg = '#1d3557', fg = '#fff', ring = null } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.beginPath(); x.arc(80, 80, 70, 0, TAU); x.fill(); }
  if (ring) { x.strokeStyle = ring; x.lineWidth = 10; x.beginPath(); x.arc(80, 80, 70, 0, TAU); x.stroke(); }
  x.fillStyle = fg; x.font = '86px Dela, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const m = x.measureText(text); x.fillText(text, 80, 80 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, toneMapped: false })); s.scale.setScalar(size); s.renderOrder = 20; return s;
}

// 紙ふぶき・水しぶき
export class Bits {
  constructor(scene, n = 260) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ life: 0 }));
    this.m = new T.InstancedMesh(new T.SphereGeometry(.5, 8, 6), new T.MeshBasicMaterial({ toneMapped: false }), n);
    this.m.frustumCulled = false; this.d = new T.Object3D(); this.col = new T.Color();
    this.d.scale.setScalar(0); this.d.updateMatrix();
    for (let i = 0; i < n; i++) { this.m.setMatrixAt(i, this.d.matrix); this.m.setColorAt(i, this.col); }
    scene.add(this.m);
  }
  burst(pos, { n = 30, colors = [C.sun, C.coral, C.sky, C.leaf, C.violet], speed = 6, up = 4, size = .25, life = 1.1, g = 12, flat = true } = {}) {
    for (let k = 0; k < n; k++) {
      const i = this.i++ % this.n, p = this.p[i], v = V().randomDirection().multiplyScalar(speed * rnd(.4, 1)); v.y += up * rnd(.5, 1);
      Object.assign(p, { life, max: life, x: pos.x, y: pos.y, z: pos.z, v, size: size * rnd(.6, 1.2), g, flat, r: rnd(TAU), w: rnd(-9, 9) });
      this.m.setColorAt(i, this.col.setHex(colors[k % colors.length]));
    }
    this.m.instanceColor.needsUpdate = true;
  }
  clear() { this.p.forEach(p => p.life = 0); }
  tick(dt) {
    this.p.forEach((p, i) => {
      if (p.life <= 0 && !p.on) return;
      p.life -= dt; p.on = p.life > 0;
      if (p.on) {
        p.v.y -= p.g * dt; p.v.multiplyScalar(1 - .9 * dt); p.x += p.v.x * dt; p.y += p.v.y * dt; p.z += p.v.z * dt; p.r += p.w * dt;
        const s = p.size * clamp(p.life / p.max * 2.5);
        this.d.position.set(p.x, p.y, p.z); this.d.rotation.set(p.r, p.r * .7, 0); this.d.scale.set(s, p.flat ? s * .22 : s, s);
      } else this.d.scale.setScalar(0);
      this.d.updateMatrix(); this.m.setMatrixAt(i, this.d.matrix);
    });
    this.m.instanceMatrix.needsUpdate = true;
  }
}
