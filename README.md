# Arquivo Seguro

[![Testes](https://github.com/Slayer1Dev/arquivo-seguro/actions/workflows/ci.yml/badge.svg)](https://github.com/Slayer1Dev/arquivo-seguro/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Slayer1Dev/arquivo-seguro?label=release)](https://github.com/Slayer1Dev/arquivo-seguro/releases/latest)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue)](LICENSE)

[Português](README.md) · [English](README.en.md)

Extensão para Chrome, Edge e Brave que avisa quando um anexo ou download **finge ser um documento**. `Boleto_Outubro.pdf.js` parece um PDF, mas é um script: é assim que muito golpe por e-mail e WhatsApp chega. A extensão lê só o **nome** do arquivo, roda inteira no navegador e não envia nada para lugar nenhum.

![Alerta da extensão sobre o anexo Boleto_Outubro.pdf.js numa caixa de entrada fictícia](docs/capturas/pt-BR/pagina.png)

## Como funciona

1. **No e-mail:** no Gmail, Outlook, Yahoo, Proton, Zoho e WhatsApp Web, quando a página expõe o nome do anexo, o anexo disfarçado ganha uma moldura e um aviso explicando o porquê, antes de você baixar.
2. **No download:** em qualquer site, a extensão pausa o download suspeito assim que o Chrome avisa que ele começou. Você decide: **Cancelar** ou, depois de 10 segundos de espera, **Baixar mesmo assim**.
3. **No popup:** decisões pendentes e os últimos alertas ficam no ícone da extensão. Fechar a janela de aviso não libera o download.

<table>
  <tr>
    <td width="58%"><img src="docs/capturas/pt-BR/aviso.png" alt="Janela de decisão: download suspeito pausado, com os botões Cancelar download e Baixar mesmo assim"></td>
    <td width="42%"><img src="docs/capturas/pt-BR/popup.png" alt="Popup da extensão com um download aguardando decisão e os alertas recentes"></td>
  </tr>
</table>

As capturas acima são reais: `npm run capturas` abre o Chromium com a extensão carregada, baixa iscas inofensivas e fotografa as telas.

## Instalar

A extensão não está na Chrome Web Store. A instalação é manual e leva um minuto:

1. Baixe o `arquivo-seguro-<versão>.zip` da [última release](https://github.com/Slayer1Dev/arquivo-seguro/releases/latest) e extraia numa pasta que você vai manter (por exemplo, `Documentos\arquivo-seguro`).
2. Abra `chrome://extensions` (no Edge, `edge://extensions`) e ligue o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e escolha a pasta extraída, a que tem o `manifest.json`.

Para atualizar, extraia a versão nova por cima da mesma pasta e clique em **Recarregar** no cartão da extensão. Se preferir pelo git, `git clone` e selecione a pasta `extensao`; para atualizar, `git pull` e **Recarregar**.

A interface segue o idioma do navegador: português no Brasil, inglês nos demais.

## O que ela detecta

| Situação | Exemplo | Aviso |
|---|---|---|
| Documento aparente com extensão de script, programa ou atalho | `Boleto.pdf.js`, `contrato.docx.lnk`, `Fatura_pdf.exe` | alto, pausa |
| Espaços ou caracteres invisíveis escondendo a extensão final | `comprovante.pdf        .exe`, caractere Unicode de direção | alto, pausa |
| Nome de documento em atalho ou comando | `Boleto.lnk`, `Nota_Fiscal.url` | alto, pausa |
| Imagem de disco ou pacote fingindo ser documento | `anexo.docx.iso`, `contrato.pdf.msixbundle` | alto, pausa |
| Compactado fingindo ser documento ou imagem | `fotos.jpg.zip` | médio, pausa |
| Link que mostra um documento e baixa outro tipo | texto `Nota.pdf`, arquivo `nf.hta` | alto, pausa |
| Script, página HTML ou documento com macro vindo de e-mail ou mensagem | `instalar.bat`, `pagina.html`, `planilha.xlsm` | médio ou alto, pausa |
| Script comum baixado de um site, sem disfarce | `jquery.min.js`, `instalar.bat` | médio, **só registra** no popup |

Nomes comuns não geram aviso: `relatorio.pdf`, `Boleto.zip`, `WhatsApp_Setup.exe`, `ubuntu-24.04.iso`. A lista completa de extensões está em [`extensao/regras.js`](extensao/regras.js).

**O que ela não faz:** não abre nem examina o conteúdo dos arquivos, não detecta vírus e não substitui o antivírus. Um arquivo muito pequeno pode terminar de baixar antes da pausa; nesse caso a janela diz que o download já terminou e oferece apagar o arquivo. Os detalhes técnicos e os limites da API do Chrome estão em [docs/funcionamento.md](docs/funcionamento.md).

## Privacidade

Sem servidor, sem analytics, sem requisições de rede. A extensão guarda no próprio navegador as preferências, os últimos 30 alertas e as decisões pendentes. Ela não lê o texto dos e-mails: só os controles de anexo que declaram um nome de arquivo. Detalhes e permissões em [PRIVACIDADE.md](PRIVACIDADE.md).

## Desenvolvimento

Requer Node.js 20 ou mais novo. As iscas em `teste/iscas/` contêm só comentários de texto; o nome é o objeto do teste.

```bash
npm ci
npx playwright install chromium   # uma vez, para o teste no navegador
npm test                          # unidade + ponta a ponta no Chromium
npm run pacote                    # gera dist/arquivo-seguro-<versão>.zip
npm run capturas                  # refaz as imagens de docs/capturas
```

| Pasta | Conteúdo |
|---|---|
| `extensao/` | A extensão (Manifest V3, sem dependências). `regras.js` analisa o nome; `fundo.js` é o service worker dos downloads; `conteudo.js` marca anexos na página; `_locales/` tem os textos. |
| `teste/` | Testes de unidade com a API do Chrome simulada, teste de ponta a ponta no Chromium, iscas e páginas de teste. |
| `ferramentas/` | Geração dos textos (`mensagens.mjs`), do pacote, das capturas e dos ícones. |

Os textos da interface ficam em [`ferramentas/mensagens.mjs`](ferramentas/mensagens.mjs), português e inglês lado a lado; `npm run mensagens` gera os `messages.json`. A cada envio o GitHub Actions roda todos os testes; uma tag `v*` gera a release com o `.zip` e o SHA-256. Histórico em [CHANGELOG.md](CHANGELOG.md).

## Licença

[MIT](LICENSE).
