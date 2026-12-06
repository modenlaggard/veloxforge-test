# Maintainer: VeloxForge contributors
pkgname=veloxforge
pkgver=0.1.0
pkgrel=1
pkgdesc='Lightweight visual interface builder'
arch=('x86_64' 'aarch64')
url='https://github.com/modenlaggard/veloxforge-test'
license=('MIT')
depends=('gtk3' 'webkit2gtk-4.1' 'libayatana-appindicator')
makedეპends=('git' 'rust' 'cargo' 'pkgconf')
source=("veloxforge::git+https://github.com/modenlaggard/veloxforge-test.git#branch=feature/tauri-desktop")
sha256sums=('SKIP')

prepare() {
  cd "$srcdir/veloxforge"
  cargo fetch --locked
}

build() {
  cd "$srcdir/veloxforge"
  cargo build --release --locked --offline
}

package() {
  cd "$srcdir/veloxforge"
  install -Dm755 target/release/veloxforge-test "$pkgdir/usr/bin/veloxforge"
  install -Dm644 icons/icon.png "$pkgdir/usr/share/icons/hicolor/128x128/apps/veloxforge.png"
  install -Dm644 packaging/veloxforge.desktop "$pkgdir/usr/share/applications/veloxforge.desktop"
}
