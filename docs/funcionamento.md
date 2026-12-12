# Como o Arquivo Seguro funciona

[Português](funcionamento.md) · [English](how-it-works.md) · [Voltar ao README](../README.md)

Detalhes técnicos, limites da API do Chrome e o roteiro de teste manual.

## Pontos de verificação

1. **Download** (`extensao/fundo.js`): acompanha o download em qualquer site e tenta uma pausa preventiva assim que o Chrome informa que ele começou. Downloads comuns são retomados automaticamente quando a confirmação geral está desligada; os que exigem decisão mantêm a pausa, se o Chrome a confirmou. O popup permite reencontrar decisões pendentes.
2. **Página** (`extensao/conteudo.js`): examina apenas controles visíveis com atributo de download ou metadado de nome de arquivo. Nos webmails e no WhatsApp Web, isso permite avisar sobre alguns anexos identificados por esses atributos. A opção “Verificar links de download em todos os sites” amplia a leitura de controles de download após permissão do navegador. Texto corrido, resultados de busca sem controle de download, elementos ocultos e links comuns não geram aviso na página; se um link comum iniciar um download, o monitor de downloads ainda analisa seu nome.

## Confirmação de downloads

Com **“Pedir confirmação em TODO download” desligada** (padrão), downloads sem sinal suspeito são liberados automaticamente após uma possível pausa breve de triagem. Ao ligá-la no popup, a extensão tenta pedir decisão também para arquivos comuns. A opção “Proteção ligada” controla a verificação.

**Alerta sem pausa (desde a 1.2.0).** Um script comum baixado de um site, sem disfarce no nome e fora de e-mail ou mensagem (por exemplo `jquery.min.js` ou `instalar.bat`), não exige decisão: a pausa de triagem é desfeita, o download segue e o arquivo entra nos “Alertas recentes” do popup como “só aviso, sem pausa”, com o número no ícone. Nome disfarçado, nível alto ou origem em e-mail ou mensagem continuam pausando.

Com a proteção ligada, a extensão chama `pause()` imediatamente em `onCreated`, antes de consultar configurações e nome. Se o nome ainda não está disponível, aguarda brevemente `onDeterminingFilename` ou uma mudança posterior; sem nome nem decisão pendente, libera a pausa temporária depois de 2 segundos para não prender o download indefinidamente. Quando há um alerta, a janela só diz **“pausado”** depois de consultar o estado no Chrome. Se a pausa não foi confirmada, informa que o download ainda está em andamento. Se ele já terminou, informa que foi baixado e oferece **“Apagar o arquivo”** como ação explícita.

Quando o download está pausado, **“Cancelar download”** é a ação principal. **“Baixar mesmo assim”** começa desabilitado e só fica disponível depois de 10 segundos. O início desse prazo fica salvo no navegador e o service worker confere o prazo novamente no clique. Fechar a janela não libera o download: abra o popup da extensão, encontre **“Downloads aguardando decisão”** e clique em **“Abrir aviso”**. Cada download mantém seu próprio nome, motivos, prazo e decisão. Cancelar não reinicia o download; retomar só é tentado se o Chrome ainda o mostrar ativo, pausado e retomável.

## Limites

