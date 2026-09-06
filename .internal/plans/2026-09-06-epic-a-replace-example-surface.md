# Epic A — Replace Example Product Surface — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use beads-superpowers:subagent-driven-development (recommended) or beads-superpowers:executing-plans to implement this plan task-by-task. Each Task becomes a bead (`bd create -t task --parent <epic-id>`). Steps within tasks use checkbox (`- [ ]`) syntax for human readability.

**Goal:** De-scaffold the demo/placeholder flavor of `node-console` (a reusable TS/Ink CLI/TUI starter shell) — remove leftover "example"/"placeholder" naming, dead example state, and simulated copy from the code paths onboarding.md flags as "What To Replace First" — while preserving every architecture seam onboarding.md flags as "What To Preserve."

**Architecture:** No target downstream product has been chosen yet, so this epic does not invent product-specific behavior. It neutralizes the demo framing (renamed types, non-"example" ids/strings) while keeping the exact same functional shape (registries, event-loop contract, store contract) so a real product can later drop in real content without re-deriving the seams.

**Tech Stack:** TypeScript, Bun, Ink (React for terminals), `bun test`.

## Global Constraints

- Preserve every seam listed in `docs/onboarding.md` "What To Preserve": the `main.tsx` entry spine, the App → REPL → QueryEngine → query split, the `src/state/` external store boundary, the `commands.ts`/`tools.ts` registry pattern, the `VirtualMessageList`/`useVirtualScroll`/`src/ink/` virtualization seam, and the `runCli()` test boundary.
- No task may require choosing a specific downstream product identity. Replace placeholder/example flavor with generic, honest, non-"example" content — not invented product features.
- `bun run typecheck` and `bun test tests/*.test.ts` must pass after every task. `bun run build && bun run test:e2e` must pass after any task touching `src/query.ts`, `src/entrypoints/`, or command/tool registries.
- Do not touch `src/hooks/useRemoteSession.ts`, `useSSHSession.ts`, `useDirectConnect.ts`, `useMailboxBridge.ts`, or `src/components/App.tsx`'s `startupNotes`/`theme` props — those are explicitly owned by Epic B (tasks B3/B5/B6); duplicating work here would conflict with Epic B's adapter-seam redesign.

---

### Task A1: Replace example onboarding + trust-gate copy

**Files:**
- Modify: `src/components/Onboarding.tsx:7-9`
- Modify: `src/interactiveHelpers.tsx:28-29`

**Interfaces:**
- Consumes: nothing new.
- Produces: nothing new — copy-only change, no signature changes.

**Acceptance Criteria:**
- No occurrence of `example`, `replaceable`, `placeholder`, `reusable`, `seams`, or `demo` (case-insensitive) remains in either file.
- The literal `"Reusable TUI Shell"` branding string at `interactiveHelpers.tsx:28` is replaced with neutral, non-branded copy (or pulled from a named constant).
- The first-run trust-gate rendering structure in `interactiveHelpers.tsx` is unchanged (same component boundary, same gate logic).
- `bun run typecheck` and `bun test tests/*.test.ts` pass.

