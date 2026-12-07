import * as THREE from 'three';
import { rnd2 } from './util.js';

const cone = (r, h, seg = 7) => new THREE.ConeGeometry(r, h, seg);
const G = { c7: cone(1, 1, 7), c6: cone(1, 1, 6), cyl: new THREE.CylinderGeometry(1, 1, 1, 8), leaf: new THREE.IcosahedronGeometry(1, 0).translate(1, 0, 0) };
const T = (x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz)), new THREE.Vector3(sx, sy, sz));
const pick = (a, r) => a[Math.floor(r * a.length) % a.length];

const GREENS = ['#8fd19a', '#7cc78f', '#a5dba0', '#6fb98a'], PINES = ['#4f9b78', '#3f8a69', '#5aa883', '#2f7a5c'];
const UMB = ['#ec7fbf', '#7ac0f0', '#ffcf5a', '#ff9a6b', '#b79cff', '#ffffff'], FLOW = ['#ff9ed2', '#ffffff', '#ffe27a', '#c9b2ff'];

export const prop = {
  tree(b, x, z, h, r) {
    b.tube([x, 0, z], [x, h * .6, z], .16, '#8a6a58', .11, 6);
    b.ball(x, h * .6 + 1.1, z, 1.4 * h / 4.5, pick(GREENS, r), 1.5 * h / 4.5, 1.4 * h / 4.5, 1); b.ball(x + .5, h * .6 + .4, z + .6, .95 * h / 4.5, pick(GREENS, r * 7.3 % 1), .9, .95 * h / 4.5, 1);
  },
  pine(b, x, z, h, r) {
    b.tube([x, 0, z], [x, h * .3, z], .18, '#7a5a48', .14, 5); const c = pick(PINES, r);
    for (let k = 0; k < 3; k++) { const w = (1.9 - k * .45) * h / 6, y0 = h * (.2 + k * .22); b.geom(G.c7, T(x, y0 + h * .2, z, w, h * .36, w), c); }
  },
  palm(b, x, z, h, r) {
    const lean = (r - .5) * 1.6; let px = x, py = 0;
    for (let k = 0; k < 5; k++) { const nx = x + lean * ((k + 1) / 5) ** 2 * 1.2, ny = h * (k + 1) / 5; b.tube([px, py, z], [nx, ny, z], .2 - k * .02, '#a98462', .18 - k * .02, 5); px = nx; py = ny; }
    for (let k = 0; k < 7; k++) b.geom(G.leaf, T(px, py, z, 1.9, .06, .38, k * .9 + r * 6, -.45), k % 2 ? '#5db58a' : '#76c79a');
    b.ball(px, py - .1, z, .22, '#8a6a4a', .22, .22, 0);
  },
  cactus(b, x, z, h, r) {
    b.tube([x, 0, z], [x, h, z], .28, '#6fae7a', .24, 7); b.ball(x, h, z, .24, '#6fae7a', .26, .24, 1);
    if (r > .3) { b.tube([x, h * .45, z], [x + .8, h * .45, z], .15, '#6fae7a', .15, 6); b.tube([x + .8, h * .45, z], [x + .8, h * .8, z], .15, '#6fae7a', .14, 6); b.ball(x + .8, h * .8, z, .15, '#6fae7a', .16, .15, 1); }
    if (r > .6) { b.tube([x, h * .35, z], [x - .7, h * .35, z], .14, '#6fae7a', .14, 6); b.tube([x - .7, h * .35, z], [x - .7, h * .65, z], .14, '#6fae7a', .13, 6); b.ball(x - .7, h * .65, z, .14, '#6fae7a', .15, .14, 1); }
  },
  rock(b, x, z, s, col = '#a9a3b4') { b.ball(x, s * .35, z, s, col, s * .6, s * .8, 0); },
  umbrella(b, x, z, r) {
    const c = pick(UMB, r), c2 = pick(UMB, r * 5.1 % 1);
    b.tube([x, 0, z], [x, 2.3, z], .04, '#e6dfd0', .035, 5); b.geom(G.c7, T(x, 2.15, z, 1.55, .55, 1.55), c); b.geom(G.c7, T(x, 2.35, z, .8, .3, .8, 0), c2);
    b.box(x - .55, .02, z + 1.4, x + .55, .08, z + 3.2, c2, { top: c2 }); // toalha
    b.box(x + 1.1, .0, z - .2, x + 1.7, .35, z + .5, '#e6dfd0', { top: '#e6dfd0' });
  },
  kiosk(b, x, z, sgn) {
    b.box(x - 2, 0, z - 2.2, x + 2, 2.8, z + 2.2, '#fff0d8', { top: '#fff0d8' }); b.box(x - 2.4, 2.8, z - 2.6, x + 2.4, 3.1, z + 2.6, '#ec7fbf', { top: '#ec7fbf' });
    b.box(x - 2.01 * sgn, .9, z - 1.4, x - 2.06 * sgn, 2.3, z + 1.4, '#7ac0f0'); b.box(x + (sgn > 0 ? -2.5 : 1.4), 1.0, z - 1.6, x + (sgn > 0 ? -1.4 : 2.5), 1.1, z + 1.6, '#b79cff', { top: '#b79cff' });
  },
  flowers(b, x, z, r, n = 9) { for (let k = 0; k < n; k++) { const a = rnd2(r * 91, k) * 6.28, d = rnd2(r * 33, k) * 2.2; b.ball(x + Math.cos(a) * d, .14, z + Math.sin(a) * d, .13, pick(FLOW, rnd2(r, k)), .11, .13, 0); } },
  sunflower(b, x, z) { b.tube([x, 0, z], [x, 1.2, z], .035, '#5aa070', .03, 4); b.ball(x, 1.25, z, .2, '#ffcf3a', .06, .2, 0); },
  hay(b, x, z, r) { b.geom(G.cyl, T(x, .8, z, 1.1, 1.6, 1.1), '#e8c76a'); b.ball(x, 1.6, z, 1.1, '#e8c76a', .55, 1.1, 1); },
  mountain(b, x, z, rad, h, snow) {
    b.geom(G.c6, T(x, h / 2, z, rad, h, rad * .85), '#8ea3cb'); b.geom(G.c6, T(x - rad * .45, h * .3, z + rad * .2, rad * .6, h * .6, rad * .55), '#a3b3d6');
    if (snow) b.geom(G.c6, T(x, h * .84, z, rad * .17, h * .32, rad * .15), '#ffffff');
  },
  mesa(b, x, z, w, h) { b.box(x - w, 0, z - w * .8, x + w, h, z + w * .8, '#c9764f', { top: '#d9895f' }); b.box(x - w - .6, 0, z - w * .8 - .6, x + w + .6, h * .35, z + w * .8 + .6, '#b9653f', { top: '#b9653f' }); },
  dune(b, x, z, w, h, col) { b.ball(x, 0, z, w, col, h, w * 1.3, 1); },
  fence(b, x, s0, s1) { for (let s = s0; s < s1; s += 3) b.tube([x, 0, -s], [x, 1.1, -s], .06, '#a98462', .06, 4); b.box(x - .03, .85, -s1, x + .03, .95, -s0, '#c9a47c', { top: '#c9a47c' }); b.box(x - .03, .5, -s1, x + .03, .6, -s0, '#c9a47c', { top: '#c9a47c' }); }
};

