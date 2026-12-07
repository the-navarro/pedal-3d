/* Extras: clima, som, relevo (ladeiras) e conquistas */
import * as THREE from 'three';
import { G, save } from './state.js';

/* ---------- conquistas ---------- */
const ACH = [
  ['km100', '🌍 100 km pedalados', () => G.km >= 100], ['ent50', '🏆 50 entregas', () => G.delivered >= 50], ['rapido', '⚡ 35 km/h', () => (G.best || {}).speed >= 35], ['tour5', '🏛️ 5 pontos turísticos', () => (G.tourN || 0) >= 5], ['compra5', '🛍️ 5 compras', () => (G.buys || 0) >= 5],
  ['km5', '🚲 Primeiros 5 km', () => G.km >= 5], ['km10', '🏅 10 km pedalados', () => G.km >= 10], ['km42', '🏆 42 km (maratona)', () => G.km >= 42],
  ['ent1', '📦 Primeira entrega', () => G.delivered >= 1], ['ent5', '🛵 5 entregas', () => G.delivered >= 5], ['ent20', '⭐ 20 entregas', () => G.delivered >= 20],
  ['rico', '💰 Juntou R$ 500', () => G.earned >= 500], ['tur', '🗺️ 3 lugares visitados', () => (G.visited || []).length >= 3],
  ['chuva', '🌧️ Pedalou na chuva', () => (G.flags || {}).chuva], ['noite', '🌙 Pedalou à noite', () => (G.flags || {}).noite]
];
export const achList = () => ACH.filter(a => (G.ach || []).includes(a[0])).map(a => a[1]);
export const achTotal = () => ACH.length;

/* ---------- missões do dia e recordes ---------- */
const TODAY = () => new Date().toISOString().slice(0, 10);
const MIS = [['del', '📦 Faça 3 entregas', 3, 25, () => G.delivered], ['km', '🚲 Pedale 5 km', 5, 20, () => G.km], ['tour', '🏛️ Visite 2 pontos turísticos', 2, 30, () => G.tourN || 0], ['buy', '🛍️ Compre 1 item', 1, 15, () => G.buys || 0]];
function ensureMissions() {
  if (!G.mis || G.mis.d !== TODAY()) { G.mis = { d: TODAY(), base: MIS.map(m => m[4]()), done: MIS.map(() => false) }; save(); }
}
export function missionsAll() { return MIS.length; }
export function missionsDone() { ensureMissions(); return G.mis.done.filter(Boolean).length; }
export function missionsHtml() {
  ensureMissions();
  return MIS.map((m, i) => { const cur = Math.min(m[2], Math.floor((m[4]() - G.mis.base[i]) * 10) / 10), pct = Math.round(cur / m[2] * 100); return '<div class="mini"><b>' + (G.mis.done[i] ? '✅ ' : '') + m[1] + '</b> <small>(+R$ ' + m[3] + ')</small><div class="track" style="height:8px;margin-top:6px"><div class="fill" style="width:' + pct + '%"></div></div><small>' + String(cur).replace('.', ',') + ' / ' + m[2] + '</small></div>'; }).join('');
}
export function noteRecord(kind, v) { G.best = G.best || {}; if (v > (G.best[kind] || 0)) { G.best[kind] = v; save(); return true; } return false; }
export function recordsHtml() { const b = G.best || {}; return '⚡ Velocidade máxima: ' + Math.round(b.speed || 0) + ' km/h · 💰 Melhor corrida: R$ ' + (b.tip || 0).toFixed(2).replace('.', ',') + ' · 🚲 Maior pedalada: ' + (b.ride || 0).toFixed(1).replace('.', ',') + ' km · 📦 Entregas: ' + G.delivered; }
/* sino da bike e sons */
export function bell() { chime(1318); setTimeout(() => chime(1568), 140); }
export function whoosh(sec = 2) { if (!ac || muted) return; const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / d.length); const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; const g = ac.createGain(); g.gain.value = .25; s.connect(f); f.connect(g); g.connect(ac.destination); s.start(); }
export function doorBeep() { chime(988); setTimeout(() => chime(988), 220); }
export function step() { if (!ac || muted) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = 110 + Math.random() * 30; g.gain.setValueAtTime(.08, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .09); o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + .1); }
/* ---------- clima ---------- */
const WX = [['clear', '☀️', 'Tempo aberto', 1, 0], ['cloud', '⛅', 'Nublado', .8, .85], ['rain', '🌧️', 'Chuva', .55, .7], ['fog', '🌫️', 'Neblina', .22, .8]];
let wx = 0, rain = null, rainOn = false;
/* ---------- som ---------- */
let ac = null, windG, rainG, muted = false;
function audioStart() {
  if (ac || muted) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const mk = (type, f, q) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(ac.destination); s.start(); return g; };
  windG = mk('lowpass', 500, .5); rainG = mk('highpass', 2500, .4);
}
export function chime(f = 880) {
  if (!ac || muted) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.18, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .6);
  o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + .65); const o2 = ac.createOscillator(); o2.frequency.value = f * 1.5; o2.connect(g); o2.start(ac.currentTime + .12); o2.stop(ac.currentTime + .6);
}

