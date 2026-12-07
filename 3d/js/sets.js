/* Cenários internos: interior das lojas (provador) e estação de metrô (plataforma, trem, vagão, bicicletário). */
import * as THREE from 'three';
import { MB } from './util.js';
import { makePed, animPed } from './actors.js';
import { step as stepSnd, whoosh, doorBeep, chime } from './extras.js';

const matV = new THREE.MeshLambertMaterial({ vertexColors: true }), matG = new THREE.MeshBasicMaterial({ vertexColors: true });
const solid = mb => new THREE.Mesh(mb.build(), matV), glowM = mb => new THREE.Mesh(mb.build(), matG);
const E = u => u * u * (3 - 2 * u), cl = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => cl((t - a) / (b - a), 0, 1);

/* ---------------------------------------------------------------- loja por dentro */
export const SHOP_X = 620;
const SHOP_COL = { roupas: ['#ffd6ea', '#ff8fc6'], bike: ['#d6ecff', '#3a8fe0'], farmacia: ['#dff7e6', '#2fa56b'], lanche: ['#ffe8cf', '#e8893a'], suco: ['#fff2c4', '#f0a02a'], mercado: ['#fff0e0', '#d9468f'], shopping: ['#ece4ff', '#7a6ad8'], online: ['#ffd6ea', '#ff8fc6'] };
export function buildShop(cat) {
  const [wall, acc] = SHOP_COL[cat] || SHOP_COL.roupas, g = new THREE.Group(), m = new MB(), gl = new MB();
  m.box(-4.2, -.3, -4.2, 4.2, 0, 4.2, '#efe6dc'); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) m.box(-4.2 + i * 1.05, 0, -4.2 + j * 1.05, -3.15 + i * 1.05, .01, -3.15 + j * 1.05, '#e1d6ca');
  m.box(-4.3, 0, -4.3, 4.3, 3.6, -4.15, wall); m.box(-4.3, 0, -4.3, -4.15, 3.6, 4.3, wall); m.box(4.15, 0, -4.3, 4.3, 3.6, 4.3, wall);   // paredes
  m.box(-4.3, 3.6, -4.3, 4.3, 3.7, 4.3, '#fff', { bot: '#fff8f2' }); m.box(-4.2, 0, -4.15, 4.2, .25, -4.05, acc);
  gl.box(-2, 3.55, -2, 2, 3.6, 2, '#fff7e0'); gl.box(-3.6, 3.15, -4.1, 3.6, 3.45, -4.05, acc);                                         // luz e faixa luminosa
  // balcão com caixa
  m.box(-1.6, 0, -3.4, 1.6, 1.0, -2.6, '#fff'); m.box(-1.6, 1.0, -3.45, 1.6, 1.08, -2.55, acc); m.box(-.3, 1.08, -3.1, .3, 1.3, -2.9, '#2b2b3a');
  // prateleiras com mercadoria conforme a loja
  const cols = { roupas: ['#ff8fc6', '#6fb7ff', '#ffd66b', '#7ddfaa', '#b79cff'], bike: ['#3a8fe0', '#f0c14a', '#7bd4a0', '#a98af0'], farmacia: ['#ffffff', '#7ddfaa', '#6fb7ff', '#ffd66b'], lanche: ['#e8a84b', '#c9742f', '#f4d27a', '#d9468f'], suco: ['#ff9a3d', '#ffd24a', '#7ddf6a', '#ff6fa5'], mercado: ['#e5484d', '#ffd24a', '#7ddf6a', '#6fb7ff'], shopping: ['#ff8fc6', '#6fb7ff'], online: ['#ff8fc6', '#6fb7ff'] }[cat] || ['#ff8fc6'];
  for (const sx of [-1, 1]) { m.box(sx * 3.9 - .12, 0, -3.2, sx * 3.9 + .12, 2.4, 3.2, '#c9a47c'); for (let r = 0; r < 4; r++) { m.box(sx * 3.9 - .4, .35 + r * .6, -3.2, sx * 3.9 + .1, .4 + r * .6, 3.2, '#a98462'); for (let k = 0; k < 9; k++) if ((k + r) % 5 !== 4) m.box(sx * 3.9 - .38 * -sx * 0 - (sx > 0 ? .36 : -.04), .4 + r * .6, -3 + k * .72, sx * 3.9 - (sx > 0 ? .06 : -.34), .75 + r * .6, -2.5 + k * .72, cols[(k + r) % cols.length]); } }
  if (cat === 'roupas' || cat === 'shopping' || cat === 'online') for (let k = 0; k < 3; k++) { m.box(-2.4 + k * 1.2 - .02, 0, -.2 - .02, -2.4 + k * 1.2 + .02, 1.6, -.2 + .02, '#8a8496'); m.box(-2.9 + k * 1.2, 1.5, -.25, -1.9 + k * 1.2, 1.56, -.15, '#8a8496'); for (let q = 0; q < 4; q++) m.box(-2.85 + k * 1.2 + q * .22, .7, -.3, -2.7 + k * 1.2 + q * .22, 1.5, -.1, cols[(q + k) % cols.length]); }
  if (cat === 'bike') for (let k = 0; k < 2; k++) { const x = -1.6 + k * 3.2; m.box(x - .05, 0, 1.4, x + .05, .75, 2.6, '#3a8fe0'); m.box(x - .3, 0, 1.4 - .06, x + .3, .06, 1.4 + .06, '#2e2a35'); m.box(x - .3, 0, 2.6 - .06, x + .3, .06, 2.6 + .06, '#2e2a35'); }
  g.add(solid(m), glowM(gl));
  const clerk = makePed(Math.random() * 100 | 0, { fem: Math.random() < .5, top: acc, pant: '#3a3640' }); clerk.position.set(0, 0, -3.8); clerk.rotation.y = 0; g.add(clerk); g.userData.clerk = clerk;
  const lt = new THREE.PointLight('#fff2dd', 28, 18, 2); lt.position.set(0, 3.1, 0); g.add(lt);
  return g;
}

