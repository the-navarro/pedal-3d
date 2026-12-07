/** Progresso salvo: dinheiro, itens, equipamento. */
const KEY = 'lary_game_v1';
const def = { money: 10, owned: [], equip: {}, delivered: 0, earned: 0, fines: 0 };
export const G = Object.assign({}, def, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
let listeners = [];
export const onChange = f => listeners.push(f);
if (G.money < 10) G.money = 10; // ajuda inicial: sempre dá para pagar a primeira passagem
export function save() { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) {} listeners.forEach(f => f()); }
export function add(v) { G.money = Math.round((G.money + v) * 100) / 100; if (v > 0) G.earned += v; save(); }
export function fine(v) { G.money = Math.max(0, Math.round((G.money - v) * 100) / 100); G.fines += v; save(); }
export const brl = v => 'R$ ' + Number(v).toFixed(2).replace('.', ',');
