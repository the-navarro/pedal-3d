/* Tela Saúde: dados reais da planilha via API (Apps Script). Mounjaro/Peso: registro nas telas do próprio Apps Script. */
import { achList, achTotal } from './extras.js';
import { G, save, brl } from './state.js';
import { Api } from './api.js';

const S = { app: null, saude: null, err: '', busy: false, msg: '' };
const f1 = v => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const mins = t => { const p = String(t || '0:0').split(':').map(Number); return (p[0] || 0) + (p[1] || 0) / 60; };
const dstr = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const ring = (v, m, c, t, u) => { const p = Math.min(1, v / (m || 1)), R = 30, L = 2 * Math.PI * R;
  return '<div class="ring"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="' + R + '" fill="none" stroke="#f1e6f5" stroke-width="9"/><circle cx="40" cy="40" r="' + R + '" fill="none" stroke="' + c + '" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + (L * p).toFixed(1) + ' ' + L.toFixed(1) + '" transform="rotate(-90 40 40)"/></svg><b>' + v + '</b><small>' + u + '</small><span>' + t + '</span></div>'; };

export async function load(refresh) {
  if (!Api.ok || S.busy) return; S.busy = true; S.err = '';
  try { [S.app, S.saude] = await Promise.all([Api.call('getAppData'), Api.call('getSaudeData')]); }
  catch (e) { S.err = e.message || String(e); }
  S.busy = false; refresh && refresh();
}

/* ---- progresso do jogo na planilha (aba Jogo3D) ---- */
const KEYS = ['money', 'owned', 'equip', 'delivered', 'earned', 'fines', 'km', 'ach', 'visited', 'flags'];
let lastPush = '';
export async function syncGame() {
  if (!Api.ok) return;
  try {
    const snap = {}; KEYS.forEach(k => snap[k] = G[k]); const js = JSON.stringify(snap);
    if (js === lastPush) return; lastPush = js; await Api.call('saveGame', snap);
  } catch (e) { lastPush = ''; }
}
export async function pullGame() {
  if (!Api.ok) return false;
  try { const r = await Api.call('getGame'); if (r && (r.earned || 0) > (G.earned || 0)) { KEYS.forEach(k => { if (r[k] !== undefined) G[k] = r[k]; }); save(); return true; } } catch (e) {}
  return false;
}

export function html() {
  const head = '<div class="ph-top" style="background:#7be0a8;color:#0d3d27"><button data-g="phone">‹</button><b>💚 Saúde</b><button data-g="close">✕</button></div><div class="body">';
  if (!Api.ok) return head + '<p>Conecte o app à sua planilha para ver treinos, Mounjaro e peso.</p>' + cfgForm() + '</div>';
  let h = head;
  if (S.err) h += '<p class="hint" style="color:#b0003a">⚠️ ' + S.err + '</p>';
  if (!S.app && !S.err) h += '<p class="hint">Carregando da planilha…</p>';
  if (S.app) {
    const W = S.app.workouts.filter(w => w.type === 'Bicicleta'), st = S.app.settings, hoje = dstr(new Date());
    const dd = w => String(w.createdAt || '').slice(0, 10), td = W.filter(w => dd(w) === hoje);
    const tm = Math.round(td.reduce((a, w) => a + mins(w.time), 0)), km = td.reduce((a, w) => a + w.distance, 0), kc = Math.round(td.reduce((a, w) => a + w.calories, 0));
    h += '<h4>Treino de hoje</h4><div class="rings">' + ring(tm, st.time, '#ec7fbf', 'tempo', 'min') + ring(+f1(km).replace(',', '.'), st.distance, '#7ac0f0', 'distância', 'km') + ring(kc, st.calories, '#ffcf5a', 'energia', 'kcal') + '</div>';
    const last = W.slice(-7), mx = Math.max(...last.map(w => mins(w.time)), 1);
    h += '<h4>Últimos treinos (minutos)</h4><div class="hbars">' + last.map(w => '<div class="hb"><i style="height:' + Math.round(mins(w.time) / mx * 56) + 'px;background:' + (mins(w.time) >= st.time ? '#ec7fbf' : '#c9b2f2') + '"></i><small>#' + w.id + '</small></div>').join('') + '</div>';
    h += '<p class="hint">' + W.length + ' treinos de bike · ' + f1(W.reduce((a, w) => a + w.distance, 0)) + ' km no total</p>';
    const ses = G.ses || { sec: 0, m: 0 };
    h += '<div class="mini"><b>🚲 Pedalada no 3D</b><br><small>' + Math.floor(ses.sec / 60) + ' min · ' + f1(ses.m / 1000) + ' km desde o último registro</small><button class="btn" data-g="wsave:">Salvar na planilha</button></div>';
  }
  if (S.saude) {
    const mj = [...S.saude.mounjaro].sort((a, b) => b.when.localeCompare(a.when)), p = [...S.saude.peso].sort((a, b) => a.date.localeCompare(b.date)), c = S.saude.config;
    h += '<h4>💉 Mounjaro</h4><div class="mini">' + (mj.length ? '<b>Última: ' + mj[0].when.slice(0, 10).split('-').reverse().join('/') + ' · ' + String(mj[0].dose).replace('.', ',') + ' mg</b>' + mj.slice(0, 3).map(x => '<div class="li"><span>' + x.when.slice(5, 10).split('-').reverse().join('/') + '</span><span>' + x.dose + ' mg</span><span>ponto ' + x.site + '</span></div>').join('') : 'Sem aplicações registradas.') + '</div>';
    const alt = (+c.alturaCm || 0) / 100;
    h += '<h4>⚖️ Peso e IMC</h4><div class="mini">' + (p.length ? '<b>' + f1(p[p.length - 1].kg) + ' kg' + (alt ? ' · IMC ' + f1(p[p.length - 1].kg / (alt * alt)) : '') + '</b> <small>(' + (f1(p[p.length - 1].kg - p[0].kg)) + ' kg desde o início)</small>' + spark(p.map(x => x.kg)) : 'Sem pesos registrados.') + '</div>';
  }
  h += '<button class="btn" data-g="open:">Abrir telas de Saúde (Apps Script)</button> <button class="btn" data-g="reload:">↻ Atualizar</button>';
  h += '<h4>🏆 Conquistas</h4><div class="chips2">' + (achList().map(t => '<span>' + t + '</span>').join('') || '<span>Ainda nenhuma — pedale!</span>') + '</div><small>' + achList().length + ' de ' + achTotal() + '</small>';
  h += '<details style="margin-top:10px"><summary class="hint">Conexão com a planilha</summary>' + cfgForm(true) + '</details>';
  return h + '</div>';
}
function spark(v) { const lo = Math.min(...v) - .3, hi = Math.max(...v) + .3, n = v.length;
  return '<svg viewBox="0 0 280 54" class="line"><polyline points="' + v.map((y, i) => (n > 1 ? i * 280 / (n - 1) : 140).toFixed(0) + ',' + (50 - (y - lo) / (hi - lo) * 46).toFixed(0)).join(' ') + '" fill="none" stroke="#7ac0f0" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>'; }
function cfgForm(has) {
  return '<div class="mini"><small>URL do app (termina em /exec)</small><input id="api-url" style="width:100%" placeholder="https://script.google.com/macros/s/…/exec"><small>Token (da função criarTokenApi)</small><input id="api-token" type="password" style="width:100%"><button class="btn" data-g="apisave:">Conectar</button>' + (has ? ' <button class="btn" data-g="apiclear:">Desconectar</button>' : '') + '</div>';
}

/** ações do painel; devolve true se tratou */
export function act(a, v, refresh, ctx) {
  const url = () => document.getElementById('api-url'), tok = () => document.getElementById('api-token');
  if (a === 'apisave') { if (!url().value.trim() || !tok().value.trim()) return true; Api.set(url().value, tok().value); S.app = S.saude = null; refresh(); load(refresh); pullGame().then(() => syncGame()); return true; }
  if (a === 'apiclear') { Api.clear(); S.app = S.saude = null; refresh(); return true; }
  if (a === 'reload') { S.app = S.saude = null; refresh(); load(refresh); return true; }
  if (a === 'open') { try { window.open(JSON.parse(localStorage.getItem('pedal_api_v1')).url, '_blank'); } catch (e) {} return true; }
  if (a === 'wsave') {
    const ses = G.ses || { sec: 0, m: 0 }; if (ses.sec < 60) { ctx && ctx.banner('Pedale pelo menos 1 minuto antes de salvar'); return true; }
    const sec = Math.round(ses.sec), km = Math.round(ses.m / 10) / 100;
    Api.call('saveWorkout', { type: 'Bicicleta', time: String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'), distance: km, calories: Math.round(km * 15 * 10) / 10, mood: 'Bem 🙂', notes: 'Pedalada no Pedal 3D' })
      .then(() => { G.ses = { sec: 0, m: 0 }; save(); ctx && ctx.banner('✅ Treino salvo na planilha'); S.app = null; refresh(); load(refresh); })
      .catch(e => ctx && ctx.banner('⚠️ ' + e.message));
    return true;
  }
  return false;
}
