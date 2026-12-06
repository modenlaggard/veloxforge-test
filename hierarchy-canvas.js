// Render Explorer parents as actual canvas containers. Children use coordinates
// relative to their parent; scrolling frames grow their scrollable content to fit.
(() => {
  const style = document.createElement('style');
  style.textContent = `
    .scene-scroll { overflow:auto !important; scrollbar-width:auto; scrollbar-color:#8992a3 #e7eaf0; border:1px solid #9aa3b2; }
    .scene-frame { overflow:hidden; border:1px dashed #a69bda; }
    .scene-content { position:relative; min-width:100%; min-height:100%; }
  `;
  document.head.append(style);

  function childrenOf(parentId) {
    return elements.filter((element) => (element.parentId || null) === parentId && element.type !== 'Script');
  }
  function contentSize(container) {
    const children = childrenOf(container.id);
    return {
      width: Math.max(container.width, ...children.map((child) => child.x + child.width)),
      height: Math.max(container.height, ...children.map((child) => child.y + child.height))
    };
  }
  function nodeMarkup(element, ancestors = new Set()) {
    if (!element || element.type === 'Script' || ancestors.has(element.id)) return '';
    const id = escapeHtml(element.id);
    const commonStyle = inlineStyle(element);
    const nextAncestors = new Set([...ancestors, element.id]);
    if (element.type === 'Scrolling Frame' || element.type === 'Frame') {
      const isScroll = element.type === 'Scrolling Frame';
      const content = contentSize(element);
      const innerStyle = isScroll
        ? `width:${content.width}px;height:${content.height}px;min-width:${element.width}px;min-height:${element.height}px`
        : `width:${element.width}px;height:${element.height}px`;
      const nested = childrenOf(element.id).map((child) => nodeMarkup(child, nextAncestors)).join('');
      return `<div id="scene-${id}" class="scene-element ${isScroll ? 'scene-scroll' : 'scene-frame'}" tabindex="0" data-element-id="${id}" data-parent-id="${escapeHtml(element.parentId || '')}" style="${commonStyle}"><div class="scene-content" style="${innerStyle}">${nested}</div></div>`;
    }
    const text = escapeHtml(element.text || element.name);
    const common = `id="scene-${id}" class="scene-element" tabindex="0" data-element-id="${id}" data-parent-id="${escapeHtml(element.parentId || '')}" style="${commonStyle}"`;
    if (element.type === 'Text') return `<div ${common} class="scene-element scene-text">${text}</div>`;
    if (element.type === 'Input') return `<input ${common} class="scene-element scene-input" type="text" placeholder="${text}" aria-label="${text}" />`;
    return `<div ${common} class="scene-element scene-text">${text}</div>`;
  }
  function rootMarkup() {
    return elements.filter((element) => !element.parentId || !elements.some((candidate) => candidate.id === element.parentId && (candidate.type === 'Frame' || candidate.type === 'Scrolling Frame'))).map((element) => nodeMarkup(element)).join('\n');
  }
  function buildHierarchyDocument() {
    const markup = rootMarkup();
    const script = project.script.replace(/<\/script/gi, '<\\/script');
    return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}html,body{width:100%;height:100%;min-height:100%;margin:0}body{position:relative;overflow:auto;background:#fff;font:14px system-ui,sans-serif;color:#334155}.scene-element{position:absolute;margin:0;padding:8px;cursor:move;outline:0;touch-action:none;user-select:none;overflow:hidden}.scene-element:focus{outline:1px solid #7563ef}.scene-text{display:flex;align-items:center}.scene-frame{background:rgba(255,255,255,.35)}.scene-scroll{background:#fff}.scene-input{border:1px solid #b9c0ce}.scene-content{position:relative;min-width:100%;min-height:100%}.scene-scroll>.scene-content,.scene-frame>.scene-content{position:relative;inset:auto;overflow:visible}.scene-scroll::-webkit-scrollbar{width:12px;height:12px}.scene-scroll::-webkit-scrollbar-thumb{background:#a7afbd;border:3px solid #e7eaf0;border-radius:8px}.scene-scroll::-webkit-scrollbar-track{background:#e7eaf0}</style></head><body>${markup}<script>
      document.addEventListener('pointerdown',event=>{const node=event.target.closest('[data-element-id]');if(!node)return;event.preventDefault();parent.postMessage({type:'canvas-drag-start',id:node.dataset.elementId,x:event.clientX,y:event.clientY},'*')},true);
      document.addEventListener('pointermove',event=>{if(event.buttons)parent.postMessage({type:'canvas-drag-move',x:event.clientX,y:event.clientY},'*')},true);
      function endPointer(event){parent.postMessage({type:'canvas-drag-end',x:event.clientX,y:event.clientY},'*')}document.addEventListener('pointerup',endPointer,true);document.addEventListener('pointercancel',endPointer,true);
      function resizeContents(){document.querySelectorAll('.scene-frame,.scene-scroll').forEach(container=>{const content=container.querySelector(':scope > .scene-content');if(!content)return;let width=container.clientWidth,height=container.clientHeight;for(const child of content.children){width=Math.max(width,child.offsetLeft+child.offsetWidth);height=Math.max(height,child.offsetTop+child.offsetHeight)}content.style.width=width+'px';content.style.height=height+'px'})}
      window.addEventListener('message',event=>{if(event.data?.type!=='update-element')return;const item=event.data.element;const node=document.getElementById('scene-'+item.id);if(!node)return;Object.assign(node.style,{left:item.x+'px',top:item.y+'px',width:item.width+'px',height:item.height+'px',color:item.textColor,backgroundColor:item.backgroundColor,fontSize:item.fontSize+'px',fontWeight:item.fontWeight,textAlign:item.textAlign,borderRadius:item.borderRadius+'px'});if(node.matches('input')){node.placeholder=item.text;node.setAttribute('aria-label',item.text)}else if(node.classList.contains('scene-text'))node.textContent=item.text||item.name;resizeContents()});
      ${script}<\\/script></body></html>`;
  }

  // app.js defines these as classic-script globals. Replace the preview builder
  // while retaining its normal Run button, script editor, and canvas bridge.
  window.buildPreviewDocument = buildHierarchyDocument;
  window.placeSelection = function(element) {
    if (!element || element.type === 'Script') { selectionBox.hidden = true; return; }
    const node = preview.contentDocument?.getElementById(`scene-${element.id}`);
    if (!node) { selectionBox.hidden = true; return; }
    const rect = node.getBoundingClientRect();
    const frameRect = preview.getBoundingClientRect();
    selectionBox.hidden = false;
    selectionBox.style.left = `${rect.left + frameRect.left - canvasStage.getBoundingClientRect().left + canvasStage.scrollLeft}px`;
    selectionBox.style.top = `${rect.top + frameRect.top - canvasStage.getBoundingClientRect().top + canvasStage.scrollTop}px`;
    selectionBox.style.width = `${rect.width}px`;
    selectionBox.style.height = `${rect.height}px`;
  };
  window.runProject();
})();
