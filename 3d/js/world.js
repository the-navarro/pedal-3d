import * as THREE from 'three';
import { MB, rnd, rnd2, mod, clamp } from './util.js';
import { windowTex, signAtlas, signUV, roadTex, radialTex, skyTex, skylineTex, WIN_TILE } from './tex.js';
import { buildCar, CAR_COLORS } from './actors.js';
import { natureBlock } from './nature.js';
import { sig, STOP, hasSig } from './lights.js';
import { ROUTE, styleAt, STATIONS } from './route.js';
const IV = { house: [0, .34], apt: [.34, .56], shop: [.56, .76], school: [.76, .81], hospital: [.81, .85], market: [.85, .91], church: [.91, .94] };
const MIX = { casas: [['house', .62], ['shop', .2], ['apt', .08], ['school', .03], ['market', .04], ['church', .03]], comercio: [['shop', .5], ['apt', .18], ['market', .1], ['house', .1], ['school', .04], ['church', .03], ['hospital', .05]], predios: [['apt', .6], ['shop', .2], ['house', .08], ['hospital', .05], ['school', .04], ['church', .03]] };
const remap = (st, r) => { const t = MIX[st]; if (!t) return r; let a = 0; for (const [ty, w] of t) { if (r < a + w) return (IV[ty][0] + IV[ty][1]) / 2; a += w; } return .3; };

/** posições laterais (x) das faixas */
export const LN = { user: 2.6, contra: 1.2, carSame: -1.0, carOpp: -4.0, curbR: 3.3 };
export const crossC = i => i * 120 + 40 + 40 * rnd(i * 7.7 + 1.3);
const HOME0 = -10, HOME1 = 14, DOOR_S = 1.5, DOOR_W = 3.4;
const GAP = 5.5, SWH = 4.5, FR = 7.3, FL = -9.3;
const snap = v => Math.max(3.2, Math.floor(v / 3.2) * 3.2);

const ENV = {
  day: { top: '#79c4ff', bot: '#f6efff', hemiS: '#fffaf6', hemiG: '#dccfe8', hemiI: 2.75, sun: '#fff0d8', sunI: 1.75, emi: 0, signEmi: 0, lamp: '#bdbcc6', ground: '#aab99f', sky: '#c3cfe9', disc: '#fff3b0', cloud: 1, fogN: 40, fogF: 190 },
  night: { top: '#0d0930', bot: '#3d2b78', hemiS: '#7d8cdc', hemiG: '#2e2458', hemiI: 1.25, sun: '#9fb0ff', sunI: .6, emi: 1.15, signEmi: .75, lamp: '#fff0a8', ground: '#2b2551', sky: '#3a2d7c', disc: '#f4f1ff', cloud: .2, fogN: 30, fogF: 170 }
};
export const SCN = {
  beach:    { name: 'Praia', emoji: '🏖️', kind: 'beach', side: '#ecd9aa', day: { top: '#6fcfff', bot: '#ffeccb', ground: '#f3d9a0', disc: '#fff3b0' }, cars: .35, fogF: 200 },
  field:    { name: 'Campo', emoji: '🌻', kind: 'field', side: '#d9d3df', day: { top: '#93d9ff', bot: '#fdf2ff', ground: '#8fd18a' }, cars: .3, fogF: 210 },
  town:     { name: 'Cidadezinha', emoji: '🏡', kind: 'town', side: '#e2dccd', day: { top: '#93d9ff', bot: '#fff3df', ground: '#9ccf86' }, cars: .6, fogF: 190 },
  forest:   { name: 'Floresta', emoji: '🌲', kind: 'forest', side: '#c7b9a0', day: { top: '#bfe3dc', bot: '#f1f7ee', ground: '#5f9e75', hemiI: 2.2 }, cars: .25, fogF: 150 },
  mountain: { name: 'Montanhas', emoji: '🏔️', kind: 'mountain', side: '#d3ccdb', day: { top: '#7fc4ff', bot: '#eaf6ff', ground: '#9bc59a' }, cars: .3, fogF: 360 },
  sunset:   { name: 'Pôr do sol', emoji: '🌅', kind: 'desert', side: '#e0b497', day: { top: '#4b2a7a', bot: '#ff9a6b', ground: '#d9895f', disc: '#ffd27a', discY: 32, hemiS: '#ffd2b4', hemiG: '#8a5a7a', hemiI: 2.2, sun: '#ff9a5a', sunI: 1.5 }, cars: .3, fogF: 220 },
  route:    { name: 'Rota São Paulo', emoji: '🗺️', kind: 'city', side: '#d9d3df', day: {}, cars: 1, fogF: 190, route: true },
  ibira:    { name: 'Parque Ibirapuera', emoji: '🌳', kind: 'park', side: '#e2d8c8', day: { top: '#8fd4ff', bot: '#f4f1ff', ground: '#86c97f' }, cars: .12, fogF: 210, tour: true },
  masp:     { name: 'MASP – Av. Paulista', emoji: '🎨', kind: 'city', style: 'predios', special: { block: 2, len: 64, type: 'masp' }, side: '#d9d3df', day: {}, cars: 1, fogF: 190, tour: true },
  se:       { name: 'Catedral da Sé', emoji: '⛪', kind: 'city', style: 'comercio', special: { block: 2, len: 48, type: 'se' }, side: '#d9d3df', day: {}, cars: 1, fogF: 190, tour: true },
  teatro:   { name: 'Theatro Municipal', emoji: '🎭', kind: 'city', style: 'comercio', special: { block: 2, len: 40, type: 'teatro' }, side: '#d9d3df', day: {}, cars: 1, fogF: 190, tour: true },
  ponte:    { name: 'Ponte Estaiada', emoji: '🌉', kind: 'bridge', side: '#d9d3df', day: { top: '#7fc8ff', bot: '#f6efff', ground: '#5aa3c8' }, cars: .9, fogF: 240, tour: true },
  urban:    { name: 'Cidade', emoji: '🏙️', kind: 'city', side: '#d9d3df', day: {}, cars: 1, fogF: 190 },
  night:    { name: 'Noite', emoji: '🌃', kind: 'city', side: '#d9d3df', day: {}, cars: 1, fogF: 190, forceNight: true }
};
const WALLS = ['#ffd6e0', '#ffe9c7', '#d9ecff', '#e6dcff', '#d6f2e0', '#fff3b8', '#ffe0d0', '#f2e6f7', '#dfeff0', '#fde2f0'];
const COOL = ['#d9e4f5', '#e6dcff', '#dfeff0', '#f2e6f7', '#ffe9c7', '#e9e4f0'];
const ROOFS = ['#d98d78', '#9c8fb0', '#8aa0c4', '#b98c7a', '#7f9a88', '#a89cc0'];
const AWN = ['#ec7fbf', '#7ac0f0', '#ffcf5a', '#8fd6a6', '#b79cff', '#ff9a6b'];
const LEAF = ['#8fd19a', '#7cc78f', '#a5dba0', '#6fb98a', '#98d6a8'];

