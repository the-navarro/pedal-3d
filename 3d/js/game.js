import { achList, achTotal, missionsDone, missionsAll, missionsHtml, recordsHtml, bell, noteRecord } from './extras.js';
import * as THREE from 'three';
import { G, add, fine, save, brl } from './state.js';
import { STATIONS, streetAt } from './route.js';
import { FEMALE, makePed, animPed } from './actors.js';
import { rnd } from './util.js';

const $ = id => document.getElementById(id);
const rint = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const pickR = a => a[Math.floor(Math.random() * a.length)];

/* ---------- catálogo ---------- */
export const ITEMS = [
  ...[['Top azul', '#6fb7ff'], ['Top amarelo', '#ffd66b'], ['Top verde', '#7ddfaa'], ['Top laranja', '#ff9a6b'], ['Top branco', '#ffffff'], ['Top lilás', '#b79cff']].map(([n, c], i) => ({ id: 'top' + i, cat: 'top', name: n, price: 28 + i * 2, col: c, emoji: '👚' })),
  ...[['Legging preta', '#3a3640'], ['Legging marinho', '#2f3b66'], ['Legging verde', '#1f6e5a'], ['Legging jeans', '#506080'], ['Legging vinho', '#6a2f5e']].map(([n, c], i) => ({ id: 'leg' + i, cat: 'legs', name: n, price: 35 + i * 3, col: c, emoji: '👖' })),
  ...[['Capacete rosa', '#ffd1e6', '#ff8fc6'], ['Capacete azul', '#cfe8ff', '#6fb7ff'], ['Capacete amarelo', '#fff2b0', '#ffc233'], ['Capacete verde', '#d8f5d0', '#4fbf7a'], ['Capacete preto', '#4a4452', '#ff8fc6']].map(([n, c, c2], i) => ({ id: 'hel' + i, cat: 'helmet', name: n, price: 45 + i * 5, col: c, col2: c2, emoji: '⛑️' })),
  ...[['Bike azul', '#6ab8f0'], ['Bike amarela', '#f0c14a'], ['Bike verde', '#7bd4a0'], ['Bike lilás', '#a98af0'], ['Bike branca', '#e8e8f0']].map(([n, c], i) => ({ id: 'bik' + i, cat: 'bike', name: n, price: 140 + i * 15, col: c, emoji: '🚲' })),
  { id: 'cesta', cat: 'basket', name: 'Cestinha de vime', price: 40, emoji: '🧺' },
  { id: 'bau', cat: 'bau', name: 'Baú de entrega (+30% nas corridas)', price: 120, emoji: '📦' }
];
const CATN = { top: 'Tops', legs: 'Calças', helmet: 'Capacetes', bike: 'Bikes', basket: 'Cestinha', bau: 'Baú de entrega' };
export const FOOD = [
  { id: 'agua', name: 'Água', price: 3, en: 8, emoji: '💧', cats: ['farmacia', 'suco', 'lanche', 'mercado', 'shopping'] },
  { id: 'suco', name: 'Suco de laranja', price: 7, en: 16, emoji: '🍊', cats: ['suco', 'lanche', 'shopping', 'mercado'] },
  { id: 'coco', name: 'Água de coco', price: 8, en: 14, emoji: '🥥', cats: ['suco'] },
  { id: 'pao', name: 'Pão de queijo', price: 5, en: 14, emoji: '🧀', cats: ['lanche', 'shopping'] },
  { id: 'cafe', name: 'Café com leite', price: 6, en: 10, emoji: '☕', cats: ['lanche', 'shopping'] },
  { id: 'lanche', name: 'Lanche natural', price: 14, en: 36, emoji: '🥪', cats: ['lanche', 'shopping', 'mercado'] },
  { id: 'acai', name: 'Açaí', price: 16, en: 32, emoji: '🍇', cats: ['suco', 'shopping'] },
  { id: 'fruta', name: 'Fruta', price: 4, en: 12, emoji: '🍌', cats: ['mercado', 'suco'] }
];
const CAT_NAME = { lanche: 'Lanchonete', suco: 'Sucos', roupas: 'Loja de roupas', bike: 'Bike Shop', farmacia: 'Farmácia', mercado: 'Mercado', shopping: 'Shopping', metro: 'Metrô' };
const SHOP_ITEMS = { roupas: ['top', 'legs', 'helmet'], bike: ['bike', 'basket', 'bau', 'helmet'], shopping: ['top', 'legs', 'helmet', 'bike', 'basket', 'bau'], online: ['top', 'legs', 'helmet', 'bike', 'basket', 'bau'] };

