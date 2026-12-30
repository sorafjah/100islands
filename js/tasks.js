import { T, V, C, TAU, mat, mesh, sph, box, cyl, tor, tube, rot, G, at, label, tween, wait, killTweens, ease, clamp, lerp, smooth, rnd, rint, shuffle, Bits } from './core.js';
import * as M from './models.js';
import { sfx } from './audio.js';
import { K } from './kits.js';
import { MORE } from './tasks2.js';

// 課題の舞台。どの画面でも横8×縦12の枠が必ず入る
export class Stage {
  constructor(dom) {
    this.dom = dom; this.cam = new T.PerspectiveCamera(26, 1, 1, 200); this.scene = new T.Scene(); this.ray = new T.Raycaster(); this.plane = new T.Plane(); this.a = V(); this.b = V();
    this.scene.add(new T.HemisphereLight(0xffffff, 0xe8d8ff, 1.75)); const l = this.sun = new T.DirectionalLight(0xfff3dc, 2.4); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.radius = 5; l.shadow.bias = -.0006; l.shadow.normalBias = .03;
    Object.assign(l.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 50 }); this.scene.add(l, l.target);
    this.back = new T.Mesh(new T.PlaneGeometry(90, 90), new T.ShadowMaterial({ opacity: .17 })); this.back.receiveShadow = true; this.scene.add(this.back); this.bits = new Bits(this.scene);
  }
  load(def, on) {
    this.unload(); this.def = def; this.on = on; this.over = false; this.idle = 0; this.t = 0; this.misses = 0; this.isDown = false; this.root = new T.Group(); this.scene.add(this.root); this.scene.background = new T.Color(def.bg);
    this.floor = def.pitch > 0; const p = def.pitch || 0; this.dir = V(0, Math.sin(p), Math.cos(p));
    if (this.floor) { this.back.rotation.set(-Math.PI / 2, 0, 0); this.back.position.set(0, 0, 0); this.sun.position.set(-6, 14, 7); this.plane.set(V(0, 1, 0), 0); }
    else { this.back.rotation.set(0, 0, 0); this.back.position.set(0, 0, -1.6); this.sun.position.set(-5, 8, 14); this.plane.set(V(0, 0, 1), 0); }
    this.title(def.title); this.resize(this.w, this.h); this.task = def.make(this);
  }
  unload() { killTweens(this); this.bits.clear(); if (this.root) { this.scene.remove(this.root); this.root = null; } this.task = null; this.dom.choices.innerHTML = ''; this.dom.choices.className = ''; this.dom.pips.innerHTML = ''; }
  resize(w, h) {
    this.w = w; this.h = h; const c = this.cam, k = Math.tan(c.fov * Math.PI / 360); c.aspect = w / h; const d = Math.max(12.9 / 2 / k, 8.2 / 2 / (k * c.aspect));
    if (this.dir) { const up = .5; this.look = V(0, up, 0); c.position.copy(this.dir).multiplyScalar(d).add(this.look); c.lookAt(this.look); }
    c.updateProjectionMatrix(); c.updateMatrixWorld(); this.ppu = h / (2 * k * d);
  }
  add(o, x, y, z, s) { if (x !== undefined) { if (s === undefined) o.position.set(x, y, z); else at(o, x, y, z, s); } this.root.add(o); return o; }
  px(v) { this.a.copy(v).project(this.cam); return [(this.a.x + 1) / 2 * this.w, (1 - this.a.y) / 2 * this.h]; }
  world(x, y) { this.ray.setFromCamera({ x: x / this.w * 2 - 1, y: 1 - y / this.h * 2 }, this.cam); return this.ray.ray.intersectPlane(this.plane, V()) || V(); }
  center(o) { o.updateWorldMatrix(true, false); return V(0, o.userData.cy || 0, 0).applyMatrix4(o.matrixWorld); }
  // 指にいちばん近い物（r は届く広さ）
  near(p, list, r) { let best = null, bd = r * this.ppu; for (const o of list) { const [x, y] = this.px(o.isVector3 ? o : this.center(o)), d = Math.hypot(x - p.x, y - p.y); if (d < bd) { bd = d; best = o; } } return best; }
  tween(d, f, e) { return tween(this, d, f, e); }
  wait(d) { return wait(this, d); }
  hop(o, h = .6, d = .4) { const y = o.userData.y0 ??= o.position.y; return this.tween(d, (_, k) => { o.position.y = y + Math.sin(k * Math.PI) * h; }, ease.lin); }
  shake(o, a = .16) { const r = o.userData.r0 ??= o.rotation.z; return this.tween(.4, (_, k) => { o.rotation.z = r + Math.sin(k * 22) * a * (1 - k); }, ease.lin); }
  miss() { this.misses++; sfx.miss(); }
  touch() { this.idle = 0; }
  // o の中心（高さ cy）が (x, y) に来るように置く
  put(o, x, y, s = 1, cy = .5, z = 0) { o.userData.cy = cy; return this.add(o, x, y - cy * s, z, s); }
  popIn(o, d = .35) { const s = o.scale.x; return this.tween(d, k => o.scale.setScalar(Math.max(.001, s * k)), ease.back); }
  popOut(o, d = .2) { const s = o.scale.x; return this.tween(d, k => o.scale.setScalar(Math.max(.001, s * (1 - k))), ease.in).then(() => { o.visible = false; }); }
  cheer(o, h = .8) { this.hop(o, h, .55); const r = o.rotation.y; this.tween(.7, k => { o.rotation.y = r + k * TAU; }); }
  pips(n) { this.dom.pips.innerHTML = '<i></i>'.repeat(n); return k => [...this.dom.pips.children].forEach((e, i) => e.classList.toggle('on', i < k)); }
  title(h) {
    const e = this.dom.title, c = this.def.bg; e.innerHTML = h; e.classList.toggle('dark', ((c >> 16) * .3 + (c >> 8 & 255) * .59 + (c & 255) * .11) < 138); e.style.fontSize = '';
    const room = this.w - this.dom.title.parentElement.querySelector('#back').offsetWidth * 2 - 44, w = e.scrollWidth; if (w > room && room > 0) e.style.fontSize = parseFloat(getComputedStyle(e).fontSize) * room / w + 'px';
  }
  win(pos, delay = .75) {
    if (this.over) return; this.over = true; sfx.win(); const q = pos || V(0, .5, 1); this.bits.burst(q, { n: 70, speed: 9, up: 7, size: .32, life: 1.5 });
    this.on.win(); this.wait(delay).then(() => this.on.done());
  }
  choices(list, cb) {
    const el = this.dom.choices; el.className = 'on'; el.innerHTML = '';
    list.forEach(n => { const b = document.createElement('button'); b.textContent = n; b.dataset.n = n; b.onclick = () => { if (this.over || b.disabled) return; this.touch(); cb(n, b); }; el.append(b); });
  }
  pointer(type, x, y) {
    if (!this.task || this.over) return; const p = { x, y, P: this.world(x, y) }; if (type !== 'move' || this.isDown) this.idle = 0; if (type === 'down') this.isDown = true; if (type === 'up') this.isDown = false; this.task[type]?.(p);
  }
  hint() { return this.over || !this.task ? null : this.task.hint?.(this.idle > 7 || this.misses > 1) || null; }
  tick(dt) { if (!this.task) return; this.t += dt; if (!this.isDown) this.idle += dt; this.task.tick?.(dt, this.t); this.bits.tick(dt); }
}
export const R = (k, r) => `<ruby>${k}<rt>${r}</rt></ruby>`;

