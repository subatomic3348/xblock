let state = null;

async function getState() {
  const response = await chrome.runtime.sendMessage({ type: "GET_STATE" });
  return response.state;
}

async function updateSettings(partial) {
  await chrome.runtime.sendMessage({ type: "UPDATE_SETTINGS", partial });
}

function renderBlockedSites() {
  const blockedList = document.getElementById("blockedList");
  blockedList.innerHTML = "";

  state.blockedSites.forEach((site, index) => {
    const li = document.createElement("li");
    li.textContent = site;

    const btn = document.createElement("button");
    btn.textContent = "Remove";
    btn.addEventListener("click", async () => {
      const blockedSites = state.blockedSites.filter((_, i) => i !== index);
      state.blockedSites = blockedSites;
      await updateSettings({ blockedSites });
      renderBlockedSites();
    });

    li.appendChild(btn);
    blockedList.appendChild(li);
  });
}

function renderTodos() {
  const todoList = document.getElementById("todoList");
  todoList.innerHTML = "";

  state.todos.forEach((todo, index) => {
    const li = document.createElement("li");
    li.textContent = todo;

    const useBtn = document.createElement("button");
    useBtn.textContent = "Use as active";
    useBtn.addEventListener("click", async () => {
      await updateSettings({ activeTask: todo });
    });

    const delBtn = document.createElement("button");
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", async () => {
      const todos = state.todos.filter((_, i) => i !== index);
      state.todos = todos;
      await updateSettings({ todos });
      renderTodos();
    });

    li.appendChild(useBtn);
    li.appendChild(delBtn);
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
}

init();
