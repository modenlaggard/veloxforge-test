(() => {
  const style = document.createElement('style');
  style.textContent = `
    .toolbar { gap:18px; }
    .menu-bar { display:flex; align-items:center; gap:3px; margin-right:auto; }
    .menu-group { position:relative; }
    .menu-trigger { min-height:32px; padding:0 11px; border:1px solid transparent; border-radius:7px; color:#b8bdca; background:transparent; font:500 12px inherit; cursor:pointer; }
    .menu-trigger:hover,.menu-trigger[aria-expanded="true"] { border-color:#343948; color:#fff; background:#1b1e28; }
    .menu-popover { position:absolute; z-index:20; top:calc(100% + 6px); left:0; min-width:220px; max-height:min(420px,calc(100vh - 90px)); overflow-y:auto; padding:5px; border:1px solid #343948; border-radius:9px; background:#171a22; box-shadow:0 14px 36px rgba(0,0,0,.38); }
    .menu-popover[hidden] { display:none; }
    .menu-item { width:100%; min-height:34px; display:flex; align-items:center; justify-content:space-between; gap:20px; padding:0 9px; border:0; border-radius:6px; color:#dce1ec; background:transparent; text-align:left; }
    .menu-item:hover,.menu-item:focus-visible { outline:0; color:white; background:#292d3a; }
    .menu-shortcut { color:#7e8798; font-size:10px; white-space:nowrap; }
    .menu-divider { height:1px; margin:4px 3px; background:#ffffff12; }
    .command-palette { position:fixed; z-index:100; top:82px; left:50%; width:min(520px,calc(100vw - 28px)); transform:translateX(-50%); padding:8px; border:1px solid #343948; border-radius:11px; background:#171a22; box-shadow:0 24px 80px rgba(0,0,0,.55); }
    .command-palette[hidden] { display:none; }
    .command-search { width:100%; height:44px; padding:0 12px; border:1px solid #343948; border-radius:7px; outline:none; color:#eef1f7; background:#10131a; }
    .command-search:focus { border-color:#7563ef; }
    .command-results { max-height:300px; margin-top:7px; overflow-y:auto; }
    .command-result { width:100%; height:38px; display:flex; align-items:center; justify-content:space-between; padding:0 10px; border:0; border-radius:6px; color:#dce1ec; background:transparent; text-align:left; }
    .command-result:hover,.command-result.active { color:white; background:#292d3a; }
    @media(max-width:620px) { .menu-trigger { padding:0 7px; font-size:11px; } .toolbar { gap:6px; padding:0 9px; } .brand { gap:6px; font-size:13px; } .brand-mark { width:29px;height:29px; } .toolbar-actions { gap:5px; } .toolbar-actions .button { min-height:34px;padding:0 9px;font-size:11px; } .menu-popover { position:fixed; top:58px; left:8px; } }
  `;
  document.head.append(style);

  const toolbar = document.querySelector('.toolbar');
  const actions = toolbar?.querySelector('.toolbar-actions');
  if (!toolbar || !actions) return;

  const bar = document.createElement('nav');
  bar.className = 'menu-bar';
  bar.setAttribute('aria-label', 'Editor menus');

  const definitions = {
    File: [
      ['New project','new','Ctrl+N'], ['Open projects','home','Ctrl+O'], ['separator'],
      ['Save','save','Ctrl+S'], ['Export project','export','Ctrl+E'], ['Import project','import','Ctrl+I'], ['separator'], ['Exit editor','exit']
    ],
    Edit: [
      ['Undo','undo','Ctrl+Z'], ['Redo','redo','Ctrl+Y'], ['separator'],
      ['Select all code','selectAll','Ctrl+A'], ['Find in code','find','Ctrl+F'], ['separator'], ['Duplicate selection','duplicate','Ctrl+D']
    ],
    View: [
      ['Toggle Explorer','explorer','Ctrl+B'], ['Toggle Properties','properties','Ctrl+,'], ['separator'],
      ['Zoom in','zoomIn','Ctrl++'], ['Zoom out','zoomOut','Ctrl+-'], ['Reset zoom','zoomReset','Ctrl+0'], ['separator'],
      ['Refresh preview','run','Ctrl+R'], ['Toggle fullscreen','fullscreen','F11'], ['Toggle theme','theme']
    ],
    Help: [
      ['Command palette','palette','Ctrl+K'], ['Keyboard shortcuts','shortcuts','Ctrl+/'], ['About VeloxForge','about']
    ]
  };

  const paletteCommands = [];

  for (const [label, items] of Object.entries(definitions)) {
    const group = document.createElement('div');
    group.className = 'menu-group';
    const trigger = document.createElement('button');
    trigger.className = 'menu-trigger'; trigger.type = 'button'; trigger.textContent = label;
    trigger.setAttribute('aria-haspopup','true'); trigger.setAttribute('aria-expanded','false');
    const popover = document.createElement('div');
    popover.className = 'menu-popover'; popover.hidden = true; popover.setAttribute('role','menu');

    for (const item of items) {
      if (item[0] === 'separator') {
        const divider = document.createElement('div'); divider.className = 'menu-divider'; divider.setAttribute('role','separator'); popover.append(divider); continue;
      }
      const button = document.createElement('button');
      button.className = 'menu-item'; button.type = 'button'; button.setAttribute('role','menuitem'); button.dataset.action = item[1];
      button.innerHTML = `<span>${item[0]}</span>${item[2] ? `<span class="menu-shortcut">${item[2]}</span>` : ''}`;
      popover.append(button);
      paletteCommands.push({ label:item[0], action:item[1], shortcut:item[2] || '' });
    }

    trigger.addEventListener('click', () => {
      const opening = popover.hidden;
      closeMenus(); popover.hidden = !opening; trigger.setAttribute('aria-expanded', String(opening));
    });
    trigger.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown') { event.preventDefault(); openMenu(trigger); popover.querySelector('[role="menuitem"]')?.focus(); }
    });
    popover.addEventListener('keydown', event => {
      const itemsNow = [...popover.querySelectorAll('[role="menuitem"]')];
      const index = itemsNow.indexOf(document.activeElement);
      if (event.key === 'ArrowDown') { event.prevent; itemsNow[(index + 1) % itemsNow.length]?.focus(); }
      if (event.key === 'ArrowUp') { event.prevent; itemsNow[(index - 1 + itemsNow.length) % itemsNow.length]?.focus(); }
      if (event.key === 'Escape') { closeMenus(); trigger.focus(); }
    });
    group.append(trigger,popover); bar.append(group);
  }
  toolbar.insertBefore(bar,actions);

  const palette = document.createElement('div');
  palette.className = 'command-palette'; palette.hidden = true;
  palette.innerHTML = `<input class="command-search" type="search" placeholder="Type a command…" aria-label="Command search"><div class="command-results" role="listbox"></div>`;
  document.body.append(palette);
  const search = palette.querySelector('.command-search');
  const results = palette.querySelector('.command-results');

  function openMenu(trigger) {
    const popover = trigger.nextElementSibling;
    closeMenus(); popover.hidden = false; trigger.setAttribute('aria-expanded','true');
  }
  function closeMenus() {
    document.querySelectorAll('.menu-popover').forEach(menu => { menu.hidden = true; menu.previousElementSibling?.setAttribute('aria-expanded','false'); });
  }

  function renderCommands(query = '') {
    results.innerHTML = '';
    const matches = paletteCommands.filter(command => command.label.toLowerCase().includes(query.toLowerCase()));
    matches.slice(0,12).forEach((command,index) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = `command-result${index === 0 ? ' active' : ''}`; button.dataset.action = command.action;
      button.innerHTML = `<span>${command.label}</span>${command.shortcut ? `<span class="menu-shortcut">${command.shortcut}</span>` : ''}`;
      results.append(button);
    });
  }
  function openPalette() { renderCommands(); palette.hidden = false; search.value = ''; search.focus(); }
  function closePalette() { palette.hidden = true; }

  let zoom = Number(localStorage.getItem('veloxforgeZoom') || 100);
  function setZoom(value) {
    zoom = Math.max(50,Math.min(200,value));
    document.querySelector('.workspace')?.style.setProperty('zoom', `${zoom}%`);
    localStorage.setItem('veloxforgeZoom',String(zoom));
  }

  function downloadProject() {
    const data = JSON.stringify({ name:'VeloxForge Project', exportedAt:new Date().toISOString(), state:{ zoom } },null,2);
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([data],{type:'application/json'})); link.download = 'veloxforge-project.json'; link.click();
    URL.revokeObjectURL(link.href);
  }
  function importProject() {
    const input = document.createElement('input'); input.type='file'; input.accept='application/json,.json';
    input.onchange = () => { const file=input.files?.[0]; if (!file) return; const reader=new FileReader(); reader.onload=()=>{ try { const project=JSON.parse(reader.result); if (project.state?.zoom) setZoom(project.state.zoom); alert(`Imported ${project.name || 'project'}`); } catch { alert('Could not import this project file.'); } }; reader.readAsText(file); };
    input.click();
  }

  function runAction(action) {
    const editor = document.querySelector('#code-editor');
    switch (action) {
      case 'new': location.href='index.html?new=1'; break;
      case 'home': location.href='home.html'; break;
      case 'save': document.querySelector('#save-button')?.click(); break;
      case 'exit': location.href='home.html'; break;
      case 'export': downloadProject(); break;
      case 'import': importProject(); break;
      case 'undo': if(editor){editor.focus();document.execCommand('undo');} break;
      case 'redo': if(editor){editor.focus();document.execCommand('redo');} break;
      case 'selectAll': if(editor){editor.focus();editor.select();} break;
      case 'duplicate': if(editor?.selectionStart !== undefined && editor.selectionEnd !== undefined){const start=editor.selectionStart,end=editor.selectionEnd;if(start!==end){const text=editor.value.slice(start,end);editor.setRangeText(text+text,start,end,'select');editor.dispatchEvent(new Event('input',{bubbles:true}));}} break;
      case 'find': if(editor){editor.focus();const term=prompt('Find text:');if(term){const index=editor.value.indexOf(term,editor.selectionEnd);if(index>=0){editor.setSelectionRange(index,index+term.length);}}} break;
      case 'explorer': {const panel=document.querySelector('.file-panel');if(panel){panel.hidden=!panel.hidden;document.querySelector('.workspace').style.gridTemplateColumns=panel.hidden?'0 minmax(300px,3fr) minmax(185px,1fr)':panel.hidden;}break;}
      case 'properties': {const panel=document.querySelector('.properties-panel');if(panel)panel.hidden=!panel.hidden;break;}
      case 'run': document.querySelector('#run-button')?.click(); break;
      case 'zoomIn': setZoom(zoom+10); break;
      case 'zoomOut': setZoom(zoom-10); break;
      case 'zoomReset': setZoom(100); break;
      case 'fullscreen': if(document.fullscreenElement)document.exitFullscreen?.();else document.querySelector('.studio')?.requestFullscreen?.(); break;
      case 'theme': document.documentElement.dataset.theme=document.documentElement.dataset.theme==='light'?'dark':'light';break;
      case 'palette': openPalette(); break;
      case 'shortcuts': alert('Shortcuts: Ctrl/Cmd+S Save • Ctrl/Cmd+K Command palette • Ctrl/Cmd+B Explorer • Ctrl/Cmd+, Properties • F11 Fullscreen'); break;
      case 'about': alert('VeloxForge Studio'); break;
    }
    closeMenus();
  }

  bar.addEventListener('click',event=>{const button=event.target.closest('[data-action]');if(button)runAction(button.dataset.action);});
  results.addEventListener('click',event=>{const button=event.target.closest('[data-action]');if(button){runAction(button.dataset.action);closePalette();}});
  search.addEventListener('input',()=>renderCommands(search.value));
  search.addEventListener('keydown',event=>{
    if(event.key==='Escape'){closePalette();return;}
    if(event.key==='Enter'){results.querySelector('.command-result')?.click();return;}
    if(event.key==='ArrowDown'||event.key==='ArrowUp'){
      event.preventDefault();const commands=[...results.querySelectorAll('.command-result')];const index=commands.indexOf(results.querySelector('.command-result.active'));const next=event.key==='ArrowDown'?Math.min(index+1,commands.length-1):Math.max(index-1,0);commands.forEach((button,i)=>button.classList.toggle('active',i===next));commands[next]?.scrollIntoView({block:'nearest'});
    }
  });
  document.addEventListener('click',event=>{if(!event.target.closest('.menu-bar')&&!event.target.closest('.command-palette')){closeMenus();closePalette();}});
  document.addEventListener('keydown',event=>{
    const command=event.ctrlKey||event.metaKey;
    if(event.key==='Escape'){closeMenus();closePalette();return;}
    if(command&&event.key.toLower?l	ouch:0){}
    if(command&&event.key.toLowerCase()==='k'){event.preventDefault();openPalette();return;}
    if(command&&event.key.toLowerCase()==='/'){event.preventDefault();runAction('shortcuts');return;}
    if(event.key==='F11'){event.preventDefault();runAction('fullscreen');return;}
    if(!command)return;
    const key=event.key.toLowerCase();
    if(key==='n'){event.preventDefault();runAction('new');}
    else if(key==='o'){event.preventDefault();runAction('home');}
    else if(key==='s'){event.preventDefault();runAction('save');}
    else if(key==='e'){event.preventDefault();runAction('export');}
    else if(key==='i'){event.preventDefault();runAction('import');}
    else if(key==='z'&&!event.shiftKey){event.preventDefault();runAction('undo');}
    else if(key==='y'||(key==='z'&&event.shiftKey)){event.preventDefault();runAction('redo');}
    else if(key==='a'){event.preventDefault();runAction('selectAll');}
    else if(key==='b'){event.preventDefault();runAction('explorer');}
    else if(key===','){event.preventDefault();runAction('properties');}
    else if(key==='r'){event.preventDefault();runAction('run');}
    else if(key==='d'){event.preventDefault();runAction('duplicate');}
    else if(key==='f'){event.preventDefault();runAction('find');}
    else if(key==='+'||key==='='){event.preventDefault();runAction('zoomIn');}
    else if(key==='-'){event.preventDefault();runAction('zoomOut');}
    else if(key==='0'){event.preventDefault();runAction('zoomReset');}
  });
  setZoom(zoom);
})();