export class World {
  constructor(scene, aniso = 4) {
    this.scene = scene; this.blocks = new Map(); this.night = false; this.scn = SCN.urban; this.aniso = aniso; this.roadTexes = {};
    const win = windowTex(aniso); this.signTex = signAtlas(aniso);
    this.mTex = new THREE.MeshLambertMaterial({ map: win.map, emissiveMap: win.emi, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true });
    this.mFlat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.mDecal = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.mGlow = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.mLamp = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.mSign = new THREE.MeshLambertMaterial({ map: this.signTex, emissiveMap: this.signTex, emissive: 0xffffff, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    this.mPool = new THREE.MeshBasicMaterial({ map: radialTex('rgba(255,230,160,.4)', 'rgba(255,236,170,0)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    this.road = new THREE.Mesh(new THREE.PlaneGeometry(24, 240).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: this.roadFor(SCN.urban) }));
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(700, 1400).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#4fb2e6' })); this.sea.visible = false; this.sea.position.y = -.02;
    this.foam = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1400).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8 })); this.foam.position.y = -.01; this.foam.visible = false; scene.add(this.sea, this.foam);
    const gg = new THREE.PlaneGeometry(1000, 1000, 1, 100).rotateX(-Math.PI / 2); gg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(gg.attributes.position.count * 3).fill(1), 3));
    this.ground = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ color: '#aab99f', vertexColors: true }));
    this.ground.position.y = -.04; this.ground.receiveShadow = this.road.receiveShadow = true; scene.add(this.road, this.ground);
    this.hemi = new THREE.HemisphereLight('#fff', '#ccc', 2.5); this.sun = new THREE.DirectionalLight('#fff', 2);
    this.sun.position.set(-30, 60, -20); scene.add(this.hemi, this.sun, this.sun.target);
    const sh = this.sun.shadow; sh.mapSize.set(1024, 1024); Object.assign(sh.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 230 }); sh.bias = -.0006; sh.normalBias = .05; sh.radius = 3;
    scene.fog = new THREE.Fog('#f6efff', 40, 190);
    // céu
    this.skyD = skyTex(ENV.day.top, ENV.day.bot); this.skyN = skyTex(ENV.night.top, ENV.night.bot);
    this.sky = new THREE.Group(); scene.add(this.sky);
    this.disc = new THREE.Mesh(new THREE.SphereGeometry(9, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff3b0', fog: false })); this.disc.position.set(-70, 95, -300); this.sky.add(this.disc);
    const sl = new THREE.MeshBasicMaterial({ map: skylineTex(false), color: '#bcc7e6', transparent: true, fog: false, depthWrite: false });
    this.skyMat = sl; this.skyDay = sl.map; this.skyNight = skylineTex(true);
    const sk = new THREE.Mesh(new THREE.PlaneGeometry(760, 80), sl); sk.position.set(0, 36, -255); this.sky.add(sk);
    const sp = []; for (let i = 0; i < 260; i++) { const a = rnd(i * 3 + 1) * Math.PI * 2, e = .08 + rnd(i * 3 + 2) * 1.2, r = 380; sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff', size: 2, sizeAttenuation: false, fog: false })); this.stars.frustumCulled = false; this.sky.add(this.stars);
    this.clouds = new THREE.Group(); this.cloudMat = new THREE.MeshBasicMaterial({ color: '#fff', fog: false, transparent: true, opacity: .92 });
    for (let i = 0; i < 9; i++) {
      const b = new MB(); const n = 3 + Math.floor(rnd(i) * 3);
      for (let k = 0; k < n; k++) b.ball(k * 14 - n * 7 + rnd(i * 5 + k) * 6, rnd(i * 9 + k) * 4, rnd(k + i) * 5, 12 + rnd(i * 2 + k) * 6, '#ffffff', 6 + rnd(k) * 3, 8, 1);
      const m = new THREE.Mesh(b.build(), this.cloudMat); m.userData.base = (i / 9) * 700 - 350; m.position.set(0, 90 + rnd(i * 7) * 50, -230 - rnd(i * 4) * 120); this.clouds.add(m);
    }
    this.sky.add(this.clouds);
    this.setScene('urban', false);
  }
  roadFor(sc) {
    if (!this.roadTexes[sc.side]) { const t = roadTex(this.aniso, sc.side); t.repeat.set(1, 30); this.roadTexes[sc.side] = t; }
    return this.roadTexes[sc.side];
  }
  /** troca de cenário (limpa os blocos; a cena se reconstrói ao redor) */
  setScene(id, night) {
    this.tr = null; this.spShift = 0; this.resetGround(); this.sea.scale.z = this.foam.scale.z = 1;
    this.scn = SCN[id]; this.road.material.map = this.roadFor(this.scn); this.road.material.needsUpdate = true;
    this.blocks.forEach(b => { this.scene.remove(b); b.traverse(o => o.geometry && o.geometry.dispose()); }); this.blocks.clear(); this.doorMesh = null;
    const k = this.scn.kind; this.sea.visible = this.foam.visible = k === 'beach';
    this.cross = k === 'city' || k === 'town'; this.skyMat.visible = k === 'city' || k === 'bridge';
    this.night = null; this.setNight(night); // reaplica o ambiente
  }
  range(i) { return this.cross ? [crossC(i - 1) + GAP, crossC(i) - GAP] : [i * 120, i * 120 + 120]; }
  get ahead() { return this.tr ? Math.max(this.tr.from.fogF, this.tr.to.fogF) + 30 : this.scn.fogF + 30; }

  setNight(n) {
    if (this.night === n && n !== null && this._envScn === this.scn) return; this.night = n; this._envScn = this.scn;
    const g0 = new THREE.Color(this.scn.day.ground || '#aab99f'), E = n ? Object.assign({}, ENV.night, { ground: '#' + g0.multiplyScalar(.2).getHexString(), fogF: Math.min(this.scn.fogF, 200) }) : Object.assign({}, ENV.day, this.scn.day, { fogF: this.scn.fogF });
    if (n && this.scn.kind !== 'city') E.bot = '#3d2b78';
    const sk = this.skyFor(E); this.scene.background = sk;
    this.sun.position.set(-30, 60, -20); this.disc.position.y = n ? 95 : (this.scn.day.discY || 95); this.sea.material.color.set(n ? '#1d2a66' : '#4fb2e6');
    this.scene.fog.color.set(E.bot); this.scene.fog.near = E.fogN; this.scene.fog.far = E.fogF;
    this.hemi.color.set(E.hemiS); this.hemi.groundColor.set(E.hemiG); this.hemi.intensity = E.hemiI; this.sun.color.set(E.sun); this.sun.intensity = E.sunI;
    this.mTex.emissiveIntensity = E.emi; this.mSign.emissiveIntensity = E.signEmi; this.mGlow.color.set(E.lamp); this.ground.material.color.set(E.ground);
    this.skyMat.color.set(E.sky); this.skyMat.map = n ? this.skyNight : this.skyDay; this.skyMat.needsUpdate = true;
    this.disc.material.color.set(E.disc || (n ? '#f4f1ff' : '#fff3b0')); this.stars.visible = n; this.cloudMat.opacity = n ? .18 : .92; this.cloudMat.color.set(n ? '#7a68c8' : '#ffffff');
    this.mPool.opacity = n ? 1 : 0; this.mPool.visible = n; this.blocks.forEach(b => b.pools && (b.pools.visible = n));
  }

  skyFor(E) { const k = E.top + E.bot; this._sk = this._sk || {}; return this._sk[k] || (this._sk[k] = skyTex(E.top, E.bot)); }
  setDoor(o) { this.doorOpen = o; if (this.doorMesh) this.doorMesh.scale.y = Math.max(.02, 1 - o); }
  updateSignals(T) {
    const ON = { r: [1, .18, .18], y: [1, .82, .2], g: [.2, 1, .5] }, OFF = { r: [.2, .07, .07], y: [.2, .16, .05], g: [.05, .17, .1] };
    this.blocks.forEach(g => {
      const sg = g.sig; if (!sg) return; const st = sig(sg.i, T), bl = st.ped === 'f' && (((T * 3) | 0) % 2) ? 'b' : '', key = st.car + st.ped + bl; if (key === sg.key) return; sg.key = key;
      const col = sg.mesh.geometry.attributes.color;
      for (const d of sg.defs) {
        const on = d.kind === 'ped' ? (d.k === 'r' ? st.ped === 'r' : (st.ped === 'g' || (st.ped === 'f' && !bl))) : d.k === st.car, c = (on ? ON : OFF)[d.k];
        for (let v = d.a; v < d.b; v++) col.setXYZ(v, c[0], c[1], c[2]);
      }
      col.needsUpdate = true;
    });
  }
  update(S, t, cam, budget = 1) {
    const sn = Math.floor(S / 8) * 8;
    this.road.position.set(0, 0, -(sn + 100));
    this.ground.position.x = 0; this.ground.position.z = cam.z; this.sea.position.set(-30 - 350, -.02, cam.z); this.foam.position.set(-31, -.01, cam.z);
    this.sky.position.set(cam.x, 0, cam.z);
    this.clouds.children.forEach(c => { c.position.x = mod(c.userData.base + t * 1.5 + 350, 700) - 350; });
    // blocos necessários (cada bloco guarda o cenário em que nasceu; na transição os dois convivem)
    if (this.tr) this.tickTransition(S, cam);
    const need = this.needList(S), keys = new Set(need.map(d => d.key));
    let built = 0;
    for (const d of need) if (!this.blocks.has(d.key) && built < budget) { this.blocks.set(d.key, this.buildBlock(d)); built++; }
    for (const [k, b] of this.blocks) if (!keys.has(k) && !(this.blocks.size <= keys.size)) { if (b.children.includes(this.doorMesh)) this.doorMesh = null; this.scene.remove(b); b.traverse(o => o.geometry && o.geometry.dispose()); this.blocks.delete(k); }
    return built;
  }
  needList(S) {
    const out = [], lo = S - 130, hi = S + this.ahead, tr = this.tr;
    const scenes = tr ? [[tr.from, null, tr.seam], [tr.to, tr.seam, null]] : [[this.scn, null, null]];
    for (const [sc, s0, s1] of scenes) {
      const cf = sc.kind === 'city' || sc.kind === 'town';
      for (let i = Math.floor((lo - 150) / 120) - 1; i <= Math.floor((hi + 20) / 120) + 1; i++) {
        let a, b; if (cf) { a = crossC(i - 1) + GAP; b = crossC(i) - GAP; } else { a = i * 120; b = a + 120; }
        if (s0 != null && b <= s0) continue; if (s1 != null && a >= s1) continue; if (s0 != null && a < s0) a = s0;
        if (b > lo && a < hi) out.push({ key: sc.id + ':' + i, sc, i, a, b });
      }
    }
    return out;
  }
  ready(S) { return this.needList(S).every(d => this.blocks.has(d.key)); }

  /* ----- transição contínua: o cenário novo vai nascendo à frente, o antigo fica para trás ----- */
  envSnap() { const f = this.scene.fog; return { fc: f.color.clone(), fn: f.near, ff: f.far, hs: this.hemi.color.clone(), hg: this.hemi.groundColor.clone(), hi: this.hemi.intensity, sc: this.sun.color.clone(), si: this.sun.intensity, em: this.mTex.emissiveIntensity, se: this.mSign.emissiveIntensity, gr: this.ground.material.color.clone() }; }
  beginTransition(id, nTo, S, onHalf) {
    if (this.tr) this.finishTransition();
    const from = this.scn, to = SCN[id], nFrom = this.night, x = S + this.ahead + 5; let seam;
    if (from.kind === 'city' || from.kind === 'town') { let i = Math.floor(x / 120) - 1; while (crossC(i) + GAP <= x) i++; seam = crossC(i) + GAP; } else seam = (Math.floor(x / 120) + 1) * 120;
    const A = this.envSnap();
    this.scn = to; this.night = null; this.setNight(nTo); const B = this.envSnap();
    this.scn = from; this.night = null; this.setNight(nFrom);
    this.spShift = 0; if (to.special) { const cf = to.kind === 'city' || to.kind === 'town'; let i0 = Math.floor(seam / 120) - 2; if (cf) { while (crossC(i0) - GAP <= seam) i0++; } else i0 = Math.ceil(seam / 120); this.spShift = i0 + 1 - to.special.block; }
    this.tr = { from, to, seam, A, B, nTo, half: false, onHalf, sea: from.kind === 'beach' ? [-1e9, seam] : to.kind === 'beach' ? [seam, 1e9] : null };
  }
  resetGround() { const c = this.ground.geometry.attributes.color; c.array.fill(1); c.needsUpdate = true; }
  tickTransition(S, cam) {
    const t = this.tr, k = x => x * x * (3 - 2 * x), p = k(clamp((S - (t.seam - 90)) / 180, 0, 1)), L = (a, b) => a + (b - a) * p, f = this.scene.fog;
    if (p >= .5 && !t.half) {
      t.half = true; this.scn = t.to; this.road.material.map = this.roadFor(t.to); this.road.material.needsUpdate = true;
      this.cross = t.to.kind === 'city' || t.to.kind === 'town'; this.skyMat.visible = t.to.kind === 'city' || t.to.kind === 'bridge';
      this.night = null; this.setNight(t.nTo); t.onHalf && t.onHalf();
    }
    f.color.copy(t.A.fc).lerp(t.B.fc, p); f.near = L(t.A.fn, t.B.fn); f.far = L(t.A.ff, t.B.ff);
    this.hemi.color.copy(t.A.hs).lerp(t.B.hs, p); this.hemi.groundColor.copy(t.A.hg).lerp(t.B.hg, p); this.hemi.intensity = L(t.A.hi, t.B.hi);
    this.sun.color.copy(t.A.sc).lerp(t.B.sc, p); this.sun.intensity = L(t.A.si, t.B.si); this.mTex.emissiveIntensity = L(t.A.em, t.B.em); this.mSign.emissiveIntensity = L(t.A.se, t.B.se);
    // chão: cada faixa do terreno tem a cor do cenário daquele trecho
    this.ground.material.color.set('#ffffff'); const col = this.ground.geometry.attributes.color, tmp = new THREE.Color();
    for (let r = 0; r <= 100; r++) { const s = -(cam.z + (r * 10 - 500)), q = k(clamp((s - t.seam + 25) / 50, 0, 1)); tmp.copy(t.A.gr).lerp(t.B.gr, q); col.setXYZ(r * 2, tmp.r, tmp.g, tmp.b); col.setXYZ(r * 2 + 1, tmp.r, tmp.g, tmp.b); }
    col.needsUpdate = true;
    // mar só no trecho de praia
    if (t.sea) { const lo = Math.max(t.sea[0], S - 700), hi = Math.min(t.sea[1], S + 700), on = hi > lo + 1; this.sea.visible = this.foam.visible = on; if (on) { this.sea.scale.z = this.foam.scale.z = (hi - lo) / 1400; this.sea.position.z = this.foam.position.z = -(lo + hi) / 2; } }
    if (S > t.seam + 140 && p >= 1) this.finishTransition();
  }
  finishTransition() {
    const t = this.tr; if (!t) return; this.tr = null;
    this.scn = t.to; this.cross = t.to.kind === 'city' || t.to.kind === 'town'; this.skyMat.visible = t.to.kind === 'city' || t.to.kind === 'bridge';
    this.sea.visible = this.foam.visible = t.to.kind === 'beach'; this.sea.scale.z = this.foam.scale.z = 1;
    this.road.material.map = this.roadFor(t.to); this.road.material.needsUpdate = true;
    this.resetGround(); this.night = null; this.setNight(t.nTo);
  }

  buildBlock(d) {
    const ks = this.scn, kc = this.cross; this.scn = d.sc; this.cross = d.sc.kind === 'city' || d.sc.kind === 'town';
    try { return this.buildBlockIn(d.i, d.a, d.b); } finally { this.scn = ks; this.cross = kc; }
  }
  buildBlockIn(i, a, b) {
    const kind = this.scn.kind;
    const B = { tex: new MB(true), flat: new MB(), decal: new MB(), glow: new MB(), pool: new MB(true), sign: new MB(true), lamps: new MB(), defs: [], stops: [], marks: [] };
    if (this.cross) {
      [1, -1].forEach(sg => { const c = this.ctx(B, sg, i); this.lots(c, a, b); if (kind === 'city') this.back(c, a, b); this.furniture(c, a, b); });
      this.crossing(B, crossC(i), i);
    } else natureBlock(B, kind, i, a, b);
    if (this.scn.route) STATIONS.forEach(st => { const m = Math.min(Math.max(st.m, a + 8), b - 8); if (st.m >= a && st.m < b) this.metro(B, m, st, i); });
    const g = new THREE.Group();
    const add = (mb, mat, name) => { if (mb.empty) return null; const m = new THREE.Mesh(mb.build(), mat); m.matrixAutoUpdate = false; m.castShadow = mat === this.mTex || mat === this.mFlat; m.receiveShadow = mat !== this.mGlow && mat !== this.mPool; g.add(m); if (name) g[name] = m; return m; };
    add(B.tex, this.mTex); add(B.flat, this.mFlat); add(B.decal, this.mDecal); add(B.glow, this.mGlow); add(B.sign, this.mSign); add(B.pool, this.mPool, 'pools');
    if (B.door) { const dm = new THREE.Mesh(B.door.geom.build(), this.mFlat); dm.position.y = 2.35; dm.userData.zc = B.door.z; g.add(dm); this.doorMesh = dm; this.setDoor(this.doorOpen || 0); }
    if (!B.lamps.empty) { const m = add(B.lamps, this.mLamp); g.sig = { mesh: m, defs: B.defs, i, key: '' }; }
    if (g.pools) g.pools.visible = this.night; g.pools && (g.pools.renderOrder = 2);
    g.stops = B.stops; g.marks = B.marks; this.scene.add(g); return g;
  }
  /** parada mais próxima (comércio, barraca, metrô) */
  stopNear(S, r = 7) { let best = null; this.blocks.forEach(g => (g.stops || []).forEach(p => { const d = Math.abs(p.s - S); if (d <= r && (!best || d < best.d)) best = Object.assign({ d }, p); })); return best; }
  marksList() { const r = []; this.blocks.forEach(g => (g.marks || []).forEach(m => r.push(m))); return r; }
  metro(B, s, st, bi) {
    const c = this.ctx(B, 1, bi), F = B.flat, BL = '#1d4fa3', WH = '#eef2fa';
    B.stops.push({ s, cat: 'metro', name: st.name, st }); B.marks.push({ s, name: st.name });
    // prédio da estação (recuado na calçada) com fachada de vidro, entrada escura e marquise azul
    c.bx(F, 0, 9, s - 7.5, s + 7.5, 0, 6.2, WH); c.bx(F, 0, 9.4, s - 7.8, s + 7.8, 6.2, 6.7, BL);
    [[-6.6, -2.6], [2.6, 6.6]].forEach(([a0, a1]) => { c.bx(F, -.06, 0, s + a0, s + a1, .7, 4.0, '#7fb6e8'); c.bx(F, -.1, -.06, s + a0 - .12, s + a1 + .12, .62, .72, BL); c.bx(F, -.1, -.06, s + a0 - .12, s + a1 + .12, 4.0, 4.1, BL); });
    c.bx(F, -.08, 0, s - 2.3, s + 2.3, 0, 3.7, '#0f1a33'); c.bx(F, -.12, -.08, s - 2.5, s - 2.3, 0, 3.9, '#ffd24a'); c.bx(F, -.12, -.08, s + 2.3, s + 2.5, 0, 3.9, '#ffd24a'); c.bx(F, -.12, -.08, s - 2.5, s + 2.5, 3.7, 3.9, '#ffd24a');
    c.bx(B.decal, -2.6, 0, s - 2.3, s + 2.3, .03, .03, '#ffd24a', { sides: false });                                          // piso tátil
    c.bx(F, -2.8, .5, s - 8, s + 8, 4.2, 4.5, BL); c.bx(F, -2.8, .5, s - 8, s + 8, 4.5, 4.55, '#ffffff');                       // marquise
    [-7.6, 7.6].forEach(o => c.bx(F, -2.7, -2.5, s + o - .1, s + o + .1, 0, 4.2, '#9fb3d9'));
    c.sign(s - 4.2, s + 4.2, -.14, 4.7, 6.1, 12);                                                                            // METRÔ na fachada
    [-1, 1].forEach(k => { const z = s + k * 2.8; c.bx(F, -1.9, -1.7, z - .04, z + .04, 0, 1.0, '#ffd24a'); });              // corrimões
    // totens altos com placa voltada para quem vem pela rua (vistos de longe)
    for (const d of [-34, 0]) {
      const ss = s + d, xx = c.X(-3.2); c.bx(F, -3.4, -3.0, ss - .2, ss + .2, 0, 8.4, BL);
      const u = signUV(12), y0 = 5.4, y1 = 8.2, w = 1.5, L = [xx, y1 + 1, -ss + 3];
      B.sign.quadO([xx - w, y0, -ss + .25], [xx + w, y0, -ss + .25], [xx + w, y1, -ss + .25], [xx - w, y1, -ss + .25], '#ffffff', L, [[u[0], u[1]], [u[2], u[1]], [u[2], u[3]], [u[0], u[3]]]);
      B.sign.quadO([xx + w, y0, -ss - .25], [xx - w, y0, -ss - .25], [xx - w, y1, -ss - .25], [xx + w, y1, -ss - .25], '#ffffff', [xx, y1 + 1, -ss - 3], [[u[0], u[1]], [u[2], u[1]], [u[2], u[3]], [u[0], u[3]]]);
    }
  }

  ctx(B, sgn, bi) {
    return {
      B, sgn, bi, X: d => sgn > 0 ? FR + d : FL - d,
      bx(mb, d0, d1, s0, s1, y0, y1, col, o) {
        const xa = this.X(d0), xb = this.X(d1), X0 = Math.min(xa, xb), X1 = Math.max(xa, xb), r = y1 - y0 > 7 ? .5 : .32;
        if (mb === B.tex && o && o.uv && y1 - y0 >= 3 && X1 - X0 > 3 * r && s1 - s0 > 3 * r && !o.sharp) { // cantos arredondados: duas caixas em cruz + coluna redonda em cada canto
          mb.box(X0 + r, y0, -s1, X1 - r, y1, -s0, col, Object.assign({}, o, { top: o.top || col }));
          mb.box(X0, y0, -(s1 - r), X1, y1, -(s0 + r), col, Object.assign({}, o, { top: o.top || col }));
          const top = o.top || col; [[X0 + r, -(s1 - r)], [X1 - r, -(s1 - r)], [X0 + r, -(s0 + r)], [X1 - r, -(s0 + r)]].forEach(([cx, cz]) => {
            B.flat.geom(new THREE.CylinderGeometry(r, r, y1 - y0, 10, 1), new THREE.Matrix4().makeTranslation(cx, (y0 + y1) / 2, cz), col);
            B.flat.geom(new THREE.CircleGeometry(r, 10).rotateX(-Math.PI / 2), new THREE.Matrix4().makeTranslation(cx, y1 + .002, cz), top);
          });
        } else mb.box(X0, y0, -s1, X1, y1, -s0, col, o);
        if (mb === B.tex && y1 - y0 > 6 && !(o && o.cornice === false)) { // prédios: cornija no topo e rodapé na base (menos "caixote")
          const F = B.flat, xc = this.X(d0 - .22), xd = this.X(d1 + .22);
          F.rbox(Math.min(xc, xd), y1 - .1, -(s1 + .22), Math.max(xc, xd), y1 + .4, -(s0 - .22), '#ebe6f0', .3);
          const xe = this.X(d0 - .12), xf = this.X(d1 + .12); F.rbox(Math.min(xe, xf), y0 - .05, -(s1 + .12), Math.max(xe, xf), y0 + .55, -(s0 - .12), '#d8d2de', .3);
        }
      },
      uv(seed) { return { tile: WIN_TILE, uo: Math.floor(rnd(seed) * 4) / 4, vo: Math.floor(rnd(seed + 1) * 4) / 4 }; },
      sign(sa, sb, d, y0, y1, k) {
        const u = signUV(k), P = (t, y) => [this.X(d), y, -(sgn > 0 ? sb - (sb - sa) * t : sa + (sb - sa) * t)];
        B.sign.quadO(P(0, y0), P(1, y0), P(1, y1), P(0, y1), '#ffffff', [this.X(d + 2), y0, -(sa + sb) / 2], [[u[0], u[1]], [u[2], u[1]], [u[2], u[3]], [u[0], u[3]]]);
      }
    };
  }

  lots(c, a, b) {
    const stn = this.scn.route && c.sgn > 0 ? STATIONS.find(st => st.m >= a && st.m < b) : null;
    if (stn) { // a estação ocupa o terreno: os lotes ficam antes e depois dela
      const m = Math.min(Math.max(stn.m, a + 8), b - 8);
      if (c.bi === 0) { this.lotsSeg(c, a, Math.min(HOME0, m - 9)); if (m - 9 > HOME1) this.lotsSeg(c, HOME1, m - 9); } else this.lotsSeg(c, a, m - 9);
      if (c.bi === 0 && HOME0 < m - 9) this.home(c, HOME0, HOME1);
      this.lotsSeg(c, m + 9, b); return;
    }
    const sp = this.scn.special;
    if (sp && c.sgn > 0 && c.bi === sp.block + (this.spShift || 0)) { this[sp.type](c, a, a + sp.len); c.B.marks.push({ s: a + sp.len / 2, name: this.scn.name }); this.lotsSeg(c, a + sp.len, b); } else if (this.scn.route && c.bi === 0 && c.sgn > 0) { this.lotsSeg(c, a, HOME0); this.home(c, HOME0, HOME1); this.lotsSeg(c, HOME1, b); } else this.lotsSeg(c, a, b);
  }
  lotsSeg(c, a, b) {
    const { sgn, bi } = c, seedB = bi * 101 + (sgn > 0 ? 1 : 2);
    const plan = []; let s = a, k = 0;
    while (s < b - 1) {
      let r = rnd2(seedB, k++); let type, len; const town = this.scn.kind === 'town';
      const st = this.scn.route ? styleAt((a + b) / 2) : this.scn.style; if (st) r = remap(st, r);
      if (town) r = r < .6 ? r * .56 : r < .84 ? .56 + (r - .6) * .8 : ((r - .84) / .16 < .3 ? .78 : (r - .84) / .16 < .7 ? .88 : .92);
      if (this.scn.route && sgn > 0 && s <= ROUTE.viaM && s + 44 >= ROUTE.viaM && !plan.some(p => p.type === 'mall')) { type = 'mall'; len = 44; }
      else if (r < .34) { type = 'house'; len = 13 + rnd2(seedB, k * 3) * 6; }
      else if (r < .56) { type = 'apt'; len = 15 + rnd2(seedB, k * 3) * 9; }
      else if (r < .76) { type = 'shop'; len = 10 + rnd2(seedB, k * 3) * 6; }
      else if (r < .81) { type = 'school'; len = 32; }
      else if (r < .85) { type = 'hospital'; len = 26; }
      else if (r < .91) { type = 'market'; len = 34; }
      else if (r < .94) { type = 'church'; len = 22; }
      else { type = 'house'; len = 14; }
      if (s + len > b - 9) len = b - s;
      if (len < 9) { if (plan.length) { plan[plan.length - 1].s1 = b; } break; }
      plan.push({ type, s0: s, s1: s + len, seed: seedB * 17 + k }); s += len;
    }
    if (plan.length) plan[plan.length - 1].s1 = b;
    plan.forEach(L => this[L.type](c, L.s0, L.s1, L.seed));
  }

  house(c, s0, s1, seed) {
    const B = c.B, len = s1 - s0, w = snap(len - 3), sm = (s0 + s1) / 2, a = sm - w / 2, bb = sm + w / 2;
    const fl = rnd(seed) > .5 ? 2 : 1, h = fl * 3.2, d0 = 5.2, d1 = d0 + snap(8);
    const wc = WALLS[Math.floor(rnd(seed + 2) * WALLS.length)], rc = ROOFS[Math.floor(rnd(seed + 3) * ROOFS.length)], mc = WALLS[Math.floor(rnd(seed + 4) * WALLS.length)];
    c.bx(B.flat, 0, .28, s0 + .1, s1 - .1, 0, 1.75, mc);
    c.bx(B.flat, 0, d1 + 2.5, s0 + .1, s0 + .38, 0, 1.75, mc); c.bx(B.flat, 0, d1 + 2.5, s1 - .38, s1 - .1, 0, 1.75, mc); c.bx(B.flat, d1 + 2.2, d1 + 2.5, s0 + .1, s1 - .1, 0, 1.75, mc);
    c.bx(B.flat, -.03, .3, sm - 1.3, sm + 1.3, 0, 1.55, '#7d6a94'); c.bx(B.flat, -.04, .3, sm - 1.35, sm - 1.2, 0, 1.75, '#9c8fb0'); c.bx(B.flat, -.04, .3, sm + 1.2, sm + 1.35, 0, 1.75, '#9c8fb0');
    c.bx(B.tex, d0, d1, a, bb, 0, h, wc, { uv: c.uv(seed), top: wc });
    c.bx(B.flat, d0 - .5, d0, sm + 1.6, sm + 2.8, 0, 2.2, '#8a6a9a'); // porta
    const xa = c.X(d0 - .15), xb = c.X(d1 + .15);
    B.flat.gableX(Math.min(xa, xb), Math.max(xa, xb), -(bb + .2), -(a - .2), h, 2 + rnd(seed + 5) * .8, rc, wc);
    // jardim: arbusto
    B.flat.ball(c.X(2.2), .5, -(a + 1), .7, LEAF[1], .55, .7, 1); B.flat.ball(c.X(2.4), .45, -(bb - 1.2), .6, LEAF[2], .5, .6, 1);
  }
  apt(c, s0, s1, seed) {
    const B = c.B, w = snap(s1 - s0 - 1.5), sm = (s0 + s1) / 2, a = sm - w / 2, bb = sm + w / 2, fl = 4 + Math.floor(rnd(seed) * 7), h = fl * 3.2, d0 = 1.2, d1 = d0 + snap(12 + rnd(seed + 1) * 4);
    const wc = WALLS[Math.floor(rnd(seed + 2) * WALLS.length)];
    c.bx(B.tex, d0, d1, a, bb, 0, h, wc, { uv: c.uv(seed), top: '#c9c1d3' });
    this.glassFront(c, d0, sm - 3, sm + 3, 0, 2.7); c.bx(B.flat, d0 - 1.4, d0, sm - 3.4, sm + 3.4, 2.75, 2.92, '#cfc8da'); c.bx(B.flat, d0 - .06, d0, a + 1.2, sm - 3.3, 0, 2.3, '#c3bdd0'); c.bx(B.flat, d0 - .06, d0, sm + 3.3, bb - 1.2, 0, 2.3, '#c3bdd0'); c.bx(B.flat, d0 - .1, d0 - .06, a + 1.4, sm - 3.5, .2, .35, '#e9e4f0'); c.bx(B.flat, d0 - .1, d0 - .06, sm + 3.5, bb - 1.4, .2, .35, '#e9e4f0');
    c.bx(B.flat, d0 + 2, d0 + 6, sm - 2, sm + 2, h, h + 2.6, '#cfc8da');
    B.flat.geom(new THREE.CylinderGeometry(1.1, 1.1, 2, 8), new THREE.Matrix4().makeTranslation(c.X(d1 - 3), h + 1, -(sm + 3)), '#b9b2c2');
    c.bx(B.flat, 0, d1 + 2, s0 + .15, s0 + .3, 0, 1.2, '#cfc8da'); // faixa de muro lateral baixa evita vazio
  }
  shop(c, s0, s1, seed) {
    const B = c.B, w = snap(s1 - s0 - .6), sm = (s0 + s1) / 2, a = sm - w / 2, bb = sm + w / 2, fl = 2 + Math.floor(rnd(seed) * 2), h = fl * 3.2, d0 = .3, d1 = d0 + snap(10 + rnd(seed + 1) * 5);
    const wc = WALLS[Math.floor(rnd(seed + 2) * WALLS.length)], aw = AWN[Math.floor(rnd(seed + 3) * AWN.length)];
    c.bx(B.tex, d0, d1, a, bb, 0, h, wc, { uv: c.uv(seed), top: '#bdb6c8' });
    this.glassFront(c, d0, a + .5, bb - .5, .25, 2.5); c.bx(B.flat, -.9, d0, a + .2, bb - .2, 2.7, 3.0, aw);
    const SK = [3, 4, 5, 6, 7, 10, 11], sk = SK[Math.floor(rnd(seed + 4) * SK.length)], CAT = { 3: 'farmacia', 4: 'lanche', 5: 'roupas', 6: 'lanche', 7: 'lanche', 10: 'bike', 11: 'suco' }, NM = { 3: 'Farmácia', 4: 'Padaria', 5: 'Loja de roupas', 6: 'Café', 7: 'Lanchonete', 10: 'Bike Shop', 11: 'Casa de sucos' };
    c.sign(a + 1, bb - 1, d0 - .05, 3.3, Math.min(4.7, 3.3 + (bb - a - 2) * .26), sk); if (c.sgn > 0) B.stops.push({ s: sm, cat: CAT[sk], name: NM[sk] });
    if (rnd(seed + 6) > .6) c.bx(B.flat, d0 + 3, d0 + 5, sm - 1.5, sm + 1.5, h, h + 1.6, '#cfc8da');
  }
  school(c, s0, s1, seed) {
    const B = c.B, sm = (s0 + s1) / 2, a = s0 + 2, bb = s1 - 2, d0 = 4, d1 = d0 + 9.6;
    c.bx(B.flat, 0, .25, s0 + .1, s1 - .1, 0, 1.3, '#9ad6b0'); c.bx(B.flat, -.03, .28, sm - 1.6, sm + 1.6, 0, 1.2, '#f4a6c8');
    c.bx(B.flat, 0, d1 + 2, s0 + .1, s0 + .35, 0, 1.3, '#9ad6b0'); c.bx(B.flat, 0, d1 + 2, s1 - .35, s1 - .1, 0, 1.3, '#9ad6b0'); c.bx(B.flat, d1 + 1.8, d1 + 2, s0 + .1, s1 - .1, 0, 1.3, '#9ad6b0');
    c.bx(B.decal, .3, d0, s0 + .4, s1 - .4, .014, .014, '#a8d99b', { sides: false });
    c.bx(B.tex, d0, d1, a, bb, 0, 6.4, '#ffe6a0', { uv: c.uv(seed), top: '#e9a8b8' });
    c.sign(sm - 3, sm + 3, d0 - .05, 5.0, 6.2, 0); c.bx(B.flat, d0 - .5, d0, sm - 1, sm + 1, 0, 2.3, '#8a6a9a');
    B.flat.tube([c.X(2), 0, -(a + 1)], [c.X(2), 7, -(a + 1)], .06, '#d0cdd8'); c.bx(B.flat, 1.4, 2, a + .2, a + 2.3, 5.2, 6.7, '#ec7fbf', { sides: true });
  }
  hospital(c, s0, s1, seed) {
    const B = c.B, sm = (s0 + s1) / 2, a = s0 + 1.5, bb = s1 - 1.5, d0 = 1, d1 = d0 + snap(16), h = 6 * 3.2;
    c.bx(B.tex, d0, d1, a, bb, 0, h, '#f4f7ff', { uv: c.uv(seed), top: '#c9c1d3' });
    c.bx(B.flat, d0 - .07, d0, sm - .5, sm + .5, 13.8, 17, '#e5484d'); c.bx(B.flat, d0 - .07, d0, sm - 1.7, sm + 1.7, 14.9, 15.9, '#e5484d');
    c.sign(sm - 4, sm + 4, d0 - .05, 3.3, 5.6, 1); c.bx(B.flat, d0 - 2.5, d0, sm - 3, sm + 3, 3.0, 3.3, '#7ac0f0');
    c.bx(B.flat, d0 + 3, d0 + 8, sm - 2.5, sm + 2.5, h, h + 3, '#cfc8da'); c.bx(B.flat, d0 + 3, d0 + 5, sm + 4, sm + 8, h, h + 1.5, '#cfc8da');
  }
  market(c, s0, s1, seed) {
    const B = c.B, sm = (s0 + s1) / 2, a = s0 + 1, bb = s1 - 1, d0 = 13, d1 = d0 + 12.8;
    c.bx(B.decal, .2, 12.5, s0 + .3, s1 - .3, .013, .013, '#6c6877', { sides: false });
    c.bx(B.tex, d0, d1, snap2(a, bb).a, snap2(a, bb).b, 0, 6.4, '#fff3d6', { uv: c.uv(seed), top: '#bdb6c8' });
    this.glassFront(c, d0, a + 1, bb - 1, .3, 2.8); c.sign(sm - 5, sm + 5, d0 - .05, 3.4, 5.9, 2); if (c.sgn > 0) B.stops.push({ s: sm, cat: 'mercado', name: 'Mercado' });
    const n = Math.floor((s1 - s0 - 3) / 5.8), car = c.sgn > 0 ? Math.PI : 0;
    for (let k = 0; k < n; k++) { const ss = s0 + 2.5 + k * 5.8 + 2.2, cx = c.X(2.6); B.flat.at(cx, 0, -ss, car); buildCar(B.flat, B.flat, Math.floor(rnd(seed + k * 3) * 3), CAR_COLORS[Math.floor(rnd(seed + k * 7) * CAR_COLORS.length)]); }
    B.flat.at(0, 0, 0, 0);
    for (let k = 0; k <= n; k++) c.bx(B.decal, 5.0, 5.3, s0 + 2.5 + k * 5.8 - .06, s0 + 2.5 + k * 5.8 + .06, .02, .02, '#f5f3f8', { sides: false });
  }
  /** casa da Lary: início da rota, com garagem e portão animado */
  home(c, s0, s1) {
    const B = c.B, F = B.flat, g0 = DOOR_S - DOOR_W / 2, g1 = DOOR_S + DOOR_W / 2, wc = '#ffe3ef', mc = '#d9ecff';
    c.bx(F, 0, .28, s0 + .1, g0 - .3, 0, 1.75, mc); c.bx(F, 0, .28, g1 + .3, s1 - .1, 0, 1.75, mc);
    c.bx(F, 0, .3, g0 - .3, g0, 0, 2.7, '#9c8fb0'); c.bx(F, 0, .3, g1, g1 + .3, 0, 2.7, '#9c8fb0'); c.bx(F, 0, .3, g0, g1, 2.35, 2.7, '#9c8fb0');
    c.bx(F, 0, 20, s0 + .1, s0 + .38, 0, 1.75, mc); c.bx(F, 0, 20, s1 - .38, s1 - .1, 0, 1.75, mc); c.bx(F, 19.7, 20, s0 + .1, s1 - .1, 0, 1.75, mc);
    c.bx(F, .28, 6.6, g0 - .3, g0, 0, 2.7, '#e9e4f0'); c.bx(F, .28, 6.6, g1, g1 + .3, 0, 2.7, '#e9e4f0'); c.bx(F, 0, 6.6, g0 - .3, g1 + .3, 2.7, 2.95, '#cfc8da');
    c.bx(B.decal, .28, 6.6, g0, g1, .015, .015, '#8a8494', { sides: false });
    c.bx(B.decal, .3, 6.5, s0 + .4, g0 - .4, .014, .014, '#a8d99b', { sides: false }); c.bx(B.decal, .3, 6.5, g1 + .4, s1 - .4, .014, .014, '#a8d99b', { sides: false });
    // ---- decoração interna da garagem ----
    const L0 = g0 + .02, L1 = g1 - .02, wood = '#c9a47c', dark = '#5d5868';
    c.bx(B.decal, 1.2, 6.5, g0 + .3, g1 - .3, .02, .02, '#c9b2f2', { sides: false });                                   // tapete lilás
    c.bx(F, 2.2, 5.6, L0, L0 + .42, 1.15, 1.22, wood); c.bx(F, 2.2, 5.6, L0, L0 + .42, 1.75, 1.82, wood); c.bx(F, 2.2, 2.3, L0, L0 + .42, 0, 1.82, wood); c.bx(F, 5.5, 5.6, L0, L0 + .42, 0, 1.82, wood); // estante
    [['#ec7fbf', 2.5], ['#7ac0f0', 3.2], ['#ffcf5a', 4.0], ['#8fd6a6', 4.7]].forEach(([col, d]) => { c.bx(F, d, d + .55, L0 + .04, L0 + .38, 1.22, 1.62, col); c.bx(F, d + .05, d + .5, L0 + .04, L0 + .36, 1.82, 2.1, col === '#ec7fbf' ? '#b79cff' : '#ec7fbf'); });
    c.bx(F, 2.4, 3.0, L0, L0 + .5, 0, .6, '#7ac0f0'); c.bx(F, 3.1, 3.7, L0, L0 + .5, 0, .4, '#ffcf5a');                       // caixas no chão
    c.bx(F, 5.45, 5.95, L1 - .2, L1, 0, .9, '#a98462'); c.bx(F, 5.2, 6.2, L1 - .5, L1, .9, 1.0, wood);                          // bancada (lado direito)
    c.bx(F, 2.0, 6.5, L1 - .02, L1, 1.3, 2.3, '#e9d9b8');                                                                      // painel de ferramentas
    [[2.6, 1.9], [3.2, 2.0], [3.8, 1.85], [4.4, 2.0], [5.0, 1.9]].forEach(([d, y], k) => { c.bx(F, d, d + .12, L1 - .1, L1 - .02, y - .3, y + .1, ['#ec7fbf', '#7ac0f0', '#ffcf5a', '#8fd6a6', '#b79cff'][k]); });
    F.tube([c.X(4.6), 0, -(L1 - .25)], [c.X(5.2), 1.15, -(L1 - .05)], .03, '#f06aac', .03, 5);                                 // bomba de ar encostada
    c.bx(F, 6.45, 6.6, g0 + .3, g1 - .3, 1.0, 2.1, '#fff7e8'); c.bx(F, 6.4, 6.46, g0 + .4, g1 - .4, 1.2, 1.9, '#ffd1e6');       // quadro/pôster no fundo
    F.ball(c.X(6.2), 1.0, -(g1 - .5), .22, '#6fb98a', .3, .22, 1); F.tube([c.X(6.2), 0, -(g1 - .5)], [c.X(6.2), .55, -(g1 - .5)], .13, '#d98d78', .15, 7); // vaso de planta
    [[3.9, '#ffffff'], [4.1, '#ff8fc6']].forEach(([d, col]) => { F.tube([c.X(d), 1.9, -L0 - .1], [c.X(d), 1.6, -L0 - .1], .02, '#5d5868', .02, 4); F.ball(c.X(d), 1.52, -L0 - .12, .13, col, .09, .13, 1); }); // capacetes no gancho
    // faixas de alerta na entrada, faixas coloridas nas paredes e luminoso
    for (let k = 0; k < 6; k++) c.bx(B.decal, .3, 1.0, g0 + .05 + k * .55, g0 + .05 + k * .55 + .27, .022, .022, k % 2 ? '#3b3744' : '#ffd27a', { sides: false });
    c.bx(F, .3, 6.5, L0, L0 + .03, .9, 1.12, '#ec7fbf'); c.bx(F, .3, 6.5, L1 - .03, L1, .9, 1.12, '#7ac0f0');
    B.glow.box(c.X(6.5), 2.2, -(g0 + .7), c.X(6.4), 2.5, -(g1 - .7), '#ff8fd0');                                               // luminoso rosa
    c.bx(F, 6.38, 6.46, (g0 + g1) / 2 - .3, (g0 + g1) / 2 + .3, 2.55, 2.85, '#fff'); c.bx(F, 6.34, 6.38, (g0 + g1) / 2 - .02, (g0 + g1) / 2 + .02, 2.62, 2.8, '#5d5868'); // relógio
    c.bx(F, 5.55, 5.9, L1 - .5, L1 - .12, 1.0, 1.2, '#e5484d'); c.bx(F, 5.62, 5.82, L1 - .38, L1 - .24, 1.2, 1.27, '#3b3744');   // caixa de ferramentas
    for (let k = 0; k < 3; k++) F.tube([c.X(1.1), k * .22, -(L0 + .55)], [c.X(1.1), k * .22 + .2, -(L0 + .55)], .3, '#3a3642', .3, 12);   // pneus empilhados
    F.ball(c.X(1.9), .3, -(L0 + .5), .3, '#ffd27a', .3, .3, 1);                                                                 // bola
    c.bx(F, .55, 1.25, L1 - .72, L1 - .1, 0, 1.15, '#cfe8ff'); c.bx(F, .5, .56, L1 - .3, L1 - .24, .6, .95, '#8c8aa0');           // frigobar
    F.tube([c.X(.9), 0, -(L0 + .45)], [c.X(.9), .6, -(L0 + .45)], .2, '#7a7488', .24, 10);                                      // lixeira
    for (let k = 0; k < 8; k++) { const zz = g0 + .25 + k * (DOOR_W - .5) / 7, y = 2.52 - .08 * Math.sin(k * 1.7); for (const d of [2.2, 4.6]) B.glow.box(c.X(d) - .05, y, -zz - .05, c.X(d) + .05, y + .1, -zz + .05, ['#ffd27a', '#ff8fd0', '#8fd6ff', '#b79cff'][k % 4]); } // luzinhas
    B.glow.box(c.X(3.2) - .5, 2.55, -(g0 + g1) / 2 - .06, c.X(3.2) + .5, 2.62, -(g0 + g1) / 2 + .06, '#ffffff');                // lâmpada de teto
    B.pool.quad([c.X(3.2) - 2.2, .03, -(g0 + g1) / 2 + 2.2], [c.X(3.2) + 2.2, .03, -(g0 + g1) / 2 + 2.2], [c.X(3.2) + 2.2, .03, -(g0 + g1) / 2 - 2.2], [c.X(3.2) - 2.2, .03, -(g0 + g1) / 2 - 2.2], '#fff', [[0, 0], [1, 0], [1, 1], [0, 1]]);
    c.bx(B.tex, 6.6, 6.6 + 9.6, s0 + 1.6, s1 - 1.6, 0, 6.4, wc, { uv: c.uv(777), top: wc });
    const x0 = c.X(6.45), x1 = c.X(6.6 + 9.75); F.gableX(Math.min(x0, x1), Math.max(x0, x1), -(s1 - 1.4), -(s0 + 1.4), 6.4, 2.6, '#d98d78', wc);
    c.bx(F, 6.1, 6.6, 7.5, 9.1, 0, 2.2, '#8a6a9a'); // porta da casa
    F.ball(c.X(2), .55, -(s1 - 1.2), .8, LEAF[1], .6, .8, 1); F.ball(c.X(2.4), .5, -(s0 + 1.2), .7, LEAF[2], .55, .7, 1); F.ball(c.X(1.4), .35, -(s1 - 3.2), .45, '#f6b6d2', .35, .45, 1);
    // portão (ripas) com pivô no topo
    const D = new MB(), n = 8, hh = 2.3 / n; for (let k = 0; k < n; k++) c.bx(D, .02, .16, g0, g1, -(k + 1) * hh, -k * hh - .02, k % 2 ? '#c4b3e6' : '#d3c5ef');
    B.door = { geom: D, x: c.X(.1), z: -(g0 + g1) / 2 };
  }
  mall(c, s0, s1, seed) {
    const B = c.B, sm = (s0 + s1) / 2, a = s0 + 1, bb = s1 - 1, d0 = 14, d1 = d0 + 12.8;
    c.bx(B.decal, .2, 13.5, s0 + .3, s1 - .3, .013, .013, '#6c6877', { sides: false });
    const w = snap2(a, bb); c.bx(B.tex, d0, d1, w.a, w.b, 0, 12.8, '#ffe3ef', { uv: c.uv(seed), top: '#bdb6c8' });
    this.glassFront(c, d0, a + 2, bb - 2, .3, 3.2); c.sign(sm - 8, sm + 8, d0 - .05, 7, 11, 8); if (c.sgn > 0) B.stops.push({ s: sm, cat: 'shopping', name: 'Shopping' });
    const n = Math.floor((s1 - s0 - 3) / 5.8), car = c.sgn > 0 ? Math.PI : 0;
    for (let k = 0; k < n; k++) { const ss = s0 + 2.5 + k * 5.8 + 2.2; B.flat.at(c.X(2.6), 0, -ss, car); buildCar(B.flat, B.flat, Math.floor(rnd(seed + k * 3) * 3), CAR_COLORS[Math.floor(rnd(seed + k * 7) * CAR_COLORS.length)]); }
    B.flat.at(0, 0, 0, 0);
  }
  masp(c, s0, s1) {
    const B = c.B, F = B.flat, RED = '#d8352f', sm = (s0 + s1) / 2;
    c.bx(B.decal, .3, 40, s0, s1, .013, .013, '#e3dde8', { sides: false });
    [s0 + 6, s1 - 6].forEach(sp => { [10, 31].forEach(d => c.bx(F, d, d + 1.6, sp - .9, sp + .9, 0, 12.5, RED)); c.bx(F, 9.4, 33, sp - 1, sp + 1, 12.5, 14.3, RED); });
    c.bx(B.tex, 11.5, 29.5, s0 + 8, s1 - 8, 4, 12.5, '#d6e6ee', { uv: c.uv(9001), top: '#cfc8da' }); c.bx(F, 11.2, 29.8, s0 + 8, s1 - 8, 12.5, 12.7, '#9b94a8');
    c.bx(F, 11.2, 29.8, s0 + 8, s1 - 8, 3.75, 4, '#9b94a8'); c.sign(sm - 7, sm + 7, 9.35, 12.45, 14.2, 9); this.beacon(c, sm, 4);
  }
  se(c, s0, s1) {
    const B = c.B, F = B.flat, G = '#d8d4cc', sm = (s0 + s1) / 2, cu = '#7fb59a';
    c.bx(B.decal, .3, 10, s0, s1, .013, .013, '#d9d3df', { sides: false }); c.bx(F, 1, 8, s0 + 6, s1 - 6, 0, .6, '#cfc8c0');
    c.bx(B.tex, 8, 40, s0 + 8, s1 - 8, 0, 22.4, G, { uv: c.uv(9002), top: '#8c97a3' });
    [s0 + 3, s1 - 9].forEach((a, k) => { c.bx(B.tex, 8, 15, a + 3, a + 9.4, 0, 41.6, G, { uv: c.uv(9003 + k), top: G }); const x0 = c.X(8), x1 = c.X(15); F.pyramid(Math.min(x0, x1), Math.max(x0, x1), -(a + 9.4), -(a + 3), 41.6, 12, '#8c97a3'); });
    const xm = c.X(26); F.ball(xm, 22.4, -sm, 9, cu, 7.5, 9, 1); c.bx(F, 7.95, 8, sm - 3, sm + 3, 0, 5, '#4a4553'); c.sign(sm - 7, sm + 7, 7.9, 5.6, 8.4, 13); this.beacon(c, sm, 4);
  }
  teatro(c, s0, s1) {
    const B = c.B, F = B.flat, W = '#efe3cf', sm = (s0 + s1) / 2;
    c.bx(B.decal, .3, 10, s0, s1, .013, .013, '#d9d3df', { sides: false });
    c.bx(B.tex, 8, 30, s0 + 3, s1 - 3, 0, 19.2, W, { uv: c.uv(9010), top: '#b9a58a' });
    for (let k = 0; k < 6; k++) F.tube([c.X(6.5), 0, -(s0 + 6 + k * (s1 - s0 - 12) / 5)], [c.X(6.5), 8.5, -(s0 + 6 + k * (s1 - s0 - 12) / 5)], .45, '#f6efe2', .45, 8);
    c.bx(F, 6, 8, s0 + 4.5, s1 - 4.5, 8.5, 9.2, '#f6efe2'); const xm = c.X(19); F.ball(xm, 19.2, -sm, 7, '#7fb59a', 5.5, 7, 1); F.ball(xm, 24.5, -sm, 1.3, '#d9a85b', 1.6, 1.3, 1);
    [s0 + 6, s1 - 6].forEach(a => F.ball(c.X(10), 19.2, -a, 2.2, '#7fb59a', 2, 2.2, 1)); c.sign(sm - 7, sm + 7, 5.9, 9.6, 12.4, 14); this.beacon(c, sm, 4);
  }
  /** vitrine: painéis de vidro claros com divisórias, reflexo e porta (em vez de uma placa lisa) */
  glassFront(c, d0, a, bb, y0, y1) {
    const F = c.B.flat, n = Math.max(1, Math.round((bb - a) / 2.3)), w = (bb - a) / n, dk = Math.floor(n / 2);
    c.bx(F, d0 - .07, d0, a - .05, bb + .05, y0 - .05, y0 + .15, '#e9e4f0'); c.bx(F, d0 - .07, d0, a - .05, bb + .05, y1 - .14, y1, '#e9e4f0');
    for (let k = 0; k < n; k++) {
      const p0 = a + k * w, p1 = p0 + w;
      c.bx(F, d0 - .08, d0 - .03, p0 + .04, p1 - .04, y0 + .15, y1 - .14, k === dk ? '#34425e' : '#9ccdea');
      if (k !== dk) { c.bx(F, d0 - .1, d0 - .08, p0 + .22, p0 + .5, y0 + .5, y1 - .5, '#d4ecf8'); c.bx(F, d0 - .1, d0 - .08, p0 + .6, p0 + .68, y0 + .5, y1 - .5, '#d4ecf8'); }
      else { c.bx(F, d0 - .12, d0 - .08, p0 + .1, p0 + .14, y0 + .15, y1 - .5, '#e9e4f0'); c.bx(F, d0 - .12, d0 - .08, p1 - .14, p1 - .1, y0 + .15, y1 - .5, '#e9e4f0'); c.bx(F, d0 - .13, d0 - .09, p0 + w / 2 - .04, p0 + w / 2 + .04, y0 + .9, y0 + 1.3, '#ffd24a'); }
      c.bx(F, d0 - .12, d0 - .03, p0 - .035, p0 + .035, y0, y1, '#f6f3fa');
    }
    c.bx(F, d0 - .12, d0 - .03, bb - .035, bb + .035, y0, y1, '#f6f3fa');
  }
  /** coluna de luz dourada para achar o ponto turístico de longe */
  beacon(c, s, d) { const x = c.X(d); c.B.glow.box(x - .3, 0, -s - .3, x + .3, 70, -s + .3, '#ffe9a0'); c.B.glow.box(x - 1.2, 70, -s - 1.2, x + 1.2, 72.4, -s + 1.2, '#ffd35a'); }
  church(c, s0, s1, seed) {
    const B = c.B, sm = (s0 + s1) / 2, w = snap(s1 - s0 - 3.5), a = sm - w / 2, bb = sm + w / 2, d0 = 7.5, d1 = d0 + snap(13);
    c.bx(B.flat, 0, .25, s0 + .1, s1 - .1, 0, 1.2, '#e9e4f0');
    c.bx(B.tex, d0, d1, a, bb, 0, 9.6, '#fff0e0', { uv: c.uv(seed), top: '#fff0e0' });
    const xa = c.X(d0), xb = c.X(d1); B.flat.gableX(Math.min(xa, xb), Math.max(xa, xb), -(bb + .2), -(a - .2), 9.6, 3.4, '#a89cc0', '#fff0e0');
    c.bx(B.tex, 1, 7.4, sm - 3.2, sm + 3.2, 0, 22.4, '#fff0e0', { uv: c.uv(seed + 9), top: '#fff0e0' });
    const x0 = c.X(1), x1 = c.X(7.4); B.flat.pyramid(Math.min(x0, x1) - .2, Math.max(x0, x1) + .2, -(sm + 3.4), -(sm - 3.4), 22.4, 5.5, '#a89cc0');
    c.bx(B.flat, 3.85, 4.55, sm - .1, sm + .1, 27.9, 30.2, '#d0cdd8'); c.bx(B.flat, 3.85, 4.55, sm - .7, sm + .7, 29.1, 29.3, '#d0cdd8');
    c.bx(B.flat, .94, 1, sm - 1.2, sm + 1.2, 0, 3, '#8a6a9a');
  }

  /** fundo: prédios altos (skyline) bem atrás dos lotes */
  back(c, a, b) {
    const B = c.B; let s = a + rnd2(c.bi, c.sgn) * 6, k = 0;
    while (s < b - 10) {
      const w = snap(14 + rnd2(c.bi * 3 + c.sgn, k) * 12), e = Math.min(s + w, b - .5); if (e - s < 10) break;
      const fl = 6 + Math.floor(rnd2(c.bi * 7 + c.sgn, k + 40) * 14), d0 = 28 + rnd2(c.bi, k + 9) * 4;
      const ww = snap(e - s - 1); c.bx(B.tex, d0, d0 + snap(14), s + .5, s + .5 + ww, 0, fl * 3.2, COOL[Math.floor(rnd2(c.bi + k, 3) * COOL.length)], { uv: c.uv(c.bi * 50 + k), top: '#bdb6c8' });
      s = e + 1.5 + rnd2(c.bi, k + 4) * 3; k++;
    }
  }

  furniture(c, a, b) {
    const B = c.B, sg = c.sgn, tx = sg > 0 ? 4.0 : -5.9, lampX = sg > 0 ? 6.9 : -8.9, bulb = sg > 0 ? 3.9 : -5.9;
    const lamps = []; for (let s = a + 4 + rnd2(c.bi, sg) * 8; s < b - 2; s += 30) lamps.push(s);
    lamps.forEach(s => {
      B.flat.tube([lampX, 0, -s], [lampX, 6.4, -s], .075, '#5d5868', .05, 6); B.flat.tube([lampX, 6.4, -s], [bulb, 6.6, -s], .035, '#5d5868', .035, 5);
      B.glow.box(bulb - .3, 6.4, -s - .15, bulb + .3, 6.55, -s + .15, '#ffffff');
      const r = 3.2; B.pool.quad([bulb - r, .03, -s + r], [bulb + r, .03, -s + r], [bulb + r, .03, -s - r], [bulb - r, .03, -s - r], '#fff', [[0, 0], [1, 0], [1, 1], [0, 1]]);
    });
    if (sg > 0) for (let s = a + 22 + rnd2(c.bi, 17) * 20, k = 0; s < b - 14; s += 55 + rnd2(c.bi, 18 + k++) * 40) {
      if (lamps.some(l => Math.abs(l - s) < 5)) continue; const cat = rnd2(c.bi, 30 + k) > .5 ? 'suco' : 'lanche', aw = AWN[Math.floor(rnd2(c.bi, 40 + k) * AWN.length)];
      c.bx(B.flat, -1.4, -.2, s - 1.2, s + 1.2, 0, 1.1, '#f1ece4'); c.bx(B.flat, -1.4, -.2, s - 1.2, s + 1.2, 1.1, 1.18, '#bda98c'); c.bx(B.flat, -1.5, -.15, s - 1.35, s + 1.35, 2.35, 2.55, aw);
      B.flat.tube([c.X(-1.35), 0, -(s - 1.15)], [c.X(-1.35), 2.35, -(s - 1.15)], .04, '#8f8a98', .04, 5); B.flat.tube([c.X(-1.35), 0, -(s + 1.15)], [c.X(-1.35), 2.35, -(s + 1.15)], .04, '#8f8a98', .04, 5);
      c.sign(s - .9, s + .9, -1.42, 1.3, 2.0, cat === 'suco' ? 11 : 7); B.stops.push({ s, cat, name: cat === 'suco' ? 'Barraca de sucos' : 'Barraca de lanches' });
    }
    for (let s = a + 3 + rnd2(c.bi, sg + 3) * 6, k = 0; s < b - 1; s += 14 + rnd2(c.bi, k++ + sg * 9) * 6) {
      if (lamps.some(l => Math.abs(l - s) < 3.5)) continue;
      const h = 4.2 + rnd2(c.bi * 5 + sg, k) * 1.8, ci = Math.floor(rnd2(c.bi + k, 8) * LEAF.length), pink = rnd2(c.bi + k, 2) > .94;
      B.flat.tube([tx, 0, -s], [tx, h * .6, -s], .16, '#8a6a58', .11, 6);
      const lc = pink ? '#f6b6d2' : LEAF[ci];
      B.flat.ball(tx, h * .6 + 1.1, -s, 1.4, lc, 1.5, 1.4, 1); B.flat.ball(tx + .5, h * .6 + .5, -s + .7, .95, pink ? '#f9c9de' : LEAF[(ci + 1) % LEAF.length], .9, .95, 1);
    }
  }

  signals(B, c) {
    const F = B.flat, L = B.lamps, defs = B.defs;
    const lamp = (kind, k, x0, y0, z0, x1, y1, z1) => { const a = L.p.length / 3; L.box(x0, y0, z0, x1, y1, z1, '#ffffff'); defs.push({ kind, k, a, b: L.p.length / 3 }); };
    const head = (x, s, face, kind, y) => {
      const z = -s, w = kind === 'car' ? .2 : .14, hh = kind === 'car' ? .55 : .36, r = kind === 'car' ? .11 : .075;
      F.box(x - w, y - hh, z - .14, x + w, y + hh, z + .14, '#2b2733'); F.tube([x, 0, z - face * .22], [x, y + hh + .2, z - face * .22], .09, '#4a4553', .07, 6);
      [['r', 1], ['y', 0], ['g', -1]].forEach(([k, o]) => lamp('car', k, x - r, y + o * hh * .62 - r, z + face * .15 - .02, x + r, y + o * hh * .62 + r, z + face * .15 + .02));
    };
    head(3.8, c + 9.4, 1, 'car', 4.3); head(3.8, c + 9.4, 1, 'bike', 2.4); head(-5.9, c - 9.4, -1, 'car', 4.3); head(-5.9, c - 9.4, -1, 'bike', 2.4);
    const ped = (x, s, fx) => {
      const z = -s, xh = x + fx * .22, y = 2.5; F.box(xh - .1, y - .3, z - .17, xh + .1, y + .3, z + .17, '#2b2733'); F.tube([x, 0, z], [x, y + .5, z], .08, '#4a4553', .06, 6);
      lamp('ped', 'r', xh + fx * .1 - .02, y + .08, z - .09, xh + fx * .1 + .02, y + .26, z + .09); lamp('ped', 'g', xh + fx * .1 - .02, y - .26, z - .09, xh + fx * .1 + .02, y - .08, z + .09);
    };
    [c - 8.7, c + 8.7].forEach(s => { ped(3.8, s, -1); ped(-5.9, s, 1); });
  }
  crossing(B, c, bi) {
    const A = '#5b5666', SW = '#d9d3df';
    const q = (x0, x1, s0, s1, y, col) => B.decal.quad([x0, y, -s0], [x1, y, -s0], [x1, y, -s1], [x0, y, -s1], col);
    q(3.3, 70, c - SWH, c + SWH, .012, A); q(-70, -5.5, c - SWH, c + SWH, .012, A);
    q(FR - .3, 70, c - GAP, c - SWH, .013, SW); q(FR - .3, 70, c + SWH, c + GAP, .013, SW); q(-70, FL + .3, c - GAP, c - SWH, .013, SW); q(-70, FL + .3, c + SWH, c + GAP, .013, SW);
    // faixa tracejada no centro da rua lateral
    for (let x = 9; x < 69; x += 6) { q(x, x + 3, c - .08, c + .08, .02, '#f3f1f6'); q(-x - 3, -x, c - .08, c + .08, .02, '#f3f1f6'); }
    // linhas de retenção + semáforos (carros, bicicletas e pedestres)
    if (hasSig(bi)) { q(-2.5, 3.25, c - STOP - .2, c - STOP + .2, .026, '#f5f3f8'); q(-5.45, -2.55, c + STOP - .2, c + STOP + .2, .026, '#f5f3f8'); this.signals(B, c); }
    // faixa de pedestre antes e depois do cruzamento (na rua principal)
    [[c - 8.4, c - 5.4], [c + 5.4, c + 8.4]].forEach(([s0, s1]) => { for (let x = -5.1; x < 3.1; x += 1) q(x, x + .5, s0, s1, .025, '#f5f3f8'); });
  }
}
const snap2 = (a, b) => { const w = snap(b - a), m = (a + b) / 2; return { a: m - w / 2, b: m + w / 2 }; };
