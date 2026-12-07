import * as THREE from 'three';

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function mk(c, o = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = o.aniso || 1;
  return t;
}

export const WIN_TILE = 12.8; // 4 janelas de 3,2 m por textura

/** Fachada: 4x4 janelas. Retorna mapa de cor e mapa emissivo (janelas acesas fixas, sem piscar). */
export function windowTex(aniso) {
  const N = 512, K = N / 256, c = cv(N, N), x = c.getContext('2d'), e = cv(N, N), y = e.getContext('2d'), r = (a, b) => a + Math.random() * (b - a);
  x.fillStyle = '#fff'; x.fillRect(0, 0, N, N); y.fillStyle = '#000'; y.fillRect(0, 0, N, N);
  // parede de tijolinho claro (o tom vem da cor do prédio): juntas mais claras e tijolos com leve variação
  const bh = 12 * K, bw = 32 * K;
  for (let row = 0; row * bh < N; row++) for (let col = -1; col * bw < N; col++) { const ox = (row % 2) * bw / 2; x.fillStyle = `rgba(0,0,0,${r(0, .07)})`; x.fillRect(col * bw + ox + 1, row * bh + 1, bw - 2, bh - 2); }
  x.fillStyle = 'rgba(255,255,255,.55)'; for (let row = 0; row * bh < N; row++) x.fillRect(0, row * bh, N, 1.2);
  for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? 0 : 255},${Math.random() < .5 ? 0 : 255},${Math.random() < .5 ? 0 : 255},.035)`; x.fillRect(r(0, N), r(0, N), 2, 2); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const px = i * 64 * K, py = j * 64 * K, q = v => v * K;
    x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(px + q(11), py + q(9), q(42), q(3));                  // verga (sombra no alto)
    x.fillStyle = '#d9d4cd'; x.fillRect(px + q(11), py + q(12), q(42), q(42));                           // batente de concreto
    x.fillStyle = '#4b4854'; x.fillRect(px + q(14), py + q(14), q(36), q(36));                           // caixilho escuro
    const g = x.createLinearGradient(px, py + q(16), px + q(32), py + q(48)); g.addColorStop(0, '#cfe4f7'); g.addColorStop(.45, '#8fb2d6'); g.addColorStop(1, '#4f6f98');
    x.fillStyle = g; x.fillRect(px + q(16), py + q(16), q(32), q(32));
    x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(px + q(16), py + q(40)); x.lineTo(px + q(30), py + q(16)); x.lineTo(px + q(38), py + q(16)); x.lineTo(px + q(16), py + q(48)); x.fill(); // reflexo do céu
    x.fillStyle = '#4b4854'; x.fillRect(px + q(31), py + q(16), q(2), q(32)); x.fillRect(px + q(16), py + q(31), q(32), q(2));
    x.fillStyle = '#cfc9c1'; x.fillRect(px + q(9), py + q(50), q(46), q(5)); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(px + q(9), py + q(55), q(46), q(2)); // peitoril e sombra
    if ((i * 5 + j * 3) % 4 === 1) { x.fillStyle = 'rgba(246,215,228,.85)'; x.fillRect(px + q(16), py + q(16), q(15), q(32)); }
    const lit = ((i * 7 + j * 11 + i * j) % 5) < 3;
    if (lit) { y.fillStyle = (i + j) % 3 ? '#ffd98a' : '#fff0c8'; y.fillRect(px + q(16), py + q(16), q(32), q(32)); }
  }
  return { map: mk(c, { repeat: true, aniso }), emi: mk(e, { repeat: true, aniso }) };
}

export const SIGNS = ['ESCOLA', 'HOSPITAL', 'MERCADO', 'FARMÁCIA', 'PADARIA', 'LOJA', 'CAFÉ', 'LANCHES', 'SHOPPING', 'MASP', 'BIKE SHOP', 'SUCOS', 'METRÔ', 'CATEDRAL DA SÉ', 'THEATRO MUNICIPAL', 'IBIRAPUERA'];
const SIGN_COL = ['#ffb347', '#ffffff', '#e0555d', '#2fa56b', '#f0a050', '#7a6ad8', '#8b5a3c', '#ec7fbf', '#d9468f', '#d8352f', '#2f8fd8', '#f08a2f', '#1d4fa3', '#6b6b78', '#8a5a44', '#2f8a4f'];
const SIGN_TXT = ['#fff', '#d33', '#fff', '#fff', '#fff', '#fff', '#fff', '#fff', '#fff', '#fff', '#fff', '#fff'];
export function signAtlas(aniso) {
  const c = cv(1024, 512), x = c.getContext('2d');
  SIGNS.forEach((t, k) => {
    const cx = (k % 4) * 256, cy = Math.floor(k / 4) * 128;
    x.fillStyle = SIGN_COL[k]; x.fillRect(cx, cy, 256, 128);
    x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(cx + 6, cy + 6, 244, 116 - 0); x.fillStyle = SIGN_COL[k]; x.fillRect(cx + 10, cy + 10, 236, 108);
    x.fillStyle = SIGN_TXT[k]; x.font = '800 ' + (t.length > 12 ? 24 : t.length > 7 ? 38 : 48) + 'px Nunito,Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(t, cx + 128, cy + 66);
  });
  const t = mk(c, { aniso }); return t;
}
/** retorna uv [u0,v0,u1,v1] da etiqueta k */
export function signUV(k) {
  const col = k % 4, row = Math.floor(k / 4);
  return [col / 4 + 0.004, 1 - (row + 1) / 4 + 0.006, (col + 1) / 4 - 0.004, 1 - row / 4 - 0.006];
}

/** Rua em corte transversal (x de -12 a 12) repetida a cada 8 m. */
export function roadTex(aniso, side = '#d9d3df') {
  const W = 1024, H = 256, c = cv(W, H), x = c.getContext('2d');
  const X = m => (m + 12) / 24 * W;
  x.fillStyle = '#a9b8a0'; x.fillRect(0, 0, W, H);                       // terreno
  x.fillStyle = side; x.fillRect(X(3.3), 0, X(7.0) - X(3.3), H); x.fillRect(X(-9.0), 0, X(-5.5) - X(-9.0), H); // calçadas
  x.fillStyle = '#c9c2d0'; for (let k = 0; k < 4; k++) { x.fillRect(X(3.3), k * 64, X(7.0) - X(3.3), 2); x.fillRect(X(-9.0), k * 64, X(-5.5) - X(-9.0), 2); }
  x.fillStyle = '#5b5666'; x.fillRect(X(-5.5), 0, X(0.5) - X(-5.5), H);   // asfalto
  x.fillStyle = '#b5484c'; x.fillRect(X(0.5), 0, X(3.3) - X(0.5), H);     // ciclofaixa
  x.fillStyle = '#f3f1f6'; x.fillRect(X(3.3) - 4, 0, 5, H); x.fillRect(X(-5.5) - 1, 0, 5, H); // meio-fio
  x.fillStyle = '#f2c230'; x.fillRect(X(0.5) - 2, 0, 5, H); x.fillRect(X(3.3) - 9, 0, 5, H); // bordas amarelas da ciclofaixa
  for (let k = 0; k < 2; k++) x.fillRect(X(1.9) - 2, k * 128, 5, 64);      // tracejado entre as duas faixas
  x.fillStyle = '#ffd24a'; x.fillRect(X(-2.5) - 7, 0, 4, H); x.fillRect(X(-2.5) + 3, 0, 4, H); // faixa dupla
  const r = (a, b) => a + Math.random() * (b - a); // grão do asfalto, manchas e rachaduras
  for (let i = 0; i < 9000; i++) { const px = r(0, W), py = r(0, H); if (px > X(-5.5) && px < X(.5)) { x.fillStyle = `rgba(${Math.random() < .5 ? 20 : 150},${Math.random() < .5 ? 20 : 150},${Math.random() < .5 ? 22 : 155},.12)`; x.fillRect(px, py, 2, 2); } }
  for (let i = 0; i < 5000; i++) { const px = r(0, W), py = r(0, H); if ((px > X(3.3) && px < X(7)) || (px > X(-9) && px < X(-5.5))) { x.fillStyle = `rgba(${Math.random() < .5 ? 30 : 255},${Math.random() < .5 ? 30 : 255},${Math.random() < .5 ? 30 : 255},.07)`; x.fillRect(px, py, 2, 2); } }
  for (let i = 0; i < 2200; i++) { const px = r(X(.5), X(3.3)), py = r(0, H); x.fillStyle = `rgba(${Math.random() < .5 ? 60 : 255},${Math.random() < .5 ? 20 : 120},${Math.random() < .5 ? 20 : 120},.08)`; x.fillRect(px, py, 2, 2); }
  x.strokeStyle = 'rgba(25,25,30,.35)'; x.lineWidth = 1; for (let i = 0; i < 7; i++) { let px = r(X(-5.2), X(.2)), py = r(0, H); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += r(-14, 14); py += r(6, 22); x.lineTo(px, py); } x.stroke(); }
  const t = mk(c, { repeat: true, aniso }); return t;
}

export function radialTex(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const c = cv(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return mk(c);
}
/** feixe: linha do topo (perto) brilhante -> embaixo (longe) transparente */
export function beamTex() {
  const c = cv(32, 128), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, 'rgba(255,244,200,.9)'); g.addColorStop(1, 'rgba(255,244,200,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 128);
  x.globalCompositeOperation = 'destination-in';
  const h = x.createLinearGradient(0, 0, 32, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(.5, '#000'); h.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = h; x.fillRect(0, 0, 32, 128);
  return mk(c);
}
export function skyTex(top, bot) {
  const c = cv(4, 256), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, top); g.addColorStop(.62, bot); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  return mk(c);
}
/** silhueta distante de prédios (branca; tingida pelo material) */
export function skylineTex(night) {
  const c = cv(1024, 160), x = c.getContext('2d');
  let p = 0, k = 1;
  while (p < 1024) {
    const w = 26 + (Math.sin(k * 12.9) * .5 + .5) * 50, h = 30 + (Math.sin(k * 78.2) * .5 + .5) * 110;
    x.fillStyle = '#fff'; x.fillRect(p, 160 - h, w - 3, h);
    if (night) { x.fillStyle = 'rgba(255,216,140,.9)'; for (let yy = 160 - h + 8; yy < 150; yy += 11) for (let xx = p + 4; xx < p + w - 8; xx += 9) if (Math.sin(xx * 3.1 + yy * 1.7) > .2) x.fillRect(xx, yy, 4, 5); }
    p += w; k++;
  }
  const g = x.createLinearGradient(0, 100, 0, 160); // base some na névoa
  x.globalCompositeOperation = 'destination-out'; g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.9)'); x.fillStyle = g; x.fillRect(0, 100, 1024, 60);
  return mk(c);
}
