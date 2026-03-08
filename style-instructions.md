# Style Instructions

This document explains how `t3code/` handles styling for its React web UI, including the constraints that come from running the same interface inside Electron. It is intended as context for other AI agents that need to build a similar styling system.

## High-level approach

`t3code/apps/web` uses a utility-first styling system built on:

- Tailwind CSS v4 via `@tailwindcss/vite`
- React components styled with inline Tailwind class strings
- `class-variance-authority` (`cva`) for reusable component variants
- `tailwind-merge` plus the local `cn()` helper for safe class composition
- A small global CSS file for theme tokens, browser/app chrome rules, and hard-to-express cases like markdown rendering, xterm, and scrollbars

It does **not** use CSS Modules, styled-components, Emotion, or per-component `.css` files.

## Core styling architecture

The styling model is split into three layers:

1. `apps/web/src/index.css`
   This is the design-token and global-behavior layer. It defines semantic CSS variables such as `--background`, `--foreground`, `--border`, `--primary`, `--muted`, and status colors. Tailwind v4 `@theme inline` maps those variables into utility classes like `bg-background`, `text-foreground`, `border-border`, and `ring-ring`.

2. `apps/web/src/components/ui/*`
   This is the reusable component layer. Inputs, buttons, switches, selects, dialogs, sheets, sidebars, etc. wrap Base UI primitives and apply the project's visual language with Tailwind classes. Variant-heavy components use `cva`.

3. Route and feature components
   Feature files mostly compose the shared UI primitives and add layout/state-specific Tailwind classes directly in JSX. They only fall back to bespoke CSS when the problem is truly global or awkward in utility classes.

## Theme system

Theme handling is DOM-driven, not React-context-driven.

- `apps/web/src/hooks/useTheme.ts` stores the user preference in `localStorage` under `t3code:theme`
- The hook toggles a `dark` class on `document.documentElement`
- Tailwind dark mode is wired through `@custom-variant dark (&:is(.dark, .dark *))`
- The hook supports `light`, `dark`, and `system`
- Theme application runs at module load time to avoid flash-of-incorrect-theme
- Theme transitions are temporarily disabled with a `.no-transitions` class during a theme swap

If you copy this system, keep the same pattern: use semantic CSS variables, then change only the root theme state. Avoid component-level theme branching unless absolutely necessary.

## Token strategy

The project styles against semantic tokens, not raw palette values, for most UI work.

Prefer utilities like:

- `bg-background`
- `bg-card`
- `text-foreground`
- `text-muted-foreground`
- `border-border`
- `bg-accent`
- `text-primary`
- `ring-ring`

Avoid hardcoding colors in components unless it is a specific effect or status treatment. The main exception in `t3code` is intentional one-off visual work in global CSS, such as subtle noise overlays, markdown link styles, and some gradient/error treatments.

## Component authoring pattern

Shared UI components follow a consistent pattern:

- Base interaction/behavior comes from `@base-ui/react`
- Visual styling is applied locally in the wrapper component
- Variants are defined with `cva(...)`
- Final class strings are combined with `cn(...)` from `apps/web/src/lib/utils.ts`
- Many components expose `data-slot` attributes so related styles and compound selectors stay predictable

Example mental model:

- behavior primitive -> local wrapper -> Tailwind classes -> optional `cva` variants -> feature composition

This keeps styling colocated with the component while still preserving reuse.

## What belongs in global CSS

`apps/web/src/index.css` is intentionally used for a limited set of cross-cutting concerns:

- semantic design tokens and radius values
- base element rules for `body`, `*`, and root sizing
- dark-mode token overrides
- font defaults
- frameless Electron drag-region rules (`-webkit-app-region`)
- scrollbar styling
- markdown content rendering (`.chat-markdown`)
- xterm drawer scrollbar parity
- diff surface bridging
- theme-transition suppression

This file is **not** used as a dumping ground for normal component styling. If a style is specific to a button, card, form control, or panel, it should usually live in the component.

## Electron-specific styling constraints

Because the web UI also runs inside Electron, styling has to account for desktop-window behavior:

- The app checks `isElectron` and changes routing/history accordingly, but the styling system stays shared
- Frameless titlebar areas use `.drag-region` in global CSS so regions can drag the Electron window
- Interactive elements inside a drag region must opt out with `-webkit-app-region: no-drag`
- Full-height app shells use `h-dvh`, `h-screen`, `min-h-svh`, and root `height: 100%` rules so the window behaves like a desktop app rather than a scrolling document
- Overscroll and overflow are tightly controlled to avoid browser-like bounce and nested scroll issues

If another agent builds a similar system, it should treat Electron window behavior as a first-class styling concern, not an afterthought.

## Typography

The app loads `DM Sans` from Google Fonts in `apps/web/index.html` and applies it globally on `body`. Monospace surfaces such as code, terminal-like text, `textarea`, and `input` switch to an SF Mono/Consolas-style stack.

That split matters:

- prose and application chrome use a clean sans-serif
- code-facing surfaces use a dedicated mono stack

## Practical rules for future agents

When adding or changing UI in `t3code`, follow these rules:

- Prefer existing `components/ui/*` primitives before inventing new styling patterns
- Prefer semantic token utilities over raw colors
- Prefer Tailwind classes in JSX over new custom CSS
- Use `cva` when a component has stable variants like `size`, `tone`, or `style`
- Use `cn()` for class composition
- Put only truly global, browser-specific, or third-party-surface CSS in `index.css`
- Preserve the `dark`-class + CSS-variable theme model
- Respect Electron drag regions and fixed-height desktop layout constraints
- Keep markdown, terminal, and diff styling coordinated with the main app palette

## Reproducing this system in another project

To build a similar setup, the closest match is:

1. Use Vite + React + Tailwind CSS v4.
2. Define semantic CSS variables in one global stylesheet.
3. Map those variables into Tailwind theme tokens with `@theme inline`.
4. Drive dark mode by toggling a `dark` class on the root element.
5. Build a local `ui/` component library on top of accessible primitives.
6. Use `cva` for variants and `tailwind-merge` for class merging.
7. Reserve handwritten CSS for global content surfaces and Electron/browser integration points.

## Important caveat

The `ui/sidebar.tsx` component family follows shadcn-style semantic sidebar classes such as `bg-sidebar`, `text-sidebar-foreground`, and `border-sidebar-border`. If that family is reused elsewhere, make sure the corresponding semantic tokens exist in the receiving theme system; do not assume those names will work automatically in a different project.
