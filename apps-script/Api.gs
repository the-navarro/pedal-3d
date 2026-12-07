/**
 * API JSON para o app 3D (Pedal 3D). Arquivo NOVO: crie "Api.gs" e cole tudo.
 * Não altera suas funções existentes (getAppData, saveWorkout, deleteWorkout, Saude.gs).
 *
 * PASSOS:
 * 1) No Código.gs, SUBSTITUA a função doGet inteira por esta:
 *
 *    function doGet(e) {
 *      if (e && e.parameter && e.parameter.action) return apiHandle_(e.parameter);
 *      return HtmlService.createHtmlOutputFromFile('Index')
 *        .setTitle(APP_CONFIG.APP_NAME)
 *        .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1');
 *    }
 *
 * 2) Rode UMA vez a função  criarTokenApi  (menu Executar). Veja o token em Execuções/Registros.
 * 3) Implantar > Gerenciar implantações > Editar > Nova versão > Implantar.
 * 4) No app 3D, cole a URL /exec e o token quando ele pedir.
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
  try { p = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return apiOut_({ ok: false, error: 'JSON inválido' }); }
  return apiHandle_(p);
}

function apiHandle_(p) {
  try {
    // Token só é exigido se você criar a propriedade EXIGIR_TOKEN = sim (Propriedades do script).
    const props = PropertiesService.getScriptProperties();
    if (props.getProperty('EXIGIR_TOKEN') === 'sim' && String(p.token || '') !== props.getProperty('API_TOKEN')) return apiOut_({ ok: false, error: 'Token inválido' });
    const d = p.data || {};
    switch (String(p.action)) {
      case 'getAppData':          return apiOut_({ ok: true, data: getAppData() });
      case 'saveWorkout':         return apiOut_({ ok: true, data: saveWorkout(d) });
      case 'deleteWorkout':       return apiOut_({ ok: true, data: deleteWorkout(d.id || p.id) });
      case 'getSaudeData':        return apiOut_({ ok: true, data: getSaudeData() });
      case 'saveMounjaroDose':    return apiOut_({ ok: true, data: saveMounjaroDose(d) });
      case 'deleteMounjaroDose':  return apiOut_({ ok: true, data: deleteMounjaroDose(d.id || p.id) });
      case 'savePeso':            return apiOut_({ ok: true, data: savePeso(d) });
      case 'deletePeso':          return apiOut_({ ok: true, data: deletePeso(d.id || p.id) });
      case 'saveSaudeConfig':     return apiOut_({ ok: true, data: saveSaudeConfig(d) });
      case 'getGame':             return apiOut_({ ok: true, data: apiGame_(null) });
      case 'saveGame':            return apiOut_({ ok: true, data: apiGame_(d) });
      default:                    return apiOut_({ ok: false, error: 'Ação desconhecida' });
    }
  } catch (err) {
    return apiOut_({ ok: false, error: String(err && err.message || err) });
  }
}

function apiOut_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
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