/** Conteúdo de um bloco de natureza entre s=a e s=b (z = -s). */
const PURPLE = ['#b79cff', '#c9b2ff', '#a98af0'], YEL = ['#ffd66b', '#ffe27a'];
const T2 = 0;
export function natureBlock(B, kind, i, a, b) {
  const F = B.flat, mk = (s, name) => B.marks.push({ s, name });
  const stall = (s, cat, name, sgn = 1) => { const x = sgn * 8.6, k = cat === 'suco' ? '#f08a2f' : '#ec7fbf'; F.box(x - 1, 0, -s - 1.2, x + 1, 1.1, -s + 1.2, '#f1ece4', { top: '#bda98c' }); F.box(x - 1.2, 2.3, -s - 1.4, x + 1.2, 2.5, -s + 1.4, k, { top: k }); F.tube([x - 1.1, 0, -s - 1.3], [x - 1.1, 2.3, -s - 1.3], .04, '#8f8a98', .04, 5); F.tube([x - 1.1, 0, -s + 1.3], [x - 1.1, 2.3, -s + 1.3], .04, '#8f8a98', .04, 5); B.stops.push({ s, cat, name }); };
  [1, -1].forEach(sg => {
    const seed = i * 53 + (sg > 0 ? 1 : 9), rr = k => rnd2(seed, k);
    if (kind === 'park') return parkSide(B, F, sg, i, a, b, rr, mk, stall);
    if (kind === 'bridge') return bridgeSide(B, F, sg, i, a, b, rr, mk);
    const side = x => sg * x + (sg < 0 ? -1.2 : 1.1); // distância → x (calçadas até 7 / -9)
    if (kind === 'beach') {
      for (let s = a + 4, k = 0; s < b; s += 11 + rr(k) * 12, k++) { if (sg > 0) prop.palm(F, 8 + rr(k + 1) * 4, -s, 6 + rr(k + 2) * 3, rr(k + 3)); else if (rr(k + 5) > .35) prop.palm(F, -10.5 - rr(k + 1) * 3, -s, 6 + rr(k + 2) * 3, rr(k + 3)); }
      if (sg > 0) {
        for (let s = a + 6, k = 20; s < b; s += 9 + rr(k) * 7, k++) { prop.umbrella(F, 13 + rr(k) * 12, -s, rr(k + 1)); }
        if (rr(77) > .3) { const ks = a + 30 + rr(78) * 60; prop.kiosk(F, 12, -ks, 1); B.stops.push({ s: ks, cat: 'suco', name: 'Quiosque da praia' }); }
        for (let k = 0; k < 3; k++) prop.dune(F, 45 + rr(k) * 40, -(a + 20 + k * 40), 14 + rr(k + 8) * 10, 2 + rr(k + 4) * 3, '#ecd6a2');
      } else { for (let k = 0; k < 4; k++) prop.rock(F, -14 - rr(k + 30) * 8, -(a + 10 + rr(k + 31) * 100), .5 + rr(k + 32) * .6, '#b8b0bd'); }
    } else if (kind === 'forest') {
      for (let s = a + 1, k = 0; s < b; s += 3.2 + rr(k) * 3, k++) {
        const x = sg * (8.5 + rr(k + 1) * 14 + (k % 3) * 6); const h = 7 + rr(k + 2) * 7;
        if (rr(k + 3) > .22) prop.pine(F, x, -s, h, rr(k + 4)); else prop.tree(F, x, -s, 5 + rr(k + 5) * 2, rr(k + 6));
      }
      for (let s = a + 3, k = 60; s < b; s += 14 + rr(k) * 9, k++) { prop.rock(F, sg * (8 + rr(k) * 3), -s, .5 + rr(k + 1) * .5, '#8f9a9a'); prop.flowers(F, sg * (9 + rr(k + 2) * 6), -(s + 4), rr(k + 3), 5); }
      for (let s = a + 2, k = 90; s < b; s += 18 + rr(k) * 10, k++) prop.tree(F, sg > 0 ? 4 : -5.9, -s, 4.5 + rr(k) * 1.5, rr(k + 1));
    } else if (kind === 'field') {
      prop.fence(F, sg * 8.2 + (sg < 0 ? -1.4 : 0), a, b);
      for (let s = a + 2, k = 0; s < b; s += 5 + rr(k) * 5, k++) prop.flowers(F, sg * (9.5 + rr(k + 1) * 24), -s, rr(k + 2), 8);
      for (let s = a + 5, k = 30; s < b; s += 8 + rr(k) * 8, k++) { const x = sg * (10 + rr(k) * 20); for (let q = 0; q < 4; q++) prop.sunflower(F, x + q * .5 * sg, -s - (q % 2) * .5); }
      for (let s = a + 10, k = 50; s < b; s += 26 + rr(k) * 22, k++) prop.tree(F, sg * (13 + rr(k) * 24), -s, 5 + rr(k + 1) * 2.5, rr(k + 2));
      if (rr(99) > .55) prop.hay(F, sg * (14 + rr(98) * 10), -(a + rr(97) * 100), 1);
      for (let s = a + 2, k = 120; s < b; s += 17 + rr(k) * 7, k++) prop.tree(F, sg > 0 ? 4 : -5.9, -s, 4.5, rr(k + 1));
    } else if (kind === 'mountain') {
      for (let s = a + 1, k = 0; s < b; s += 5 + rr(k) * 5, k++) { const x = sg * (9 + rr(k + 1) * 22); prop.pine(F, x, -s, 6 + rr(k + 2) * 6, rr(k + 3)); }
      for (let s = a, k = 40; s < b + 30; s += 38 + rr(k) * 30, k++) { const rad = 38 + rr(k + 1) * 45, x = sg * (rad + 26 + rr(k) * 110), h = 55 + rr(k + 2) * 110; prop.mountain(F, x, -s, rad, h, h > 90); }
      for (let s = a + 3, k = 90; s < b; s += 20 + rr(k) * 14, k++) prop.rock(F, sg * (8.5 + rr(k) * 8), -s, .6 + rr(k + 1) * .8, '#9a96a8');
    } else if (kind === 'desert') {
      for (let s = a + 2, k = 0; s < b; s += 7 + rr(k) * 8, k++) prop.cactus(F, sg * (8.5 + rr(k + 1) * 24), -s, 2 + rr(k + 2) * 2.2, rr(k + 3));
      for (let s = a + 6, k = 40; s < b; s += 15 + rr(k) * 12, k++) prop.rock(F, sg * (9 + rr(k) * 20), -s, .6 + rr(k + 1) * 1.1, '#b9805f');
      for (let s = a, k = 70; s < b + 20; s += 40 + rr(k) * 30, k++) { if (rr(k + 5) > .4) prop.mesa(F, sg * (60 + rr(k) * 90), -s, 14 + rr(k + 1) * 14, 14 + rr(k + 2) * 26); else prop.dune(F, sg * (40 + rr(k) * 60), -s, 20 + rr(k + 1) * 14, 3 + rr(k + 2) * 5, '#e49a6c'); }
    }
  });
}

