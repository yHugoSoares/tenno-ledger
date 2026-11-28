# Tenno Ledger Helper

An optional Chromium extension that removes the copy/paste step from Tenno Ledger.

> Unofficial fan project. Not affiliated with, endorsed by, or sponsored by Digital Extremes.

It does two things:

1. Reads the public `gid` cookie from `warframe.com`.
2. Fetches the public profile JSON from `api.warframe.com`, which the page cannot read directly because of CORS.

It does **not** read `session`, `remember-me`, or `XSRF` cookies, and it never sends anything to the Tenno Ledger server. There is no Tenno Ledger server.

## What it can and cannot do

| | |
| --- | --- |
| ✅ Skips the gid copy/paste | Reads only the public identifier, then the same public profile the site already uses. |
| ✅ Works without CORS | The fetch runs in the extension background with host permission. |
| ❌ Reads your inventory | Warframe's inventory endpoint needs a nonce held by the *running game client*, not a website login. A browser extension cannot get it. |
| ❌ Bypasses DE throttling | The request still comes from your IP. The app keeps its 12-hour cache. |
| ❌ Logs in for you | You must already be logged in at `warframe.com` in the same browser profile. |

## Install (Chrome, Edge, Brave, Opera)

1. Download `tenno-ledger-helper.zip` from the deployed site (`/downloads/tenno-ledger-helper.zip`) or build it:

   ```bash
   npm run package:extension
   ```

2. Unzip it. You should see `manifest.json`, `background.js`, `content.js`, `popup.html`, and `icons/`.
3. Open `chrome://extensions` (or `edge://extensions`, `brave://extensions`).
4. Turn on **Developer mode**.
5. Choose **Load unpacked** and select the unzipped folder.
6. Open Tenno Ledger, click the helper icon in the toolbar, and choose **Enable on this site**.
7. Log in at `warframe.com` in the same browser. Return to Tenno Ledger and press **Load my profile**.

Chrome will warn that the extension is unpacked. That is expected; it is not on the Chrome Web Store.

## Permissions

- **`cookies`** — reads only `gid` on `warframe.com`. The code never asks for any other cookie.
- **`https://www.warframe.com/*`, `https://api.warframe.com/*`** — needed to read the cookie and fetch the public profile.
- **`scripting`, `activeTab`** — injects the small bridge into the Tenno Ledger tab.
- **Optional site access** — requested only when you click **Enable on this site**, and only for that origin. You can revoke it from the popup or from the browser's extension settings.

## Privacy

The helper stores nothing. It has no analytics, no remote configuration, and no Tenno Ledger account. The profile response goes straight to the open Tenno Ledger tab, where it is trimmed and cached in `localStorage` like a pasted profile.

## Remove it

- Open the helper popup and choose **Disable on this site**, or
- Open `chrome://extensions`, find **Tenno Ledger Helper**, and choose **Remove**.

## Development

The extension is plain JavaScript with no build step. Edit the files and press the reload button on `chrome://extensions`.

If you change the page-side channel or message names, keep them in sync with `src/lib/extension.ts`.