export const TASKS = [
  { // 1 タップ
    id: 'chick', bg: 0xffc94d, pitch: .3, title: 'たまごを トントン', name: 'ひよこが うまれた！', thumb: () => M.chick(),
    make(S) {
      const g = S.add(G(), 0, 0, 0), bot = M.eggHalf(false, 1.75), top = M.eggHalf(true, 1.75); g.add(bot, top); bot.position.y = top.position.y = 2.2; g.userData.cy = 2.2;
      const pts = top.userData.edge, line = mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'catmullrom', 0), 216, .035, 6), 0x7a4b1f); line.castShadow = false; line.position.y = 2.2; line.rotation.y = -Math.PI * .9; line.geometry.setDrawRange(0, 0); g.add(line); top.rotation.y = bot.rotation.y = line.rotation.y;
      const ck = M.chick(); ck.scale.setScalar(1.9); ck.position.y = .75; ck.visible = false; g.add(ck); let n = 0; const N = 5, total = line.geometry.index.count;
      return {
        down(p) {
          if (!S.near(p, [g], 3.2)) return; n++; sfx.knock(); if (n > 1) sfx.crack();
          line.geometry.setDrawRange(0, Math.floor(total / 6 * n / N) * 6);
          S.bits.burst(S.center(g).add(V(0, .4, 1.8)), { n: 6, colors: [0xfff6e2, 0xffe6b0], speed: 3, size: .2 });
          if (n < N) S.tween(.4, (_, k) => { g.rotation.z = Math.sin(k * 20) * .1 * (1 - k); g.scale.set(1 + .06 * (1 - k), 1 - .06 * (1 - k), 1); }, ease.lin);
          else {
            line.visible = false; ck.visible = true; sfx.pop(); S.tween(.8, (e, k) => { top.position.set(k * 2.6, 2.2 + Math.sin(k * 2.6) * 4.2, -k); top.rotation.z = -k * 3; }, ease.lin); S.tween(.5, k => { ck.position.y = lerp(.75, 1.15, k); ck.scale.setScalar(lerp(1.5, 2, k)); }, ease.back);
            S.wait(.25).then(() => sfx.peep()); S.win(V(0, 3.5, 1), 1.3);
          }
        },
        tick(dt, t) { if (n >= N) { ck.rotation.z = Math.sin(t * 14) * .08; ck.userData.wings.forEach((w, i) => w.rotation.z = (i ? 1 : -1) * (Math.abs(Math.sin(t * 16)) * .7)); } else if (n && Math.sin(t * 2.4) > .93) g.rotation.z = Math.sin(t * 40) * .035; },
        hint: () => ({ type: 'tap', p: V(.2, 1.9, 1.7) }),
      };
    },
  },
  { // 2 なぞる
    id: 'rainbow', bg: 0x7fd3f7, pitch: 0, title: 'ほしを ひっぱって', name: 'にじが かかった！', thumb: () => M.rainbow(1.1, .16),
    make(S) {
      const Y = -2.2, r = 2.75, rb = S.add(M.rainbow(3.5, .3, 120), 0, Y, 0), full = rb.children[0].geometry.index.count, seg = full / 120; const pos = k => V(-Math.cos(k * Math.PI) * r, Y + Math.sin(k * Math.PI) * r, .5);
      for (let i = 0; i <= 14; i++) S.add(sph(.13, mat(0xffffff, { transparent: true, opacity: .85 }), 0, 0, 0)).position.copy(pos(i / 14).setZ(-.5));
      S.add(M.cloud(), -r, Y - 1.15, -.3, 1.25); S.add(M.cloud(), r, Y - 1.15, -.3, 1.25);
      const st = S.add(M.star(C.sun)); st.children[0].rotation.x = 0; st.children[0].position.set(0, 0, 0); st.scale.setScalar(1.35); let k = 0, grab = false, last = 0;
      const set = () => { rb.children.forEach(m => m.geometry.setDrawRange(0, Math.round(k * 120) * seg)); st.position.copy(pos(k)); st.position.z = 1.2; }; set();
      return {
        down(p) { grab = !!S.near(p, [st], 1.5); if (grab) sfx.pop(); else { S.shake(st, .4); } },
        move(p) {
          if (!grab) return; const dx = -p.P.x, dy = p.P.y - Y; let a = Math.atan2(dy, dx) / Math.PI; if (a < -.5) a += 2; const d = Math.hypot(dx, dy); if (d < .8 || d > 5.2) return;
          if (a > k && a < k + .22) { k = Math.min(1, a); if (k - last > .055) { last = k; sfx.tap(Math.floor(k * 8.9)); S.bits.burst(st.position, { n: 4, speed: 2, up: 1, size: .18, colors: M.RB }); } }
          if (k > .965) { k = 1; grab = false; set(); S.win(V(0, 1, 1), 1); S.tween(.6, (_, q) => rb.scale.setScalar(1 + Math.sin(q * Math.PI) * .06), ease.lin); }
          set();
        },
        up() { grab = false; },
        tick(dt, t) { st.rotation.z = grab ? st.rotation.z + dt * 4 : Math.sin(t * 3) * .2; st.scale.setScalar(1.35 + (grab ? .25 : Math.sin(t * 5) * .1)); },
        hint: () => ({ type: 'drag', path: Array.from({ length: 25 }, (_, i) => pos(lerp(k, 1.02, i / 24))) }),
      };
    },
  },
  { // 3 数える
    id: 'sheep', bg: 0x8fd673, pitch: .62, title: `ひつじは ${R('何', 'なん')}びき？`, name: 'ひつじが あつまった！', thumb: () => at(M.sheep(), 0, 0, 0),
    make(S) {
      const n = rint(4, 7), cells = shuffle([[-2.6, -3.2], [0, -3.6], [2.6, -3.1], [-1.5, -1], [1.4, -.9], [-2.6, 1.3], [.1, 1.5], [2.7, 1.2]]).slice(0, n); let cnt = 0, busy = false;
      const sh = cells.map(([x, z]) => { const s = S.add(M.sheep(), x + rnd(-.25, .25), 0, z + rnd(-.25, .25), 1.12); s.rotation.y = rnd(-.9, .9); s.userData.cy = .7; s.userData.ph = rnd(9); return s; });
      for (let i = 0; i < 16; i++) { const a = rnd(TAU), q = rnd(4.6, 7); S.add(G(sph(.12, 0xffffff, 0, .12, 0), sph(.08, C.sun, 0, .2, .04)), Math.cos(a) * q * .8, 0, Math.sin(a) * q); }
      const tag = s => { if (s.userData.tag) return; cnt++; const l = label(String(cnt), { size: 1.05, bg: '#ff5a4f' }); l.position.set(0, 2, .2); s.add(l); s.userData.tag = l; sfx.tap(cnt - 1); S.hop(s, .7); S.tween(.3, k => l.scale.setScalar(1.05 * k), ease.back); };
      const lo = clamp(n - rint(0, 2), 3, 6); const opts = [lo, lo + 1, lo + 2];
      S.choices(opts, async (v, b) => {
        if (busy) return;
        if (v === n) { b.classList.add('ok'); sh.forEach((s, i) => S.wait(i * .06).then(() => S.hop(s, 1, .5))); S.win(V(0, 1, 0), 1.1); }
        else { S.miss(); b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 500); busy = true; for (const s of sh) if (!s.userData.tag) { await S.wait(.34); tag(s); } busy = false; }
      });
      return {
        down(p) { const s = S.near(p, sh, 1.15); if (s) s.userData.tag ? S.hop(s, .4) : !busy && tag(s); },
        tick(dt, t) { sh.forEach(s => { s.rotation.x = Math.max(0, Math.sin(t * 1.2 + s.userData.ph)) * .12; }); },
        hint(strong) { const s = sh.find(s => !s.userData.tag); if (s) return { type: 'tap', p: S.center(s) }; return { type: 'el', el: S.dom.choices.querySelector(`[data-n="${n}"]`) }; }, answer: () => S.dom.choices.querySelector(`[data-n="${n}"]`),
      };
    },
  },
  { // 4 長おし
    id: 'balloon', bg: 0xb79bf5, pitch: 0, title: `${R('長', 'なが')}おしで わっかまで`, name: 'ききゅうが とんだ！', thumb: () => at(M.balloon(), 0, 0, 0),
    make(S) {
      const b = S.add(M.balloon(), 0, -4.6, 0, 1.5), { bag, basket } = b.userData, lo = 1.38, hi = 1.78, cy = .45; let s = .5, hold = false, pop = false, tk = 0;
      const ring = S.add(rot(tor((lo + hi) / 2 * 1.5, .2, mat(0xffffff, { transparent: true, opacity: .55 }), 0, 0, 0)), 0, cy, -.6); ring.scale.y = 1.06; ring.castShadow = false;
      const set = () => { bag.scale.setScalar(s); bag.position.y = (cy + 4.6) / 1.5; basket.scale.y = 1; }; const ropes = basket.children.slice(2); basket.position.y = 0; ropes.forEach(r => r.visible = false);
      const rope = [-1, 1].map(q => { const l = mesh(new T.CylinderGeometry(.03, .03, 1, 6), C.ink); S.root.add(l); l.userData.q = q; return l; });
      const lay = () => rope.forEach(l => { const y0 = -4.6 + .8, y1 = cy - s * 1.5 * 1.02; l.scale.y = Math.max(.05, y1 - y0); l.position.set(l.userData.q * .38, (y0 + y1) / 2, 0); }); set(); lay();
      const g1 = mat(0xffffff, { transparent: true, opacity: .55 }), g2 = mat(0x3fe07a, { transparent: true, opacity: .95, emissive: 0x3fe07a, emissiveIntensity: .5 });
      return {
        down() { if (!pop) hold = true; }, up() { if (!hold) return; hold = false; if (s >= lo) { S.win(V(0, 1, 1), 1.5); S.on.note(''); sfx.whoosh(); S.wait(.25).then(() => S.tween(1.2, k => { b.position.y = -4.6 + k * 11; rope.forEach(l => l.visible = false); ropes.forEach(r => r.visible = true); basket.position.y = lerp(0, 1.25, Math.min(1, k * 4)); }, ease.in)); } },
        tick(dt, t) {
          if (S.over || pop) return; if (hold) { s += dt * (s < lo ? .5 : .24); tk -= dt; if (tk < 0) { tk = .09; sfx.air(s - .4); } if (s > hi + .06) { pop = true; hold = false; sfx.boom(); S.misses++; S.on.note(''); S.bits.burst(V(0, cy, 1), { n: 60, colors: [C.coral, C.white, C.sun], speed: 11, size: .45 }); bag.visible = false; rope.forEach(l => l.visible = false); S.wait(.8).then(() => { bag.visible = true; rope.forEach(l => l.visible = true); s = .5; set(); lay(); pop = false; sfx.pop(); }); return; } }
          const ok = s >= lo; ring.material = ok ? g2 : g1; ring.scale.set(1 + (ok ? Math.sin(t * 16) * .02 : 0), 1.06, 1); S.on.note(ok && hold ? 'はなして！' : ''); set(); bag.rotation.z = Math.sin(t * 2) * .03 + (hold ? Math.sin(t * 40) * .008 : 0); lay();
        },
        hint: () => pop ? null : ({ type: 'hold', p: V(0, -.6, 1.4), until: () => s > (lo + hi) / 2, ms: Math.max(0, (lo + .06 - s) / .5 * 1000) }),
      };
    },
  },
  { // 5 見つける
    id: 'crab', bg: 0xf6cf8b, pitch: 1.02, title: 'カニは どこ？', name: 'カニが でてきた！', thumb: () => M.crab(),
    make(S) {
      const cells = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) cells.push([(c - 1.5) * 1.8 + (r % 2 ? .2 : -.2), (r - 2.5) * 1.72 + .3]); const pick = rint(0, 23), reds = [0xff6a55, 0xff8a6a, 0xff5a4f, 0xff9a5c];
      let crab; const all = cells.map(([x, z], i) => { const o = i === pick ? (crab = M.crab(0xff5a45)) : [() => M.scallop(reds[i % 4]), () => M.star(reds[(i >> 1) % 4]), () => M.spiral(reds[(i + 1) % 4])][i % 3](); S.add(o, x + rnd(-.18, .18), 0, z + rnd(-.18, .18), i === pick ? .78 : 1.08); o.rotation.y = i === pick ? rnd(-.35, .35) : rnd(TAU); o.userData.cy = .25; return o; });
      return {
        down(p) { const o = S.near(p, all, 1.05); if (!o) return; if (o === crab) { sfx.pop(); S.hop(crab, 1.6, .6); S.win(S.center(crab).add(V(0, 1, 0)), 1.1); } else { sfx.knock(); S.misses += .5; S.hop(o, .5, .3); } },
        tick(dt, t) { const w = S.over || (t % 3.2) < .5; crab.userData.claws.forEach((c, i) => c.rotation.x = w ? Math.sin(t * 22 + i) * .35 : 0); if (S.over) crab.rotation.y += dt * 5; },
        hint: strong => strong ? { type: 'tap', p: S.center(crab) } : null, answer: () => S.center(crab),
      };
    },
  },
  { // 6 こする
    id: 'elephant', bg: 0x6fd6cf, pitch: .22, title: 'ゴシゴシ あらおう', name: 'ゾウが さっぱり！', thumb: () => at(M.elephant(), 0, 0, 0),
    make(S) {
      const e = S.add(M.elephant(), 0, 0, 0, 1.75); e.rotation.y = -.5; e.updateMatrixWorld(true); S.root.updateMatrixWorld(true);
      const rc = new T.Raycaster(), hits = [], [cx, cy] = S.px(V(0, 2.6, 0)); for (let i = 0; i < 400 && hits.length < 15; i++) { const x = cx + rnd(-3.4, 3.4) * S.ppu, y = cy + rnd(-2.6, 2.6) * S.ppu; rc.setFromCamera({ x: x / S.w * 2 - 1, y: 1 - y / S.h * 2 }, S.cam); const h = rc.intersectObject(e, true)[0]; if (h && h.point.y > .5 && !hits.some(q => q.point.distanceTo(h.point) < 1.05)) hits.push(h); }
      const mud = hits.map(h => { const s = rnd(.5, .72), o = G(sph(s, C.mud, 0, 0, 0, 1, 1, .3), sph(s * .5, C.mud, s * .75, s * .3, 0, 1, 1, .4), sph(s * .4, C.mud, -s * .7, -s * .4, 0, 1, 1, .4)); S.add(o).position.copy(h.point); o.lookAt(h.point.clone().add(h.face.normal.clone().transformDirection(h.object.matrixWorld))); o.userData.k = 1; return o; });
      const sp = S.add(G(box(1.25, .8, .5, C.sun, 0, 0, 0, .16), box(1.25, .8, .16, 0x3fae6a, 0, 0, .28, .07)), 2.5, 0, 4.2); sp.rotation.set(-1.1, 0, .2); sp.visible = true; let lx = 0, ly = 0, tk = 0;
      const scrub = (p, d) => { const pt = S.cam.position.clone().lerp(S.world(p.x, p.y), .84); sp.position.copy(pt); sp.rotation.set(-.1, 0, Math.sin(S.t * 30) * .15); let hit = false; for (const m of mud) { if (m.userData.k <= 0) continue; const [x, y] = S.px(m.position); if (Math.hypot(x - p.x, y - p.y) < 1.15 * S.ppu) { hit = true; m.userData.k -= d / S.ppu * .3; m.scale.setScalar(Math.max(.001, .45 + m.userData.k * .55)); if (m.userData.k <= 0) { m.visible = false; sfx.tap(mud.filter(q => q.userData.k <= 0).length % 9); S.bits.burst(m.position, { n: 9, colors: [0xffffff, 0xd6f6ff], speed: 3.5, size: .4, flat: false, g: 4 }); } } }
        tk -= d; if (hit && tk < 0) { tk = S.ppu * .55; sfx.scrub(); S.bits.burst(pt, { n: 3, colors: [0xffffff, 0xe6fbff], speed: 2, up: 2, size: .34, flat: false, g: 2 }); }
        if (mud.every(m => m.userData.k <= 0)) { sfx.splash(); S.tween(1, (_, k) => { e.userData.trunk.rotation.x = -Math.sin(Math.min(1, k * 1.6) * Math.PI / 2) * 1.5; }, ease.lin); S.hop(e, .7, .5); sp.visible = false; S.win(V(0, 4, 2), 1.5); S.bits.burst(V(-1.5, 6, 2), { n: 50, colors: [0x9fe6ff, 0xffffff, 0x5cc8ff], speed: 5, up: 7, size: .3, flat: false }); } };
      return {
        down(p) { lx = p.x; ly = p.y; scrub(p, S.ppu * .5); }, move(p) { if (!S.isDown) return; const d = Math.min(S.ppu * 1.6, Math.hypot(p.x - lx, p.y - ly)); lx = p.x; ly = p.y; if (d > 0) scrub(p, d); },
        tick(dt, t) { e.userData.ears.forEach((q, i) => q.rotation.y = (i ? -1 : 1) * (.3 + Math.sin(t * 2.2) * .13)); },
        hint() { const l = mud.filter(m => m.userData.k > 0); if (!l.length) return null; const c = l[0].position, q = []; for (let i = 0; i <= 28; i++) q.push(V(c.x + Math.sin(i / 28 * TAU * 2.5) * .85, c.y + Math.cos(i / 28 * TAU * 1.5) * .25, c.z)); return { type: 'drag', path: q }; },
      };
    },
  },
  { // 7 はめる
    id: 'house', bg: 0xff9d84, pitch: 0, title: `${R('家', 'いえ')}を つくろう`, name: `${R('家', 'いえ')}が たった！`, thumb: () => M.house(),
    make(S) {
      const ghost = mat(0x5a1f1f, { transparent: true, opacity: .3 }), gh = o => { o.traverse(m => { if (m.isMesh) { m.material = ghost; m.castShadow = false; } }); return o; };
      const h = S.add(box(3.9, 2.8, 1.8, M.HC.wall, 0, 0, 0, .1), 0, .2, -.5); S.add(box(5.4, .3, 2.4, C.leaf, 0, 0, 0, .12), 0, -1.35, -.5);
      const defs = [{ f: M.roof, s: 1.45, to: V(0, 1.6, -.5), from: V(0, -4.7, .4), c: .9 }, { f: M.door, s: 1.65, to: V(-.95, -1.18, .42), from: V(-2.95, -4.7, .4), c: .95 }, { f: M.windowM, s: 1.5, to: V(.95, .5, .45), from: V(2.95, -3.9, .4), c: 0 }];
      const slot = (d, i) => { const o = gh(d.f()); if (i) o.scale.z = .2; return S.add(G(o), d.to.x, d.to.y, i ? .41 : d.to.z, d.s); };
      defs.forEach((d, i) => { d.slot = slot(d, i); d.o = S.add(d.f(), d.from.x, d.from.y, d.from.z, d.s * .78); d.o.userData.cy = d.c * .6; d.o.userData.d = d; }); let cur = null, off = V(), n = 0;
      const drop = () => { const d = cur.userData.d, o = cur; cur = null; if (Math.hypot(o.position.x - d.to.x, o.position.y - d.to.y) < 1.55) { d.done = true; n++; sfx.knock(); sfx.tap(n * 2); const f = o.position.clone(), s0 = o.scale.x; S.tween(.22, k => { o.position.lerpVectors(f, d.to, k); o.scale.setScalar(lerp(s0, d.s, k)); }, ease.back).then(() => { d.slot.visible = false; }); S.bits.burst(d.to.clone().setZ(1.4), { n: 12, speed: 4, size: .2 }); if (n === 3) S.wait(.3).then(() => { S.win(V(0, 2, 2), 1.1); }); }
        else { const f = o.position.clone(), s0 = o.scale.x; sfx.miss(); S.tween(.35, k => { o.position.lerpVectors(f, d.from, k); o.scale.setScalar(lerp(s0, d.s * .78, k)); }, ease.out); } };
      return {
        down(p) { cur = S.near(p, defs.filter(d => !d.done).map(d => d.o), 1.5); if (cur) { off.copy(cur.position).sub(p.P); sfx.pop(); cur.position.z = 2; } }, move(p) { if (!cur) return; cur.position.x = p.P.x + off.x; cur.position.y = p.P.y + off.y + .35; cur.scale.setScalar(cur.userData.d.s); }, up() { if (cur) drop(); },
        tick(dt, t) { defs.forEach((d, i) => { if (!d.done && d.o !== cur) d.o.rotation.z = Math.sin(t * 3 + i) * .05; else d.o.rotation.z = 0; }); },
        hint() { const d = defs.find(d => !d.done); if (!d || cur) return null; const q = V(0, d.c * .6 * d.s, 0); return { type: 'drag', path: Array.from({ length: 18 }, (_, i) => d.from.clone().lerp(d.to, i / 17).add(q)) }; },
      };
    },
  },
  { // 8 順番
    id: 'whale', bg: 0x62b4f5, pitch: 0, title: `1から ${R('順番', 'じゅんばん')}に`, name: 'クジラが およいできた！', thumb: () => rot(M.whale(), 0, -.7, 0),
    make(S) {
      const P = [[-3.2, -.3], [-2.5, 1.4], [-.4, 1.95], [1.5, 1], [2.3, 2.7], [3.4, 1.3], [2.2, -.6], [-.5, -1.9]].map(p => V(p[0], p[1] + .1, 0)), dots = P.map((p, i) => { const l = S.add(label(String(i + 1), { size: 1.25, bg: '#fffdf7', fg: '#1d3557' })); l.position.copy(p); return l; }); let n = 0; const lines = [], lm = mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: .6 });
      const line = (a, b) => { const m = mesh(new T.CylinderGeometry(.09, .09, 1, 10), lm); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); S.root.add(m); lines.push(m); S.tween(.18, k => { const q = a.clone().lerp(b, Math.max(.02, k)); m.position.copy(a).lerp(q, .5); m.scale.y = a.distanceTo(q); }, ease.out); };
      const hit = p => { const o = S.near(p, dots, .95); if (!o) return; const i = dots.indexOf(o); if (i === n) { sfx.tap(n); o.material.color.setHex(0xffd23c); S.tween(.3, (_, k) => o.scale.setScalar(1.25 + Math.sin(k * Math.PI) * .5), ease.lin); S.bits.burst(P[i], { n: 7, speed: 3, size: .16 }); if (n) line(P[n - 1], P[n]); n++; if (n === 8) finish(); } else if (i > n && !S.isDrag) { S.miss(); S.tween(.5, (_, k) => dots[n].scale.setScalar(1.25 + Math.sin(k * Math.PI * 2) ** 2 * .6), ease.lin); } };
      const finish = async () => { S.over = true; line(P[7], P[0]); await S.wait(.3); sfx.splash(); const w = S.add(M.whale(), 0, -1.3, 0, 1.9); w.rotation.y = -Math.PI / 2 + .35; dots.concat(lines).forEach(o => o.visible = false); S.bits.burst(V(-1, 2.5, 1), { n: 40, colors: [0xffffff, 0xaee6ff], speed: 4, up: 9, size: .3, flat: false }); S.tween(1.4, (_, k) => { w.scale.setScalar(1.9 * ease.back(Math.min(1, k * 3))); w.rotation.z = Math.sin(k * 8) * .07; w.userData.tail.rotation.x = Math.sin(k * 16) * .3; }, ease.lin); S.over = false; S.win(V(0, 1, 2), 1.4); };
      return { down(p) { S.isDrag = false; hit(p); }, move(p) { if (S.isDown) { S.isDrag = true; if (n < 8) hit(p); } }, tick(dt, t) { if (n < 8) dots.forEach((d, i) => { if (i === n && S.idle > 1.2) d.scale.setScalar(1.25 + Math.sin(t * 6) * .12); }); }, hint: () => n < 8 ? { type: 'tap', p: P[n] } : null };
    },
  },
  { // 9 タイミング
    id: 'light', bg: 0x5fc6e8, pitch: 0, title: 'まんなかで タップ', name: `${R('灯台', 'とうだい')}が ひかった！`, thumb: () => M.lighthouse(),
    make: S => K.stack(S, { n: 4, make: M.lhPart, h: () => 1.3, k: 1.25, last: o => { o.userData.lamp.material.emissiveIntensity = 3; } }),
  },
  { // 10 おぼえる
    id: 'rabbit', bg: 0x9ddc8c, pitch: .34, title: 'ウサギは どこ？', name: 'ウサギが とびだした！', thumb: () => M.rabbit(),
    make: S => K.cups(S, { lid: () => M.pot(0xf0803c), ls: 1.25, cy: .8, hide: () => M.rabbit(), hs: .78, peep: sfx.peep }),
  },
  ...MORE,
];
