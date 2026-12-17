# Weekwrap design system

How the interface is put together, so a new screen looks like the rest. The
values live in `src/app/globals.css`; this file explains how to use them.
`AGENTS.md` has the rules a change must follow.

## Direction

Weekwrap is for Filipino virtual assistants who send EOD and EOW reports to US
clients. The interface stays out of the way: a quiet black-and-white page,
surfaces lifted by soft shadows, pill controls, and one serif reserved for the
report the client reads. The report is the only place the serif appears, so the
writer always knows which words leave the app.

Three rules decide most questions:

1. One filled (accent) control per view. Everything else is secondary or ghost.
2. One lifted panel per view carries the thing to settle first: the Friday check
   on the form, the commitments check above a report.
3. Shadows show elevation, borders show structure (inputs, dividers).

## Colour tokens

Every colour is a token with a light and a dark value (`light-dark()`). Never
write a hex value in a component.

| Token             | Use                                                       |
| ----------------- | --------------------------------------------------------- |
| `paper`           | Page background                                           |
| `surface`         | Cards, panels, inputs, the report sheet                   |
| `surface-muted`   | Quiet wells: asides, raw notes, a question inside a panel |
| `ink`             | Text and icons                                            |
| `ink-muted`       | Secondary text. Passes 4.5:1 on paper, surface and muted  |
| `line`            | Dividers inside a surface                                 |
| `line-strong`     | Dividers on the page                                      |
| `line-input`      | Input borders (3:1 against the surface)                   |
| `accent` + `-ink` | The primary button, the active nav item, the selected tab |
| `accent-soft`     | A tint behind text that needs marking, and accent badges  |
| `error` + `-soft` | Validation and failures only                              |

Palettes (`html[data-palette]`: ocean, teal, forest, plum, pink, ember) override
only `accent`, `accent-hover` and `accent-soft`. The default, mono, uses the ink.
A new palette must keep text at 4.5:1 on the page, on surfaces and on
`accent-soft`, in both themes.

## Type

Schibsted Grotesk for the interface, Source Serif 4 (`font-serif`) for report
text only. Tracking tightens as size grows; leading loosens as it shrinks.

| Utility        | Size                   | Leading | Tracking | Use                         |
| -------------- | ---------------------- | ------- | -------- | --------------------------- |
| `text-display` | 2.125 to 3.5rem, fluid | 1.04    | -0.035em | Welcome headline            |
| `text-title`   | 1.625 to 1.875rem      | 1.15    | -0.022em | Page titles                 |
| `text-section` | 1.0625rem, 600         | 1.35    | -0.012em | Panel and section headings  |
| `text-lead`    | 1.0625rem              | 1.6     | -0.005em | Intro paragraphs            |
| body           | 1rem                   | 1.5     | 0        | Everything else             |
| `text-sm`      | 0.875rem               |         |          | Helper text, labels, badges |
| `text-caption` | 0.78125rem             | 1.4     | 0.01em   | Counters, fine print        |

Numbers that change or line up use `tabular-nums`. Sizes are in rem, so the
Large text setting scales the whole layout.

## Space, radius, elevation

- Spacing is Tailwind's 4px scale. The Comfortable density setting widens the
  base unit, so use scale steps, not pixel values.
- Page sections sit 16 to 24 steps apart; a panel pads 4 (phone) to 5 or 6.
- Radius: `sm` 8px (inputs, icon tiles, chips), `md` 12px (nested blocks),
  `lg` 20px (cards and panels), `full` (buttons, badges, nav).
- Nested radii are concentric: outer = inner + padding. A `md` sheet in a `lg`
  well with 8px padding; a `sm` tile inside a `lg` panel.
- Shadows: `--shadow-soft` (cards), `--shadow-float` (the one lifted panel),
  `--shadow-overlay` (dialogs), `--shadow-accent` (primary button). A surface
  drawn by shadow alone also carries `border border-transparent`, so it keeps
  an edge in forced-colours mode.

## Motion

- Easing: `--ease-out` for anything entering or responding, `--ease-in-out` for
  things that move while staying on screen (the nav indicator), never ease-in.
- Under 300ms for interface motion; dialogs 260ms.
- `pressable`: scale 0.97 on press. Hover styles apply only on hover-capable
  pointers.
- `fade-in`: status text and results arriving. `stagger-in`: a short list
  arriving together, 50 to 60ms apart.
- Reduced motion (system or the Settings toggle) keeps fades and drops movement.
- The frosted header turns solid under `prefers-reduced-transparency` and gains
  a real edge under `prefers-contrast: more`.

## Primitives (`src/components/ui`)

| Primitive          | Use                                                                   |
| ------------------ | --------------------------------------------------------------------- |
| `Button`           | `primary` once per view; `secondary` for other actions; `ghost` for   |
|                    | low-stakes ones; `danger` to delete. `sm` keeps a 44px hit area.      |
| `Card`             | A group of related content on `surface` with the soft shadow.         |
| `Field` parts      | `Label`, `Input`, `Textarea`, `Select`, `FieldHint`, `FieldError`.    |
|                    | Always a visible label; the error sits under its field.               |
| `SegmentedControl` | Two or three exclusive choices (Weekly / Daily, Email / Slack).       |
| `Badge`            | A status word: `neutral`, `accent`, `warning`, `danger`. Always text. |
| `Alert`            | A result or failure for the whole form or page. Says what to do next. |
| `Dialog`           | Confirming something that cannot be undone.                           |
| `EmptyState`       | Why a list is empty and the one action that fills it.                 |
| `Skeleton`         | Loading placeholder in the shape of what will load.                   |

Utilities: `focus-ring` on every interactive element, `hit-area` to extend a
small control to 44px, `busy-sheen` on a loading primary button.

Icons are lucide only, `currentColor`, 1.75px stroke, `size-4` beside body text.

## Patterns

- **Lifted panel** (Friday check, commitments check): `bg-surface rounded-lg
border border-transparent shadow-[var(--shadow-float)]`. Inner blocks use
  `bg-surface-muted rounded-md`.
- **Notes to report** (welcome): raw notes on `surface-muted` in the sans, the
  report on a lifted `surface` sheet in the serif, the shared fact marked with
  `accent-soft`.
- **Copy**: sentence case, plain verbs, no em dashes. A button names what it
  does ("Check my week", "Add to next week").
