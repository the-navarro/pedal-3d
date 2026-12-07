import * as THREE from 'three';
import { MB, C, rnd, clamp } from './util.js';
import { radialTex, beamTex } from './tex.js';

/* ---------- materiais compartilhados ---------- */
export const M = {
  vc: new THREE.MeshLambertMaterial({ vertexColors: true }),
  light: new THREE.MeshBasicMaterial({ vertexColors: true }),
  shadow: new THREE.MeshBasicMaterial({ map: radialTex('rgba(20,10,30,.55)', 'rgba(20,10,30,0)'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  beam: new THREE.MeshBasicMaterial({ map: beamTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .8, fog: true }),
  glow: new THREE.MeshBasicMaterial({ map: radialTex('rgba(255,244,200,1)', 'rgba(255,244,200,0)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
};
const beams = [], glows = [];
export function setActorNight(n) {
  M.light.color.setScalar(n ? 1 : .8);
  beams.forEach(b => b.visible = n); glows.forEach(g => g.visible = n);
}

const _y = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
function limb(mesh, a, b) {
  _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = _d.length() || 1e-4;
  mesh.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  mesh.quaternion.setFromUnitVectors(_y, _d.divideScalar(L)); mesh.scale.set(1, L, 1);
}
/** cotovelo/joelho: dois ossos l1,l2 de a até b, dobrando para o lado "pole" */
function ik2(a, b, l1, l2, pole) {
  let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; let D = Math.hypot(dx, dy, dz) || 1e-4;
  const L = Math.min(D, l1 + l2 - 1e-3); dx /= D; dy /= D; dz /= D;
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(l1 * l1 - x * x, 0));
  const dp = pole[0] * dx + pole[1] * dy + pole[2] * dz;
  let px = pole[0] - dx * dp, py = pole[1] - dy * dp, pz = pole[2] - dz * dp; const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl;
  return { knee: [a[0] + dx * x + px * h, a[1] + dy * x + py * h, a[2] + dz * x + pz * h], end: [a[0] + dx * L, a[1] + dy * L, a[2] + dz * L] };
}
function blobShadow(w, l) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), M.shadow);
  m.scale.set(w, 1, l); m.position.y = .025; m.renderOrder = 1; return m;
}
function mesh(g, mat = M.vc) { const m = new THREE.Mesh(g, mat); m.castShadow = mat === M.vc; return m; }
const unitCyl = (r0, r1, col, seg = 7) => new MB().tube([0, -.5, 0], [0, .5, 0], r0, col, r1, seg).build(); // r0 embaixo, r1 em cima

/* ---------- CARRO ---------- */
export const CAR_COLORS = ['#f4a6c8', '#a6d4f4', '#fff1a8', '#b9e6c2', '#d8c4f4', '#ffffff', '#7f8fb0', '#f4b183', '#cfcfd8', '#e8788a'];
const CAR_T = [{ len: 3.9, h1: 1.52, bt: .84 }, { len: 4.5, h1: 1.5, bt: .82 }, { len: 4.6, h1: 1.62, bt: .92 }];
export function carSize(type) { return CAR_T[type]; }
/** Adiciona um carro em body/lights (frente = +z local). */
export function buildCar(body, lights, type, color) {
  const T = CAR_T[type], L = T.len, hw = .89, col = color, glass = '#3e4d68', dark = '#2b2733';
  body.rbox(-hw, .26, -L / 2, hw, T.bt + .04, L / 2, col, .34);
  body.rbox(-hw + .07, .24, -L / 2 - .01, hw - .07, .46, -L / 2 + .16, dark, .5);
  body.rbox(-hw + .07, .24, L / 2 - .16, hw - .07, .46, L / 2 + .01, dark, .5);
  const y0 = T.bt, y1 = T.h1, cz0 = -L * .3, cz1 = L * .24, tz0 = type === 2 ? -L * .3 : -L * .2, tz1 = type === 0 ? L * .12 : L * .06;
  body.rbox(-hw + .08, y0 - .06, cz0, hw - .08, y1 - .05, cz1, glass, .5);                                                     // cabine arredondada (vidros)
  body.rbox(-hw + .12, y1 - .22, Math.min(tz0, cz1 - .3), hw - .12, y1 + .05, Math.max(tz1, cz0 + .3), col, .42);              // teto
  const wm = new THREE.CylinderGeometry(.31, .31, .22, 10).rotateZ(Math.PI / 2);
  [[-1, .3], [1, .3], [-1, -.3], [1, -.3]].forEach(([sx, k]) => body.geom(wm, new THREE.Matrix4().makeTranslation(sx * (hw - .08), .31, (k > 0 ? 1 : -1) * L * .31), '#26222c'));
  lights.box(-.7, .55, L / 2 - .02, -.34, .7, L / 2 + .03, '#fff6cf'); lights.box(.34, .55, L / 2 - .02, .7, .7, L / 2 + .03, '#fff6cf');
  lights.box(-.76, .6, -L / 2 - .03, -.38, .72, -L / 2 + .02, '#ff4455'); lights.box(.38, .6, -L / 2 - .03, .76, .72, -L / 2 + .02, '#ff4455');
}
const carGeoCache = {};
export function makeCar(type, ci) {
  const k = type + '_' + ci;
  if (!carGeoCache[k]) { const b = new MB(), l = new MB(); buildCar(b, l, type, CAR_COLORS[ci]); carGeoCache[k] = [b.build(), l.build()]; }
  const g = new THREE.Group(), T = CAR_T[type];
  g.add(mesh(carGeoCache[k][0]), mesh(carGeoCache[k][1], M.light));
  const bm = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 10).rotateX(-Math.PI / 2).translate(0, .035, T.len / 2 + 5), M.beam); bm.visible = false; beams.push(bm); g.add(bm);
  g.add(blobShadow(2.3, T.len + .8));
  g.userData.len = T.len; return g;
}

