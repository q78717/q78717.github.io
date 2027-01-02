# q78717.github.io

GitHub Pages hub for `q78717`, showcasing open-source display typefaces (**Rondel**, **Fjellrune**, **Orvekt**, **Arclight**) and the app product pages (**MD Folio**, **Bookmarks Grid**).

## Goals
- One public home for the typefaces and apps: specimens, product pages, privacy policies and support.
- Host the shared rv theme (`assets/theme.css`, `theme.js`, `explorer.js`) that every rv site uses.

## Features
- Typeface specimen pages: Rondel, Fjellrune, Orvekt, Arclight.
- Product, privacy and support pages: MD Folio, Bookmarks Grid, Timers; privacy and support for Goals and FDK.
- The shared theme: light/dark tokens, theme toggle, `rv.` badge, document pages, explorer, opt-in brand look, clean charts (`rv-plot.js`).
- Brand reference page (`brand.html`, unlisted): colors, type, logo, buttons, panels, tabs, doodles and voice.

## Status
Live on GitHub Pages (2026-12-20). Open items: `todos.md`, section "q78717.github.io".

## Structure

- `index.html`: Main typeface showcase hub.
- `arclight.html`, `fjellrune.html`, `rondel.html`, `orvekt.html`: Individual typeface specimen/landing pages; `vektra.html` redirects to `orvekt.html` (Vektra was renamed 2026-12-31).
- `md-folio/`, `bookmarks-grid/`, `timers/`: App product, privacy and support pages (`md-folio/assets/`: card screenshots and the share image).
- `goals/`, `fdk/`: Privacy and support pages (no product page yet).
- `coming-soon.html`: Previous placeholder page.
- `brand.html`: Brand reference (unlisted, `noindex`): every brand element live, with light/dark and Hand-Drawn/Simple toggles.
- `assets/`: All styling lives here; pages carry no inline styles.
  - `theme.css` + `theme.js`: the shared rv theme and the one common stylesheet for all rv projects: colour tokens (light/dark), theme toggle, `rv.` badge, document pages (`.rv-doc`) and the three-pane explorer (`.rv-explorer`). Other rv apps (q-web, wip-research, q-notes) link them straight from `https://q78717.github.io/assets/`. Enhance these files rather than copying styles into other repos; keep them backward compatible.
  - `explorer.js`: the explorer (file tree · contents · tabbed viewer; Files and Contents collapse to a rail, kept in localStorage `rv-explorer-panes`), fed by `window.RV_EXPLORER`. Used by the wip-research and q-notes index pages and q-web Notes.
  - Brand look (opt-in, as on rvonai.com): put `.rv-brand` on a container for Virgil headings, `.rv-hand` on a date, button or label, and `.rv-sketch` on a panel for a hand-drawn frame. Frames need `<script src="https://q78717.github.io/assets/sketch.js"></script>` in the `<head>`; it loads `rough.js` itself and only when a page has a `.rv-sketch`. A `[data-look-toggle]` button switches between Hand-Drawn and Simple. Call `rvSketch.refresh()` after adding panels.
  - `rv-plot.js`: clean charts in the house style (no library): `rvPlot.line`, `multiples`, `spark`, `reading`, `csvLink`; styled by theme.css `.rv-plot`, `.rv-multiples`, `.rv-spark`. Load `https://q78717.github.io/assets/rv-plot.js`; usage and options are in its header comment; live sample on `brand.html#charts`.
  - `site.css` / `site.js`: site layout (reset, fixed header, nav, specimen frames) and specimen theme sync.
  - `home.css`, `product.css`, `coming-soon.css`: page-specific styles.
  - `brand.css` / `brand.js`: brand reference layout and its sample Rough.js doodles (copied from the AI Odyssey page source).
  - `fonts/`: self-hosted `.woff2` webfonts and OFL texts.
- `tests/`: `node --test tests/` checks rv-plot.js's helpers (ticks, dates, number format, label spacing).
- `.nojekyll`: Disables Jekyll processing on GitHub Pages.
