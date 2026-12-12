// Abre o Chromium do Playwright com a extensão carregada, ligado por CDP.
// O navegador é iniciado à parte (e não por launchPersistentContext) porque o Playwright,
// ao controlar os downloads, troca o nome do arquivo por um identificador: a extensão
// veria "3f2a…" no lugar de "Boleto.pdf.js". Aqui os downloads mantêm o nome real.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:net';

export const pastaExtensao = fileURLToPath(new URL('../../extensao', import.meta.url));

function portaLivre() {
  return new Promise((resolver, rejeitar) => {
    const s = createServer();
    s.unref();
    s.on('error', rejeitar);
    s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolver(port)); });
  });
}

async function esperarCdp(porta, limite = 15_000) {
  const fim = Date.now() + limite;
  while (Date.now() < fim) {
    try {
      const r = await fetch('http://127.0.0.1:' + porta + '/json/version');
      if (r.ok) return;
    } catch (e) { /* ainda iniciando */ }
    await new Promise((ok) => setTimeout(ok, 150));
  }
  throw new Error('O Chromium não abriu a porta de depuração a tempo.');
}

/**
 * @param {{ idioma?: string, largura?: number, altura?: number }} [opcoes]
 */
export async function abrirNavegador(opcoes = {}) {
  const idioma = opcoes.idioma || 'pt-BR';
  const perfil = mkdtempSync(join(tmpdir(), 'arquivo-seguro-perfil-'));
  const baixados = join(perfil, 'baixados');
  mkdirSync(baixados);
  const porta = await portaLivre();
  const args = [
    '--headless=new', '--remote-debugging-port=' + porta, '--user-data-dir=' + perfil,
    '--no-first-run', '--no-default-browser-check', '--disable-search-engine-choice-screen',
    '--lang=' + idioma, '--accept-lang=' + idioma,
    '--window-size=' + (opcoes.largura || 960) + ',' + (opcoes.altura || 640),
    '--disable-extensions-except=' + pastaExtensao, '--load-extension=' + pastaExtensao,
    'about:blank'
  ];
  if (process.env.CI) args.unshift('--no-sandbox');
  const processo = spawn(chromium.executablePath(), args, { stdio: 'ignore', env: { ...process.env, LANG: idioma.replace('-', '_') + '.UTF-8' } });
  await esperarCdp(porta);
  const browser = await chromium.connectOverCDP('http://127.0.0.1:' + porta);
  const contexto = browser.contexts()[0];

  const cdp = await browser.newBrowserCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: baixados });

  // O Chromium traz extensões próprias: a nossa é a que roda fundo.js.
  let worker = contexto.serviceWorkers().find((w) => w.url().endsWith('/fundo.js'));
  while (!worker) {
    const novo = await contexto.waitForEvent('serviceworker', { timeout: 15_000 });
    if (novo.url().endsWith('/fundo.js')) worker = novo;
  }
  const idExtensao = worker.url().split('/')[2];

  return {
    browser, contexto, worker, idExtensao, baixados,
    url: (pagina) => 'chrome-extension://' + idExtensao + '/' + pagina,
    /** Executa código no service worker da extensão (acesso a chrome.downloads e storage). */
    noWorker: (fn, arg) => worker.evaluate(fn, arg),
    async fechar() {
      await browser.close().catch(() => {});
      processo.kill();
      await new Promise((ok) => setTimeout(ok, 300));
      try { rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (e) { /* Windows ainda segurando o perfil */ }
    }
  };
}

/** Espera uma condição assíncrona virar verdadeira. */
export async function aguardar(condicao, descricao, limite = 10_000) {
  const fim = Date.now() + limite;
  let ultimo;
  while (Date.now() < fim) {
    ultimo = await condicao();
    if (ultimo) return ultimo;
    await new Promise((ok) => setTimeout(ok, 100));
  }
  throw new Error('Tempo esgotado: ' + descricao);
}
