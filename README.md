# Reusable TUI Shell

**Tags:** `cli` `tui`

This repository is a reusable TypeScript CLI/TUI shell modeled after the architecture analyzed from `claude-code`.

The goal is not to ship one product-specific experience. The goal is to preserve the architectural seams that make a large REPL-style TUI reusable:

- `src/main.tsx` is the launch spine.
- `src/replLauncher.tsx` mounts the provider shell + REPL kernel.
- `src/components/App.tsx` owns global providers.
- `src/screens/REPL.tsx` is the interactive kernel.
- `src/QueryEngine.ts` is the session/headless facade.
- `src/query.ts` is the example streaming turn loop.
- `src/commands.ts` and `src/tools.ts` are dynamic registries.
- `src/state/`, `src/hooks/`, `src/components/`, `src/screens/`, `src/services/`, `src/entrypoints/`, and `src/ink/` preserve the subsystem boundaries.

## Reuse strategy

This shell intentionally uses examples over business logic:

- Example commands should be replaced.
- Example tools should be replaced.
- Example onboarding/help/footer copy should be replaced.
- Example query behavior should be replaced.
- The architectural seams should stay.

## Read first

1. `src/main.tsx`
2. `src/screens/REPL.tsx`
3. `src/QueryEngine.ts`
4. `src/query.ts`
5. `src/tools.ts`
6. `src/commands.ts`
7. `src/state/AppStateStore.ts`
8. `src/components/VirtualMessageList.tsx`
9. `src/hooks/useVirtualScroll.ts`
10. `src/ink/`

## Commands

```bash
bun install
bun run dev
bun run typecheck
bun test
bun run test:e2e
bun run build
bun run print
bun run compile:exe
```

`npm`/`node` remain possible as fallback paths, but the repository is configured to be Bun-first for installs, scripts, tests, and executable packaging.

## Onboarding

Start with [docs/onboarding.md](docs/onboarding.md). It explains the architectural spine, replacement points, and the minimum workflow for turning this shell into a new product.

## ADRs

Architecture decisions live under [docs/adr](docs/adr):

- `0001` architecture spine
- `0002` REPL/query/session split
- `0003` custom Ink seam
- `0004` test strategy

## Notes

- The custom `ink/` namespace is deliberate. It preserves room for future renderer specialization even though this starter shell still leans on upstream Ink.
- The performance-oriented files are intentionally lightweight examples rather than a full renderer reimplementation.
- The shell is Bun-first: use `bun install`, `bun run`, `bun test`, and `bun build --compile`. Keep Node compatibility only when a future dependency or runtime behavior forces it.
- `vendor/react-devtools-core` is an intentional no-op shim so `bun build --compile` can bundle an Ink-based executable without pulling in the full DevTools package.
