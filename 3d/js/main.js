import { Extras, grade } from './extras.js';
import * as THREE from 'three';
import { World, LN, SCN } from './world.js';
import { Traffic } from './traffic.js';
import { setActorNight } from './actors.js';
import { clamp } from './util.js';
import { G, add as addMoney, fine, brl, onChange, save } from './state.js';
import { sig, STOP, hasSig } from './lights.js';
import { crossC } from './world.js';
import { Garage } from './garage.js';
import { MetroSet, buildShop, SHOP_X } from './sets.js';
import { Game, palFromEquip } from './game.js';
import { FEMALE } from './actors.js';
import { ROUTE, zoneAt, streetAt, STATIONS } from './route.js';

const PREFS_KEY = 'pedal3d_prefs_v1';
const loadPrefs = () => { try { return JSON.parse(localStorage.getItem(PREFS_KEY)) || {}; } catch (e) { return {}; } };
const savePrefs = o => { try { localStorage.setItem(PREFS_KEY, JSON.stringify(Object.assign(loadPrefs(), o))); } catch (e) {} };
const Q = new URLSearchParams(location.search), $ = id => document.getElementById(id);
const EMBED = Q.has('embed'); if (EMBED) document.body.classList.add('embed');
const P = loadPrefs();
let hq = P.hq !== false;

const TOUR = ['route', 'beach', 'field', 'town', 'forest', 'mountain', 'sunset', 'ibira', 'masp', 'se', 'teatro', 'ponte', 'urban', 'night'];
let scene_id = Q.get('scene') || P.scene || 'urban'; if (!SCN[scene_id]) scene_id = 'urban';
let view = Q.get('view') || P.view || 'first', night = Q.has('night') ? Q.get('night') === '1' : !!P.nightAll;
let mirror = EMBED ? 0 : Number(P.mirror) || 0, vNow = 0, S = Number(Q.get('s')) || 0, speed = Number(Q.get('v')) || 18, playing = !Q.has('pause'), T = 0, elapsed = 0;

const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let dpr = Math.min(window.devicePixelRatio || 1, 2); renderer.setPixelRatio(dpr);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.18;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, .3, 420);
const world = new World(scene, Math.min(4, renderer.capabilities.getMaxAnisotropy()));
const traffic = new Traffic(scene);
const garage = new Garage(scene, world, traffic, t => banner(t));
const metro = new MetroSet(scene, { traffic, garage, banner: t => banner(t), pal: () => palFromEquip().pal, extras: () => palFromEquip().extras });
let shopSet = null, shopKind = null;
function enterShop(cat) { if (!shopSet || shopKind !== cat) { if (shopSet) scene.remove(shopSet); shopSet = buildShop(cat); shopSet.position.set(SHOP_X, 0, 0); scene.add(shopSet); shopKind = cat; } shopSet.visible = true; traffic.meLock = true; traffic.me.group.position.set(SHOP_X, 0, 1.3); traffic.me.group.rotation.y = Math.PI; }
function leaveShop() { if (shopSet) shopSet.visible = false; if (phase === 'ride') traffic.meLock = false; }
document.addEventListener('DOMContentLoaded', () => {});
let phase = 'ride', fittingOn = false;
function startGarage() { phase = 'garage'; S = 0; vNow = 0; speed = 0; hud(); const e = palFromEquip(); garage.start(e.pal, e.extras); $('b-play').textContent = '⏳'; }
function dress() { const e = palFromEquip(); traffic.setMe(e.pal, e.extras); garage.pal = e.pal; buildCockpit(e.pal); }

