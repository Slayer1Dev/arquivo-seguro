// Fonte única dos textos da extensão em português e inglês.
// Gera extensao/_locales/<idioma>/messages.json no formato do chrome.i18n.
// Uso: node ferramentas/mensagens.mjs        (grava os arquivos)
//      node ferramentas/mensagens.mjs --conferir   (falha se estiverem desatualizados)
// Nos textos, $1, $2... são substituições; o gerador cria os "placeholders" que o Chrome exige.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const MENSAGENS = {
  // Manifesto
  nomeExtensao: ['Arquivo Seguro: alerta de anexo disfarçado', 'Arquivo Seguro: disguised attachment alert'],
  nomeCurto: ['Arquivo Seguro', 'Arquivo Seguro'],
  descricaoExtensao: [
    'Avisa quando um anexo ou download finge ser PDF, mas é um script ou programa. Roda no seu computador, sem enviar dados.',
    'Warns when an attachment or download pretends to be a PDF but is a script or program. Runs on your computer and sends no data.'],

  // Motivos (regras.js)
  motivoFalsa: ['O nome sugere um arquivo $1, mas a extensão final é ".$2".', 'The name suggests a $1 file, but the final extension is ".$2".'],
  motivoDirecao: ['O nome usa caracteres de direção que podem esconder a extensão final na tela.',
    'The name uses text-direction characters that can hide the final extension on screen.'],
  motivoOcultos: ['O nome contém caracteres ocultos que dificultam ver o tipo de arquivo.',
    'The name contains hidden characters that make the file type hard to see.'],
  motivoEspacos: ['O nome tem muitos espaços ou underscores antes da extensão final.',
    'The name has many spaces or underscores before the final extension.'],
  motivoLink: ['O link mostra um arquivo ".$1", mas o que ele baixa é "$2".', 'The link shows a ".$1" file, but it downloads "$2".'],
  motivoAtalho: ['O nome parece um documento, mas termina em um atalho ou comando (".$1").',
    'The name looks like a document, but it ends in a shortcut or command (".$1").'],
  motivoApp: ['O nome parece um documento de um aplicativo conhecido, mas termina em ".$1".',
    'The name looks like a document from a well-known application, but it ends in ".$1".'],
  motivoDocumento: ['O nome parece um documento, mas termina em ".$1".', 'The name looks like a document, but it ends in ".$1".'],
  motivoExtensao: ['A extensão final ".$1" indica $2; $3', 'The final extension ".$1" means $2; $3'],
  motivoEmail: ['Chegou por e-mail ou mensagem, o caminho mais usado nesse golpe.',
    'It came by email or message, the most common route for this scam.'],

  tipo_js: ['script JavaScript', 'a JavaScript script'],
  tipo_jse: ['script JavaScript codificado', 'an encoded JavaScript script'],
  tipo_vbs: ['script VBScript', 'a VBScript script'],
  tipo_vbe: ['script VBScript codificado', 'an encoded VBScript script'],
  tipo_wsf: ['script do Windows', 'a Windows script'],
  tipo_wsh: ['script do Windows', 'a Windows script'],
  tipo_hta: ['aplicativo HTML (HTA)', 'an HTML application (HTA)'],
  tipo_ps1: ['script PowerShell', 'a PowerShell script'],
  tipo_bat: ['arquivo de comandos', 'a command file'],
  tipo_cmd: ['arquivo de comandos', 'a command file'],
  tipo_scr: ['programa (protetor de tela)', 'a program (screen saver)'],
  tipo_lnk: ['atalho do Windows', 'a Windows shortcut'],
  tipo_url: ['atalho de internet', 'an internet shortcut'],
  tipo_scf: ['comando do Windows', 'a Windows command file'],
  tipo_psm1: ['módulo PowerShell', 'a PowerShell module'],
  tipo_appref_ms: ['atalho para aplicativo', 'an application shortcut'],
  tipo_jar: ['programa Java', 'a Java program'],
  tipo_reg: ['alteração do Registro do Windows', 'a Windows Registry change'],
  tipo_svg: ['imagem SVG (pode conter script)', 'an SVG image (it can contain script)'],
  tipo_one: ['arquivo do OneNote', 'a OneNote file'],
  tipo_xlsb: ['planilha binária do Excel', 'a binary Excel workbook'],

  categoria_script: ['arquivo que pode abrir conteúdo ativo', 'a file that can open active content'],
  categoria_instalador: ['pacote ou programa', 'a package or program'],
  categoria_disco: ['imagem de disco', 'a disk image'],
  categoria_web: ['página ou imagem com conteúdo ativo', 'a page or image with active content'],
  categoria_macro: ['documento que pode conter macros', 'a document that can contain macros'],
  categoria_compactado: ['arquivo compactado', 'a compressed archive'],

  risco_script: ['pode abrir um programa, comando ou conteúdo ativo.', 'it can open a program, command or active content.'],
  risco_instalador: ['pode instalar ou executar um programa.', 'it can install or run a program.'],
  risco_disco: ['pode conter outros arquivos; o nome não mostra o conteúdo.', 'it can hold other files; the name does not show what is inside.'],
  risco_web: ['pode conter links ou conteúdo ativo.', 'it can contain links or active content.'],
  risco_macro: ['esse formato pode conter macros ou conteúdo ativo.', 'this format can contain macros or active content.'],
  risco_compactado: ['pode conter outros arquivos; o nome não mostra o conteúdo.', 'it can hold other files; the name does not show what is inside.'],

  // Service worker (fundo.js)
  nomeIndisponivel: ['Nome ainda não disponível', 'Name not available yet'],
  motivoRetomadaFalhou: ['O Chrome não confirmou a retomada automática. Confira o download antes de decidir.',
    'Chrome did not confirm the automatic resume. Check the download before deciding.'],
  motivoNomeMudou: ['O nome mudou desde o primeiro aviso. Confira o nome atual antes de decidir.',
    'The name changed since the first warning. Check the current name before deciding.'],
  motivoConfirmarTodos: ['Você ativou a confirmação para todos os downloads.', 'You turned on confirmation for every download.'],
  erroNaoPendente: ['Esta decisão não está mais pendente.', 'This decision is no longer pending.'],
  erroIndisponivel: ['O download não está mais disponível.', 'The download is no longer available.'],
  erroEspere: ['Espere os 10 segundos antes de confirmar.', 'Wait the 10 seconds before confirming.'],
  erroNaoPausado: ['Este download não está pausado ou não pode ser retomado.', 'This download is not paused or cannot be resumed.'],
  erroNaoContinuou: ['Não foi possível confirmar que o download continuou.', 'Could not confirm that the download resumed.'],
  msgLiberado: ['Download liberado por sua escolha.', 'Download allowed by your choice.'],
  erroJaTerminou: ['O download já terminou. Se quiser, apague o arquivo sem abri-lo.',
    'The download has already finished. If you want, delete the file without opening it.'],
  erroJaInterrompido: ['Este download já foi interrompido.', 'This download was already interrupted.'],
  erroNaoCancelou: ['Não foi possível cancelar este download.', 'Could not cancel this download.'],
  erroTerminouAntesCancelar: ['O download terminou antes do cancelamento. Se quiser, apague o arquivo sem abri-lo.',
    'The download finished before it could be canceled. If you want, delete the file without opening it.'],
  erroCancelamentoIncerto: ['Não foi possível confirmar o cancelamento. Confira a situação no navegador.',
    'Could not confirm the cancellation. Check the download in your browser.'],
  msgCancelado: ['Download cancelado. Ele não será reiniciado.', 'Download canceled. It will not restart.'],
  erroAcao: ['Ação desconhecida.', 'Unknown action.'],

  // Aviso na página (conteudo.js)
  paginaTituloAlto: ['Nome de arquivo suspeito nesta página', 'Suspicious file name on this page'],
  paginaTituloMedio: ['Atenção ao nome deste arquivo', 'Check this file name'],
  paginaMais: ['E mais $1 arquivo(s) marcados na página.', 'And $1 more file(s) marked on the page.'],
  paginaConselhoAlto: ['Confirme o nome com quem enviou antes de baixar. Se já baixou, não abra sem verificar.',
    'Confirm the name with the sender before downloading. If you already downloaded it, do not open it without checking.'],
  paginaConselhoMedio: ['Só abra se você estava esperando este arquivo e confia em quem enviou.',
    'Only open it if you were expecting this file and trust the sender.'],
  paginaRodape: ['Arquivo Seguro · análise feita no seu computador', 'Arquivo Seguro · checked on your computer'],
  botaoEntendi: ['Entendi', 'Got it'],

  // Popup
  popupProtecao: ['Proteção ligada', 'Protection on'],
  popupProtecaoDica: ['Confere downloads e anexos de e-mail e WhatsApp Web.', 'Checks downloads and attachments in webmail and WhatsApp Web.'],
  popupProtecaoDesligada: ['Proteção desligada', 'Protection off'],
  popupProtecaoDesligadaDica: ['Downloads e anexos não estão sendo conferidos.', 'Downloads and attachments are not being checked.'],
  popupOpcoes: ['Opções avançadas', 'Advanced options'],
  popupNivelAlto: ['Risco alto', 'High risk'],
  popupNivelMedio: ['Atenção', 'Caution'],
  popupTodos: ['Verificar links de download em todos os sites', 'Check download links on every site'],
  popupTodosDica: ['Opcional. O navegador vai pedir sua permissão.', 'Optional. Your browser will ask for permission.'],
  popupConfirmar: ['Pedir confirmação em TODO download', 'Ask before EVERY download'],
  popupConfirmarDica: ['Desligado por padrão. Ligado: tenta pausar todos para sua decisão.',
    'Off by default. When on, it tries to pause every download for your decision.'],
  popupPendentesTitulo: ['Downloads aguardando decisão', 'Downloads waiting for a decision'],
  popupSemPendentes: ['Nenhum download aguardando decisão.', 'No downloads waiting for a decision.'],
  popupAlertasTitulo: ['Alertas recentes', 'Recent alerts'],
  popupLimpar: ['Limpar', 'Clear'],
  popupSemAlertas: ['Nenhum arquivo suspeito até agora.', 'No suspicious files so far.'],
  popupRodape: ['Tudo roda no seu computador. Nenhum dado é enviado.', 'Everything runs on your computer. No data is sent.'],
  popupOrigemDownload: ['Download', 'Download'],
  popupOrigemDownloadLeve: ['Download (só aviso, sem pausa)', 'Download (alert only, not paused)'],
  popupOrigemPagina: ['Visto na página', 'Seen on a page'],
  popupEstadoConcluido: ['Já concluído: confira antes de abrir', 'Already finished: check before opening'],
  popupEstadoInterrompido: ['Interrompido pelo navegador', 'Interrupted by the browser'],
  popupEstadoNaoRetoma: ['Pausado, mas não pode ser retomado agora', 'Paused, but it cannot be resumed now'],
  popupEstadoPausado: ['Pausado: escolha o que fazer', 'Paused: choose what to do'],
  popupEstadoAndamento: ['Em andamento: pausa não confirmada', 'In progress: pause not confirmed'],
  popupEstadoVerifique: ['Verifique a situação do download', 'Check the download status'],
  popupAbrirAviso: ['Abrir aviso', 'Open warning'],
  popupNaoAbriu: ['Não consegui abrir', 'Could not open it'],

  // Janela de decisão (aviso.html / aviso.js)
  avisoTituloPagina: ['Arquivo Seguro: aviso', 'Arquivo Seguro: warning'],
  avisoVerificando: ['Verificando o download...', 'Checking the download...'],
  avisoCancelar: ['Cancelar download', 'Cancel download'],
  avisoBaixar: ['Baixar mesmo assim', 'Download anyway'],
  avisoApagar: ['Apagar o arquivo', 'Delete the file'],
  avisoPasta: ['Mostrar na pasta', 'Show in folder'],
  avisoManter: ['Manter, eu sei o que é', 'Keep it, I know what it is'],
  avisoDispensar: ['Dispensar aviso', 'Dismiss warning'],
  avisoRodape: ['Arquivo Seguro · a análise é feita só pelo nome do arquivo, no seu computador. Nada é enviado.',
    'Arquivo Seguro · the check uses only the file name, on your computer. Nothing is sent.'],
  avisoInvalido: ['Aviso inválido', 'Invalid warning'],
  avisoSemValidarTempo: ['Não foi possível validar o tempo de espera deste aviso.', 'Could not validate the waiting time for this warning.'],
  avisoContagemUm: ['Você poderá escolher “Baixar mesmo assim” em $1 segundo.', 'You can choose “Download anyway” in $1 second.'],
  avisoContagemVarios: ['Você poderá escolher “Baixar mesmo assim” em $1 segundos.', 'You can choose “Download anyway” in $1 seconds.'],
  avisoTempoTerminou: ['O tempo de espera terminou. Confirme só se reconhecer este arquivo.',
    'The waiting time is over. Confirm only if you recognize this file.'],
  avisoNaoPendenteTitulo: ['Este aviso não está mais pendente', 'This warning is no longer pending'],
  avisoNaoPendenteTexto: ['A decisão já foi registrada ou o aviso foi removido.', 'The decision was already recorded or the warning was removed.'],
  avisoOrigem: ['Download.', 'Download.'],
  avisoOrigemDe: ['Download de $1.', 'Download from $1.'],
  avisoConselhoAlto: ['Não abra este arquivo sem verificar sua origem.', 'Do not open this file without checking where it came from.'],
  avisoConselhoMedio: ['Só mantenha se estava esperando este arquivo e confia em quem enviou.',
    'Only keep it if you were expecting this file and trust the sender.'],
  avisoConselhoGeral: ['Confira o nome e a origem antes de decidir.', 'Check the name and source before deciding.'],
  avisoIndisponivelTitulo: ['Download não disponível', 'Download not available'],
  avisoIndisponivelTexto: ['O navegador não encontrou mais este download.', 'The browser can no longer find this download.'],
  avisoConcluidoTitulo: ['Download já concluído', 'Download already finished'],
  avisoTerminouAntesTitulo: ['Download terminou antes da pausa', 'Download finished before the pause'],
  avisoConcluidoTexto: ['O arquivo foi baixado. Ele não foi bloqueado; você pode apagá-lo sem abrir.',
    'The file was downloaded. It was not blocked; you can delete it without opening it.'],
  avisoInterrompidoTitulo: ['Download interrompido', 'Download interrupted'],
  avisoInterrompidoTexto: ['O navegador interrompeu este download. Esta janela não pode retomá-lo.',
    'The browser interrupted this download. This window cannot resume it.'],
  avisoPausadoSuspeito: ['Download suspeito pausado', 'Suspicious download paused'],
  avisoPausadoConfirmar: ['Download pausado para confirmar', 'Download paused for confirmation'],
  avisoPausadoTexto: ['O download está pausado. Fechar esta janela não o libera.', 'The download is paused. Closing this window does not release it.'],
  avisoPausadoNaoRetoma: ['O download está pausado, mas o navegador não permite retomá-lo agora. Você ainda pode cancelá-lo.',
    'The download is paused, but the browser cannot resume it now. You can still cancel it.'],
  avisoPausaNaoConfirmadaTitulo: ['Não foi possível confirmar a pausa', 'Could not confirm the pause'],
  avisoPausaNaoConfirmadaTexto: ['O download ainda está em andamento. Você pode tentar cancelá-lo, mas ele pode terminar antes.',
    'The download is still in progress. You can try to cancel it, but it may finish first.'],
  avisoCanceladoTitulo: ['Download cancelado', 'Download canceled'],
  avisoLiberadoTitulo: ['Download liberado', 'Download allowed'],
  avisoPodeFechar: ['$1 Pode fechar esta janela.', '$1 You can close this window.'],
  avisoErroDecisao: ['Não foi possível registrar a decisão.', 'Could not record the decision.'],
  avisoErroExtensao: ['Não foi possível falar com a extensão. Tente de novo.', 'Could not reach the extension. Try again.'],
  avisoApagadoTitulo: ['Arquivo apagado', 'File deleted'],
  avisoApagadoTexto: ['O arquivo foi apagado. Pode fechar esta janela.', 'The file was deleted. You can close this window.'],
  avisoErroApagar: ['Não consegui apagar sozinho. Mostre a pasta e apague o arquivo sem abrir.',
    'Could not delete it automatically. Show the folder and delete the file without opening it.']
};

