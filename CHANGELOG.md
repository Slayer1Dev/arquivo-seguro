# Histórico de versões

Cada versão tem um resumo em inglês logo abaixo. Each version has an English summary below it.

## [1.2.1] - 2026-12-13

- Popup redesenhado: cartão de estado no topo (verde com a proteção ligada, vermelho com ela desligada) com chave de liga e desliga, tema escuro que segue o sistema, downloads pausados em cartão com o botão "Abrir aviso" em destaque, alertas com ícone de origem, selo de risco e hora relativa ("há 5 min"), e opções avançadas recolhidas (abrem sozinhas se alguma estiver ligada).

*English:* redesigned popup: status card with an on/off switch, dark theme, highlighted paused downloads, alerts with source icon, risk badge and relative time, and collapsed advanced options.

## [1.2.0] - 2026-12-12

- Script comum baixado de um site, sem disfarce e fora de e-mail (`jquery.min.js`, `instalar.bat`), não pausa mais nem pede os 10 segundos: entra nos alertas recentes do popup como "só aviso, sem pausa". Disfarce, nível alto e origem em e-mail continuam pausando.
- Interface em inglês pelo `chrome.i18n`: o idioma segue o navegador (português no Brasil, inglês nos demais).
- Iscas em inglês reconhecidas: payment, remittance, statement.
- Teste de ponta a ponta no Chromium com a extensão carregada, testes de idioma e GitHub Actions com release automática.
- README com capturas reais, instalação pelo `.zip` da release, documentação técnica em `docs/` e licença MIT.

*English:* ordinary scripts from websites are now only recorded instead of paused; English interface; English lure words; end-to-end Chromium test, CI and automated releases; README with real screenshots and MIT license.

## [1.1.2] - 2026-10-09

- Pausa logo no início do download, antes de saber o nome, e recupera o estado da triagem se o service worker reiniciar.

*English:* pauses downloads earlier and recovers the temporary screening state after a service worker restart.

## [1.1.1] - 2026-10-09

- Corrige falsos positivos: texto corrido de páginas e resultados de busca não geram mais aviso; só controles de download e anexos.

*English:* avoids page-text false positives; only download and attachment controls are checked.

## [1.1.0] - 2026-10-09

- Primeira versão publicada no GitHub, com testes e política de privacidade.

*English:* first version published on GitHub, with tests and a privacy policy.

## [1.0.0] - 2026-10-08

- Primeira versão, usada só localmente.

*English:* first version, used locally only.