/* ---------- guidão em 1ª pessoa: braços, mãos, manoplas e retrovisor no guidão ---------- */
import { MB } from './util.js';
const cockpit = new THREE.Group(); cockpit.visible = false; scene.add(cockpit);
let cockMesh = null;
const mirrorRT = new THREE.WebGLRenderTarget(256, 256), mirrorMat = new THREE.MeshBasicMaterial({ map: mirrorRT.texture, fog: false, toneMapped: false });
mirrorRT.texture.wrapS = THREE.RepeatWrapping; mirrorRT.texture.repeat.x = -1; mirrorRT.texture.offset.x = 1; // espelho: inverte esquerda e direita
function mirrorMesh() { const g = new THREE.Group(), d = new THREE.Mesh(new THREE.CircleGeometry(.075, 24), mirrorMat), rim = new THREE.Mesh(new THREE.RingGeometry(.075, .09, 24), new THREE.MeshBasicMaterial({ color: '#2e2a35', fog: false })); rim.position.z = -.001; g.add(d, rim); return g; }
const mirrorFP = mirrorMesh(), mirrorSide = mirrorMesh(); cockpit.add(mirrorFP); mirrorFP.position.set(-.4, -.1, -.62); mirrorFP.rotation.set(-.25, .56, 0, 'YXZ');
mirrorFP.visible = mirrorSide.visible = false;
function buildCockpit(pal) {
  if (cockMesh) { cockpit.remove(cockMesh); cockMesh.geometry.dispose(); }
  const m = new MB(), dk = '#2e2a35', skin = pal.skin, sl = pal.top, y = -.27, z = -.62;
  m.tube([-.36, y, z], [.36, y, z], .017, dk, .017, 8); m.tube([0, y, z], [0, y - .07, z + .13], .022, '#46404e', .022, 8);       // guidão e mesa
  [-1, 1].forEach(sx => {
    m.tube([sx * .29, y, z], [sx * .37, y, z], .026, '#1f1b26', .026, 8);                                                       // manopla
    m.tube([sx * .27, y + .01, z - .01], [sx * .25, y + .02, z - .1], .008, '#8a8496', .008, 5);                                // freio
    m.tube([sx * .2, -.5, .02], [sx * .31, -.44, -.3], .05, sl, .046, 9); m.ball(sx * .2, -.5, .02, .052, sl, .052, .052, 1);   // braço (manga)
    m.tube([sx * .31, -.44, -.3], [sx * .325, y + .02, z + .04], .042, skin, .034, 9); m.ball(sx * .31, -.44, -.3, .044, skin, .044, .044, 1); // antebraço
    m.ball(sx * .325, y + .015, z + .01, .046, skin, .036, .05, 1);                                                             // mão
    [-.022, 0, .022].forEach(o => m.ball(sx * .325 + o, y + .005, z - .045, .02, skin, .022, .028, 0));                         // dedos
  });
  cockMesh = new THREE.Mesh(m.build(), new THREE.MeshLambertMaterial({ vertexColors: true })); cockpit.add(cockMesh);
}

const marksSeen = new Set(); let markT = 0;
function metroTrip(dest, km) {
  const here = STATIONS.reduce((a, st) => Math.abs(st.m - S) < Math.abs(a.m - S) ? st : a), f = $('fade'); f.querySelector('span').textContent = '🚇 ' + here.name; f.classList.add('on');
  setTimeout(() => { phase = 'metro'; metro.start(here, dest, km, () => {
    f.querySelector('span').textContent = '🚇 ' + dest.name; f.classList.add('on'); $('metro-skip').hidden = true;
    setTimeout(() => { S = dest.m; vNow = 0; speed = 0; elapsed += km * 1000 / 9.7; phase = 'ride'; world.update(S, T, new THREE.Vector3(0, 0, -S), 99); traffic.lastS = 1e9; setTimeout(() => { f.classList.remove('on'); banner('🚇 Você chegou: ' + dest.name); }, 300); }, 500);
  }); $('metro-skip').hidden = false; f.classList.remove('on'); }, 600);
}
Game.init(scene, { S: () => S, speed: () => vNow, scene: () => scene_id, world, banner: t => banner(t), dress, metro: metroTrip, ride: () => phase === 'ride' && !Game.panelOpen, embed: EMBED, scene3d: scene, meGroup: () => traffic.me.group, world2: world, go: id => transitionTo(id), fitting: (on, cat) => { fittingOn = on; $('panel').classList.toggle('fitting', on); if (on) enterShop(cat || 'roupas'); else leaveShop(); } });
function announceMarks() {
  for (const m of world.marksList()) {
    const k1 = m.name + m.s + 'a', k2 = m.name + m.s + 'b';
    if (!marksSeen.has(k1) && S > m.s - 120 && S < m.s) { marksSeen.add(k1); banner('📍 Chegando: ' + m.name); }
    if (!marksSeen.has(k2) && Math.abs(S - m.s) < 15) { marksSeen.add(k2); banner('🎉 ' + m.name + '!'); if (['MASP', 'Catedral', 'Theatro', 'Oca', 'Obelisco', 'Ponte', 'Monumento'].some(t => m.name.includes(t))) { G.tourN = (G.tourN || 0) + 1; save(); } }
  }
}

