#!/bin/bash
# Install the shell extension for this user. Notes are drawn by the extension.
set -euo pipefail
cd "$(dirname "$0")"

uuid="$(python3 -c 'import json; print(json.load(open("extension/metadata.json"))["uuid"])')"
ext="${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/${uuid}"
mkdir -p "$ext/schemas"
# GNOME 42-44 (Ubuntu 22.04) load the older module format, generated from
# the same source by tools/build-legacy.py.
major="$(gnome-shell --version | grep -oE '[0-9]+' | head -1)"
rm -f "$ext"/*.js
if [ "$major" -lt 45 ]; then
    python3 tools/build-legacy.py extension "$ext" >/dev/null
    echo "GNOME Shell $major: installed the GNOME 42-44 build"
else
    cp extension/*.js "$ext/"
fi
cp extension/metadata.json extension/stylesheet.css "$ext/"
rm -rf "$ext/icons"
cp -a extension/icons "$ext/"
cp extension/schemas/*.gschema.xml "$ext/schemas/"
glib-compile-schemas "$ext/schemas"

echo "installed $ext"
if gnome-extensions info "$uuid" >/dev/null 2>&1; then
    gnome-extensions disable "$uuid" || true
    gnome-extensions enable "$uuid"
else
    echo "Log out and back in, then run: gnome-extensions enable $uuid"
fi
