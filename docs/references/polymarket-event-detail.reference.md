## Polymarket Event Detail reference (DOM + class hints)

- **URL**: `https://polymarket.com/event/who-will-be-confirmed-as-fed-chair`
- **Purpose**: fast lookup for layout/styling targets when implementing our Milestone 6 Event Detail page.
- **Note**: this is intentionally **not** a full DOM dump (too large + noisy). Use the page URL for deeper inspection.

### Primary layout containers (high-signal)

- `main#__pm_main`
- `div#__pm_layout`
- `div#event-detail-container`
  - **Desktop width** uses CSS var:
    - `style="--event-detail-width: calc(100vw - 24px - 24px - 340px - 24px);"`
    - class includes: `lg:w-(--event-detail-width) lg:max-w-[938px]`
- Sticky header inside event detail:
  - `sticky top-[116px] ... bg-background`
- Chart:
  - `div#group-chart-container`
  - chart height var: `--chart-height: 240px` (also saw `288px` in wrapper)
- Outcomes list (accordion rows):
  - rows separated by `border-t border-border`
  - each row contains:
    - outcome name (left)
    - big percentage (center, `text-[28px]`)
    - Buy Yes / Buy No buttons (right)
- Tabs:
  - rules/context `button#tab-rules`, `button#tab-context`
  - panels `div#panel-rules`, `div#panel-context`
- Comments:
  - `div#comments`, `div#commentsInner`
- Right trade widget (desktop):
  - `div#trade-widget` (sticky, scroll container)
  - trade card width is `340px` (matches the `--event-detail-width` calc)

### Class tokens worth mirroring (Tailwind-ish naming)

- Surfaces:
  - `bg-background`, `bg-surface-1`, `bg-surface`
  - `border-border`, `text-text`, `text-text-primary`, `text-text-secondary`, `text-text-tertiary`
- Buttons:
  - primary: `bg-button-primary-bg text-button-primary-text hover:bg-button-primary-bg-hover`
  - ghost: `bg-button-ghost-bg hover:bg-button-ghost-bg-hover`
  - green/red buy buttons:
    - `bg-green-600 ... text-white` (Yes selected)
    - `bg-red-500/9 ... text-red-500` (No)
- Typography:
  - headings: `text-heading-2xl`, `text-heading-lg`
  - body: `text-body-base`, `text-body-sm`
- Responsive patterns:
  - `max-lg:*`, `not-lg:*`, `lg:*`
  - `no-scrollbar`

### Local snapshot source (text-only)

We have a saved text snapshot in:
- `uploads/who-will-be-confirmed-as-fed-chair-0.md`

