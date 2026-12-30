import { bake, setLod, T, V, C, TAU, mat, mesh, sph, box, cyl, rot, G, at, tween, wait, killTweens, ease, clamp, lerp, smooth, rnd, Bits } from './core.js';
import * as M from './models.js';
import { sfx } from './audio.js';
import * as W from './world.js';

const Rad = a => 10 * (1 + .07 * Math.sin(2 * a + .6) + .05 * Math.sin(3 * a + 2.1) + .025 * Math.sin(5 * a + .4));
const RADGL = 'float Rad(float a){return 10.*(1.+.07*sin(2.*a+.6)+.05*sin(3.*a+2.1)+.025*sin(5.*a+.4));}';
const HILL = [5, -4.6];
let LS = 1; // 島の広がり（10個ごとに大きくなる）
export function ground(x, z) {
  const d = Math.hypot(x, z) / LS / Rad(Math.atan2(z, x)); const hill = 2.1 * Math.exp(-((x - HILL[0]) ** 2 + (z - HILL[1]) ** 2) / 6.5);
  return d > 1.06 ? -.1 - (d - 1.06) * 5 : smooth(1.06, .82, d) * .5 + smooth(.8, .68, d) * .4 + hill * smooth(1, .75, d) + .07 * Math.sin(x * .9) * Math.sin(z * .8) * smooth(.8, .6, d) - .1;
}
const SEA = 16;
const bakeRocks = g => { g.traverse(m => { m.castShadow = true; }); bake(g); g.children.forEach(m => { m.castShadow = false; }); };

