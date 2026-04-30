import { readFile, writeFile } from "node:fs/promises";

const files = [
  { id: "chatgpt-run1", label: "ChatGPT run1", file: "novel comp chatgpt run1.md" },
  { id: "chatgpt-run2", label: "ChatGPT run2", file: "novel comp chatgpt run2.md" },
  { id: "chatgpt-run3", label: "ChatGPT run3", file: "novel comp chatgpt run3.md" },
  { id: "deepseek-run1", label: "DeepSeek run1", file: "novel comp deepseek run1.md" },
  { id: "deepseek-run2", label: "DeepSeek run2", file: "novel comp deepseek run2.md" },
  { id: "deepseek-run3", label: "DeepSeek run3", file: "novel comp deepseek run3.md" },
  { id: "gemini-run1", label: "Gemini run1", file: "novel comp gemini run1.md" },
  { id: "gemini-run2", label: "Gemini run2", file: "novel comp gemini run2.md" },
  { id: "gemini-run3", label: "Gemini run3", file: "novel comp gemini run3.md" },
];

const [html, css, js] = await Promise.all([
  readFile("index.html", "utf8"),
  readFile("styles.css", "utf8"),
  readFile("app.js", "utf8"),
]);

const novels = await Promise.all(
  files.map(async (source) => ({
    id: source.id,
    label: source.label,
    text: await readFile(source.file, "utf8"),
  })),
);

const dataScript = `window.NOVEL_AB_TEST_NOVELS = ${JSON.stringify(novels)};`;
const portable = html
  .replace('<link rel="stylesheet" href="./styles.css" />', `<style>\n${css}\n</style>`)
  .replace('<script src="./app.js"></script>', `<script>\n${dataScript}\n</script>\n<script>\n${js}\n</script>`);

await writeFile("portable.html", portable, "utf8");
console.log("Wrote portable.html");
