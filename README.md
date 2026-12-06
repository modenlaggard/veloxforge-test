# VeloxForge Studio

VeloxForge is a lightweight visual interface builder. The web UI also runs as a native desktop app using Tauri 2.

## Run as a desktop app

Install Rust and the Tauri system prerequisites for your operating system first:
https://v2.tauri.app/start/prerequisites/

From the repository root, install the Tauri CLI and launch the app:

```sh
cargo install tauri-cli --version '^2' --locked
cargo tauri dev
```

To build distributable packages for the current operating system:

```sh
cargo tauri build
```

Packaged installers and bundles are written under `target/release/bundle/`. Build on each target OS to produce its native packages (for example, build the Linux package on Linux Mint and the Windows installer on Windows).

## Run the web version

```sh
python3 -m http.server 4174
```

Then open http://127.0.0.1:4174.

Project scripts and scene elements are saved in the webview's local storage on that computer. Export or copy project data separately to move it between computers.
