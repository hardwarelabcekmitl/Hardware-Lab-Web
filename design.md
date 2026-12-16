<!-- Hallmark · design.md · studied: yes · DNA-source: image (user reference, ServiceNow HRSD hub screenshot) · locked 2026-11-23 -->
# Design: HW Lab Web

Locked design system. Future Hallmark runs read this file first; pages defer
to it. Amend intentionally. The file is the rule.

## System
- Genre: playful, soft end (round and friendly, not loud)
- Macrostructure: hub of cards on a tinted canvas (app, not a landing page)
- Theme: studied-DNA with the HW LAB logo colours
- Axes: light paper / rounded geometric sans (Prompt) / cool blue 257 with red 27
- Nav: logo tile, centred tab pills (section plus an open profile or track), round icon rail on the left with seven items; under 60rem the rail becomes a bottom dock with five labelled items (showcase and admin are reached from the home page)
- Footer: none

## Provenance
- Source: image the owner attached (ServiceNow HR Service Delivery hub, from the product video on servicenow.com), 23 Nov 2026
- Brand colours measured from the lab logo file: blue `#115AB5`, red `#B11C1C`
- Confidence: structure and rhythm come from a vision pass on the screenshot. Tokens are our own values, not ServiceNow's. Font is our pick for Thai, not the source's face.
- Approved by the owner and by lab committee members he showed it to (23 Nov 2026)

## Tokens (canonical: `app/styles/tokens.css` is the source of truth)
```css
:root {
  --color-paper:       oklch(97.2% 0.01 257);
  --color-bloom-blue:  oklch(88% 0.075 255);   /* canvas, top left */
  --color-bloom-red:   oklch(90.5% 0.06 22);   /* canvas, bottom right */
  --color-card:        oklch(99.6% 0.003 257 / 0.7);
  --color-surface:     oklch(99.6% 0.003 257);
  --color-ink:         oklch(25% 0.05 257);
  --color-neutral:     oklch(40% 0.035 257);
  --color-muted:       oklch(47% 0.03 257);
  --color-rule-2:      oklch(60% 0.03 257);    /* control borders, 3:1 */
  --color-accent:      oklch(48% 0.16 257);    /* logo blue: actions, "can teach" */
  --color-accent-ink:  oklch(98.5% 0.005 257);
  --color-want:        oklch(49% 0.183 27);    /* logo red: "wants to learn" */
  --color-focus:       oklch(52% 0.2 257);

  --font-display: var(--font-prompt), ui-sans-serif, sans-serif;  /* Prompt, loaded by next/font */
  --font-body:    var(--font-prompt), ui-sans-serif, sans-serif;

  /* 4-pt spacing scale, named: --space-3xs … --space-2xl. See tokens.css. */
  /* Type scale: 12 / 14 / 16 / 20 / 26 px. Working size is 14px.          */

  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --dur-micro: 120ms;  --dur-short: 220ms;  --dur-long: 420ms;

  --radius-card: 24px;  --radius-inner: 14px;  --radius-pill: 999px;
  --control-h: 2.5rem;  --rail-w: 3rem;
}
```

## Components
- Card: translucent white, 24px radius, light rim, soft shadow. Rows and inner cards are solid white at 14px radius.
- Controls: pill shape, 40px tall (44px on touch). Dropdowns draw their own chevron.
- Icons: one hand-drawn set in `components/icons.tsx`, 24 grid, 1.75 stroke. Cap = can teach, heart = wants to learn, ring = basics done.
- Logo: sits in a white tile the width of a rail button so it lines up with the rail.

## CTA voice
- Primary: logo blue fill, pill, 16px side padding. One per screen.
- Secondary: white fill with a 1px border, same shape.

## Motion stance
- Silent. Colour change on hover and press, one fade for the dialog.
- Reduced-motion fallback: 150 ms opacity crossfade or less.

## Notes
- Kept on purpose against Hallmark defaults, at the owner's request: two-colour bloom canvas, translucent cards, white rows inside cards, floating pill tabs.
- Do not bring back: dark top bar, dense zebra table, shadowed cards on a flat tint (rounds 1 and 2, both rejected as looking AI-made).
- Layout is checked by measuring element edges. The logo tile and rail buttons share a left and right edge; top-bar items share one centre line.

## Landing page variant (`/` only)
- Asked for by the owner on 23 Nov 2026: a promotional page in the feel of servicenow.com, with the lab's own items.
- Night canvas `--color-night` with one bloom of each logo colour, glass cards, white pill as the one primary button, headline accent `--color-spark-red`, numbers and links `--color-spark-blue`.
- Same font, radii, spacing scale and icon set as the rest. Rules live in `app/styles/landing.css` under `.pub`; content lives in `lib/landing.ts`.
- It is the lab's page for outsiders, not an explanation of the member system: what the lab has made, what work it takes on, who it has worked with.
- Section order: top bar, headline with text beside it, wide picture, numbers, partner logos, works row, services in four columns, Hall of Fame two-up cards, people row, contact card, slim footer. A section with no real content is hidden (`SHOW_SAMPLE_FRAMES` in `lib/landing.ts` shows the sample frames).
- Photo card: picture fills the card, tag pill top left, white round arrow top right when the card opens a page, name in a blurred box at the bottom. Used for works and for people; both link to their own public page (`/activities/[slug]`, `/profile/[slug]`), which share the same shell.
- The night tokens are for this page only. Pages behind sign-in stay on the light canvas above.

## Exports
`app/styles/tokens.css` is the source of truth. For Tailwind v4 `@theme`, DTCG
`tokens.json`, or shadcn/ui CSS variables, ask "extend design.md with Tailwind
exports" (or the format you want) and Hallmark will append them.
