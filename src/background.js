const DEFAULTS = {
  blockedSites: ["facebook.com", "instagram.com", "youtube.com", "x.com"],
  focusMode: false,
  unlockState: {},
  activeTask: null,
  focusStartedAt: null,
  focusEndsAt: null,
  todos: []
};

const BLOCK_PAGE_URL = chrome.runtime.getURL("src/block/block.html");

async function getState() {
  const state = await chrome.storage.local.get(Object.keys(DEFAULTS));
  return { ...DEFAULTS, ...state };
}

async function setState(partial) {
  await chrome.storage.local.set(partial);
}

function normalizeHost(host) {
  return host.replace(/^www\./, "").toLowerCase();
}

function isHostBlocked(host, blockedSites) {
  const clean = normalizeHost(host);
  return blockedSites.some((entry) => {
    const blocked = normalizeHost(entry.trim());
    return blocked && (clean === blocked || clean.endsWith(`.${blocked}`));
  });
}

function isUnlockValid(unlockUntil) {
  return typeof unlockUntil === "number" && Date.now() < unlockUntil;
}

chrome.runtime.onInstalled.addListener(async () => {
  const current = await chrome.storage.local.get(Object.keys(DEFAULTS));
  await chrome.storage.local.set({ ...DEFAULTS, ...current });
});

chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  if (details.frameId !== 0) return;
  if (!details.url.startsWith("http")) return;

  const state = await getState();
  const url = new URL(details.url);
  const host = normalizeHost(url.hostname);

  if (!isHostBlocked(host, state.blockedSites)) return;

  const unlockUntil = state.unlockState[host];
  if (isUnlockValid(unlockUntil)) return;

  const encoded = encodeURIComponent(details.url);
  const blockUrl = `${BLOCK_PAGE_URL}?target=${encoded}&host=${encodeURIComponent(host)}`;
  await chrome.tabs.update(details.tabId, { url: blockUrl });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    const state = await getState();

    if (message.type === "GET_STATE") {
      sendResponse({ ok: true, state });
      return;
    }

    if (message.type === "UPDATE_SETTINGS") {
      await setState(message.partial);
      sendResponse({ ok: true });
      return;
    }

    if (message.type === "UNLOCK_HOST") {
      const host = normalizeHost(message.host || "");
      const minutes = Math.max(1, Number(message.minutes || 10));
      const until = Date.now() + minutes * 60 * 1000;
      const nextUnlock = { ...state.unlockState, [host]: until };
      await setState({ unlockState: nextUnlock });
      sendResponse({ ok: true, unlockUntil: until });
      return;
    }

    sendResponse({ ok: false, error: "Unknown message type" });
  })();

  return true;
});
