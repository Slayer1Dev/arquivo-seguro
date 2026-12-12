// Janela de decisão. O service worker valida a escolha e o prazo pelo registro persistido.
(async () => {
  const parametros = new URLSearchParams(location.search);
  const id = Number(parametros.get('id'));
  const $ = (idElemento) => document.getElementById(idElemento);
  const { t, traduzirPagina } = self.ArquivoSeguroI18n;
  traduzirPagina(document);
  const chave = 'pendencia_' + id;
  let pendencia;
  let pausado = false;
  let ocupado = false;
  let finalizado = false;
  let versaoAtualizacao = 0;

  if (!parametros.has('id') || !Number.isInteger(id) || id < 0) {
    $('titulo').textContent = t('avisoInvalido');
    return;
  }

  function esconderBotoes() {
    $('decisao').hidden = true;
    $('apos').hidden = true;
    $('interrompido').hidden = true;
    $('contagem').hidden = true;
  }

  function contagem() {
    if (!pendencia || !pausado || finalizado) return;
    if (!Number.isFinite(pendencia.inicio)) {
      $('baixar').disabled = true;
      $('contagem').hidden = false;
      $('contagem').textContent = t('avisoSemValidarTempo');
      return;
    }
    const restante = Math.max(0, Math.ceil((pendencia.inicio + 10_000 - Date.now()) / 1000));
    $('baixar').disabled = ocupado || restante > 0;
    $('contagem').hidden = false;
    $('contagem').textContent = restante > 0
      ? t(restante === 1 ? 'avisoContagemUm' : 'avisoContagemVarios', restante)
      : t('avisoTempoTerminou');
  }

  async function atualizar() {
    if (finalizado) return;
    const versao = ++versaoAtualizacao;
    pendencia = (await chrome.storage.local.get(chave))[chave];
    if (finalizado || versao !== versaoAtualizacao) return;
    if (!pendencia || pendencia.decisao) {
      esconderBotoes();
      $('titulo').textContent = t('avisoNaoPendenteTitulo');
      $('estado').textContent = t('avisoNaoPendenteTexto');
      return;
    }

    const [item] = await chrome.downloads.search({ id });
    if (finalizado || versao !== versaoAtualizacao) return;
    const alto = pendencia.nivel === 'alto';
    document.body.classList.toggle('alto', alto);
    $('origem').textContent = pendencia.site ? t('avisoOrigemDe', pendencia.site) : t('avisoOrigem');
    $('nome').textContent = pendencia.nome || t('nomeIndisponivel');
    $('motivos').textContent = '';
    for (const motivo of pendencia.motivos || []) {
      const li = document.createElement('li');
      li.textContent = motivo;
      $('motivos').appendChild(li);
    }
    $('conselho').textContent = pendencia.suspeito
      ? t(alto ? 'avisoConselhoAlto' : 'avisoConselhoMedio')
      : t('avisoConselhoGeral');

    esconderBotoes();
    const estaPausado = !!item && item.state === 'in_progress' && item.paused === true;
    pausado = estaPausado && item.canResume === true;
    if (!item) {
      $('titulo').textContent = t('avisoIndisponivelTitulo');
      $('estado').textContent = t('avisoIndisponivelTexto');
      $('interrompido').hidden = false;
    } else if (item.state === 'complete') {
      $('titulo').textContent = t(pendencia.foiPausado ? 'avisoConcluidoTitulo' : 'avisoTerminouAntesTitulo');
      $('estado').textContent = t('avisoConcluidoTexto');
      $('apos').hidden = false;
      $('pasta').disabled = ocupado;
      $('apagar').disabled = ocupado;
      $('manter').disabled = ocupado;
    } else if (item.state === 'interrupted') {
      $('titulo').textContent = t('avisoInterrompidoTitulo');
      $('estado').textContent = t('avisoInterrompidoTexto');
      $('interrompido').hidden = false;
    } else {
      $('decisao').hidden = false;
      $('cancelar').disabled = ocupado;
      $('baixar').disabled = true;
      if (estaPausado) {
        $('titulo').textContent = t(pendencia.suspeito ? 'avisoPausadoSuspeito' : 'avisoPausadoConfirmar');
        $('estado').textContent = pausado
          ? t('avisoPausadoTexto')
          : t('avisoPausadoNaoRetoma');
        if (pausado) contagem();
      } else {
        $('titulo').textContent = t('avisoPausaNaoConfirmadaTitulo');
        $('estado').textContent = t('avisoPausaNaoConfirmadaTexto');
      }
    }
  }

  async function decidir(acao) {
    if (ocupado || finalizado) return;
    if (acao === 'baixar' && (!pausado || Date.now() < pendencia.inicio + 10_000)) return;
    ocupado = true;
    $('cancelar').disabled = true;
    $('baixar').disabled = true;
    try {
      const resposta = await chrome.runtime.sendMessage({ tipo: 'decidir-download', id, acao });
      if (resposta && resposta.ok) {
        finalizado = true;
        esconderBotoes();
        $('titulo').textContent = t(acao === 'cancelar' ? 'avisoCanceladoTitulo' : 'avisoLiberadoTitulo');
        $('estado').textContent = t('avisoPodeFechar', resposta.mensagem);
      } else {
        await atualizar();
        $('estado').textContent = (resposta && resposta.erro) || t('avisoErroDecisao');
      }
    } catch (erro) {
      await atualizar();
      $('estado').textContent = t('avisoErroExtensao');
    } finally {
      ocupado = false;
      contagem();
    }
  }

  async function encerrarAviso(decisao) {
    await chrome.storage.local.set({ [chave]: { id, inicio: pendencia.inicio, decisao, estado: 'complete' } });
    window.close();
  }

  $('cancelar').addEventListener('click', () => decidir('cancelar'));
  $('baixar').addEventListener('click', () => decidir('baixar'));
  $('apagar').addEventListener('click', async () => {
    if (ocupado) return;
    ocupado = true;
    $('apagar').disabled = true;
    $('manter').disabled = true;
    try {
      const [item] = await chrome.downloads.search({ id });
      if (!item || item.state !== 'complete') throw new Error('Download não concluído');
      await chrome.downloads.removeFile(id);
      await chrome.downloads.erase({ id });
      finalizado = true;
      esconderBotoes();
      $('titulo').textContent = t('avisoApagadoTitulo');
      $('estado').textContent = t('avisoApagadoTexto');
      await chrome.storage.local.set({ [chave]: { id, inicio: pendencia.inicio, decisao: 'apagado', estado: 'complete' } });
    } catch (erro) {
      $('estado').textContent = t('avisoErroApagar');
      $('pasta').disabled = false;
      $('apagar').disabled = false;
      $('manter').disabled = false;
    } finally { ocupado = false; }
  });
  $('pasta').addEventListener('click', () => chrome.downloads.show(id));
  $('manter').addEventListener('click', () => encerrarAviso('mantido'));
  $('dispensar').addEventListener('click', () => encerrarAviso('dispensado'));

  chrome.storage.onChanged.addListener((mudancas, area) => {
    if (area === 'local' && mudancas[chave]) atualizar().catch(console.warn);
  });
  chrome.downloads.onChanged.addListener((delta) => {
    if (delta.id === id) atualizar().catch(console.warn);
  });
  setInterval(contagem, 250);
  await atualizar();
  // Se o service worker reiniciou, uma nova tentativa de pausa usa o estado real.
  chrome.runtime.sendMessage({ tipo: 'reconciliar-download', id }).catch(() => {});
})();
