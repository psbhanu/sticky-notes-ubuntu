# Sticky Notes (Ubuntu)

Sticky notes on the desktop, in soft pastel colors. Notes stay off the dock, the app switcher, and the overview. They can sit on every workspace, tuck behind other windows, or stay on top of them.

By **Bhanu PS**.

| Ubuntu | GNOME Shell | Build |
| --- | --- | --- |
| 22.04 LTS | 42 (also 43, 44) | GNOME 42-44 build |
| 24.04 LTS | 46 (also 45, 47 to 49) | main build |
| 26.04 LTS | 50 | main build |
| 26.10 | 51 | main build |
| 27.04 (April 2027) | 52 | added once GNOME 52 is released |

Other distributions with these GNOME versions work the same way.

## Credits

This extension is based on, and inspired by, [Sticky Notes](https://github.com/johanan-23/gnome-sticky-notes) by Johanan. Thank you for the original work.

Changes from the original, made by Bhanu PS in 2026:

- Support for GNOME Shell 42 to 51 (Ubuntu 22.04 LTS to 26.10), from one source
- Cut, copy, paste, select all, undo and redo, from the keyboard and the note menu
- Double-click to select a word, triple-click to select a line
- Keep notes above application windows, for every note or for a single note
- New name, extension ID, settings schema, and notes folder, so it can be installed alongside the original

## License

Free software under the GNU General Public License, version 2 or any later version, the same license as the original. See [LICENSE](LICENSE).

## Daily use

The top-bar icon creates a note, hides or shows every note, and keeps a recycle bin. Settings live in the same menu.

| Action | Default shortcut |
| --- | --- |
| New note at the pointer | Ctrl+Super+N |
| Show or hide every note | Ctrl+Super+H |

Both shortcuts can be changed or turned off in the extension settings. Backspace clears a shortcut.

While typing in a note:

| Action | Shortcut |
| --- | --- |
| Cut, copy, paste | Ctrl+X, Ctrl+C, Ctrl+V |
| Select all | Ctrl+A |
| Select a word / a line | Double-click / triple-click |
| Undo | Ctrl+Z |
| Redo | Ctrl+Shift+Z or Ctrl+Y |
| Bold, italic, underline | Ctrl+B, Ctrl+I, Ctrl+U |
| Strikethrough | Ctrl+Shift+X |

The same actions are in a note's right-click menu. Text copied between notes keeps its bold, italic, and sizes; text from other apps pastes as plain text. Each note keeps its own undo history until you log out.

To keep notes above application windows, turn on **Keep all notes on top** in the settings, or use **Keep on top** in a single note's right-click menu.

Notes are stored in `~/.local/share/sticky-notes-ubuntu/notes.json`. On first start, notes from the original Sticky Notes extension (`~/.local/share/sticky-notes/notes.json`) are copied over; the original file is not changed.

## How it works

The notes are actors in the Shell session, the same kind of widget as the top bar. They are not separate windows, so they stay off the dock, the app switcher, and the overview. Creating a note does not start another process.

`src/` is an earlier GTK notes program. The extension does not launch it, and changes to the extension do not need it.

## Local development

You need GNOME Shell 42 to 51, plus `git`, `python3`, and `glib-compile-schemas` (from the GLib development tools, usually already installed with GNOME).

Clone the repository and install the extension from your checkout:

```bash
git clone <this repository>
cd <checkout folder>
./install.sh
```

`install.sh` copies `extension/` into `~/.local/share/gnome-shell/extensions/sticky-notes-ubuntu@psbhanu/`, compiles the settings schema there, and enables the extension. The first time, log out and back in so GNOME Shell picks it up.

### Edit, reload, repeat

GNOME Shell on Wayland cannot reload an extension's JavaScript in a running session. After each change, run `./install.sh` again and then either:

- log out and back in, or
- test in a nested Shell so your own session is untouched:

  ```bash
  dbus-run-session gnome-shell --devkit --wayland
  ```

  The nested Shell loads the extension from the same install folder. Notes created there are written to the same `notes.json`, so back it up first if you care about your own notes.

### Logs and settings

Watch Shell output, including errors and `console.log` calls from the extension:

```bash
journalctl -f -o cat /usr/bin/gnome-shell
```

Open the settings window directly:

```bash
gnome-extensions prefs sticky-notes-ubuntu@psbhanu
```

If you add or rename a key in `extension/schemas/org.gnome.shell.extensions.sticky-notes-ubuntu.gschema.xml`, `install.sh` recompiles the schema. Do not commit `gschemas.compiled`.

### Supporting several GNOME versions

All code lives in `extension/` as ES modules (GNOME 45 and later).

- **Version differences** are in `extension/compat.js`. Each one is detected by checking whether the feature exists, never by comparing version numbers. Put any new version-specific call there.
- **GNOME 42-44** use an older module format. `tools/build-legacy.py` generates it from the same source, and `install.sh` uses it automatically on those versions. Never edit the generated files.
- **`./tools/pack.sh`** builds two zips in `dist/`: `<uuid>.shell-extension.zip` for GNOME 45-51 and `<uuid>.legacy.shell-extension.zip` for GNOME 42-44. Upload both to extensions.gnome.org as versions of the same extension.

Before a release, test on each Ubuntu LTS (22.04, 24.04, 26.04), for example in virtual machines.

### Lint (optional)

[shexli](https://pypi.org/project/shexli/) checks the extension against the rules extensions.gnome.org uses. Running it before a PR catches most problems a reviewer would raise:

```bash
./tools/pack.sh
python3 -m venv .venv
. .venv/bin/activate
pip install -U shexli
shexli dist/sticky-notes-ubuntu@psbhanu.shell-extension.zip
```

Run it on both zips. Expect one note: the reviewer checks clipboard use by hand (it is declared in the description).

## Contributing

1. Fork the repository on GitHub and clone your fork.
2. Create a branch from `main` with a short descriptive name, for example `fix-note-resize`.
3. Make your change, install it with `./install.sh`, and try it in a real or nested Shell. Check the journal for errors.
4. Keep commits focused, and write commit messages that say what changed and why.
5. Push the branch to your fork and open a pull request against `main`. In the description, say what the change does, how you tested it, and include a screenshot or short recording for anything visible.

Please do not bump `version` in `extension/metadata.json` or commit anything from `dist/`; the maintainer handles releases.

If you are unsure whether a change is wanted, open an issue first to discuss it.

## Project layout

| Path | What it is |
| --- | --- |
| `extension/` | The Shell extension: `extension.js`, the notes, `prefs.js`, settings schema, icon |
| `assets/` | Icon source (SVG) and the PNG used on the extension's listing page |
| `install.sh` | Install the extension from this checkout for the current user |
| `tools/pack.sh` | Build both extension zips into `dist/` |
| `tools/build-legacy.py` | Generate the GNOME 42-44 module format from `extension/` |