export const PREVIEW = {}; // itens só experimentados (não comprados)
export function palFromEquip() {
  const p = Object.assign({}, FEMALE), ex = {}, E = Object.assign({}, G.equip, PREVIEW), f = id => ITEMS.find(i => i.id === id);
  if (E.top && f(E.top)) p.top = f(E.top).col; if (E.legs && f(E.legs)) p.legs = f(E.legs).col;
  if (E.helmet && f(E.helmet)) { p.helmet = f(E.helmet).col; p.helmetStripe = f(E.helmet).col2; } if (E.bike && f(E.bike)) p.bike = f(E.bike).col;
  if (E.basket) ex.basket = true; if (E.bau) ex.bau = true; return { pal: p, extras: ex };
}

/* ---------- apps de entrega ---------- */
export const APPS = {
  ml: { name: 'Mercado Livre', col: '#ffe600', fg: '#2d2d2d', base: 5.5, km: 3.4, pick: ['Hub Mercado Livre', 'Agência parceira', 'Ponto de coleta'], what: 'pacote' },
  shopee: { name: 'Shopee', col: '#ee4d2d', fg: '#fff', base: 4.8, km: 3.0, pick: ['Ponto Shopee', 'Centro de envios', 'Loja parceira'], what: 'encomenda' },
  ifood: { name: 'iFood', col: '#ea1d2c', fg: '#fff', base: 4.2, km: 2.6, pick: ['Pizzaria Bella Massa', 'Hamburgueria do Zé', 'Padaria Pão Quente', 'Açaí da Praça', 'Restaurante Sabor Caseiro'], what: 'pedido de comida' },
  uber: { name: 'Uber Entrega', col: '#111111', fg: '#fff', base: 6.0, km: 3.2, pick: ['Farmácia Saúde', 'Floricultura Rosa', 'Mercadinho Central', 'Papelaria Bom Traço'], what: 'entrega' },
  n99: { name: '99 Entrega', col: '#ffcc00', fg: '#222', base: 5.0, km: 3.0, pick: ['Loja de Presentes', 'Confeitaria Doce Vida', 'Farmácia Popular', 'Autopeças Lima'], what: 'entrega' },
  keeta: { name: 'Keeta', col: '#ffd100', fg: '#222', base: 3.9, km: 2.5, pick: ['Sushi Kawai', 'Lanches da Vila', 'Marmitaria da Dona Rita', 'Sorveteria Gelato'], what: 'pedido' }
};
const STREETS = ['Rua das Flores', 'Rua Santa Clara', 'Av. Brasil', 'Rua do Comércio', 'Rua Bela Vista', 'Rua São Jorge', 'Rua das Palmeiras'];