function applyScene(id, announce = true) {
  scene_id = id; const sc = SCN[id]; if (sc.forceNight) night = true; else if (id !== 'night' && P.nightAll === undefined && !Q.has('night')) night = false;
  world.setScene(id, night); setActorNight(night); $('b-night').textContent = night ? '☀️' : '🌙';
  const k = sc.kind; traffic.configure({ cars: sc.cars, peds: k === 'city' || k === 'town' || k === 'park', cross: world.cross }); if (sc.tour) { S = 0; marksSeen.clear(); }
  savePrefs({ scene: id }); document.querySelectorAll('#chips button').forEach(b => b.classList.toggle('on', b.dataset.s === id));
  lastZone = null; mall = S >= ROUTE.viaM; arrived = S >= ROUTE.total;
  if (sc.route && S < 20) startGarage(); else if (phase === 'garage') { phase = 'ride'; traffic.meLock = false; world.setDoor(0); }
  if (announce) banner(sc.emoji + ' ' + sc.name); S = Math.max(S, 0);
}
/** transição contínua para outro cenário: o novo vai aparecendo à frente enquanto você pedala */
function transitionTo(id) {
  if (id === scene_id || !SCN[id]) return; const sc = SCN[id];
  if (sc.route || phase !== 'ride') { applyScene(id, false); return; }
  const nTo = sc.forceNight ? true : (id !== 'night' && P.nightAll === undefined && !Q.has('night')) ? false : night;
  scene_id = id; savePrefs({ scene: id }); document.querySelectorAll('#chips button').forEach(b => b.classList.toggle('on', b.dataset.s === id));
  world.beginTransition(id, nTo, S, () => { night = nTo; setActorNight(night); $('b-night').textContent = night ? '☀️' : '🌙'; });
  banner(sc.emoji + ' ' + sc.name + ' à frente…');
}
function applyNight() { world.setNight(night); setActorNight(night); $('b-night').textContent = night ? '☀️' : '🌙'; }
function resize() {
  const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = w < h ? (view === 'first' ? 78 : 56) : (view === 'first' ? 62 : 46); camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); window.addEventListener('orientationchange', () => setTimeout(resize, 200)); resize();

