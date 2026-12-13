const TODOS_OS_SITES = { origins: ['*://*/*'] };
const $ = (id) => document.getElementById(id);
const { t, idioma, traduzirPagina } = self.ArquivoSeguroI18n;
traduzirPagina(document);
$('versao').textContent = 'v' + chrome.runtime.getManifest().version;

const ICONE_DOWNLOAD = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 20h14"/></svg>';
const ICONE_PAGINA = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/></svg>';

function selo(nivel) {
  const s = document.createElement('span');
  s.className = 'selo ' + (nivel === 'alto' ? 'alto' : 'medio');
  s.textContent = t(nivel === 'alto' ? 'popupNivelAlto' : 'popupNivelMedio');
  return s;
}

// "há 5 min", "ontem"... no idioma do navegador; a data completa fica na dica do mouse.
function quandoRelativo(quando) {
  const segundos = Math.round((quando - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(idioma(), { numeric: 'auto', style: 'short' });
  const passos = [[3600, 'minute', 60], [86400, 'hour', 3600], [604800, 'day', 86400]];
  if (Math.abs(segundos) < 45) return rtf.format(0, 'second');
  for (const [limite, unidade, divisor] of passos) {
    if (Math.abs(segundos) < limite) return rtf.format(Math.round(segundos / divisor), unidade);
  }
  return new Date(quando).toLocaleDateString(idioma(), { dateStyle: 'short' });
}

function desenharHistorico(historico) {
  $('lista').textContent = '';
  $('vazio').hidden = historico.length > 0;
  $('limpar').hidden = historico.length === 0;
  for (const h of historico) {
    const li = document.createElement('li');
    li.className = 'alerta' + (h.nivel === 'alto' ? ' alto' : '');
    const icone = document.createElement('span');
    icone.className = 'icone';
    icone.innerHTML = h.origem === 'download' ? ICONE_DOWNLOAD : ICONE_PAGINA;
    const corpo = document.createElement('div');
    corpo.className = 'corpo';
    const nome = document.createElement('div');
    nome.className = 'nome';
    nome.textContent = h.nome;
    const meta = document.createElement('div');
    meta.className = 'meta';
    const onde = h.origem !== 'download' ? t('popupOrigemPagina') : t(h.semPausa ? 'popupOrigemDownloadLeve' : 'popupOrigemDownload');
    meta.append(selo(h.nivel), [onde, h.site, quandoRelativo(h.quando)].filter(Boolean).join(' · '));
    meta.title = new Date(h.quando).toLocaleString(idioma(), { dateStyle: 'short', timeStyle: 'short' });
    corpo.append(nome, meta);
    li.append(icone, corpo);
    $('lista').appendChild(li);
  }
}

function desenharPendencias(dados) {
  const pendencias = Object.entries(dados)
    .filter(([chave, p]) => chave.startsWith('pendencia_') && p && !p.decisao && Number.isInteger(p.id))
    .map(([, p]) => p).sort((a, b) => b.inicio - a.inicio);
  $('pendencias').textContent = '';
  $('secaoPendencias').hidden = pendencias.length === 0;
  for (const p of pendencias) {
    const li = document.createElement('li');
    li.className = 'pendente' + (p.nivel === 'alto' ? ' alto' : '');
    const nome = document.createElement('div');
    nome.className = 'nome';
    nome.textContent = p.nome || t('nomeIndisponivel');
    const linha = document.createElement('div');
    linha.className = 'linha';
    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = p.estado === 'complete' ? t('popupEstadoConcluido')
      : p.estado === 'interrupted' ? t('popupEstadoInterrompido')
        : p.pausado && !p.podeRetomar ? t('popupEstadoNaoRetoma')
          : p.pausado ? t('popupEstadoPausado')
          : p.estado === 'in_progress' ? t('popupEstadoAndamento')
            : t('popupEstadoVerifique');
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = t('popupAbrirAviso');
    botao.addEventListener('click', async () => {
      botao.disabled = true;
      try {
        const resposta = await chrome.runtime.sendMessage({ tipo: 'abrir-aviso', id: p.id });
        if (!resposta || !resposta.ok) botao.textContent = t('popupNaoAbriu');
      } catch (erro) { botao.textContent = t('popupNaoAbriu'); }
      finally { botao.disabled = false; }
    });
    linha.append(meta, botao);
    li.append(nome, linha);
    $('pendencias').appendChild(li);
  }
}

function desenharEstado() {
  const ligada = $('ativo').checked;
  $('estado').classList.toggle('desligada', !ligada);
  $('tituloProtecao').textContent = t(ligada ? 'popupProtecao' : 'popupProtecaoDesligada');
  $('dicaProtecao').textContent = t(ligada ? 'popupProtecaoDica' : 'popupProtecaoDesligadaDica');
}

function carregarPendencias() {
  chrome.storage.local.get(null, desenharPendencias);
}

chrome.storage.local.get({ ativo: true, confirmarTodos: false, historico: [] }, (config) => {
  $('ativo').checked = config.ativo;
  desenharEstado();
  if (config.confirmarTodos) $('opcoes').open = true;
  $('confirmarTodos').checked = config.confirmarTodos;
  desenharHistorico(config.historico);
});
carregarPendencias();
chrome.runtime.sendMessage({ tipo: 'reconciliar-pendencias' }).catch(() => {});
chrome.storage.onChanged.addListener((mudancas, area) => {
  if (area !== 'local') return;
  if (Object.keys(mudancas).some((chave) => chave.startsWith('pendencia_'))) carregarPendencias();
  if (mudancas.historico) desenharHistorico(mudancas.historico.newValue || []);
});
chrome.permissions.contains(TODOS_OS_SITES, (tem) => {
  $('todos').checked = tem;
  if (tem) $('opcoes').open = true;
});

// Abrir o popup conta como "vi os alertas".
chrome.storage.local.set({ naoVistos: 0 });
chrome.action.setBadgeText({ text: '' });

$('ativo').addEventListener('change', () => {
  desenharEstado();
  chrome.storage.local.set({ ativo: $('ativo').checked });
});
$('confirmarTodos').addEventListener('change', () => chrome.storage.local.set({ confirmarTodos: $('confirmarTodos').checked }));

// O pedido de permissão pode fechar o popup; quem registra o script é o service worker (permissions.onAdded).
$('todos').addEventListener('change', () => {
  if ($('todos').checked) chrome.permissions.request(TODOS_OS_SITES, (ok) => { $('todos').checked = !!ok; });
  else chrome.permissions.remove(TODOS_OS_SITES, () => { $('todos').checked = false; });
});

$('limpar').addEventListener('click', () => {
  chrome.storage.local.set({ historico: [] });
  desenharHistorico([]);
});
