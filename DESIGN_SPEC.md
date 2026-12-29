# DESIGN_SPEC — Abhishek Dhakal Portfolio

A minimalist, editorial developer portfolio. The colour system is sampled directly from the
Pinterest poster reference (`https://pin.it/24T67H1lF` → pin `862720872413963860`), and the
layout and pacing borrow the calm, confident whitespace, oversized typography, and collage
rhythm of the Pinterest landing page (`https://pin.it` → `pinterest.com`).

---

## 1. Reference Extraction

### 1.1 Colour reference — `https://pin.it/24T67H1lF`

Resolved pin: `https://www.pinterest.com/pin/862720872413963860/`
Preview image: `https://i.pinimg.com/736x/67/d2/b1/67d2b15633a46029bd5b48a1f938ee6e.jpg`
(3D animation poster: near-black warm charcoal field, huge warm-white type, a terracotta/peach
portrait at left, and a thin warm palette throughout.)

Sampled values (median pixel reads per region; luminance-banded medians across the full frame):

| Role | Hex | Where it came from |
| --- | --- | --- |
| Background canvas | `#0C0C0A` | Dominant background median (darkest 40% `#0D0C0A`) |
| Deep background / vignette | `#060605` | Shadow areas and frame edges |
| Surface tone | `#151511` | Mid-dark surface band median |
| Raised surface | `#1B1A16` | Top-right background patch `#1B1B16` |
| Primary text | `#F4F3F0` | Bright-text median (`#F3E4DE`–`#F4F3F0`) |
| Strong text / headline | `#FDFDFB` | Poster headline pixels |
| Muted text | `#928F88` | Secondary text (90th percentile `#92918E`) |
| Faint text / captions | `#6A6A69` → `#7C7974` | Credit text (95th percentile `#6A6A69`), lifted slightly for small-label legibility |
| **Signature accent 1 — Terracotta** | `#D37445` | Warm panel sampled behind the head |
| **Signature accent 2 — Warm peach** | `#E5C0AF` | Warm highlight (85th percentile `#E5C0AF`) |
| Supporting clay brown | `#91634B` / `#C0937B` | Poster mid-tone skin/clay range |

Derived states (not new hues — mixes of the sampled tones):

- Hairline / border: `rgba(244, 243, 240, 0.10)`
- Hover border: `rgba(211, 116, 69, 0.45)`
- Text on terracotta / peach fills: `#1A0E08` (warm near-black, AA contrast on both)
- Focus ring: `#E5C0AF`
- Destructive (forms): `#D97361`

#### Inverse "warm paper" variant (optional light mode, same accents)

| Token | Hex |
| --- | --- |
| Background canvas | `#F3EEE8` |
| Deep background | `#EAE2D9` |
| Surface | `#EAE2D9` |
| Raised surface | `#E1D6CB` |
| Primary text | `#1A1714` |
| Strong headline | `#0C0B09` |
| Muted text | `#6F6860` |
| Faint text | `#8C857C` |
| Terracotta accent | `#B85F36` |
| Peach accent | `#C98E6F` |
| Hairline | `rgba(26, 23, 20, 0.12)` |

**Default appearance is the poster's warm-dark palette above.** The light variant is only a
faithful inversion for users who explicitly switch to day mode.

### 1.2 Layout & animation reference — `https://pin.it` (Pinterest landing)

Observed traits to borrow:

- Huge, tightly-tracked, left-aligned display headline with a short human sentence.
- Lots of negative space; content breathes instead of being boxed.
- A soft, slightly rotated collage of rounded-rectangle cards beside the hero copy.
- Quiet navigation: small wordmark, a handful of plain text links, one clear action.
- Calm vertical rhythm: bold statement, then quiet supporting copy, then content.
- Motion feels physical and unhurried (float, fade, rise), never flashy.

---

## 2. Visual System

### 2.1 "No-UI" principles

- No heavy card borders, glows, glassmorphism, neon accents, or dense chrome.
- No 3D WebGL scene, no floating badges, no pill soup.
- Structure comes from type scale, whitespace, faint hairlines, and two warm accents.
- Filled colour is reserved for: the primary CTA, a few collage/repository tiles, and hover states.
- Rounded corners are limited to collage and repository covers (`24px`–`32px`), echoing Pinterest pins.
- Every element earns its place; secondary metadata lives in small mono labels, not badges.

### 2.2 Typography

| Token | Family | Weight | Size | Tracking / leading | Use |
| --- | --- | --- | --- | --- | --- |
| `--font-display` | **Instrument Sans** | 500–600 | `clamp(2.25rem, 6.2vw, 5.2rem)` | `-0.05em` / `0.96` | Hero headline |
| `--font-display` | Instrument Sans | 600 | `clamp(2.4rem, 5.5vw, 4.75rem)` | `-0.045em` / `0.98` | Section statements |
| `--font-display` | Instrument Sans | 600 | `clamp(1.6rem, 2.7vw, 2.25rem)` | `-0.03em` / `1.05` | Card titles |
| `--font-sans` | **Inter** | 400–500 | `1rem`–`1.125rem` | `1.65` | Body copy |
| `--font-mono` | **JetBrains Mono** | 400–500 | `0.7rem`–`0.75rem` | `0.14em` uppercase | Eyebrows, indices, metadata |

Rules:

- Headlines use sentence case with tight negative tracking; never all-caps display type.
- Body copy max width `58ch`–`62ch`, colour `--muted-foreground`.
- Mono labels always prefix sections with a two-digit index (`01 — About`).
- Primary text uses warm off-white; pure white is reserved for headline emphasis only.

### 2.3 Layout grid

