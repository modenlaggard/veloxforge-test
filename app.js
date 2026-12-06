const STORAGE_KEY = "veloxforge-project-v1";
const SCENE_KEY = "veloxforge-scene-v1";
const DEFAULT_SCRIPT = "// Add your app behavior here.\n";
const DEFAULT_STYLE = { textColor: "#334155", backgroundColor: "#ffffff", fontSize: 14, fontWeight: "400", textAlign: "left", borderRadius: 4 };

const LIBRARY_KEY = "veloxforge-project-library-v1";
const ACTIVE_PROJECT_KEY = "veloxforge-active-project-v1";
const LEGACY_PROJECT_KEY = "veloxforge-project-v1";
const LEGACY_SCENE_KEY = "veloxforge-scene-v1";
const DEFAULT_SCRIPT = "// Add your app behavior here.\n";
const DEFAULT_STYLE = { textColor: "#334155", backgroundColor: "#ffffff", fontSize: 14, fontWeight: "400", textAlign: "left", borderRadius: 4 };
const editor = document.querySelector("#code-editor");
const preview = document.querySelector("#preview");
const editorPanel = document.querySelector("#editor-panel");
const editorStatus = document.querySelector("#editor-status");
const elementTree = document.querySelector("#element-tree");
const addButton = document.querySelector("#add-element-button");
const elementMenu = document.querySelector("#element-menu");
const propertiesForm = document.querySelector("#properties-form");
const propertiesEmpty = document.querySelector("#properties-empty");
const selectionBox = document.querySelector("#selection-box");
const canvasStage = document.querySelector("#canvas-stage");

let project = loadProject();
let elements = loadScene();
let selectedElementId = null;
let dragState = null;
let undoStack = [];
let redoStack = [];
const HISTORY_LIMIT = 100;

function snapshot() {
  return JSON.stringify({ project: { script: project.script }, elements });
}
function recordHistory() {
  const next = snapshot();
  if (undoStack[undoStack.length - 1] === next) return;
  undoStack.push(next);
  if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
  redoStack = [];
}
function restoreSnapshot(serialized) {
  try {
    const state = JSON.parse(serialized);
    project = state.project || { script: DEFAULT_SCRIPT };
    elements = Array.isArray(state.elements) ? state.elements.map(normalizeElement) : [];
    selectedElementId = null;
    editor.value = project.script;
    renderTree();
    renderProperties(null);
    selectionBox.hidden = true;
    persist();
    runProject();
  } catch (error) { console.error("Could not restore undo/redo state", error); }
}
function undo() {
  if (!undoStack.length) return;
  const current = snapshot();
  const previous = undoStack.pop();
  redoStack.push(current);
  restoreSnapshot(previous);
}
function redo() {
  if (!redoStack.length) return;
  const current = snapshot();
  const next = redoStack.pop();
  undoStack.push(current);
  restoreSnapshot(next);
}

