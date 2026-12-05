const STORAGE_KEY = "veloxforge-project-v1";
const SCENE_KEY = "veloxforge-scene-v1";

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
  styles: { name: "styles.css", content: "" },
  app: { name: "app.js", content: "// Add your app behavior here.\n" },
};

const editor = document.querySelector("#code-editor");
const preview = document.querySelector("#preview");
const editorPanel = document.querySelector("#editor-panel");
const editorStatus = document.querySelector("#editor-status");
const elementTree = document.querySelector("#element-tree");
const addButton = document.querySelector("#add-element-button");
const elementMenu = document.querySelector("#element-menu");
let files = loadFiles();
let elements = loadScene();
let activeFile = "app";
let selectedElementId = null;

function cloneStarterFiles() {
  return JSON.parse(JSON.stringify(starterFiles));
}

function loadFiles() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : null;
    return parsed?.index && parsed?.styles && parsed?.app ? parsed : cloneStarterFiles();
  } catch {
    return cloneStarterFiles();
  }
}

function loadScene() {
  try {
    const saved = JSON.parse(localStorage.getItem(SCENE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function escapeForPreview(value) {
  return value.replace(/<\/script/gi, "<\\/script");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function sceneMarkup() {
  return elements.filter((element) => element.type !== "Script").map((element) => {
    const label = escapeHtml(element.name);
    if (element.type === "Text") return `<p class="vf-element vf-text">${label}</p>`;
    if (element.type === "Input") return `<input class="vf-element vf-input" placeholder="${label}" aria-label="${label}" />`;
    if (element.type === "Scrolling Frame") return `<div class="vf-element vf-scroll"><div>${label}</div><div class="vf-scroll-content">Scrolling content</div></div>`;
    return `<div class="vf-element vf-frame">${label}</div>`;
  }).join("\n");
}

function buildPreviewDocument() {
  let html = files.index.content;
  const sceneStyles = `<style>
    .vf-element { font: 14px system-ui, sans-serif; color: #334155; }
    .vf-text { margin: 12px; }
    .vf-frame { min-height: 90px; margin: 12px; padding: 14px; border: 1px dashed #8b83c6; border-radius: 8px; background: #f8f7ff; }
    .vf-input { display: block; margin: 12px; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; }
    .vf-scroll { height: 120px; overflow: auto; margin: 12px; padding: 12px; border: 1px solid #cbd5e1; border-radius: 8px; }
    .vf-scroll-content { height: 220px; margin-top: 12px; padding: 10px; background: #f1f5f9; }
  </style>`;
  const styleTag = `<style>${escapeForPreview(files.styles.content)}</style>${sceneStyles}`;
  const scriptTag = `<script>${escapeForPreview(files.app.content)}<\/script>`;
  if (/<\/head>/i.test(html)) html = html.replace(/<\/head>/i, `${styleTag}</head>`);
  else html = `${styleTag}${html}`;
  const elementsMarkup = sceneMarkup();
  if (/<body[^>]*>/i.test(html)) html = html.replace(/<body([^>]*)>/i, `<body$1>${elementsMarkup}`);
  if (/<\/body>/i.test(html)) html = html.replace(/<\/body>/i, `${scriptTag}</body>`);
  else html += scriptTag;
  return html;
}

function runProject() {
  files.app.content = editor.value;
  preview.srcdoc = buildPreviewDocument();
  editorStatus.textContent = "Running";
  editorStatus.className = "status saved";
}

function saveProject() {
  files.app.content = editor.value;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
  localStorage.setItem(SCENE_KEY, JSON.stringify(elements));
  editorStatus.textContent = "Saved";
  editorStatus.className = "status saved";
}

function renderTree() {
  if (elements.length === 0) {
    elementTree.innerHTML = '<p class="empty-explorer">No elements yet. Use <strong>＋ Add element</strong> to start building.</p>';
    return;
  }
  elementTree.replaceChildren(...elements.map((element) => {
    const button = document.createElement("button");
    button.className = `element-row${element.id === selectedElementId ? " selected" : ""}`;
    button.type = "button";
    button.dataset.elementId = element.id;
    button.innerHTML = `<span class="element-icon" aria-hidden="true">${element.type === "Script" ? "⌘" : element.type === "Text" ? "T" : element.type === "Input" ? "▱" : element.type === "Scrolling Frame" ? "▤" : "□"}</span><span>${escapeHtml(element.name)}</span>`;
    button.addEventListener("click", () => selectElement(element));
    return button;
  }));
}

function selectElement(element) {
  selectedElementId = element.id;
  renderTree();
  if (element.type === "Script") {
    activeFile = "app";
    editor.value = files.app.content;
    editorStatus.textContent = "Ready";
    editorStatus.className = "status";
    editorPanel.hidden = false;
    editor.focus();
  } else {
    editorPanel.hidden = true;
  }
}

function addElement(type) {
  const count = elements.filter((element) => element.type === type).length + 1;
  const name = type === "Script" ? `Script ${count}` : `${type} ${count}`;
  const element = { id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`, type, name };
  elements.push(element);
  selectedElementId = element.id;
  renderTree();
  closeElementMenu();
  if (type === "Script") selectElement(element);
  runProject();
  localStorage.setItem(SCENE_KEY, JSON.stringify(elements));
}

function closeElementMenu() {
  elementMenu.hidden = true;
  addButton.setAttribute("aria-expanded", "false");
}

function resetProject() {
  if (!confirm("Reset the project and remove all added elements?")) return;
  files = cloneStarterFiles();
  elements = [];
  selectedElementId = null;
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(SCENE_KEY);
  editor.value = files.app.content;
  editorPanel.hidden = true;
  renderTree();
  runProject();
  editorStatus.textContent = "Reset";
}

addButton.addEventListener("click", () => {
  const open = elementMenu.hidden;
  elementMenu.hidden = !open;
  addButton.setAttribute("aria-expanded", String(open));
});

elementMenu.addEventListener("click", (event) => {
  const choice = event.target.closest("[data-element]");
  if (choice) addElement(choice.dataset.element);
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".add-element-wrap")) closeElementMenu();
});

document.querySelector("#close-editor").addEventListener("click", () => {
  editorPanel.hidden = true;
  selectedElementId = null;
  renderTree();
});

editor.addEventListener("input", () => {
  files.app.content = editor.value;
  editorStatus.textContent = "Unsaved";
  editorStatus.className = "status";
});

editor.addEventListener("keydown", (event) => {
  if (event.key === "Tab") {
    event.preventDefault();
    editor.setRangeText("  ", editor.selectionStart, editor.selectionEnd, "end");
    editor.dispatchEvent(new Event("input"));
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
    event.preventDefault();
    saveProject();
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "enter") {
    event.preventDefault();
    runProject();
  }
});

document.querySelector("#run-button").addEventListener("click", runProject);
document.querySelector("#save-button").addEventListener("click", saveProject);
document.querySelector("#reset-button").addEventListener("click", resetProject);

editor.value = files.app.content;
renderTree();
runProject();
