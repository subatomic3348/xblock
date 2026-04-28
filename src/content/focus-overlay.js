let overlay = null;

function formatHMS(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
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
  const hasTask = !!state.activeTask;
  const shouldShow = state.focusMode || hasTask;

  if (!shouldShow) {
    removeOverlay();
    return;
  }

  const node = ensureOverlay();
  const now = Date.now();
  const startedAt = state.focusStartedAt || now;
  const elapsed = now - startedAt;
  const remaining = state.focusEndsAt ? state.focusEndsAt - now : 0;
  const remainingLabel = state.focusEndsAt ? formatHMS(remaining) : "Not set";

  node.innerHTML = `
    <div class="head">
      <strong>Focus HUD</strong>
      <span class="tag">Always on across tabs</span>
    </div>
    <div class="task">${state.activeTask || "No active task set"}</div>
    <div class="muted">Remaining</div>
    <div class="time">${remainingLabel}</div>
    <div class="muted">Elapsed: ${formatHMS(elapsed)}</div>
  `;
}

setInterval(render, 1000);
render();
