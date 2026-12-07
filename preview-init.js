// Apply the canvas interaction styles at runtime. This also repairs malformed or
// stale stylesheet rules in installed builds of the app.
const canvasRuntimeStyles = document.createElement('style');
canvasRuntimeStyles.id = 'canvas-runtime-fixes';
canvasRuntimeStyles.textContent = `
  :root { --vf-blue: #2563eb; --vf-blue-bright: #3b82f6; --vf-navy: #0b1425; }
  body { background: radial-gradient(circle at 50% -20%, rgb(37 99 235 / 14%), transparent 36%), #090b10 !important; }
  .brand-mark { background: linear-gradient(135deg, #3b82f6, #1d4ed8) !important; box-shadow: 0 8px 24px rgb(37 99 235 / 35%) !important; }
  .button-primary { border-color: var(--vf-blue) !important; background: #1d4ed8 !important; }
  .button-primary:hover { border-color: var(--vf-blue-bright) !important; background: var(--vf-blue) !important; }
  .add-element-button, .add-element-button:hover,
  .add-element-button[aria-expanded="true"] { border-color: #254a82 !important; color: #dbeafe !important; background: #142744 !important; }
  .add-element-button span, .element-icon { color: #60a5fa !important; }
  .element-row.selected { background: #172f50 !important; }
  .empty-explorer strong, .property-type { color: #93c5fd !important; }
  .property-field input:focus { border-color: var(--vf-blue-bright) !important; }

  #canvas-stage {
    position: relative !important;
    isolation: isolate;
  }
  #canvas-stage > #preview {
    position: absolute !important;
    inset: 0 !important;
    z-index: 0 !important;
    display: block;
    width: 100%;
    height: 100%;
    border: 0;
  }
  #canvas-stage > #selection-box {
    position: absolute !important;
    z-index: 20 !important;
    display: block;
    box-sizing: border-box;
    border: 2px solid var(--vf-blue-bright) !important;
    border-radius: 2px;
    background: rgb(37 99 235 / 8%) !important;
    box-shadow: 0 0 0 1px rgb(11 20 37 / 70%), 0 0 0 3px rgb(59 130 246 / 20%);
    cursor: move;
    touch-action: none;
    pointer-events: auto;
  }
  #canvas-stage > #selection-box[hidden] { display: none !important; }
  #canvas-stage > #selection-box::after {
    position: absolute;
    inset: -2px;
    border: 1px solid rgb(96 165 250 / 65%);
    content: '';
    pointer-events: none;
  }
  #canvas-stage > #selection-box > .resize-handle {
    position: absolute;
    z-index: 21;
    display: block;
    width: 12px;
    height: 12px;
    box-sizing: border-box;
    border: 2px solid #eff6ff;
    border-radius: 3px;
    background: var(--vf-blue) !important;
    box-shadow: 0 1px 5px #0b1425;
    touch-action: none;
    pointer-events: auto;
  }
  #canvas-stage > #selection-box > .handle-nw { top: -7px; left: -7px; cursor: nw-resize; }
  #canvas-stage > #selection-box > .handle-ne { top: -7px; right: -7px; cursor: ne-resize; }
  #canvas-stage > #selection-box > .handle-sw { bottom: -7px; left: -7px; cursor: sw-resize; }
  #canvas-stage > #selection-box > .handle-se { right: -7px; bottom: -7px; cursor: se-resize; }

  #canvas-stage > .canvas-loader {
    position: absolute;
    inset: 0;
    z-index: 30;
    display: grid;
    place-content: center;
    justify-items: center;
    gap: 14px;
    color: #dbeafe;
    background: radial-gradient(ellipse at 50% 40%, #142744 0, #0b1425 72%);
    font: 600 13px system-ui, sans-serif;
    letter-spacing: .04em;
    transition: opacity 160ms ease;
  }
  #canvas-stage > .canvas-loader[hidden] { display: none !important; }
  .canvas-loader img {
    width: 68px;
    height: 68px;
    object-fit: contain;
    border-radius: 16px;
    filter: drop-shadow(0 8px 20px rgb(37 99 235 / 35%));
  }
  .canvas-loader-spinner {
    width: 22px;
    height: 22px;
    border: 2px solid rgb(147 197 253 / 30%);
    border-top-color: #60a5fa;
    border-radius: 50%;
    animation: vf-spin 700ms linear infinite;
  }
  @keyframes vf-spin { to { transform: rotate(360deg); } }
`;
document.head.append(canvasRuntimeStyles);

const canvasStage = document.querySelector('#canvas-stage');
const previewFrame = document.querySelector('#preview');
if (canvasStage && previewFrame) {
  const loader = document.createElement('div');
  loader.className = 'canvas-loader';
  loader.setAttribute('role', 'status');
  loader.setAttribute('aria-live', 'polite');
  loader.innerHTML = '<img src="veloxforge.png" alt=""><span class="canvas-loader-spinner" aria-hidden="true"></span><span>Loading canvas…</span>';
  canvasStage.append(loader);
  loader.hidden = false;

  // Show the cover whenever app.js reloads the iframe's srcdoc document.
  const srcdocObserver = new MutationObserver((records) => {
    if (records.some((record) => record.attributeName === 'srcdoc')) loader.hidden = false;
  });
  srcdocObserver.observe(previewFrame, { attributes: true, attributeFilter: ['srcdoc'] });

  previewFrame.addEventListener('load', () => {
    loader.hidden = true;
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
  });
}

window.addEventListener('load', () => {
  requestAnimationFrame(() => {
    document.querySelector('#run-button')?.click();
  });
}, { once: true });
