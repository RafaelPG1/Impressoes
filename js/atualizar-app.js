/*
 * atualizar-app.js — atualização do app Android (APK), sem sair do app.
 *
 * Só roda dentro do APK: o fluxo do GitHub cria js/apk.js (window.IMPRESSOES_APK = { repo, versao }) na hora de
 * montar o app. No navegador (GitHub Pages) esse arquivo não existe e nada acontece: o site já abre sempre atualizado.
 *
 * Como funciona: o app consulta a release "apk-latest" do repositório ao abrir, a cada 5 minutos e quando você volta
 * para ele. Se o número da release for maior que o do app, aparece "Há uma versão nova do app". Tocar em Atualizar
 * baixa o APK em SEGUNDO PLANO (plugin InstalarApk, que usa o DownloadManager do Android: continua com o app fechado
 * e mostra a barra nas notificações). Aqui aparece um anel com a porcentagem; ao terminar vira "Instalar" e abre o
 * instalador do Android, onde você confirma. O Android não permite instalar sem esse toque.
 */
(function () {
  'use strict';
  const apk = window.IMPRESSOES_APK;
  const plugin = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.InstalarApk;
  const aviso = document.getElementById('aviso-app');
  if (!apk || !plugin || !aviso) return;

  const texto = document.getElementById('aviso-app-texto');
  const botao = document.getElementById('aviso-app-botao');
  const anel = document.getElementById('aviso-app-anel');
  let baixar = '';      // endereço do APK novo
  let tamanhoApk = 0;   // bytes, da release (usado se o Android não souber o total)
  let sondagem = null;
  let dica = null;

  function avisar(msg, ms) {
    clearTimeout(dica);
    texto.textContent = msg;
    dica = setTimeout(function () { if (botao.dataset.modo === 'novo') texto.textContent = 'Há uma versão nova do app.'; }, ms || 12000);
  }

  function porcentagem(e) {
    const total = e.total > 0 ? e.total : tamanhoApk;
    return total > 0 ? Math.max(0, Math.min(100, Math.round((e.recebido / total) * 100))) : -1;
  }

  // Mostra o anel (baixando) ou o botão (atualizar / instalar / tentar de novo).
  function mostrar(modo, pct) {
    aviso.hidden = false;
    const baixando = modo === 'baixando';
    anel.hidden = !baixando;
    anel.classList.toggle('indeterminado', baixando && pct < 0);
    if (baixando) {
      anel.style.setProperty('--p', pct < 0 ? 25 : pct);
      anel.setAttribute('aria-valuenow', pct < 0 ? '' : String(pct));
      anel.querySelector('b').textContent = pct < 0 ? '' : pct + '%';
    }
    botao.hidden = baixando;
    if (baixando) texto.textContent = pct >= 0 ? 'Baixando… pode sair do app' : 'Baixando…';
    else if (modo === 'pausado') texto.textContent = 'Sem internet. Continua sozinho.';
    else if (modo === 'pronto') { texto.textContent = 'Atualização baixada.'; botao.textContent = 'Instalar'; }
    else if (modo === 'erro') { texto.textContent = 'Falha no download.'; botao.textContent = 'Tentar de novo'; }
    else { texto.textContent = 'Há uma versão nova do app.'; botao.textContent = 'Atualizar'; }
    botao.disabled = false;
    botao.dataset.modo = modo;
    if (modo === 'pausado') { botao.hidden = true; anel.hidden = false; }
  }

  function aplicar(e) {
    if (e.situacao === 'baixando') { mostrar(e.pausado ? 'pausado' : 'baixando', porcentagem(e)); iniciarSondagem(); }
    else {
      pararSondagem();
      if (e.situacao === 'pronto') mostrar('pronto');
      else if (e.situacao === 'erro') mostrar('erro');
    }
    return e;
  }
  function consultar() { return plugin.estado().then(aplicar); }
  function iniciarSondagem() { if (!sondagem) sondagem = setInterval(function () { if (!document.hidden) consultar().catch(function () {}); }, 700); }
  function pararSondagem() { clearInterval(sondagem); sondagem = null; }

  function buscarRelease() {
    return fetch('https://api.github.com/repos/' + apk.repo + '/releases/tags/apk-latest', { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
      .then(function (rel) {
        const n = /1\.0\.(\d+)/.exec(rel.name || '');
        const arq = (rel.assets || []).filter(function (a) { return /\.apk$/.test(a.name); })[0];
        if (!n || !arq) throw new Error('formato');
        baixar = arq.browser_download_url;
        tamanhoApk = arq.size || 0;
        return Number(n[1]);
      });
  }

  function verificar() {
    return buscarRelease().then(function (publicada) {
      const ocupado = botao.dataset.modo === 'baixando' || botao.dataset.modo === 'pausado' || botao.dataset.modo === 'pronto';
      if (publicada > apk.versao && !ocupado) mostrar('novo');
    }, function () { /* sem internet ou limite do GitHub: tenta de novo daqui a pouco */ });
  }

  botao.addEventListener('click', function () {
    if (botao.dataset.modo === 'pronto') {
      plugin.instalar().catch(function (erro) {
        const m = erro && erro.message;
        avisar(m === 'permissao'
          ? 'Libere "Instalar apps desconhecidos" para o Impressões na tela que abriu, volte ao app e toque em Instalar de novo.'
          : (m || 'Não foi possível abrir o instalador.'), 15000);
      });
      return;
    }
    if (!baixar) { avisar('Verificando…', 4000); verificar(); return; }
    botao.disabled = true;
    plugin.baixar({ url: baixar }).then(aplicar, function (erro) {
      botao.disabled = false;
      avisar((erro && erro.message) || 'Não foi possível baixar a atualização.', 10000);
    });
  });

  // Reabriu o app no meio do download (ou ele terminou com o app fechado): mostra onde parou.
  plugin.estado().then(aplicar, function () {});
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    consultar().catch(function () {});
    verificar();
  });
  setTimeout(verificar, 4000);
  setInterval(function () { if (!document.hidden) verificar(); }, 5 * 60 * 1000);
})();