- [ ] **Step 1:** Read `src/components/Onboarding.tsx` and `src/interactiveHelpers.tsx` in full; list every matching string from the forbidden set above.
- [ ] **Step 2:** Replace each with generic copy that describes the shell without demo framing (e.g. swap "Reusable TUI Shell" for a name pulled from `package.json`'s `name` field, or a neutral literal — do not invent a product name).
- [ ] **Step 3:** Run `bun run typecheck` — expect PASS.
- [ ] **Step 4:** Run `bun test tests/*.test.ts` — expect PASS (no test currently asserts on this copy; confirm none newly fail).
- [ ] **Step 5:** Commit: `git add src/components/Onboarding.tsx src/interactiveHelpers.tsx && git commit -m "chore: de-scaffold onboarding/trust-gate copy"`

---

### Task A2: Replace prompt help grammar

**Files:**
- Modify: `src/components/PromptInput/PromptInputHelpMenu.tsx:7-12`

**Interfaces:**
- Consumes: nothing.
- Produces: nothing new.

**Acceptance Criteria:**
- The help menu lists only sigils actually parsed somewhere in the codebase. Today only `/` is parsed (`findCommand` in `src/screens/REPL.tsx:22-28`); `!`, `@`, `&`, and `btw` have zero parsing implementations anywhere in `src/` — confirmed by grep. Remove those four entries; do not invent parsing for them in this task.
- No "Example interaction grammar" header text remains.
- The component is still rendered by `REPL.tsx:170` inside `OffscreenFreeze` — no consumer change.
- `bun run typecheck` passes.

- [ ] **Step 1:** `grep -rn "'!'\|'@'\|'&'\|btw" src/` to confirm zero implementations outside the help menu copy itself.
- [ ] **Step 2:** Edit `PromptInputHelpMenu.tsx` to remove the four unimplemented sigil entries and the "Example interaction grammar" header.
- [ ] **Step 3:** Run `bun run typecheck` — expect PASS.
- [ ] **Step 4:** Manually launch `bun run dev`, press the help-toggle keybinding, confirm the menu renders only the `/` entry cleanly.
- [ ] **Step 5:** Commit: `git add src/components/PromptInput/PromptInputHelpMenu.tsx && git commit -m "fix: help menu only lists implemented sigils"`

---

### Task A3: Replace footer placeholder fallback

**Files:**
- Modify: `src/components/PromptInput/PromptInputFooter.tsx:11`

**Interfaces:**
- Consumes: nothing.
- Produces: nothing new.

**Acceptance Criteria:**
- The literal `'replace footer examples'` fallback string is replaced with real help-hint fallback text (e.g. a static `'? for shortcuts'`-style hint, consistent with the `showHelpHint` true-branch `'? shortcuts'`).
- `PromptInputFooterLeftSide`'s `useAppState`/`useTaskListWatcher`/`useRemoteSession` subscriptions are untouched — this task does not depend on A6 or Epic B: `useRemoteSession()` always returns `{enabled: false}` today, so the sibling `remote.label ?? 'example'` branch at `PromptInputFooterLeftSide.tsx:15` never renders — it is out of scope for this task (owned by Epic B's B6).
- `bun run typecheck` passes.

- [ ] **Step 1:** Edit `PromptInputFooter.tsx:11`, replacing `'replace footer examples'` with real fallback copy.
- [ ] **Step 2:** Run `bun run typecheck` — expect PASS.
- [ ] **Step 3:** Run `bun run dev`, toggle `showHelpHint` false (or inspect the component tree) to visually confirm the fallback text renders.
- [ ] **Step 4:** Commit: `git add src/components/PromptInput/PromptInputFooter.tsx && git commit -m "fix: replace placeholder footer fallback text"`

---

### Task A4: Replace slash command set + hardcoded shortcuts

**Files:**
- Modify: all 11 of `src/commands/{config,help,keybindings,model,permissions,plan,resume,session,status,theme,vim}/index.ts`
- Modify: `src/commands.ts`
- Modify: `src/keybindings/defaultBindings.ts:28-29`
- Modify: `src/entrypoints/cli.ts` (default `--prompt` sample text)
- Modify: `src/screens/REPL.tsx:125,143-147`

**Interfaces:**
- Consumes: `SlashCommandDefinition` type from `src/types.ts` (unchanged shape: `{id, run}`).
- Produces: `getCommands(): SlashCommandDefinition[]` — same signature, same single-registry-array contract.

**Acceptance Criteria:**
- No command's `run()` returns an `"Example ... command:"`-shaped string.
- `getCommands()` remains the single array-returning registry — do not inline command logic into `REPL.tsx`.
- `REPL.tsx:143-147`'s hardcoded `setPrompt('/model')` / `setPrompt('/config')` shortcuts still resolve to real command ids present in the registry after the rename pass.
- `REPL.tsx:125`'s `'Interrupted example work'` status string is replaced with real interrupt messaging.
- `cli.ts`'s default `--prompt` sample (`'teach me how to replace this shell'`, used by the `print` npm script) is replaced or intentionally documented as sample text.
- `findCommand` (`REPL.tsx:22-28`) still matches by exact `id`.
- `bun run typecheck` and `bun test tests/*.test.ts` pass; `bun run build && bun run test:e2e` passes.

*Rationale for keeping this a single bead:* 11 files of near-identical 8-line shape, plus 3 call sites that must move in lockstep (`defaultBindings.ts`, `REPL.tsx`, `cli.ts`) — splitting would orphan the shared registry/keybinding updates mid-flight.

- [ ] **Step 1:** `grep -n "Example" src/commands/*/index.ts src/entrypoints/cli.ts src/screens/REPL.tsx` to enumerate every occurrence before editing.
- [ ] **Step 2:** Edit each of the 11 `run()` implementations to drop the `"Example ... command:"` framing while preserving each command's `id`.
- [ ] **Step 3:** Edit `REPL.tsx:125` and confirm `REPL.tsx:143-147` still reference valid ids after Step 2 (no id renames without updating both sides).
- [ ] **Step 4:** Edit `cli.ts`'s default prompt sample text.
- [ ] **Step 5:** Run `bun run typecheck && bun test tests/*.test.ts` — expect PASS.
- [ ] **Step 6:** Run `bun run build && bun run test:e2e` — expect PASS.
- [ ] **Step 7:** Commit: `git add src/commands src/commands.ts src/keybindings/defaultBindings.ts src/entrypoints/cli.ts src/screens/REPL.tsx && git commit -m "fix: de-scaffold slash command set and hardcoded shortcuts"`