/* ---------- PEDESTRE ---------- */
const SKIN = ['#f7d3b5', '#e8b48f', '#c98d63', '#8d5a3b', '#f1c7a5'], HAIR = ['#3b2a22', '#5a3426', '#d9b36a', '#1f1a22', '#9a4a32'];
const CLOTH = ['#ff9ec7', '#9ad0f5', '#ffe07a', '#b6e3a8', '#c9b2f2', '#ffffff', '#f4a27a', '#e8788a'], PANT = ['#4a5a8a', '#3a3640', '#8b7bb0', '#6a7d68', '#b9a58a', '#5a3d6e'];
export function makePed(seed, o = {}) {
  const r = i => rnd(seed * 13.7 + i), pick = (a, i) => a[Math.floor(r(i) * a.length) % a.length];
  const skin = o.skin || pick(SKIN, 1), hair = o.hair || pick(HAIR, 2), top = o.top || pick(CLOTH, 3), pant = o.pant || pick(PANT, 4), fem = o.fem !== undefined ? o.fem : r(5) > .45;
  const s = .96 + r(6) * .08, b = new MB();
  const prof = fem ? [[.1, .76], [.15, .86], [.11, 1.05], [.14, 1.2], [.12, 1.3], [.05, 1.36]] : [[.12, .76], [.15, .9], [.16, 1.1], [.17, 1.28], [.06, 1.36]];
  b.geom(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), 10), new THREE.Matrix4().makeScale(1.1, 1, .75), top);
  b.tube([0, 1.34, 0], [0, 1.4, 0], .05, skin);
  b.ball(0, 1.46, 0, .095, skin, .105, .095, 1);
  b.ball(0, 1.5, -.02, .1, hair, .1, .1, 1);
  if (o.helmet) { b.ball(0, 1.54, -.01, .105, '#ffffff', .065, .108, 1); b.box(-.012, 1.6, -.1, .012, 1.615, .1, '#ff8fc6', { top: '#ff8fc6' }); }
  if (fem) b.tube([0, 1.52, -.09], [0, 1.2, -.12], .045, hair, .02);
  [-1, 1].forEach(sx => { b.tube([sx * .2, 1.26, 0], [sx * .24, .84, .02], .035, skin, .03); b.ball(sx * .24, .8, .02, .035, skin, .035, .035, 0); });
  const g = new THREE.Group(); g.add(mesh(b.build()));
  const legs = [-1, 1].map(sx => {
    const p = new THREE.Group(); p.position.set(sx * .09, .78, 0);
    const lb = new MB(); lb.tube([0, 0, 0], [0, -.72, 0], .075, pant, .05); lb.box(-.05, -.8, -.05, .05, -.7, .14, '#f4f1f7');
    p.add(mesh(lb.build())); g.add(p); return p;
  });
  g.add(blobShadow(.7, .7)); g.scale.setScalar(s);
  g.userData = { legs, h: 1.52 * s }; return g;
}
export function animPed(g, ph) { const a = Math.sin(ph) * .5; g.userData.legs[0].rotation.x = a; g.userData.legs[1].rotation.x = -a; }

