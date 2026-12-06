# Design

Two visual worlds share this codebase and never mix.

## Guest pages: "Dworek"

Manor at dusk: forest green `#1a463d`, night `#0d2420`, cream `#f3ead6`, gold `#d8b462`, Cormorant Garamond display over Geist. Tokens: `--color-dwor-*` in `src/app/globals.css`.

## Admin panel: "Palmiarnia" (palm house)

An independent work tool (Operate mode). One teal-emerald glass green held in hairline iron frames.

- **Colour strategy:** restrained. Glass-tinted cool neutrals (OKLCH hue ~185) plus one primary green (hue 178). Colour means action, selection or state, nothing else.
- **Primary:** `#006c5b` (`--glass-600`) in light mode, `#79d1be` (`--glass-300`) in dark mode.
- **Surfaces:** light canvas `#ebf2f1`, white panes and sidebar; dark canvas `#0b1110`, panes one step lighter, sidebar one step darker.
- **Frames, not shadows:** borders are deliberately visible (`--border`); form-field outlines (`--input`) clear 3:1 against panes and canvas.
- **Square corners:** `--radius: 0` inside the admin shell, so every shadcn radius token resolves to 0.
- **Active navigation:** glass-tint fill plus a 1px teal frame (not colour-only, no side bar).
- **Status:** success is its own green (hue 150), warning amber, destructive red; each has `-soft` and `-border` variants, all text AA on its soft background.
- **Browser surfaces:** selection, caret, `accent-color` and scrollbar follow the palette.
- **Theme switch:** light / dark / system via the `admin_theme` cookie; `ADMIN_THEME_COLOR` in `src/lib/admin-theme.ts` matches the canvases.

Contrast (WCAG): body text ~15.5:1, muted text ≥ 5.3:1, primary button text 6.1:1 (light) / 9.9:1 (dark).

Tokens: the `:root:has([data-admin-shell])` block in `src/app/globals.css`. Direction contract: `.impeccable/surfaces/`.
