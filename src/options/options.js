let state = null;
let pendingRemovalSite = null;

const challenge = {
  cooldownMs: 120000,
  startedAt: null,
  mathStreak: 0,
  mathDone: false,
  reflectionDone: false,
  question: null,
  reflectionText: "I will protect my focus by removing this block only when truly necessary, and I accept the time cost as a deliberate decision."
};

async function getState() {
  const response = await chrome.runtime.sendMessage({ type: "GET_STATE" });
  return response.state;
}

async function updateSettings(partial) {
  await chrome.runtime.sendMessage({ type: "UPDATE_SETTINGS", partial });
}

function generateQuestion() {
  const a = Math.floor(Math.random() * 70) + 20;
  const b = Math.floor(Math.random() * 20) + 5;
  const c = Math.floor(Math.random() * 15) + 3;
  return { prompt: `${a} × ${b} + ${c}`, answer: a * b + c };
}

function formatRemaining(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const m = String(Math.floor(t / 60)).padStart(2, "0");
  const s = String(t % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function canConfirmRemoval() {
  const doneCooldown = Date.now() - challenge.startedAt >= challenge.cooldownMs;
  return doneCooldown && challenge.mathDone && challenge.reflectionDone;
}

function renderChallengeStatus() {
  const remaining = challenge.cooldownMs - (Date.now() - challenge.startedAt);
  document.getElementById("cooldownTimer").textContent = formatRemaining(remaining);
  const status = document.getElementById("challengeStatus");
  status.textContent = `Math streak: ${challenge.mathStreak}/10 | Reflection: ${challenge.reflectionDone ? "done" : "pending"}`;
  document.getElementById("confirmRemoveBtn").disabled = !canConfirmRemoval();
}

function openChallenge(site) {
  pendingRemovalSite = site;
  challenge.startedAt = Date.now();
  challenge.mathStreak = 0;
  challenge.mathDone = false;
  challenge.reflectionDone = false;
  challenge.question = generateQuestion();

  document.getElementById("mathQuestion").textContent = challenge.question.prompt;
  document.getElementById("reflectionText").textContent = challenge.reflectionText;
  document.getElementById("reflectionInput").value = "";
  document.getElementById("mathInput").value = "";
  document.getElementById("challengeModal").style.display = "flex";
  renderChallengeStatus();
}

function closeChallenge() {
  document.getElementById("challengeModal").style.display = "none";
  pendingRemovalSite = null;
}

function renderBlockedSites() {
  const blockedList = document.getElementById("blockedList");
  blockedList.innerHTML = "";

  state.blockedSites.forEach((site) => {
    const li = document.createElement("li");
    const text = document.createElement("span");
    text.textContent = site;

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const removeBtn = document.createElement("button");
    removeBtn.className = "danger";
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => openChallenge(site));

    actions.appendChild(removeBtn);
    li.appendChild(text);
    li.appendChild(actions);
    blockedList.appendChild(li);
  });
}

function renderTodos() {
  const todoList = document.getElementById("todoList");
  todoList.innerHTML = "";

  state.todos.forEach((todo, index) => {
    const li = document.createElement("li");
    const text = document.createElement("span");
    text.textContent = todo;

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const startBtn = document.createElement("button");
    startBtn.textContent = "Start";
    startBtn.addEventListener("click", async () => {
      const started = Date.now();
      const ends = started + 60 * 60 * 1000;
      await updateSettings({ activeTask: todo, focusMode: true, focusStartedAt: started, focusEndsAt: ends });
    });

    const delBtn = document.createElement("button");
    delBtn.className = "ghost";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", async () => {
      const todos = state.todos.filter((_, i) => i !== index);
      state.todos = todos;
      await updateSettings({ todos });
      renderTodos();
    });

    actions.appendChild(startBtn);
    actions.appendChild(delBtn);
    li.appendChild(text);
    li.appendChild(actions);
    todoList.appendChild(li);
  });
}

async function init() {
  state = await getState();
  renderBlockedSites();
  renderTodos();

  document.getElementById("addSiteBtn").addEventListener("click", async () => {
    const siteInput = document.getElementById("siteInput");
    const site = siteInput.value.trim().toLowerCase();
    if (!site || state.blockedSites.includes(site)) return;
    state.blockedSites.push(site);
    await updateSettings({ blockedSites: state.blockedSites });
    siteInput.value = "";
    renderBlockedSites();
  });

  document.getElementById("addTodoBtn").addEventListener("click", async () => {
    const todoInput = document.getElementById("todoInput");
    const todo = todoInput.value.trim();
    if (!todo) return;
    state.todos.push(todo);
    await updateSettings({ todos: state.todos });
    todoInput.value = "";
    renderTodos();
  });

  document.getElementById("submitMathBtn").addEventListener("click", () => {
    const answer = Number(document.getElementById("mathInput").value);
    if (answer === challenge.question.answer) {
      challenge.mathStreak += 1;
      if (challenge.mathStreak >= 10) challenge.mathDone = true;
    } else {
      challenge.mathStreak = 0;
    }

    if (!challenge.mathDone) {
      challenge.question = generateQuestion();
      document.getElementById("mathQuestion").textContent = challenge.question.prompt;
      document.getElementById("mathInput").value = "";
    }

    renderChallengeStatus();
  });

  document.getElementById("reflectionInput").addEventListener("input", (e) => {
    challenge.reflectionDone = e.target.value.trim() === challenge.reflectionText;
    renderChallengeStatus();
  });

  document.getElementById("cancelChallengeBtn").addEventListener("click", closeChallenge);

  document.getElementById("confirmRemoveBtn").addEventListener("click", async () => {
    if (!pendingRemovalSite || !canConfirmRemoval()) return;
    const blockedSites = state.blockedSites.filter((s) => s !== pendingRemovalSite);
    state.blockedSites = blockedSites;
    await updateSettings({ blockedSites });
    closeChallenge();
    renderBlockedSites();
  });

  setInterval(() => {
    const modalOpen = document.getElementById("challengeModal").style.display === "flex";
    if (modalOpen) renderChallengeStatus();
  }, 500);
}

init();