/* ---------- CICLISTA ---------- */
const BIKE_COL = ['#f06aac', '#6ab8f0', '#f0c14a', '#7bd4a0', '#a98af0', '#f0875a', '#e8e8f0', '#e85a6a'];
const TOPS = ['#ff8fc6', '#6fb7ff', '#ffd66b', '#7ddfaa', '#b79cff', '#ff9a6b', '#ffffff', '#ff6f7a'];
const LEGS = ['#8b5cd6', '#2f3b66', '#3a3640', '#1f6e5a', '#6a2f5e', '#506080'];
const HELM = ['#ffffff', '#ffd1e6', '#cfe8ff', '#fff2b0', '#d8f5d0'];
const FEMALE = { skin: '#f1c7a5', hair: '#5a3426', top: '#ff8fc6', legs: '#8b5cd6', helmet: '#ffffff', helmetStripe: '#ff8fc6', bike: '#f06aac', pack: null, female: true };
export { FEMALE };
export function randomPal(seed) {
  const r = i => rnd(seed * 19.3 + i), pick = (a, i) => a[Math.floor(r(i) * a.length) % a.length];
  return { skin: pick(SKIN, 1), hair: pick(HAIR, 2), top: pick(TOPS, 3), legs: pick(LEGS, 4), helmet: pick(HELM, 5), helmetStripe: pick(TOPS, 6), bike: pick(BIKE_COL, 7), pack: r(8) > .6 ? pick(['#e8a0c0', '#4a5a8a', '#f0a050', '#6a8f6a'], 9) : null, female: r(10) > .3, tall: .96 + r(11) * .08 };
}

