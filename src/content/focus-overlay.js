let overlay = null;

function formatDuration(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return [hours, minutes, seconds].map((n) => String(n).padStart(2, "0")).join(":");
}

async function fetchState() {
  const response = await chrome.runtime.sendMessage({ type: "GET_STATE" });
  return response.state;
}

function ensureOverlay() {
  if (overlay) return overlay;
  overlay = document.createElement("div");
  overlay.id = "dfs-overlay";
  document.documentElement.appendChild(overlay);
  return overlay;
}

function removeOverlay() {
  if (!overlay) return;
  overlay.remove();
  overlay = null;
}

async function render() {
  const state = await fetchState();
  if (!state.focusMode) {
    removeOverlay();
    return;
  }

  const node = ensureOverlay();
  const startedAt = state.focusStartedAt || Date.now();
  const elapsed = Date.now() - startedAt;

  node.innerHTML = `
    <h4>Focus Mode Active</h4>
    <div class="time">${formatDuration(elapsed)}</div>
    <div class="label">Current task</div>
    <div>${state.activeTask || "No active task set"}</div>
  `;
}

setInterval(render, 1000);
render();
