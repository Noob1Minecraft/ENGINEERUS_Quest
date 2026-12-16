# Engineerus Quest — P0 visual foundation

Reference: approved Linear × Brilliant Concept v1.1. Baseline: `27a0c2a9d690566a12c11548e66b1cf6d8604449`.

## Activation

Run only the local Vite frontend with the prepared portable Node (no Express/backend):

```powershell
& 'C:\Users\danii\.codex\toolchains\engineerus-node-24.18.0-npm-11.16.0\node-v24.18.0-win-x64\node.exe' .\node_modules\vite\bin\vite.js --host 127.0.0.1 --port 5202 --strictPort
```

Open `http://127.0.0.1:5202/p0-preview.html`. Optional initial state: `?lang=kk&theme=dark`; only `ru/kk/en` and `light/dark` are accepted. Unknown values fall back to RU/light. Controls change local preview state. Nothing is stored in an account or browser storage.

The default `/` entry remains the existing application. P0 is not imported by `src/main.tsx`, `App.tsx` or legacy CSS. The only edit in `src/index.css` is four Tailwind source exclusions for the new P0 source, entry, tests and documentation; no existing declarations or selectors change. This prevents incidental words in the catalog from generating production utilities. Vite's existing production build only builds `index.html`; the preview is development-only. Do not add this HTML entry to production inputs without a separate decision. Fonts are public static assets, but the default entry does not request them.

## Token contract

Consumers must opt in with `[data-eq-v11][data-theme="light|dark"]` and explicitly import the styles in their isolated entry. All variables use `--eq-v11-*`; legacy `--color-*` variables are unchanged. No global resets, theme attribute on the application document, or shared-component replacements are introduced. The only body rule targets the unique class in `p0-preview.html`.

| Semantic token suffix | Light | Dark |
|---|---|---|
| canvas | #F7F9FC | #111A27 |
| surface | #FFFFFF | #192435 |
| subtle | #F7F9FC | #1E2C40 |
| text | #202C3D | #E8EEF7 |
| muted | #58677B | #ACBBD0 |
| accent | #245BDB | #8CB3FF |
| accent-hover | #184ABF | #A6C4FF |
| on-accent | #FFFFFF | #14213A |
| selected | #E9F0FF | #263E64 |
| border | #DCE2EB | #34445A |
| control-border | #7A899D | #75869F |
| focus | #245BDB | #9CBDFF |
| success | #287348 | #8FD6A9 |
| danger | #B3333D | #FFADB4 |
| sidebar | #F6F8FB | #131E2D |

`border` is a subtle separator. Interactive outlines use `control-border`; do not substitute the separator for an accessible control boundary. Disabled controls use the theme's subtle background and muted text, without opacity. Hover uses `accent-hover`; pressed states add an inset border; selection uses both color and ARIA state. Error feedback includes text and `aria-describedby`/`aria-invalid`, not color alone. Loading examples are explicitly marked, not connected to requests.

Spacing: 4, 8, 12, 16, 20, 24, 32, 40 px. Border width: 1 px. Radii: 7 px controls, 10 px panels. Focus: 3 px outline + 3 px offset. Control target minimum: 44 px; checkbox label is the touch target.

Typography: uniquely named `EQV11 Sans`, copied Noto Sans 400/600 from the approved prototype under the included SIL OFL. No font package or external font request. Caption 13 px, label 14 px, body/input 16 px, section 18 px, title 28 px (24 px on narrow preview). Line height 1.6. Numerical samples use tabular numerals and international SI symbols. Automated cmap checks cover every localized preview string and Kazakh-specific letters in both font weights.

Branding uses the existing `BrandLogo` component and unchanged `/brand/engineerus-logo-transparent.png`. A white logo plate preserves the official asset in either theme; the image is not filtered or redrawn.

## Boundaries and checks

This is a component/token preview, not Dashboard, navigation or Engineering Workspace implementation. It has no App/AuthProvider/API/analytics imports and no persistence. Future integration is separate P1/P2 work.

`tests/design-foundation-v11.test.ts` checks production-entry isolation, preview imports, selector scope, six localized/theme SSR states, glyph coverage, approved font hashes and selected WCAG AA contrast pairs. These tests do not constitute a full WCAG or physical-device certification.

Use portable Node v24.18.0/npm 11.16.0 for typecheck/build and the safe ordinary test suite. Keep the accepted existing title assertion exception unchanged. Runtime evidence and logs are outside tracked source; the baseline validation directory is ignored.

## Deferred owner requirement: website footer

Recorded 2026-12-13. Documentation only in P0; no website footer change is authorized in this phase. Apply during a separately authorized shared-shell/footer implementation phase.

Preserve the existing footer structure and these contents:

- © 2026 Engineerus Quest
- AI Learning Platform for Kazakhstan Engineering Students
- Satbayev University • Nazarbayev University • AUES • KazNU • ENU • KBTU
- Founded by: @Noob1Minecraft

The redesigned footer must omit `Created with support from tg: @Rixxman`, subject to any binding attribution obligation identified before that edit. Keep it readable, responsive and consistent with the approved light/navy-graphite themes. Do not change unrelated footer content or functionality.

Repository evidence: `docs/attribution-removal-permission.md` records founder-reported permission and explicitly states that the developer's original permission message and external agreements were not independently verified. It reports no separate repository license/notice requiring this particular credit. This is evidence context, not a new license or an independent legal conclusion. If a license or attribution agreement requiring the credit is supplied or discovered before implementation, report it to the owner before removing it. Preserve unrelated dependency/font license notices, including the Noto Sans OFL.
