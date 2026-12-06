(() => {
  const style = document.createElement('style');
  style.textContent = `
    .toolbar { display:flex; align-items:center; gap:18px; width:100%; min-width:0; padding:0 20px; }
    .toolbar .brand { flex:0 0 auto; }
    .menu-bar { flex:1 1 auto; min-width:0; display:flex; align-items:center; gap:3px; margin:0; }
    .menu-group { position:relative; }
    .menu-trigger { min-height:34px; padding:0 12px; border:1px solid transparent; border-radius:7px; color:#b8bdca; background:transparent; font:500 12px/1 inherit; cursor:pointer; }
    .menu-trigger:hover,.menu-trigger[aria-expanded="true"] { border-color:#343948; color:#fff; background:#1b1e28; }
    .menu-popover { position:absolute; z-index:20; top:calc(100% + 6px); left:0; min-width:190px; padding:5px; border:1px solid #343948; border-radius:9px; background:#171a22; box-shadow:0 14px 36px #000a; }
    .menu-popover[hidden] { display:none; }
    .menu-item { width:100%; min-height:34px; display:flex; align-items:center; justify-content:space-between; gap:20px; padding:0 9px; border:0; border-radius:6px; color:#dce1ec; background:transparent; text-align:left; font:12px/1 inherit; cursor:pointer; }
    .menu-item:hover,.menu-item:focus-visible { outline:0; color:white; background:#292d3a; }
    .menu-shortcut { color:#7e8798; font-size:10px; }
    .menu-divider { height:1px; margin:4px 3px; background:#ffffff12; }
    .toolbar-actions { flex:0 0 auto; margin-left:auto; }
    @media(max-width:620px) { .toolbar { gap:6px; padding:0 9px; } .menu-trigger { min-height:30px; padding:0 7px; font-size:11px; } .brand { gap:6px; font-size:13px; } .brand-mark { width:29px;height:29px; } .toolbar-actions { gap:5px; } .toolbar-actions .button { min-height:34px;padding:0 9px;font-size:11px; } }
  `;
  document.head.append(style);

  const toolbar = document.querySelector('.toolbar');
  const actions = toolbar?.querySelector('.toolbar-actions');
  if (!toolbar || !actions || toolbar.querySelector('.menu-bar')) return;

  const bar = document.createElement('nav');
  bar.className = 'menu-bar';
  bar.setAttribute('aria-label', 'Editor menus');
  const definitions = {
    File: [['New project', 'new'], ['Open projects', 'home'], ['separator'], ['Save', 'save', 'Ctrl+S'], ['separator'], ['Exit editor', 'exit']],
    Edit: [['Undo', 'undo', 'Ctrl+Z'], ['Redo', 'redo', 'Ctrl+Y'], ['separator'], ['Select all code', 'selectAll', 'Ctrl+A']],
    View: [['Toggle Explorer', 'explorer'], ['Toggle Properties', 'properties'], ['separator'], ['Refresh preview', 'run'], ['Toggle fullscreen', 'fullscreen']]
  };

  for (const [label, items] of Object.entries(definitions)) {
    const group = document.createElement('div'); group.className = 'menu-group';
    const trigger = document.createElement('button');
    trigger.className = 'menu-trigger'; trigger.type = 'button'; trigger.textContent = label;
    trigger.setAttribute('aria-haspopup', 'true'); trigger.setAttribute('aria-expanded', 'false');
    const popover = document.createElement('div'); popover.className = 'menu-popover'; popover.hidden = true; popover.setAttribute('role', 'menu');
    for (const item of items) {
      if (item[0] === 'separator') { const divider = document.createElement('div'); divider.className = 'menu-divider'; divider.setAttribute('role', 'separator'); popover.append(divider); continue; }
      const button = document.createElement('button'); button.className = 'menu-item'; button.type = 'button'; button.setAttribute('role', 'menuitem'); button.dataset.action = item[1];
      button.innerHTML = `<span>${item[0]}</span>${item[2] ? `<span class="menu-shortcut">${item[2]}</span>` : ''}`;
      popover.append(button);
    }
    trigger.addEventListener('click', () => {
      const opening = popover.hidden;
      document.querySelectorAll('.menu-popover').forEach((menu) => { menu.hidden = true; menu.previousElementSibling?.setAttribute('aria-expanded', 'false'); });
      popover.hidden = !opening; trigger.setAttribute('aria-expanded', String(opening));
    });
    group.append(trigger, popover); bar.append(group);
  }
  toolbar.insertBefore(bar, actions);

  function closeMenus() {
    document.querySelectorAll('.menu-popover').forEach((menu) => { menu.hidden = true; menu.previousElementSibling?.setAttribute('aria-expanded', 'false'); });
  }
  function runAction(action) {
    const editor = document.querySelector('#code-editor');
    switch (action) {
      case 'new': location.href = 'index.html?new=1'; break;
      case 'home': case 'exit': location.href = 'home.html'; break;
      case 'save': document.querySelector('#save-button')?.click(); break;
      case 'undo': window.veloxForgeUndo?.(); break;
      case 'redo': window.veloxForgeRedo?.(); break;
      case 'selectAll': if (editor) { editor.focus(); editor.select(); } break;
      case 'explorer': { const panel = document.querySelector('.file-panel'); if (panel) panel.hidden = !panel.hidden; break; }
      case 'properties': { const panel = document.querySelector('.properties-panel'); if (panel) panel.hidden = !panel.hidden; break; }
      case 'run': document.querySelector('#run-button')?.click(); break;
      case 'fullscreen': if (document.fullscreenElement) document.exitFullscreen?.(); else document.querySelector('.studio')?.requestFullscreen?.(); break;
    }
    closeMenus();
  }
  bar.addEventListener('click', (event) => { const button = event.target.closest('[data-action]'); if (button) runAction(button.dataset.action); });
  document.addEventListener('click', (event) => { if (!event.target.closest('.menu-bar')) closeMenus(); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { closeMenus(); return; }
    if (!(event.ctrlKey || event.metaKey)) return;
    const key = event.key.toLowerCase();
    if (key === 's') { event.preventDefault(); runAction('save'); }
    else if (key === 'z') { event.preventDefault(); event.shiftKey ? runAction('redo') : runAction('undo'); }
    else if (key === 'y') { event.preventDefault(); runAction('redo'); }
  });
})();