function loadProject() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return { script: typeof saved.script === "string" ? saved.script : DEFAULT_SCRIPT };
  } catch { return { script: DEFAULT_SCRIPT }; }
}
function loadScene() {
  try {
    const saved = JSON.parse(localStorage.getItem(SCENE_KEY) || "[]");
    return Array.isArray(saved) ? saved.map(normalizeElement) : [];
  } catch { return []; }
}
function normalizeElement(element) {
  const defaults = defaultElement(element.type || "Frame", element.name || element.type || "Element");
  const normalized = { ...defaults, ...element };
  for (const key of ["x", "y", "width", "height", "fontSize", "borderRadius"]) normalized[key] = Number(normalized[key]);
  return normalized;
}
function defaultElement(type, name) {
  const sizes = { Text: [180, 42], Input: [220, 42], Frame: [240, 150], "Scrolling Frame": [260, 160], Script: [220, 90] };
  const [width, height] = sizes[type] || sizes.Frame;
  return { id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`, type, name, text: type === "Text" ? "Text" : type === "Input" ? "Enter text..." : name, x: 70, y: 70, width, height, ...DEFAULT_STYLE };
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}
function inlineStyle(element) {
  return `left:${element.x}px;top:${element.y}px;width:${element.width}px;height:${element.height}px;color:${element.textColor};background-color:${element.backgroundColor};font-size:${element.fontSize}px;font-weight:${element.fontWeight};text-align:${element.textAlign};border-radius:${element.borderRadius}px`;
}
function makeElementMarkup(element) {
  if (element.type === "Script") return "";
  const text = escapeHtml(element.text || element.name);
  const id = escapeHtml(element.id);
  const common = `id="scene-${id}" class="scene-element" tabindex="0" data-element-id="${id}" style="${inlineStyle(element)}"`;
  if (element.type === "Text") return `<div ${common} class="scene-element scene-text">${text}</div>`;
  if (element.type === "Input") return `<input ${common} class="scene-element scene-input" type="text" placeholder="${text}" aria-label="${text}" />`;
  if (element.type === "Scrolling Frame") return `<div ${common} class="scene-element scene-scroll"><div class="scene-label">${text}</div><div class="scroll-content">Scrollable area</div></div>`;
  return `<div ${common} class="scene-element scene-frame">${text}</div>`;
}
function readLibrary() {
  try {
    const data = JSON.parse(localStorage.getItem(LIBRARY_KEY) || "{}");
    return data && typeof data === "object" && data.projects && typeof data.projects === "object" ? data : { projects: {} };
  } catch { return { projects: {} }; }
}
function makeId() { return globalThis.crypto?.randomUUID?.() || `project-${Date.now()}-${Math.random().toString(36).slice(2)}`; }
function makeProject(name = "Untitled project", data = {}) {
  const now = Date.now();
  return { id: makeId(), name, script: typeof data.script === "string" ? data.script : DEFAULT_SCRIPT, elements: Array.isArray(data.elements) ? data.elements : [], createdAt: now, updatedAt: now };
}
function persistLibrary() { localStorage.setItem(LIBRARY_KEY, JSON.stringify(library)); }
let library = readLibrary();
const params = new URLSearchParams(location.search);
let projectId = params.get("project");
if (params.get("new") === "1") {
  currentProject = makeProject();
  library.projects[currentProject.id] = currentProject;
  projectId = currentProject.id;
  params.delete("new"); params.set("project", projectId);
  history.replaceState(null, "", `${location.pathname}?${params.toString()}`);
} else if (projectId && library.projects[projectId]) {
  currentProject = library.projects[projectId];
} else {
  projectId = localStorage.getItem(ACTIVE_PROJECT_KEY);
  if (projectId && library.projects[projectId]) currentProject = library.projects[projectId];
  else {
    let legacy = {};
    try { legacy = JSON.parse(localStorage.getItem(LEGACY_PROJECT_KEY) || "{}"); } catch { legacy = {}; }
    let oldElements = [];
    try { oldElements = JSON.parse(localStorage.getItem(LEGACY_SCENE_KEY) || "[]"); } catch { oldElements = []; }
    const hasLegacy = localStorage.getItem(LEGACY_PROJECT_KEY) !== null || localStorage.getItem(LEGACY_SCENE_KEY) !== null;
    currentProject = makeProject(hasLegacy ? "My first project" : "Untitled project", { script: legacy.script, elements: oldElements });
    library.projects[currentProject.id] = currentProject;
    projectId = currentProject.id;
  }
  params.delete("new"); params.set("project", projectId);
  history.replaceState(null, "", `${location.pathname}?${params.toString()}`);
}
localStorage.setItem(ACTIVE_PROJECT_KEY, projectId);
let elements = currentProject.elements.map(normalizeElement);
let project = { script: typeof currentProject.script === "string" ? currentProject.script : DEFAULT_SCRIPT };
let selectedElementId = null;
let dragState = null;

function normalizeElement(element) {
  const normalized = { ...defaultElement(element.type || "Frame", element.name || element.type || "Element"), ...element };
  for (const key of ["x", "y", "width", "height", "fontSize", "borderRadius"]) normalized[key] = Number(normalized[key]);
  return normalized;
}
function defaultElement(type, name) {
  const sizes = { Text: [180, 42], Input: [220, 42], Frame: [240, 150], "Scrolling Frame": [260, 160], Script: [220, 90] };
  const [width, height] = sizes[type] || sizes.Frame;
  return { id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`, type, name, text: type === "Text" ? "Text" : type === "Input" ? "Enter text..." : name, x: 70, y: 70, width, height, ...DEFAULT_STYLE };
}
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]); }
function inlineStyle(element) { return `left:${element.x}px;top:${element.y}px;width:${element.width}px;height:${element.height}px;color:${element.textColor};background-color:${element.backgroundColor};font-size:${element.fontSize}px;font-weight:${element.fontWeight};text-align:${element.textAlign};border-radius:${element.borderRadius}px`; }
function makeElementMarkup(element) {
  if (element.type === "Script") return "";
  const text = escapeHtml(element.text || element.name);
  const id = escapeHtml(element.id);
  const common = `id="scene-${id}" class="scene-element" tabindex="0" data-element-id="${id}" style="${inlineStyle(element)}"`;
  if (element.type === "Text") return `<div ${common} class="scene-element scene-text">${text}</div>`;
  if (element.type === "Input") return `<input ${common} class="scene-element scene-input" type="text" placeholder="${text}" aria-label="${text}" />`;
  if (element.type === "Scrolling Frame") return `<div ${common} class="scene-element scene-scroll"><div class="scene-label">${text}</div><div class="scroll-content">Scrollable area</div></div>`;
  return `<div ${common} class="scene-element scene-frame">${text}</div>`;
}
function buildPreviewDocument() {
  const markup = elements.map(makeElementMarkup).join("\n");
  const script = project.script.replace(/<\/script/gi, "<\\/script");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}html,body{width:100%;height:100%;min-height:100%;margin:0}body{position:relative;overflow:auto;background:#fff;font:14px system-ui,sans-serif;color:#334155}.scene-element{position:absolute;margin:0;padding:8px;cursor:move;outline:0;touch-action:none;user-select:none;overflow:hidden}.scene-element:focus{outline:1px solid #7563ef}.scene-text{display:flex;align-items:center}.scene-frame{border:1px dashed #a69bda}.scene-input{border:1px solid #b9c0ce}.scene-scroll{overflow:auto;border:1px solid #b9c0ce}.scene-label{font-weight:600}.scroll-content{padding-top:10px}</style></head><body>${markup}<script>
    document.addEventListener('pointerdown',event=>{const node=event.target.closest('[data-element-id]');if(!node)return;event.preventDefault();parent.postMessage({type:'canvas-drag-start',id:node.dataset.elementId,x:event.clientX,y:event.clientY},'*')},true);
    document.addEventListener('pointermove',event=>{if(event.buttons)parent.postMessage({type:'canvas-drag-move',x:event.clientX,y:event.clientY},'*')},true);
    function endPointer(event){parent.postMessage({type:'canvas-drag-end',x:event.clientX,y:event.clientY},'*')}document.addEventListener('pointerup',endPointer,true);document.addEventListener('pointercancel',endPointer,true);
    window.addEventListener('message',event=>{if(event.data?.type!=='update-element')return;const item=event.data.element;const node=document.getElementById('scene-'+item.id);if(!node)return;Object.assign(node.style,{left:item.x+'px',top:item.y+'px',width:item.width+'px',height:item.height+'px',color:item.textColor,backgroundColor:item.backgroundColor,fontSize:item.fontSize+'px',fontWeight:item.fontWeight,textAlign:item.textAlign,borderRadius:item.borderRadius+'px'});if(node.matches('input')){node.placeholder=item.text;node.setAttribute('aria-label',item.text)}else node.textContent=item.text||item.name});
    ${script}<\/script></body></html>`;
}
function runProject() { preview.srcdoc = buildPreviewDocument(); }
function persist() {
  currentProject.script = project.script;
  currentProject.elements = elements;
  currentProject.updatedAt = Date.now();
  currentProject.name = currentProject.name || "Untitled project";
  library.projects[projectId] = currentProject;
  localStorage.setItem(ACTIVE_PROJECT_KEY, projectId);
  persistLibrary();
}
function selectedElement() { return elements.find((element) => element.id === selectedElementId); }
function renderTree() {
  if (!elements.length) { elementTree.innerHTML = '<p class="empty-explorer">No elements yet. Use <strong>＋ Add element</strong> to start building.</p>'; return; }
  elementTree.replaceChildren(...elements.map((element) => {
    const button = document.createElement("button");
    const icon = element.type === "Script" ? "⌘" : element.type === "Text" ? "T" : element.type === "Input" ? "▱" : element.type === "Scrolling Frame" ? "▤" : "□";
    button.className = `element-row${element.id === selectedElementId ? " selected" : ""}`; button.type = "button";
    button.innerHTML = `<span class="element-icon" aria-hidden="true">${icon}</span><span>${escapeHtml(element.name)}</span>`;
    button.addEventListener("click", () => selectElement(element)); return button;
  }));
}
function renderProperties(element) {
  propertiesEmpty.hidden = Boolean(element); propertiesForm.hidden = !element || element.type === "Script";
  if (!element || element.type === "Script") return;
  document.querySelector("#property-type").textContent = element.type;
  propertiesForm.elements.name.value = element.name;
  document.querySelector("#text-property").hidden = false;
  document.querySelector("#text-label").textContent = element.type === "Input" ? "Placeholder" : "Text";
  propertiesForm.elements.text.value = element.text || "";
  for (const key of ["x", "y", "width", "height", "fontSize", "borderRadius"]) propertiesForm.elements[key].value = element[key];
  for (const key of ["textColor", "backgroundColor", "fontWeight", "textAlign"]) propertiesForm.elements[key].value = element[key];
}
function placeSelection(element) {
  if (!element || element.type === "Script") { selectionBox.hidden = true; return; }
  selectionBox.hidden = false; selectionBox.style.left = `${element.x - canvasStage.scrollLeft}px`; selectionBox.style.top = `${element.y - canvasStage.scrollTop}px`; selectionBox.style.width = `${element.width}px`; selectionBox.style.height = `${element.height}px`;
}
function selectElement(element) {
  selectedElementId = element.id; renderTree(); renderProperties(element);
  if (element.type === "Script") { editor.value = project.script; editorStatus.textContent = "Ready"; editorStatus.className = "status"; editorPanel.hidden = false; selectionBox.hidden = true; editor.focus(); }
  else { editorPanel.hidden = true; placeSelection(element); }
}
function updateCanvasElement(element) { preview.contentWindow?.postMessage({ type: "update-element", element: { ...element } }, "*"); placeSelection(element); }
function beginDrag(element, x, y, mode = "move", source = "ui") {
  if (!element || element.type === "Script") return;
  selectElement(element); dragState = { id: element.id, pointerX: x, pointerY: y, x: element.x, y: element.y, width: element.width, height: element.height, mode, source };
}
function moveElement(x, y) {
  if (!dragState) return;
  const element = elements.find((item) => item.id === dragState.id); if (!element) return;
  const dx = x - dragState.pointerX, dy = y - dragState.pointerY, mode = dragState.mode;
  if (mode === "move") { element.x = Math.max(0, Math.round(dragState.x + dx)); element.y = Math.max(0, Math.round(dragState.y + dy)); }
  else {
    if (mode.includes("e")) element.width = Math.max(24, Math.round(dragState.width + dx));
    if (mode.includes("s")) element.height = Math.max(24, Math.round(dragState.height + dy));
    if (mode.includes("w")) { element.width = Math.max(24, Math.round(dragState.width - dx)); element.x = Math.max(0, Math.round(dragState.x + dragState.width - element.width)); }
    if (mode.includes("n")) { element.height = Math.max(24, Math.round(dragState.height - dy)); element.y = Math.max(0, Math.round(dragState.y + dragState.height - element.height)); }
  }
  updateCanvasElement(element);
  if (!propertiesForm.hidden) for (const key of ["x", "y", "width", "height"]) propertiesForm.elements[key].value = element[key];
  persist();
}
function stopDrag() { dragState = null; }
function addElement(type) {
  const count = elements.filter((element) => element.type === type).length + 1;
  const element = defaultElement(type, `${type} ${count}`); elements.push(element);
  closeElementMenu(); persist(); renderTree(); selectElement(element); runProject();
  preview.addEventListener("load", () => { if (selectedElementId === element.id) placeSelection(element); }, { once: true });
}
function closeElementMenu() { elementMenu.hidden = true; addButton.setAttribute("aria-expanded", "false"); }
function resetProject() {
  if (!confirm("Clear the current project canvas? This will not delete other projects.")) return;
  project = { script: DEFAULT_SCRIPT }; elements = []; selectedElementId = null;
  editor.value = project.script; editorPanel.hidden = true; selectionBox.hidden = true;
  renderTree(); renderProperties(null); persist(); runProject();
}
addButton.addEventListener("click", () => { const open = elementMenu.hidden; elementMenu.hidden = !open; addButton.setAttribute("aria-expanded", String(open)); });
elementMenu.addEventListener("click", (event) => { const choice = event.target.closest("[data-element]"); if (choice) addElement(choice.dataset.element); });
document.addEventListener("click", (event) => { if (!event.target.closest(".add-element-wrap")) closeElementMenu(); });
document.querySelector("#close-editor").addEventListener("click", () => { editorPanel.hidden = true; });
window.addEventListener("message", (event) => {
  if (event.source !== preview.contentWindow) return;
  const data = event.data;
  if (data?.type === "canvas-drag-start") { const element = elements.find((item) => item.id === data.id); if (element) beginDrag(element, data.x, data.y, "move", "canvas"); }
  else if (data?.type === "canvas-drag-move" && dragState?.source === "canvas") moveElement(data.x, data.y);
  else if (data?.type === "canvas-drag-end" && dragState?.source === "canvas") { moveElement(data.x, data.y); stopDrag(); }
});
propertiesForm.addEventListener("input", (event) => {
  const element = selectedElement(); if (!element) return;
  const { name, value } = event.target;
  if (name === "x" || name === "y") element[name] = Math.max(0, Number(value) || 0);
  else if (name === "width" || name === "height") element[name] = Math.max(24, Number(value) || 24);
  else if (name === "fontSize") element[name] = Math.min(96, Math.max(8, Number(value) || 14));
  else if (name === "borderRadius") element[name] = Math.min(100, Math.max(0, Number(value) || 0));
  else if (["name", "text", "textColor", "backgroundColor", "fontWeight", "textAlign"].includes(name)) element[name] = value;
  renderTree(); updateCanvasElement(element); persist();
});
selectionBox.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;
  const element = selectedElement(); if (!element || element.type === "Script") return;
  const handle = event.target.closest("[data-resize]"); beginDrag(element, event.clientX, event.clientY, handle?.dataset.resize || "move"); event.preventDefault();
});
window.addEventListener("pointermove", (event) => { if (dragState?.source === "ui") moveElement(event.clientX, event.clientY); });
window.addEventListener("pointerup", () => { if (dragState?.source === "ui") stopDrag(); });
window.addEventListener("pointercancel", () => { if (dragState?.source === "ui") stopDrag(); });
canvasStage.addEventListener("scroll", () => placeSelection(selectedElement()));
editor.addEventListener("input", () => { project.script = editor.value; editorStatus.textContent = "Unsaved"; editorStatus.className = "status"; });
editor.addEventListener("keydown", (event) => {
  if (event.key === "Tab") { event.preventDefault(); editor.setRangeText("  ", editor.selectionStart, editor.selectionEnd, "end"); editor.dispatchEvent(new Event("input")); }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") { event.preventDefault(); saveProject(); }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "enter") { event.preventDefault(); runProject(); }
});
function saveProject() { project.script = editor.value; persist(); editorStatus.textContent = "Saved"; editorStatus.className = "status saved"; }
document.querySelector("#run-button").addEventListener("click", runProject);
document.querySelector("#save-button").addEventListener("click", saveProject);
document.querySelector("#reset-button").addEventListener("click", resetProject);
window.addEventListener("resize", () => placeSelection(selectedElement()));
preview.addEventListener("load", () => placeSelection(selectedElement()));
editor.value = project.script; renderTree(); renderProperties(null); persist(); runProject();
