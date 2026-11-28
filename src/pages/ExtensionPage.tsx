import { Link } from 'react-router-dom';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { buttonClasses } from '@/components/Button';
import { GITHUB_URL } from '@/lib/constants';

const githubUrl = import.meta.env.VITE_GITHUB_URL || GITHUB_URL;

export function ExtensionPage() {
  useDocumentTitle('Browser helper');

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <p className="kicker">Optional</p>
      <h1 className="mt-2 text-3xl font-semibold">Browser helper</h1>
      <p className="mt-4 text-base leading-7 text-muted">
        The helper is a small unofficial extension for Chromium browsers and Firefox. It skips the copy/paste step,
        reads only your public <code>gid</code> identifier, and fetches the same public profile the site already uses.
      </p>
      <p className="mt-3 rounded-lg border border-line/20 bg-surface-2 p-3 text-sm leading-6 text-muted">
        <strong className="text-body">Unofficial fan project.</strong> Not affiliated with, endorsed by, or sponsored
        by Digital Extremes. The helper never asks for your password and never reads login cookies.
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href="/downloads/tenno-ledger-helper-chrome.zip"
          download
          className={buttonClasses('primary', 'md')}
        >
          Chrome / Edge / Brave (.zip)
        </a>
        <a
          href="/downloads/tenno-ledger-helper-firefox.zip"
          download
          className={buttonClasses('primary', 'md')}
        >
          Firefox (.zip)
        </a>
        <a
          href={`${githubUrl}/tree/main/extension`}
          target="_blank"
          rel="noreferrer noopener"
          className={buttonClasses('secondary', 'md')}
        >
          Source and instructions
        </a>
      </div>

      <div className="mt-10 space-y-10">
        <section>
          <h2 className="text-xl font-semibold">Install on Chrome, Edge, Brave, or Opera</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-muted">
            <li>Download and unzip the Chrome/Edge build.</li>
            <li>
              Open <code>chrome://extensions</code> (or the equivalent) and turn on <strong>Developer mode</strong>.
            </li>
            <li>
              Choose <strong>Load unpacked</strong> and select the unzipped folder.
            </li>
            <li>
              Open Tenno Ledger, click the helper icon, tick the consent box, and choose{' '}
              <strong>Enable on this site</strong>.
            </li>
            <li>
              Make sure you already have a <code>warframe.com</code> session in the same browser, return here, and
              press <strong>Load my profile</strong>.
            </li>
          </ol>
          <p className="mt-4 text-sm leading-6 text-muted">
            Chrome warns that the extension is unpacked. That is expected: it is not on the Chrome Web Store.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Install on Firefox</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-muted">
            <li>Download and unzip the Firefox build. Firefox 142 or newer is required.</li>
            <li>
              Open <code>about:debugging#/runtime/this-firefox</code>.
            </li>
            <li>
              Choose <strong>Load Temporary Add-on</strong> and select <code>manifest.json</code> in the unzipped
              folder.
            </li>
            <li>
              Open Tenno Ledger, click the helper icon, tick the consent box, and choose{' '}
              <strong>Enable on this site</strong>.
            </li>
            <li>
              Make sure you already have a <code>warframe.com</code> session in the same browser, return here, and
              press <strong>Load my profile</strong>.
            </li>
          </ol>
          <p className="mt-4 text-sm leading-6 text-muted">
            Temporary add-ons are removed when Firefox restarts. A permanent install has to be signed through
            addons.mozilla.org, or loaded in a developer build with signature checks disabled. The source is in the
            repository if you want to sign your own build.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">What it reads</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-muted">
            <li>
              <strong>Only the public <code>gid</code> identifier</strong> on warframe.com. The code never reads{' '}
              <code>session</code>, <code>remember-me</code>, or <code>XSRF</code> cookies, and never asks for a
              password.
            </li>
            <li>
              <strong>The public profile response</strong> from Digital Extremes, the same endpoint the page uses
              when you press “Try fetching here”.
            </li>
            <li>
              <strong>Nothing else.</strong> The response goes only to the Tenno Ledger tab you enabled. No telemetry,
              no storage, no Tenno Ledger account, no request to this site.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Firefox data collection declaration</h2>
          <p className="mt-3 text-sm leading-6 text-muted">
            Firefox shows a data-collection consent prompt because the helper handles data outside the extension. It
            declares:
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-muted">
            <li>
              <strong>Personally identifying information</strong> — the public <code>gid</code> account identifier and
              the display name in the profile response.
            </li>
            <li>
              <strong>Website content</strong> — the <code>gid</code> cookie value, the request and response, and the
              profile content.
            </li>
          </ul>
          <p className="mt-3 text-sm leading-6 text-muted">
            These are used only to fetch your profile from warframe.com and pass it to the Tenno Ledger tab you
            enabled. They are not sent to the developer.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">What it cannot do</h2>
          <p className="mt-3 text-sm leading-6 text-muted">
            It does not ask for your password or log in for you, does not bypass Digital Extremes' rate limiting, and{' '}
            <strong>cannot read your inventory</strong>. The inventory endpoint requires a nonce held by the running
            game client, not a website session. That needs a desktop companion that reads the game process, which is
            outside this project.
          </p>
          <p className="mt-3 text-sm leading-6 text-muted">
            The helper is unofficial and provided as-is. If it is unavailable, the gid and paste flow always works.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Permissions</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-muted">
            <li>
              <strong>Cookies</strong> — the browser grants cookie access for warframe.com. The code reads only the
              public <code>gid</code>; it never reads <code>session</code>, <code>remember-me</code>, or{' '}
              <code>XSRF</code>.
            </li>
            <li>
              <strong>warframe.com access</strong> — read that cookie and fetch the public profile.
            </li>
            <li>
              <strong>Optional site access</strong> — requested only for the Tenno Ledger origin when you click{' '}
              <strong>Enable on this site</strong>. Revoke it from the helper popup at any time.
            </li>
          </ul>
        </section>

        <p className="text-sm text-muted">
          Read the{' '}
          <Link to="/about#privacy" className="text-accent underline underline-offset-4">
            privacy statement
          </Link>{' '}
          for what the site itself stores.
        </p>
      </div>
    </div>
  );
}
