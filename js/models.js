import { anim, T, V, C, TAU, mat, mesh, sph, box, cyl, cone, caps, tor, tube, rot, G, at, rnd, lerp, smooth } from './core.js';
// どの模型も足もとが y=0、正面が +z
const eye = (x, y, z, r) => G(sph(r, C.ink, x, y, z, 1, 1.15, .6), sph(r * .32, 0xffffff, x + r * .3, y + r * .45, z + r * .5));
const cheek = (x, y, z, r) => sph(r, 0xff8f8f, x, y, z, 1.2, .75, .4);

export function chick() {
  const y = 0xffd23c, b = G(sph(.5, y, 0, .5, 0, 1, .95, 1), sph(.36, y, 0, 1.02, .06),
    eye(-.15, 1.08, .37, .055), eye(.15, 1.08, .37, .055), cheek(-.24, .97, .32, .06), cheek(.24, .97, .32, .06),
    rot(cone(.09, .2, C.orange, 0, 1, .47, 12), Math.PI / 2), rot(sph(.1, y, .02, 1.42, 0, .6, 1.2, .6), 0, 0, -.4), rot(sph(.08, y, -.07, 1.38, 0, .6, 1.2, .6), 0, 0, .5));
  const w1 = sph(.27, 0xffc21f, -.46, .55, .02, .4, .8, 1), w2 = sph(.27, 0xffc21f, .46, .55, .02, .4, .8, 1);
  b.add(w1, w2, sph(.12, C.orange, -.2, .04, .1, 1, .4, 1.5), sph(.12, C.orange, .2, .04, .1, 1, .4, 1.5));
  b.userData.wings = [w1, w2]; anim(w1, w2); return b;
}
export function eggHalf(top, r = 1) {
  const N = 72, M = 18, pos = [], idx = [], edge = [];
  const zig = i => Math.PI * .47 + ((i % 6) < 3 ? (i % 6) / 3 : 2 - (i % 6) / 3) * .2 - .1;
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
    const p = i / N * TAU, th = top ? lerp(0, zig(i % N), j / M) : lerp(zig(i % N), Math.PI, j / M);
    const c = Math.cos(th), s = Math.sin(th), k = 1 - .13 * c, q = [Math.cos(p) * s * k * r, c * 1.28 * r, Math.sin(p) * s * k * r];
    pos.push(...q); if (j === (top ? M : 0)) edge.push(V(...q).multiplyScalar(1.012));
  }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) { const v = V(pos[i * 3], pos[i * 3 + 1] / 1.5, pos[i * 3 + 2]).normalize(); nn.setXYZ(i, v.x, v.y, v.z); }
  const m = mesh(g, mat(0xfff6e2, { side: T.DoubleSide, roughness: .5 })); m.userData.edge = edge; return m;
}
export function sheep() {
  const w = 0xfffaf0, f = 0x4a4458, b = G(sph(.5, w, 0, .72, 0, .95, .85, 1.15));
  for (let i = 0; i < 26; i++) { const y = 1 - (i + .5) / 26 * 1.75, a = i * 2.4, s = Math.sqrt(1 - y * y); b.add(sph(.2, w, Math.cos(a) * s * .46, .74 + y * .42, Math.sin(a) * s * .56)); }
  for (const [x, z] of [[-.22, .3], [.22, .3], [-.22, -.3], [.22, -.3]]) b.add(caps(.075, .26, f, x, .2, z));
  b.add(sph(.27, f, 0, .95, .62, .85, 1, .95), rot(sph(.14, f, -.3, 1.02, .55, 1.3, .5, .6), 0, 0, .35), rot(sph(.14, f, .3, 1.02, .55, 1.3, .5, .6), 0, 0, -.35));
  for (const s of [-1, 1]) b.add(sph(.075, 0xffffff, s * .1, 1, .84, 1, 1.1, .6), sph(.045, C.ink, s * .1, 1, .885, 1, 1.1, .6));
  b.add(sph(.17, w, -.1, 1.22, .55), sph(.17, w, .1, 1.22, .55), sph(.15, w, 0, 1.28, .62)); return b;
}
export function crab(c = 0xff4b3e) {
  const b = G(sph(.5, c, 0, .4, 0, 1.15, .68, .85), sph(.38, 0xffb199, 0, .3, .17, 1.1, .5, .8));
  const claws = [];
  for (const s of [-1, 1]) {
    b.add(cyl(.045, .045, .26, c, s * .17, .8, .16, 10), sph(.11, 0xffffff, s * .17, .95, .18), sph(.06, C.ink, s * .17, .97, .265));
    for (let i = 0; i < 3; i++) b.add(rot(caps(.05, .3, c, s * (.6 + i * .02), .2, -.22 + i * .22), 0, 0, s * .95));
    const cl = G(sph(.2, c, 0, 0, 0, .9, 1.1, .7), rot(cone(.1, .3, c, -.09, .24, 0, 12), 0, 0, .25), rot(cone(.08, .26, c, .11, .22, 0, 12), 0, 0, -.3));
    cl.position.set(s * .68, .6, .3); cl.rotation.z = -s * .35; b.add(cl, rot(caps(.06, .2, c, s * .56, .44, .22), 0, 0, -s * .6)); claws.push(cl);
  }
  b.userData.claws = claws; anim(...claws); return b;
}
export function scallop(c = 0xff8a7a) {
  const g = G(); for (let i = -3; i <= 3; i++) { const a = i * .3; g.add(rot(sph(.42, c, Math.sin(a) * .34, .16, -Math.cos(a) * .34 + .2, .25, .32, 1), 0, -a, 0)); }
  g.add(sph(.15, c, 0, .12, .28, 1.4, .6, .7)); return g;
}
export function star(c = 0xff7a4a) {
  const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? .28 : .56; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath();
  const m = mesh(new T.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .09, bevelThickness: .08, bevelSegments: 4 }), c, 0, .1, 0); m.rotation.x = -Math.PI / 2; return G(m);
}
export function spiral(c = 0xf6b26b) { const g = G(); for (let i = 0; i < 6; i++) g.add(sph(.32 - i * .045, i % 2 ? c : 0xffe3bd, -.3 + i * .15, .28 - i * .012, 0, .7, 1, 1)); return g; }
export function elephant() {
  const c = 0x7fa6d6, d = 0x6a90c2, b = G(sph(1, c, 0, 1.35, -.3, .92, .88, 1.12));
  for (const [x, z] of [[-.45, .3], [.45, .3], [-.45, -.85], [.45, -.85]]) { b.add(cyl(.33, .36, 1.3, c, x, .65, z), sph(.33, c, x, 1.3, z)); for (let i = -1; i <= 1; i++) b.add(sph(.09, 0xfff3df, x + i * .16, .09, z + .31, 1, 1, .6)); }
  b.add(sph(.74, c, 0, 1.95, .85, 1, .95, .9));
  const ears = [-1, 1].map(s => { const e = G(sph(.62, d, s * .5, 0, 0, .95, 1.1, .2), sph(.46, 0xffb3c0, s * .5, -.02, .09, .95, 1.1, .16)); e.position.set(s * .52, 2.05, .72); e.rotation.y = -s * .35; b.add(e); return e; });
  const trunk = G(tube([[0, 0, 0], [0, -.35, .42], [0, -.85, .55], [0, -1.2, .7], [0, -1.18, .98]], .2, c), sph(.2, c, 0, -1.18, .98)); trunk.position.set(0, 1.85, 1.3); b.add(trunk);
  b.add(eye(-.33, 2.12, 1.43, .085), eye(.33, 2.12, 1.43, .085), cheek(-.48, 1.86, 1.33, .12), cheek(.48, 1.86, 1.33, .12), tube([[0, 1.6, -1.35], [0, 1.3, -1.6], [0, .95, -1.6]], .05, d), sph(.1, C.ink, 0, .9, -1.6));
  b.userData = { ears, trunk }; anim(...ears, trunk); return b;
}
export const HC = { wall: 0xfff1d6, roof: 0xf2503f, door: 0x2f8fd8, win: 0x9fe3ff };
export function roof() {
  const s = new T.Shape(); s.moveTo(-1.55, 0); s.lineTo(1.55, 0); s.lineTo(0, 1.35); s.closePath();
  const m = mesh(new T.ExtrudeGeometry(s, { depth: 1.9, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 4 }), HC.roof, 0, 0, -.95); return G(m);
}
export function door() {
  const s = new T.Shape(); s.moveTo(-.36, 0); s.lineTo(.36, 0); s.lineTo(.36, .75); s.absarc(0, .75, .36, 0, Math.PI); s.closePath();
  return G(mesh(new T.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .03, bevelThickness: .03 }), HC.door), sph(.06, C.sun, .2, .55, .16));
}
export const windowM = () => G(rot(cyl(.4, .4, .1, C.white, 0, 0, 0), Math.PI / 2), rot(cyl(.31, .31, .14, mat(HC.win, { emissive: 0xffc860, emissiveIntensity: 0 }), 0, 0, 0), Math.PI / 2), box(.07, .66, .17, C.white, 0, 0, 0, .02), box(.66, .07, .17, C.white, 0, 0, 0, .02));
export function house() {
  const d = at(door(), -.5, 0, .8), w = at(windowM(), .55, .95, .83), r = at(roof(), 0, 1.7, 0);
  return G(box(2.6, 1.8, 1.6, HC.wall, 0, .9, 0, .08), d, w, r, box(.35, .8, .35, 0xd98b5f, .8, 2.75, -.2, .04), box(1, .12, .5, C.stone, -.5, .04, 1.05, .04));
}
export function whale() {
  const g = new T.SphereGeometry(1, 40, 28), p = g.attributes.position, col = [], a = new T.Color(0x2b6fd0), b = new T.Color(0xeaf6ff), c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); c.copy(b).lerp(a, smooth(-.38, -.3, y + z * .06)); col.push(c.r, c.g, c.b);
    const back = smooth(.25, -1, z), k = 1 - back * .82; p.setXYZ(i, x * k * .95, y * k * .82 + back * back * .55, z * 1.55 - back * .35);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const body = mesh(g, mat(0xffffff, { vertexColors: true, roughness: .45 }), 0, .8, 0), m = 0x2b6fd0;
  const tail = G(rot(sph(.55, m, -.42, .1, -.15, 1, .16, .55), 0, .5, .25), rot(sph(.55, m, .42, .1, -.15, 1, .16, .55), 0, -.5, -.25)); tail.position.set(0, 1.35, -1.9);
  const b1 = rot(sph(.5, m, -.95, .45, .25, 1, .2, .5), 0, .5, .5), b2 = rot(sph(.5, m, .95, .45, .25, 1, .2, .5), 0, -.5, -.5);
  const w = G(body, tail, b1, b2, eye(-.72, .92, .98, .09), eye(.72, .92, .98, .09), cheek(-.68, .7, 1.05, .1), cheek(.68, .7, 1.05, .1));
  // 横から見ても目が見えるように外向きにする
  w.children[4].children.forEach(m => { m.rotation.y = -.75; }); w.children[5].children.forEach(m => { m.rotation.y = .75; });
  w.userData.tail = tail; anim(tail); return w;
}
export function lhPart(i) {
  const r0 = 1.05 - i * .13, r1 = r0 - .13;
  if (i < 3) return G(cyl(r1, r0, 1.3, i % 2 ? C.coral : C.white, 0, .65, 0), ...(i === 0 ? [at(door(), 0, .06, r0 - .05, .75)] : i === 2 ? [rot(cyl(.16, .16, .1, C.ink, 0, .7, r1 + .07), Math.PI / 2)] : []));
  const lamp = mesh(new T.SphereGeometry(.34, 20, 14), new T.MeshStandardMaterial({ color: 0xffe27a, emissive: 0xffc53a, emissiveIntensity: .8 }), 0, .55, 0);
  const g = G(cyl(.86, .8, .16, C.ink, 0, .08, 0), cyl(.45, .45, .16, C.white, 0, .22, 0), lamp, ...[0, 1, 2, 3, 4, 5].map(k => cyl(.035, .035, .8, C.ink, Math.cos(k / 6 * TAU) * .48, .55, Math.sin(k / 6 * TAU) * .48, 8)), cone(.72, .62, C.coral, 0, 1.24, 0), sph(.1, C.sun, 0, 1.58, 0));
  g.userData.lamp = lamp; return g;
}
export function lighthouse() { const p = [0, 1, 2, 3].map(i => at(lhPart(i), 0, i * 1.3, 0)), g = G(p); g.userData.lamp = p[3].userData.lamp; return g; }
export function rabbit() {
  const w = 0xfffaf2, p = 0xffa9bd, b = G(sph(.48, w, 0, .46, 0, .92, .95, 1), sph(.38, w, 0, 1.08, .1), sph(.15, w, 0, .4, -.5), eye(-.14, 1.13, .44, .055), eye(.14, 1.13, .44, .055), sph(.045, p, 0, 1.03, .49), cheek(-.24, 1.01, .39, .06), cheek(.24, 1.01, .39, .06), sph(.17, w, -.22, .08, .25, .8, .5, 1.5), sph(.17, w, .22, .08, .25, .8, .5, 1.5), sph(.12, w, -.17, .5, .42), sph(.12, w, .17, .5, .42));
  const ears = [-1, 1].map(s => { const e = G(sph(.36, w, 0, .32, 0, .32, 1, .25), sph(.27, p, 0, .32, .05, .28, 1, .2)); e.position.set(s * .15, 1.36, .08); e.rotation.z = -s * .16; b.add(e); return e; });
  b.userData.ears = ears; anim(...ears); return b;
}
export function balloon() {
  const g = new T.SphereGeometry(1, 48, 30), p = g.attributes.position, col = [], cs = [C.coral, C.white, C.sun, C.white].map(c => new T.Color(c));
  const ng = g.toNonIndexed(), q = ng.attributes.position;
  for (let i = 0; i < q.count; i += 3) { const a = (Math.atan2((q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)), (q.getX(i) + q.getX(i + 1) + q.getX(i + 2))) / TAU + 1.001) % 1, c = cs[Math.floor(a * 12) % 4]; for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); }
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = y < 0 ? 1 - .5 * y * y : 1; q.setXYZ(i, x * k, y * 1.12, z * k); }
  ng.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  // なめらかな陰影にする
  const n = ng.attributes.normal; for (let i = 0; i < n.count; i++) { const v = V(q.getX(i), q.getY(i) * .85, q.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  const env = mesh(ng, mat(0xffffff, { vertexColors: true, roughness: .55 }), 0, 0, 0);
  const bag = G(env, cyl(.42, .34, .12, C.coral, 0, -1.08, 0)); bag.position.y = 2.45;
  const basket = G(box(.62, .48, .62, 0xb8743f, 0, .24, 0, .08), box(.72, .12, .72, 0x8d5128, 0, .5, 0, .05), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => cyl(.02, .02, .9, C.ink, x * .29, .92, z * .29, 6)));
  const b = G(bag, basket); b.userData = { bag, basket }; return b;
}
export function pot(c = 0xf0803c) {
  const pts = [[.0, 1.5], [.5, 1.5], [.55, 1.44], [.78, .32], [.8, .3], [.92, .3], [.95, .26], [.95, .03], [.9, 0]].map(p => new T.Vector2(...p));
  return G(mesh(new T.LatheGeometry(pts.reverse(), 48), c), rot(tor(.71, .05, C.white, 0, .72, 0), Math.PI / 2));
}
export const RB = [0xff5a4f, 0xff9b2e, 0xffd23c, 0x58c65a, 0x3aa6f5, 0x8d6bf0];
export function rainbow(R = 3.4, w = .28, seg = 80) {
  return G(RB.map((c, i) => { const r = R - i * w * .96, pts = []; for (let k = 0; k <= 40; k++) { const a = Math.PI - k / 40 * Math.PI; pts.push(V(Math.cos(a) * r, Math.sin(a) * r, 0)); } const m = mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), seg, w / 2, 10), mat(c, { roughness: .5 })); m.scale.z = .6; return m; }));
}
export function cloud(c = 0xffffff) { const m = mat(c, { emissive: c, emissiveIntensity: .18 }); return G(sph(.6, m, 0, .5, 0), sph(.45, m, -.65, .38, .05), sph(.5, m, .62, .4, 0), sph(.32, m, 1.12, .28, 0), sph(.3, m, -1.1, .27, 0)); }
export function palm(h = 2.6) {
  const g = G(tube([[0, 0, 0], [.12, h * .35, 0], [.38, h * .7, 0], [.75, h, 0]], .14, 0xb07a48)), top = G(); top.position.set(.75, h, 0);
  for (let i = 0; i < 7; i++) { const l = G(), a = i / 7 * TAU; for (let k = 0; k < 5; k++) { const t = k / 4; l.add(rot(sph(.34, i % 2 ? 0x3fae4c : 0x58c65a, .25 + t * 1.15, .16 + .25 * Math.sin(t * 2.6) - t * t * .75, 0, 1, .16, .75 - t * .4), 0, 0, .35 - t * 1.25)); } l.rotation.y = a; top.add(l); }
  top.add(sph(.15, 0x7a4a26, .12, -.08, .1), sph(.15, 0x7a4a26, -.1, -.1, .08)); g.add(top); g.userData.top = top; anim(top); return g;
}
export const rock = (s = 1) => { const g = G(sph(.5 * s, 0xaab4c4, 0, .16 * s, 0, 1.2, .8, 1), sph(.3 * s, 0xc3ccd9, .5 * s, .1 * s, .15 * s, 1.1, .8, 1)); return g; };
export function sprout() { return G(cyl(.05, .07, .6, C.leaf, 0, .3, 0, 10), rot(sph(.3, 0x7fd14f, -.26, .68, 0, 1, .22, .55), 0, 0, -.5), rot(sph(.3, 0x7fd14f, .26, .68, 0, 1, .22, .55), 0, 0, .5)); }
export function bigTree() {
  const g = G(cyl(.42, .78, 3.4, C.wood, 0, 1.7, 0)); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.add(tube([[Math.cos(a) * .4, .7, Math.sin(a) * .4], [Math.cos(a) * .85, .2, Math.sin(a) * .85], [Math.cos(a) * 1.35, -.1, Math.sin(a) * 1.35]], .2, C.wood, 12)); }
  for (const [x, z] of [[1.5, .4], [-1.4, .6], [.2, -1.5]]) g.add(tube([[0, 2.4, 0], [x * .6, 3.4, z * .6], [x, 4.3, z]], .22, C.wood, 12));
  const blobs = [[0, 5.6, 0, 2], [1.7, 4.7, .5, 1.45], [-1.7, 4.8, .5, 1.45], [.2, 4.6, -1.6, 1.45], [.3, 4.5, 1.4, 1.35], [.9, 6.6, -.5, 1.25], [-.8, 6.7, .3, 1.2]];
  const cs = [0x4fb84a, 0x5fc553, 0x3fa84a, 0x46ad48, 0x6ccf58, 0x74d65f, 0x62c755], crown = G(blobs.map((b, i) => sph(b[3], cs[i], b[0], b[1], b[2], 1, .88, 1))); g.add(crown);
  // 100こ分の実の場所（葉のかたまりの表面）
  const spots = []; for (let i = 0; spots.length < 100 && i < 4000; i++) { const b = blobs[i % 7], y = 1 - ((i * .618034) % 1) * 1.6, a = i * 2.39996, s = Math.sqrt(Math.max(0, 1 - y * y)), p = V(b[0] + Math.cos(a) * s * b[3], b[1] + y * b[3] * .88, b[2] + Math.sin(a) * s * b[3]); if (blobs.some((o, k) => k !== i % 7 && p.distanceTo(V(o[0], o[1], o[2])) < o[3] * .97)) continue; if (spots.some(q => q.distanceTo(p) < .5)) continue; spots.push(p); }
  // 正面から順に実がつくよう、散らしながら並べる
  spots.sort((a, b) => (b.z - a.z)); const o = []; for (let k = 0; k < spots.length; k++) o.push(spots[(k * 37) % spots.length]);
  anim(crown); g.userData = { crown, spots: spots.length % 37 ? o : spots }; return g;
}
