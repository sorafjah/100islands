import { bake, setLod, T, V, C, TAU, G, at, tween, wait, ease, clamp, lerp, rnd } from './core.js';
import * as M from './models2.js';
import * as M1 from './models.js';
import { sfx } from './audio.js';
// 11番からの島での置き場所と動き。[種類, 大きさ, 広さ, 高さ, おまけ]
const L_ = (s, r, h = 1.5, o = {}) => ({ k: 'land', s, r, h, ...o }), RO = (s, r, o = {}) => L_(s, r, .8, { roam: .45, ...o });
export const SPEC = {
  tulips: L_(.9, .7, .9), bee: { k: 'fly', s: .6, a: .4, R: 3.4, y: 2.1 }, lady: RO(.7, .55, { hop: 0, sp: .35 }), butterfly: { k: 'fly', s: .75, a: 2.6, R: 4.4, y: 1.7 }, shroom: L_(.9, .5, 1), snail: RO(.75, .5, { hop: 0, sp: .15 }), carrots: L_(.75, .7, .9), sunflower: L_(.85, .5, 2.2), mill: L_(1.1, .95, 3.2), frog: RO(.85, .5, { hop: .5, sp: .7 }),
  dolphin: { k: 'sea', s: .95, a: .9, R: 14, leap: 1 }, yacht: { k: 'sea', s: 1.05, a: 2.5, R: 12.6, y: -.12 }, turtle: { k: 'sea', s: .9, a: 1.35, R: 12.2, y: -.25 }, fishes: { k: 'sea', s: .85, a: 3.2, R: 14, leap: .6 }, octopus: { k: 'sea', s: .95, a: .35, R: 12.3, y: -.5 }, hitode: { k: 'beach', s: .7, a: 1.95, d: .9 }, chest: { k: 'beach', s: .75, a: 2.35, d: .87 }, jelly: { k: 'sea', s: .9, a: 5.2, R: 12.4, y: -.55 }, penguin: { k: 'beach', s: .8, a: 1.12, d: .9, walk: 1 }, sub: { k: 'sea', s: .9, a: 6, R: 14.2, y: -.75 },
  apples: L_(.75, .6, .8), cake: L_(.8, .8, 1.6), ice: L_(.7, .45, 2.2), bread: L_(.75, .7, .6), melon: L_(.8, .95, .9), fruits: L_(.8, .85, .7), pizza: L_(.8, .85, .2), onigiri: L_(.75, .6, 1), pudding: L_(.75, .72, .8), popcorn: L_(.8, .5, 1.1),
  post: L_(.8, .42, 1.3), clock: L_(.95, .65, 3.7), signal: L_(.75, .38, 2.3), shop: L_(1, 1.15, 2), fountain: L_(.95, 1.05, 1.2), lamps: L_(.95, .9, 2.2), school: L_(1, 1.5, 2.6), bell: L_(.9, .8, 2.5), books: L_(.75, .8, 1.3), castle: L_(1.15, 1.6, 4),
  fox: RO(.8, .6), bear: RO(.8, .65), squirrel: RO(.75, .5, { hop: .35 }), owl: L_(.75, .5, 1), deer: RO(.8, .6, { hop: .3 }), hedgehog: RO(.75, .55, { hop: 0, sp: .3 }), panda: L_(.85, .65, 1.4), cat: RO(.75, .55, { hop: 0, sp: .5 }), dog: RO(.75, .55, { sp: 1 }), giraffe: L_(.95, .6, 3, { sway: 1 }),
  car: { k: 'road', s: .62, i: 0 }, train: { k: 'road', s: .7, i: 1, n: 2 }, bus: { k: 'road', s: .62, i: 2.4 }, plane: { k: 'air', s: .95, R: 12.5, y: 8.5, v: .22, a: 1 }, fire: { k: 'road', s: .62, i: 3.5 }, bike: { k: 'road', s: .7, i: 4.5 }, ferry: { k: 'sea', s: 1.05, a: 4.2, R: 13.6, y: -.1 }, digger: { k: 'road', s: .65, i: 5.5 }, truck: { k: 'road', s: .62, i: 6.6 }, heli: { k: 'air', s: .75, R: 7.6, y: 7, v: -.16, a: 4 },
  ferris: L_(1.25, 1.55, 4.2), carousel: L_(1, 1.25, 2.6), slide: L_(.85, .95, 1.6), swing: L_(.85, 1.05, 1.7), tramp: L_(.8, .8, 1), balloons: L_(.85, .5, 2.2), goal: L_(.85, 1.15, 1.2), drum: L_(.75, .6, .9), sand: { k: 'beach', s: .8, a: .75, d: .88 }, robot: RO(.8, .6, { hop: 0, sp: .5 }),
  kite: { k: 'sky', s: 1.3, p: [8.5, 9, -5] }, moon: { k: 'sky', s: 1.7, p: [-9.5, 13, -10], glow: 1 }, shooting: { k: 'shoot', s: 1 }, rocket: L_(1, .65, 2.7), ufo: { k: 'air', s: .9, R: 5, y: 8.6, v: .3, a: 2 }, planet: { k: 'sky', s: 1.5, p: [9.5, 14.5, -11] }, satellite: { k: 'air', s: .95, R: 13.5, y: 12.5, v: .12, a: 3 }, alien: RO(.75, .5, { hop: .3 }), aurora: { k: 'sky', s: 3.4, p: [0, 9.5, -14] }, thunder: { k: 'air', s: .8, R: 10, y: 9.3, v: -.07, a: 5 },
  lantern: L_(.95, 1.15, 2.2), goldfish: L_(.8, .82, .5), mikoshi: L_(.9, 1.05, 2), candy: L_(.75, .65, 1.8), mask: L_(.8, .85, 1.7), cannon: L_(.8, .75, 1.3), kusudama: L_(.8, .9, 2.3), gift: L_(.85, .8, 1.1), flags: L_(1, 1.55, 2.4), star: { k: 'top', s: 1.15 },
};
const MK = { sand: M.sandcastle, goal: M.goalSet, drum: M.drumSet, melon: M.melonSet, slide: M.slideM, hitode: () => M1.star(0xff7a4a), lantern: M.lanternRow, candy: M.candies, mask: M.masks, gift: M.gifts, star: M.topStar };
export const make = id => (MK[id] || M[id])();
export const scaleAt = t => 1 + .5 * (1 - (1 - Math.min(10, t) / 10) ** 1.6);

