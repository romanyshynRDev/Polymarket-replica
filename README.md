**API (per the PDF):**

- [Polymarket API reference](https://docs.polymarket.com/api-reference)
- Gamma (brief example): `https://gamma-api.polymarket.com/events?closed=false`

**Context:** in prediction markets, a price in the **0–1** range ≈ implied probability. The UI reflects that via percents, progress bars, and charts.

This README includes what the submission asks for: **how to run**, **architecture**, **realtime**, **limitations** + **items from the PDF**.

---

## How to run the project

**Prerequisites:** Node.js **20+** (LTS recommended).

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

- **Commands**:
  - `npm run dev` — dev server
  - `npm run build` / `npm run start` — production build/run
  - `npm run lint` — ESLint
  - `npm run storybook` — Storybook (port **6006**)

No `.env` is required for the default flow (public Gamma + CLOB endpoints).

## Black / Dark theme

The project **supports a dark (black) theme**:

- **Automatically** via `prefers-color-scheme: dark` (see `src/app/globals.css`).
- Many components use Tailwind `dark:*` styles, so the dark theme is consistent across the UI.

---

## Tech stack (per the assignment + actual repo)

- **Next.js** (App Router), **React**, **TypeScript**
- **State**: **Jotai** (no Redux)
- **Styling**: **Tailwind CSS v4** + CSS variables (design tokens)

---

## Architecture (short)

- **Design atoms / scalable UI**:
  - **Design tokens** in `src/app/globals.css` (CSS variables for colors/surfaces/borders/shadows) + Tailwind utilities → consistent styling and easy theme scaling.
  - **Atomic UI composition** in `src/components/ui/` (molecules/organisms like cards, charts, selectors) → reusable “building blocks” across pages.
  - **Feature layer** in `src/components/features/` owns product behavior (fetching, category logic, orchestration) so UI stays presentational and scalable.
- **Hybrid rendering**:
  - **SSR/ISR snapshot** for fast first paint and shareable URLs.
  - **Client “islands”** for browser-only logic (WebSocket, polling, animations) without turning the whole page into a client component.
- **`src/app/`**: routes/pages (SSR data snapshot) + small client “islands” for browser-only logic.
- **`src/hooks/` + `src/state/`**: realtime (WS/polling) → **Jotai atoms** → targeted updates without full-tree re-renders.
- **Caching**: category events are cached inside `EventsContainer` to avoid refetching on repeated tab switches.

---

## Real-time (Live price updates)

**PDF requirement:** live updates without page refresh and without re-rendering the entire component tree.

- **WS (primary)**: CLOB `wss://ws-subscriptions-clob.polymarket.com/ws/market` (`useLiveClobSocket`) → updates prices into atoms.
- **Polling (fallback)**: `useLivePricePolling` → when WS is inactive.
- **Optimizations**: for **closed** events WS/polling are skipped; EMA smoothing reduces UI flicker.

---

## Implemented features (mapped to the PDF)

- **(1) Main page — events grid**: `/` (featured + grid)
- **(2) Category navigation**: `Crypto / Sports / Politics` in the top nav + filtering
- **(3) Event detail**: `/event/[slug]` (outcomes, prices/probabilities, probability bars, **price chart**)
- **(4) Realtime**: WS + polling fallback, no page refresh
- **(5) UI/UX**:
  - Polymarket-style components + loading states
  - **Price-change micro-animations** (live pulse/markers + subtle transitions on updates)
  - **Multiple card layouts: 3 variants** — `binary`, `versus`, `multi-outcome`
- **(6) Performance**: Jotai atomic slices + category cache

---

## Bonus (extra credit)

- **Dedicated Crypto page**: **done** — `/crypto/...` (sidebar, segments, search, “Show more markets”).
- **Dedicated Sports page**: **not done** as a separate hub (Sports exists as a category in the nav/filter).

---

## Limitations

- **No auth / wallet / real trading** — this is a frontend replica. CTAs like Sign up / “Show more markets” point to Polymarket or show a lightweight register prompt.
- **External API dependency** — Gamma/CLOB schemas may change or be unavailable, resulting in empty states/errors.
- **Some content** (news/comments) is demo UI without a full backend.

---

## Evaluation criteria mapping (from the PDF)

| Criterion | How the repo addresses it |
| --------- | --------------------------- |
| **UI/UX quality** (most important) | Layout, typography, and components modeled on Polymarket patterns. |
| **Realtime implementation** | Production CLOB WebSocket + polling fallback + closed-event guard. |
| **Code clarity & performance awareness** | Feature vs UI split, documented hooks, atomic Jotai updates. |

**Note (brief):** AI tooling permitted; focus on accurate UX replication — avoid scope creep beyond the assignment.