export class Island {
  constructor(spots) {
    this.spots = spots; this.defs = {};
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(34, 1, 1, 400); this.az = .1; this.azv = 0; this.zoom = 1; this.focus = null; this.fk = 0; this.items = {}; this.count = 0; this.green = 0; this.greenT = 0; this.mood = 0; this.moodT = 0; this.t = 0; this.L = this.LT = 1; this.lanN = 0;
    const s = this.scene; this.u = { uT: { value: 0 }, uG: { value: 0 }, uM: { value: 0 }, uR: { value: 0 } };
    // 空
    const sky = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: `varying vec2 v;uniform float uM,uT;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      void main(){vec3 d=mix(vec3(.99,.93,.80),vec3(.36,.76,.93),smoothstep(.1,.95,v.y));vec3 n=mix(vec3(.93,.45,.42),vec3(.27,.20,.50),smoothstep(-.05,.5,v.y));n=mix(n,vec3(.05,.07,.23),smoothstep(.35,.95,v.y));
      vec3 c=mix(d,n,uM);vec2 g=gl_FragCoord.xy/14.;vec2 i=floor(g);float r=h(i);float st=step(.985,r)*smoothstep(.45,.0,length(fract(g)-.5))*(.6+.4*sin(uT*3.+r*900.));c+=st*uM*smoothstep(.35,.7,v.y);gl_FragColor=vec4(c,1.);}` }));
    sky.frustumCulled = false; sky.renderOrder = -10; s.add(sky);
    this.hemi = new T.HemisphereLight(0xeaf7ff, 0xffe2b0, 1.6); this.sun = new T.DirectionalLight(0xfff0d0, 2.6); const l = this.sun; l.position.set(-14, 24, 14); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.radius = 4; l.shadow.bias = -.0005; l.shadow.normalBias = .05;
    Object.assign(l.shadow.camera, { left: -14, right: 14, top: 15, bottom: -14, near: 5, far: 60 }); s.add(this.hemi, l); this.glow = new T.PointLight(0xffb45a, 0, 17, 1.6); this.glow.position.set(0, 7.5, 5); s.add(this.glow);
    this.world = new T.Group(); s.add(this.world); this.land(); this.sea(); this.deco(); this.bits = new Bits(s, 300); this.fw = new Fireworks(s);
  }
  land() {
    const A = 160, B = 72, pos = [], ds = [], idx = [];
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const a = i / A * TAU, d = j / B * 1.27, r = d * Rad(a) * LS, x = Math.cos(a) * r, z = Math.sin(a) * r; pos.push(x, ground(x, z), z); ds.push(d); }
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aD', new T.Float32BufferAttribute(ds, 1)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T.MeshStandardMaterial({ roughness: .9 }); m.onBeforeCompile = sh => {
      sh.uniforms.uG = this.u.uG; sh.uniforms.uR = this.u.uR; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aD;varying float vD;varying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=aD;vQ=position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vD;varying vec3 vQ;uniform float uG;uniform float uR;').replace('#include <color_fragment>', `
        float n=sin(vQ.x*1.3+sin(vQ.z*1.1)*1.4)*sin(vQ.z*1.5+sin(vQ.x*.8)*1.2);float n2=sin(vQ.x*3.1+vQ.z*1.7)*sin(vQ.z*3.7-vQ.x*1.1);
        vec3 sand=mix(vec3(1.,.80,.47),vec3(1.,.72,.38),smoothstep(.1,.16,n)*.45);sand=mix(sand,vec3(.80,.55,.30),smoothstep(.955,.985,vD));
        vec3 gr=mix(vec3(.30,.62,.13),vec3(.24,.54,.12),smoothstep(.12,.17,n));gr=mix(gr,vec3(.44,.72,.17),smoothstep(.5,.55,n2));
        float e=uG*.80+n2*.012+n*.02*uG;float k=smoothstep(e+.006,e-.006,vD);float rim=smoothstep(e+.004,e-.004,vD)*smoothstep(e-.04,e-.03,vD);
        diffuseColor.rgb=mix(sand,mix(gr,vec3(.55,.78,.22),rim),k);float rd=abs(vD-.70);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.50,.53,.60),vec3(.93,.93,.9),smoothstep(.030,.033,rd)),smoothstep(.038,.036,rd)*uR);`);
    };
    const o = new T.Mesh(g, m); o.receiveShadow = true; this.world.add(o); this.landMesh = o;
    this.reland = () => { const p = g.attributes.position; let n = 0; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++, n++) { const a = i / A * TAU, r = j / B * 1.27 * Rad(a) * LS, x = Math.cos(a) * r, z = Math.sin(a) * r; p.setXYZ(n, x, ground(x, z), z); } p.needsUpdate = true; g.computeVertexNormals(); };
  }
  setL(v) {
    LS = this.L = v; this.reland(); this.seaG.scale.set(v, 1, v); for (const [o, x, z] of this.shore) o.position.set(x * v, ground(x * v, z * v), z * v); this.gr.forEach(g => { g.x = g.x0 * v; g.z = g.z0 * v; g.y = ground(g.x, g.z); }); this.grass();
    const c = this.sun.shadow.camera; c.left = c.bottom = -14 * v; c.right = 14 * v; c.top = 15 * v; c.updateProjectionMatrix();
  }
  sea() {
    this.seaG = new T.Group(); this.world.add(this.seaG);
    const g = new T.CircleGeometry(SEA, 160); g.rotateX(-Math.PI / 2);
    this.water = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, uniforms: this.u, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform float uT,uM;${RADGL}
      void main(){float r=length(p.xz);float a=atan(p.z,p.x);float s=r-Rad(a)*.985;float w=sin(a*9.+uT*.7)*.12+sin(a*17.-uT*.9)*.07;
      vec3 c=mix(vec3(.45,.93,.86),vec3(.10,.68,.80),smoothstep(-.1,2.2,s+w));c=mix(c,vec3(.05,.47,.72),smoothstep(1.8,5.,s+w));
      float t=fract(uT*.16);float f1=smoothstep(.1,.02,abs(s+w-.16-.1*sin(uT)));float d2=.35+t*1.5;float f2=smoothstep(.075,.02,abs(s+w*1.4-d2))*(1.-t);
      vec2 q=p.xz*1.15;q+=vec2(sin(q.y*1.3+uT*.6),cos(q.x*1.2-uT*.5))*.45;float k=abs(sin(q.x)*sin(q.y));float gl=smoothstep(.035,.0,k)*smoothstep(1.2,3.,s)*.20;
      c+=gl;c=mix(c,vec3(1.),clamp(f1*.95+f2*.7,0.,1.));float rim=smoothstep(15.35,15.75,r+sin(a*30.+uT*2.)*.06);c=mix(c,vec3(.9,1.,1.),rim*.85);
      c=mix(c,c*vec3(.42,.36,.72)+vec3(.06,.02,.08),uM*.85);gl_FragColor=vec4(c,mix(.80,.97,smoothstep(0.,2.5,s)));}` })); this.seaG.add(this.water);
    // 海の器の側面と底
    const side = new T.Mesh(new T.CylinderGeometry(SEA, SEA * .8, 3.4, 160, 1, true), new T.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform float uT,uM;void main(){float a=atan(p.z,p.x);float y=(p.y+1.7)/3.4;float w=sin(a*22.+uT*.8)*.03+sin(a*37.-uT)*.02;vec3 c=mix(vec3(.03,.25,.52),vec3(.10,.60,.80),smoothstep(.0,1.,y+w));float st=smoothstep(.75,1.,sin(a*60.+sin(a*13.)*3.))*smoothstep(.2,1.,y)*.22;c+=st;c=mix(c,vec3(.92,1.,1.),smoothstep(.93,.95,y+w));c=mix(c,c*vec3(.42,.36,.72)+vec3(.05,.02,.08),uM*.85);gl_FragColor=vec4(c,1.);}` })); side.position.y = -1.72; this.seaG.add(side);
    const under = new T.Group(); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i / 46) * 12; const h = 1.2 + (1 - r / 13) * 5.5 * rnd(.6, 1); const m = mesh(new T.ConeGeometry(2.5, h, 7), [0x8c6a58, 0x7a5a4c, 0x9c7a62][i % 3], Math.cos(a) * r, -3.2 - h / 2, Math.sin(a) * r); m.rotation.x = Math.PI; m.castShadow = false; under.add(m); } bakeRocks(under); this.seaG.add(under);
  }
  deco() {
    const put = (o, x, z, s = 1, ry = 0) => { bake(o); at(o, x, ground(x, z), z, s); o.rotation.y = ry; this.world.add(o); return o; };
    this.shore = []; const sh = (o, x, z, s, r) => { put(o, x, z, s, r); this.shore.push([o, x, z]); return o; };
    this.palms = [sh(M.palm(2.7), -7.4, 3.2, 1, .4), sh(M.palm(2.1), -8, 1.9, .9, 2.4), sh(M.palm(2.4), 7.9, 2.9, 1, 3.4)];
    sh(M.rock(1.3), 6.2, 6.2); sh(M.rock(1), -5.2, 7); sh(M.rock(1.5), -8.6, -3.2); sh(M.rock(1.1), 1.5, -9.1);
    this.tree = put(M.bigTree(), 0, -.8); this.sprout = put(M.sprout(), 0, -.8, 1.6);
    const spots = this.tree.userData.spots, cs = [0xff5a4f, 0xffc21f, 0xff8c2b, 0xff7fa8, 0xfff2b0]; this.fruitM = new T.MeshStandardMaterial({ roughness: .35, emissive: 0xffffff, emissiveIntensity: 0 });
    this.fruit = new T.InstancedMesh(new T.SphereGeometry(.27, 16, 12), this.fruitM, 100); this.fruit.castShadow = true; const d = new T.Object3D(), c = new T.Color();
    for (let i = 0; i < 100; i++) { d.position.copy(spots[i % spots.length]); d.updateMatrix(); this.fruit.setMatrixAt(i, d.matrix); this.fruit.setColorAt(i, c.setHex(cs[i % 5])); } this.fruit.count = 0; this.fruit.frustumCulled = false; this.tree.add(this.fruit);
    // 草と花。緑が広がると生えてくる
    this.fl = []; const pc = [0xffffff, 0xff8fb0, 0xffd23c, 0xff6f61, 0xb79bf5], gr = [], N = 230; for (let i = 0; i < N * 3 && gr.length < N; i++) { const a = i * 2.39996, d2 = Math.sqrt(((i * .754877) % 1)) * .77, r = d2 * Rad(a), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x, z + .8) < 1.6 || Math.hypot(x + 5, z + 2) < 2) continue; gr.push({ x, z, x0: x, z0: z, d: d2, y: ground(x, z), s: rnd(.7, 1.25), r: rnd(TAU) }); }
    const blade = new T.ConeGeometry(.13, .3, 6); blade.translate(0, .13, 0); const head = new T.SphereGeometry(.13, 10, 8); head.scale(1, .7, 1); head.translate(0, .36, 0);
    this.gr = gr; this.blades = new T.InstancedMesh(blade, mat(0x6bbf35), N); this.heads = new T.InstancedMesh(head, new T.MeshStandardMaterial({ roughness: .6 }), N); gr.forEach((g, i) => this.heads.setColorAt(i, c.setHex(pc[i % 5]))); this.blades.frustumCulled = this.heads.frustumCulled = false; this.world.add(this.blades, this.heads);
    this.clouds = Array.from({ length: 9 }, (_, i) => { const o = M.cloud(); o.traverse(m => { m.castShadow = false; m.receiveShadow = false; }); const low = i > 4; o.userData = { a: i / 9 * TAU * 2, low, r: low ? rnd(6, 11) : rnd(20, 27), y: low ? rnd(-14, -9) : rnd(5, 13), v: rnd(.012, .025) }; o.userData.s = rnd(1.3, 2.3); this.world.add(o); return o; });
    // かもめ
    this.gulls = [0, 1, 2].map(i => { const w = [-1, 1].map(s => { const p = new T.Group(); p.add(sph(.4, 0xffffff, s * .38, 0, 0, 1, .1, .35)); return p; }), g = G(sph(.2, 0xffffff, 0, 0, 0, .8, .8, 1.7), ...w); g.userData = { w, a: i * 2.1, r: 11 + i, y: 5.5 + i * .8 }; this.world.add(g); return g; });
  }
  // お祝いの灯ろう。クリアした数だけ海から空へのぼる
  lanterns(dt) {
    if (!this.lan) { const g = new T.CylinderGeometry(.3, .23, .56, 14); this.lan = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: 0xffffff }), 100); this.lan.frustumCulled = false; this.lan.visible = false; const c = new T.Color(), cs = [0xffb04a, 0xff8f5a, 0xffcf6b, 0xff9d86]; for (let i = 0; i < 100; i++) this.lan.setColorAt(i, c.setHex(cs[i % 4])); this.scene.add(this.lan); this.ld = new T.Object3D(); }
    const on = this.party || this.mood > .03; this.lan.visible = on; if (!on) { this.lt = 0; return; } this.lt = (this.lt || 0) + dt; this.lan.count = this.count;
    for (let i = 0; i < this.count; i++) { const k = this.lanT ? (this.lanT[i] ? this.t - this.lanT[i] : 0) : this.lt - 1 - i * (4 / Math.max(10, this.count)), a = i * 2.4 + .5 + Math.max(0, k) * .05, r = (11.8 + (i * .618 % 1) * 2.6) * this.L, d = this.ld; d.position.set(Math.cos(a) * r, .2 + Math.max(0, k - .8) ** 1.25 * .55 + Math.sin(this.t * 1.5 + i) * .12, Math.sin(a) * r); d.rotation.set(Math.sin(this.t + i) * .1, a, 0); d.scale.setScalar(clamp(k) * 1.5 * clamp(this.mood * 3) * (this.lanN && i >= this.lanN ? 0 : 1)); d.updateMatrix(); this.lan.setMatrixAt(i, d.matrix); } this.lan.instanceMatrix.needsUpdate = true;
  }
  grass() { const d = new T.Object3D(), e = this.green * .8 - .035; this.gr.forEach((g, i) => { const s = clamp((e - g.d) * 16) * g.s; d.position.set(g.x, g.y - .03, g.z); d.rotation.y = g.r; d.scale.setScalar(s); d.updateMatrix(); this.blades.setMatrixAt(i, d.matrix); if (i % 2) d.scale.setScalar(0); d.updateMatrix(); this.heads.setMatrixAt(i, d.matrix); }); this.blades.instanceMatrix.needsUpdate = this.heads.instanceMatrix.needsUpdate = true; }
  // 置いた物に必要な島の広さ
  need(id) { return W.SPEC[id]?.k === 'road' ? W.ROAD : this.spots[id]?.[2] ?? 0; }
  tier() { let t = Math.floor(this.count / 10); for (const id in this.items) t = Math.max(t, this.need(id)); return t; }
  // これから来る順（先頭が、いま来た物）から、置き場所を決める
  reserve(rest, n) { const p = W.place(rest, n, this.spots, Rad); if (p) this.spots[rest[0]] = p; }
  static oldSpots(ids) { return W.layout(ids, Rad); }
  setCount(n, now) {
    this.LT = W.scaleAt(this.tier.call({ count: n, items: this.items, need: id => this.need(id) })); this.roadT = Object.keys(this.items).some(id => W.SPEC[id]?.k === 'road') ? 1 : 0; if (now) { this.u.uR.value = this.roadT; if (this.L !== this.LT) this.setL(this.LT); }
    this.count = n; this.greenT = n ? .34 + .66 * Math.min(1, n / 10) : .2; this.treeT = n ? .4 + .6 * Math.pow(n / 100, .42) : 0; this.sprout.visible = !n; this.tree.visible = !!n;
    if (now) { this.green = this.greenT; this.tree.scale.setScalar(this.treeT || .01); this.fruit.count = n; this.grass(); }
    else { const a = this.tree.scale.x, z = n === 1 ? 0 : a; if (n === 1) this.tree.scale.setScalar(.01); wait(this, .9).then(() => { this.fruit.count = n; sfx.rise(); tween(this, .8, k => this.tree.scale.setScalar(Math.max(.01, lerp(z, this.treeT, k))), ease.back); }); }
  }
  addItem(id, drop) {
    if (this.items[id]) return this.items[id]; const d = ITEMS[id] || (this.defs[id] ??= W.build(id, this, roam, ground, Rad)), g = new T.Group(), it = { id, d, g, t: rnd(9), k: [], jump: 0 }; this.world.add(g); setLod(1); d.build(g, it, this); setLod(0); this.items[id] = it; d.tick(g, it, 0, this); if (drop) { it.g.visible = false; if (it.inTree) it.o.scale.setScalar(.001); } return it;
  }
  clear() { Object.values(this.items).forEach(i => { this.world.remove(i.g); if (i.inTree) this.tree.remove(i.o); }); this.items = {}; this.defs = {}; this.setCount(0, true); }
  // 木や建物にかくれない向きをさがす
  viewOf(id, f) {
    const sp = W.SPEC[id]; if (!sp || ['sky', 'shoot', 'top', 'air'].includes(sp.k)) return .05; const ob = [[0, -.8, 1.9, 7.5], [-5.2, -2.2, 1.5, 3], [HILL[0], HILL[1], 1, 7], [5.3, 1.1, 1.1, 2.4]]; for (const i in this.items) { const p = this.spots[i], q = W.SPEC[i]; if (p && i !== id) ob.push([p[0], p[1], q.r * .8, q.h * q.s + ground(p[0], p[1]) - .6]); }
    let best = 0, bs = 1e9; for (const az of [0, .35, -.35, .7, -.7, 1.05, -1.05, 1.4, -1.4, 1.8, -1.8, 2.3, -2.3, 2.8, -2.8]) { const sx = Math.sin(az), cz = Math.cos(az); let c = Math.abs(az) * .35; for (const [x, z, r, h] of ob) { const dx = x - f.p.x, dz = z - f.p.z, d = dx * sx + dz * cz, l = Math.abs(dx * cz - dz * sx); if (d > .1 && l < r + (sp.r || .7) * .8 && h > d * .42 + .2) c += 1.5 + (h - d * .42) * .3; } if (c < bs - .001) { bs = c; best = az; } } return best;
  }
  // ごほうびが島にやってくる場面
  async arrive(id, n, land) {
    const t = W.scaleAt(Math.max(Math.floor((n - 1) / 10), this.need(id))); if (t > this.L + .001) { this.LT = t; this.setL(t); }
    const it = this.addItem(id, true), f = it.d.focus(it); this.focus = f; this.az = this.viewOf(id, f); const az0 = this.az; this.azv = 0; it.d.tick(it.g, it, 0, this); tween(this, .7, k => this.fk = k); await wait(this, .55); it.g.visible = true; sfx.whoosh();
    if (it.d.show) await it.d.show(it, this); else { await tween(this, .42, k => it.g.position.y = lerp(9, 0, k), ease.in); sfx.drop(); this.bits.burst(f.p.clone().setY(ground(f.p.x, f.p.z) + .3), { n: 26, colors: [0xffffff, 0xffe9b8, 0xb9ec8a], speed: 5, up: 2, size: .26, life: .7, flat: false, g: 5 }); await tween(this, .35, (_, k) => { const s = Math.sin(k * Math.PI) * (1 - k); it.g.scale.set(1 + s * .25, 1 - s * .4, 1 + s * .25); }, ease.lin); it.g.scale.setScalar(1); }
    land?.(); sfx.arrive(); this.bits.burst(f.p.clone().add(V(0, 1.2, 0)), { n: 50, speed: 7, up: 6, size: .3 }); it.jump = 1; this.setCount(n); await wait(this, 1.5); tween(this, .9, k => { this.fk = 1 - k; if (az0) this.az = lerp(az0, .05, k); }).then(() => { this.focus = null; });
  }
  snap() { killTweens(this); this.focus = null; this.fk = 0; this.lanT = null; Object.values(this.items).forEach(i => { i.g.visible = true; i.g.scale.setScalar(1); i.g.position.y = 0; i.g.userData.k = 1; i.d.fin?.(i); }); this.setCount(this.count, true); }
  resize(w, h) { this.w = w; this.h = h; const c = this.cam; c.aspect = w / h; const k = Math.tan(c.fov * Math.PI / 360); this.dist = Math.max(11.3 / (k * c.aspect), 12.6 / k); this.tall = c.aspect < .8; c.updateProjectionMatrix(); this.aim(); }
  aim() {
    const el = this.tall ? .50 : .43, m = this.mood, d = this.dist * this.L * (this.zoom ?? 1) * (1 + m * (this.tall ? .06 : .3)), look = V(0, (this.tall ? 2.6 : .7 + m * 4.6) * this.L * this.zoom, 0).add(V(Math.sin(this.az), 0, Math.cos(this.az)).multiplyScalar((1 - this.zoom) * 5)), p = V(Math.sin(this.az) * Math.cos(el), Math.sin(el), Math.cos(this.az) * Math.cos(el));
    const pos = p.clone().multiplyScalar(d).add(look); if (this.focus) { const f = this.focus, k = this.fk, fp = f.p.clone().setY(f.p.y + .4), fd = Math.max(f.r / (Math.tan(this.cam.fov * Math.PI / 360) * Math.min(1, this.cam.aspect)), 11); pos.lerp(p.clone().setY(p.y * .8).normalize().multiplyScalar(fd).add(fp), k); look.lerp(fp, k); }
    this.cam.position.copy(pos); this.cam.lookAt(look); this.cam.updateMatrixWorld();
  }
  pick(x, y) {
    let best, bd = 46; for (const it of Object.values(this.items)) for (const o of it.k.length ? it.k : [it.g]) { const v = V(0, .6, 0).applyMatrix4(o.matrixWorld).project(this.cam), d = Math.hypot((v.x + 1) / 2 * this.w - x, (1 - v.y) / 2 * this.h - y); if (d < bd) { bd = d; best = it; } }
    if (best) { best.jump = 1; best.d.say ? best.d.say() : sfx.pop(); } return best;
  }
  tick(dt) {
    this.t += dt; const t = this.t; this.u.uT.value = t; this.az += this.azv * dt; if (!this.drag) this.azv = lerp(this.azv, this.party ? Math.cos(this.t * .45) * .12 : 0, Math.min(1, dt * 2.5));
    if (Math.abs(this.green - this.greenT) > .001) { this.green = lerp(this.green, this.greenT, Math.min(1, dt * 1.6)); this.grass(); } this.u.uG.value = this.green;
    this.mood = lerp(this.mood, this.moodT, Math.min(1, dt * 1.1)); const m = this.mood; this.u.uM.value = m; this.sun.intensity = lerp(2.6, .75, m); this.sun.color.setHex(0xfff0d0).lerp(new T.Color(0xffa27a), m); this.hemi.intensity = lerp(1.6, 1.55, m); this.glow.intensity = m * 75; this.hemi.color.setHex(0xeaf7ff).lerp(new T.Color(0xa9a4ff), m);
    this.fruitM.color.setScalar(1 + m * 3.5); this.lanterns(dt);
    this.palms.forEach((p, i) => { p.userData.top.rotation.z = Math.sin(t * 1.3 + i) * .06; }); this.tree.userData.crown.rotation.z = Math.sin(t * .9) * .012; this.sprout.rotation.z = Math.sin(t * 2) * .1;
    this.clouds.forEach(c => { const u = c.userData; u.a += u.v * dt; const b = u.low ? u.a : -this.az - Math.PI / 2 + Math.sin(u.a) * 1.15; c.position.set(Math.cos(b) * u.r, u.y, Math.sin(b) * u.r); c.rotation.y = this.az; c.scale.setScalar(u.s * (u.low ? 1 : 1 - smooth(.1, .8, this.mood) * .999)); }); this.gulls.forEach(g => { const u = g.userData, a = t * .22 + u.a; g.position.set(Math.cos(a) * u.r, u.y + Math.sin(t + u.a), Math.sin(a) * u.r); g.rotation.y = -a; u.w.forEach((w, i) => w.rotation.z = (i ? 1 : -1) * (Math.sin(t * 6 + u.a) * .4 + .1)); });
    for (const it of Object.values(this.items)) { it.t += dt; it.jump = Math.max(0, it.jump - dt * 1.7); if (this.party) it.jump = Math.max(it.jump, 0); it.hopY = this.party ? Math.abs(Math.sin(t * 6.6 + (it.t % 1) * .3)) * .5 : Math.sin(it.jump * Math.PI) * 1.1; it.d.tick(it.g, it, dt, this); }
    if (Math.abs(this.L - this.LT) > .0005 && !this.focus) this.setL(Math.abs(this.L - this.LT) < .003 ? this.LT : lerp(this.L, this.LT, Math.min(1, dt * 1.8))); this.u.uR.value = lerp(this.u.uR.value, this.roadT || 0, Math.min(1, dt * 2)); this.bits.tick(dt); this.fw.pts.material.uniforms.uS.value = this.ps * this.L; this.fw.tick(dt); this.aim();
  }
  // 夜空の、いまの向きから見た場所
  skyAt(x, y) { const l = this.L; return V(Math.cos(this.az), 0, -Math.sin(this.az)).multiplyScalar(x * l).add(V(0, y * l, 0)).add(V(-Math.sin(this.az), 0, -Math.cos(this.az)).multiplyScalar(5 * l)); }
  // 10こごとの小さなお祝い
  async celebrate(n) {
    this.party = true; this.moodT = 1; const id = this.pid = (this.pid || 0) + 1, ok = () => this.pid === id, up = this.tall ? 14 : 13, w = this.tall ? 6 : 11; await wait(this, 1.2); if (!ok()) return;
    for (let i = 0; i < 3; i++) { this.fw.shell(this.skyAt([-.6, .6, 0][i] * w, up + rnd(-1.5, 1)), FC[i]); await wait(this, .4); if (!ok()) return; }
    await wait(this, .4); if (!ok()) return; this.fw.text(String(n), this.skyAt(0, up), 7.4 * this.L, this.az, 0xffe27a); await wait(this, 3); if (!ok()) return;
    for (let i = 0; ok() && i < 7; i++) { this.fw.shell(this.skyAt(rnd(-1, 1) * w, up + rnd(-2.5, 2)), FC[i % 6]); await wait(this, .3); }
  }
  // 100こ そろった日の、特別なお祝い
  async finale(cb) {
    const id = this.pid = (this.pid || 0) + 1, ok = () => this.pid === id; this.party = false; this.solemn = true; this.moodT = 1; this.lanT = []; const its = Object.values(this.items), a0 = this.az; this.zoom = 1; cb.start?.(); await wait(this, 2.2); if (!ok()) return;
    // ひとつずつ、100まで灯していく
    let k = 0; const T0 = 13, up = this.tall ? 14 : 13, w = this.tall ? 6 : 11; tween(this, T0, e => { if (ok()) this.az = a0 + e * TAU; }, ease.io); await tween(this, T0, (_, q) => { if (!ok()) return; const m = Math.min(100, Math.floor(100 * q ** .8)); while (k < m) { const it = its[k]; this.lanT[k] = this.t; k++; if (it) { it.jump = 1; const o = it.k[0] || it.g, p = o.getWorldPosition(V()); this.bits.burst(p.add(V(0, 1, 0)), { n: 5, colors: [0xffe9a0, C.sun, 0xffffff], speed: 3, up: 3, size: .3, life: .9 }); } sfx.tap(k % 9); cb.count?.(k); } }, ease.lin); if (!ok()) return;
    this.az = a0 % TAU; await wait(this, .9); if (!ok()) return; cb.hush?.(); for (let i = 0; i < 3; i++) { this.fw.rise(this.skyAt((i - 1) * 3, up), 0xffe27a, () => { }); } await wait(this, 1.0); if (!ok()) return;
    this.solemn = false; this.party = true; cb.boom?.(); this.fw.text('100', this.skyAt(0, up), 7.6 * this.L, this.az, 0xffe27a, 1.7); for (const it of its) it.jump = 1; for (let i = 0; i < 5; i++) this.bits.burst(V(rnd(-7, 7), 5, rnd(-4, 7)), { n: 50, speed: 9, up: 8, size: .45, life: 1.8 }); await wait(this, 4.6); if (!ok()) return; cb.text?.();
    const wave = async (n, f, d) => { for (let i = 0; ok() && i < n; i++) { f(i); await wait(this, d); } };
    await wave(9, i => { this.fw.shell(this.skyAt((i % 2 ? 1 : -1) * w * (.3 + (i % 3) * .3), up + rnd(-3, 2)), FC[i % 6]); if (i % 3 === 0) this.bits.burst(V(rnd(-6, 6), 5, rnd(-3, 6)), { n: 40, speed: 8, up: 7, size: .4 }); }, .42);
    for (const [sh, c, x] of [['heart', 0xff7a9a, -.45], ['star', 0xffe27a, .45], ['smile', 0x7fe0ff, 0]]) { if (!ok()) return; this.fw.shape(sh, this.skyAt(x * w, up), 4 * this.L, this.az, c); await wait(this, 1.1); }
    await wave(12, i => this.fw.shell(this.skyAt(rnd(-1, 1) * w, up + rnd(-3.5, 2)), FC[i % 6]), .3); await wave(16, i => this.fw.shell(this.skyAt((i / 15 * 2 - 1) * w * (i % 2 ? 1 : -1), up + Math.sin(i) * 2), FC[(i * 5) % 6]), .13); if (!ok()) return;
    this.fw.text('100', this.skyAt(0, up), 7.6 * this.L, this.az, 0xffb0c8, 1.6); await wait(this, 5); if (ok()) cb.end?.();
  }
  calm() { this.pid = (this.pid || 0) + 1; this.party = this.solemn = false; this.lanT = null; this.moodT = 0; }
}

const FC = [0xffd23c, 0xff6f61, 0x6fe3ff, 0xc59bff, 0x8df08a, 0xff9ebb];
// 花火。文字や絵の形にも開く
class Fireworks {
  constructor(scene) {
    const N = this.N = 7000; this.i = 0; this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 3); this.a = new Float32Array(N); this.v = new Float32Array(N * 3); this.l = new Float32Array(N); this.m = new Float32Array(N); this.g = new Float32Array(N); this.tg = new Float32Array(N * 3);
    const g = this.geo = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.pos, 3)); g.setAttribute('color', new T.BufferAttribute(this.col, 3)); g.setAttribute('aA', new T.BufferAttribute(this.a, 1));
    this.pts = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uS: { value: 1 } }, vertexShader: 'attribute vec3 color;attribute float aA;varying vec3 c;varying float a;uniform float uS;void main(){c=color;a=aA;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=uS*(.35+.65*a)/-p.z;}', fragmentShader: 'varying vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5);float k=smoothstep(.5,.08,d);gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.22,.0,d)*.7),k*a);}' })); this.pts.frustumCulled = false; scene.add(this.pts); this.live = 0; this.q = [];
  }
  p(x, y, z, vx, vy, vz, col, life, g, tx) { const i = this.i++ % this.N, c = new T.Color(col); this.pos.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.col.set([c.r, c.g, c.b], i * 3); this.l[i] = this.m[i] = life; this.g[i] = tx ? -1 : g; if (tx) this.tg.set([tx.x, tx.y, tx.z], i * 3); this.live = 9; }
  rise(to, col, then) { const f = V(to.x * .8, .5, to.z * .8); sfx.rise(); this.q.push({ f, to, t: 0, col, then }); }
  shell(to, col) { this.rise(to, col, () => { sfx.fire(); const two = rnd() < .5, n = 170, sp = rnd(5, 7); for (let i = 0; i < n; i++) { const v = V().randomDirection().multiplyScalar(sp * (i % 3 ? 1 : .55)); this.p(to.x, to.y, to.z, v.x, v.y, v.z, two && i % 3 === 0 ? 0xffffff : col, rnd(1.1, 1.9), 2.4); } }); }
  shape(k, to, size, az, col) {
    const P = []; if (k === 'heart') for (let i = 0; i < 150; i++) { const t = i / 150 * TAU; P.push([Math.sin(t) ** 3, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]); }
    if (k === 'star') for (let i = 0; i < 150; i++) { const s = i / 150 * 10, j = Math.floor(s), f = s - j, q = n => { const a = n / 10 * TAU + Math.PI / 2, r = n % 2 ? .45 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }, [a, b] = [q(j), q(j + 1)]; P.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]); }
    if (k === 'smile') { for (let i = 0; i < 110; i++) P.push([Math.cos(i / 110 * TAU), Math.sin(i / 110 * TAU)]); for (let i = 0; i < 30; i++) { const a = Math.PI + (i / 29) * Math.PI; P.push([Math.cos(a) * .55, Math.sin(a) * .5 - .05]); } for (const s of [-1, 1]) for (let i = 0; i < 12; i++) P.push([s * .33 + Math.cos(i) * .06, .3 + Math.sin(i) * .11]); }
    this.points(P, to, size, az, col, 1);
  }
  text(s, to, size, az, col, hold = 1) {
    const c = document.createElement('canvas'); c.width = 400; c.height = 200; const x = c.getContext('2d'); x.font = '150px Dela, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 200, 104); const d = x.getImageData(0, 0, 400, 200).data, P = []; for (let j = 0; j < 200; j += 4) for (let i = 0; i < 400; i += 4) if (d[(j * 400 + i) * 4 + 3] > 128) P.push([(i - 200) / 150, -(j - 100) / 150]);
    this.points(P, to, size, az, col, hold);
  }
  points(P, to, size, az, col, hold) {
    const r = V(Math.cos(az), 0, -Math.sin(az)); this.rise(to, col, () => { sfx.fire(); sfx.fire(); P.forEach(([a, b], i) => this.p(to.x, to.y, to.z, 0, 0, 0, i % 5 ? col : 0xffffff, rnd(3, 3.7) * hold, 0, V(to.x + r.x * a * size, to.y + b * size, to.z + r.z * a * size))); });
  }
  tick(dt) {
    for (const q of this.q.slice()) { q.t += dt / .75; const k = ease.out(Math.min(1, q.t)), x = lerp(q.f.x, q.to.x, k), y = lerp(q.f.y, q.to.y, k), z = lerp(q.f.z, q.to.z, k); this.p(x, y, z, rnd(-.3, .3), -1, 0, q.col, .5, 1); if (q.t >= 1) { this.q.splice(this.q.indexOf(q), 1); q.then(); } }
    if (this.live <= 0) return; this.live -= dt; const { pos, v, l, m, g, a, tg } = this;
    for (let i = 0; i < this.N; i++) { if (l[i] <= 0) { a[i] = 0; continue; } l[i] -= dt; const j = i * 3, u = 1 - l[i] / m[i]; if (g[i] < 0) { const k = 1 - Math.exp(-dt * 7); if (u < .72) { for (let c = 0; c < 3; c++) pos[j + c] += (tg[j + c] - pos[j + c]) * k; } else pos[j + 1] -= dt * (u - .72) * 14; a[i] = (u < .72 ? .8 + .2 * Math.sin(u * 90 + i) : 1 - (u - .72) / .28); } else { v[j + 1] -= g[i] * dt; const k = Math.exp(-dt * 1.5); for (let c = 0; c < 3; c++) { v[j + c] *= k; pos[j + c] += v[j + c] * dt; } a[i] = clamp((1 - u) * 1.6) * (u > .6 ? .6 + .4 * Math.sin(u * 80 + i) : 1); } a[i] = Math.max(0, a[i]); }
    for (const n of ['position', 'color', 'aA']) this.geo.attributes[n].needsUpdate = true;
  }
}

// 歩きまわる仲間：行き先を決めて、はねながら進む
const roam = (o, dt, { cx, cz, r, sp = .8, hop = .25, f = 8 }, it) => {
  const u = o.userData; if (u.tx === undefined || Math.hypot(u.tx - u.x, u.tz - u.z) < .1) { u.rest = (u.rest ?? rnd(2)) - dt; if (u.tx === undefined) { u.x ??= cx; u.z ??= cz; } if (u.rest <= 0 || u.tx === undefined) { const a = rnd(TAU), q = Math.sqrt(rnd()) * r; u.tx = cx + Math.cos(a) * q; u.tz = cz + Math.sin(a) * q; u.rest = rnd(1, 3.5); } }
  const dx = u.tx - u.x, dz = u.tz - u.z, d = Math.hypot(dx, dz); let y = 0; if (d > .1) { u.x += dx / d * sp * dt; u.z += dz / d * sp * dt; const a = Math.atan2(dx, dz); u.ry = (u.ry ?? 0) + Math.atan2(Math.sin(a - (u.ry ?? 0)), Math.cos(a - (u.ry ?? 0))) * Math.min(1, dt * 6); y = Math.abs(Math.sin(it.t * f + (u.ph || 0))) * hop; }
  o.position.set(u.x, ground(u.x, u.z) + y + it.hopY, u.z); o.rotation.y = u.ry ?? 0;
};
const pt = (x, z, r, y = 0) => ({ p: V(x, ground(x, z) + .6 + y, z), r });
const many = (n, f, s, cx, cz, r) => (g, it) => { for (let i = 0; i < n; i++) { const o = bake(f(i)); o.scale.setScalar(s * (i ? rnd(.75, 1) : 1)); const a = i / n * TAU; o.userData.x = cx + (i ? Math.cos(a) * r * .7 : 0); o.userData.z = cz + (i ? Math.sin(a) * r * .7 : 0); o.userData.ry = rnd(-.5, .5); o.userData.ph = i; g.add(o); it.k.push(o); } };

export const ITEMS = {
  chick: { focus: () => pt(2.7, 3.7, 3.4), build: many(3, () => M.chick(), .95, 2.7, 3.7, 1.9), tick(g, it, dt) { it.k.forEach((o, i) => { roam(o, dt, { cx: 2.7, cz: 3.7, r: 1.9, hop: .18, f: 13 }, it); o.userData.wings.forEach((w, j) => w.rotation.z = (j ? 1 : -1) * it.hopY * 1.2); }); }, say: sfx.peep },
  rainbow: {
    focus: () => ({ p: V(0, 5, -4), r: 12.5 }), build(g, it) { const r = M.rainbow(10.2, .62, 120); r.position.set(0, -.6, -7.2); it.L = 1; r.children.forEach(m => { m.castShadow = false; m.receiveShadow = false; m.material = new T.MeshBasicMaterial({ color: m.material.color, transparent: true, opacity: .82 }); }); g.add(r); it.r = r; },
    async show(it, I) { const c = it.r.children, n = c[0].geometry.index.count; await tween(I, 1.1, k => c.forEach(m => m.geometry.setDrawRange(0, Math.floor(120 * k) * n / 120)), ease.io); }, fin(it) { it.r.children.forEach(m => m.geometry.setDrawRange(0, Infinity)); },
    tick(g, it, dt, I) { it.g.rotation.y = I.az * .9; it.g.scale.setScalar(I.L); it.r.scale.setScalar(1 + it.jump * Math.sin(it.t * 20) * .02); },
  },
  sheep: { focus: () => pt(-4.6, 2.6, 4), build: many(5, () => M.sheep(), .92, -4.4, 2.5, 1.7), tick(g, it, dt) { it.k.forEach(o => roam(o, dt, { cx: -4.4, cz: 2.4, r: 2, sp: .55, hop: .16, f: 7 }, it)); } },
  balloon: {
    focus: it => ({ p: V(-5.5, 7.2, 2), r: 5.2 }), build(g, it) { const b = bake(M.balloon()); b.scale.setScalar(1.15); g.add(b); it.k.push(b); }, async show(it, I) { it.o = 1; await tween(I, 1.1, k => it.o = 1 - k, ease.out); }, fin(it) { it.o = 0; },
    tick(g, it, dt, I) { it.a = (it.a ?? 0) + (I.focus ? 0 : dt * .09); const a = it.a + 2.8; it.k[0].position.set(Math.cos(a) * 5.9, 5.6 + Math.sin(it.t * .8) * .35 - (it.o || 0) * 5 + it.hopY, Math.sin(a) * 5.9); it.k[0].rotation.set(Math.sin(it.t * .9) * .05, it.t * .15, 0); },
  },
  crab: { focus: () => pt(.6, 8.3 * LS, 3.2), build: many(3, () => M.crab(), .85, .4, 8.2, 1.2), tick(g, it, dt) { it.k.forEach((o, i) => { const x = .4 + (i - 1) * 1.7 + Math.sin(it.t * .7 + i * 2) * .7, z = 8.15 * LS + Math.sin(i * 5) * .35; o.position.set(x, ground(x, z) + it.hopY, z); o.rotation.y = Math.sin(i * 3) * .2; o.userData.claws.forEach((c, j) => c.rotation.x = Math.sin(it.t * 5 + j * 2) * .25); }); } },
  elephant: { focus: () => pt(5.2, 1.2, 3.8, .7), build(g, it) { const e = bake(M.elephant()); e.position.set(5.3, 0, 1.1); e.scale.setScalar(.88); g.add(e); it.k.push(e); }, tick(g, it) { const e = it.k[0]; e.position.y = ground(5.3, 1.1) + it.hopY; e.rotation.y = -.25 + Math.sin(it.t * .3) * .35; e.userData.ears.forEach((q, i) => q.rotation.y = (i ? -1 : 1) * (.3 + Math.sin(it.t * 2) * .16)); e.userData.trunk.rotation.x = -.15 - Math.max(0, Math.sin(it.t * .7)) * .5 - it.jump * .8; } },
  house: { focus: () => pt(-5.2, -2.2, 4, .8), build(g, it) { const h = bake(M.house()); h.position.set(-5.2, ground(-5.2, -2.2) - .06, -2.2); h.rotation.y = .45; g.add(h); it.k.push(h); it.y = h.position.y; it.sm = [0, 1, 2].map(() => { const s = sph(.2, mat(0xffffff, { transparent: true, opacity: .75 }), 0, 0, 0); s.castShadow = false; h.add(s); return s; }); }, tick(g, it) { it.k[0].position.y = it.y + it.hopY * .5; it.sm.forEach((s, i) => { const k = (it.t * .3 + i / 3) % 1; s.position.set(.8 + k * .5, 3.2 + k * 1.6, -.2); s.scale.setScalar(.12 + Math.sin(k * Math.PI) * .22); }); } },
  whale: {
    focus: () => ({ p: V(-4 * LS, .4, 12.2 * LS), r: 4.8 }), build(g, it) { const w = bake(M.whale()); w.scale.setScalar(1.05); g.add(w); it.k.push(w); it.dr = Array.from({ length: 14 }, () => { const s = sph(.12, 0xe8fbff, 0, 0, 0); s.castShadow = false; g.add(s); return s; }); }, async show(it, I) { it.jump = 1; sfx.splash(); await wait(I, .6); }, say: sfx.splash,
    tick(g, it, dt, I) { it.a = (it.a ?? 1.88) + (I.focus ? 0 : dt * .03); const a = it.a, w = it.k[0], R = 13 * LS; w.position.set(Math.cos(a) * R, -.55 + Math.sin(it.t * 1.1) * .12 + it.hopY * 1.6, Math.sin(a) * R); w.rotation.set(Math.sin(it.t * 1.1) * .06 - Math.cos(it.jump * Math.PI) * (it.jump > 0 ? .4 : 0), -a + Math.PI + Math.PI, 0); w.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a)); w.userData.tail.rotation.x = Math.sin(it.t * 2.4) * .3; const top = V(0, 1.62, .45).applyMatrix4(w.matrix); const ph = it.t % 4.5; it.dr.forEach((s, i) => { const k = ph * 1.1 - i * .03, on = k > 0 && k < 1; s.visible = on; if (on) { const b = i * 2.4; s.position.set(top.x + Math.cos(b) * k * .6, top.y + Math.sin(k * Math.PI) * 1.6 * (1 - i * .02), top.z + Math.sin(b) * k * .6); s.scale.setScalar(.12 * (1.2 - k * .5)); } }); w.updateMatrix(); },
  },
  light: {
    focus: () => pt(HILL[0], HILL[1], 5.6, 2.2), build(g, it) { const l = bake(M.lighthouse()); l.position.set(HILL[0], ground(...HILL) - .1, HILL[1]); l.scale.setScalar(.92); g.add(l); it.k.push(l); it.y = l.position.y; const cg = new T.ConeGeometry(1.5, 9, 28, 1, true); cg.translate(0, -4.5, 0); cg.rotateZ(Math.PI / 2 + .1); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uA: { value: .3 } }, vertexShader: 'varying float k;void main(){k=length(position)/9.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float k;uniform float uA;void main(){gl_FragColor=vec4(1.,.86,.45,uA*pow(max(0.,1.-k),1.4));}' }); it.beam = new T.Mesh(cg, m); it.beam.position.y = 4.45; l.add(it.beam); l.userData.lamp.material.emissiveIntensity = 1.6; },
    tick(g, it, dt, I) { it.k[0].position.y = it.y + it.hopY * .4; it.beam.rotation.y = it.t * .9; it.beam.material.uniforms.uA.value = .22 + I.mood * .5 + it.jump * .4; },
  },
  rabbit: { focus: () => pt(-1.9, 5.2, 3.4), build: many(4, () => M.rabbit(), .85, -1.9, 5.1, 1.9), tick(g, it, dt) { it.k.forEach((o, i) => { roam(o, dt, { cx: -1.8, cz: 5, r: 1.9, sp: 1.5, hop: .5, f: 7 }, it); o.userData.ears.forEach(e => e.rotation.x = Math.sin(it.t * 8 + i) * .1); }); } },
};
