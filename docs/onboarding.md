# Onboarding Guide

## Purpose

This repository is a starter shell for building multiple REPL-style TUI CLI applications without redesigning the runtime each time.

Keep the architecture.
Replace the examples.

## The Architecture Spine

These files are the non-negotiable mental model:

1. `src/main.tsx`
   The launch spine. CLI parsing, mode selection, interactive vs print flow, and the handoff into the shell all start here.

2. `src/replLauncher.tsx`
   The narrow bridge between bootstrap and the mounted app shell.

3. `src/components/App.tsx`
   The provider shell. Global state and cross-cutting runtime context should enter here before they reach the REPL kernel.

4. `src/screens/REPL.tsx`
   The interactive kernel. Prompt handling, mode switching, transcript rendering, command execution, and query submission belong here.

5. `src/QueryEngine.ts`
   The session/headless facade. This is where reusable conversation-session behavior should live.

6. `src/query.ts`
   The streaming turn loop. Keep the actual query execution and event streaming separate from the shell UI.

7. `src/commands.ts` and `src/tools.ts`
   Dynamic registries. Future apps should replace entries, not replace the existence of the registry layer.

## What To Replace First

Replace these early in a new app:

- Example onboarding copy in `src/components/Onboarding.tsx`
- Example prompt help grammar in `src/components/PromptInput/PromptInputHelpMenu.tsx`
- Example slash commands under `src/commands/`
- Example tools in `src/tools.ts`
- Example response generation in `src/query.ts`
- Example status/footer wording in `src/components/StatusLine.tsx` and `src/components/PromptInput/*`

## What To Preserve

Try to keep these stable across products:

- The entry spine in `main.tsx`
- The App -> REPL -> QueryEngine -> query split
- The external store boundary in `src/state/`
- The `commands.ts` and `tools.ts` registry pattern
- The virtualization/render-performance seam in `src/components/VirtualMessageList.tsx`, `src/hooks/useVirtualScroll.ts`, and `src/ink/`
- The test boundary through `runCli()` in `src/main.tsx`

## Recommended Workflow For A New Product

1. Rename the product in `README.md`, package metadata, onboarding text, and status/help surfaces.
2. Replace example commands with your real command set.
3. Replace example tools with your real tools or adapters.
4. Replace example query behavior with your domain logic while keeping the event loop split.
5. Extend the store shape in `src/state/AppStateStore.ts`.
6. Add app-specific screens/components under `src/components/` and `src/screens/`.
7. Expand unit and e2e coverage before shipping product-specific changes.

## Testing Workflow

Current test commands:

```bash
bun test
bun run test:e2e
```

Current coverage intentionally focuses on the shell seam:

- `tests/main.test.ts`
  Verifies the CLI runtime can be exercised without a raw TTY by calling `runCli()` directly.

- `tests/query-engine.test.ts`
  Verifies the session/query facade returns an assistant message.

- `tests/state.test.ts`
  Verifies the external store notifies subscribers on change.

- `tests/e2e/print-mode.test.ts`
  Verifies the built CLI works end-to-end in print mode.

## Bun-first workflow

This repository is intentionally Bun-first.

Use these commands by default:

```bash
bun install
bun run dev
bun run typecheck
bun test
bun run test:e2e
bun run build
bun run compile:exe
```

What this means in practice:

- `bun install` is the default package manager path
- `bun run` is the default script/runtime path
- `bun test` is the default test runner
- `bun build --compile` is the default executable packaging path

Node remains a compatibility fallback, not the primary workflow.

One implementation detail is intentional: `vendor/react-devtools-core` exists as a local shim so Bun can compile the Ink-based shell into a single executable without failing on Ink's optional DevTools import.

## Future Extensions

Good next additions for a real product:

- richer task/mailbox adapters
- more realistic background work integration
- interactive e2e coverage using a PTY harness
- transcript search/jump tests
- richer remote/direct-connect adapters

## Rule Of Thumb

If you want to change how the app behaves for one product, replace examples.

If you want to change how every future shell should be structured, change the architecture seams and write an ADR for it.
