// Textos da interface pelo chrome.i18n (extensao/_locales). Fora da extensão, como na
// página de simulação e nos testes, usa o dicionário carregado em ArquivoSeguroMensagens.
(function (raiz) {
  'use strict';

  function doDicionario(chave, subs) {
    const dicionario = raiz.ArquivoSeguroMensagens;
    const entrada = dicionario && dicionario[chave];
    if (!entrada) return '';
    const lista = subs == null ? [] : [].concat(subs).map(String);
    const marcadores = entrada.placeholders || {};
    // Mesma ordem do Chrome: "$NOME$" vira o conteúdo do placeholder ("$1") e depois a substituição.
    return entrada.message
      .replace(/\$([a-z0-9_@]+)\$/gi, (trecho, nome) => {
        const p = marcadores[nome.toLowerCase()];
        return p ? p.content : trecho;
      })
      .replace(/\$(\d)/g, (_, n) => (lista[Number(n) - 1] !== undefined ? lista[Number(n) - 1] : ''));
  }

  function t(chave, subs) {
    let texto = '';
    try {
      if (typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getMessage) {
        texto = chrome.i18n.getMessage(chave, subs == null ? undefined : [].concat(subs).map(String));
      }
    } catch (e) { /* contexto sem i18n */ }
    return texto || doDicionario(chave, subs) || chave;
  }

  function idioma() {
    try {
      if (typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getUILanguage) return chrome.i18n.getUILanguage();
    } catch (e) { /* contexto sem i18n */ }
    return (raiz.navigator && raiz.navigator.language) || 'pt-BR';
  }

  /** Preenche [data-i18n] (texto) e [data-i18n-title] (atributo title) de um documento. */
  function traduzirPagina(doc) {
    doc.documentElement.lang = idioma();
    for (const el of doc.querySelectorAll('[data-i18n]')) el.textContent = t(el.getAttribute('data-i18n'));
    const titulo = doc.querySelector('title[data-i18n]');
    if (titulo) doc.title = t(titulo.getAttribute('data-i18n'));
  }

  raiz.ArquivoSeguroI18n = { t: t, idioma: idioma, traduzirPagina: traduzirPagina };
})(typeof self !== 'undefined' ? self : globalThis);
