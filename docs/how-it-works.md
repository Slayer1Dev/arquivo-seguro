# How Arquivo Seguro works

[Português](funcionamento.md) · [English](how-it-works.md) · [Back to the README](../README.en.md)

Technical details, Chrome API limits and the manual test script.

## Checkpoints

1. **Downloads** ([`extensao/fundo.js`](../extensao/fundo.js)): monitors downloads from any site and attempts a preventive pause as soon as Chrome reports that a download has begun. Ordinary downloads are resumed automatically when confirmation for all downloads is off; those requiring a decision stay paused if Chrome confirmed the pause. Pending decisions can be reopened from the popup.
2. **Pages** ([`extensao/conteudo.js`](../extensao/conteudo.js)): examines only visible controls with a download attribute or declared filename metadata. On supported webmail sites and WhatsApp Web, some attachments can be flagged through these attributes. The optional **Check download links on every site** setting extends this to every site after the browser grants permission. Ordinary prose, search results without download controls, hidden elements and ordinary links do not trigger a page alert. If an ordinary link starts a download, the downloads monitor still checks its filename.

## Download confirmation

With **Ask before EVERY download** off (the default), downloads without a suspicious name are released automatically after a possible brief screening pause. Turning it on makes the extension try to request a decision for ordinary files too. **Protection on** controls all checking.

**Alert without a pause (since 1.2.0).** An ordinary script downloaded from a website, with no disguise in its name and not from email or messaging (for example `jquery.min.js` or `install.bat`), does not require a decision: the screening pause is undone, the download continues and the file is listed under **Recent alerts** in the popup as “alert only, not paused”, with a count on the toolbar icon. A disguised name, a high-risk result or an email or messaging source still pauses the download.

With protection on, the extension calls `pause()` immediately in `onCreated`, before reading settings or the filename. If the name is not available yet, it briefly waits for `onDeterminingFilename` or a later change; without a name or a pending decision, it releases the temporary pause after 2 seconds so the download is not left stuck. The warning window says **paused** only after checking Chrome's actual state. If the pause was not confirmed, it says the download is still in progress. If the download has finished, it says so and offers **Delete the file** as an explicit action.

When a download is paused, **Cancel download** is the primary action. **Download anyway** starts disabled and becomes available after 10 seconds. The start of this delay is saved in the browser, and the service worker checks it again on click. Closing the window does not release the download: open the extension popup, find **Downloads waiting for a decision** and click **Open warning**. Each download keeps its own name, reasons, delay and decision. Canceling never restarts a download; resuming is attempted only if Chrome still reports it as active, paused and resumable.

## Limitations

- This is a **suspicious filename warning**, not a malware scanner. It does not open, run or inspect file contents, cannot establish whether a file is safe or dangerous, and does not replace browser or antivirus protection.
- Chrome's downloads API reports creation and filename determination after the download has begun. A small file can finish before `pause()` takes effect. In that case the warning appears after completion and does not claim the file was blocked. `cancel()` does not turn a canceled download into a paused, resumable one.
- `onDeterminingFilename` holds the choice of the target filename until its `suggest()` callback; this does not necessarily stop data transfer. This extension calls the callback within 4 seconds instead of waiting indefinitely for a human choice. The API cannot guarantee in general that a filename-based check blocks a download before it starts. See the official [`chrome.downloads` documentation](https://developer.chrome.com/docs/extensions/reference/api/downloads).
- A Manifest V3 service worker can stop after 30 seconds of inactivity or when a request exceeds 5 minutes. Pending decisions are saved in `chrome.storage.local` and reconciled when it wakes up, but the extension cannot promise to act before every fast download completes. See the official [service worker lifecycle documentation](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle).
- The extension cannot see **inside** a `.zip`, `.rar`, disk image or macro-capable document. A `.docm` or `.xlsm` suffix means the format can contain macros; it does not prove that this particular file contains one.
- Early attachment checks depend on attributes exposed by each webmail interface, which can change. Links without download metadata are evaluated only when Chrome reports an actual download. Filenames are displayed as text, never interpreted as HTML.

## Frequently asked questions

**Does it detect viruses or malware?** No. It flags signals in the filename and final extension without inspecting file contents.

**Can it stop every suspicious download?** No. It first tries to pause as soon as Chrome reports that the download has started, even before a filename is available. A small download may still finish first.

**Does it read my emails or send data?** It does not read ordinary message text or send data. On supported webmail sites, it checks visible attachment controls that declare a filename. Checking download controls on every site requires additional browser permission.

**Why should a search page with example filenames stay quiet?** Ordinary text, links without download metadata and hidden elements are not treated as attachments. If a link starts an actual download, the downloads monitor evaluates the filename reported by Chrome.

## Test with harmless files

The files in [`teste/iscas/`](../teste/iscas/) contain only text or comments. Their **names** are the subject of the test: none is a working program, shortcut, disk image, macro or real document.

```bash
npm run test:unidade     # rules, flow with a simulated Chrome API, page and languages
npm run test:navegador   # real Chromium with the extension loaded
npm run servidor         # test pages at http://127.0.0.1:4173
```

`fluxo.test.mjs` simulates the Chrome API to check state transitions. `navegador.test.mjs` opens Playwright's Chromium with the extension, downloads real test files and checks the pause, the cancellation, an ordinary file with no warning, an ordinary script that is only recorded, the alert on a fictional inbox, and the interface in Portuguese and English. It does not replace the manual script below in an installed Chrome.

In Chrome, open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked** and select the `extensao` folder. Then open `http://127.0.0.1:4173/teste/baixar.html` for download tests. The test files are tiny and usually finish before the pause; add `?lento=1` to a test file's address so the server delivers it slowly and the pause shows up. `simulacao.html` tests attachment and link marking without installing the extension.

Manual Chrome verification checklist:

1. Download a suspicious test file. Check that the window shows the correct name and says **paused** only when Chrome confirms the pause.
2. Click **Cancel download** and confirm in Chrome that it does not continue. Start another suspicious download: **Download anyway** must stay disabled for 10 seconds and work afterward only if the download is still paused and resumable.
3. Close a window without choosing. A paused download must stay paused; reopen the decision from the popup. Start two suspicious downloads together and check that their names, reasons, delays and decisions stay separate, with no duplicate window for one download ID.
4. With confirmation for all downloads off, download `relatorio.pdf` and the other controls; they should not require a decision. `biblioteca.min.js` must not pause and must only appear under recent alerts. Turn **Ask before EVERY download** on and repeat an ordinary control; it should request a decision. Also check benign names similar to the suspicious ones to catch false positives.
5. Test a very small file. If it finishes before the pause, the window must say it **has already finished**. Use the explicit delete button only if you choose to remove it.
6. With a download paused, close the service worker tools, wait for suspension and reopen the popup. Check that the decision and delay persist. Also test a filename or state change reported by Chrome. Record what the browser actually showed; never label an already completed file as paused.
