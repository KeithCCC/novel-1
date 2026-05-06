(function () {
  "use strict";

  const STORAGE_KEY = "novel-ab-test-cross-model-v1";
  const FONT_SIZE_KEY = "novel-ab-test-font-size-v1";
  const DEFAULT_FONT_SIZE = 16;
  const MIN_FONT_SIZE = 13;
  const MAX_FONT_SIZE = 24;

  const embeddedNovels = Array.isArray(window.NOVEL_AB_TEST_NOVELS)
    ? window.NOVEL_AB_TEST_NOVELS
    : null;

  const fileSources = [
    { id: "chatgpt-run1", model: "chatgpt", label: "ChatGPT run1", file: "novel comp chatgpt run1.md" },
    { id: "chatgpt-run2", model: "chatgpt", label: "ChatGPT run2", file: "novel comp chatgpt run2.md" },
    { id: "chatgpt-run3", model: "chatgpt", label: "ChatGPT run3", file: "novel comp chatgpt run3.md" },
    { id: "deepseek-run1", model: "deepseek", label: "DeepSeek run1", file: "novel comp deepseek run1.md" },
    { id: "deepseek-run2", model: "deepseek", label: "DeepSeek run2", file: "novel comp deepseek run2.md" },
    { id: "deepseek-run3", model: "deepseek", label: "DeepSeek run3", file: "novel comp deepseek run3.md" },
    { id: "gemini-run1", model: "gemini", label: "Gemini run1", file: "novel comp gemini run1.md" },
    { id: "gemini-run2", model: "gemini", label: "Gemini run2", file: "novel comp gemini run2.md" },
    { id: "gemini-run3", model: "gemini", label: "Gemini run3", file: "novel comp gemini run3.md" },
  ];
  const sources = embeddedNovels
    ? embeddedNovels.map(({ id, model, label }) => ({ id, model, label }))
    : fileSources;

  const els = {
    statusText: document.querySelector("#statusText"),
    progressText: document.querySelector("#progressText"),
    remainingText: document.querySelector("#remainingText"),
    progressBar: document.querySelector("#progressBar"),
    compareView: document.querySelector("#compareView"),
    doneView: document.querySelector("#doneView"),
    summaryTable: document.querySelector("#summaryTable"),
    textA: document.querySelector("#textA"),
    textB: document.querySelector("#textB"),
    chooseA: document.querySelector("#chooseA"),
    chooseB: document.querySelector("#chooseB"),
    exportButton: document.querySelector("#exportButton"),
    resetButton: document.querySelector("#resetButton"),
    fontDownButton: document.querySelector("#fontDownButton"),
    fontUpButton: document.querySelector("#fontUpButton"),
    fontSizeText: document.querySelector("#fontSizeText"),
  };

  let novels = [];
  let state = null;
  let fontSize = DEFAULT_FONT_SIZE;

  function shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function buildPairs() {
    const pairs = [];
    for (let i = 0; i < sources.length; i += 1) {
      for (let j = i + 1; j < sources.length; j += 1) {
        if (sources[i].model === sources[j].model) {
          continue;
        }
        const flipped = Math.random() > 0.5;
        pairs.push({
          leftId: flipped ? sources[j].id : sources[i].id,
          rightId: flipped ? sources[i].id : sources[j].id,
        });
      }
    }
    return shuffle(pairs);
  }

  function freshState() {
    return {
      createdAt: new Date().toISOString(),
      index: 0,
      pairs: buildPairs(),
      results: [],
    };
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function loadState() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshState();

    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.pairs) || parsed.pairs.length !== 27) {
        return freshState();
      }
      return parsed;
    } catch {
      return freshState();
    }
  }

  function loadFontSize() {
    const saved = Number.parseInt(localStorage.getItem(FONT_SIZE_KEY), 10);
    if (Number.isFinite(saved)) {
      return Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, saved));
    }
    return DEFAULT_FONT_SIZE;
  }

  function applyFontSize(nextSize) {
    fontSize = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, nextSize));
    document.documentElement.style.setProperty("--novel-font-size", `${fontSize}px`);
    localStorage.setItem(FONT_SIZE_KEY, String(fontSize));
    els.fontSizeText.textContent = `${fontSize}px`;
    els.fontDownButton.disabled = fontSize <= MIN_FONT_SIZE;
    els.fontUpButton.disabled = fontSize >= MAX_FONT_SIZE;
  }

  async function loadNovels() {
    if (embeddedNovels) {
      return embeddedNovels.map((novel) => ({
        id: novel.id,
        model: novel.model,
        label: novel.label,
        text: novel.text,
      }));
    }

    const loaded = await Promise.all(
      sources.map(async (source) => {
        const response = await fetch(encodeURI(source.file), { cache: "no-store" });
        if (!response.ok) {
          throw new Error(`${source.file} を読み込めませんでした`);
        }
        return {
          ...source,
          text: await response.text(),
        };
      }),
    );
    return loaded;
  }

  function byId(id) {
    return novels.find((novel) => novel.id === id);
  }

  function currentPair() {
    return state.pairs[state.index];
  }

  function updateProgress() {
    const total = state.pairs.length;
    const done = state.results.length;
    els.progressText.textContent = `${done} / ${total}`;
    els.remainingText.textContent = `残り ${Math.max(total - done, 0)}`;
    els.progressBar.style.width = total ? `${Math.round((done / total) * 100)}%` : "0%";
    els.statusText.textContent = total
      ? `異なるモデル間のみ ${total} 比較。表示中は作品名を伏せています。`
      : "比較対象がありません";
  }

  function renderCurrent() {
    updateProgress();

    if (state.index >= state.pairs.length) {
      renderDone();
      return;
    }

    const pair = currentPair();
    const left = byId(pair.leftId);
    const right = byId(pair.rightId);

    els.compareView.hidden = false;
    els.doneView.hidden = true;
    els.exportButton.disabled = state.results.length === 0;
    els.textA.textContent = left.text;
    els.textB.textContent = right.text;
    els.textA.scrollTop = 0;
    els.textB.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function choose(side) {
    if (state.index >= state.pairs.length) return;

    const pair = currentPair();
    const winnerId = side === "A" ? pair.leftId : pair.rightId;
    const loserId = side === "A" ? pair.rightId : pair.leftId;

    state.results.push({
      comparison: state.index + 1,
      shownA: pair.leftId,
      shownB: pair.rightId,
      choice: side,
      winnerId,
      loserId,
      decidedAt: new Date().toISOString(),
    });
    state.index += 1;
    saveState();
    renderCurrent();
  }

  function scoreRows() {
    return sources
      .map((source) => {
        const wins = state.results.filter((result) => result.winnerId === source.id).length;
        const losses = state.results.filter((result) => result.loserId === source.id).length;
        return { ...source, wins, losses, total: wins + losses };
      })
      .sort((a, b) => b.wins - a.wins || a.losses - b.losses || a.label.localeCompare(b.label));
  }

  function renderDone() {
    els.compareView.hidden = true;
    els.doneView.hidden = false;
    els.exportButton.disabled = false;
    els.statusText.textContent = "比較完了。結果を保存できます。";
    updateProgress();

    const rows = scoreRows()
      .map(
        (row, index) => `
          <tr>
            <td>${index + 1}</td>
            <td>${escapeHtml(row.label)}</td>
            <td>${row.wins}</td>
            <td>${row.losses}</td>
          </tr>
        `,
      )
      .join("");

    els.summaryTable.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>順位</th>
            <th>作品</th>
            <th>勝ち</th>
            <th>負け</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  function escapeHtml(value) {
    return value.replace(/[&<>"']/g, (char) => {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      }[char];
    });
  }

  function mdTable(rows) {
    return rows
      .map((cells) => `| ${cells.map((cell) => String(cell).replace(/\|/g, "\\|")).join(" | ")} |`)
      .join("\n");
  }

  function buildMarkdown() {
    const generatedAt = new Date().toISOString();
    const scores = scoreRows();
    const scoreTable = mdTable([
      ["Rank", "Novel", "Wins", "Losses"],
      ["---", "---", "---:", "---:"],
      ...scores.map((row, index) => [index + 1, row.label, row.wins, row.losses]),
    ]);
    const resultTable = mdTable([
      ["#", "A", "B", "Choice", "Winner", "Decided At"],
      ["---:", "---", "---", "---", "---", "---"],
      ...state.results.map((result) => [
        result.comparison,
        byId(result.shownA).label,
        byId(result.shownB).label,
        result.choice,
        byId(result.winnerId).label,
        result.decidedAt,
      ]),
    ]);

    return [
      "# Novel AB Test Results",
      "",
      `Generated at: ${generatedAt}`,
      `Started at: ${state.createdAt}`,
      `Completed comparisons: ${state.results.length} / ${state.pairs.length}`,
      "",
      "## Score",
      "",
      scoreTable,
      "",
      "## Pair Results",
      "",
      resultTable,
      "",
    ].join("\n");
  }

  function downloadMarkdown() {
    const blob = new Blob([buildMarkdown()], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    anchor.href = url;
    anchor.download = `novel-ab-results-${stamp}.md`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  function reset() {
    const confirmed = window.confirm("記録済みの比較結果を消して、最初からやり直しますか？");
    if (!confirmed) return;
    state = freshState();
    saveState();
    renderCurrent();
  }

  async function init() {
    try {
      novels = await loadNovels();
      state = loadState();
      els.chooseA.addEventListener("click", () => choose("A"));
      els.chooseB.addEventListener("click", () => choose("B"));
      els.exportButton.addEventListener("click", downloadMarkdown);
      els.resetButton.addEventListener("click", reset);
      els.fontDownButton.addEventListener("click", () => applyFontSize(fontSize - 1));
      els.fontUpButton.addEventListener("click", () => applyFontSize(fontSize + 1));
      applyFontSize(loadFontSize());
      renderCurrent();
    } catch (error) {
      els.statusText.textContent = error.message;
      els.compareView.hidden = true;
    }
  }

  init();
})();
