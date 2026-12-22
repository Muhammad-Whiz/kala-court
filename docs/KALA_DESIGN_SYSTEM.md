# KALA COURT: DESIGN SYSTEM

The visual identity combines premium editorial typography with an engineering-grade application surface. Every screen uses the same tokens.

## Colour tokens (official, do not substitute)

| Token | Name | Hex | Usage |
|---|---|---|---|
| `bg-canvas` | Alabaster White | `#F9F8F6` | Main page background |
| `bg-surface` | Warm Linen | `#F0EDE6` | Bento cards, sidebars, inputs, table headers |
| `bg-elevated` | Pure Crisp | `#FFFFFF` | Modals, active cards, floating menus |
| `ink` | Deep Obsidian | `#0C0D0F` | Headlines and primary text |
| `ink-secondary` | Graphite Slate | `#5A5D65` | Subtitles, metadata, timestamps |
| `border-hairline` | Vellum Line | `#DFDCD2` | Dividers and structural borders |
| `gold` | Sovereign Brass | `#9E7B3C` | Primary actions, active indicators |
| `gold-bright` | Liquid Gold | `#C8A45D` | Gold highlights on dark surfaces |
| `verified` | Emerald Seal | `#1E6B4B` | Verified statuses |
| `pending` | Amber Docket | `#B4691E` | Pending statuses |

Supporting: tertiary ink `#8A8D94`, strong border `#C7C3B7`, gold hover `#82632C`, gold tint `rgba(158,123,60,0.08)`, dark canvas `#0C0D0F`, dark surface `#16181D`, dark border `rgba(255,255,255,0.12)`, frosted glass `rgba(249,248,246,0.82)`.

Dark mode remaps the same tokens onto warm dark surfaces (no blue or purple).

## Typography

- **Display:** Instrument Serif (self-hosted woff2). Hero `clamp(2.75rem, 5vw, 4.75rem)`, weight 400, line-height 1.04, letter-spacing -0.03em. Section headings `clamp(2rem, 3.5vw, 3rem)`.
- **Application:** Inter (self-hosted variable). Body 16px, line-height 1.6, max width 62ch.
- **Eyebrow labels:** 11px, weight 600, uppercase, 0.14em tracking, Sovereign Brass.
- **Tabular numerals:** case references, IDs, dates, amounts and schedules always use `.tnum`.

## Five signature rules

1. **Floating frosted header.** 64px sticky navigation, 20px backdrop blur, 1px Vellum bottom border, wordmark left, four links, one primary CTA right.
2. **Hero contrast.** Alabaster hero with the editorial line "Justice, with clarity.", followed by a large rounded Deep Obsidian portal with Liquid Gold accents.
3. **No heavy shadows.** Separation comes from elevated white surfaces, Warm Linen panels, 1px hairlines and whitespace. Only two shadow tokens exist: card and pop.
4. **Gold restraint.** Sovereign Brass is reserved for eyebrows, active indicators, small highlights, seals, selected navigation and hover states. Never whole paragraphs.
5. **Micro-interactions.** `transition: all 0.35s cubic-bezier(0.22, 1, 0.36, 1)` with `translateY(-2px)` hover lift. Reduced-motion preferences are respected globally.

## Component vocabulary

- `.kc-card` elevated card, `.kc-panel` surface panel, `.kc-dark-panel` obsidian portal.
- `.eyebrow`, `.kc-hero-heading`, `.kc-section-heading`, `.tnum`, `.kc-container`.
- `StatusBadge` renders every workflow status with tinted borders (emerald, amber, crimson, neutral).
- `EmptyState` for zero-data screens; every empty state states the reason and the next action.
- Radii: inputs and buttons 12px, cards 16px, panels 24px, pills 9999px.
