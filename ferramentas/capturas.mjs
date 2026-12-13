// Gera as capturas do README com a extensão rodando de verdade no Chromium do Playwright.
// Saída: docs/capturas/<idioma>/{pagina,aviso,popup}.png
// Uso: node ferramentas/capturas.mjs   (precisa de: npx playwright install chromium)
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { iniciarServidor } from '../teste/servidor.mjs';
import { abrirNavegador, aguardar } from '../teste/apoio/navegador.mjs';

const caixaFicticia = fileURLToPath(new URL('../teste/caixa-ficticia.html', import.meta.url));
const destino = (idioma, nome) => fileURLToPath(new URL('../docs/capturas/' + idioma + '/' + nome + '.png', import.meta.url));

async function tamanho(pagina, largura, altura) {
  const sessao = await pagina.context().newCDPSession(pagina);
  await sessao.send('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: 2, mobile: false });
}

async function baixar(n, pagina, servidor, nome, lento) {
  await pagina.goto(servidor.url + '/teste/baixar.html');
  const link = pagina.locator('a[download="' + nome + '"]');
  if (lento) await link.evaluate((a) => { a.href += '?lento=1'; });
  await link.click();
}

async function capturar(idioma, servidor) {
  mkdirSync(fileURLToPath(new URL('../docs/capturas/' + idioma + '/', import.meta.url)), { recursive: true });
  const ingles = idioma.startsWith('en');
  const n = await abrirNavegador({ idioma });
  try {
    const pagina = n.contexto.pages()[0] || await n.contexto.newPage();

    // Um script comum (só registro) para o histórico do popup ficar com os três tipos de alerta.
    await baixar(n, pagina, servidor, 'biblioteca.min.js', false);
    await aguardar(() => n.noWorker(async () => ((await chrome.storage.local.get('historico')).historico || []).length > 0), 'registro do script comum');

    // 1. Alerta na página: anexo disfarçado numa caixa de entrada fictícia.
    await tamanho(pagina, 1040, 470);
    await pagina.route('https://mail.google.com/**', (rota) => rota.fulfill({ path: caixaFicticia, contentType: 'text/html; charset=utf-8' }));
    await pagina.goto('https://mail.google.com/caixa-ficticia' + (ingles ? '?lang=en' : ''));
    await pagina.getByRole('alert').waitFor({ timeout: 10_000 });
    await pagina.waitForTimeout(300);
    await pagina.screenshot({ path: destino(idioma, 'pagina') });

    // 2. Janela de decisão com o download pausado e a contagem dos 10 segundos.
    const novaJanela = n.contexto.waitForEvent('page', { timeout: 10_000 });
    await baixar(n, pagina, servidor, ingles ? 'Invoice_October.pdf.js' : 'Boleto_Outubro.pdf.js', true);
    const aviso = await novaJanela;
    await tamanho(aviso, 520, 470);
    await aguardar(async () => /\d/.test(await aviso.locator('#contagem').textContent()), 'contagem');
    await aviso.waitForTimeout(2600);
    await aviso.screenshot({ path: destino(idioma, 'aviso') });

    // 3. Popup com a decisão pendente e os alertas recentes.
    const popup = await n.contexto.newPage();
    await tamanho(popup, 360, 900);
    await popup.goto(n.url('popup.html'));
    await popup.locator('#pendencias li').first().waitFor();
    // O popup de verdade se ajusta ao conteúdo, sem barras de rolagem.
    await popup.addStyleTag({ content: 'html, body { overflow: hidden !important; }' });
    await popup.waitForTimeout(300);
    const altura = await popup.evaluate(() => Math.ceil(document.body.getBoundingClientRect().height));
    await tamanho(popup, 360, altura);
    await popup.screenshot({ path: destino(idioma, 'popup') });
  } finally {
    await n.fechar();
  }
  console.log('Capturas em docs/capturas/' + idioma + '/');
}

const servidor = await iniciarServidor(0);
try {
  await capturar('pt-BR', servidor);
  await capturar('en', servidor);
} finally {
  await servidor.fechar();
}
