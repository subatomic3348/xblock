const phrase = "I choose long-term goals over short-term distraction.";

const state = {
  mathStreak: 0,
  mathDone: false,
  typingDone: false,
  currentQuestion: null,
  host: null,
  target: null
};

function nextQuestion() {
  const a = Math.floor(Math.random() * 90) + 10;
  const b = Math.floor(Math.random() * 90) + 10;
  const c = Math.floor(Math.random() * 10) + 1;
  const answer = a * b - c;
  return { text: `${a} × ${b} - ${c} = ?`, answer };
}

function updateUnlockState() {
  const unlockBtn = document.getElementById("unlockBtn");
  unlockBtn.disabled = !(state.mathDone && state.typingDone);
}

function setupMath() {
  const q = nextQuestion();
  state.currentQuestion = q;
  document.getElementById("mathQuestion").textContent = q.text;
  document.getElementById("mathInput").value = "";
}

function init() {
  const params = new URLSearchParams(window.location.search);
  state.target = params.get("target");
  state.host = params.get("host");

  document.getElementById("targetInfo").textContent = `Blocked: ${state.host || "this website"}`;
  document.getElementById("typingTarget").textContent = phrase;
  setupMath();

  document.getElementById("submitMathBtn").addEventListener("click", () => {
    const value = Number(document.getElementById("mathInput").value);
    const progress = document.getElementById("mathProgress");
    if (value === state.currentQuestion.answer) {
      state.mathStreak += 1;
      progress.textContent = `Correct. Streak ${state.mathStreak}/5`;
      if (state.mathStreak >= 5) {
        state.mathDone = true;
        progress.textContent = "Math challenge complete.";
      }
    } else {
      state.mathStreak = 0;
      progress.textContent = "Wrong answer. Streak reset to 0.";
    }

    if (!state.mathDone) setupMath();
    updateUnlockState();
  });

  document.getElementById("typingInput").addEventListener("input", (e) => {
    const status = document.getElementById("typingStatus");
    if (e.target.value.trim() === phrase) {
      state.typingDone = true;
      status.textContent = "Typing challenge complete.";
    } else {
      state.typingDone = false;
      status.textContent = "Keep typing exactly as shown.";
    }
    updateUnlockState();
  });

  document.getElementById("unlockBtn").addEventListener("click", async () => {
    await chrome.runtime.sendMessage({ type: "UNLOCK_HOST", host: state.host, minutes: 10 });
    if (state.target) {
      window.location.href = decodeURIComponent(state.target);
    }
  });

  document.getElementById("goBackBtn").addEventListener("click", () => {
    history.back();
  });
}

init();
