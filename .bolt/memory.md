# Project memory

## Product intent & audience

- BgTool: AI-powered background remover web app.
- Target: general users needing quick transparent-image cutouts (creators, e-commerce, marketers).
- Core flow: upload image → AI removes background → before/after preview → download transparent PNG.
- Positioned as free to use; no paid plans, upgrades, or payment-related messaging.

## Brand personality & voice

- Modern, clean, tool-focused; straightforward and efficient.
- Name "BgTool" used in branded interface.
- Free-only messaging; single clear "Start creating" call-to-action.

## Visual design & UX direction

- Stack: React + Vite + Tailwind CSS.
- Drag-and-drop upload workspace.
- Real-time before-and-after preview flow.
- Responsive layout; branded UI shell.
- Output: transparent PNG downloads.
- Pricing area simplified to a single free message with one CTA — no tiered plan cards.
- FAQ excludes payment/plan references; kept general usage-focused.

## Decisions, constraints & rationale

- Vite + React chosen for fast dev/build; Tailwind for utility-first styling.
- Verified clean build; preview-ready state maintained.
- Paid pricing cards, upgrade messaging, and related unused data blocks removed; product is fully free-positioned.
- No authoritative `.bolt/prompt` present yet — explicit global instructions may emerge later.

## Open questions & assumptions

- AI processing method unspecified (client-side model vs. backend API).
- Supported input formats, max file size, and rate limits not yet defined.
- Branding assets (logo, exact palette/typography) inferred from title and stack; not explicitly confirmed.
- Account/auth or history features not indicated — assumed not in scope.
- Monetization intentionally removed; future revenue model (if any) undetermined.