export const IDIOMAS = { pt_BR: 0, en: 1 };

/** Converte "$1" em "$P1$" com o bloco "placeholders" que o chrome.i18n exige. */
export function paraChrome(texto) {
  const entrada = { message: texto.replace(/\$(\d)/g, (_, n) => '$P' + n + '$') };
  const numeros = [...new Set([...texto.matchAll(/\$(\d)/g)].map((m) => m[1]))].sort();
  if (numeros.length) {
    entrada.placeholders = Object.fromEntries(numeros.map((n) => ['p' + n, { content: '$' + n }]));
  }
  return entrada;
}

export function gerar() {
  const arquivos = {};
  for (const [idioma, indice] of Object.entries(IDIOMAS)) {
    const json = Object.fromEntries(Object.entries(MENSAGENS).map(([chave, textos]) => [chave, paraChrome(textos[indice])]));
    arquivos[idioma] = JSON.stringify(json, null, 2) + '\n';
  }
  return arquivos;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const raiz = new URL('../extensao/_locales/', import.meta.url);
  const conferir = process.argv.includes('--conferir');
  let desatualizado = false;
  for (const [idioma, conteudo] of Object.entries(gerar())) {
    const destino = new URL(idioma + '/messages.json', raiz);
    if (conferir) {
      let atual = '';
      try { atual = readFileSync(destino, 'utf8'); } catch (e) { /* ausente */ }
      if (atual !== conteudo) { desatualizado = true; console.error('Desatualizado: _locales/' + idioma + '/messages.json'); }
    } else {
      mkdirSync(new URL(idioma + '/', raiz), { recursive: true });
      writeFileSync(destino, conteudo);
      console.log('Gravado: extensao/_locales/' + idioma + '/messages.json');
    }
  }
  if (desatualizado) { console.error('Rode: node ferramentas/mensagens.mjs'); process.exit(1); }
}
