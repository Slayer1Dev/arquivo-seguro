// Regras de detecção, usadas pelo service worker (downloads) e pelo content script (página).
// Tudo aqui é análise de nome de arquivo: no Windows, quem decide o que roda é a extensão final.
(function (raiz) {
  'use strict';

  const CATEGORIAS = {
    // Scripts, atalhos e arquivos que podem abrir conteúdo ativo no Windows.
    script: ['js', 'jse', 'vbs', 'vbe', 'wsf', 'wsh', 'hta', 'ps1', 'bat', 'cmd', 'scr', 'pif', 'com',
      'lnk', 'url', 'jar', 'cpl', 'reg', 'sct', 'wsc', 'msc', 'chm', 'xll', 'appinstaller', 'application',
      'scf', 'psm1', 'appref-ms'],
    instalador: ['exe', 'msi', 'msp', 'msix', 'appx', 'msixbundle', 'appxbundle'],
    disco: ['iso', 'img', 'vhd', 'vhdx'],
    web: ['html', 'htm', 'shtml', 'xhtml', 'svg', 'mht', 'mhtml'],
    macro: ['docm', 'xlsm', 'pptm', 'dotm', 'xlam', 'one', 'xlsb', 'xltm', 'potm', 'ppsm', 'ppam'],
    compactado: ['zip', 'rar', '7z', 'gz', 'tar', 'cab', 'ace', 'arj']
  };

  // Extensões que a vítima espera ver. A penúltima extensão de "boleto.pdf.js" cai aqui.
  const DOCUMENTO = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'rtf', 'odt', 'xml', 'jpg', 'jpeg', 'png', 'gif'];
  // "dados.txt.gz" e "sitemap.xml.gz" são normais; para compactados só vale disfarce de documento de verdade.
  const DOC_FORTE = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'jpg', 'jpeg', 'png'];

  // Palavra de documento só é indício quando a extensão final tem outro significado.
  const ISCA = /(?:^|[\s._-])(?:boleto|fatura|nota[\s_-]?fiscal|nf-?e|danfe|comprovante|or[cç]amento|contrato|intima[cç][aã]o|curr[ií]culo|invoice|receipt|payment|remittance|statement)(?=$|[\s._-])/i;
  const PDF_NO_FIM = /(?:^|[\s._-])pdf$/i;
  const APP_CONHECIDO = /(?:^|[\s._-])(?:adobe(?:[\s_-]+(?:reader|acrobat))?|microsoft[\s_-]+(?:word|excel|powerpoint)|google[\s_-]+docs|whatsapp|chrome)(?=$|[\s._-])/i;
  const APARENCIA_DOCUMENTO = /(?:^|[\s._-])(?:documento|planilha|apresenta[cç][aã]o|anexo|arquivo)(?=$|[\s._-])/i;

  // Tipos com descrição própria; os demais usam a descrição da categoria. Textos em _locales.
  const COM_DESCRICAO = ['js', 'jse', 'vbs', 'vbe', 'wsf', 'wsh', 'hta', 'ps1', 'bat', 'cmd', 'scr', 'lnk', 'url', 'scf',
    'psm1', 'appref-ms', 'jar', 'reg', 'svg', 'one', 'xlsb'];
  const t = function (chave, subs) { return raiz.ArquivoSeguroI18n.t(chave, subs); };

  const HOSTS_MENSAGEM = ['mail.google.com', 'outlook.live.com', 'outlook.office.com', 'outlook.office365.com',
    'mail.yahoo.com', 'mail.proton.me', 'mail.zoho.com', 'web.whatsapp.com'];
  const HOSTS_ANEXO = [/^mail-attachment\.googleusercontent\.com$/, /^attachment\.outlook\.live\.net$/, /\.attachments\.office\.net$/];

  const INVISIVEIS = /[\u00ad\u061c\u180e\u200b-\u200f\u202a-\u202e\u2060\u2066-\u206f\ufeff]/g;
  const TEM_INVISIVEL = /[\u00ad\u061c\u180e\u200b-\u200f\u202a-\u202e\u2060\u2066-\u206f\ufeff]/;
  const INVERSOR = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/;
  const CONTROLES = /[\u0000-\u001f\u007f-\u009f]/g;
  const TEM_CONTROLE = /[\u0000-\u001f\u007f-\u009f]/;

  function categoriaDe(ext) {
    for (const cat in CATEGORIAS) if (CATEGORIAS[cat].includes(ext)) return cat;
    return null;
  }

  function nomeFinal(bruto) {
    // O nome da API de downloads já está decodificado. Decodificar "%2e" aqui
    // inventaria um ponto que não existe na extensão real do arquivo.
    const nome = String(bruto == null ? '' : bruto).split(/[\\/]/).pop();
    // O Windows ignora pontos e espaços no fim do nome.
    return nome.replace(/[\s.]+$/, '').trim();
  }

  function limparNome(bruto) {
    // Texto vindo da página nunca deve controlar a direção visual do aviso.
    return nomeFinal(bruto).replace(INVISIVEIS, '').replace(CONTROLES, '');
  }

  /**
   * @param {string} bruto nome ou caminho do arquivo
   * @param {{deEmail?: boolean, textoVisivel?: string}} [ctx]
   * @returns {null | {nome, ext, categoria, tipo, nivel: 'alto'|'medio', disfarcado: boolean, pausar: boolean, motivos: string[]}}
   */
  function analisarNome(bruto, ctx) {
    ctx = ctx || {};
    const original = nomeFinal(bruto);
    const nome = limparNome(original);
    // Analisa a extensão antes de remover caracteres ocultos. Se eles estiverem
    // dentro dela, não há base para afirmar qual é a extensão real.
    const m = /^(.*)\.([a-z0-9-]{1,16})$/i.exec(original);
    if (!m || !/[^\s._-]/.test(m[1])) return null;
    const base = m[1].replace(INVISIVEIS, '').replace(CONTROLES, '');
    const ext = m[2].toLowerCase();
    const categoria = categoriaDe(ext);
    if (!categoria) return null;

    const tipo = COM_DESCRICAO.includes(ext) ? t('tipo_' + ext.replace('-', '_')) : t('categoria_' + categoria);
    const motivos = [];
    let disfarcado = false;

    // A falsa extensão pode estar separada por ponto, espaço ou underscore.
    // "pdf-leitor-setup.exe" não casa: PDF não é o sufixo que parece final.
    const penultima = /(?:^|[.\s_-])([a-z0-9]{1,5})[.\s_]*$/i.exec(base);
    // "PDF.js" é um nome de script comum: só há extensão dupla se existir
    // um nome de arquivo antes da extensão que ele finge ter.
    const falsa = penultima && /[^\s._-]/.test(base.slice(0, penultima.index))
      ? penultima[1].toLowerCase() : null;
    if (falsa && DOCUMENTO.includes(falsa) && (categoria !== 'compactado' || DOC_FORTE.includes(falsa))) {
      disfarcado = true;
      motivos.push(t('motivoFalsa', [falsa.toUpperCase(), ext]));
    }
    if (INVERSOR.test(original)) {
      disfarcado = true;
      motivos.push(t('motivoDirecao'));
    } else if (TEM_INVISIVEL.test(m[1]) || TEM_CONTROLE.test(m[1])) {
      disfarcado = true;
      motivos.push(t('motivoOcultos'));
    }
    if (/[\s_]{4,}$/.test(base)) {
      disfarcado = true;
      motivos.push(t('motivoEspacos'));
    }
    // Um link para uma página (.html) com texto "arquivo.pdf" é comum e legítimo; para o resto, não.
    if (ctx.textoVisivel && categoria !== 'web') {
      const visivel = limparNome(String(ctx.textoVisivel).slice(-120));
      const mv = /\.([a-z0-9]{1,5})$/i.exec(visivel);
      const extVisivel = mv && mv[1].toLowerCase();
      if (extVisivel && DOCUMENTO.includes(extVisivel) && extVisivel !== ext) {
        disfarcado = true;
        motivos.push(t('motivoLink', [extVisivel, nome]));
      }
    }

    const isca = ISCA.test(base) || (PDF_NO_FIM.test(base) && !/^pdf$/i.test(base.trim()));
    const imitaAplicativo = APP_CONHECIDO.test(base) && APARENCIA_DOCUMENTO.test(base);
    const atalho = ['lnk', 'url', 'scf', 'appref-ms'].includes(ext);
    if (atalho && !disfarcado && (isca || imitaAplicativo)) {
      disfarcado = true;
      motivos.push(t('motivoAtalho', ext));
    }
    // Imagens de disco e compactados comuns têm usos legítimos; palavra como
    // "boleto" sozinha também pode nomear um ZIP de documentos.
    if ((categoria === 'compactado' || categoria === 'disco' || atalho) && !disfarcado) return null;

    if (!disfarcado && (categoria === 'script' || categoria === 'instalador') && (isca || imitaAplicativo)) {
      motivos.push(t(imitaAplicativo ? 'motivoApp' : 'motivoDocumento', ext));
    }

    let nivel = null;
    if (disfarcado) nivel = categoria === 'compactado' ? 'medio' : 'alto';
    else if (categoria === 'script') nivel = (ctx.deEmail || isca || imitaAplicativo) ? 'alto' : 'medio';
    else if (categoria === 'instalador') nivel = (ctx.deEmail || isca || imitaAplicativo) ? 'alto' : null;
    else if (ctx.deEmail) nivel = 'medio';
    if (!nivel) return null;

    motivos.push(t('motivoExtensao', [ext, tipo, t('risco_' + categoria)]));
    if (ctx.deEmail) motivos.push(t('motivoEmail'));

    // Script comum baixado de um site (jquery.min.js, instalar.bat) vira só registro no popup.
    // Pausa com espera fica para disfarce, nível alto ou arquivo vindo de e-mail ou mensagem.
    const pausar = nivel === 'alto' || disfarcado || !!ctx.deEmail;

    return { nome: nome, ext: ext, categoria: categoria, tipo: tipo, nivel: nivel, disfarcado: disfarcado, pausar: pausar, motivos: motivos };
  }

  /** Analisa um link pelo arquivo que ele entrega (atributo download ou fim do caminho da URL). */
  function analisarLink(link) {
    let nome = link.download;
    if (!nome && link.href) {
      try {
        const u = new URL(link.href);
        if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
        nome = u.pathname.split('/').pop();
        try { nome = decodeURIComponent(nome); } catch (e) { /* URL com porcentagem inválida */ }
      } catch (e) { return null; }
    }
    if (!nome) return null;
    return analisarNome(nome, { textoVisivel: link.texto, deEmail: link.deEmail });
  }

  function ehWebmail(host) {
    return HOSTS_MENSAGEM.includes(String(host || '').toLowerCase());
  }

  function hostDe(url) {
    try { return new URL(String(url || '').replace(/^blob:/, '')).hostname.toLowerCase(); } catch (e) { return ''; }
  }

  function ehWebmailUrl(url) {
    const host = hostDe(url);
    return !!host && (ehWebmail(host) || HOSTS_ANEXO.some(function (re) { return re.test(host); }));
  }

  raiz.ArquivoSeguroRegras = {
    analisarNome: analisarNome, analisarLink: analisarLink,
    ehWebmail: ehWebmail, ehWebmailUrl: ehWebmailUrl, hostDe: hostDe, limparNome: limparNome
  };
})(typeof self !== 'undefined' ? self : globalThis);
