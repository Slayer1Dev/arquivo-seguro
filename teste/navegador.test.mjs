// Uso: node teste/navegador.test.mjs
// Teste de ponta a ponta: Chromium real com a extensão carregada, downloads reais de iscas inofensivas.
// Precisa do Chromium do Playwright: npx playwright install chromium
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { iniciarServidor } from './servidor.mjs';
import { abrirNavegador, aguardar } from './apoio/navegador.mjs';

const caixaFicticia = fileURLToPath(new URL('./caixa-ficticia.html', import.meta.url));
const servidor = await iniciarServidor(0);

const estado = (n, id) => n.noWorker(async (i) => (await chrome.downloads.search({ id: i }))[0] || null, id);
const ultimoDownload = (n, nome) => n.noWorker(async (alvo) => {
  const itens = await chrome.downloads.search({ orderBy: ['-startTime'] });
  return itens.find((x) => x.filename.replace(/^.*[\\/]/, '') === alvo) || null;
}, nome);
const paginasDeAviso = (n) => n.contexto.pages().filter((p) => p.url().includes('/aviso.html'));

async function baixar(n, pagina, nome, lento) {
  await pagina.goto(servidor.url + '/teste/baixar.html');
  const link = pagina.locator('a[download="' + nome + '"]');
  if (lento) await link.evaluate((a) => { a.href += '?lento=1'; });
  await link.click();
  return aguardar(() => ultimoDownload(n, nome), 'download de ' + nome + ' começar');
}

async function emPortugues() {
  const n = await abrirNavegador({ idioma: 'pt-BR' });
  try {
    const pagina = n.contexto.pages()[0] || await n.contexto.newPage();

    // 1. Isca com extensão dupla: pausa, janela de decisão e cancelamento.
    const novaJanela = n.contexto.waitForEvent('page', { timeout: 10_000 });
    const isca = await baixar(n, pagina, 'Boleto_Outubro.pdf.js', true);
    const aviso = await novaJanela;
    assert.match(aviso.url(), /\/aviso\.html\?id=\d+$/);
    await aguardar(async () => (await aviso.locator('#titulo').textContent()) === 'Download suspeito pausado', 'título de pausa');
    const pausado = await estado(n, isca.id);
    assert.equal(pausado.state, 'in_progress');
    assert.equal(pausado.paused, true, 'o Chrome confirma a pausa');
    assert.match(await aviso.locator('#motivos').textContent(), /O nome sugere um arquivo PDF, mas a extensão final é "\.js"\./);
    assert.equal(await aviso.locator('#baixar').isDisabled(), true, '“Baixar mesmo assim” começa desabilitado');
    await aviso.locator('#cancelar').click();
    await aguardar(async () => (await estado(n, isca.id)).state === 'interrupted', 'cancelamento');
    assert.equal((await estado(n, isca.id)).error, 'USER_CANCELED');
    await aguardar(async () => (await aviso.locator('#titulo').textContent()) === 'Download cancelado', 'título de cancelado');
    await aviso.close();

    // 2. Arquivo comum: sem janela, download completo.
    const comum = await baixar(n, pagina, 'relatorio.pdf', false);
    await aguardar(async () => (await estado(n, comum.id)).state === 'complete', 'relatorio.pdf completo');
    await pagina.waitForTimeout(500);
    assert.equal(paginasDeAviso(n).length, 0, 'nenhum aviso para relatorio.pdf');

    // 3. Script comum de site: só registro no histórico, sem pausa.
    const script = await baixar(n, pagina, 'biblioteca.min.js', false);
    await aguardar(async () => (await estado(n, script.id)).state === 'complete', 'biblioteca.min.js completo');
    await pagina.waitForTimeout(500);
    assert.equal(paginasDeAviso(n).length, 0, 'script comum não abre janela');
    const { historico } = await n.noWorker(() => chrome.storage.local.get('historico'));
    const registro = historico.find((h) => h.nome === 'biblioteca.min.js');
    assert.ok(registro, 'script comum entra nos alertas recentes');
    assert.equal(registro.semPausa, true);

    // 4. Anexo disfarçado numa caixa de entrada (content script no endereço de um webmail).
    await pagina.route('https://mail.google.com/**', (rota) => rota.fulfill({ path: caixaFicticia, contentType: 'text/html; charset=utf-8' }));
    await pagina.goto('https://mail.google.com/caixa-ficticia');
    const alerta = pagina.getByRole('alert');
    await alerta.waitFor({ timeout: 10_000 });
    assert.match(await alerta.textContent(), /Nome de arquivo suspeito nesta página/);
    assert.match(await alerta.textContent(), /Chegou por e-mail ou mensagem/);

    // 5. Popup em português com a versão do manifesto.
    const popup = await n.contexto.newPage();
    await popup.goto(n.url('popup.html'));
    assert.equal(await popup.locator('label').first().locator('span span').textContent(), 'Proteção ligada');
    assert.match(await popup.locator('#versao').textContent(), /^v\d+\.\d+\.\d+$/);
    assert.match(await popup.locator('#lista').textContent(), /biblioteca\.min\.js/);
  } finally {
    await n.fechar();
  }
}

async function emIngles() {
  const n = await abrirNavegador({ idioma: 'en-US' });
  try {
    const pagina = n.contexto.pages()[0] || await n.contexto.newPage();
    const novaJanela = n.contexto.waitForEvent('page', { timeout: 10_000 });
    const isca = await baixar(n, pagina, 'Boleto_Outubro.pdf.js', true);
    const aviso = await novaJanela;
    await aguardar(async () => (await aviso.locator('#titulo').textContent()) === 'Suspicious download paused', 'título em inglês');
    assert.equal(await aviso.locator('#cancelar').textContent(), 'Cancel download');
    assert.match(await aviso.locator('#motivos').textContent(), /The name suggests a PDF file, but the final extension is "\.js"\./);
    await aviso.locator('#cancelar').click();
    await aguardar(async () => (await estado(n, isca.id)).state === 'interrupted', 'cancelamento em inglês');
    const popup = await n.contexto.newPage();
    await popup.goto(n.url('popup.html'));
    assert.equal(await popup.locator('label').first().locator('span span').textContent(), 'Protection on');
  } finally {
    await n.fechar();
  }
}

try {
  await emPortugues();
  await emIngles();
  console.log('navegador: todos os testes passaram');
} finally {
  await servidor.fechar();
}