const FIXED = [[0, -.8, 1.25], [-5.2, -2.2, 1.6], [5, -4.6, 1.3], [5.3, 1.1, 1.1], [-4.4, 2.4, 1.5], [2.7, 3.7, 1.15], [-1.8, 5, 1.15]], CAND = [];
for (let i = 0; i < 1500; i++) { const a = i * 2.39996, r = Math.sqrt((i + .5) / 1500) * 9.6; CAND.push([Math.cos(a) * r, Math.sin(a) * r, r]); }
export const ROAD = 4; // 車が来たら、道が建物にかからない広さまで島を広げる
const spot = (s, lim, busy, Rad) => {
  let best = null, bs = 1e9, q = 1.35; const want = lerp(6.5, -7, clamp((s.h - .4) / 3)), free = []; // free = [点, そこまでのゆとり]
  for (const c of CAND) { const [x, z, h] = c; if (h + s.r * .6 > lim * (c[3] ??= Rad(Math.atan2(z, x)))) continue; let m = 9; for (const b of busy) { const u = (b[0] - x) ** 2 + (b[1] - z) ** 2, v = (b[2] + s.r) ** 2; if (u < m * v) m = u / v; } free.push([c, Math.sqrt(m)]); }
  while (!best && q > .3) { for (const [[x, z, h], m] of free) { if (m < q) continue; const sc = Math.abs(z - want) * .55 + h * .12; if (sc < bs) { bs = sc; best = [x, z]; } } q -= .06; }
  return best ?? [0, 3];
};
// あそびがランダムに出るので、このあと来る物の分も大きい順に場所を取っておいて、いま来た物の場所を決める。
// rest = これから来る順（先頭が、いま来た物）、n = いまが何こ目か。返り値は [x, z, 必要な広さ]
export function place(rest, n, spots, Rad) {
  if (SPEC[rest[0]]?.k !== 'land') return null; const busy = FIXED.concat(Object.entries(spots).map(([i, p]) => [p[0], p[1], SPEC[i].r]));
  const list = rest.map((id, i) => [id, SPEC[id], Math.floor((n - 1 + i) / 10)]).filter(q => q[1]?.k === 'land').sort((a, b) => b[1].r - a[1].r);
  for (const [id, s, t] of list) { const k = scaleAt(t + 1), p = spot(s, Math.max(Math.min(.745 * k, .8), .635 * k), busy, Rad); if (id === rest[0]) return [...p, t]; busy.push([p[0], p[1], s.r]); }
}
// 番号順に出ていたころの記録のための、前と同じ置き場所
export function layout(ids, Rad) {
  const P = {}, busy = FIXED.slice();
  const list = ids.map((id, i) => [id, SPEC[id], Math.floor(i / 10) + 1]).filter(q => q[1]?.k === 'land').sort((a, b) => b[1].r - a[1].r);
  for (const [id, s, tier] of list) {
    const best = spot(s, Math.min(.745 * scaleAt(tier), tier < 6 ? .85 : .635 * scaleAt(tier)), busy, Rad);
    P[id] = [...best, tier - 1]; busy.push([best[0], best[1], s.r]);
  }
  return P;
}
export function build(id, I, roam, ground, Rad) {
  const s = SPEC[id], p = I.spots[id], face = (x, z) => clamp(Math.atan2(x, z) * .3, -.45, .45), onRoad = a => { const d = .7 * Rad(a) * I.L; return [Math.cos(a) * d, Math.sin(a) * d]; };
  const at2 = () => { if (s.k === 'land') return V(p[0], ground(p[0], p[1]), p[1]); if (s.k === 'beach') { const d = s.d * Rad(s.a) * I.L; return V(Math.cos(s.a) * d, ground(Math.cos(s.a) * d, Math.sin(s.a) * d), Math.sin(s.a) * d); } return null; };
  return {
    say: { bee: sfx.whoosh, bell: sfx.bellBig, drum: () => sfx.drum(0), dolphin: sfx.splash, fishes: sfx.splash, frog: () => sfx.air(.2), train: sfx.bellBig, cannon: sfx.fire, thunder: sfx.boom, fountain: sfx.splash }[id],
    focus(it) {
      const v = at2(); if (v) return { p: v.setY(v.y + (s.h || 1) * s.s * .35), r: Math.max(3.3, (s.r || .8) * 2.6, (s.h || 1) * s.s * 1.7) }; if (s.k === 'top') return { p: V(0, 9.2, -.8), r: 5 };
      this.tick(it.g, it, 0, I); const w = it.o.getWorldPosition(V()); if (s.leap) w.y = .5; return { p: w, r: s.k === 'sky' ? 6.5 : s.k === 'shoot' ? 8 : 4.6 };
    },
    build(g, it) { const o = bake(make(id)); o.scale.setScalar(s.s); it.o = o; it.k.push(o); it.t = rnd(9); it.ph = rnd(6); if (s.k === 'top') { I.tree.add(o); o.position.y = 7.25; it.inTree = 1; } else g.add(o); if (p) { o.userData.x = p[0]; o.userData.z = p[1]; o.userData.ry = face(p[0], p[1]); } if (s.k === 'sky' || s.k === 'shoot') o.traverse(m => { m.castShadow = false; }); },
    show: ['air', 'fly', 'sky', 'sea', 'road', 'shoot', 'top'].includes(s.k) ? async (it, J) => { const k0 = s.s; if (s.leap) it.t = .1; if (s.k === 'sea') { it.jump = s.leap ? 0 : 1; sfx.splash(); } if (s.k === 'road') sfx.bellBig(); await tween(J, .6, k => { it.o.scale.setScalar(Math.max(.001, k0 * k)); }, ease.back); } : undefined,
    fin(it) { it.o.scale.setScalar(s.s); },
    tick(g, it, dt) {
      const o = it.o, t = it.t; o.userData.tk?.(t); const hy = it.hopY || 0; if (!o.visible) return;
      if (s.k === 'land') { if (s.roam) { roam(o, dt, { cx: p[0], cz: p[1], r: s.roam, sp: s.sp ?? .5, hop: s.hop ?? .15, f: 8 }, it); } else { o.position.set(p[0], ground(p[0], p[1]) - .03 + hy * .6, p[1]); o.rotation.y = face(p[0], p[1]) + (s.sway ? Math.sin(t * .4) * .4 : 0); } }
      else if (s.k === 'beach') { const v = at2(); o.position.copy(v); o.position.y += hy - (id === 'hitode' ? 0 : .04); o.rotation.y = Math.PI / 2 - s.a + (s.walk ? Math.sin(t * .8) * .6 : 0); if (s.walk) { o.position.x += Math.sin(t * .8) * .5; o.rotation.z = Math.sin(t * 7) * .07; } }
      else if (s.k === 'sea') { it.a = (it.a ?? s.a) + (I.focus ? 0 : dt * .03); const a = it.a, R = s.R * I.L; let y = (s.y ?? -.3) + Math.sin(t * 1.2 + it.ph) * .1 + hy * 1.1, rx = 0; if (s.leap) { const q = (t * .42) % 1.6; if (q < 1) { y = -1.3 + Math.sin(q * Math.PI) * (1.4 + 1.4 * s.leap); rx = lerp(-.9, .9, q); } else y = -2.2; y += hy * 1.6; } o.position.set(Math.cos(a) * R, y, Math.sin(a) * R); o.rotation.set(0, Math.atan2(-Math.sin(a), Math.cos(a)), 0); if (s.leap) o.rotateX(rx); if (id === 'octopus' || id === 'jelly') o.rotation.y = Math.PI / 2 - a; }
      else if (s.k === 'road') { it.a = (it.a ?? 1.3 - s.i * .9) + (I.focus ? 0 : dt * .075); const a = it.a, [x, z] = onRoad(a), [x2, z2] = onRoad(a + .03); o.position.set(x, ground(x, z) + hy * .6, z); o.rotation.y = Math.atan2(x2 - x, z2 - z); }
      else if (s.k === 'air') { it.a = (it.a ?? s.a) + (I.focus ? 0 : dt * s.v); const a = it.a, R = s.R * lerp(1, I.L, .7); o.position.set(Math.cos(a) * R, s.y * lerp(1, I.L, .5) + Math.sin(t * .9) * .3 + hy, Math.sin(a) * R); o.rotation.y = s.v > 0 ? -a : -a + Math.PI; if (id === 'plane') o.rotation.z = .25; if (['ufo', 'thunder', 'satellite'].includes(id)) o.rotation.y = I.az; }
      else if (s.k === 'fly') { const a = s.a + t * .35, R = s.R + Math.sin(t * .7) * 1; o.position.set(Math.cos(a) * R, s.y + ground(0, 3) + Math.sin(t * 2.3) * .35 + hy, Math.sin(a) * R + .8); o.rotation.y = -a; }
      else if (s.k === 'sky') { const c = Math.cos(I.az), n = Math.sin(I.az), wd = I.tall ? 1 : 1.55, hi = I.tall ? 1 : id === 'aurora' ? .85 : .7, x = s.p[0] * wd, y = s.p[1] * hi, z = s.p[2], l = I.L; if (id === 'aurora') o.children.forEach(m => { m.material.opacity = (.1 + I.mood * .55) * (I.party ? .22 : 1); }); o.position.set((x * c + z * n) * l, y * lerp(1, l, .55) + Math.sin(t * .6) * .25 + hy, (-x * n + z * c) * l); o.rotation.y = I.az; if (id === 'kite') o.rotation.z = Math.sin(t * 1.1) * .2 - .25; }
      else if (s.k === 'shoot') { const u = I.focus ? .5 : (t * .16) % 1.7, c = Math.cos(I.az), n = Math.sin(I.az), x = lerp(-15, 15, u), y = (16.5 - u * 5) * (I.tall ? 1 : .72), z = -12; o.position.set((x * c + z * n) * I.L, y * lerp(1, I.L, .5), (-x * n + z * c) * I.L); o.rotation.y = I.az; o.scale.setScalar(s.s * (I.focus && !I.party ? 1 : clamp((1 - u) * 6) * clamp(u * 8)) + .001); }
      else if (s.k === 'top') o.position.y = 7.25 + hy * .3;
    },
  };
}
