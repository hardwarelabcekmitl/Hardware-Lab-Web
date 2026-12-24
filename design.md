<!-- Hallmark · design.md · studied: yes · DNA-source: image (user reference, ServiceNow HRSD hub screenshot) · locked 2026-11-23 -->
# Design: HW Lab Web

Locked design system. Future Hallmark runs read this file first; pages defer
to it. Amend intentionally. The file is the rule.

## System
- Genre: playful, soft end (round and friendly, not loud)
- Macrostructure: hub of cards on a tinted canvas (app, not a landing page)
- Theme: studied-DNA with the HW LAB logo colours
- Axes: light paper / rounded geometric sans (Prompt) / cool blue 257 with red 27
- Nav: logo tile, centred tab pills (section plus an open profile or track), a full-height white bar on the left edge with icon buttons that opens on hover or keyboard focus to show the labels; under 60rem it becomes a bottom dock with five labelled items (manage and Mockup are reached from the home page or search)
- Footer: none
- Home: the whole month's calendar first, then what to do now, and a plain list of every page at the end
- Scope: this page describes the pages behind sign-in. Public pages use the Overprint variant below.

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
- Link lists: a list of places to go is grouped rows or plain links, the whole row is the link (`.rowlink`, `.goto`). Not a grid of equal cards with a button in each (`/manage` and the home page were changed from that on 25 Dec 2026).
- Icons: one hand-drawn set in `components/icons.tsx`, 24 grid, 1.75 stroke. Cap = can teach, heart = wants to learn, ring = basics done.
- Logo: sits in a white tile the width of a rail button so it lines up with the rail.

## CTA voice
- Primary: logo blue fill, pill, 16px side padding. One per screen.
- Secondary: white fill with a 1px border, same shape.

## Motion stance (pages behind sign-in)
- Silent. Colour change on hover and press, one fade for the dialog.
- Reduced-motion fallback: 150 ms opacity crossfade or less.

## Notes
- Kept on purpose against Hallmark defaults, at the owner's request: two-colour bloom canvas, translucent cards, white rows inside cards, floating pill tabs.
- Do not bring back: dark top bar, dense zebra table, shadowed cards on a flat tint (rounds 1 and 2, both rejected as looking AI-made).
- Layout is checked by measuring element edges. The logo tile and rail buttons share a left and right edge; top-bar items share one centre line.

## Public pages variant: Overprint (`.pub`)
- Replaced the dark, servicenow.com-style landing page on 24 Dec 2026. Applies to every public page (`/`, `/activities`, `/profile`, `/events`, `/games`, `/privacy`) through `PubShell`.
- Look: grey newsprint paper, dark ink, and the two logo colours as flat print passes (`--color-pass-blue`, `--color-pass-red`) that overlap like a two-colour print. Square corners, bold 4px rules. Photos keep their own colours.
- Type: Anybody (Latin) with Kanit 900 (Thai) for headings, Archivo with Anuphan for text. Loaded in `components/pub-shell.tsx`, public pages only.
- Tokens: the `.pub` block in `tokens.css` reuses the names `--color-night`, `--color-glass` and `--color-spark-*` with light values, so "night" means paper there. Rules live in `app/styles/landing.css` under `.pub`; text lives in `lib/landing.ts`.
- Top bar: pinned, its bottom rule runs edge to edge. Menu links glide to their section (instant with reduced motion). On phones the bar holds the logo and the sign-in button only.
- Section order on `/`: hero (name, wide photo, one sentence, two buttons), about the lab (full name, bench photo, three purposes), works and activities, Hall of Fame, members, contact. Partners and services sit between them once they have real content. A section with no real content is hidden (`SHOW_SAMPLE_FRAMES`).
- Members: two views. "เลื่อน" is a row that moves by itself, follows the mouse wheel and has year buttons; "ทั้งหมด" is four columns by year. Name and year appear on hover.
- Motion (`/` only, GSAP in `components/page-motion.tsx`): it moves the page's own parts, no added drawings. The hero colour plates register on load, headings and the hero photo follow the scroll, an ink colour wipes in before each photo, member photos rise once. With reduced motion nothing moves; without JavaScript everything is visible.
- Do not bring back: the night canvas with glass cards, colour-tinted photos, drawings of tools that animate.
- The Overprint values are for public pages only. Pages behind sign-in stay on the light canvas above.

## Exports
`app/styles/tokens.css` is the source of truth. For Tailwind v4 `@theme`, DTCG
`tokens.json`, or shadcn/ui CSS variables, ask "extend design.md with Tailwind
exports" (or the format you want) and Hallmark will append them.
