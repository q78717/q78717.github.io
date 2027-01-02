# q78717.github.io: Claude Notes

Goals and features: README.md (its Structure section maps every file). No build: plain HTML, CSS and JS on GitHub Pages.

## Commands
- Tests: `node --test tests/` (rv-plot.js helpers).

## Rules
- All styling lives in `assets/`; pages carry no inline styles.
- `assets/theme.css`, `theme.js`, `explorer.js` and `rv-plot.js` are shared by wip-research, q-notes, q-web and the sites. Keep changes backward compatible and namespaced (`.rv-doc`, `.rv-explorer`); test locally by serving this repo on port 8766 and building wip-research with `RV_THEME_BASE=http://127.0.0.1:8766/assets ./run.sh build`.
- Look and palette: the brand rules in `~/.claude/rules/brand.md`.
- Every published page must work at about 390px wide.
