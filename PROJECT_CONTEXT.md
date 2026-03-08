# PROJECT_CONTEXT

## Vision

Markeydown is intended to become a fully open-source, Cursor-style markdown editor. The core mental model is:

- central markdown editing surface
- optional chat rail on the right
- future file navigation and multi-file workflows
- eventual AI-assisted writing actions without coupling the editor to a specific backend too early

## Current scope

The implemented milestone is intentionally narrow:

- edit a single markdown document
- use slash commands and block controls for markdown-safe blocks
- open/save/save-as that document in web and desktop
- share one React UI shell across both targets
- keep the right-side chat rail as a UI shell only

## Chosen stack

- Bun workspaces
- Turborepo
- React 19
- TypeScript
- Vite
- TipTap with `@tiptap/markdown`
- Electron via `electron-vite`
- `electron-builder` for packaging

## Monorepo map

- `apps/web`
  Browser host. Uses `packages/app-shell` plus the browser file-system bridge.
- `apps/desktop`
  Electron host. `main` owns dialogs and file I/O, `preload` exposes a narrow bridge, renderer reuses `packages/app-shell`.
- `packages/shared`
  Shared document models, file bridge contracts, capabilities, and filename helpers.
- `packages/platform`
  Concrete browser and Electron bridge adapters.
- `packages/editor`
  TipTap configuration, markdown round-trip helpers, and the editor React component.
- `packages/app-shell`
  Top-level UI layout, document session state, open/save controls, and the chat rail shell.

## Architecture rules

- Keep shared contracts in `packages/shared`.
- Keep platform-specific behavior inside `packages/platform` or Electron `main` and `preload`.
- Do not couple the editor package to Electron APIs.
- Persist markdown, not TipTap JSON.
- The desktop preload surface should stay narrow and explicit.

## Markdown constraints

- Source of truth on disk is markdown text.
- Supported Milestone 1 syntax includes headings, emphasis, links, bullet lists, ordered lists, task lists, blockquotes, code blocks, horizontal rules, undo, and redo.
- `@tiptap/markdown` is currently used behind the editor package boundary because its upstream docs describe it as beta.
- If markdown round-trip behavior changes, update tests in `packages/editor/test`.

## UI rules

- The main editor surface is the primary experience.
- The right rail must remain available as a layout affordance even before real chat exists.
- Avoid generic blank dashboards; the product should feel like an intentional writing tool.
- Preserve mobile and narrow-width usability when updating layout styles.

## Commands

```bash
bun install
bun run dev:web
bun run dev:desktop
bun run build
bun run lint
bun run typecheck
bun run test
bun run package:desktop
```

## Definition of done for Milestone 1

- both web and desktop start successfully
- both targets render the same editor shell
- a user can open, edit, and save one markdown file
- the chat rail can be opened and closed
- repo docs explain structure and next steps
- CI runs install, lint, typecheck, test, and build

## Future roadmap

- file navigation and multiple open files
- workspace/session model
- real chat integration
- AI editing actions and inline transforms
- indexing and semantic search
- macOS and Linux desktop packaging

## Agent notes

- Prefer extending shared packages before adding target-specific duplication.
- Treat browser file access as capability-based; keep fallbacks working.
- If multi-file support is added later, revisit the file bridge interface because the current milestone only needs one active document at a time.
- Preserve the narrow Electron preload API and avoid exposing raw Node primitives to the renderer.