/** Constrói um ciclista (frente = +z local). Retorna {group, update(crank, wheel, t)} */
export function makeCyclist(pal, withLantern = true, extras = {}) {
  const root = new THREE.Group(), st = new MB(), li = new MB();
  const BB = [0, .3, -.02], RA = [0, .34, -.52], FA = [0, .34, .5], S0 = [0, .9, -.2], HT = [0, 1.0, .35], HB = [0, .8, .4], BAR = [0, 1.1, .3];
  const fc = pal.bike, dk = '#3a3542';
  // quadro
  [[BB, S0], [BB, HB], [S0, HT], [BB, RA], [S0, RA], [HB, FA], [HB, HT]].forEach(([a, b]) => st.tube(a, b, .018, fc));
  st.tube(HT, BAR, .016, dk); st.tube([-.32, 1.1, .22], [.32, 1.1, .22], .014, dk); st.tube([-.32, 1.1, .22], [-.0, 1.1, .3], .014, dk); st.tube([.32, 1.1, .22], [0, 1.1, .3], .014, dk);
  st.tube(S0, [0, .96, -.22], .014, dk); st.box(-.06, .955, -.36, .06, .99, -.06, '#46404e');
  [-1, 1].forEach(sx => st.tube([sx * .28, 1.1, .22], [sx * .36, 1.1, .22], .022, '#2e2a35', .022, 6)); // manoplas
  st.box(-.04, .62, .43, .04, .78, .5, fc); // paralama/farol
  if (extras && extras.bau) { st.box(-.2, .9, -.66, .2, .94, -.3, '#9a6f2a'); st.box(-.22, .94, -.68, .22, 1.22, -.28, '#e8a84b'); st.box(-.23, 1.22, -.69, .23, 1.27, -.27, '#f4c36a'); }
  if (extras && extras.basket) { // cestinha
    const bc = '#d9a85b', bd = '#b88740';
    st.box(-.2, .93, .34, .2, .96, .64, bd); st.box(-.2, .96, .34, -.17, 1.17, .64, bc); st.box(.17, .96, .34, .2, 1.17, .64, bc); st.box(-.2, .96, .61, .2, 1.17, .64, bc); st.box(-.2, .96, .34, .2, 1.17, .37, bc);
    st.ball(-.06, 1.2, .5, .07, '#ff9ec7', .06, .06, 0); st.ball(.07, 1.21, .46, .07, '#ffe27a', .06, .06, 0); st.ball(0, 1.19, .56, .06, '#c9b2ff', .05, .05, 0);
  }
  // corpo
  const v0 = st.p.length / 3;
  const lean = pal.female === false ? .14 : .1, hip = [0, .98, -.2], cl = Math.cos(lean), sl = Math.sin(lean);
  const T = (x, y, z) => [hip[0] + x, hip[1] + y * cl - z * sl, hip[2] + y * sl + z * cl]; // ponto no tronco (inclinado)
  const mT = new THREE.Matrix4().makeRotationX(lean).setPosition(hip[0], hip[1], hip[2]);
  const sc = pal.female === false ? [1.45, 1, .8] : [1.3, 1, .75];
  const m = new THREE.Matrix4().multiplyMatrices(mT, new THREE.Matrix4().makeScale(sc[0], 1, sc[2]));
  const pelvis = [[.12, -.12], [.15, -.04], [.145, .06]], torso = pal.female === false ?
    [[.145, .04], [.125, .2], [.15, .38], [.15, .5], [.07, .6]] : [[.145, .04], [.108, .22], [.128, .38], [.135, .5], [.07, .59]];
  st.geom(new THREE.LatheGeometry(pelvis.map(p => new THREE.Vector2(p[0], p[1])), 12), m, pal.legs);
  st.geom(new THREE.LatheGeometry(torso.map(p => new THREE.Vector2(p[0], p[1])), 12), m, pal.top);
  const neck = T(0, .6, .02), headC = T(0, .73, .03);
  st.tube(T(0, .55, 0.01), neck, .042, pal.skin);
  // cabeça (peça separada, gira no pescoço)
  const hx = headC[0], hy = headC[1], hz = headC[2], hd = new MB(), rx = hx - neck[0], ry = hy - neck[1], rz = hz - neck[2];
  hd.ball(rx, ry, rz, .088, pal.skin, .102, .095, 1);
  hd.ball(rx, ry + .02, rz - .035, .097, pal.hair, .1, .1, 1);
  // capacete (meia esfera aberta na testa)
  const hm = new THREE.Matrix4().makeScale(1.04, 1, 1.06).setPosition(rx, ry + .045, rz - .018);
  hd.geom(new THREE.SphereGeometry(.108, 10, 6, 0, Math.PI * 2, 0, Math.PI * .46), hm, pal.helmet);
  hd.box(rx - .012, ry + .045, rz - .125, rx + .012, ry + .155, rz + .11, pal.helmetStripe, { top: pal.helmetStripe });
  // rosto
  const fz = rz + .088;
  hd.ball(rx - .036, ry + .012, fz - .004, .012, '#2a1f2e', .013, .012, 0); hd.ball(rx + .036, ry + .012, fz - .004, .012, '#2a1f2e', .013, .012, 0);
  hd.ball(rx, ry - .018, fz + .006, .011, pal.skin === '#8d5a3b' ? '#7a4a30' : '#e5a98a', .01, .012, 0);
  hd.box(rx - .017, ry - .053, fz - .004, rx + .017, ry - .046, fz + .002, '#d86a82', { top: '#d86a82' });
  hd.box(rx - .05, ry + .034, fz - .008, rx - .02, ry + .039, fz - .002, pal.hair, { top: pal.hair }); hd.box(rx + .02, ry + .034, fz - .008, rx + .05, ry + .039, fz - .002, pal.hair, { top: pal.hair });
  // mochila
  if (pal.pack) { const a = T(-.11, .2, -.17), z = T(.11, .52, -.1); st.box(a[0], a[1], a[2], z[0], z[1], z[2] + .02, pal.pack); }
  // braços (IK fixos até as manoplas)
  [-1, 1].forEach(sx => {
    const sh = T(sx * .17, .5, .01), hand = [sx * .32, 1.1, .22];
    st.ball(sh[0], sh[1], sh[2], .05, pal.skin, .05, .05, 1);
    const r = ik2(sh, [hand[0], hand[1] + .02, hand[2] - .02], .29, .28, [sx * .5, -1, -.3]);
    st.tube(sh, r.knee, .042, pal.skin, .036); st.tube(r.knee, r.end, .036, pal.skin, .03); st.ball(r.knee[0], r.knee[1], r.knee[2], .036, pal.skin, .036, .036, 1);
    // mão: palma arredondada, 3 massas de dedos e polegar natural
    const hx2 = sx * .33, hy2 = 1.13, hz2 = .21;
    st.ball(hx2, hy2, hz2 - .005, .042, pal.skin, .03, .05, 1);
    [-.022, 0, .022].forEach((o, k) => st.ball(hx2 + sx * o * .0 + o, hy2 - .022, hz2 + .05, .02, k === 1 ? pal.skin : '#efc3a4', .022, .024, 0));
    st.tube([sx * .29, hy2 + .015, hz2 - .03], [sx * .295, hy2 - .012, hz2 + .05], .017, pal.skin, .013);
  });
  if (extras && extras.noRider) { const v1 = st.p.length / 3; ['p', 'n', 'c'].forEach(k => st[k].splice(v0 * 3, (v1 - v0) * 3)); }
  if (withLantern) { st.box(-.025, 1.12, .3, .025, 1.17, .34, '#4a4452'); li.box(-.016, 1.125, .335, .016, 1.16, .35, '#fff6cf'); }
  root.add(mesh(st.build())); if (withLantern) root.add(mesh(li.build(), M.light));
  const headG = new THREE.Group(); headG.position.set(neck[0], neck[1], neck[2]);
  if (!(extras && extras.noRider)) { headG.add(mesh(hd.build())); root.add(headG); }
  root.userData.head = headG;
  if (withLantern) {
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(.55, .55), M.glow); gl.position.set(0, 1.14, .38); gl.visible = false; glows.push(gl); root.add(gl);
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 8).rotateX(-Math.PI / 2).translate(0, .04, 4.2), M.beam); bm.visible = false; beams.push(bm); root.add(bm);
  }
  // rodas
  const wheel = (z) => {
    const w = new MB();
    w.geom(new THREE.TorusGeometry(.32, .03, 6, 22).rotateY(Math.PI / 2), new THREE.Matrix4(), '#2f2a38');
    w.geom(new THREE.TorusGeometry(.295, .01, 4, 22).rotateY(Math.PI / 2), new THREE.Matrix4(), '#dcdce8');
    for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; w.tube([0, Math.cos(a) * .3, Math.sin(a) * .3], [0, -Math.cos(a) * .3, -Math.sin(a) * .3], .006, '#e6e6f0', .006, 4); }
    w.box(-.012, .27, -.02, .012, .33, .02, pal.bike); w.ball(0, 0, 0, .03, '#cfcfdc', .025, .025, 0);
    const g = new THREE.Group(); g.add(mesh(w.build())); g.position.set(0, .34, z); root.add(g); return g;
  };
  const fw = wheel(.5), rw = wheel(-.52);
  // pedivela + pedais
  const cr = new MB(), R = .17;
  cr.geom(new THREE.CylinderGeometry(.095, .095, .012, 12).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(.045, 0, 0), '#4a4452');
  cr.box(.075, -.012, 0, .095, .012, R, '#8a8496'); cr.box(.075, -.04, R - .04, .17, -.02, R + .06, dk, { top: dk });
  cr.box(-.095, -.012, -R, -.075, .012, 0, '#8a8496'); cr.box(-.17, -.04, -R - .06, -.075, -.02, -R + .04, dk, { top: dk });
  const crank = mesh(cr.build()); crank.position.set(BB[0], BB[1], BB[2]); root.add(crank);
  // pernas
  const shoeB = new MB(); shoeB.box(-.045, 0, -.07, .045, .07, .17, '#fbf8ff'); shoeB.box(-.047, 0, -.07, .047, .015, .17, '#d8d2e0');
  const thighG = unitCyl(.07, .052, pal.legs, 8), shinG = unitCyl(.052, .042, pal.legs, 8);
  const legs = [1, -1].map(side => ({
    side, thigh: mesh(thighG), shin: mesh(shinG), foot: mesh(shoeB.build()), knee: mesh(new MB().ball(0, 0, 0, .056, pal.legs, .056, .056, 1).build())
  }));
  legs.forEach(l => { root.add(l.thigh, l.shin, l.foot, l.knee); });
  root.add(blobShadow(.7, 1.9));
  // rabo de cavalo (pivô na nuca)
  let pony = null;
  if (pal.female !== false) {
    const pb = new MB(); pb.tube([0, 0, 0], [0, -.2, -.02], .036, pal.hair, .016, 7); pb.ball(0, 0, 0, .04, pal.hair, .04, .04, 1); pb.ball(0, -.01, 0, .03, pal.helmetStripe, .02, .03, 0);
    pony = mesh(pb.build()); pony.position.set(rx, ry, rz - .12); headG.add(pony);
  }
  if (extras && extras.noRider) { legs.forEach(l => root.remove(l.thigh, l.shin, l.foot, l.knee)); if (pony) pony.removeFromParent(); }
  const hipJ = [.085, .98, -.2];
  const tmp = { knee: null };
  function update(crankA, wheelA, t) {
    crank.rotation.x = crankA; fw.rotation.x = wheelA; rw.rotation.x = wheelA;
    legs.forEach(l => {
      const th = crankA + (l.side > 0 ? 0 : Math.PI), x = l.side * .1, hipP = [l.side * .085, hip[1], hip[2]];
      const py = BB[1] - R * Math.sin(th), pz = BB[2] + R * Math.cos(th);
      const ankle = [l.side * .1, py + .095, pz - .015];
      const r = ik2(hipP, ankle, .43, .43, [l.side * .12, 0, 1]);
      limb(l.thigh, hipP, r.knee); limb(l.shin, r.knee, r.end); l.knee.position.set(r.knee[0], r.knee[1], r.knee[2]);
      l.foot.position.set(l.side * .1, py + .02, pz - .05);
    });
    if (pony) { pony.rotation.x = .25 + Math.sin(t * 6 + crankA) * .22; pony.rotation.z = Math.sin(t * 3.1) * .08; }
  }
  update(0, 0, 0);
  root.userData.h = 1.85; root.userData.eye = [hx, hy + .01, hz + .088 + .03];
  return { group: root, update };
}
