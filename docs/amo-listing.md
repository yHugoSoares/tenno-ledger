# AMO listing copy

Ready-to-paste text for the Firefox listing. Keep it in sync with `extension/manifest.firefox.json` and `PRIVACY.md`.

## Name

Tenno Ledger Helper (Unofficial)

## Summary

Unofficial companion for the Tenno Ledger Warframe mastery tracker. Reads only the public gid identifier and passes your public profile to the tab you enable.

## Description

Tenno Ledger Helper is an unofficial, open-source companion for the Tenno Ledger website, a Warframe mastery tracker. It removes the copy/paste step: it reads your public `gid` identifier from an existing warframe.com session, fetches your public profile from Digital Extremes' public profile endpoint, and passes the response to the Tenno Ledger tab you enabled.

### What it does

- Reads only the public `gid` identifier (a 24-character public account ID) from warframe.com.
- Fetches the same public profile response the Tenno Ledger website already uses.
- Returns that response to the Tenno Ledger tab you enabled.
- Adds no accounts, analytics, telemetry, advertising, or remote code.

### What it never does

- It does not ask for your password.
- It does not read `session`, `remember-me`, or `XSRF` cookies.
- It does not read your inventory. Warframe's inventory endpoint requires a nonce held by the running game client, not a website session.
- It does not send your profile to the developer. There is no developer server.
- It does not run on other sites unless you explicitly enable it on that site.

### Permissions and data

- **Cookies:** the browser grants cookie access for warframe.com. The code reads only `gid`.
- **warframe.com and api.warframe.com:** used to read that identifier and fetch the public profile.
- **Optional site access:** requested only for the Tenno Ledger origin when you click **Enable on this site**. It can be revoked from the popup or the browser's extension settings.
- **Firefox data collection:** the helper declares **personally identifying information** (the public gid and display name) and **website content** (the cookie value, request/response, and profile). These are used only to fetch the profile and pass it to the tab you enabled. They are not sent to the developer.

### Unofficial

This is an unofficial fan project. It is not affiliated with, endorsed by, or sponsored by Digital Extremes. Warframe and related assets are trademarks of Digital Extremes.

Source: https://github.com/yHugoSoares/tenno-ledger

Privacy policy: https://github.com/yHugoSoares/tenno-ledger/blob/main/PRIVACY.md

## Notes for reviewers

> This is an unofficial fan tool for the Tenno Ledger website. It has no developer server and does not collect analytics.
>
> It reads only the public `gid` cookie from warframe.com. The exact call is `api.cookies.get({ name: "gid" })` in `background.js`; the code never requests `session`, `remember-me`, or `XSRF`.
>
> It fetches `https://api.warframe.com/cdn/getProfileViewingData.php?playerId=<gid>`, the same public profile endpoint the website already uses, because the page cannot read it cross-origin. The response is returned only to the Tenno Ledger tab the user enabled.
>
> The content script is registered only after the user clicks **Enable on this site**, ticks the disclosure checkbox, and grants optional host access to that origin. It relays a `window.postMessage` request to the background. There is no remote code, no `eval`, no analytics, and no storage.
>
> Version 0.2.0 fixes the data declaration in the previous listing. The earlier build declared `required: ["none"]` even though the helper reads the public gid and fetches the public profile. That was inaccurate. The current manifest declares `personallyIdentifyingInfo` and `websiteContent`, and the popup adds an explicit consent step. No new account access was added.
>
> Full unminified source: https://github.com/yHugoSoares/tenno-ledger/tree/main/extension

## Reviewer test plan

No Warframe account is needed to verify the consent and permission flow.

1. Install the build and open the popup on a Tenno Ledger tab.
2. The consent checkbox is unchecked and **Enable on this site** is disabled.
3. Tick the checkbox and enable. The browser's optional-permission prompt names only that origin.
4. The extension registers the bridge only for that origin; **Disable on this site** removes it and the permission.
5. The app shows the helper panel only after the content script answers a `PING`; no other site is touched.
6. With no warframe.com session, **Load my profile** returns “No gid cookie was found” and makes no profile request.
7. With a session, `background.js` reads only `gid` via `api.cookies.get`, fetches the public profile from `api.warframe.com`, and returns it to the enabled tab. No request goes to a developer server.
8. Inspect `background.js`, `content.js`, and `popup.js`; the package is unminified and has no remote code, `eval`, analytics, or storage.

## Appeal note

If appealing the earlier decision, use the link in the AMO email and include:

- The add-on is an unofficial companion, not an official Warframe or Digital Extremes tool.
- The previous `data_collection_permissions: ["none"]` declaration was inaccurate; 0.2.0 declares the actual categories.
- The helper never reads authentication/session cookies or asks for a password.
- The listing now includes an explicit consent checkbox and a data-flow explanation.
- The code is open source and unminified; no remote code or analytics.
