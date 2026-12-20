# q78717.github.io

GitHub Pages hub for `q78717`, showcasing open-source display typefaces (**Rondel**, **Fjellrune**, **Vektra**, **Arclight**) and the app product pages (**MD Folio**, **Bookmarks Grid**).

## Structure

- `index.html`: Main typeface showcase hub.
- `arclight.html`, `fjellrune.html`, `rondel.html`, `vektra.html`: Individual typeface specimen/landing pages.
- `md-folio/`, `bookmarks-grid/`, `timers/`: App product, privacy and support pages.
- `goals/`, `fdk/`: Privacy and support pages (no product page yet).
- `coming-soon.html`: Previous placeholder page.
- `assets/`: All styling lives here; pages carry no inline styles.
  - `theme.css` + `theme.js`: the shared rv theme and the one common stylesheet for all rv projects: colour tokens (light/dark), theme toggle, `rv.` badge, document pages (`.rv-doc`) and the three-pane explorer (`.rv-explorer`). Other rv apps (q-web, q-research, q-notes) link them straight from `https://q78717.github.io/assets/`. Enhance these files rather than copying styles into other repos; keep them backward compatible.
  - `explorer.js`: the explorer (file tree · contents · tabbed viewer), fed by `window.RV_EXPLORER`. Used by the q-research and q-notes index pages.
  - `site.css` / `site.js`: site layout (reset, fixed header, nav, specimen frames) and specimen theme sync.
  - `home.css`, `product.css`, `coming-soon.css`: page-specific styles.
  - `fonts/`: self-hosted `.woff2` webfonts and OFL texts.
- `.nojekyll`: Disables Jekyll processing on GitHub Pages.