- A extensão não abre, executa nem examina o conteúdo dos arquivos. Ela não detecta malware e não garante que um arquivo seja seguro ou perigoso. Não substitui a proteção do navegador ou do antivírus.
- A API de downloads informa o início e a determinação do nome quando o processo já começou. Um arquivo pequeno pode terminar antes que `pause()` consiga agir. Nesse caso, o aviso é posterior à conclusão; a extensão não afirma que bloqueou o arquivo. `cancel()` não transforma um download cancelado em pausado e não permite retomá-lo depois.
- `onDeterminingFilename` retém a definição do nome de destino até o callback `suggest()`; isso não interrompe necessariamente a transferência. Aqui o callback é liberado em até 4 segundos, sem esperar uma escolha humana indefinidamente. A API não oferece garantia geral de bloqueio antes do início baseada no nome. Veja a [documentação oficial de `chrome.downloads`](https://developer.chrome.com/docs/extensions/reference/api/downloads).
- O service worker do Manifest V3 pode ser encerrado após 30 segundos ocioso ou quando uma solicitação excede 5 minutos. A extensão salva decisões pendentes em `chrome.storage.local` e reconcilia seu estado quando volta a funcionar, mas não pode prometer que todo evento chegue antes de um download rápido. Veja o [ciclo de vida oficial do service worker](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle).
- A extensão não vê o que há **dentro** de um `.zip`, `.rar`, imagem de disco ou documento capaz de conter macros. O sufixo `.docm` ou `.xlsm` indica capacidade de macro, não a presença de macro no arquivo.
- A leitura antecipada de anexos depende dos atributos usados por cada webmail, que podem mudar. Links sem metadado de download só são avaliados quando o Chrome informa um download. Nomes são exibidos como texto, sem interpretar o conteúdo deles como HTML.

## Perguntas frequentes

**Detecta vírus ou malware?** Não. O alerta aponta sinais no nome e na extensão final; ele não examina o conteúdo do arquivo.

**Consegue impedir todo download suspeito?** Não. A primeira tentativa de pausa ocorre assim que o Chrome avisa que o download começou, antes mesmo de informar o nome. Um arquivo pequeno ainda pode terminar antes da pausa.

**Lê meus e-mails ou envia dados?** Não lê o texto corrido das mensagens nem envia dados. Em webmails compatíveis, examina controles visíveis de anexos que declaram um nome de arquivo. A opção de verificar controles de download em todos os sites exige permissão adicional do navegador.

**Por que uma página de busca com exemplos não deve gerar aviso?** Texto comum, links sem indicação de download e elementos ocultos não são tratados como anexos. Se algum link iniciar um download real, o monitor de downloads avalia o nome informado pelo Chrome.

## Testar com arquivos inofensivos

Os arquivos em `teste/iscas/` contêm somente texto ou comentários. O nome é o objeto do teste; nenhum exemplo é um programa, atalho funcional, imagem de disco, macro ou documento real.

```bash
npm run test:unidade     # regras, fluxo com a API do Chrome simulada, página e idiomas
npm run test:navegador   # Chromium real com a extensão carregada
npm run servidor         # páginas de teste em http://127.0.0.1:4173
```

O teste `fluxo.test.mjs` simula a API do Chrome para conferir transições de estado. O `navegador.test.mjs` abre o Chromium do Playwright com a extensão, baixa iscas de verdade e confere a pausa, o cancelamento, o arquivo comum sem aviso, o script comum só registrado, o alerta numa caixa de entrada fictícia e a interface em português e em inglês. Ele não substitui o roteiro manual abaixo no Chrome instalado. O servidor local mostra a simulação em `http://127.0.0.1:4173/teste/simulacao.html`. No Chrome, abra `chrome://extensions`, ative **Modo do desenvolvedor**, escolha **Carregar sem compactação** e selecione `extensao`. Abra também `http://127.0.0.1:4173/teste/baixar.html` para os downloads. As iscas são pequenas e costumam terminar antes da pausa; acrescente `?lento=1` ao endereço de uma isca para o servidor entregá-la devagar e a pausa aparecer. A página `simulacao.html` testa a marcação de anexos e links na página sem precisar instalar a extensão.

Checklist para a verificação manual no Chrome:

1. Baixe uma isca suspeita e confira se a janela mostra o nome correto e o estado **pausado**, quando o Chrome confirmar a pausa.
2. Clique em **Cancelar download** e confirme no Chrome que ele não continua. Inicie outra isca: **Baixar mesmo assim** deve ficar desabilitado antes dos 10 segundos e funcionar depois, somente se o download ainda estiver pausado e retomável.
3. Feche uma janela sem escolher. O download não deve ser liberado; reabra a decisão pela lista do popup. Faça dois downloads suspeitos ao mesmo tempo e confira nomes, motivos, prazos e decisões separados, sem janelas duplicadas para o mesmo ID.
4. Com a confirmação geral desligada, baixe `relatorio.pdf` e os outros controles: não devem pedir decisão por nome. `biblioteca.min.js` não deve pausar, só aparecer nos alertas recentes. Ligue **Pedir confirmação em TODO download** e repita um controle: deve pedir decisão. Confira também controles semelhantes aos casos suspeitos para evitar falsos positivos.
5. Teste um arquivo muito pequeno e confira se, caso termine antes da pausa, a janela diz que **já foi baixado**. Apague somente pelo botão explícito se desejar.
6. Com um download pausado, feche as ferramentas do service worker, aguarde a suspensão e reabra o popup; confira se a decisão e o prazo persistem. Teste também mudança de nome ou estado reportada pelo Chrome. Registre o que o navegador realmente mostrou; não marque como pausado um arquivo já concluído.