- Max content width `1240px`; gutters `clamp(20px, 4.5vw, 56px)`.
- 12-column CSS grid on desktop, 8 on tablet, single column below `768px`.
- Vertical section padding `clamp(96px, 13vw, 176px)`.
- Header: fixed, `72px` tall, transparent at top → canvas blur + hairline once scrolled.
- Hero: `min-height: 100svh`; copy spans 7 columns, collage 5 columns.
- Hero collage: four overlapping rounded tiles — portrait avatar, terracotta statement tile,
  peach focus tile, surface code-snippet tile — arranged like a Pinterest pin cluster.
- Work: asymmetric 12-column grid. First two repositories are large statement cards (7/5 split);
  remaining four sit in two balanced columns. Covers are typographic (big repository mark on
  terracotta, peach, clay, or ink grounds) instead of screenshot-heavy imagery.
- Toolkit: hairline-topped text columns in a 3-column grid; skills are plain type, not pills.
- About: 5/6 split between statement and narrative, followed by a four-stat hairline row.
- Contact: 6/6 split — large email and social links left, minimal underline-only form right.
- Footer: quiet meta row, oversized low-contrast name watermark cropped at the bottom edge.

### 2.4 Component treatment

- **Primary button:** terracotta pill, dark ink label, arrow nudges right/down on hover.
- **Secondary action:** plain text with animated underline and diagonal arrow.
- **Navigation links:** muted text → primary text, 1px terracotta active underline.
- **Repository cards:** `#151511` surface, 1px hairline, `28px` radius; hover lifts and warms the border.
- **Inputs:** transparent fields with a single bottom hairline; focus turns the line terracotta.
- **Covers:** flat sampled colour fields with oversized display marks and one subtle outline motif.
- **No drop shadows** except none at all; depth comes from overlap, contrast, and motion.

---

## 3. Motion Choreography

All motion uses GPU-friendly `transform` and `opacity` only.

### 3.1 Initial load

1. **Minimal intro (≤ 0.9s):** canvas-coloured veil with name at bottom-left, tabular counter
   `00 → 100` bottom-right, 1px progress line at the very bottom. Exit slides/fades up over `0.45s`.
2. **Hero stagger** begins as the veil lifts:
   - Eyebrow: `fade + y 16px`, `0.5s`, delay `0.05s`.
   - Headline lines (3 masked lines): each slides `y 110% → 0` inside `overflow: hidden`,
     `0.85s`, `cubic-bezier(0.22, 1, 0.36, 1)`, stagger `0.09s`.
   - Supporting paragraph: `fade + y 20px`, delay `0.35s`.
   - CTA row: `fade + y 16px`, delay `0.45s`.
   - Collage tiles: `opacity 0 + y 36px + scale 0.94` → settled, spring `stiffness 110`,
     `damping 18`, stagger `0.09s`, each keeping its resting rotation.

### 3.2 Smooth scrolling

- **Lenis** on the window: `duration: 1.15`, exponential ease-out, `smoothWheel: true`.
- Navigation and CTA anchors scroll through Lenis (`scrollTo` with `-72px` header offset).
- Hero collage tiles drift on scroll: portrait `-24px`, terracotta `-56px`, peach `+18px`,
  code tile `-40px` across the hero exit.
- Thin `1px` terracotta scroll-progress line at the top edge (`scaleX` spring).

### 3.3 Scroll reveals

- Shared `Reveal`: `opacity 0 → 1`, `y 26px → 0`, duration `0.75s`,
  `cubic-bezier(0.22, 1, 0.36, 1)`, `once: true`, viewport margin `-10%`.
- Grid children stagger by `60–80ms`.
- Section headings reveal before supporting copy.

### 3.4 Hover micro-interactions

| Element | Interaction | Timing |
| --- | --- | --- |
| Text links | Underline scales `0 → 1` from left | `300ms ease-out` |
| Primary button | Arrow shifts `+3px`, fill warms to peach, subtle `translateY(-1px)` | `250ms` |
| Repository card | Card lifts `-6px`, border warms to terracotta, cover mark scales `1.05` | `500ms` |
| Collage tiles | Scale `1.025`, rotation settles toward `0deg` | `450ms` |
| Skill item | Colour → terracotta, shifts `+2px` | `220ms` |
| Nav link | Muted → primary text | `200ms` |

### 3.5 Reduced motion

- `prefers-reduced-motion: reduce` disables Lenis, parallax, the intro veil, and all
  offsets/staggers. Content renders immediately in its final state.

---

## 4. Content Source

Bio, skills, focus areas, and repositories are sourced from
`https://github.com/abhishekdhakal1` (profile API, profile README, and repository metadata/READMEs)
and stored as a refreshable snapshot in `client/src/content/github-content.json`, with the
GitHub avatar cached locally at `client/public/avatar-abhishek.jpg`. The same snapshot seeds
the Express/MongoDB backend for admin parity.

---

## 5. Implementation Tokens

Defined in `client/src/styles/theme.css` as CSS custom properties and mapped into Tailwind v4
via `@theme inline`:

```
--background: #0C0C0A;   --background-deep: #060605;
--surface:    #151511;   --surface-raised:  #1B1A16;
--foreground: #F4F3F0;   --foreground-strong: #FDFDFB;
--muted-foreground: #928F88; --faint: #7C7974;
--primary: #D37445;      --primary-foreground: #1A0E08;
--peach:   #E5C0AF;      --clay: #91634B;
--border:  rgba(244,243,240,0.10);
--ring:    #E5C0AF;
```

Fonts loaded in `client/index.html`: Instrument Sans (display), Inter (body), JetBrains Mono (meta).
