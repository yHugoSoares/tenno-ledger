# Privacy policy

Tenno Ledger is a free, open-source Warframe mastery tracker. It is an unofficial fan
project and is not affiliated with, endorsed by, or sponsored by Digital Extremes.

This policy covers the website and the optional Tenno Ledger Helper browser extension.

## What the website stores

- **No accounts, analytics, advertising, or tracking pixels.**
- Profile data is processed in your browser. Pasted profile text is parsed locally.
- A successfully fetched or pasted profile is trimmed and cached in `localStorage` for
  up to 12 hours. Manual progress values, item overrides, and the theme choice are also
  stored locally.
- The item database is cached in IndexedDB.
- Share links contain a compressed snapshot in the URL fragment. The fragment is not
  sent to the server. Anyone with the link can read the snapshot.
- **Delete my data** in Settings removes the cached profile, manual values, overrides,
  theme, and the IndexedDB item cache.

The Tenno Ledger server serves static files only. It never receives profile JSON,
player IDs, cookies, or settings.

## What the optional helper extension does

The helper is a separate download for Chrome / Edge / Brave / Opera and Firefox. It is
not required; the copy/paste flow always works without it.

- It reads **only the public `gid` cookie** on `warframe.com`. That is a 24-character
  public account identifier. It never reads `session`, `remember-me`, or `XSRF` cookies.
- It fetches the public profile from
  `https://api.warframe.com/cdn/getProfileViewingData.php?playerId=<gid>`.
- It passes the response only to the open Tenno Ledger tab. It does not store the
  response, send it to the developer, or contact any Tenno Ledger server.
- It has no analytics, telemetry, remote configuration, or remote code.
- Site access is granted per-origin only when you click **Enable on this site**, and can
  be revoked from the helper popup or your browser's extension settings.

The helper **cannot read your inventory**. Warframe's inventory endpoint requires a
nonce held by the running game client, not a website session.

## Firefox data collection declaration

Firefox shows a built-in data-collection consent prompt. The helper declares two
categories because it handles that data outside the extension:

- **Personally identifying information** — the public `gid` account identifier and the
  display name in the profile response.
- **Website content** — the `gid` cookie value, the request and response, and the profile
  content.

These are used only to fetch the public profile from `api.warframe.com` and pass it to
the Tenno Ledger tab you enabled. They are not sent to the developer, stored by the
helper, or shared with anyone else.

## Network requests

Without the helper, the page makes requests to:

- its own origin (static assets and the item mirror);
- `raw.githubusercontent.com` if the local item mirror is unavailable;
- `cdn.warframestat.us` for item images;
- `api.warframe.com` only when you ask it to fetch your public profile.

With the helper, the extension makes requests to:

- `warframe.com` to read the public `gid`;
- `api.warframe.com` to fetch the public profile.

These requests go directly from your browser to those services. They are not proxied
through Tenno Ledger.

## Data sharing

Tenno Ledger does not sell, rent, or share personal data. There is no developer-side
database to breach because profile data is never sent to the developer. When you ask
for a profile, the request goes directly from your browser to Digital Extremes'
public profile endpoint; the response is returned to your browser.

## Contact

Questions or corrections: open an issue at
https://github.com/yHugoSoares/tenno-ledger/issues. Do not include profile text, player
IDs, or cookies in a public issue.

## Changes

If this policy changes, the updated version will be published in this file and on the
site's About page.
