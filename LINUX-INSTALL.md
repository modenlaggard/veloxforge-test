# Linux installation (Arch Linux and CachyOS)

VeloxForge can be installed as a native desktop app with `makepkg`. The package installs the app launcher, icon, and Tauri application. GTK/WebKit runtime dependencies are declared in the package metadata and installed by pacman.

From the repository checkout, install the build tools and Tauri Linux development libraries:

```sh
sudo pacman -S --needed base-devel git rust cargo pkgconf gtk3 webkit2gtk-4.1 libayatana-appindicator
```

Then build and install the package from the repository root:

```sh
makepkg -si
```

Launch **VeloxForge** from your desktop application menu or run:

```sh
veloxforge
```

To update after pulling changes, rebuild and reinstall with `makepkg -Csi`. `makepkg` uses the current checkout; update it first with `git pull`.

If the repository is private, Git must already be authenticated with access to it before building the PKGBUILD.
