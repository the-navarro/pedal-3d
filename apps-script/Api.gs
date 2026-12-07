/**
 * API JSON para o app no GitHub Pages. Arquivo "Api.gs" (substitua o conteúdo inteiro).
 * Não altera suas funções existentes (getAppData, saveWorkout, deleteWorkout, Saude.gs).
 *
 * Funciona por POST (fetch) e também por GET com "callback" (JSONP), que não depende de CORS.
 * Token: NÃO é exigido, a menos que você crie a propriedade de script EXIGIR_TOKEN = sim.
 */

function criarTokenApi() {
  const props = PropertiesService.getScriptProperties();
  let t = props.getProperty('API_TOKEN');
  if (!t) { t = Utilities.getUuid().replace(/-/g, ''); props.setProperty('API_TOKEN', t); }
  Logger.log('SEU TOKEN: ' + t);
  return t;
}

function doPost(e) {
  let p = {};
  try { p = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return apiOut_({ ok: false, error: 'JSON inválido' }, ''); }
  return apiHandle_(p);
}

/** Chamado pelo doGet do Código.gs quando vem ?action=... */
function apiHandle_(p) {
  return apiOut_(apiRoute_(p), p && p.callback);
}

function apiRoute_(p) {
  try {
    const props = PropertiesService.getScriptProperties();
    if (props.getProperty('EXIGIR_TOKEN') === 'sim' && String(p.token || '') !== props.getProperty('API_TOKEN')) return { ok: false, error: 'Token inválido' };
    let d = p.data || {};
    if (typeof d === 'string') { try { d = JSON.parse(d); } catch (err) { d = {}; } }
    switch (String(p.action)) {
      case 'getAppData':          return { ok: true, data: getAppData() };
      case 'saveWorkout':         return { ok: true, data: saveWorkout(d) };
      case 'deleteWorkout':       return { ok: true, data: deleteWorkout(d.id || p.id) };
      case 'getSaudeData':        return { ok: true, data: getSaudeData() };
      case 'saveMounjaroDose':    return { ok: true, data: saveMounjaroDose(d) };
      case 'deleteMounjaroDose':  return { ok: true, data: deleteMounjaroDose(d.id || p.id) };
      case 'savePeso':            return { ok: true, data: savePeso(d) };
      case 'deletePeso':          return { ok: true, data: deletePeso(d.id || p.id) };
      case 'saveSaudeConfig':     return { ok: true, data: saveSaudeConfig(d) };
      case 'getGame':             return { ok: true, data: apiGame_(null) };
      case 'saveGame':            return { ok: true, data: apiGame_(d) };
      default:                    return { ok: false, error: 'Ação desconhecida' };
    }
  } catch (err) {
    return { ok: false, error: String(err && err.message || err) };
  }
}

function apiOut_(o, cb) {
  const json = JSON.stringify(o);
  if (cb && /^[A-Za-z0-9_.]+$/.test(String(cb))) {
    return ContentService.createTextOutput(String(cb) + '(' + json + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

/** Progresso do jogo 3D (dinheiro, itens, conquistas) numa aba própria "Jogo3D". */
function apiGame_(save) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('Jogo3D');
  if (!sh) { sh = ss.insertSheet('Jogo3D'); sh.getRange(1, 1, 1, 2).setValues([['Campo', 'Valor']]); sh.getRange(2, 1).setValue('estado'); }
  if (save) {
    const lock = LockService.getDocumentLock(); lock.waitLock(10000);
    try { sh.getRange(2, 2).setValue(JSON.stringify(save)); } finally { lock.releaseLock(); }
    return { saved: true };
  }
  const v = sh.getRange(2, 2).getValue();
  return v ? JSON.parse(v) : null;
}
