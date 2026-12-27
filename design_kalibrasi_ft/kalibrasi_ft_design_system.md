---
name: "KALIBRASI FT — Academic Library Design System"
description: "Modern, clean, and authoritative design system for KALIBRASI FT (Fakultas Teknik Digital Library & Academic Information Platform)."
---

## Overview

KALIBRASI FT embodies a **Modern Academic Library Platform** aesthetic—authoritative, structured, legible, and calm. Designed for engineering students, librarians, administrators, and faculty leadership, the interface balances high information density with generous breathing room, crisp hairline borders, and a restrained academic navy, blue, and teal palette.

- **Style:** Corporate / Modern Academic Minimalism (light mode)
- **Tone:** Authoritative, trustworthy, efficient, and user-friendly
- **Key Constraints:** No excessive gradients, no unnecessary glassmorphism, no emoji as primary icons, no white text on light surfaces, and no generic admin template clutter.

## Colors

The palette anchors on **Primary Navy** (`#173B63`) for institutional authority and primary navigation, **Primary Blue** (`#3276B7`) for interactive controls and links, and **Accent Teal** (`#20A69A`) for academic highlights and active indicators. Surfaces remain crisp white (`#FFFFFF`) over a cool slate canvas (`#F5F7FA`).

```yaml
colors:
  primary: "#173B63"
  on-primary: "#FFFFFF"
  primary-container: "#D3E3FF"
  on-primary-container: "#001C39"
  secondary: "#3276B7"
  on-secondary: "#FFFFFF"
  secondary-container: "#EAF1FF"
  on-secondary-container: "#003258"
  accent: "#20A69A"
  accent-container: "#E6F7F5"
  on-accent-container: "#00504A"
  background: "#F5F7FA"
  on-background: "#172B3A"
  surface: "#FFFFFF"
  on-surface: "#172B3A"
  surface-subtle: "#F1F5F9"
  on-surface-variant: "#5B6B80"
  outline: "#E2E8F0"
  outline-strong: "#CBD5E1"
  success: "#128758"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  warning: "#9C6E1D"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  danger: "#C94D4D"
  danger-container: "#FEE2E2"
  on-danger-container: "#7F1D1D"
```

## Typography

**Inter** is used across all display, headline, and body levels for high legibility in dense catalogs, tables, and academic abstracts. **JetBrains Mono** is used for ISBNs, NIMs, and transaction IDs.

Icons: Lucide

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 52px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Inter"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.25px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop portals use a fixed-max-width container (`1280px`) for public pages and a collapsible `240px` sidebar with fluid content area for role-based dashboards. All spacing adheres to a `4px`/`8px` rhythm.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on crisp `1px` structural borders (`outline: #E2E8F0`) and subtle tonal contrast between `background` (`#F5F7FA`) and `surface` (`#FFFFFF`), with light ambient shadows reserved for interactive hover states, dropdowns, and modals.

## Shapes

Consistent, measured corner radii give the platform a modern enterprise feel without appearing overly playful.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  input: 10px
  button: 10px
  card: 12px
  lg: 14px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and purposeful (`150ms ease-out`) on color, border, and subtle elevation shifts. No decorative looping animations.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Language:** Indonesian (Bahasa Indonesia) for all UI copy, navigation, labels, and empty/error states, matching the Fakultas Teknik academic context.
- **Tone:** Clear, formal yet approachable, and action-oriented (e.g., "Jelajahi Koleksi", "Ajukan Peminjaman", "Reset Filter").
- **Numbers & Codes:** Tabular numerals (`tabular-nums`) for all statistics, dates, NIMs, ISBNs, and transaction numbers.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