---

### Task A5: Replace tool implementations

**Files:**
- Modify: `src/tools.ts` (all 36 lines)

**Interfaces:**
- Consumes: nothing new.
- Produces: `getAllBaseTools()` and `assembleToolPool()` — same exported signatures, consumed by `QueryEngine.ts:21` and `REPL.tsx:5,41`.

**Acceptance Criteria:**
- No `echo-example` / `files-example` / `mutation-example` tool ids remain.
- `getAllBaseTools()` and `assembleToolPool()` remain exported with unchanged signatures.
- At least one tool keeps `concurrencySafe: false`, and a new test exercises the serialized-execution path for it (none exists today).
- `bun run typecheck` passes.

- [ ] **Step 1:** Read `src/tools.ts` in full; rename each tool id away from the `-example` suffix while preserving its `concurrencySafe` flag and behavior shape.
- [ ] **Step 2:** Write a test asserting the `concurrencySafe: false` tool is actually executed serially (not concurrently) by whatever consumes `assembleToolPool()`'s pool — add to `tests/query-engine.test.ts` or a new `tests/tools.test.ts`.
- [ ] **Step 3:** Run `bun test tests/*.test.ts` — expect the new test to FAIL first if the serialization path isn't exercised yet, then PASS once confirmed.
- [ ] **Step 4:** Run `bun run typecheck` — expect PASS.
- [ ] **Step 5:** Commit: `git add src/tools.ts tests/ && git commit -m "fix: de-scaffold tool ids, add concurrency-safety test"`

---

### Task A6: Resolve dead example state and Example* types

**Files:**
- Modify: `src/types.ts:15-29`
- Modify: `src/state/AppStateStore.ts:3-5,15-17,57,64-65`
- Modify: `src/context.ts:8`

**Interfaces:**
- Consumes: nothing new.
- Produces: renamed domain types replacing `ExampleTask`/`ExampleRemoteState`/`ExampleSuggestion`.

**Acceptance Criteria:**
- `ExampleTask`, `ExampleRemoteState`, `ExampleSuggestion` are renamed to domain-neutral types, with every import site updated (`AppStateStore.ts:3-5` is the only current import site — confirm via grep before editing).
- `state.suggestions` and `state.remote` (confirmed zero read-consumers today — `PromptInputFooterLeftSide.tsx` reads from the `useRemoteSession()` hook, not from `AppState`) get an explicit decision recorded in the commit message: either deleted from `AppState`/`types.ts` as dead code, or kept and annotated as reserved for Epic B's B5/B6 adapter wiring. Do not leave them silently ambiguous.
- The seed message at `AppStateStore.ts:57` and seed tasks at `AppStateStore.ts:64-65` are replaced with non-"example" content.
- `AppStateStore`'s subscribe/notify contract is unchanged — `tests/state.test.ts` passes **unmodified** (no edits to that test file) as proof.
- `bun run typecheck` passes.

- [ ] **Step 1:** `grep -rn "ExampleTask\|ExampleRemoteState\|ExampleSuggestion\|state.suggestions\|state.remote" src/` to enumerate every site.
- [ ] **Step 2:** Decide and document (in the commit message) the fate of `suggestions`/`remote`: delete or reserve-for-Epic-B.
- [ ] **Step 3:** Rename the three `Example*` types in `types.ts`, updating `AppStateStore.ts` and `context.ts` import sites.
- [ ] **Step 4:** Replace the seed message/tasks in `AppStateStore.ts:57,64-65`.
- [ ] **Step 5:** Run `bun test tests/state.test.ts` — expect PASS with zero diff to that test file.
- [ ] **Step 6:** Run `bun run typecheck` — expect PASS.
- [ ] **Step 7:** Commit: `git add src/types.ts src/state/AppStateStore.ts src/context.ts && git commit -m "fix: rename Example* types, resolve dead suggestions/remote state"`

---

### Task A7: Replace response generation

**Files:**
- Modify: `src/query.ts` (`buildExampleReply:6-19`, positional `slice(0,2)`/`slice(0,1)` at `:25,32`)

