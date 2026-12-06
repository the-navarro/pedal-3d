import * as THREE from 'three';
import { mod, rnd, clamp } from './util.js';
import { makeCar, makePed, animPed, makeCyclist, randomPal, FEMALE } from './actors.js';
import { LN, crossC } from './world.js';

const R = 220;                       // anel de cada faixa (m)
const wrap = (b, dir, v, t, S, back = 45) => { const rel = b + dir * v * t - S; return S + mod(rel + back, R) - back; };

/** Carros (uma velocidade constante por faixa => nunca se atravessam), ciclistas, pedestres e a ciclista de VOCÊ. */
export class Traffic {
  constructor(scene, density = 1) {
    this.scene = scene; this.cars = []; this.peds = []; this.contra = [];
    const lanes = [{ x: LN.carSame, dir: 1, v: 8.5, n: 9 }, { x: LN.carOpp, dir: -1, v: 9.6, n: 8 }];
    lanes.forEach((ln, li) => {
      ln.n = ln.n; for (let i = 0; i < ln.n; i++) {
        const sp = R / ln.n, b = i * sp + (rnd(li * 50 + i) - .5) * sp * .4; // espaçamento mínimo >= 0,6*sp (>= 13 m) > comprimento do carro
        const g = makeCar(Math.floor(rnd(li * 70 + i * 3) * 3), Math.floor(rnd(li * 31 + i * 7) * 10)); scene.add(g);
        this.cars.push({ g, ln, b, ord: i });
      }
    });
    // pedestres (calçadas) — 4 faixas, uma velocidade por faixa
    [{ x: 4.9, dir: 1, v: 1.3 }, { x: 5.8, dir: -1, v: 1.1 }, { x: -6.5, dir: 1, v: 1.4 }, { x: -7.6, dir: -1, v: 1.2 }].forEach((ln, li) => {
      for (let k = 0; k < 3; k++) { const g = makePed(li * 10 + k); scene.add(g); this.peds.push({ g, ln, b: k * (R / 3) + rnd(li * 9 + k) * 30, ph: rnd(k + li) * 6 }); }
    });
    // ciclistas na contramão (todos na mesma velocidade)
    for (let k = 0; k < 3; k++) { const c = makeCyclist(randomPal(40 + k)); scene.add(c.group); this.contra.push({ c, b: k * (R / 3) + 25, ph: k }); }
    // ciclista da frente (mesmo sentido): um modelo por "pessoa"
    this.pool = []; for (let k = 0; k < 4; k++) { const c = makeCyclist(randomPal(100 + k * 7)); c.group.visible = false; scene.add(c.group); this.pool.push(c); }
    this.leader = { k: 0, state: 'gone', timer: 0, s: 0, x: LN.user, psi: 0, v: 4, crank: 0, wheel: 0, target: 0 };
    // você
    this.me = makeCyclist(FEMALE); this.me.group.rotation.y = Math.PI; scene.add(this.me.group); this.myCrank = 0; this.myWheel = 0;
  }
  /** cenário: fração de carros, pedestres (só onde há construções) e ruas laterais */
  configure({ cars, peds, cross }) {
    this.cross = cross; this.peds.forEach(o => o.g.visible = peds);
    this.cars.forEach(o => { o.on = o.ord < Math.max(2, Math.ceil(o.ln.n * cars)); o.g.visible = o.on; });
    this.setIdleLeader();
  }
  setIdleLeader() { this.leader.state = 'gone'; this.leader.timer = 0; }
  spawnLeader(S, uv) {
    const L = this.leader; this.pool.forEach(p => p.group.visible = false);
    L.k = (L.k + 1) % this.pool.length; L.state = 'ride'; L.s = S + 30; L.x = LN.user; L.psi = 0; L.v = clamp(uv * .72, 2.6, 7); L.target = 0; L.cur = this.pool[L.k]; L.cur.group.visible = true; L.cur.group.scale.setScalar(1);
  }
  update(S, t, dt, uv) {
    // ----- carros -----
    this.cars.forEach(o => { if (o.on === false) return; const s = wrap(o.b, o.ln.dir, o.ln.v, t, S); o.g.position.set(o.ln.x, 0, -s); o.g.rotation.y = o.ln.dir > 0 ? Math.PI : 0; });
    // ----- pedestres -----
    this.peds.forEach(o => { if (!o.g.visible) return; const s = wrap(o.b, o.ln.dir, o.ln.v, t, S, 30); o.g.position.set(o.ln.x, 0, -s); o.g.rotation.y = o.ln.dir > 0 ? Math.PI : 0; animPed(o.g, t * o.ln.v * 4.2 + o.ph); });
    // ----- contramão -----
    this.contra.forEach(o => {
      const v = 4.6, s = wrap(o.b, -1, v, t, S, 30); o.c.group.position.set(LN.contra, 0, -s); o.c.group.rotation.y = 0;
      o.c.update(t * v / .34 / 2.3, t * v / .34, t + o.ph);
    });
    // ----- líder -----
    const L = this.leader;
    if (L.state === 'gone') { L.timer -= dt; if (L.timer <= 0) this.spawnLeader(S, uv); }
    else {
      if (L.state === 'ride' && L.s - S < 11 && uv > 1) {
        let tc = 0; if (this.cross) for (let i = Math.floor((L.s) / 120) - 1; i <= Math.floor((L.s + 80) / 120) + 1; i++) { const c = crossC(i); if (c > L.s + 3 && c < L.s + 70) { tc = c; break; } }
        if (tc) { L.state = 'turn'; L.target = tc; } else L.state = 'exit';
      }
      if (L.state !== 'ride') L.v = Math.min(L.v + 2.2 * dt, Math.max(uv + 3.5, 8));
      if (L.state === 'turn' && L.s >= L.target - 1) L.psi = Math.min(Math.PI / 2, L.psi + 1.8 * dt);
      if (L.state === 'exit') L.psi = Math.min(.5, L.psi + .8 * dt);
      L.s += L.v * Math.cos(L.psi) * dt; L.x = Math.max(LN.user, L.x + L.v * Math.sin(L.psi) * dt); // só vai para a direita: nunca invade a contramão (x = 1,2)
      L.crank += L.v / .34 / 2.3 * dt; L.wheel += L.v / .34 * dt;
      const g = L.cur.group; g.position.set(L.x, 0, -L.s); g.rotation.y = Math.PI - L.psi;
      if (L.state === 'exit' && L.x > 4.6) g.scale.setScalar(clamp(1 - (L.x - 4.6) / 1.0, .01, 1));
      L.cur.update(L.crank, L.wheel, t);
      if ((L.state === 'exit' && L.x > 5.7) || (L.state === 'turn' && L.x > 45)) { L.state = 'gone'; L.timer = 5; g.visible = false; }
    }
    // ----- você -----
    this.myCrank += uv / .34 / 2.3 * dt; this.myWheel += uv / .34 * dt;
    this.me.group.position.set(LN.user, 0, -S); this.me.update(this.myCrank, this.myWheel, t);
  }
}
