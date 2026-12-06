import { achList, achTotal } from './extras.js';
import { G } from './state.js';
/* Telas de saúde (DEMO com dados de exemplo; depois ligam na planilha via API) */
const DEMO = {
  metas: { min: 45, km: 15, kcal: 224 },
  hoje: { min: 38, km: 11.4, kcal: 171 },
  semana: [['S', 30, 9.1], ['T', 45, 14.8], ['Q', 0, 0], ['Q', 52, 16.2], ['S', 41, 12.5], ['S', 60, 19.0], ['D', 38, 11.4]],
  mounjaro: { dose: '5 mg', prox: 'sex, 12/12', hist: [['21/11', '5 mg', 'Abdômen'], ['28/11', '5 mg', 'Coxa'], ['05/12', '5 mg', 'Braço']] },
  peso: { altura: 1.65, serie: [82.4, 81.9, 81.5, 81.2, 80.6, 80.3, 79.8] },
  titulos: ['Primeiros 10 km', '5 entregas', 'Visitou o Ibirapuera', 'Semana completa']
};
const ring = (v, m, c, t, u) => { const p = Math.min(1, v / m), R = 30, L = 2 * Math.PI * R;
  return '<div class="ring"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="' + R + '" fill="none" stroke="#f1e6f5" stroke-width="9"/><circle cx="40" cy="40" r="' + R + '" fill="none" stroke="' + c + '" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + (L * p).toFixed(1) + ' ' + L.toFixed(1) + '" transform="rotate(-90 40 40)"/></svg><b>' + v + '</b><small>' + u + '</small><span>' + t + '</span></div>'; };
export function saudeHtml() {
  const d = DEMO, h = d.hoje, m = d.metas, mx = Math.max(...d.semana.map(x => x[1]), 1);
  const bars = d.semana.map(([n, min]) => '<div class="hb"><i style="height:' + Math.round(min / mx * 56) + 'px;background:' + (min >= m.min ? '#ec7fbf' : '#c9b2f2') + '"></i><small>' + n + '</small></div>').join('');
  const ps = d.peso.serie, atual = ps[ps.length - 1], imc = (atual / (d.peso.altura ** 2)).toFixed(1), lo = Math.min(...ps) - .5, hi = Math.max(...ps) + .5;
  const pts = ps.map((v, i) => (i * 280 / (ps.length - 1)).toFixed(0) + ',' + (50 - (v - lo) / (hi - lo) * 46).toFixed(0)).join(' ');
  return '<div class="ph-top" style="background:#7be0a8;color:#0d3d27"><button data-g="phone">‹</button><b>💚 Saúde <small>(demonstração)</small></b><button data-g="close">✕</button></div><div class="body">' +
    '<h4>Treino de hoje</h4><div class="rings">' + ring(h.min, m.min, '#ec7fbf', 'tempo', 'min') + ring(h.km, m.km, '#7ac0f0', 'distância', 'km') + ring(h.kcal, m.kcal, '#ffcf5a', 'energia', 'kcal') + '</div>' +
    '<h4>Semana (minutos)</h4><div class="hbars">' + bars + '</div>' +
    '<h4>💉 Mounjaro</h4><div class="mini"><b>Dose atual ' + d.mounjaro.dose + '</b><br><small>Próxima aplicação: ' + d.mounjaro.prox + '</small>' + d.mounjaro.hist.map(x => '<div class="li"><span>' + x[0] + '</span><span>' + x[1] + '</span><span>' + x[2] + '</span></div>').join('') + '<button class="btn" disabled>+ Registrar dose</button></div>' +
    '<h4>⚖️ Peso e IMC</h4><div class="mini"><b>' + atual.toFixed(1) + ' kg · IMC ' + imc + '</b> <small>(' + (imc < 25 ? 'normal' : imc < 30 ? 'sobrepeso' : 'obesidade') + ') · ' + (atual - ps[0]).toFixed(1) + ' kg no período</small><svg viewBox="0 0 280 54" class="line"><polyline points="' + pts + '" fill="none" stroke="#7ac0f0" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg><button class="btn" disabled>+ Registrar peso</button></div>' +
    '<h4>🏆 Conquistas</h4><div class="chips2">' + (achList().map(t => '<span>' + t + '</span>').join('') || '<span>Ainda nenhuma — pedale!</span>') + '</div><small>' + achList().length + ' de ' + achTotal() + '</div>' +
    '<p class="hint">Dados de exemplo. Quando o Apps Script virar API, esta tela mostra os seus dados reais.</p></div>';
}
