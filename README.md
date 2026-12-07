# Pedal 3D 🚲

App de treinos da Lary, hospedado no **GitHub Pages**. O Apps Script só guarda e entrega os dados (JSON).

- `index.html` — o app completo (treinos, histórico, recordes, Mounjaro, peso, modo treino). Fala com a planilha pela API.
- `3d/` — o cenário 3D do ciclista (Three.js), exibido dentro do Modo treino (`3d/index.html?embed=1`). Também abre sozinho como jogo em `3d/index.html`.
- `apps-script/Api.gs` — API JSON para colar no Apps Script, junto do `Código.gs` e do `Saude.gs`.

## Configurar o Apps Script
1. Crie o arquivo `Api.gs` e cole `apps-script/Api.gs`.
2. No `Código.gs`, troque a `doGet` inteira por:
```js
function doGet(e) {
  if (e && e.parameter && e.parameter.action) return apiHandle_(e.parameter);
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle(APP_CONFIG.APP_NAME)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1');
}
```
   (ou, se o `Index.html` não ficar mais no Apps Script, pode devolver um texto simples.)
3. Rode `criarTokenApi` uma vez e copie o token (Execuções → registro).
4. Implantar → Gerenciar implantações → Editar → **Nova versão**. Acesso: "Qualquer pessoa".
5. Abra o app no GitHub Pages, cole a URL `/exec` e o token na tela "Conectar à planilha".
