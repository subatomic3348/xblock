async function getState() {
  const response = await chrome.runtime.sendMessage({ type: "GET_STATE" });
  return response.state;
}

async function updateSettings(partial) {
  await chrome.runtime.sendMessage({ type: "UPDATE_SETTINGS", partial });
}

function formatRemaining(ms) {
  if (!ms || ms <= 0) return "Expired";
  const total = Math.floor(ms / 1000);
  const h = String(Math.floor(total / 3600)).padStart(2, "0");
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

async function init() {
  const focusToggle = document.getElementById("focusToggle");
  const taskInput = document.getElementById("taskInput");
  const durationInput = document.getElementById("durationInput");
  const startTaskBtn = document.getElementById("startTaskBtn");
  const stopTaskBtn = document.getElementById("stopTaskBtn");
  const openOptionsBtn = document.getElementById("openOptionsBtn");
  const sessionSummary = document.getElementById("sessionSummary");

  const state = await getState();
  focusToggle.checked = !!state.focusMode;
  taskInput.value = state.activeTask || "";

  const updateSummary = async () => {
    const latest = await getState();
    if (!latest.focusMode) {
      sessionSummary.textContent = "No active focus session.";
      return;
    }
    const remaining = latest.focusEndsAt ? latest.focusEndsAt - Date.now() : 0;
    sessionSummary.textContent = `Task: ${latest.activeTask || "(none)"} • Remaining: ${formatRemaining(remaining)}`;
  };

  focusToggle.addEventListener("change", async () => {
    await updateSettings({ focusMode: focusToggle.checked });
    updateSummary();
  });

  startTaskBtn.addEventListener("click", async () => {
    const task = taskInput.value.trim();
    const minutes = Math.max(5, Number(durationInput.value || 60));
    const now = Date.now();
    await updateSettings({
      activeTask: task || "Focus task",
      focusMode: true,
      focusStartedAt: now,
      focusEndsAt: now + minutes * 60 * 1000
    });
    focusToggle.checked = true;
    updateSummary();
  });

  stopTaskBtn.addEventListener("click", async () => {
    await updateSettings({ focusMode: false, focusStartedAt: null, focusEndsAt: null, activeTask: null });
    focusToggle.checked = false;
    updateSummary();
  });

  openOptionsBtn.addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
  });

  setInterval(updateSummary, 1000);
  updateSummary();
}

init();