export const Game = {
  energy: 100, online: {}, offers: [], offerSeq: 0, order: null, offerT: 0, panelOpen: false, ctx: null,
  init(scene, ctx) {
    this.ctx = ctx;
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#ec7fbf', transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false });
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, 22, 12, 1, true).translate(0, 11, 0), mat), new THREE.Mesh(new THREE.TorusGeometry(1.1, .1, 6, 20).rotateX(Math.PI / 2).translate(0, .15, 0), mat), new THREE.Mesh(new THREE.OctahedronGeometry(.6), mat));
    g.children[2].position.y = 3.2; g.visible = false; scene.add(g); this.marker = g; this.markerMat = mat;
    document.addEventListener('click', e => this.click(e));
    $('b-phone').onclick = () => this.phone(); $('b-shop').onclick = () => this.shop('online'); $('b-act').onclick = () => this.act();
  },
  /* ----- painel ----- */
  open(html) { const p = $('panel'); p.innerHTML = '<div class="card">' + html + '</div>'; p.hidden = false; this.panelOpen = true; },
  close() { $('panel').hidden = true; this.panelOpen = false; this.view = null; if (Object.keys(PREVIEW).length) { Object.keys(PREVIEW).forEach(k => delete PREVIEW[k]); this.ctx.dress(); } if (this.ctx.fitting) this.ctx.fitting(false); },
  click(e) {
    const b = e.target.closest('[data-g]'); if (!b) return; const [a, v] = b.dataset.g.split(':');
    if (a === 'close') this.close();
    else if (a === 'phone') this.phone();
    else if (a === 'app') this.app(v);
    else if (a === 'online') { this.online[v] = true; this.offerT = 2 + Math.random() * 3; this.app(v); }
    else if (a === 'offline') { delete this.online[v]; this.offers = this.offers.filter(o => o.app !== v); this.renderOffers(); this.app(v); }
    else if (a === 'onall') { Object.keys(APPS).forEach(k => this.online[k] = true); this.offerT = 1.5; this.phone(); this.ctx.banner('🟢 Online em todos os apps'); }
    else if (a === 'offall') { this.online = {}; this.offers = []; this.renderOffers(); this.phone(); }
    else if (a === 'accept') this.accept(+v);
    else if (a === 'refuse') { this.offers = this.offers.filter(o => o.id !== +v); this.renderOffers(); }
    else if (a === 'cancel') { this.clearNpc(); this.order = null; this.marker.visible = false; this.ctx.banner('Corrida cancelada'); this.phone(); }
    else if (a === 'shop') this.shop(v);
    else if (a === 'buy') this.buy(v);
    else if (a === 'try') this.tryOn(v);
    else if (a === 'mission') this.missionPanel();
    else if (a === 'dest') this.destPanel();
    else if (a === 'goto') { this.close(); this.ctx.go(v); }
    else if (a === 'untry') { delete PREVIEW[v]; this.ctx.dress(); this.shop(this.shopCat, this.shopName); }
    else if (a === 'eat') this.eat(v);
    else if (a === 'wear') this.wear(v);
    else if (a === 'bag') this.bag();
    else if (a === 'metro') this.metroGo(+v);
  },
  /* ----- celular ----- */
  phone() {
    this.view = 'phone';
    const apps = Object.entries(APPS).map(([k, a]) => '<button class="app" data-g="app:' + k + '" style="background:' + a.col + ';color:' + a.fg + '">' + a.name + (this.online[k] ? '<small>● online</small>' : '') + '</button>').join('');
    this.open('<div class="ph-top"><b>📱 Celular</b><span>' + brl(G.money) + ' · ⚡' + Math.round(this.energy) + '%</span><button data-g="close">✕</button></div><div class="apps">' + apps +
      '<button class="app" data-g="' + (Object.keys(this.online).length ? 'offall:' : 'onall:') + '" style="background:#1b8a4f;color:#fff;grid-column:1/-1">' + (Object.keys(this.online).length ? '🔴 Ficar offline em todos' : '🟢 Ficar online em todos os apps') + '<small>ofertas de todos aparecem juntas; você escolhe</small></button><button class="app" data-g="shop:online" style="background:#a78bfa;color:#fff">🛍️ Loja<small>itens para você e a bike</small></button><button class="app" data-g="bag:" style="background:#7be0a8;color:#0d3d27">🎒 Meus itens</button></div>' +
      '<p class="hint">Entregas feitas: ' + G.delivered + ' · Ganhos totais: ' + brl(G.earned) + ' · Multas: ' + brl(G.fines) + '</p><p class="hint">🏆 Conquistas (' + achList().length + '/' + achTotal() + '): ' + (achList().join(' · ') || 'ainda nenhuma — pedale!') + '</p>');
  },
  app(k) {
    this.view = 'app:' + k; const a = APPS[k], on = !!this.online[k];
    let body;
    if (this.order && this.order.app === k) body = this.orderHtml();
    else if (this.order) body = '<p>Você já está em uma corrida em outro app.</p>';
    else if (on) body = '<div class="spin">📡</div><p>Procurando entregas perto de você…</p><p class="hint">Pare ou pedale: as ofertas aparecem aqui em cima da tela.</p><button class="btn" data-g="offline:' + k + '">Ficar offline</button>';
    else body = '<p>Fique online para receber ofertas de ' + a.what + '.</p><button class="btn go" data-g="online:' + k + '">Ficar online</button>';
    this.open('<div class="ph-top" style="background:' + a.col + ';color:' + a.fg + '"><button data-g="phone" style="color:' + a.fg + '">‹</button><b>' + a.name + '</b><button data-g="close" style="color:' + a.fg + '">✕</button></div><div class="body">' + body + '</div>');
  },
  orderHtml() {
    const o = this.order, d = Math.max(0, Math.round(o.target - this.ctx.S()));
    return '<div class="offer"><b>' + (o.stage === 0 ? '📍 Retirar' : '🏠 Entregar') + '</b><br>' + (o.stage === 0 ? o.pickup : o.drop) + '<br><small>' + d + ' m · ' + brl(o.value) + '</small></div><p class="hint">Pare a bike perto do ponto (pilar brilhante) e toque no botão verde.</p><button class="btn" data-g="cancel:">Cancelar corrida</button>';
  },
  /* ----- ofertas ----- */
  makeOffer() {
    const ks = Object.keys(this.online); if (!ks.length) return;
    const k = ks[rint(0, ks.length - 1)], a = APPS[k], S = this.ctx.S(), dp = rint(180, 480), km = rint(5, 14) / 10 + Math.random() * .6;
    const sDrop = S + dp + km * 1000 * .55 + 120, scn = this.ctx.scene();
    const st = scn === 'route' ? streetAt(sDrop).cur : pickR(STREETS);
    this.offers.push({ id: ++this.offerSeq, app: k, pickup: pickR(a.pick), drop: st + ', ' + rint(12, 980), dp, km, value: Math.round((a.base + a.km * km) * 3.2 * (G.equip.bau ? 1.3 : 1) * (.9 + Math.random() * .3) * 100) / 100, sPick: S + dp, sDrop, life: 60 });
    if (this.offers.length > 4) this.offers.shift();
    this.renderOffers(); this.ctx.banner('📦 Nova oferta: ' + a.name);
  },
  renderOffers() {
    const o = $('offer'); if (!o) return;
    if (!this.offers.length || this.order) { o.hidden = true; return; }
    o.hidden = false; o.style.borderColor = '#ec7fbf';
    o.innerHTML = '<div class="oh" style="background:#ec7fbf;color:#fff">📦 Entregas disponíveis (' + this.offers.length + ')</div>' + this.offers.map(f => { const a = APPS[f.app];
      return '<div class="orow" style="border-left:6px solid ' + (a.col === '#111111' ? '#555' : a.col) + '"><div class="ob"><b>' + brl(f.value) + '</b> · ' + f.km.toFixed(1).replace('.', ',') + ' km · <small>' + a.name + '</small><br>📍 ' + f.pickup + ' (' + f.dp + ' m)<br>🏠 ' + f.drop + '</div><div class="oc"><button data-g="refuse:' + f.id + '">✕</button><button class="ok" data-g="accept:' + f.id + '">Aceitar</button></div></div>'; }).join('');
  },
  hideOffer() { $('offer').hidden = true; },
  accept(id) {
    const f = this.offers.find(x => x.id === id); if (!f) return; this.order = { app: f.app, pickup: f.pickup, drop: f.drop, value: f.value, stage: 0, target: f.sPick, sDrop: f.sDrop };
    this.offers = []; this.hideOffer(); this.markerMat.color.set(APPS[f.app].col === '#111111' ? '#ffffff' : APPS[f.app].col); this.ctx.banner('✅ Corrida aceita! Vá até ' + f.pickup); this.spawnNpc('shop', f.sPick);
    if (this.view && this.view.startsWith('app')) this.app(f.app);
  },
  /* ----- pessoas nos pontos de retirada e entrega ----- */
  spawnNpc(kind, target) {
    this.clearNpc(); const o = Object.assign({ fem: Math.random() < .5 }, kind === 'shop' ? { top: '#ff8a3d', pant: '#3a3640' } : { top: '#7aa7ff', pant: '#6b5a78' });
    const g = makePed((Math.random() * 1000) | 0, o); g.position.set(5.9, 0, -target - (kind === 'shop' ? 0 : 1.2)); g.rotation.y = -Math.PI / 2;
    const box = new THREE.Mesh(new THREE.BoxGeometry(.28, .22, .3), new THREE.MeshLambertMaterial({ color: kind === 'shop' ? '#e8b878' : '#ffffff' })); box.position.set(-.18, .95, .22); if (kind === 'shop') g.add(box);
    this.ctx.scene3d.add(g); this.npc = { g, kind, target, said: false, t: 0, react: 0 };
  },
  clearNpc() { if (this.npc) { this.ctx.scene3d.remove(this.npc.g); this.npc = null; } this.ho = null; },
  npcReact(text) { if (!this.npc) return; this.npc.react = 2.5; this.ctx.banner(text); },
  /** entrega o pacote: o pacote voa entre a ciclista e a pessoa, que dá um passo à frente, se inclina para pegar/entregar e depois vai embora andando */
  startHandover(kind) {
    const n = this.npc; if (!n) return; const me = this.ctx.meGroup(); n.g.rotation.order = 'YXZ';
    const pkg = new THREE.Mesh(new THREE.BoxGeometry(.3, .24, .32), new THREE.MeshLambertMaterial({ color: kind === 'pickup' ? '#e8b878' : '#ffffff' })); pkg.position.copy(n.g.position); pkg.position.y = 1.0; this.ctx.scene3d.add(pkg);
    if (kind === 'drop' && this.rackPkg) { me.remove(this.rackPkg); this.rackPkg = null; }
    this.ho = { kind, t: 0, pkg, from: pkg.position.clone() }; n.x0 = n.g.position.x; n.leave = false;
  },
  updateHandover(dt) {
    const h = this.ho, n = this.npc; if (!h || !n) { this.ho = null; return; } h.t += dt; const g = n.g, me = this.ctx.meGroup(), u = h.t, E = x => x * x * (3 - 2 * x), cl = (v, a, b) => Math.max(a, Math.min(b, v));
    const rider = new THREE.Vector3(me.position.x + .25, 1.05, me.position.z - .15);
    const k1 = E(cl(u / 1.0, 0, 1)), k2 = E(cl((u - 1.0) / 1.0, 0, 1)), k3 = cl((u - 2.0) / 1.6, 0, 1);
    // 1) a pessoa se aproxima e se inclina
    g.position.x = n.x0 - (n.x0 - 4.5) * k1 * (1 - k3 * 0) + (k3 > 0 ? (n.x0 - 4.5) * 0 : 0); g.rotation.x = .38 * k1 * (1 - cl((u - 2.0) / .5, 0, 1)); if (u < 1.0) animPed(g, u * 10);
    // 2) o pacote atravessa o espaço entre as duas pessoas
    const hand = new THREE.Vector3(g.position.x - .1, 1.0, g.position.z), A = h.kind === 'pickup' ? hand : rider, B = h.kind === 'pickup' ? rider : hand;
    h.pkg.position.lerpVectors(A, B, k2); h.pkg.position.y += Math.sin(Math.PI * k2) * .35;
    if (u >= 2.0 && !h.done) { h.done = true; if (h.kind === 'pickup') { const r = new THREE.Mesh(new THREE.BoxGeometry(.3, .24, .32), new THREE.MeshLambertMaterial({ color: '#e8b878' })); r.position.set(0, 1.12, -.42); me.add(r); this.rackPkg = r; this.ctx.scene3d.remove(h.pkg); } else { h.pkg.visible = true; } }
    // 3) agradece e vai embora andando para dentro do prédio
    if (u >= 2.0) { const w = cl((u - 2.4) / 1.8, 0, 1); g.rotation.y = -Math.PI / 2 + (Math.PI) * cl((u - 2.2) / .5, 0, 1) * 0; if (w > 0) { g.rotation.y = Math.PI / 2; g.position.x = 4.5 + w * 3.4; animPed(g, u * 10); g.rotation.x = 0; } else { g.position.y = Math.abs(Math.sin(u * 8)) * .06; } if (w >= 1) { if (h.kind === 'drop') this.ctx.scene3d.remove(h.pkg); this.clearNpc(); this.ho = null; } }
  },
  updateNpc(dt, S) {
    if (this.ho) { this.updateHandover(dt); if (this.ho) return; }
    const n = this.npc; if (!n) return; n.t += dt; const g = n.g, d = n.target - S;
    animPed(g, 0); g.position.y = Math.abs(Math.sin(n.t * 2.4)) * .03; g.rotation.y = -Math.PI / 2 + Math.sin(n.t * 1.6) * .25;
    if (!n.said && Math.abs(d) < 32 && d > -4) { n.said = true; this.ctx.banner(n.kind === 'shop' ? '🧑‍🍳 “Oi! Seu pedido está pronto, é aqui!”' : '🙋 “Oi! Sou eu quem pediu, pode entregar aqui!”'); }
    if (d < -35) this.clearNpc();
  },
  /* ----- paradas ----- */
  nearInfo() {
    const S = this.ctx.S(), o = this.order;
    if (o && Math.abs(o.target - S) < 9) return { kind: 'order', label: o.stage === 0 ? '📦 Retirar pedido' : '🏠 Entregar pedido' };
    const st = this.ctx.world.stopNear(S, 8); if (!st) return null;
    return st.cat === 'metro' ? { kind: 'metro', label: '🚇 Entrar no ' + st.name.replace('Estação ', 'metrô: '), st } : { kind: 'shop', label: '🛒 Parar: ' + st.name, st };
  },
  act() {
    const n = this.nearInfo(); if (!n) return;
    if (this.ctx.speed() > 1.2 && !this.ctx.embed) { this.ctx.banner('✋ Pare a bike primeiro (use −)'); return; }
    if (n.kind === 'order') this.orderStep(); else if (n.kind === 'metro') this.metro(n.st); else this.shop(n.st.cat, n.st.name);
  },
  orderStep() {
    const o = this.order;
    if (o.stage === 0) { this.ctx.banner('🧑‍🍳 “Aqui está! Boa entrega!” 📦'); this.startHandover('pickup'); o.stage = 1; o.target = o.sDrop; this.spawnNpcLater = 2.6; this.ctx.banner('📦 Pedido retirado! Entregue em ' + o.drop); }
    else { this.ctx.banner('🙋 “Obrigada! Que rápido! 😊”'); this.startHandover('drop'); const tip = Math.random() < .3 ? Math.round(Math.random() * 400) / 100 : 0; add(o.value + tip); G.delivered++; noteRecord('tip', o.value + tip); save(); this.ctx.banner('💰 Entrega concluída: +' + brl(o.value + tip) + (tip ? ' (gorjeta ' + brl(tip) + ')' : '')); this.order = null; this.marker.visible = false; this.offerT = 5 + Math.random() * 4; }
  },
  missionPanel() { this.view = 'mission'; this.open('<div class="ph-top"><button data-g="phone">‹</button><b>🎯 Missões de hoje</b><button data-g="close">✕</button></div><div class="body">' + missionsHtml() + '<h4>🏅 Seus recordes</h4><p class="hint">' + recordsHtml() + '</p></div>'); },
  destPanel() {
    const D = [['masp', '🎨 MASP – Av. Paulista'], ['se', '⛪ Catedral da Sé'], ['teatro', '🎭 Theatro Municipal'], ['ibira', '🌳 Parque Ibirapuera'], ['ponte', '🌉 Ponte Estaiada'], ['beach', '🏖️ Praia'], ['mountain', '🏔️ Montanhas'], ['field', '🌻 Campo'], ['forest', '🌲 Floresta'], ['sunset', '🌅 Pôr do sol']];
    this.view = 'dest'; this.open('<div class="ph-top"><button data-g="phone">‹</button><b>🗺️ Para onde vamos?</b><button data-g="close">✕</button></div><div class="body"><p class="hint">Você segue pedalando e o cenário muda pelo caminho. Metrô: use as estações da cidade.</p><div class="grid">' + D.map(d => '<button class="it" data-g="goto:' + d[0] + '"><span>' + d[1].split(' ')[0] + '</span>' + d[1].slice(3) + '<small>Ir pedalando</small></button>').join('') + '</div></div>');
  },
  /* ----- turistas nos pontos turísticos ----- */
  updateCrowd(S) {
    const TN = ['MASP', 'Catedral', 'Theatro', 'Oca', 'Obelisco', 'Ponte', 'Monumento'];
    this.crowd = this.crowd || new Map();
    for (const m of this.ctx.world.marksList()) {
      if (!TN.some(t => m.name.includes(t))) continue; const k = m.name + Math.round(m.s);
      if (!this.crowd.has(k) && m.s - S < 260 && m.s - S > -30) {
        const arr = []; for (let i = 0; i < 6; i++) {
          const g = makePed(m.s * 3 + i, { fem: i % 2 === 0 }); g.position.set(7.4 + (i % 3) * 1.1 + Math.random() * .6, 0, -(m.s - 10 + i * 4 + Math.random() * 2)); g.rotation.y = Math.PI / 2 + (Math.random() - .5) * .5;
          this.ctx.scene3d.add(g); arr.push({ g, ph: Math.random() * 6 }); }
        this.crowd.set(k, { arr, s: m.s });
      }
    }
    for (const [k, c] of this.crowd) { if (S - c.s > 70) { c.arr.forEach(o => this.ctx.scene3d.remove(o.g)); this.crowd.delete(k); continue; } c.arr.forEach(o => { animPed(o.g, 0); o.g.position.y = Math.abs(Math.sin(performance.now() / 700 + o.ph)) * .025; }); }
  },
  /* ----- lojas ----- */
  shop(cat, name) {
    this.view = 'shop:' + cat; this.shopCat = cat; this.shopName = name || (cat === 'online' ? 'Loja do ciclista' : CAT_NAME[cat]);
    const food = FOOD.filter(f => f.cats.includes(cat)), cats = SHOP_ITEMS[cat] || [];
    let h = '<div class="ph-top"><b>🛒 ' + this.shopName + '</b><span>' + brl(G.money) + '</span><button data-g="close">✕</button></div><div class="body">';
    if (food.length) h += '<h4>Para comer e beber</h4><div class="grid">' + food.map(f => '<button class="it" data-g="eat:' + f.id + '"><span>' + f.emoji + '</span>' + f.name + '<small>' + brl(f.price) + ' · +' + f.en + '⚡</small></button>').join('') + '</div>';
    cats.forEach(c => { h += '<h4>' + CATN[c] + '</h4><div class="grid">' + ITEMS.filter(i => i.cat === c).map(i => {
      const own = G.owned.includes(i.id); return '<button class="it ' + (own ? 'own' : '') + '" data-g="' + (own ? 'wear' : 'try') + ':' + i.id + '"><span style="' + (i.col ? 'color:' + i.col : '') + '">' + i.emoji + '</span>' + i.name + '<small>' + (own ? (G.equip[i.cat] === i.id ? '✔ vestindo' : 'Vestir') : brl(i.price)) + '</small></button>';
    }).join('') + '</div>'; });
    const pv = Object.keys(PREVIEW).map(k => ITEMS.find(i => i.id === PREVIEW[k])).filter(Boolean);
    if (pv.length) h = h.replace('<div class="body">', '<div class="body"><div class="fit">👗 <b>Provador</b> — você está experimentando:<br>' + pv.map(i => '<span>' + i.emoji + ' ' + i.name + '</span> <button class="btn" data-g="buy:' + i.id + '">Comprar ' + brl(i.price) + '</button> <button class="btn" data-g="untry:' + i.cat + '">Tirar</button>').join('<br>') + '</div>');
    else if (cats.length) h = h.replace('<div class="body">', '<div class="body"><p class="hint">🪞 Toque em um item para <b>experimentar</b> antes de comprar.</p>');
    h += '</div>'; this.open(h); if (this.ctx.fitting) this.ctx.fitting(cats.length > 0, cat);
  },
  tryOn(id) { const it = ITEMS.find(x => x.id === id); if (!it) return; PREVIEW[it.cat] = id; this.ctx.dress(); this.shop(this.shopCat, this.shopName); },
  eat(id) {
    const f = FOOD.find(x => x.id === id); if (G.money < f.price) { this.ctx.banner('Dinheiro insuficiente 😕'); return; }
    add(-f.price); this.energy = Math.min(100, this.energy + f.en); this.ctx.banner(f.emoji + ' ' + f.name + ': +' + f.en + '⚡ energia'); this.shop(this.shopCat, this.shopName);
  },
  buy(id) {
    const it = ITEMS.find(x => x.id === id); if (G.money < it.price) { this.ctx.banner('Dinheiro insuficiente 😕'); return; }
    add(-it.price); G.buys = (G.buys || 0) + 1; G.owned.push(id); G.equip[it.cat] = id; delete PREVIEW[it.cat]; save(); this.ctx.dress(); this.ctx.banner('🛍️ ' + it.name + ' comprado e vestido!'); this.shop(this.shopCat, this.shopName);
  },
  wear(id) { const it = ITEMS.find(x => x.id === id); G.equip[it.cat] = G.equip[it.cat] === id && it.cat !== 'top' ? null : id; save(); this.ctx.dress(); this.shop(this.shopCat, this.shopName); },
  bag() {
    this.view = 'bag'; const mine = ITEMS.filter(i => G.owned.includes(i.id));
    this.open('<div class="ph-top"><button data-g="phone">‹</button><b>🎒 Meus itens</b><button data-g="close">✕</button></div><div class="body">' + (mine.length ? '<div class="grid">' + mine.map(i => '<button class="it own" data-g="wear:' + i.id + '"><span style="color:' + (i.col || '#a78bfa') + '">' + i.emoji + '</span>' + i.name + '<small>' + (G.equip[i.cat] === i.id ? '✔ vestindo (toque p/ tirar)' : 'Vestir') + '</small></button>').join('') + '</div>' : '<p>Você ainda não comprou nada. Faça entregas e compre itens na loja! 🛍️</p>') + '</div>');
  },
  /* ----- metrô ----- */
  metro(st) {
    const here = STATIONS.find(s => s.name === st.name), S = this.ctx.S(), next = STATIONS.filter(s => s.name !== here.name).sort((a, b) => Math.abs(a.m - here.m) - Math.abs(b.m - here.m));
    this.view = 'metro';
    this.open('<div class="ph-top" style="background:#1d4fa3;color:#fff"><b>🚇 ' + here.name + '</b><span>' + here.line + '</span><button data-g="close" style="color:#fff">✕</button></div><div class="body"><p>Corte caminho! Escolha a estação de destino (leva a bike junto):</p>' +
      (next.length ? next.map(s => { const km = Math.abs(s.m - here.m) / 1000, price = Math.round((4.4 + km * .15) * 100) / 100; return '<button class="it wide" data-g="metro:' + s.m + '"><span>🚇</span>' + (s.m < here.m ? '⬅ ' : '➡ ') + s.name + '<small>' + s.line + ' · ' + km.toFixed(1).replace('.', ',') + ' km · ' + brl(price) + '</small></button>'; }).join('') : '<p>Esta é a última estação da rota.</p>') + '</div>');
  },
  metroGo(m) {
    const here = STATIONS.reduce((a, s) => Math.abs(s.m - this.ctx.S()) < Math.abs(a.m - this.ctx.S()) ? s : a), dest = STATIONS.find(s => s.m === m), km = Math.abs(m - here.m) / 1000, price = Math.round((4.4 + km * .15) * 100) / 100;
    if (G.money < price) { this.ctx.banner('Dinheiro insuficiente para a passagem 😕'); return; }
    add(-price); this.close(); this.order = null; this.marker.visible = false; this.ctx.metro(dest, km);
  },
  /* ----- laço do jogo ----- */
  update(dt, S, vNow) {
    this.energy = Math.max(0, this.energy - Math.abs(vNow) * dt * .0042);
    if (Object.keys(this.online).length && !this.order && this.offers.length < 4 && this.ctx.ride()) { this.offerT -= dt; if (this.offerT <= 0) { this.makeOffer(); this.offerT = 7 + Math.random() * 8; } }
    if (this.offers.length) { let ch = false; this.offers.forEach(f => f.life -= dt); const n0 = this.offers.length; this.offers = this.offers.filter(f => f.life > 0); if (this.offers.length !== n0) this.renderOffers(); }
    if (this.spawnNpcLater > 0) { this.spawnNpcLater -= dt; if (this.spawnNpcLater <= 0 && this.order && !this.ho) this.spawnNpc('cust', this.order.target); else if (this.spawnNpcLater <= 0 && this.ho) this.spawnNpcLater = .3; }
    this.updateNpc(dt, S); this.updateCrowd(S);
    const o = this.order;
    if (o) {
      if (S > o.target + 25) { this.ctx.banner('❌ Você passou do ponto! Corrida cancelada'); this.clearNpc(); this.order = null; this.marker.visible = false; }
      else { this.marker.visible = Math.abs(o.target - S) < 240; this.marker.position.set(5.4, 0, -o.target); this.marker.children[2].rotation.y += dt * 2; }
    }
    const oc = $('order'); if (o) { oc.hidden = false; oc.textContent = (o.stage === 0 ? '📦 Retirar: ' + o.pickup : '🏠 Entregar: ' + o.drop) + ' · ' + Math.max(0, Math.round(o.target - S)) + ' m · ' + brl(o.value); } else oc.hidden = true;
    const n = this.nearInfo(), b = $('b-act'); b.hidden = !n || !this.ctx.ride(); if (n) b.textContent = n.label;
    $('hud-money').textContent = brl(G.money) + ' · ⚡' + Math.round(this.energy) + '%';
  },
  maxKmh() { return this.energy <= 0 ? 10 : 45; }
};