function parkSide(B, F, sg, i, a, b, rr, mk, stall) {
  const trees = (x0, x1, step, k0) => { for (let s = a + 2, k = k0; s < b; s += step + rr(k) * step, k++) { const x = sg * (x0 + rr(k + 1) * (x1 - x0)), r = rr(k + 2); if (r < .3) prop.tree(F, x, -s, 6 + rr(k + 3) * 3, rr(k + 4)); else { const c = r < .62 ? PURPLE[Math.floor(rr(k + 5) * 3)] : YEL[0]; F.tube([x, 0, -s], [x, 3.2, -s], .15, '#8a6a58', .11, 6); F.ball(x, 4.4, -s, 2.1, c, 1.6, 2.1, 1); F.ball(x + .6, 3.7, -s + .8, 1.3, '#c9b2ff', 1.1, 1.3, 1); } } };
  trees(9.5, 30, 7, 10);
  for (let s = a + 6, k = 40; s < b; s += 26 + rr(k) * 10, k++) { const x = sg > 0 ? 7.6 : -9.6; F.tube([x, 0, -s], [x, 5, -s], .07, '#5d5868', .05, 6); B.glow.box(x - .25, 4.95, -s - .25, x + .25, 5.2, -s + .25, '#fff'); B.pool.quad([x - 3, .03, -s + 3], [x + 3, .03, -s + 3], [x + 3, .03, -s - 3], [x - 3, .03, -s - 3], '#fff', [[0, 0], [1, 0], [1, 1], [0, 1]]); F.box(x + sg * 1.2 - .8, 0, -s - 3.2, x + sg * 1.2 + .8, .45, -s - 2.6, '#c9a47c'); F.box(x + sg * 1.2 - .8, .45, -s - 3.2, x + sg * 1.2 + .8, .9, -s - 3.1, '#c9a47c'); }
  if (sg < 0 && i % 2 === 0) { // lago
    B.decal.quad([-17, .02, -a], [-90, .02, -a], [-90, .02, -b], [-17, .02, -b], '#7ac0e8'); B.decal.quad([-15.2, .018, -a], [-17, .018, -a], [-17, .018, -b], [-15.2, .018, -b], '#e9dcb4');
    for (let s = a + 10, k = 70; s < b - 10; s += 30 + rr(k) * 15, k++) { F.ball(-30 - rr(k) * 20, .25, -s, 1.3, '#ffffff', .5, .9, 1); F.ball(-30 - rr(k) * 20 + .9, .6, -s, .45, '#ffffff', .4, .4, 0); } // patinhos
  }
  if (sg > 0 && i % 3 === 0) stall(a + 30 + rr(90) * 40, rr(91) > .5 ? 'suco' : 'lanche', rr(91) > .5 ? 'Barraca de sucos' : 'Barraca de lanches');
  if (sg > 0 && i % 4 === 1) { const s = a + 55; F.ball(60, 0, -s, 30, '#f6f2ec', 11, 30, 1); F.box(34, 0, -s - 28, 86, 4, -s + 28, '#efe9e1', { top: '#d9d3df' }); F.ball(60, 4, -s, 24, '#fafafa', 6, 24, 1); mk(s, 'Oca'); }
  if (sg > 0 && i % 4 === 3) { const s = a + 20; for (let k = 0; k < 8; k++) F.tube([16, 0, -s - k * 8], [16, 6, -s - k * 8], .5, '#e9e4f0', .5, 8); F.box(14.5, 6, -s - 62, 38, 6.8, -s + 2, '#efe9e1', { top: '#d9d3df' }); for (let k = 0; k < 8; k++) F.tube([36, 0, -s - k * 8], [36, 6, -s - k * 8], .5, '#e9e4f0', .5, 8); mk(s + 20, 'Marquise'); }
  if (sg < 0 && i % 6 === 2) { const s = a + 60; F.geom && F.box(-27, 0, -s - 3, -21, .8, -s + 3, '#d9d3df', { top: '#d9d3df' }); F.geom(new THREE.CylinderGeometry(.2, 1.8, 1, 4), T(-24, 22, -s, 1, 44, 1, .78), '#f6f2ec'); mk(s, 'Obelisco'); }
  if (sg > 0 && i % 6 === 5) { const s = a + 40; F.box(14, 0, -s - 6, 26, 2.2, -s + 6, '#a9a3b4', { top: '#bdb6c8' }); for (let k = 0; k < 5; k++) { F.box(16 + k * 1.8, 2.2, -s - 3 + (k % 2) * 3, 17.4 + k * 1.8, 2.2 + 3 + (k % 3), -s - 1 + (k % 2) * 3, '#8f8a98', { top: '#9c97a8' }); } mk(s, 'Monumento às Bandeiras'); }
}
function bridgeSide(B, F, sg, i, a, b, rr, mk) {
  const x = sg > 0 ? 4.35 : -6.2; F.box(x - .2, 0, -b, x + .2, 1.0, -a, '#dcd6e2', { top: '#c9c2d0' });
  for (let s = a + 5; s < b; s += 20) F.box(x - .3, 0, -s - .25, x + .3, 1.15, -s + .25, '#cfc8da');
  if (sg > 0 && i % 2 === 1) { // mastro em X e cabos
    const s = a + 60, z = -s, X0 = 11; F.tube([X0, 0, z + 9], [X0, 75, z - 3], 1.2, '#f2eef6', .6, 6); F.tube([X0, 0, z - 9], [X0, 75, z + 3], 1.2, '#f2eef6', .6, 6); F.tube([X0, 20, z - 3], [X0, 20, z + 3], 1, '#f2eef6', 1, 6);
    for (let k = -7; k <= 7; k++) { if (!k) continue; F.tube([X0, 72, z + k * .15], [4.4, 1, z - k * 7], .07, '#e9e4f0', .07, 4); }
    F.box(8, -6, z - 16, 14.5, 0.5, z + 16, '#d8d2de'); mk(s, 'Ponte Estaiada');
  }
}
