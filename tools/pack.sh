#!/bin/bash
# Build the zips accepted by extensions.gnome.org, one per extension format:
#
#   dist/<uuid>.shell-extension.zip         GNOME 45 to 52 (ES modules)
#   dist/<uuid>.legacy.shell-extension.zip  GNOME 42 to 44 (Ubuntu 22.04)
#
# Upload both as separate versions of the same extension. The website
# offers each user the one that matches their GNOME Shell.
set -euo pipefail
cd "$(dirname "$0")/.."

MODERN_VERSIONS='["45", "46", "47", "48", "49", "50", "51", "52"]'
LEGACY_VERSIONS='["42", "43", "44"]'

uuid="$(python3 -c 'import json; print(json.load(open("extension/metadata.json"))["uuid"])')"
mkdir -p dist

if ! python3 -c 'import json,sys; data=json.load(open("extension/metadata.json")); sys.exit(0 if data.get("url") else 1)'; then
    echo "metadata.json has no url. Add the GitHub address before uploading." >&2
fi

# build NAME SHELL_VERSIONS LEGACY
build() {
    local name="$1" versions="$2" legacy="$3"
    local stage="dist/stage-$name"
    local out="dist/${uuid}${name:+.$name}.shell-extension.zip"
    [ "$name" = modern ] && out="dist/${uuid}.shell-extension.zip"
    rm -rf "$stage"
    mkdir -p "$stage/schemas" "$stage/icons"

    if [ "$legacy" = yes ]; then
        python3 tools/build-legacy.py extension "$stage" >/dev/null
    else
        cp extension/*.js "$stage/"
    fi
    cp extension/stylesheet.css "$stage/"
    cp LICENSE "$stage/LICENSE"
    cp extension/schemas/*.gschema.xml "$stage/schemas/"
    cp -a extension/icons/. "$stage/icons/"
    python3 - extension/metadata.json "$stage/metadata.json" "$versions" <<'PY'
import json
import sys

source, target, versions = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
data = json.load(open(source))
data["shell-version"] = versions
with open(target, "w") as handle:
    json.dump(data, handle, indent=2, ensure_ascii=False)
    handle.write("\n")
PY
    # GNOME 44 and later compile settings schemas themselves and the
    # website rejects a compiled file for them. 42 and 43 need it shipped.
    if [ "$legacy" = yes ]; then
        glib-compile-schemas --strict "$stage/schemas"
    fi

    python3 - "$stage" "$legacy" <<'PY'
import os
import sys

stage, legacy = sys.argv[1], sys.argv[2] == "yes"
bad = []
for dirpath, _, names in os.walk(stage):
    for name in names:
        path = os.path.join(dirpath, name)
        rel = os.path.relpath(path, stage)
        if name == "gschemas.compiled":
            if not legacy:
                bad.append(rel)
            continue
        if name.endswith((".so", ".a", ".o")):
            bad.append(rel)
            continue
        with open(path, "rb") as handle:
            if handle.read(4) == b"\x7fELF":
                bad.append(rel)
if bad:
    sys.exit("refusing to pack:\n  " + "\n  ".join(bad))
PY

    rm -f "$out"
    (
        cd "$stage"
        zip -qr "../$(basename "$out")" .
    )
    rm -rf "$stage"
    echo "wrote $out  (GNOME $(echo "$versions" | tr -d '[]" '))"
}

build modern "$MODERN_VERSIONS" no
build legacy "$LEGACY_VERSIONS" yes
