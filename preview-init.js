// Refresh the restored project once the editor and its initial iframe document have
// loaded. This file runs after app.js, so it also repairs the selection overlay CSS
// if an older or malformed styles.css is present in the installed build.
const canvasInteractionStyles = document.createElement('style');
canvasInteractionStyles.id = 'canvas-interaction-fixes';
canvasInteractionStyles.textContent = `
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
    box-sizing: border-box;
    border: 1px solid #7563ef;
    cursor: move;
    touch-action: none;
    pointer-events: auto;
    background: transparent;
  }
  #canvas-stage > #selection-box[hidden] { display: none !important; }
  #canvas-stage > #selection-box::after {
    position: absolute;
    inset: -1px;
    border: 1px solid rgba(117, 99, 239, .35);
    content: '';
    pointer-events: none;
  }
  #canvas-stage > #selection-box > .resize-handle {
    position: absolute;
    z-index: 21;
    display: block;
    width: 11px;
    height: 11px;
    box-sizing: border-box;
    border: 1px solid white;
    border-radius: 2px;
    background: #7563ef;
    touch-action: none;
    pointer-events: auto;
  }
  #canvas-stage > #selection-box > .handle-nw { top: -6px; left: -6px; cursor: nw-resize; }
  #canvas-stage > #selection-box > .handle-ne { top: -6px; right: -6px; cursor: ne-resize; }
  #canvas-stage > #selection-box > .handle-sw { bottom: -6px; left: -6px; cursor: sw-resize; }
  #canvas-stage > #selection-box > .handle-se { right: -6px; bottom: -6px; cursor: se-resize; }
`;
document.head.append(canvasInteractionStyles);

window.addEventListener('load', () => {
  requestAnimationFrame(() => {
    document.querySelector('#run-button')?.click();
  });
}, { once: true });
