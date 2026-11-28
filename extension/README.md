# Tenno Ledger Helper

An optional, unofficial browser extension for Chrome / Edge / Brave / Opera and Firefox. It removes the copy/paste step from Tenno Ledger.

> Unofficial fan project. Not affiliated with, endorsed by, or sponsored by Digital Extremes.

It does two things:

1. Reads the public `gid` cookie from `warframe.com`.
2. Fetches the public profile JSON from `api.warframe.com`, which the page cannot read directly because of CORS.

It never asks for a password and never reads `session`, `remember-me`, or `XSRF` cookies. The response goes only to the Tenno Ledger tab you enabled. It never sends anything to the Tenno Ledger server or to the developer. There is no Tenno Ledger server.

## What it can and cannot do

| | |
| --- | --- |
| ✅ Skips the gid copy/paste | Reads only the public identifier, then the same public profile the site already uses. |
| ✅ Works without CORS | The fetch runs in the extension background with host permission. |
| ❌ Reads your inventory | Warframe's inventory endpoint needs a nonce held by the *running game client*, not a website session. A browser extension cannot get it. |
| ❌ Bypasses DE throttling | The request still comes from your IP. The app keeps its 12-hour cache. |
| ❌ Asks for your password | It only reads the public `gid` from an existing `warframe.com` session. |

## Build the downloads

```bash
npm run package:extension
```

This writes:

- `public/downloads/tenno-ledger-helper-chrome.zip`
- `public/downloads/tenno-ledger-helper-firefox.zip`

Both contain the same scripts. The only difference is `manifest.json`: Chrome uses a service worker, Firefox uses a background script and includes the Gecko add-on ID.

## Install on Chrome, Edge, Brave, or Opera

1. Download `tenno-ledger-helper-chrome.zip` from the deployed site or build it with the command above.
2. Unzip it. You should see `manifest.json`, `background.js`, `content.js`, `popup.html`, and `icons/`.
3. Open `chrome://extensions` (or `edge://extensions`, `brave://extensions`).
4. Turn on **Developer mode**.
5. Choose **Load unpacked** and select the unzipped folder.
6. Open Tenno Ledger, click the helper icon in the toolbar, tick the consent box, and choose **Enable on this site**.
7. Make sure you already have a `warframe.com` session in the same browser. Return to Tenno Ledger and press **Load my profile**.

Chrome will warn that the extension is unpacked. That is expected; it is not on the Chrome Web Store.

## Install on Firefox

1. Download `tenno-ledger-helper-firefox.zip` and unzip it. Firefox 142 or newer is required.
2. Open `about:debugging#/runtime/this-firefox`.
3. Choose **Load Temporary Add-on** and select `manifest.json` in the unzipped folder.
4. Open Tenno Ledger, click the helper icon, tick the consent box, and choose **Enable on this site**.
5. Make sure you already have a `warframe.com` session in the same browser. Return to Tenno Ledger and press **Load my profile**.

Temporary add-ons disappear when Firefox restarts. A permanent install must be signed through addons.mozilla.org, or loaded in a developer build with signature checks disabled. The source is here if you want to sign your own build.

## Firefox data collection declaration

Firefox's built-in consent prompt declares:

- **Personally identifying information** — the public `gid` account identifier and the display name in the profile response.
- **Website content** — the `gid` cookie value, the request and response, and the profile content.

They are used only to fetch the profile from `api.warframe.com` and pass it to the Tenno Ledger tab you enabled. They are not sent to the developer.

## Permissions

- **`cookies`** — the browser grants cookie access for `warframe.com`. The code reads only `gid`; it never reads `session`, `remember-me`, or `XSRF`.
- **`https://www.warframe.com/*`, `https://api.warframe.com/*`** — needed to read the cookie and fetch the public profile.
- **`scripting`, `activeTab`** — injects the small bridge into the Tenno Ledger tab.
- **Optional site access** — requested only when you click **Enable on this site**, and only for that origin. You can revoke it from the popup or from the browser's extension settings.

## Privacy

The helper stores nothing. It has no analytics, no remote configuration, and no Tenno Ledger account. The profile response goes straight to the open Tenno Ledger tab, where it is trimmed and cached in `localStorage` like a pasted profile.

## Remove it

- Open the helper popup and choose **Disable on this site**, or
- Chrome: open `chrome://extensions`, find **Tenno Ledger Helper (Unofficial)**, and choose **Remove**.
- Firefox: open `about:addons`, find **Tenno Ledger Helper (Unofficial)**, and choose **Remove**.

## Development

The extension is plain JavaScript with no build step. Edit the shared files, then:

- Chrome: reload the extension on `chrome://extensions`.
- Firefox: reload the temporary add-on on `about:debugging#/runtime/this-firefox`.

`manifest.json` is the Chrome manifest. `manifest.firefox.json` is the Firefox manifest. `npm run package:extension` produces both zips. `npx web-ext lint` can validate the Firefox build.

If you change the page-side channel or message names, keep them in sync with `src/lib/extension.ts`.
