# Reader Typography, Alignment & Quick-Controls Design Spec

This document defines a three-PR sequence to improve Gurbani legibility, reading ergonomics, and quick display controls across `ReaderScreen` and `PothiReaderScreen` while staying 100% aligned with Sundar Gutka's existing design system (`src/theme/palette.js`, `src/theme/semanticColors.js`, `src/theme/reader/bases/appBase.js`).

## Design Principles
1. **Sacred Script First:** Gurbani pangtis must carry the strongest visual weight and contrast; transliteration and translations are companion layers that should never compete with or blur into the primary verse.
2. **Gurmukhi *Laga Matra* Clearance:** Stacked upper (*Sihari, Bihari, Tippi, Bindi, Hora, Kanaura*) and lower (*Aunkar, Dulaunkar, Pairin*) diacritics require generous line-height (`>= 1.6`) and `text-rendering: optimizeLegibility` to avoid vertical crowding or clipping.
3. **Zero Breaking Changes:** All defaults preserve existing user layouts (`textAlignment: "LEFT"`), older `redux-persist` stores migrate safely without a schema wipe, and all reader CSS uses semantic `:root` variables so custom reader color themes remain fully compatible.
4. **Brand Consistency:** Reuse existing Sundar Gutka tokens (`primary #113979`, dark `controlAccent #3B82F6`, `surface`, `border`, `textPrimary`, `textSecondary`) and shared UI primitives (`ListItemComponent`, `BottomSheetComponent`, `SelectSheet`, `Sheet`).

## Three-PR Execution Roadmap

### PR 1 — Configurable Text Alignment (`#408`)
- **Scope:** Add persisted `textAlignment` (`LEFT` default | `CENTER` | `RIGHT`) in Redux, `syncModel.js`, Settings (`Display Options`), `ReaderScreen`, and `PothiReaderScreen`.
- **Alignment Rules:**
  - Body lines (`header === 0`): follow `textAlignment` (`left`, `center`, `right`) across Padched, Larivaar, Larivaar Assist, Paragraph mode (`.pline`), transliteration, and translations.
  - Bani headings (`header === 1` and `header === 2`): remain `center` to preserve traditional Gutka layout.
  - Unset / invalid / legacy persisted values safely fall back to `LEFT`.

### PR 2 — Editorial Reader Hierarchy & Translation Separation
- **Problem:** When translations (English, Punjabi, Spanish) and/or transliteration are enabled, `translation` currently uses `c.textPrimary` (identical brightness to Gurbani) with uniform `0.2em` padding, making pangtis and meanings visually merge.
- **Typography & Spacing Matrix (CSS-variable driven, compatible with custom reader palettes):**

| Layer | Selector | Relative Scale | Line Height | Color / Emphasis | Block Separation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Gurbani Verse** | `[data-type="gurmukhi"]` | `1.00×` (`--fs`) | `1.62` | `var(--gurbani)` | `margin-top: 0.7em` after a translation/transliteration block |
| **Transliteration** | `[data-type="transliteration"]` | `0.84×` | `1.45` | `var(--transliteration)`, `opacity: 0.85` | `margin-top: 0.15em` |
| **English / Latin Translation** | `.translation[data-type="translation"]` | `0.86×` | `1.50` | `var(--teeka)` (muted secondary), `font-style: italic` | Subtle `2px` left accent border when left-aligned; clean vertical breathing room when centered |
| **Punjabi Translation** | `.gurmukhi[data-type="translation"]` | `0.88×` | `1.58` | `var(--teeka)`, upright | Matches English block grouping without clipping Gurmukhi matras |

### PR 3 — In-Reader Quick Display Controls Sheet (`Aa`)
- **Scope:** Add a compact `Aa` trigger in the `ReaderScreen` header opening the existing shared `Sheet` (`src/common/components/ui/Sheet.jsx`).
- **Controls:** Font Size (`A-` / current size / `A+`), Text Alignment (`Left` / `Center` / `Right`), Translations, Transliteration, Larivaar, and Paragraph Mode—all dispatching existing Redux actions without losing scroll position.

## Verification Standard Across All 3 PRs
- **ESLint:** `yarn lint` passes with 0 errors and 0 new warnings.
- **Combinatorial Jest Matrix:** `loadHTML()` tested across alignment × Larivaar × Paragraph × translations × transliteration × header levels (`0, 1, 2, 6`).
- **Persistence & Sync:** Redux missing-key fallback and `syncModel.js` round-trip covered by Jest.
- **Device QA:** Verified on Android device/emulator across Light/Dark themes and full app restart.

