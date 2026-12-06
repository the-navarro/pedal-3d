import * as THREE from 'three';
import { World, LN, SCN } from './world.js';
import { Traffic } from './traffic.js';
import { setActorNight } from './actors.js';
import { clamp } from './util.js';
import { ROUTE, zoneAt, streetAt } from './route.js';

const PREFS_KEY = 'lary_prefs_v1';
const loadPrefs = () => { try { return JSON.parse(localStorage.getItem(PREFS_KEY)) || {}; } catch (e) { return {}; } };
const savePrefs = o => { try { localStorage.setItem(PREFS_KEY, JSON.stringify(Object.assign(loadPrefs(), o))); } catch (e) {} };
const Q = new URLSearchParams(location.search), $ = id => document.getElementById(id);
const P = loadPrefs();

const TOUR = ['route', 'beach', 'field', 'town', 'forest', 'mountain', 'sunset', 'urban', 'night'];
let scene_id = Q.get('scene') || P.scene || 'urban'; if (!SCN[scene_id]) scene_id = 'urban';
let view = Q.get('view') || P.view || 'first', night = Q.has('night') ? Q.get('night') === '1' : !!P.nightAll;
let S = Number(Q.get('s')) || 0, speed = Number(Q.get('v')) || 18, playing = !Q.has('pause'), T = 0, elapsed = 0;

const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let dpr = Math.min(window.devicePixelRatio || 1, 2); renderer.setPixelRatio(dpr);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, .08, 520);
const world = new World(scene, Math.min(4, renderer.capabilities.getMaxAnisotropy()));
const traffic = new Traffic(scene, 1);

function applyScene(id, announce = true) {
  scene_id = id; const sc = SCN[id]; if (sc.forceNight) night = true; else if (id !== 'night' && P.nightAll === undefined && !Q.has('night')) night = false;
  world.setScene(id, night); setActorNight(night); $('b-night').textContent = night ? '☀️' : '🌙';
  const k = sc.kind; traffic.configure({ cars: sc.cars, peds: k === 'city' || k === 'town', cross: world.cross });
  savePrefs({ scene: id }); document.querySelectorAll('#chips button').forEach(b => b.classList.toggle('on', b.dataset.s === id));
  lastZone = null; mall = S >= ROUTE.viaM; arrived = S >= ROUTE.total;
  if (announce) banner(sc.emoji + ' ' + sc.name); S = Math.max(S, 0);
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
function hud() {
  $('hud-clock').textContent = mm(elapsed / 60) + ':' + mm(elapsed % 60);
  $('hud-km').textContent = (S / 1000).toFixed(2).replace('.', ',') + ' km';
  $('b-speed').textContent = Math.round(speed) + ' km/h'; routeUI();
}
const banner = (txt) => { const b = $('banner'); b.textContent = txt; b.classList.add('show'); clearTimeout(banner.t); banner.t = setTimeout(() => b.classList.remove('show'), 2800); };

$('b-slow').onclick = () => { speed = clamp(speed - 2, 4, 45); hud(); };
$('b-fast').onclick = () => { speed = clamp(speed + 2, 4, 45); hud(); };
$('b-view').onclick = () => { view = view === 'first' ? 'side' : 'first'; savePrefs({ view }); resize(); banner(view === 'first' ? '1ª pessoa 👁' : 'Vista lateral 🚲'); };
$('b-night').onclick = () => { night = !night; savePrefs({ nightAll: night }); applyNight(); };
$('b-next').onclick = () => { applyScene(TOUR[(TOUR.indexOf(scene_id) + 1) % TOUR.length]); settle(); };
$('b-scene').onclick = () => $('chips').classList.toggle('show');
document.querySelectorAll('#chips button').forEach(b => b.onclick = () => { applyScene(b.dataset.s); $('chips').classList.remove('show'); settle(); });
function settle() { world.update(S, T, camera.position, 99); } // constrói tudo ao redor antes de mostrar
$('b-reset').onclick = () => { S = 0; lastZone = null; mall = arrived = false; T = 0; elapsed = 0; traffic.setIdleLeader(); hud(); };
$('b-play').onclick = () => { playing = !playing; $('b-play').textContent = playing ? '❚❚' : '▶'; };
document.addEventListener('visibilitychange', () => { last = performance.now(); });

function placeCamera(t) {
  const me = traffic.me.group, eye = me.userData.eye, bob = Math.sin(traffic.myCrank * 2) * .004;
  me.visible = view === 'side' || !!window.__camOverride;
  if (window.__camOverride) return window.__camOverride(camera, S, traffic);
  if (view === 'first') {
    camera.position.set(LN.user, eye[1] + bob, -S - eye[2]);
    camera.rotation.set(-.12, 0, Math.sin(traffic.myCrank) * .008, 'YXZ');
  } else {
    camera.position.set(LN.user + 3.9, 1.35, -S + .6);
    camera.lookAt(LN.user, .95, -S - .2);
  }
}

let last = performance.now(), slow = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(.05, (now - last) / 1000); last = now;
  if (playing) { S += speed / 3.6 * dt; T += dt; elapsed += dt; } else dt = 0;
  traffic.update(S, T, dt, playing ? speed / 3.6 : 0);
  placeCamera(T);
  world.update(S, T, camera.position, 1);
  renderer.render(scene, camera);
  if (frame.n++ % 20 === 0) hud();
  // qualidade adaptativa: se ficar pesado, baixa a resolução
  slow = dt > .03 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 90 && dpr > 1) { dpr = Math.max(1, dpr - .25); renderer.setPixelRatio(dpr); resize(); slow = 0; }
}
frame.n = 0;

// primeiro quadro: constrói tudo que está ao redor antes de mostrar
applyScene(scene_id, false); $('b-play').textContent = playing ? '❚❚' : '▶';
world.update(S, 0, new THREE.Vector3(0, 0, -S), 99);
traffic.update(S, 0, 0, speed / 3.6); traffic.leader.state = 'gone'; traffic.leader.timer = 0;
hud(); requestAnimationFrame(t => { last = t; frame(t); $('load').classList.add('off'); banner(SCN[scene_id].emoji + ' ' + SCN[scene_id].name); });
window.__pedal = { applyScene, settle, get S() { return S; }, set S(v) { S = v; }, world, traffic, renderer, camera, scene };
