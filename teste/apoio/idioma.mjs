// Carrega os textos em português para os testes rodarem fora do Chrome (sem chrome.i18n).
import { readFileSync } from 'node:fs';

export const mensagensPt = JSON.parse(readFileSync(new URL('../../extensao/_locales/pt_BR/messages.json', import.meta.url), 'utf8'));
export const mensagensEn = JSON.parse(readFileSync(new URL('../../extensao/_locales/en/messages.json', import.meta.url), 'utf8'));
export const fonteI18n = readFileSync(new URL('../../extensao/i18n.js', import.meta.url), 'utf8');

globalThis.ArquivoSeguroMensagens = mensagensPt;
