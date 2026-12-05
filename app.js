const STORAGE_KEY = "veloxforge-project-v1";

const starterFiles = {
  index: {
    name: "index.html",
    content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>My VeloxForge App</title>
  </head>
  <body>
    <main class="card">
      <p class="eyebrow">VeloxForge</p>
      <h1>Build your app</h1>
      <p>Edit this HTML, CSS, and JavaScript. Your app updates as you run it.</p>
      <button id="hello-button">Create something</button>
      <p id="message"></p>
    </main>
  </body>
</html>`,
  },
  styles: {
    name: "styles.css",
    content: `* { box-sizing: border-box; }

body {
  min-height: 100vh;
  margin: 0;
  display: grid;
  place-items: center;
  font-family: system-ui, sans-serif;
  background: linear-gradient(135deg, #eef2ff, #dbeafe);
  color: #172033;
}

.card {
  width: min(480px, calc(100% - 40px));
  padding: 44px;
  border: 1px solid #d9deea;
  border-radius: 20px;
  background: white;
  box-shadow: 0 24px 60px rgba(36, 46, 83, 0.12);
}

.eyebrow {
  color: #6753df;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

h1 { margin: 8px 0 12px; }

button {
  margin-top: 12px;
  padding: 12px 16px;
  border: 0;
  border-radius: 8px;
  background: #6753df;
  color: white;
  font-weight: 700;
  cursor: pointer;
}`,
  },
  app: {
    name: "app.js",
    content: `const button = document.querySelector("#hello-button");
const message = document.querySelector("#message");

button.addEventListener("click", () => {
  message.textContent = "Your first VeloxForge app is working!";
});`,
  },
};

const editor = document.querySelector("#code-editor");
const preview = document.querySelector("#preview");
const activeFileName = document.querySelector("#active-file-name");
const editorStatus = document.querySelector("#editor-status");
const fileButtons = [...document.querySelectorAll(".file-item")];

let files = loadFiles();
let activeFile = "index";

function cloneStarterFiles() {
  return JSON.parse(JSON.stringify(starterFiles));
}

function loadFiles() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : cloneStarterFiles();
  } catch {
    return cloneStarterFiles();
  }
}

function escapeForPreview(value) {
  return value.replace(/<\/script/gi, "<\\/script");
}

function buildPreviewDocument() {
  let html = files.index.content;
  const styleTag = `<style>${escapeForPreview(files.styles.content)}</style>`;
  const scriptTag = `<script>${escapeForPreview(files.app.content)}<\/script>`;

  if (/<\/head>/i.test(html)) {
    html = html.replace(/<\/head>/i, `${styleTag}</head>`);
  } else {
    html = `${styleTag}${html}`;
  }

  if (/<\/body>/i.test(html)) {
    html = html.replace(/<\/body>/i, `${scriptTag}</body>`);
  } else {
    html += scriptTag;
  }

  return html;
}

function runProject() {
  preview.srcdoc = buildPreviewDocument();
  editorStatus.textContent = "Running";
  editorStatus.className = "status saved";
}

function saveProject() {
  files[activeFile].content = editor.value;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
  editorStatus.textContent = "Saved";
  editorStatus.className = "status saved";
  document.querySelector(`[data-file="${activeFile}"] .file-status`)?.classList.remove("visible");
}

function selectFile(fileKey) {
  files[activeFile].content = editor.value;
  activeFile = fileKey;

  fileButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.file === fileKey);
  });

  editor.value = files[fileKey].content;
  activeFileName.textContent = files[fileKey].name;
  editorStatus.textContent = "Ready";
  editorStatus.className = "status";
  editor.focus();
}

function resetProject() {
  if (!confirm("Reset all files to the starter project?")) return;
  files = cloneStarterFiles();
  localStorage.removeItem(STORAGE_KEY);
  selectFile("index");
  runProject();
  editorStatus.textContent = "Reset";
}

fileButtons.forEach((button) => {
  button.addEventListener("click", () => selectFile(button.dataset.file));
});

editor.addEventListener("input", () => {
  files[activeFile].content = editor.value;
  editorStatus.textContent = "Unsaved";
  editorStatus.className = "status";
  document.querySelector(`[data-file="${activeFile}"] .file-status`)?.classList.add("visible");
});

editor.addEventListener("keydown", (event) => {
  if (event.key === "Tab") {
    event.preventDefault();
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    editor.setRangeText("  ", start, end, "end");
    editor.dispatchEvent(new Event("input"));
  }

  if ((event.ctrlKey || event.metaKey) && event.key.toLower()) {
    if (event.key.toLower() === "s") {
      event.preventDefault();
      saveProject();
    }
    if (event.key.toLower() === "enter") {
      event.preventDefault();
      runProject();
    }
  }
});

document.querySelector("#run-button").addEventListener("click", runProject);
document.querySelector("#save-button").addEventListener("click", saveProject);
document.querySelector("#reset-button").addEventListener("click", resetProject);

selectFile("index");
runProject();
