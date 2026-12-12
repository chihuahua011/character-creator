# Character Vault

A desktop app for writing character sheets for AI chatbots and roleplay. Each
character has a personality sheet, a context sheet and one or more first
messages, and everything is saved as plain, human-readable files that you can
open, back up or put under Git.

It is built primarily for Linux and ships as an AppImage (see
[Download](#download)). It is also a
learning project: the code is written to be read, with descriptive names and
comments throughout.

## Features

### Available now

- **Characters folder:** choose where your characters are saved. The app
  checks that the folder exists and is writable, and remembers your choice.
- **Character library:** create, rename, duplicate and delete characters.
- **Personality sheet:** Appearance, Backstory, Traits, Speech style,
  Likes/Dislikes, Goals, Relationships and Sexual preferences.
- **Context sheet:** Context, Setting, Engagement and System rules.
- **Custom fields:** add your own fields to either sheet, rename them and
  remove them.
- **First messages (greetings):** write several roleplay starters per
  character with a markdown editor and a live preview, and mark one as the
  default.
- **Tags and search:** tag characters, search by name, tags or any text inside
  a character, and filter the list by one or more tags.
- **Avatar images:** give each character a picture. Large images are shrunk
  automatically and stored in the character's own folder.
- **Avatar crop:** choose which part of the picture the round avatar shows, so
  a tall portrait does not lose its face. Drag the picture and zoom; the crop
  window opens by itself whenever you change the image, or later with "Crop".
  Only three numbers are saved, so the picture itself is never cut and the
  crop can be changed again at any time.
- **Export tab:** see the Personality sheet, the Context sheet and every first
  message as ready-to-copy text. Choose plain text (a `[Header]` per field) or
  JSON, copy each part on its own or everything at once. Empty fields are left
  out, and greetings are copied as the raw markdown you typed.
- **Renamable fields:** click the name of any field, built-in or custom, to rename
  it. The new name is saved in the character's file and used in the export.
- **Reorderable fields:** move the fields of the Personality and Context sheets
  by dragging a field's handle or with its up and down buttons. The new order is
  saved with the character and the Export tab follows it.
- **Settings page:** nothing changes until you press "Save settings". Choose
  between automatic saving (with an adjustable delay) and manual saving with a
  Save button, Save all and Ctrl+S. Characters with unsaved changes get a dot in
  the list. Also: ask before deleting, the format the Export tab opens with, and
  the order of the character list, and the fields new characters start with
  (rename, reorder, remove or add fields, with a reset to the built-in ones).
  Settings are stored in a readable `settings.json`, by default in your characters folder, or in another folder
  you pick.
- **Token estimates:** every field, every sheet and every greeting shows an
  approximate token count, and the Export tab shows the size of the text that
  is copied. These are estimates, since every chatbot counts differently.
- **Closing safely:** with autosave on, edits still waiting are written when
  you close the window. With autosave off, closing with unsaved changes asks
  whether to save, discard or stay.
- **Readable errors:** problems show in a red box with a plain explanation of
  the likely cause and the technical details underneath. Dismiss them, or they
  go away by themselves once the same action works again.
- **Keyboard shortcuts:** Ctrl+N new character, Ctrl+, open or close the
  settings, Ctrl+S save the open character and Ctrl+Shift+S save every
  character with unsaved changes (the two save shortcuts are for manual saving).
- **Autosave:** edits are written to disk a moment after you stop typing.
- **Dark mode** interface.

### Planned

| Phase | What |
|-------|------|
| Later | Export to files, version history (snapshots with restore), import of existing character cards |

## Download

Download the `.AppImage` file from the
[Releases page](https://github.com/chihuahua011/character-creator/releases),
make it executable and run it:

```bash
chmod +x Character*.AppImage
./Character*.AppImage
```

If it does not start, your system may need FUSE 2 (on Ubuntu 22.04 and newer:
`sudo apt install libfuse2`).

## How characters are stored

Each character lives in its own folder inside the characters folder you choose:

```
my-characters/
  aria-the-bard/
    character.json
    avatar-1765000000000.webp
```

`character.json` is plain indented JSON. Each sheet is a list of fields, which
is also how custom fields work:

```json
{
  "schemaVersion": 1,
  "name": "Aria the Bard",
  "personalityFields": [
    { "key": "appearance", "label": "Appearance", "value": "...", "isCustom": false },
    { "key": "custom-1f3a...", "label": "Fears", "value": "Spiders", "isCustom": true }
  ],
  "contextFields": [
    { "key": "setting", "label": "Setting", "value": "...", "isCustom": false }
  ],
  "greetings": [
    { "id": "...", "title": "Library meeting", "text": "*She looks up.*", "isDefault": true }
  ],
  "tags": ["fantasy", "bard"],
  "avatarFileName": "avatar-1765000000000.webp",
  "avatarCrop": { "zoom": 1.5, "focusX": 0.5, "focusY": 0.1 },
  "createdAt": "2026-12-09T14:30:00.000Z",
  "updatedAt": "2026-12-09T14:35:12.000Z"
}
```

Settings are kept in `settings.json`, next to the character folders by default:

```json
{
  "schemaVersion": 1,
  "isAutosaveEnabled": true,
  "autosaveDelaySeconds": 0.5,
  "confirmBeforeDeleting": true,
  "defaultExportFormat": "plain-text",
  "characterSortOrder": "name",
  "defaultPersonalityFields": [
    { "key": "appearance", "label": "Appearance", "isCustom": false }
  ],
  "defaultContextFields": [
    { "key": "setting", "label": "Setting", "isCustom": false }
  ]
}
```

(The two field lists hold all the fields new characters start with; only one of
each is shown here.)

The app has to know where this file is before it can read it, so that one thing
(a folder chosen just for settings) is remembered by the app itself. Values that
are missing or wrong in a hand-edited file fall back to their defaults.

The folder name is created from the character's name and follows it when you
rename the character (after you finish editing the name). If two characters
share a name, the second folder gets a number (`aria-the-bard-2`).

## Tech stack

- [Tauri](https://tauri.app/) v2: the desktop shell. The Rust side is
  deliberately small and only checks the folder and reads, writes and deletes
  character files.
- [React](https://react.dev/) 19 and TypeScript: the interface.
- [Sass](https://sass-lang.com/): styling.
- [Vite](https://vite.dev/): the frontend build tool.
- [image](https://crates.io/crates/image) (Rust): reads and shrinks avatar images.
- [dnd-kit](https://dndkit.com/): drag-and-drop for reordering fields.
- [react-markdown](https://github.com/remarkjs/react-markdown): markdown
  preview for first messages. Raw HTML in the text is ignored.

## Project structure

```
src/
  components/   the screen pieces (character list, editors, preview...)
  hooks/        useCharacters (the character list, autosave and manual saving),
                useSavedSettings, useAvatarImageUrl
  contexts/     the settings, readable from any component
  services/     code that talks to Rust, dialogs and saved settings
  data/         builds new characters with their default fields
  types/        the shape of a character and other data
  utils/        small helpers: folder names, search and tag filtering
  styles/       Sass variables and global styles
.github/
  workflows/    release.yml, which builds the AppImage into a draft release
src-tauri/
  src/lib.rs    the Rust commands: check folder, load, save, rename and delete
                characters, import, read, copy and remove avatar images, and
                read and write the settings file
```

## Development

### Prerequisites

- Node.js 20 or newer
- Rust (via [rustup](https://rustup.rs/))
- The Tauri system libraries for your distribution. On Debian/Ubuntu:

  ```bash
  sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file \
    libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
  ```

  For other distributions see the
  [Tauri prerequisites](https://tauri.app/start/prerequisites/).

### Run in development

```bash
npm install
npm run tauri dev
```

The first run compiles a lot of Rust and takes a few minutes. After that it
starts quickly.

### Build the AppImage

```bash
npm run tauri build
```

The AppImage is created in `src-tauri/target/release/bundle/appimage/`. If the
build fails with a "strip" error, retry with:

```bash
NO_STRIP=true npm run tauri build
```

## Versioning

The app follows [Semantic Versioning](https://semver.org/): `MAJOR.MINOR.PATCH`.
While it is below 1.0.0, a new minor version (`0.4.0`) marks a finished
feature phase and a patch version (`0.3.1`) is a fix.

The version number is written in one place, `package.json`.
`src-tauri/tauri.conf.json` reads it from there, and the app shows it at the
bottom of the sidebar. To release a new version:

```bash
npm version minor --no-git-tag-version   # or "patch", or an exact number like 0.4.0
```

Then:

1. Set the same `version` in `src-tauri/Cargo.toml`.
2. Commit, tag and push:

```bash
git commit -am "release: v0.4.0"
git tag v0.4.0
git push origin dev --tags
```

## Releases

Releases are built by GitHub Actions (`.github/workflows/release.yml`). Merge
`dev` into `main` and push `main`. If the version in `package.json` has no
release yet, the workflow builds the AppImage on Ubuntu 22.04 and creates a
**draft** release called `vX.Y.Z` with the file attached. A push to `main`
that does not change the version builds nothing.

Open the draft under Releases, check the notes and the file, and press
**Publish release**. The Actions tab also has a "Run workflow" button that
builds the current version again even when a release exists, which is useful
when a build failed halfway.