const mm = v => String(Math.floor(v)).padStart(2, '0');
let lastZone = null, mall = false, arrived = false;
function routeUI() {
  const on = !!SCN[scene_id].route, rb = $('route-bar'); rb.hidden = !on; if (!on) return;
  const st = streetAt(S), z = zoneAt(S);
  rb.innerHTML = '📍 ' + st.cur + ' · ' + z + (st.next ? '<br><small>Depois: ' + st.next + ' em ' + (st.dNext >= 1000 ? (st.dNext / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(10, Math.round(st.dNext / 10) * 10) + ' m') + '</small>' : '');
  if (z !== lastZone) { if (lastZone) banner('📍 ' + z); lastZone = z; }
  if (!mall && S >= ROUTE.viaM) { mall = true; banner('🛍️ Shopping Aricanduva'); }
  if (!arrived && S >= ROUTE.total) { arrived = true; banner('🎉 Você chegou ao destino!'); }
  $('hud-km').textContent = (S / 1000).toFixed(2).replace('.', ',') + ' / ' + (ROUTE.total / 1000).toFixed(1).replace('.', ',') + ' km';
}
function rules(prevS) {
  for (const e of traffic.rules(S, prevS, T)) {
    fine(e.fine);
    if (e.t === 'red') banner('🚦 Avançou o sinal vermelho! −' + brl(e.fine));
    else { banner('🚑 Você atropelou um pedestre! −' + brl(e.fine)); vNow = 0; speed = 0; }
  }
}
function sigHud() {
  const el = $('sig'); if (!world.cross) { el.hidden = true; return; }
  let best = null; for (let i = Math.floor(S / 120) - 1; i <= Math.floor(S / 120) + 3; i++) { const c = crossC(i), d = c - STOP - S; if (d > -3 && (!best || d < best.d)) best = { d, i }; }
  if (!best) { el.hidden = true; return; } el.hidden = false; const st = sig(best.i, T).car;
  el.innerHTML = '<i class="' + st + '"></i> ' + Math.max(0, Math.round(best.d)) + ' m';
}
function hud() {
  $('hud-clock').textContent = mm(elapsed / 60) + ':' + mm(elapsed % 60);
  $('hud-km').textContent = (S / 1000).toFixed(2).replace('.', ',') + ' km';
  $('b-speed').textContent = (speed < 0 ? 'R ' + Math.round(-speed) : Math.round(speed)) + ' km/h' + (Math.abs(grade(S)) > .02 ? (grade(S) > 0 ? ' ▲' : ' ▼') + Math.round(Math.abs(grade(S)) * 100) + '%' : ''); routeUI(); sigHud(); poiHud();
}
function poiHud() {
  const el = $('poi'); if (!el) return; const fm = m => m >= 1000 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(10, Math.round(m / 10) * 10) + ' m'; let t = [];
  if (scene_id === 'route') { const st = STATIONS.find(x => x.m > S - 15); if (st) t.push('🚇 ' + st.name.replace('Estação ', 'Metrô ') + ' · ' + fm(st.m - S)); }
  if (world.cross && phase === 'ride') for (let i = Math.floor(S / 120) - 1; i <= Math.floor(S / 120) + 2; i++) { const c = crossC(i); if (c > S + 6 && hasSig(i)) { t.push('🚦 semáforo em ' + fm(c - S)); break; } }
  el.textContent = t.join(' · ');
}
const banner = (txt) => { const b = $('banner'); b.textContent = txt; b.classList.add('show'); clearTimeout(banner.t); banner.t = setTimeout(() => b.classList.remove('show'), 2800); };

$('b-slow').onclick = () => { speed = clamp(speed - 2, -6, 45); hud(); };
$('b-fast').onclick = () => { speed = clamp(speed + 2, 0, Game.maxKmh()); hud(); };
$('b-view').onclick = () => { view = view === 'first' ? 'side' : 'first'; savePrefs({ view }); resize(); banner(view === 'first' ? '1ª pessoa 👁' : 'Vista lateral 🚲'); };
$('b-night').onclick = () => { night = !night; savePrefs({ nightAll: night }); applyNight(); };
$('b-next').onclick = () => { applyScene(TOUR[(TOUR.indexOf(scene_id) + 1) % TOUR.length]); settle(); };
$('b-scene').onclick = () => $('chips').classList.toggle('show');
document.querySelectorAll('#chips button').forEach(b => b.onclick = () => { applyScene(b.dataset.s); $('chips').classList.remove('show'); settle(); });
function settle() { world.update(S, T, camera.position, 99); } // constrói tudo ao redor antes de mostrar
const rearCam = new THREE.PerspectiveCamera(66, 2.4, .3, 400);
function mirrorUI() { const el = $('mirror'); el.hidden = true; $('mirror-lbl').textContent = mirror === 2 ? '🪞 Retrovisor (zoom)' : '🪞 Retrovisor'; $('b-mirror').style.background = mirror ? 'linear-gradient(135deg,#ec7fbf,#a78bfa)' : ''; }
$('b-mirror').onclick = () => { mirror = (mirror + 1) % 3; savePrefs({ mirror }); mirrorUI(); };
$('metro-skip').onclick = () => metro.skip();
$('b-quality').onclick = () => { hq = !hq; savePrefs({ hq }); $('b-quality').style.opacity = hq ? 1 : .45; banner(hq ? '✨ Sombras suaves ligadas' : '⚡ Modo econômico (sem sombras)'); };
$('b-quality').style.opacity = hq ? 1 : .45;
$('b-reset').onclick = () => { if (SCN[scene_id].route) { startGarage(); return; } vNow = 0; S = 0; lastZone = null; mall = arrived = false; T = 0; elapsed = 0; traffic.setIdleLeader(); hud(); };
$('b-play').onclick = () => {
  if (phase === 'garage') { garage.go(); return; } playing = !playing; $('b-play').textContent = playing ? '❚❚' : '▶'; };
document.addEventListener('visibilitychange', () => { last = performance.now(); });

function placeCamera(t) {
  const me = traffic.me.group, eye = me.userData.eye, bob = Math.sin(traffic.myCrank * 2) * .0012;
  me.visible = view === 'side' || !!window.__camOverride || fittingOn;
  if (fittingOn && window.__shopCam) { window.__shopCam(camera); return; }
  if (fittingOn) { const a = t * .5; camera.position.set(SHOP_X + Math.sin(a) * 2.6, 1.5, 1.3 + Math.cos(a) * 2.6); camera.lookAt(SHOP_X, .25, 1.3); return; } // provador: câmera gira em volta de você
  if (window.__camOverride) return window.__camOverride(camera, S, traffic);
  if (view === 'first') {
    camera.position.set(LN.user, eye[1] + bob, -S - eye[2]);
    camera.rotation.set(-.12, lookYaw, 0, 'YXZ');
  } else {
    camera.position.set(LN.user + 3.9, 1.35, -S + .6);
    camera.lookAt(LN.user, .95, -S - .2);
  }
}

let last = performance.now(), slow = 0;
let camPitch = 0;
const clampH = v => Math.max(-1.2, Math.min(1.2, v));
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(.05, (now - last) / 1000); last = now;
  const prevS = S;
  if (phase === 'metro') { T += dt; metro.update(dt); metro.cam(camera); renderer.render(scene, camera); return; }
  if (phase === 'garage') {
    T += dt; traffic.update(S, T, dt, 0, S); world.updateSignals(T); Game.update(0, S, 0);
    if (garage.update(dt, T)) { phase = 'ride'; S = garage.S; vNow = 3.2; speed = 14; playing = true; $('b-play').textContent = '❚❚'; if (window.__embedGarageDone) window.__embedGarageDone(); }
    else $('b-play').textContent = garage.ready ? '▶ Sair' : '⏳';
    if (phase === 'garage') garage.cam(camera, view); else placeCamera(T);
    world.update(S, T, camera.position, 1); renderer.render(scene, camera); return;
  }
  if (!EMBED && speed > Game.maxKmh()) { speed = Game.maxKmh(); }
  if (playing && !Game.panelOpen) { if (vNow > .5) vNow = Math.max(.3, vNow - grade(S) * 4 * dt); vNow += clamp(speed / 3.6 - vNow, -(window.__wet ? 1.5 : 3.2) * dt, 1.4 * dt); S += vNow * dt; if (S < 0) { S = 0; vNow = Math.max(0, vNow); } T += dt; if (vNow > .1) elapsed += dt; } else dt = 0;
  if (world.tr && !world.tr.cfg && S >= world.tr.seam) { world.tr.cfg = true; const sc = world.tr.to, k = sc.kind; traffic.configure({ cars: sc.cars, peds: k === 'city' || k === 'town' || k === 'park', cross: k === 'city' || k === 'town' }); }
  traffic.update(S, T, dt, vNow, prevS);
  if (dt > 0) rules(prevS);
  world.updateSignals(T);
  Game.update(dt, S, vNow); Extras.update(dt, S, vNow, camera); if ((markT += dt) > .5) { markT = 0; announceMarks(); }
  if (dragX == null) lookYaw *= Math.exp(-dt * 1.8); { const hh = traffic.me.group.userData.head; if (hh) hh.rotation.y = clampH(lookYaw) * .9; if (window.__embedTick) window.__embedTick(); }
  { // sombra estável: o alvo da luz anda em passos do tamanho de um pixel do mapa de sombra (sem tremer)
    const sn = world.sun, dir = new THREE.Vector3(30, -60, 20).normalize(), right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize(), upv = new THREE.Vector3().crossVectors(right, dir).normalize(), tx0 = LN.user, tz0 = camera.position.z - 14, texel = 96 / 1024;
    const px = Math.round((tx0 * right.x + tz0 * right.z) / texel) * texel, py = Math.round((tx0 * upv.x + tz0 * upv.z) / texel) * texel, pz = tx0 * dir.x + tz0 * dir.z, tx = right.x * px + upv.x * py + dir.x * pz, tz = right.z * px + upv.z * py + dir.z * pz;
    sn.target.position.set(tx, 0, tz); sn.position.set(tx - 30, 60, tz - 20); sn.castShadow = hq && !fittingOn && phase !== 'metro'; }
  placeCamera(T); camPitch += (grade(S) * .5 - camPitch) * Math.min(1, dt * 1.5); camera.rotateX(camPitch);
  world.update(S, T, camera.position, 1);
  { // guidão (1ª pessoa) e retrovisor no guidão
    const me = traffic.me.group, first = view === 'first' && phase === 'ride' && !window.__camOverride && !fittingOn;
    if (!cockMesh) buildCockpit(palFromEquip().pal);
    cockpit.visible = first; if (first) cockpit.position.set(LN.user, camera.position.y, -S);
    const mm = !!mirror && phase === 'ride'; mirrorFP.visible = mm && first; mirrorSide.visible = mm && !first;
    if (!first && mirrorSide.parent !== me) { me.add(mirrorSide); mirrorSide.position.set(.34, 1.25, .3); mirrorSide.rotation.set(.1, Math.PI - .5, 0, 'YXZ'); mirrorSide.scale.setScalar(.9); }
    if (mm && frame.n % 2 === 0) {
      const was = me.visible, cw = cockpit.visible; me.visible = false; cockpit.visible = false; mirrorFP.visible = mirrorSide.visible = false;
      rearCam.fov = mirror === 2 ? 22 : 66; rearCam.aspect = 1; rearCam.updateProjectionMatrix();
      rearCam.position.set(LN.user, 1.45, -S + .3); rearCam.lookAt(LN.user - .15, 1.2, -S + 40);
      renderer.setRenderTarget(mirrorRT); renderer.render(scene, rearCam); renderer.setRenderTarget(null);
      me.visible = was; cockpit.visible = cw; mirrorFP.visible = mm && first; mirrorSide.visible = mm && !first;
    }
  }
  renderer.render(scene, camera);
  if (frame.n++ % 20 === 0) hud();
  // qualidade adaptativa: se ficar pesado, baixa a resolução
  slow = dt > .03 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 90 && dpr > 1) { dpr = Math.max(1, dpr - .25); renderer.setPixelRatio(dpr); resize(); slow = 0; } else if (slow > 150 && hq) { hq = false; $('b-quality').style.opacity = .45; banner('⚡ Modo econômico ativado para poupar bateria'); slow = 0; }
}
frame.n = 0;