**Interfaces:**
- Consumes: `context.tools` from `QueryEngine.ts:21` (via `assembleToolPool()`, whose ids changed in A5).
- Produces: `query()` — unchanged signature, still an `AsyncGenerator<QueryEvent>` yielding `status` → `assistant-delta`* → `assistant-complete`. (Epic B's B1 changes how the *caller* consumes this generator, not this shape.)

**Acceptance Criteria:**
- `buildExampleReply` is removed or renamed away from "Example" framing.
- `query()`'s yield shape (`status` → `assistant-delta`* → `assistant-complete`) is unchanged.
- The positional `context.tools.slice(0, 2)` / `slice(0, 1)` lookups are replaced with id/capability-based lookup so A5's tool renames don't silently misroute behavior.
- `tests/query-engine.test.ts`, `tests/main.test.ts`, and `tests/e2e/print-mode.test.ts` (via `bun run build && bun run test:e2e`) all assert the prompt echoes into the reply — either preserve that echo behavior, or update all three tests deliberately in this same task (not partially).
- `bun test tests/*.test.ts` and `bun run build && bun run test:e2e` both pass.

**Dependency:** A5 must land first — the positional slice reads `context.tools` by array position, so reordering/renaming tools in A5 before this fix ships would silently misroute tool selection.

- [ ] **Step 1:** Confirm A5 is merged; re-run `bun test tests/*.test.ts` to get a clean baseline.
- [ ] **Step 2:** Read `src/query.ts` in full; replace `context.tools.slice(0,2)`/`slice(0,1)` with a lookup by tool `id` or a capability field.
- [ ] **Step 3:** Remove/rename `buildExampleReply`, preserving the prompt-echo behavior the three tests assert on (or update all three deliberately).
- [ ] **Step 4:** Run `bun test tests/*.test.ts` — expect PASS.
- [ ] **Step 5:** Run `bun run build && bun run test:e2e` — expect PASS.
- [ ] **Step 6:** Commit: `git add src/query.ts tests/ && git commit -m "fix: replace positional tool slicing and example reply builder"`

---

### Task A8: Replace simulated startup-note copy

**Files:**
- Modify: `src/entrypoints/init.ts` (`warmNetwork`/`warmWorkspace` return strings)

**Interfaces:**
- Consumes: nothing new.
- Produces: `initializeEntrypoint(): Promise<InitArtifacts>` — unchanged shape (`{cwd, startupNotes, deferredPrefetches}`).

**Acceptance Criteria:**
- The `'network preconnect simulated'` / `'workspace scan simulated'` placeholder strings are replaced with honest status text — keep "simulated" framing only if the work genuinely remains a stub; otherwise describe what actually happens.
- `initializeEntrypoint()`'s return shape is unchanged.
- Note: `App.tsx`'s `startupNotes`/`theme` props are currently accepted but unused (dead) downstream — that cleanup is owned by Epic B's B3 (`App.tsx` provider-seam rewrite). Do not duplicate it here.
- `bun run typecheck` passes.

- [ ] **Step 1:** Edit `warmNetwork()`/`warmWorkspace()` return strings in `src/entrypoints/init.ts`.
- [ ] **Step 2:** Run `bun run typecheck` — expect PASS.
- [ ] **Step 3:** Run `bun test tests/main.test.ts` — expect PASS (unaffected, confirms no regression).
- [ ] **Step 4:** Commit: `git add src/entrypoints/init.ts && git commit -m "fix: replace simulated startup-note copy"`

---

## Self-Review

**Spec coverage:** All 6 items from `docs/onboarding.md` "What To Replace First" map to tasks: onboarding copy → A1, help grammar → A2, slash commands → A4, tools → A5, query behavior → A7, status/footer wording → A3. Two items were added after critic review of items the architect found were missed by that list: dead `Example*` state/types (A6) and simulated init copy (A8) — both still literally "example" content per the README's reuse-strategy framing, just not named explicitly in onboarding.md's bullet list.

**Placeholder scan:** No TBD/TODO/"add error handling"-style steps remain; every step names an exact file, exact string, and exact command.

**Type consistency:** `SlashCommandDefinition`, `getCommands()`, `getAllBaseTools()`, `assembleToolPool()`, `QueryEvent`, `AppStateStore` names are used consistently across A4/A5/A6/A7's Interfaces blocks — matches actual source (verified by reading each file directly during planning, not inferred).

**Dependency graph:** Only real edge is A5 → A7 (positional tool slicing). The originally-proposed A4 → A2 and A6 → A3 edges were verified false during consensus review (A2's sigils aren't implemented by any command; A3's `remote.label` branch is dead code since `useRemoteSession()` always returns `enabled: false`) and were removed.
