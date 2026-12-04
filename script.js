const searchInput = document.getElementById("search-input");
const suggestionsList = document.getElementById("suggestions");
const datasetSubtitle = document.getElementById("dataset-subtitle");

const bruteOpsEl = document.getElementById("brute-ops");
const bruteTimeEl = document.getElementById("brute-time");
const trieOpsEl = document.getElementById("trie-ops");
const trieTimeEl = document.getElementById("trie-time");
const workSavedEl = document.getElementById("work-saved");
const speedupOpsEl = document.getElementById("speedup-ops");

let activeController = null;
let activeIndex = -1;

function getActiveWord(value, cursorPos) {
  const left = value.slice(0, cursorPos);
  const right = value.slice(cursorPos);

  const start = left.lastIndexOf(" ") + 1;
  const nextSpace = right.indexOf(" ");
  const end = nextSpace === -1 ? value.length : cursorPos + nextSpace;

  return {
    before: value.slice(0, start),
    prefix: value.slice(start, cursorPos),
    after: value.slice(end),
  };
}

function selectSuggestion(word) {
  const cursorPos = searchInput.selectionStart ?? searchInput.value.length;
  const { before, after } = getActiveWord(searchInput.value, cursorPos);

  const spacer = after.startsWith(" ") ? "" : " ";
  searchInput.value = `${before}${word}${spacer}${after}`;

  const newCursor = before.length + word.length + spacer.length;
  searchInput.setSelectionRange(newCursor, newCursor);

  hideSuggestions();
  searchInput.focus();
}

function hideSuggestions() {
  suggestionsList.innerHTML = "";
  suggestionsList.hidden = true;
  activeIndex = -1;
}

function resetUI() {
  hideSuggestions();
  bruteOpsEl.textContent = "—";
  bruteTimeEl.textContent = "0.0000 ms";
  trieOpsEl.textContent = "—";
  trieTimeEl.textContent = "0.0000 ms";
  workSavedEl.textContent = "—";
  speedupOpsEl.textContent = "Type to benchmark";
}

function updateActiveSuggestion() {
  const buttons = suggestionsList.querySelectorAll(".suggestion-btn");
  buttons.forEach((btn, idx) => {
    btn.classList.toggle("is-active", idx === activeIndex);
  });
}

function renderSuggestions(suggestions, prefix) {
  hideSuggestions();

  if (suggestions.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.className = "empty-state";
    emptyItem.textContent = `No matches for "${prefix}"`;
    suggestionsList.appendChild(emptyItem);
    suggestionsList.hidden = false;
    return;
  }

  for (const item of suggestions) {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "suggestion-btn";
    button.dataset.word = item.word;

    const wordSpan = document.createElement("span");
    wordSpan.className = "word-text";

    const matchedPart = document.createElement("strong");
    matchedPart.className = "prefix-match";
    matchedPart.textContent = item.word.slice(0, prefix.length);

    const restPart = document.createTextNode(item.word.slice(prefix.length));
    wordSpan.append(matchedPart, restPart);

    const countSpan = document.createElement("span");
    countSpan.className = "word-count";
    countSpan.textContent = item.count.toLocaleString();

    button.append(wordSpan, countSpan);
    button.addEventListener("click", () => {
      selectSuggestion(item.word);
    });

    li.appendChild(button);
    suggestionsList.appendChild(li);
  }

  suggestionsList.hidden = false;
}

function renderMetrics(data) {
  datasetSubtitle.textContent =
    `Top-K Cached Trie vs. Brute-Force Scan (${data.total_words.toLocaleString()} words)`;

  bruteOpsEl.textContent = `${data.brute_force.ops.toLocaleString()} words`;
  bruteTimeEl.textContent = `${data.brute_force.time_ms.toFixed(4)} ms`;

  trieOpsEl.textContent = `${data.trie.ops.toLocaleString()} nodes`;
  trieTimeEl.textContent = `${data.trie.time_ms.toFixed(4)} ms`;

  workSavedEl.textContent = `${data.work_saved_percent}%`;

  if (data.trie.ops > 0 && data.brute_force.ops > 0) {
    const multiplier = Math.round(data.brute_force.ops / data.trie.ops);
    speedupOpsEl.textContent = `${multiplier.toLocaleString()}x fewer ops`;
  } else {
    speedupOpsEl.textContent = "—";
  }
}

async function runSearch(rawValue) {
  if (rawValue.trim() === "") {
    if (activeController) {
      activeController.abort();
      activeController = null;
    }
    resetUI();
    return;
  }

  const cursorPos = searchInput.selectionStart ?? rawValue.length;
  const { prefix } = getActiveWord(rawValue, cursorPos);
  if (!prefix) {
    if (activeController) {
      activeController.abort();
      activeController = null;
    }
    hideSuggestions();
    return;
  }

  if (activeController) {
    activeController.abort();
  }
  activeController = new AbortController();

  try {
    const res = await fetch(
      `/api/search?q=${encodeURIComponent(prefix)}`,
      { signal: activeController.signal }
    );
    if (!res.ok) return;

    const data = await res.json();
    if (!data.prefix) {
      hideSuggestions();
      return;
    }

    renderSuggestions(data.suggestions, data.prefix);
    renderMetrics(data);
  } catch (err) {
    if (err.name !== "AbortError") {
      console.error("Search request failed:", err);
    }
  }
}

searchInput.addEventListener("input", (event) => {
  runSearch(event.target.value);
});

searchInput.addEventListener("keydown", (event) => {
  if (suggestionsList.hidden) return;
  const buttons = suggestionsList.querySelectorAll(".suggestion-btn");
  if (buttons.length === 0) return;

  if (event.key === "ArrowDown") {
    event.preventDefault();
    activeIndex = (activeIndex + 1) % buttons.length;
    updateActiveSuggestion();
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    activeIndex = (activeIndex - 1 + buttons.length) % buttons.length;
    updateActiveSuggestion();
  } else if (event.key === "Enter" && activeIndex >= 0) {
    event.preventDefault();
    selectSuggestion(buttons[activeIndex].dataset.word);
  } else if (event.key === "Tab") {
    event.preventDefault();
    const targetIndex = activeIndex >= 0 ? activeIndex : 0;
    selectSuggestion(buttons[targetIndex].dataset.word);
  } else if (event.key === "Escape") {
    hideSuggestions();
  }
});