/* ---------- relevo ---------- */
export const grade = s => .035 * Math.sin(s / 260) + .03 * Math.sin(s / 97 + 1); // ± ~6%

export const Extras = {
  init(ctx) {
    this.ctx = ctx; G.km = G.km || 0; G.ach = G.ach || []; G.visited = G.visited || []; G.flags = G.flags || {}; this.saveT = 0;
    const pos = new Float32Array(360 * 6); this.rp = pos;
    for (let i = 0; i < 360; i++) { const x = (Math.random() - .5) * 30, y = Math.random() * 16, z = (Math.random() - .5) * 30; pos.set([x, y, z, x, y - .7, z], i * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#cfe3ff', transparent: true, opacity: .55, fog: false })); rain.frustumCulled = false; rain.visible = false; ctx.scene.add(rain);
    document.getElementById('b-bell').onclick = () => { audioStart(); bell(); };
    const b = document.getElementById('b-weather'), m = document.getElementById('b-sound');
    b.onclick = () => { this.setWx((wx + 1) % WX.length, true); }; m.onclick = () => { muted = !muted; m.textContent = muted ? '🔇' : '🔊'; if (!muted) audioStart(); else if (ac) { windG.gain.value = 0; rainG.gain.value = 0; } };
    document.addEventListener('pointerdown', audioStart, { once: true });
    this.setWx(0, false);
  },
  setWx(i, say) {
    wx = i; const w = WX[i], c = this.ctx; document.getElementById('b-weather').textContent = w[1]; rainOn = w[0] === 'rain';
    c.world._envScn = null; c.world.setNight(c.night()); this.applyFog(); window.__wet = rainOn; c.world.road.material.color.set(rainOn ? '#8d8d9c' : '#ffffff'); if (rainOn) c.banner('🌧️ Pista molhada: freie com antecedência'); if (rain) rain.visible = rainOn;
    if (say) c.banner(w[1] + ' ' + w[2]);
    if (rainOn) G.flags.chuva = true;
  },
  applyFog() { const w = WX[wx], f = this.ctx.world.scene.fog; f.far = Math.max(60, f.far * w[3]); f.near = Math.min(f.near, f.far * .3); const hm = this.ctx.world.hemi; if (w[4]) hm.intensity *= w[4]; this.ctx.world.sun.intensity *= w[4] || 1; this.setFar = f.far; },
  /** a cada quadro: dt, S, velocidade (m/s), câmera */
  update(dt, S, v, camera) {
    if (this.ctx.world.scene.fog.far !== this.setFar) this.applyFog();
    if (dt > 0) {
      v = Math.max(0, v); G.km += v * dt / 1000; if (v > .3) { G.ses = G.ses || { sec: 0, m: 0 }; G.ses.sec += dt; G.ses.m += v * dt; } if (this.ctx.night()) G.flags.noite = true;
      const sc = this.ctx.sceneId(); { if (!G.visited.includes(sc) && ['ibira', 'masp', 'se', 'teatro', 'ponte', 'beach', 'mountain'].includes(sc)) G.visited.push(sc); }
      noteRecord('speed', v * 3.6); noteRecord('ride', (G.ses || { m: 0 }).m / 1000);
      if ((this.saveT += dt) > 2) { ensureMissions(); MIS.forEach((m, i) => { if (!G.mis.done[i] && m[4]() - G.mis.base[i] >= m[2]) { G.mis.done[i] = true; G.money += m[3]; chime(1200); this.ctx.banner('🎯 Missão cumprida! +R$ ' + m[3]); } }); this.saveT = 0; for (const a of ACH) if (!G.ach.includes(a[0]) && a[2]()) { G.ach.push(a[0]); chime(1040); this.ctx.banner('🏆 Conquista: ' + a[1]); } save(); }
    }
    if (ac && !muted) { const t = ac.currentTime; windG.gain.setTargetAtTime(Math.min(.22, v * .012) * (wx === 0 ? 1 : 1.3), t, .2); rainG.gain.setTargetAtTime(rainOn ? .07 : 0, t, .3); }
    if (rain && rainOn) { const p = this.rp; for (let i = 0; i < 360; i++) { const k = i * 6; let y = p[k + 1] - 26 * dt - v * 0; if (y < 0) y += 16; p[k + 1] = y; p[k + 4] = y - .7; } rain.geometry.attributes.position.needsUpdate = true; rain.position.set(camera.position.x, camera.position.y - 2, camera.position.z); }
  }
};
