async function getState() {
  const response = await chrome.runtime.sendMessage({ type: "GET_STATE" });
  return response.state;
}

async function updateSettings(partial) {
  await chrome.runtime.sendMessage({ type: "UPDATE_SETTINGS", partial });
}

async function init() {
  const focusToggle = document.getElementById("focusToggle");
  const taskInput = document.getElementById("taskInput");
  const saveTaskBtn = document.getElementById("saveTaskBtn");
  const openOptionsBtn = document.getElementById("openOptionsBtn");

  const state = await getState();
  focusToggle.checked = !!state.focusMode;
  taskInput.value = state.activeTask || "";

  focusToggle.addEventListener("change", async () => {
    const partial = { focusMode: focusToggle.checked };
    if (focusToggle.checked && !state.focusStartedAt) {
      partial.focusStartedAt = Date.now();
    }
    if (!focusToggle.checked) {
      partial.focusStartedAt = null;
    }
    await updateSettings(partial);
  });

  saveTaskBtn.addEventListener("click", async () => {
    const task = taskInput.value.trim();
    await updateSettings({ activeTask: task || null });
  });

  openOptionsBtn.addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
  });
}

init();
