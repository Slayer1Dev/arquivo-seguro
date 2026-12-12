# Arquivo Seguro

[![Tests](https://github.com/Slayer1Dev/arquivo-seguro/actions/workflows/ci.yml/badge.svg)](https://github.com/Slayer1Dev/arquivo-seguro/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Slayer1Dev/arquivo-seguro?label=release)](https://github.com/Slayer1Dev/arquivo-seguro/releases/latest)
[![MIT license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[Português](README.md) · [English](README.en.md)

A Chrome, Edge and Brave extension that warns you when an attachment or download **pretends to be a document**. `Invoice_October.pdf.js` looks like a PDF, but it is a script: that is how many email and WhatsApp scams arrive. The extension reads only the file **name**, runs entirely in your browser and sends nothing anywhere.

![The extension flagging the attachment Invoice_October.pdf.js in a fictional inbox](docs/capturas/en/pagina.png)

## How it works

1. **In your email:** on Gmail, Outlook, Yahoo, Proton, Zoho and WhatsApp Web, when the page exposes the attachment name, a disguised attachment gets an outline and a warning that explains why, before you download it.
2. **On download:** on any site, the extension pauses a suspicious download as soon as Chrome reports that it started. You decide: **Cancel** or, after a 10-second wait, **Download anyway**.
3. **In the popup:** pending decisions and recent alerts stay in the extension icon. Closing the warning window does not release the download.

<table>
  <tr>
    <td width="58%"><img src="docs/capturas/en/aviso.png" alt="Decision window: suspicious download paused, with Cancel download and Download anyway buttons"></td>
    <td width="42%"><img src="docs/capturas/en/popup.png" alt="Extension popup with a download waiting for a decision and the recent alerts"></td>
  </tr>
</table>

These screenshots are real: `npm run capturas` opens Chromium with the extension loaded, downloads harmless test files and captures the screens.

## Install

The extension is not on the Chrome Web Store. Installing it by hand takes a minute:

1. Download `arquivo-seguro-<version>.zip` from the [latest release](https://github.com/Slayer1Dev/arquivo-seguro/releases/latest) and extract it to a folder you will keep (for example, `Documents\arquivo-seguro`).
2. Open `chrome://extensions` (on Edge, `edge://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and pick the extracted folder, the one that contains `manifest.json`.

To update, extract the new version over the same folder and click **Reload** on the extension's card. If you prefer git, `git clone` the repository and select the `extensao` folder; to update, `git pull` and **Reload**.

The interface follows the browser language: Portuguese in Brazil, English everywhere else.

## What it detects

| Situation | Example | Alert |
|---|---|---|
| A document-like name ending in a script, program or shortcut extension | `Invoice.pdf.js`, `contract.docx.lnk`, `Invoice_pdf.exe` | high, pauses |
| Spaces or invisible characters hiding the final extension | `receipt.pdf        .exe`, a Unicode direction character | high, pauses |
| A document name on a shortcut or command file | `Invoice.lnk`, `Receipt.url` | high, pauses |
| A disk image or package pretending to be a document | `attachment.docx.iso`, `contract.pdf.msixbundle` | high, pauses |
| An archive pretending to be a document or image | `photos.jpg.zip` | medium, pauses |
| A link that shows a document but downloads another type | visible `Invoice.pdf`, file `invoice.hta` | high, pauses |
| A script, HTML page or macro-capable document from email or messaging | `install.bat`, `page.html`, `spreadsheet.xlsm` | medium or high, pauses |
| An ordinary script downloaded from a website, with no disguise | `jquery.min.js`, `install.bat` | medium, **only recorded** in the popup |

Ordinary names do not trigger an alert: `report.pdf`, `invoice.zip`, `WhatsApp_Setup.exe`, `ubuntu-24.04.iso`. The full list of extensions is in [`extensao/regras.js`](extensao/regras.js). The lure words it knows are mostly Brazilian (boleto, nota fiscal, comprovante) plus a few in English (invoice, receipt, payment, remittance, statement).

**What it does not do:** it does not open or inspect file contents, does not detect viruses and does not replace your antivirus. A very small file can finish downloading before the pause; in that case the window says the download already finished and offers to delete the file. Technical details and Chrome API limits are in [docs/how-it-works.md](docs/how-it-works.md).

## Privacy

No server, no analytics, no network requests. The extension stores its settings, the last 30 alerts and pending decisions in the browser itself. It does not read email text: only attachment controls that declare a filename. Details and permissions in [PRIVACY.md](PRIVACY.md).

## Development

Requires Node.js 20 or newer. The files in `teste/iscas/` contain only text comments; the name is what is being tested.

```bash
npm ci
npx playwright install chromium   # once, for the browser test
npm test                          # unit tests + end-to-end in Chromium
npm run pacote                    # builds dist/arquivo-seguro-<version>.zip
npm run capturas                  # regenerates the images in docs/capturas
```

| Folder | Contents |
|---|---|
| `extensao/` | The extension (Manifest V3, no dependencies). `regras.js` analyzes names; `fundo.js` is the downloads service worker; `conteudo.js` flags attachments on pages; `_locales/` holds the strings. |
| `teste/` | Unit tests with a simulated Chrome API, an end-to-end test in Chromium, harmless test files and test pages. |
| `ferramentas/` | Generators for the strings (`mensagens.mjs`), the package, the screenshots and the icons. |

The code and folder names are in Portuguese. Interface strings live in [`ferramentas/mensagens.mjs`](ferramentas/mensagens.mjs), Portuguese and English side by side; `npm run mensagens` writes the `messages.json` files. GitHub Actions runs every test on each push; a `v*` tag publishes a release with the `.zip` and its SHA-256. History in [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE).
