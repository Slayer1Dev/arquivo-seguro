// Uso: node teste/idiomas.test.mjs
// Confere os dois idiomas da extensão e o caminho pelo chrome.i18n.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fonteI18n, mensagensPt, mensagensEn } from './apoio/idioma.mjs';

const regras = readFileSync(new URL('../extensao/regras.js', import.meta.url), 'utf8');
const manifesto = JSON.parse(readFileSync(new URL('../extensao/manifest.json', import.meta.url), 'utf8'));

// Os messages.json são gerados de ferramentas/mensagens.mjs e precisam estar em dia.
execFileSync(process.execPath, [new URL('../ferramentas/mensagens.mjs', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), '--conferir']);

// Mesmas chaves e mesmos marcadores nos dois idiomas.
assert.deepEqual(Object.keys(mensagensEn).sort(), Object.keys(mensagensPt).sort());
for (const chave of Object.keys(mensagensPt)) {
  assert.deepEqual(mensagensEn[chave].placeholders, mensagensPt[chave].placeholders, chave);
  assert.ok(mensagensPt[chave].message && mensagensEn[chave].message, chave + ' sem texto');
}

// Toda chave usada no código existe.
const usadas = new Set();
for (const arquivo of ['regras.js', 'fundo.js', 'conteudo.js', 'popup.js', 'aviso.js', 'popup.html', 'aviso.html']) {
  const fonte = readFileSync(new URL('../extensao/' + arquivo, import.meta.url), 'utf8');
  for (const m of fonte.matchAll(/\bt\('([A-Za-z0-9_]+)'\s*[),]/g)) usadas.add(m[1]);
  for (const m of fonte.matchAll(/data-i18n="([A-Za-z0-9_]+)"/g)) usadas.add(m[1]);
  for (const m of fonte.matchAll(/\bt\([^()]*?\? '([A-Za-z0-9_]+)' : '([A-Za-z0-9_]+)'/g)) { usadas.add(m[1]); usadas.add(m[2]); }
}
for (const m of JSON.stringify(manifesto).matchAll(/__MSG_([A-Za-z0-9_]+)__/g)) usadas.add(m[1]);
for (const chave of usadas) assert.ok(mensagensPt[chave], 'chave ausente: ' + chave);
assert.ok(mensagensPt[manifesto.default_locale === 'en' ? 'nomeExtensao' : ''], 'manifesto usa as mensagens');

// Caminho real: chrome.i18n.getMessage com o messages.json em inglês, como o Chrome faz.
function getMessage(chave, subs) {
  const entrada = mensagensEn[chave];
  if (!entrada) return '';
  const lista = [].concat(subs || []);
  return entrada.message.replace(/\$([a-z0-9_]+)\$/gi, (_, nome) => entrada.placeholders[nome.toLowerCase()].content)
    .replace(/\$(\d)/g, (_, n) => lista[n - 1] ?? '');
}
const contexto = { chrome: { i18n: { getMessage, getUILanguage: () => 'en-US' } } };
contexto.self = contexto;
vm.createContext(contexto);
vm.runInContext(fonteI18n, contexto);
vm.runInContext(regras, contexto);
const r = contexto.ArquivoSeguroRegras.analisarNome('Invoice.pdf.js', { deEmail: true });
assert.deepEqual([...r.motivos], [
  'The name suggests a PDF file, but the final extension is ".js".',
  'The final extension ".js" means a JavaScript script; it can open a program, command or active content.',
  'It came by email or message, the most common route for this scam.'
]);
assert.equal(contexto.ArquivoSeguroI18n.t('avisoContagemVarios', 7), 'You can choose “Download anyway” in 7 seconds.');

// Fallback em português (testes e página de simulação).
globalThis.ArquivoSeguroMensagens = mensagensPt;
await import('../extensao/i18n.js');
assert.equal(globalThis.ArquivoSeguroI18n.t('motivoFalsa', ['PDF', 'js']), 'O nome sugere um arquivo PDF, mas a extensão final é ".js".');
assert.equal(globalThis.ArquivoSeguroI18n.t('chaveQueNaoExiste'), 'chaveQueNaoExiste');

console.log('idiomas: todos os testes passaram');
