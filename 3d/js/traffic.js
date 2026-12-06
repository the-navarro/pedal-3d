import * as THREE from 'three';
import { rnd, clamp, mod } from './util.js';
import { makeCar, makePed, animPed, makeCyclist, randomPal, FEMALE } from './actors.js';
import { LN, crossC } from './world.js';
import { sig, STOP, CYCLE } from './lights.js';

const AHEAD = 170, BACK = 95;
const wrap = (b, dir, v, t, S, back = 30, R = 200) => { const rel = b + dir * v * t - S; return S + mod(rel + back, R) - back; };

/** Veículos em faixas: seguem o da frente, respeitam semáforos, nunca se atravessam. */
export class Traffic {
  constructor(scene) {
    this.scene = scene; this.peds = []; this.lanes = []; this.cross = false; this.lastS = 0; this.cars = [];
    const mkLane = (x, dir, vmax, n, kind) => {
      const lane = { x, dir, vmax, n, kind, items: [] };
      for (let i = 0; i < n; i++) {
        let o;
        if (kind === 'car') { const g = makeCar(Math.floor(rnd(dir * 50 + i * 3) * 3), Math.floor(rnd(dir * 31 + i * 7) * 10)); scene.add(g); o = { g, len: g.userData.len, ord: i }; this.cars.push(o); }
        else { const c = makeCyclist(randomPal(40 + i)); scene.add(c.group); o = { g: c.group, c, len: 1.9, ord: i, cr: i }; }
        o.v = vmax; o.s = 0; lane.items.push(o);
      }
      this.lanes.push(lane); return lane;
    };
    mkLane(LN.carSame, 1, 8.5, 9, 'car'); mkLane(LN.carOpp, -1, 9.6, 8, 'car'); mkLane(LN.contra, -1, 4.6, 3, 'bike');
    // pedestres nas calçadas
    [{ x: 4.5, dir: 1, v: 1.3 }, { x: 5.2, dir: -1, v: 1.1 }, { x: -6.5, dir: 1, v: 1.4 }, { x: -7.6, dir: -1, v: 1.2 }].forEach((ln, li) => {
      for (let k = 0; k < 3; k++) { const g = makePed(li * 10 + k); scene.add(g); this.peds.push({ g, ln, b: k * (200 / 3) + rnd(li * 9 + k) * 30, ph: rnd(k + li) * 6 }); }
    });
    // pedestres que atravessam nas faixas (2 cruzamentos x 2 faixas x 3)
    this.xp = []; for (let k = 0; k < 12; k++) { const g = makePed(200 + k); g.visible = false; scene.add(g); this.xp.push(g); }
    // ciclista da frente
    this.pool = []; for (let k = 0; k < 4; k++) { const c = makeCyclist(randomPal(100 + k * 7)); c.group.visible = false; scene.add(c.group); this.pool.push(c); }
    this.leader = { k: 0, state: 'gone', timer: 0, s: 0, x: LN.user, psi: 0, v: 4, vb: 4, crank: 0, wheel: 0, target: 0, hold: false };
    this.setMe(FEMALE); this.myCrank = 0; this.myWheel = 0; this.cool = 0;
  }
  setMe(pal, extras) {
    if (this.me) this.scene.remove(this.me.group);
    this.me = makeCyclist(pal, true, extras); this.me.group.rotation.y = Math.PI; this.scene.add(this.me.group);
  }
  configure({ cars, peds, cross }) {
    this.cross = cross; this.peds.forEach(o => o.g.visible = peds);
    this.lanes.forEach(l => { if (l.kind === 'car') l.items.forEach(o => { o.on = o.ord < Math.max(2, Math.ceil(l.n * cars)); o.g.visible = o.on; }); });
    this.setIdleLeader(); this.lastS = 1e9;
  }
  setIdleLeader() { this.leader.state = 'gone'; this.leader.timer = 0; this.pool.forEach(p => p.group.visible = false); }
  spawnLeader(S, uv) {
    const L = this.leader; this.pool.forEach(p => p.group.visible = false);
    L.k = (L.k + 1) % this.pool.length; L.state = 'ride'; L.s = S + 30; L.x = LN.user; L.psi = 0; L.vb = clamp(uv * .72, 2.6, 7); L.v = L.vb; L.target = 0; L.hold = false; L.cur = this.pool[L.k]; L.cur.group.visible = true; L.cur.group.scale.setScalar(1);
  }
  lines(S, T) {
    const r = []; if (!this.cross) return r;
    for (let i = Math.floor((S - 70) / 120) - 1; i <= Math.floor((S + 270) / 120) + 1; i++) { const c = crossC(i); if (c > S - 40 && c < S + 270) r.push({ c, i, st: sig(i, T) }); }
    return r;
  }
  reinit(S) {
    this.lanes.forEach(l => {
      const act = l.items.filter(o => o.on !== false), sp = (AHEAD + BACK) / act.length;
      act.forEach((o, k) => { o.s = S - BACK + k * sp + (rnd(k * 5 + l.dir) - .5) * sp * .35; o.v = l.vmax * .7; });
    });
  }
  stepLane(l, S, dt, lines, T) {
    const act = l.items.filter(o => o.on !== false); act.sort((a, b) => l.dir * (b.s - a.s));
    for (let k = 0; k < act.length; k++) {
      const o = act[k], lead = act[k - 1], p = l.dir * o.s; let gap = 1e9;
      if (lead && !lead.wait) gap = (l.dir * lead.s - p) - (lead.len + o.len) / 2 - 2;
      for (const L of lines) {
        const lp = l.dir > 0 ? L.c - STOP : -(L.c + STOP), g = lp - (p + o.len / 2) - .3; if (g < -.5) continue;
        const st = L.st.car; if (st === 'r' || (st === 'y' && g > o.v * o.v / 7 + 1)) gap = Math.min(gap, g);
      }
      const target = Math.min(l.vmax, Math.sqrt(2 * 4.5 * Math.max(0, gap)));
      o.v += clamp(target - o.v, -7 * dt, 2.2 * dt); o.s += l.dir * o.v * dt;
      if (o.s > S + AHEAD + 15 || o.s < S - BACK - 15) { // recicla do outro lado
        const ns = o.s > S ? S - BACK : S + AHEAD; let free = true;
        for (const q of act) if (q !== o && Math.abs(q.s - ns) < (q.len + o.len) / 2 + 9) free = false;
        o.wait = !free; if (free) { o.s = ns; o.v = l.vmax * .8; }
      }
    }
    act.forEach(o => {
      const vis = !o.wait && o.s > S - BACK - 20 && o.s < S + AHEAD + 20; o.g.visible = vis; if (!vis) return;
      o.g.position.set(l.x, 0, -o.s); o.g.rotation.y = l.dir > 0 ? Math.PI : 0;
      if (o.c) { o.cr += o.v / .34 / 2.3 * dt; o.c.update(o.cr, o.cr * 2.3, T); }
    });
  }
  /** pedestres atravessando nas faixas (determinístico pelo semáforo). Retorna lista dos que estão na faixa. */
  crossers(S, T) {
    const out = []; this.xp.forEach(g => g.visible = false); if (!this.cross) return out;
    const L = this.lines(S, T).filter(l => l.c > S - 12).slice(0, 2);
    L.forEach((ln, si) => {
      for (let z = 0; z < 2; z++) for (let k = 0; k < 3; k++) {
        const t0 = 29 + k * 1.3, u = (ln.st.p - t0) / 7.5; if (u < 0 || u > 1) continue;
        const g = this.xp[si * 6 + z * 3 + k], right = (k + ln.i) % 2 === 0, x = right ? 4.6 - 11 * u : -6.4 + 11 * u, s = ln.c + (z ? 6.9 : -6.9) + (k - 1) * .75;
        g.visible = true; g.position.set(x, 0, -s); g.rotation.y = right ? -Math.PI / 2 : Math.PI / 2; animPed(g, T * 6 + k * 2); out.push({ x, s, z, ln });
      }
    });
    return out;
  }
  /** regras para quem pedala: avançar sinal vermelho e atropelar pedestres. Retorna eventos. */
  rules(S, prevS, T) {
    const ev = []; if (!this.cross || this.cool > 0) return ev;
    for (const L of this.lines(S, T)) {
      const lp = L.c - STOP; if (prevS < lp && S >= lp && L.st.car === 'r') ev.push({ t: 'red', fine: 90 });
    }
    for (const c of this.crossers(S, T)) if (Math.abs(c.x - LN.user) < 1 && Math.abs(c.s - S) < 1.1) { ev.push({ t: 'hit', fine: 400 }); c.hit = true; break; }
    if (ev.length) this.cool = 4;
    return ev;
  }
  update(S, T, dt, uv, prevS = S) {
    this.cool = Math.max(0, this.cool - dt);
    if (Math.abs(S - this.lastS) > 160) this.reinit(S); this.lastS = S;
    const lines = this.lines(S, T);
    if (dt > 0) this.lanes.forEach(l => this.stepLane(l, S, dt, lines, T));
    this.peds.forEach(o => { if (!o.g.visible) return; const s = wrap(o.b, o.ln.dir, o.ln.v, T, S); o.g.position.set(o.ln.x, 0, -s); o.g.rotation.y = o.ln.dir > 0 ? Math.PI : 0; animPed(o.g, T * o.ln.v * 4.2 + o.ph); });
    this.crossers(S, T);
    // ----- líder -----
    const L = this.leader;
    if (L.state === 'gone') { L.timer -= dt; if (L.timer <= 0 && dt > 0) this.spawnLeader(S, uv); }
    else if (dt > 0) {
      let lim = L.vb; L.hold = false;
      if (L.state === 'ride') for (const Ln of lines) {
        const g = Ln.c - STOP - (L.s + .95) - .3; if (g < -.5) continue; const st = Ln.st.car;
        if (st === 'r' || (st === 'y' && g > L.v * L.v / 7 + 1)) { lim = Math.min(lim, Math.sqrt(2 * 4 * Math.max(0, g))); if (g < 25) L.hold = true; }
      }
      if (L.state === 'ride' && L.s - S < 11 && uv > 1 && !(L.hold && L.v < 1)) {
        let tc = 0; if (this.cross) for (let i = Math.floor(L.s / 120) - 1; i <= Math.floor((L.s + 80) / 120) + 1; i++) { const c = crossC(i); if (c > L.s + 3 && c < L.s + 70) { tc = c; break; } }
        if (tc) { L.state = 'turn'; L.target = tc; } else L.state = 'exit';
      }
      if (L.state === 'ride') L.v += clamp(lim - L.v, -4 * dt, 1.5 * dt); else L.v = Math.min(L.v + 2.2 * dt, Math.max(uv + 3.5, 8));
      if (L.state === 'turn' && L.s >= L.target - 1) L.psi = Math.min(Math.PI / 2, L.psi + 1.8 * dt);
      if (L.state === 'exit') L.psi = Math.min(.5, L.psi + .8 * dt);
      L.s += L.v * Math.cos(L.psi) * dt; L.x = Math.max(LN.user, L.x + L.v * Math.sin(L.psi) * dt); // só para a direita: nunca invade a contramão
      L.crank += L.v / .34 / 2.3 * dt; L.wheel += L.v / .34 * dt;
      const g = L.cur.group; g.position.set(L.x, 0, -L.s); g.rotation.y = Math.PI - L.psi;
      if (L.state === 'exit' && L.x > 4.6) g.scale.setScalar(clamp(1 - (L.x - 4.6), .01, 1));
      L.cur.update(L.crank, L.wheel, T);
      if ((L.state === 'exit' && L.x > 5.7) || (L.state === 'turn' && L.x > 45)) { L.state = 'gone'; L.timer = 5; g.visible = false; }
    }
    // ----- você -----
    this.myCrank += uv / .34 / 2.3 * dt; this.myWheel += uv / .34 * dt;
    if (!this.meLock) this.me.group.position.set(LN.user, 0, -S);
    this.me.update(this.myCrank, this.myWheel, T);
  }
}
