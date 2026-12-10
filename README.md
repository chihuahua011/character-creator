# Character Creator

A desktop app for writing character sheets for AI chatbots and roleplay. Each
character has a personality sheet, a context sheet and one or more first
messages, and everything is saved as plain, human-readable files that you can
open, back up or put under Git.

It is built primarily for Linux and ships as an AppImage. It is also a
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
- **Autosave:** edits are written to disk a moment after you stop typing.
- **Dark mode** interface.

### Planned

| Phase | What |
|-------|------|
| 4 | Tags, avatar images and search |
| 5 | Export as JSON, or as plain text with a `[Header]` per section (e.g. `[Appearance]`, `[Backstory]`), with a choice of which sections to include |
| 6 | Token counts per field and in total (an estimate, since every model counts differently) |
| 7 | Polish and release: error handling, keyboard shortcuts, app icon, release AppImage |
| Later | Version history (snapshots with restore), import of existing character cards |

## How characters are stored

Each character lives in its own folder inside the characters folder you choose:

```
my-characters/
  aria-the-bard/
    character.json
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
  "tags": [],
  "createdAt": "2026-12-09T14:30:00.000Z",
  "updatedAt": "2026-12-09T14:35:12.000Z"
}
```

The folder name is created from the character's name when the character is
first saved and does not change if you rename the character later.

## Tech stack

- [Tauri](https://tauri.app/) v2: the desktop shell. The Rust side is
  deliberately small and only checks the folder and reads, writes and deletes
  character files.
- [React](https://react.dev/) 19 and TypeScript: the interface.
- [Sass](https://sass-lang.com/): styling.
- [Vite](https://vite.dev/): the frontend build tool.
- [react-markdown](https://github.com/remarkjs/react-markdown): markdown
  preview for first messages. Raw HTML in the text is ignored.

## Project structure

```
src/
  components/   the screen pieces (character list, editors, preview...)
  hooks/        useCharacters: the character list and the autosave logic
  services/     code that talks to Rust, dialogs and saved settings
  data/         builds new characters with their default fields
  types/        the shape of a character and other data
  utils/        small helpers, such as turning a name into a folder name
  styles/       Sass variables and global styles
src-tauri/
  src/lib.rs    the Rust commands: check folder, load, save, delete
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
