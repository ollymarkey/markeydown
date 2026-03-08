# Markeydown

Markeydown is an open-source markdown editor monorepo with a shared React + TipTap editor, a browser app, and an Electron desktop app. The current milestone is a single-document editing experience with open/save flows, Notion-like slash commands and block controls, and a quiet right chat rail shell.

## Monorepo layout

```text
apps/
  desktop/   Electron host app
  web/       Browser host app
packages/
  app-shell/ Shared layout and document workflow UI
  editor/    TipTap markdown editor package
  platform/  Browser and Electron file-system adapters
  shared/    Shared document and capability types
  eslint-config/
  tsconfig/
```

## Local setup

Use Bun for dependency management and Node 22 LTS for the runtime baseline documented by the repo.

```bash
bun install
```

## Dev commands

```bash
bun run dev:web
bun run dev:desktop
bun run build
bun run lint
bun run typecheck
bun run test
bun run package:desktop
```

## Milestone status

Milestone 1 targets:

- single markdown document editing
- markdown formatting via TipTap
- slash commands for markdown-safe blocks
- block-level insert and action affordances
- open/save and save-as in web and desktop
- a right-side chat rail shell with no AI backend yet

Not in scope yet:

- file trees and multiple files
- AI chat providers or prompts
- syncing or cloud storage
- collaboration features

## Contribution basics

- Keep editor logic inside shared packages instead of Electron-specific code.
- Treat persisted markdown as the source of truth.
- Use `packages/shared` for cross-app contracts before adding app-local types.
- Keep web and desktop behavior aligned unless a platform constraint requires divergence.
