// Adds persistent parent/child organization to the Explorer without replacing
// the editor's existing selection handlers. Frame and Scrolling Frame nodes can
// contain other nodes; drag rows onto them to reparent.
(() => {
  const SCENE_KEY = 'veloxforge-scene-v1';
  const tree = document.querySelector('#element-tree');
  if (!tree) return;

  const style = document.createElement('style');
  style.textContent = `
    #element-tree { position:relative; }
    .hierarchy-root { min-height:28px; display:flex; align-items:center; gap:7px; margin:2px 0 5px; padding:0 9px; border:1px dashed transparent; border-radius:6px; color:#7e8798; font-size:11px; }
    .hierarchy-root.drag-over { border-color:#7563ef; background:#28243a; color:#e7e2ff; }
    .element-row[draggable="true"] { cursor:grab; }
    .element-row.dragging { opacity:.45; }
    .element-row.drop-target { outline:1px solid #7563ef; background:#28243a; }
    .hierarchy-toggle { width:16px; height:22px; flex:0 0 16px; padding:0; border:0; border-radius:4px; color:#8d96a8; background:transparent; font-size:10px; }
    .hierarchy-toggle:hover { color:white; background:#343948; }
    .hierarchy-toggle:disabled { visibility:hidden; }
    .element-row .element-icon { flex:0 0 18px; }
    .element-row .hierarchy-label { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  `;
  document.head.append(style);

  let collapsed = new Set();
  let scheduled = false;
  let arranging = false;
  let draggedId = null;

  function readScene() {
    try {
      const value = JSON.parse(localStorage.getItem(SCENE_KEY) || '[]');
      return Array.isArray(value) ? value : [];
    } catch { return []; }
  }
  function writeScene(items) {
    try { localStorage.setItem(SCENE_KEY, JSON.stringify(items)); }
    catch (error) { console.error('Could not save Explorer hierarchy', error); }
  }
  function canContain(item) { return item && (item.type === 'Frame' || item.type === 'Scrolling Frame'); }
  function isDescendant(items, parentId, candidateId) {
    let cursor = items.find((item) => item.id === parentId);
    const visited = new Set();
    while (cursor?.parentId && !visited.has(cursor.parentId)) {
      if (cursor.parentId === candidateId) return true;
      visited.add(cursor.parentId);
      cursor = items.find((item) => item.id === cursor.parentId);
    }
    return false;
  }
  function arrange() {
    scheduled = false;
    if (!tree.isConnected) return;
    const items = readScene();
    if (!items.length) return;
    // The base Explorer renders one row per item in scene order. Add stable IDs
    // before moving those same nodes, preserving the app's attached click handlers.
    const rows = [...tree.querySelectorAll(':scope > .element-row')];
    if (!rows.length) return;
    rows.forEach((row, index) => {
      const item = items[index];
      if (!item) return;
      if (!Object.hasOwn(item, 'parentId')) item.parentId = null;
      row.dataset.hierarchyId = item.id;
      row.draggable = true;
      if (!row.querySelector('.hierarchy-label')) {
        const icon = row.querySelector('.element-icon');
        const label = row.querySelector('span:last-child');
        if (label) label.classList.add('hierarchy-label');
        const toggle = document.createElement('button');
        toggle.type = 'button'; toggle.className = 'hierarchy-toggle';
        toggle.setAttribute('aria-label', 'Toggle children');
        if (icon) row.insertBefore(toggle, icon); else row.prepend(toggle);
      }
    });
    if (items.some((item) => !Object.hasOwn(item, 'parentId'))) writeScene(items);

    const rowById = new Map(rows.map((row) => [row.dataset.hierarchyId, row]));
    const childrenByParent = new Map();
    for (const item of items) {
      const parent = canContain(items.find((candidate) => candidate.id === item.parentId)) ? item.parentId : null;
      if (!childrenByParent.has(parent)) childrenByParent.set(parent, []);
      childrenByParent.get(parent).push(item);
    }

    arranging = true;
    observer.disconnect();
    let root = tree.querySelector(':scope > .hierarchy-root');
    if (!root) {
      root = document.createElement('div');
      root.className = 'hierarchy-root';
      root.textContent = '⌂  Root — drop here to unparent';
    }
    tree.prepend(root);
    const ordered = [];
    function visit(parentId, depth, ancestors = new Set()) {
      for (const item of childrenByParent.get(parentId) || []) {
        if (ancestors.has(item.id)) continue;
        const row = rowById.get(item.id);
        if (!row) continue;
        const nested = childrenByParent.get(item.id) || [];
        const toggle = row.querySelector('.hierarchy-toggle');
        toggle.disabled = nested.length === 0;
        toggle.textContent = collapsed.has(item.id) ? '▸' : '▾';
        toggle.setAttribute('aria-expanded', String(!collapsed.has(item.id)));
        toggle.title = nested.length ? (collapsed.has(item.id) ? 'Expand children' : 'Collapse children') : 'No children';
        row.style.paddingLeft = `${9 + depth * 16}px`;
        row.hidden = [...ancestors].some((ancestor) => collapsed.has(ancestor));
        ordered.push(row);
        if (!collapsed.has(item.id)) visit(item.id, depth + 1, new Set([...ancestors, item.id]));
      }
    }
    visit(null, 0);
    for (const item of items) if (!ordered.includes(rowById.get(item.id)) && rowById.has(item.id)) ordered.push(rowById.get(item.id));
    for (const row of ordered) tree.append(row);
    observer.observe(tree, { childList: true });
    arranging = false;
  }
  function scheduleArrange() {
    if (arranging || scheduled) return;
    scheduled = true;
    requestAnimationFrame(arrange);
  }
  const observer = new MutationObserver(scheduleArrange);
  observer.observe(tree, { childList: true });
  scheduleArrange();

  tree.addEventListener('click', (event) => {
    const toggle = event.target.closest('.hierarchy-toggle');
    if (!toggle || toggle.disabled) return;
    event.preventDefault(); event.stopPropagation();
    const id = toggle.closest('.element-row')?.dataset.hierarchyId;
    if (!id) return;
    collapsed.has(id) ? collapsed.delete(id) : collapsed.add(id);
    arrange();
  });
  tree.addEventListener('dragstart', (event) => {
    const row = event.target.closest('.element-row[data-hierarchy-id]');
    if (!row) return;
    draggedId = row.dataset.hierarchyId;
    row.classList.add('dragging');
    event.dataTransfer?.setData('text/plain', draggedId);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  });
  tree.addEventListener('dragend', (event) => {
    event.target.closest('.element-row')?.classList.remove('dragging');
    tree.querySelectorAll('.drop-target,.hierarchy-root.drag-over').forEach((node) => node.classList.remove('drop-target', 'drag-over'));
    draggedId = null;
  });
  tree.addEventListener('dragover', (event) => {
    const row = event.target.closest('.element-row[data-hierarchy-id]');
    const root = event.target.closest('.hierarchy-root');
    if ((!row || row.dataset.hierarchyId === draggedId) && !root) return;
    const items = readScene();
    const dragged = items.find((item) => item.id === draggedId);
    const target = row && items.find((item) => item.id === row.dataset.hierarchyId);
    if (row && (!canContain(target) || !dragged || isDescendant(items, target.id, draggedId))) return;
    event.preventDefault();
    tree.querySelectorAll('.drop-target,.hierarchy-root.drag-over').forEach((node) => node.classList.remove('drop-target', 'drag-over'));
    (row || root).classList.add(row ? 'drop-target' : 'drag-over');
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  });
  tree.addEventListener('drop', (event) => {
    const row = event.target.closest('.element-row[data-hierarchy-id]');
    const root = event.target.closest('.hierarchy-root');
    if (!row && !root) return;
    event.preventDefault();
    const id = draggedId || event.dataTransfer?.getData('text/plain');
    const items = readScene();
    const dragged = items.find((item) => item.id === id);
    const target = row && items.find((item) => item.id === row.dataset.hierarchyId);
    if (!dragged || (row && (!canContain(target) || target.id === id || isDescendant(items, target.id, id)))) return;
    dragged.parentId = row ? target.id : null;
    writeScene(items);
    // Reload to synchronize the editor's in-memory scene with the saved parentId.
    location.reload();
  });
})();
