# Privacy policy: Arquivo Seguro

[Português](PRIVACIDADE.md) · [English](PRIVACY.md)

Last updated: 2026-12-12 (version 1.2.0). The Portuguese version is the reference text.

The Arquivo Seguro extension **does not send, share or sell data**. It processes download names and states locally, has no server, uses no analytics and makes no network requests of its own.

Information obtained through browser APIs is used only for the alerts and decisions described in this policy.

## What the extension reads

- **Names of downloaded files**, the address of the source site and the download state, to analyze the name and, when needed, ask for your decision before continuing.
- **Names in visible download controls and filename metadata** on the email and messaging pages listed at installation (Gmail, Outlook, Yahoo Mail, Proton Mail, Zoho Mail and WhatsApp Web). If you turn on "Check download links on every site", the extension also examines download controls on other pages after the browser grants permission.

Ordinary text in pages, emails and messages is not scanned. On search pages, only explicit download controls are examined. File contents are never opened.

## What is stored

Only in your browser (`chrome.storage.local`): your settings, the list of the last 30 alerts (file name, site, time, the browser's download number and whether it was paused or only recorded), the data needed for download decisions (name, reasons, state, start time and choice) and a temporary marker of the initial pause while the name is identified. The "Clear" button deletes the alert list; removing the extension deletes its local data.

## Permissions

- `downloads`: see a download's name and state, try to pause, resume or cancel it according to your choice, and delete a finished file only when you click to delete it.
- `storage`: keep settings, the local alert history and pending download decisions.
- `scripting` and optional access to all sites: used only if you turn on checking on every site.

## Contact

hubdeferramentas@gmail.com
