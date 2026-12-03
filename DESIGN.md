# DESIGN.md — الهوية البصرية لمنصة جِوار (Jiwar)

## 1. Visual World: "حجر الشام الدافئ وزيتون الديار" (Warm Levantine Courtyard & Mercantile Ledger)
`Jiwar` rejects sterile SaaS dark-blue templates and loud discount-coupon clutter. Its visual world draws from **sunlit Levantine limestone courtyards, deep Damascus olive/pine trustworthy ink, warm terracotta-amber community warmth, and crisp mercantile ledger typography** — evoking trust, legal reliability, and neighborly solidarity under bright daytime mobile screens.

- **Primary Surface Mode:** Warm Daylight (`#FAF7F2` Alabaster Limestone canvas, `#F3EDE2` Courtyard Sand secondary surface, `#FFFFFF` Crisp Receipt Paper elevated surface).
- **Surface Intent:**
  - `/` & `/suppliers`: **Persuade** — Immediate comprehension of neighborhood savings, live price-drop mechanics, and verified legal suppliers.
  - `/pools/[slug]`, `/create`, `/track`, `/supplier`, `/admin`: **Operate** — High-contrast tabular numbers, instant status clarity, zero ambiguity forms.

## 2. Brand Identity & Logo System (دليل الهوية البصرية 1.0)
- **Logo System:** 3 adjacent houses (neighborhood) + copper ribbon (collective order) + descending green arrow (price drops for everyone).
- **Variants:**
  - `horizontal` (`>= 40px` height)
  - `vertical` (`>= 280px` width)
  - `mark`
  - `simple` (`16px–39px`)
- **Palettes:** `primary`, `reverse`, `mono-ink`, `mono-white`.
- **Official Slogan:** `سوا بالحي.. السعر أرخص`.

## 3. Color Tokens (`@theme` in `src/app/globals.css`)
| Token | Hex | Role |
| --- | --- | --- |
| `--color-canvas` | `#FAF7F2` | Primary page background (Warm Limestone) |
| `--color-surface` | `#FFFFFF` | Primary interactive surface / ledger sheet |
| `--color-surface-subtle` | `#F2ECE1` | Recessed filter bar, meter track, secondary wells |
| `--color-ink` | `#16241E` | Primary foreground text (Deep Pine Charcoal, `>13:1` contrast) |
| `--color-ink-muted` | `#4A5A52` | Secondary copy, metadata (`>6.2:1` contrast — tinted pine, never pure gray) |
| `--color-brand` | `#1B4D3E` | Primary brand action & trust anchor (Damascus Olive-Pine) |
| `--color-brand-hover` | `#13382D` | Primary button hover |
| `--color-brand-light` | `#2E7D62` | Secondary emerald tone for logo gradient |
| `--color-accent` | `#C85A28` | Price-drop spark, active tier unlock, neighborhood urgency (Terracotta Copper; solid buttons require bold `>= 19px`) |
| `--color-accent-soft` | `#FCEEE6` | Subtle warm callout surface (`text-ink` + `border-accent/50` on small pills) |
| `--color-accent-on-brand` | `#E8824F` | Copper accent when rendered on `--color-brand` dark green surfaces |
| `--color-brand-on-brand` | `#7FC4A6` | Light green highlight when rendered on `--color-brand` dark green surfaces |
| `--color-gold` | `#B7791F` | Verified legal seal & milestone highlight |
| `--color-gold-soft` | `#FDF6E7` | Soft gold background for verification/pending badges (`text-ink` + `border-gold/50` for WCAG 14.9:1) |
| `--color-border` | `#DFD6C7` | Crisp `1px` architectural hairline border |
| `--color-danger` | `#B42318` | Destructive / error states |
| `--color-success` | `#166534` | Confirmed pickup / wholesale tier unlocked |

## 4. Typography & RTL Craft
- **Display & Headings:** `Alexandria` (`400`, `500`, `700`, `800`), tight balanced leading (`1.2`), zero eyebrow/kicker labels above headings, zero gradient text. `h1` headings use `font-extrabold` (`800`), section `h2` headings use `font-bold` (`700`).
- **Latin Wordmark & Numbers:** `Montserrat ExtraBold (800)` for Latin wordmarks; `tabular-nums` (`font-variant-numeric: tabular-nums`) on all prices, counters, and pickup codes.
- **Strict RTL Logical CSS:** `<html lang="ar" dir="rtl">`, using `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, and mirrored directional arrows (`scale-x-[-1]` where directional).

## 5. Elevation, Motion & Anti-Slop Bans
- **Single Elevation System:** `1px solid var(--color-border)` on ledger containers; reserved offset soft shadow (`0 10px 28px -12px rgba(22, 36, 30, 0.12)`) only on floating overlays and the perforated Pickup Pass. Radii stay `12px–16px` (`rounded-xl` / `rounded-2xl`), pills only for compact filter chips and status badges.
- **Tactile Motion (`emil-design-eng`):**
  - Custom curve `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`.
  - `:active` press feedback `transform: scale(0.97)` (`150ms`) on all interactive buttons.
  - One authored centerpiece motion: smooth SVG `stroke-dashoffset` radial transition on the **Live Price-Drop Ring** (`450ms cubic-bezier(0.23, 1, 0.32, 1)`), respecting `prefers-reduced-motion`.
- **Browser Surfaces:** Palette-themed `::selection` (`#1B4D3E` bg / `#FAF7F2` text), custom warm scrollbar, visible `2px` `focus-visible` ring (`#C85A28`).
- **Hard Bans:** Zero equal-card `icon + heading + text` feature grids, zero emoji-as-icons (strict `lucide-react` / custom crisp SVG geometry), zero fake dev Role Switcher toolbars, zero `Lorem ipsum` or broken image URLs.
