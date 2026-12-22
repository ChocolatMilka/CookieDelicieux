#!/usr/bin/env bash
# Builds dist/cookiedelicieux_<version>_amd64.deb from target/biscuit.
# Usage, after `axle build -O 3`:  packaging/deb.sh 1.2.3
set -euo pipefail
cd "$(dirname "$0")/.."

name=cookiedelicieux
# In a Debian version, 1.0~rc1 sorts before 1.0; 1.0-rc1 would sort after it.
version="${1:?usage: packaging/deb.sh <version>}"
version="${version//-/\~}"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
root="$work/root"
doc="$root/usr/share/doc/$name"

install -Dm755 target/biscuit "$root/usr/bin/$name"
strip "$root/usr/bin/$name"
install -Dm644 "packaging/$name.desktop" "$root/usr/share/applications/$name.desktop"
install -Dm644 packaging/icon.png "$root/usr/share/icons/hicolor/256x256/apps/$name.png"
install -Dm644 vendor/smalt/LICENSE "$doc/LICENSE.smalt"
install -Dm644 vendor/smalt/vendor/calx/LICENSE "$doc/LICENSE.calx"

# The library dependencies, read from the binary itself.
mkdir -p "$work/debian" "$root/DEBIAN"
printf 'Source: %s\n\nPackage: %s\nArchitecture: amd64\n' "$name" "$name" > "$work/debian/control"
depends="$(cd "$work" && dpkg-shlibdeps -O "root/usr/bin/$name" | sed -n 's/^shlibs:Depends=//p')"
test -n "$depends"

cat > "$root/DEBIAN/control" <<EOF
Package: $name
Version: $version
Architecture: amd64
Maintainer: Matteow <me@matteow.com>
Installed-Size: $(du -sk --exclude=DEBIAN "$root" | cut -f1)
Depends: $depends
Section: graphics
Priority: optional
Homepage: https://github.com/ChocolatMilka/CookieDelicieux
Description: 3D chocolate chip cookie drawn in ASCII
 A procedural cookie, ray-marched in real time on the CPU and drawn in ASCII
 characters in a native X11 window.
EOF

mkdir -p dist
dpkg-deb --root-owner-group --build "$root" "dist/${name}_${version}_amd64.deb"
dpkg-deb --info "dist/${name}_${version}_amd64.deb"
