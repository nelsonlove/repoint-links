# Repoint Links

A tiny Obsidian plugin to repoint broken (or any) wikilinks at a note.

## What it does

1. Click the **link** ribbon icon, or run the command **"Repoint a link at a note"**.
2. A window asks you to **name your link** — the text inside `[[ ]]` you want to fix (e.g. `Foo Bar`).
3. The standard **note picker** opens — **choose a note** to point it at.
4. Every `[[Foo Bar]]` across the vault is rewritten to link to the chosen note.

Aliases (`[[Foo Bar|display]]`) and subpaths (`[[Foo Bar#heading]]`) are preserved.
Matching is case-insensitive on the link text.

## Install (manual)

Build with `npm install && npm run build`, then copy `main.js`, `manifest.json`,
and `styles.css` (if present) into
`<vault>/.obsidian/plugins/repoint-links/`, and enable it in Settings → Community plugins.

## Develop

```bash
npm install
npm run dev    # watch build
```
