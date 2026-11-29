# q78717.github.io

GitHub Pages hub for `q78717`, showcasing open-source display typefaces (**Rondel**, **Fjellrune**, **Vektra**, **Arclight**) and the app product pages (**MD Folio**, **Bookmarks Grid**).

## Structure

- `index.html`: Main typeface showcase hub.
- `arclight.html`, `fjellrune.html`, `rondel.html`, `vektra.html`: Individual typeface specimen/landing pages.
- `md-folio/`, `bookmarks-grid/`: App product, privacy and support pages.
- `coming-soon.html`: Previous placeholder page.
- `assets/`: All styling lives here; pages carry no inline styles.
  - `theme.css` + `theme.js`: the shared rv theme — colour tokens (light/dark), theme toggle, `rv.` badge. No layout, so other rv apps (e.g. q-web) link them straight from `https://q78717.github.io/assets/`. Keep both backward compatible.
  - `site.css` / `site.js`: site layout (reset, fixed header, nav, specimen frames) and specimen theme sync.
  - `home.css`, `product.css`, `coming-soon.css`: page-specific styles.
  - `fonts/`: self-hosted `.woff2` webfonts and OFL texts.
- `.nojekyll`: Disables Jekyll processing on GitHub Pages.