Extras.init({ scene, world, banner: t => banner(t), night: () => night, sceneId: () => scene_id });
// modo embutido: o app (Modo treino) comanda cenário, vista, noite, velocidade e pausa
if (EMBED) {
  // todo treino começa na garagem e fica um tempo na cidade; depois segue (com transição suave) para o cenário escolhido
  let wanted = scene_id, pendingScene = null, pendingAt = 0, busy = false;
  const smooth = id => transitionTo(id);
  const toGarage = () => { pendingScene = wanted !== 'route' ? wanted : null; S = 0; vNow = 0; if (scene_id === 'route') startGarage(); else applyScene('route', false); };
  window.__embedGarageDone = () => { if (pendingScene) pendingAt = S + 900; };
  window.__embedTick = () => { if (pendingScene && phase === 'ride' && pendingAt && S >= pendingAt) { const ps = pendingScene; pendingScene = null; pendingAt = 0; smooth(ps); } };
  window.addEventListener('message', e => {
    const d = e.data; if (!d || d.type !== 'pedal') return;
    if (d.reset) { toGarage(); return; }
    if (d.scene && SCN[d.scene]) { wanted = d.scene; if (phase === 'garage' || pendingScene) pendingScene = d.scene !== 'route' ? d.scene : null; else if (d.scene !== scene_id) smooth(d.scene); }
    if (d.view && d.view !== view) { view = d.view; resize(); }
    if (d.night !== undefined && d.night !== night) { night = d.night; applyNight(); }
    if (d.weather !== undefined) Extras.setWx(d.weather, false);
    document.body.classList.toggle('ui', !!d.ui);
    if (phase === 'garage') { if (d.running && garage.ready) garage.go(); return; }
    playing = !!d.running; speed = Math.max(-6, Number(d.kmh) || 0);
  });
  playing = false; speed = 0;
  if (scene_id !== 'route') { pendingScene = scene_id; scene_id = 'route'; }
  try { parent.postMessage({ type: 'pedal-ready' }, '*'); } catch (e) {}
}
// olhar em volta: arraste na tela (some ao soltar)
let lookYaw = 0, dragX = null;
canvas.style.touchAction = 'pan-y';
canvas.addEventListener('pointerdown', e => { dragX = e.clientX; });
window.addEventListener('pointermove', e => { if (dragX == null) return; lookYaw = clamp(lookYaw - (e.clientX - dragX) * .006, -1.5, 1.5); dragX = e.clientX; });
window.addEventListener('pointerup', () => { dragX = null; });
window.addEventListener('pointercancel', () => { dragX = null; });
// primeiro quadro: constrói tudo que está ao redor antes de mostrar
mirrorUI(); applyScene(scene_id, false); $('b-play').textContent = playing ? '❚❚' : '▶';
world.update(S, 0, new THREE.Vector3(0, 0, -S), 99);
traffic.update(S, 0, 0, 0); traffic.leader.state = 'gone'; traffic.leader.timer = 0;
hud(); requestAnimationFrame(t => { last = t; frame(t); $('load').classList.add('off'); banner(SCN[scene_id].emoji + ' ' + SCN[scene_id].name); });
window.__pedal = { Game, applyScene, settle, setV: v => { vNow = v; speed = v * 3.6; }, get S() { return S; }, set S(v) { S = v; }, world, traffic, renderer, camera, scene };
