const api =
  typeof globalThis.browser?.runtime?.getBrowserInfo === 'function'
    ? globalThis.browser
    : globalThis.chrome;

const statusEl = document.getElementById('status');
const messageEl = document.getElementById('message');
const enableButton = document.getElementById('enable');
const disableButton = document.getElementById('disable');
const consentEl = document.getElementById('consent');
const consentRow = document.getElementById('consent-row');

const state = {
  tabId: null,
  pattern: null,
  scriptId: null,
};

function scriptIdFor(origin) {
  return `tl-${hash(origin)}`;
}

function hash(value) {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16777619);
  }
  return (result >>> 0).toString(36);
}

function setView({ status, message, mode }) {
  statusEl.textContent = status;
  messageEl.textContent = message;
  enableButton.hidden = mode !== 'enable';
  disableButton.hidden = mode !== 'disable';
  consentRow.hidden = mode !== 'enable';
  enableButton.disabled = mode !== 'enable' || !consentEl.checked;
  disableButton.disabled = mode !== 'disable';
}

async function getActiveTab() {
  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function isTennoLedger(tabId) {
  try {
    const results = await api.scripting.executeScript({
      target: { tabId },
      func: () => document.querySelector('meta[name="tenno-ledger-app"]')?.content === '1',
    });
    return results?.[0]?.result === true;
  } catch {
    return false;
  }
}

async function isRegistered(scriptId) {
  const scripts = await api.scripting.getRegisteredContentScripts();
  return scripts.some((script) => script.id === scriptId);
}

async function enableOnSite() {
  if (!state.pattern || !consentEl.checked) return;
  enableButton.disabled = true;

  let granted = false;
  try {
    granted = await api.permissions.request({ origins: [state.pattern] });
  } catch {
    granted = false;
  }

  if (!granted) {
    enableButton.disabled = false;
    setView({
      status: 'Permission not granted',
      message: 'The helper needs access to this site to talk to the Tenno Ledger tab. You can try again.',
      mode: 'enable',
    });
    return;
  }

  const registration = {
    id: state.scriptId,
    matches: [state.pattern],
    js: ['content.js'],
    runAt: 'document_start',
    persistAcrossSessions: true,
  };

  try {
    if (await isRegistered(state.scriptId)) {
      await api.scripting.unregisterContentScripts({ ids: [state.scriptId] });
    }
    await api.scripting.registerContentScripts([registration]);
  } catch (error) {
    setView({
      status: 'Could not connect',
      message: `The helper could not register on this site: ${
        error instanceof Error ? error.message : String(error)
      }`,
      mode: 'enable',
    });
    return;
  }

  // Also inject into the already-open tab so the user does not need to reload.
  try {
    await api.scripting.executeScript({ target: { tabId: state.tabId }, files: ['content.js'] });
  } catch {
    // The script is registered for future loads either way.
  }

  consentEl.checked = false;
  setView({
    status: 'Connected on this site',
    message:
      'Return to Tenno Ledger and press “Load my profile”. Requires an existing warframe.com session in this browser.',
    mode: 'disable',
  });
}

async function disableOnSite() {
  if (!state.pattern) return;
  disableButton.disabled = true;
  try {
    await api.scripting.unregisterContentScripts({ ids: [state.scriptId] });
  } catch {
    // Already gone.
  }
  try {
    await api.permissions.remove({ origins: [state.pattern] });
  } catch {
    // Already gone.
  }
  setView({
    status: 'Disabled on this site',
    message: 'The helper will not run on this site until you enable it again. Reload the page to remove the bridge.',
    mode: 'enable',
  });
  try {
    await api.tabs.reload(state.tabId);
  } catch {
    // Tab may have closed.
  }
}

async function init() {
  try {
    await initInner();
  } catch (error) {
    setView({
      status: 'Could not check this tab',
      message: `The helper hit an unexpected error: ${
        error instanceof Error ? error.message : String(error)
      }`,
      mode: 'none',
    });
  }
}

async function initInner() {
  const tab = await getActiveTab();
  if (!tab?.id || !tab.url || !/^https?:/i.test(tab.url)) {
    setView({
      status: 'No web page',
      message: 'Open Tenno Ledger in a normal browser tab, then click the helper icon.',
      mode: 'none',
    });
    return;
  }

  const url = new URL(tab.url);
  state.tabId = tab.id;
  // Chrome match patterns do not accept ports. Dropping the port also makes
  // localhost work on 5173, 4173, and any other dev port, and lets both ports
  // share one registration.
  const site = `${url.protocol}//${url.hostname}`;
  state.pattern = `${site}/*`;
  state.scriptId = scriptIdFor(site);

  if (!(await isTennoLedger(tab.id))) {
    setView({
      status: 'Not Tenno Ledger',
      message: 'This tab is not Tenno Ledger. Open the app in this tab, then click the helper icon again.',
      mode: 'none',
    });
    return;
  }

  const registered = await isRegistered(state.scriptId);
  const permitted = await api.permissions.contains({ origins: [state.pattern] });

  if (registered && permitted) {
    setView({
      status: 'Connected on this site',
      message:
        'Return to Tenno Ledger and press “Load my profile”. Requires an existing warframe.com session in this browser.',
      mode: 'disable',
    });
    return;
  }

  setView({
    status: 'Ready on this site',
    message:
      'Enable the helper to load your public profile with one click. Requires an existing warframe.com session. No password is requested.',
    mode: 'enable',
  });
}

enableButton.addEventListener('click', () => void enableOnSite());
disableButton.addEventListener('click', () => void disableOnSite());
consentEl.addEventListener('change', () => {
  if (!enableButton.hidden) enableButton.disabled = !consentEl.checked;
});

void init();
