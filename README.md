# VeloxForge

VeloxForge is a browser-based application studio for creating, editing, and previewing small web apps without using a terminal.

## Features

- Split HTML, CSS, and JavaScript editor
- Live preview in a sandboxed iframe
- Local project saving with `localStorage`
- Run, save, reset, and keyboard shortcuts
- Responsive application studio interface

## Run locally

Open `index.html` in a modern browser, or serve the directory with any local static server:

```bash
python3 -m http.server 4173
```

Then visit `http://localhost:4173`.

## Usage

1. Select `index.html`, `styles.css`, or `app.js` in the Explorer.
2. Edit the file in the code panel.
3. Press **Run**, or use `Ctrl+Enter` / `Cmd+Enter`.
4. Press **Save**, or use `Ctrl+S` / `Cmd+S`, to store the project locally.

> This prototype runs in the browser. WebAssembly support can be added in a later milestone.
