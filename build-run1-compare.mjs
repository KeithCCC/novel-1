import { execFile } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const storyPath = "novel comp chatgpt run1.md";

function cleanOriginal(text) {
  return text
    .replace(/^.*文字数.*(?:\r?\n)?/gm, "")
    .replace(/^.*域枚蟄玲焚.*(?:\r?\n)?/gm, "")
    .trimEnd();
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

const [{ stdout: originalRaw }, rewrittenRaw] = await Promise.all([
  execFileAsync("git", ["show", `HEAD:${storyPath}`], { encoding: "utf8", maxBuffer: 1024 * 1024 }),
  readFile(storyPath, "utf8"),
]);

const original = cleanOriginal(originalRaw);
const rewritten = rewrittenRaw.trimEnd();

const html = `<!doctype html>
<html lang="ja">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Run1 Compare</title>
    <style>
      :root {
        color-scheme: dark;
        --bg: #101412;
        --panel: #171d1a;
        --panel-head: #1d2521;
        --line: #303a34;
        --ink: #eef3ec;
        --muted: #a4aea6;
        --accent: #40c99b;
        --font-size: 16px;
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        min-height: 100vh;
        background: var(--bg);
        color: var(--ink);
        font-family: "Yu Gothic", "Hiragino Kaku Gothic ProN", Meiryo, system-ui, sans-serif;
      }

      .shell {
        width: min(1800px, calc(100vw - 32px));
        margin: 0 auto;
        padding: 24px 0 36px;
      }

      header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 20px;
        margin-bottom: 18px;
      }

      h1,
      h2,
      p {
        margin: 0;
      }

      h1 {
        font-size: 28px;
        line-height: 1.2;
      }

      .subhead {
        margin-top: 6px;
        color: var(--muted);
        font-size: 14px;
      }

      .font-controls {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 42px;
        padding: 4px;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--panel);
      }

      button {
        min-width: 44px;
        min-height: 34px;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: var(--panel-head);
        color: var(--ink);
        cursor: pointer;
        font: inherit;
        font-weight: 800;
      }

      #fontSize {
        min-width: 44px;
        color: var(--muted);
        text-align: center;
        font-size: 14px;
        font-variant-numeric: tabular-nums;
      }

      .compare-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 18px;
        align-items: start;
      }

      article {
        overflow: hidden;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--panel);
      }

      .panel-head {
        position: sticky;
        top: 0;
        z-index: 1;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        min-height: 64px;
        padding: 12px 16px;
        border-bottom: 1px solid var(--line);
        background: rgba(29, 37, 33, 0.96);
        backdrop-filter: blur(8px);
      }

      .badge {
        color: var(--accent);
        font-size: 13px;
        font-weight: 800;
      }

      pre {
        min-height: 76vh;
        max-height: 78vh;
        margin: 0;
        overflow: auto;
        padding: 20px;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        font-family: "Yu Mincho", "Hiragino Mincho ProN", "MS Mincho", serif;
        font-size: var(--font-size);
        line-height: 1.9;
      }

      @media (max-width: 900px) {
        .shell {
          width: min(100vw - 20px, 760px);
          padding-top: 14px;
        }

        header {
          display: block;
        }

        .font-controls {
          margin-top: 14px;
        }

        .compare-grid {
          grid-template-columns: 1fr;
        }

        pre {
          min-height: 56vh;
          max-height: 64vh;
        }
      }
    </style>
  </head>
  <body>
    <main class="shell">
      <header>
        <div>
          <h1>Run1 Compare</h1>
          <p class="subhead">左が書き換え前、右が書き換え後です。</p>
        </div>
        <div class="font-controls" aria-label="Font size">
          <button id="fontDown" type="button" aria-label="Smaller text">A-</button>
          <span id="fontSize">16px</span>
          <button id="fontUp" type="button" aria-label="Larger text">A+</button>
        </div>
      </header>

      <section class="compare-grid">
        <article>
          <div class="panel-head">
            <h2>Original Run1</h2>
            <span class="badge">before</span>
          </div>
          <pre>${escapeHtml(original)}</pre>
        </article>

        <article>
          <div class="panel-head">
            <h2>Rewritten Run1</h2>
            <span class="badge">after</span>
          </div>
          <pre>${escapeHtml(rewritten)}</pre>
        </article>
      </section>
    </main>

    <script>
      const min = 13;
      const max = 24;
      let size = 16;
      const label = document.querySelector("#fontSize");
      const down = document.querySelector("#fontDown");
      const up = document.querySelector("#fontUp");

      function apply(next) {
        size = Math.min(max, Math.max(min, next));
        document.documentElement.style.setProperty("--font-size", size + "px");
        label.textContent = size + "px";
        down.disabled = size <= min;
        up.disabled = size >= max;
      }

      down.addEventListener("click", () => apply(size - 1));
      up.addEventListener("click", () => apply(size + 1));
      apply(size);
    </script>
  </body>
</html>
`;

await writeFile("compare-run1.html", html, "utf8");
console.log("Wrote compare-run1.html");