/* ---------------------------------------------------------------- estação e trem */
export const METRO_X = -640;
const LINE_COL = { 'Linha 3-Vermelha': '#d63b3b', 'Linha 15-Prata': '#c9d0da', 'Linha 1-Azul': '#2f5fb3' };
function stationSign(text, bg) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 1024, 160); x.fillStyle = '#fff'; x.fillRect(0, 130, 1024, 8);
  x.font = '800 78px Nunito,Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 512, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export class MetroSet {
  constructor(scene, ctx) {
    this.ctx = ctx; this.scene = scene; this.active = false; this.g = new THREE.Group(); this.g.position.set(METRO_X, 0, 0); this.g.visible = false; scene.add(this.g);
    this.plat = new THREE.Group(); this.g.add(this.plat);
    const m = new MB(), gl = new MB();
    m.box(-7, -.6, -60, 3.1, 0, 60, '#d7dae3'); for (let k = -60; k < 60; k += 4) m.box(-7, 0, k, 3.1, .005, k + .06, '#c3c8d4');
    m.box(3.1, -1.3, -60, 9.6, -1.2, 60, '#2b2a33'); [4.6, 6.0].forEach(x => m.box(x - .05, -1.2, -60, x + .05, -1.1, 60, '#9aa0ad'));
    m.box(2.45, 0, -60, 3.0, .02, 60, '#ffd24a'); m.box(1.7, 0, -60, 2.4, .015, 60, '#b9bfcc');
    m.box(-7.1, 0, -60, -6.95, 5.4, 60, '#e8ecf5'); m.box(-7.0, 1.5, -60, -6.95, 2.0, 60, '#1d4fa3');
    m.box(9.5, -1.3, -60, 9.7, 5.4, 60, '#262633'); m.box(-7, 5.4, -60, 9.7, 5.6, 60, '#b7bfd1');
    for (let z = -56; z < 60; z += 10) { m.box(-1.0, 0, z - .3, -.4, 5.4, z + .3, '#c8cfdd'); gl.box(-2.3, 5.35, z - 1.2, -1.7, 5.4, z + 1.2, '#fff8e6'); gl.box(5.3, 5.35, z - 1.2, 5.9, 5.4, z + 1.2, '#fff8e6'); }
    for (const z of [-22, -6, 14]) { m.box(-6.6, 0, z - 1.4, -5.8, .5, z + 1.4, '#7a8294'); m.box(-6.6, .5, z - 1.4, -6.5, 1.2, z + 1.4, '#7a8294'); }
    this.plat.add(solid(m), glowM(gl));
    this.signA = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.25), new THREE.MeshBasicMaterial({ map: stationSign('Estação', '#1d4fa3') })); this.signA.rotation.y = Math.PI / 2; this.signA.position.set(-6.93, 3.4, -6); this.plat.add(this.signA);
    this.signB = this.signA.clone(); this.signB.position.z = -34; this.plat.add(this.signB);
    this.peds = []; for (let i = 0; i < 9; i++) { const p = makePed(i * 7 + 3, { fem: i % 2 === 0 }); p.position.set(-5 + Math.random() * 6, 0, -30 + Math.random() * 40); p.rotation.y = Math.PI / 2 + (Math.random() - .5) * .8; this.plat.add(p); this.peds.push({ p, ph: Math.random() * 6 }); }
    for (const z of [-30, -6, 20]) { const l = new THREE.PointLight('#fff4e0', 50, 26, 2); l.position.set(-1, 4.6, z); this.g.add(l); }
    this.train = new THREE.Group(); this.g.add(this.train); this.cars = [];
    this.tunnel = new THREE.Group(); this.tunnel.visible = false; this.g.add(this.tunnel); this.streaks = [];
    const tg = new MB(); for (let i = 0; i < 14; i++) { for (const x of [2.2, 8.2]) tg.box(x - .08, 2.4, i * 8 - .8, x + .08, 2.55, i * 8 + .8, '#fff0b0'); } this.tunnelMesh = glowM(tg); this.tunnel.add(this.tunnelMesh);
  }
  buildTrain(color) {
    this.train.clear(); this.cars = []; const body = color, st = '#1d4fa3';
    for (let c = 0; c < 3; c++) {
      const car = new THREE.Group(), m = new MB(), gl = new MB(), L = 7;
      m.box(-1.5, 0, -L, 1.5, .15, L, '#8a8d99'); m.box(-1.55, 3.45, -L, 1.55, 3.6, L, '#e9edf5');
      m.box(1.45, 0, -L, 1.55, 3.5, L, body); m.box(1.43, 1.9, -L, 1.5, 2.9, L, '#27304a');                                                    // lado de dentro dos trilhos (janelas)
      m.box(-1.5, 0, -L, 1.5, 3.5, -L + .12, body); m.box(-1.5, 0, L - .12, 1.5, 3.5, L, body);
      const doors = [-4.2, 0, 4.2]; let z0 = -L;
      doors.forEach(dz => { if (dz - .75 > z0) { m.box(-1.58, 0, z0, -1.45, 3.5, dz - .75, body); m.box(-1.6, 1.9, z0 + .3, -1.56, 2.9, dz - 1.0, '#27304a'); } z0 = dz + .75; });
      m.box(-1.58, 0, z0, -1.45, 3.5, L, body); m.box(-1.6, 1.9, z0 + .3, -1.56, 2.9, L - .3, '#27304a');
      m.box(-1.62, .95, -L, -1.58, 1.2, L, st); m.box(1.55, .95, -L, 1.6, 1.2, L, st);
      m.box(-1.5, 3.45, -1.5, 1.5, 3.6, 1.5, '#e9edf5');
      // interior: bancos, corrimãos, bicicletário
      for (const sz of [-6, -2.2, 2.2]) { m.box(.85, .42, sz - 1, 1.43, .58, sz + 1, '#d6465c'); m.box(1.3, .58, sz - 1, 1.43, 1.25, sz + 1, '#d6465c'); }
      m.box(-.04, 2.5, -L, .04, 2.58, L, '#cfd5e0'); for (const pz of [-2.1, 2.1]) m.box(-.04, 0, pz - .04, .04, 2.58, pz + .04, '#cfd5e0');
      m.box(1.2, .2, 4.6, 1.42, .28, 6.6, '#2b4a8a'); m.box(1.3, 1.0, 4.6, 1.42, 1.08, 6.6, '#2b4a8a'); m.box(1.35, 1.08, 4.6, 1.42, 1.5, 4.7, '#ffd24a'); m.box(1.35, 1.08, 6.5, 1.42, 1.5, 6.6, '#ffd24a');
      if (c === 0) { gl.box(-1.1, .55, -L - .03, -.7, .8, -L, '#fffbe0'); gl.box(.7, .55, -L - .03, 1.1, .8, -L, '#fffbe0'); gl.box(-.8, 3.0, -L - .03, .8, 3.3, -L, '#ffb347'); }
      car.add(solid(m), glowM(gl)); car.position.set(5.2, 0, (c - 1) * 14.8);
      car.userData.doors = doors.map(dz => { const a = new MB(), b = new MB(); a.box(-.04, 0, -.7, .04, 3.4, 0, body); a.box(-.05, 1.9, -.6, .05, 2.9, -.06, '#27304a'); b.box(-.04, 0, 0, .04, 3.4, .7, body); b.box(-.05, 1.9, .06, .05, 2.9, .6, '#27304a'); const A = solid(a), Bm = solid(b); A.position.set(-1.58, 0, dz); Bm.position.set(-1.58, 0, dz); car.add(A, Bm); return [A, Bm, dz]; });
      car.userData.pax = [[.45, -4.9], [-.7, -2.1], [.2, 2.6]].map(([x, z], i) => { const pp = makePed(c * 5 + i * 3 + 11, { fem: i % 2 === 1 }); pp.position.set(x, .15, z); pp.rotation.y = Math.random() * 6.28; car.add(pp); return { p: pp, ph: Math.random() * 6 }; });
      this.train.add(car); this.cars.push(car);
    }
  }
  doorOpen(o) { this.cars.forEach(c => c.userData.doors.forEach(([A, B, dz]) => { A.position.z = dz - o * .85; B.position.z = dz + o * .85; })); }
  /** inicia a viagem: dest = estação de destino, km = distância, done = callback ao terminar */
  start(here, dest, km, done) {
    const ctx = this.ctx, tr = ctx.traffic, me = tr.me.group, ga = ctx.garage; this.done = done; this.dest = dest; this.here = here;
    this.col = LINE_COL[here.line] || '#d63b3b'; this.buildTrain(this.col);
    this.signA.material.map = this.signB.material.map = stationSign(here.name, this.col === '#c9d0da' ? '#5c6b7d' : '#1d4fa3');
    document.body.classList.add('inmetro'); this.active = true; this.t = 0; this.T = Math.min(10, Math.max(5, 4 + km * .9)); this.g.visible = true; this.plat.visible = true; this.tunnel.visible = false; tr.meLock = true; this.me = me;
    me.visible = true; me.position.set(METRO_X + .9, 0, -3); me.rotation.y = Math.PI / 2; this.ga = ga; ga.pal = ctx.pal(); ga.setBike(ctx.extras());
    this.arrived = false; this.sound = {}; this.doorOpen(0); this.train.position.set(0, 0, 95); ctx.banner('🚇 ' + here.name + ' · plataforma');
  }
  /** trajeto da bike (coordenadas locais): plataforma -> porta -> dentro do vagão -> bicicletário */
  path(s) { const P = [[.9, -3], [2.6, -6], [4.9, -6], [6.2, -3.2], [6.3, -.55]], L = []; let tot = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); L.push(d); tot += d; }
    let u = cl(s, 0, 1) * tot, i = 0; while (i < L.length - 1 && u > L[i]) { u -= L[i]; i++; } const f = u / L[i]; return { x: lerp(P[i][0], P[i + 1][0], f), z: lerp(P[i][1], P[i + 1][1], f), dx: P[i + 1][0] - P[i][0], dz: P[i + 1][1] - P[i][1] }; }
  placePair(u, dir) { // u 0..1 ao longo do trajeto; dir=1 entrando, -1 saindo
    const ga = this.ga, W = x => METRO_X + x, p = this.path(u), q = this.path(Math.max(0, u - (dir > 0 ? .06 : -.06))), ang = Math.atan2(p.dx, p.dz) + (dir > 0 ? 0 : Math.PI);
    this.hd = this.hd === undefined ? ang : this.hd + Math.atan2(Math.sin(ang - this.hd), Math.cos(ang - this.hd)) * .18;
    const hx = Math.sin(this.hd), hz = Math.cos(this.hd);
    ga.bikeOnly.group.position.set(W(p.x), 0, p.z); ga.bikeOnly.group.rotation.set(0, this.hd, 0);
    ga.lady.position.set(W(p.x - hx * .85 - hz * .3), 0, p.z - hz * .85 + hx * .3); ga.lady.rotation.y = this.hd;
  }
  /** instantes (s): 0 espera · 5.2 trem para · 5.6 portas · 6.6 desce da bike · 11 bicicletário · 13 portas fecham · 14 viagem · chegada, saída e volta à rua */
  update(dt) {
    if (!this.active) return; this.t += dt; const t = this.t, me = this.me, ga = this.ga, W = x => METRO_X + x;
    const T0 = 14, T1 = T0 + this.T, T2 = T1 + 2.4, T3 = T2 + 1.2, T4 = T3 + 4.2;
    this.peds.forEach(o => { animPed(o.p, 0); o.p.position.y = Math.abs(Math.sin(t * 2 + o.ph)) * .02; });
    this.cars.forEach(c => (c.userData.pax || []).forEach(o => { animPed(o.p, 0); o.p.position.y = Math.abs(Math.sin(t * 1.7 + o.ph)) * .015; }));
    if (t < 5.2) { const u = E(prog(t, .6, 5.2)); this.train.position.z = lerp(95, -6, 1 - Math.pow(1 - u, 1.6)); if (!this.sound.w && t > .5) { this.sound.w = 1; whoosh(4.2); } }
    else if (t < T1) this.train.position.z = -6;
    if (t >= 5.6 && t < 7) { this.doorOpen(E(prog(t, 5.6, 7))); if (!this.sound.d1) { this.sound.d1 = 1; doorBeep(); } }
    if (t >= 13 && t < 14) { this.doorOpen(1 - E(prog(t, 13, 14))); if (!this.sound.d2) { this.sound.d2 = 1; doorBeep(); this.ctx.banner('🚪 Portas fechando'); } }
    if (t >= T2 && t < T3) { this.doorOpen(E(prog(t, T2, T3))); if (!this.sound.d3) { this.sound.d3 = 1; doorBeep(); this.ctx.banner('🚉 Chegamos: ' + this.dest.name); } }
    // ciclista: espera, desce da bike e entra com ela empurrando
    if (t < 6.6) { me.position.set(W(.9), 0, -3); me.rotation.y = Math.PI / 2; }
    else if (t < T3) {
      if (!this.racked) { this.racked = true; me.visible = false; ga.bikeOnly.group.visible = true; ga.lady.visible = true; this.hd = undefined; this.ctx.banner('🚶 Descendo da bike e entrando no vagão'); }
      const u = E(prog(t, 6.9, 11)); this.placePair(u, 1); animPed(ga.lady, u > 0 && u < 1 ? t * 9 : 0); if (u > 0 && u < 1 && ((this.stepT = (this.stepT || 0) + dt) > .34)) { this.stepT = 0; stepSnd(); }
      if (u >= 1) { ga.bikeOnly.group.rotation.set(0, 0, .08); ga.bikeOnly.group.rotation.y = 0; ga.lady.position.set(W(5.7), 0, .5); ga.lady.rotation.y = -Math.PI / 2; if (!this.sound.rk) { this.sound.rk = 1; this.ctx.banner('🚲 Bicicleta presa no bicicletário do vagão'); chime(880); } }
    }
    // túnel
    const trav = t >= T0 && t < T1;
    if (trav !== this.tunnel.visible) { this.tunnel.visible = trav; this.plat.visible = !trav; if (trav) { this.ctx.banner('🚇 ' + this.here.line + ' → ' + this.dest.name); whoosh(this.T); } else { this.signA.material.map = this.signB.material.map = stationSign(this.dest.name, '#1d4fa3'); } }
    if (trav) this.tunnelMesh.position.z = (t * 26) % 8 - 56;
    // saída: volta pelo mesmo caminho, sobe na bike e fica pronta na plataforma
    if (t >= T3 && t < T4) {
      const u = 1 - E(prog(t, T3 + .2, T4 - .8)); ga.bikeOnly.group.rotation.z = 0; this.placePair(u, -1); const mv = u > 0 && u < 1; animPed(ga.lady, mv ? t * 9 : 0);
      if (mv && ((this.stepT = (this.stepT || 0) + dt) > .34)) { this.stepT = 0; stepSnd(); }
      if (t >= T4 - .8) { ga.bikeOnly.group.visible = false; ga.lady.visible = false; me.visible = true; me.position.set(W(1.2), 0, -3); me.rotation.y = -Math.PI / 2; }
    }
    if (t >= T4) { this.finish(); }
  }
  cam(camera) {
    const t = this.t, T0 = 14, T1 = T0 + this.T, T2 = T1 + 2.4, T3 = T2 + 1.2, T4 = T3 + 4.2, W = (x, y, z) => [METRO_X + x, y, z], P = a => camera.position.set(...a), L = a => camera.lookAt(...a), gp = this.ga.bikeOnly.group.position;
    if (t < 5.2) { const u = prog(t, 0, 5.2); P(W(-5.2, 1.7, lerp(16, 2, E(u)))); L(W(4, 1.5, this.train.position.z > 40 ? 60 : lerp(20, -6, E(u)))); }
    else if (t < 6.9) { P(W(-3.2, 1.65, 0)); L(W(2.2, 1.3, -5)); }
    else if (t < 11) { const inside = gp.x - METRO_X > 3.4; P(W(inside ? 2.2 : -1.2, 1.7, inside ? -.2 : .2)); L([gp.x, 1.0, gp.z]); }
    else if (t < 14) { P(W(3.9, 1.55, -3.6)); L(W(6.3, 1.0, -.4)); }
    else if (t < T1) { const u = t - 14; P(W(3.9 + Math.sin(u * 3) * .03, 1.55 + Math.sin(u * 9) * .015, -3.6)); L(W(6.3, 1.0, -.4 + Math.sin(u * 2) * .1)); }
    else if (t < T3) { P(W(3.9, 1.55, -3.6)); L(W(6.3, 1.0, -.4)); }
    else if (t < T4 - .8) { const inside = gp.x - METRO_X > 3.4; P(W(inside ? 2.2 : -1.2, 1.7, inside ? -.2 : .2)); L([gp.x, 1.0, gp.z]); }
    else P(W(-3.4, 1.6, 1.5)), L(W(1.2, 1.1, -3));
  }
  skip() { if (this.active) this.t = 1e6; }
  finish() {
    if (!this.active) return; document.body.classList.remove('inmetro'); this.active = false; this.g.visible = false; const ga = this.ga; ga.bikeOnly.group.visible = false; ga.lady.visible = false; this.racked = false; this.stepT = 0;
    this.me.rotation.y = Math.PI; this.ctx.traffic.meLock = false; this.me.visible = true; this.done && this.done();
  }
}
