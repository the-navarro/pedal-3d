/* Cliente da API do Apps Script (JSON). URL e token ficam só neste aparelho. */
const K = 'pedal_api_v1';
const cfg = (() => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } })();
export const Api = {
  get ok() { return !!(cfg.url && cfg.token); },
  set(url, token) { cfg.url = url.trim(); cfg.token = token.trim(); localStorage.setItem(K, JSON.stringify(cfg)); },
  clear() { localStorage.removeItem(K); delete cfg.url; delete cfg.token; },
  async call(action, data) {
    if (!this.ok) throw new Error('API não configurada');
    const r = await fetch(cfg.url, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, token: cfg.token, data: data || {} }) });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'Erro na API');
    return j.data;
  }
};
