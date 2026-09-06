# Epic B — Product Hardening / Future Extensions — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use beads-superpowers:subagent-driven-development (recommended) or beads-superpowers:executing-plans to implement this plan task-by-task. Each Task becomes a bead (`bd create -t task --parent <epic-id>`). Steps within tasks use checkbox (`- [ ]`) syntax for human readability.

**Goal:** Turn `docs/onboarding.md`'s vague "Future Extensions" wishlist (richer task/mailbox adapters, background work integration, PTY e2e coverage, transcript search, remote/direct-connect adapters) into concrete, sequenced, independently-closeable work, gated behind two real architectural blockers this epic must fix first.

**Architecture:** Two seams block all five original wishlist items: (1) `QueryEngine.submitTurn` buffers the full event stream and the caller (`REPL.tsx:101`) awaits the whole promise, discarding `assistant-delta` events in practice — no background work is observable today; (2) `App.tsx` provides only a `Metrics` context, with no adapter-injection point — every "richer adapter" would otherwise hardcode itself into a hook. This epic lands the streaming seam (B1) and the adapter-provider seam (B3) first; the five wishlist items then become additive slices behind those seams.

**Tech Stack:** TypeScript, Bun, Ink, `bun test`. New: a component/render-test harness (B0) and a PTY dependency (B8, selected during that task's own spike).

## Global Constraints

- Any task that changes an architecture seam listed in `docs/onboarding.md` "What To Preserve" requires an ADR (per onboarding.md's "Rule Of Thumb"). Tasks below are pre-flagged `· ADR` or `· no ADR` accordingly — this was independently verified during consensus review, not just asserted by the architect.
- `bun run typecheck` and `bun test tests/*.test.ts` must pass after every task. `bun run test:e2e` must pass after any task touching `src/entrypoints/`, `package.json` scripts, or `tests/e2e/`.
- Default-adapter behavior must always render identical output to today's shell — adapters are additive, never a breaking default.
- New ADRs live in `docs/decisions/` per the ADR process, or as numbered files in `docs/adr/` matching this repo's existing convention (`docs/adr/000N-*.md`) — follow the existing convention, do not introduce a second ADR location.

---

### Task B0: Add component/render test infrastructure

**Files:**
- Modify: `package.json` (devDependencies, `test` script if needed)
- Create: `tests/app.render.test.ts`
- Modify: `docs/onboarding.md` (Testing Workflow section)

**Interfaces:**
- Consumes: nothing.
- Produces: a render-testing utility (e.g. `ink-testing-library`) usable by any later test needing to mount a component and assert on rendered output.

**Acceptance Criteria:**
- A render-testing library compatible with Bun's test runner is added as a devDependency.
- A smoke test renders `App` with a child `<Text>` and asserts the rendered frame contains the expected string, running under `bun test`.
- `docs/onboarding.md`'s "Testing Workflow" section gains a line describing component-render tests and where they live.
- `bun test tests/*.test.ts` passes including the new smoke test.

**Dependency:** None — this is a pure addition, and it blocks B3/B4/B5 below (each needs to mount a component in a test).

- [ ] **Step 1:** Evaluate `ink-testing-library` against Bun compatibility (`bun add -d ink-testing-library`, run its own smoke render).
- [ ] **Step 2:** Write `tests/app.render.test.ts`: render `<App initialCwd="." startupNotes={[]} theme="cyan"><Text>hello</Text></App>` and assert the output frame contains `hello`.
- [ ] **Step 3:** Run `bun test tests/app.render.test.ts` — expect FAIL if the library isn't wired correctly, then fix until PASS.
- [ ] **Step 4:** Update `docs/onboarding.md`'s Testing Workflow section.
- [ ] **Step 5:** Commit: `git add package.json tests/app.render.test.ts docs/onboarding.md && git commit -m "test: add ink component-render test harness"`

---

### Task B1: Stream turn events into the store

**ADR required** — amends `docs/adr/0002-repl-query-session-split.md` (changes the turn-submission contract between REPL and QueryEngine).

**Files:**
- Modify: `src/QueryEngine.ts`
- Modify: `src/types.ts`
- Modify: `src/screens/REPL.tsx`
- Modify: `tests/query-engine.test.ts`
- Modify: `tests/e2e/print-mode.test.ts` (add a golden-string assertion; today it only checks `/hello from e2e/`, which cannot prove byte-identical output)

**Interfaces:**
- Consumes: `query()` from `src/query.ts` — unchanged generator shape (owned by Epic A's A7).
- Produces: `submitTurn(args: SubmitTurnArgs, onEvent?: (event: QueryEvent) => void): Promise<SubmitTurnResult>` — new optional callback param; `SubmitTurnResult` shape unchanged, so this task is backward compatible with any caller not yet updated.

**Acceptance Criteria:**
- `submitTurn` accepts an `onEvent` callback and still returns the same `SubmitTurnResult` shape as today.
- `REPL.tsx` wires `onEvent` to push `assistant-delta` updates into the store as they arrive, rendering a `pending` assistant message that updates live — today `REPL.tsx:101` awaits the full promise and only uses `result.messages`, so no delta is ever observed; this task is what makes streaming actually reach the UI.
- Print-mode output (`bun run build && bun run print`) is unchanged; `tests/e2e/print-mode.test.ts` gains a golden-string assertion beyond the current loose regex, proving no regression.
- A `tests/query-engine.test.ts` test asserts `onEvent` is invoked at least twice (i.e. at least one real delta) before the promise resolves.
- An ADR is written amending `docs/adr/0002-repl-query-session-split.md`, documenting the new callback-based streaming contract and why the return shape stayed backward compatible.

- [ ] **Step 1:** Write the failing test in `tests/query-engine.test.ts`: call `submitTurn` with an `onEvent` spy, assert it's called >=2 times before the returned promise resolves.
- [ ] **Step 2:** Run `bun test tests/query-engine.test.ts` — expect FAIL (`onEvent` doesn't exist yet).
- [ ] **Step 3:** Implement `onEvent` in `QueryEngine.submitTurn`, invoking it for each event from the existing `for await` loop.
- [ ] **Step 4:** Wire `REPL.tsx` to pass an `onEvent` that updates a `pending` message in the store per delta.
- [ ] **Step 5:** Add the golden-string assertion to `tests/e2e/print-mode.test.ts`.
- [ ] **Step 6:** Run `bun test tests/*.test.ts && bun run build && bun run test:e2e` — expect PASS.
- [ ] **Step 7:** Write `docs/adr/0005-streaming-turn-events.md` amending 0002.
- [ ] **Step 8:** Commit: `git add src/QueryEngine.ts src/types.ts src/screens/REPL.tsx tests/ docs/adr/0005-streaming-turn-events.md && git commit -m "feat: stream turn events into the store"`

---

### Task B2: Cancellable turns (AbortSignal)

**No ADR** — extends B1's contract, does not change an architecture seam.

**Files:**
- Modify: `src/query.ts`
- Modify: `src/QueryEngine.ts`
- Modify: `src/toolOrchestration.ts`, `src/StreamingToolExecutor.ts` (abort must thread through the tool-execution phase — `query.ts` awaits both before yielding a delta, so a signal that only covers the `delay()` loop would not stop an in-flight tool call)
- Modify: `src/screens/REPL.tsx:124-126`

**Interfaces:**
- Consumes: `submitTurn`'s `onEvent` callback from B1.
- Produces: `query(args, { signal }: { signal?: AbortSignal })` — new optional option; `QueryEngine.submitTurn` exposes an `abort()` method or accepts a caller-supplied `AbortController`.

**Acceptance Criteria:**
- `query()` accepts an `AbortSignal` that both the `delay()` loop and the tool-execution phase (`toolOrchestration`/`StreamingToolExecutor`) respect.
- The `interrupt` keybinding action aborts the live turn (not just sets `statusLine` text as it does today).
- An aborted turn's `pending` assistant message is removed or explicitly marked aborted — never left stuck `pending: true`.
- The abort is caught and handled cleanly — it must not surface as an unhandled promise rejection.
- A test aborts mid-stream during the tool-execution phase (not just during the delay) and asserts the generator closes with no unhandled rejection.

**Dependency:** B1 (needs the streaming/onEvent plumbing to observe partial state before abort).

- [ ] **Step 1:** Write the failing test: start a turn, abort after the first delta, assert the generator closes and no message is left `pending`.
- [ ] **Step 2:** Run `bun test` — expect FAIL.
- [ ] **Step 3:** Thread an `AbortSignal` through `query.ts`'s delay call and through `toolOrchestration`/`StreamingToolExecutor`.
- [ ] **Step 4:** Wire `REPL.tsx`'s `interrupt` action to call abort on the in-flight turn.
- [ ] **Step 5:** Run `bun test tests/*.test.ts` — expect PASS, confirm no unhandled rejection in test output.
- [ ] **Step 6:** Commit: `git add src/query.ts src/QueryEngine.ts src/toolOrchestration.ts src/StreamingToolExecutor.ts src/screens/REPL.tsx tests/ && git commit -m "feat: cancellable turns via AbortSignal"`

---

### Task B3: Runtime adapter provider seam + App.tsx dead-prop resolution

**ADR required — new ADR, not an amendment.** `docs/adr/0001-architecture-spine.md:27` already says "Product customization happens through adapters and registries, not by replacing the shell shape" — this task *implements* that already-stated policy, it does not change the decision. Write a new ADR (`docs/adr/0006-adapter-provider-seam.md`) documenting the concrete adapter-seam design and the no-op-default policy, rather than framing it as an amendment.

**Files:**
- Create: `src/services/adapters/types.ts`
- Modify: `src/components/App.tsx` (also resolves the currently-unused `startupNotes`/`theme` props — confirmed dead: accepted in the props interface but never read in the render body)
- Modify: `src/replLauncher.tsx`

**Interfaces:**
- Consumes: nothing new.
- Produces: `TaskAdapter`, `MailboxAdapter`, `ConnectionAdapter` interfaces; `App(props: { ...; adapters?: Partial<AdapterSet> })` — new optional prop.

**Acceptance Criteria:**
- `TaskAdapter`/`MailboxAdapter`/`ConnectionAdapter` interfaces are defined in `src/services/adapters/types.ts`.
- `App` accepts an optional `adapters` prop defaulting to no-op implementations that reproduce today's exact behavior.
- `App.tsx`'s `startupNotes` and `theme` props are either wired into the render (e.g. `theme` selects a color, `startupNotes` surfaces in a status area) or explicitly removed from the props interface — they must not remain silently accepted-but-unused.
- Zero behavior change with default adapters: all existing tests pass unmodified.
- A test (using B0's render harness) mounts `App` with a fake adapter set and asserts the fake is reachable via context.

**Dependency:** B0 (needs the render-test harness to verify adapter injection via a mount test).

- [ ] **Step 1:** Define `src/services/adapters/types.ts` with the three adapter interfaces and a no-op default implementation for each.
- [ ] **Step 2:** Write the failing test: mount `App` with a fake `TaskAdapter`, assert a child consumer can read it via context.
- [ ] **Step 3:** Run `bun test` — expect FAIL.
- [ ] **Step 4:** Implement the `adapters` prop and context provider in `App.tsx`; resolve the `startupNotes`/`theme` dead-prop question (wire or remove).
- [ ] **Step 5:** Run `bun test tests/*.test.ts` — expect PASS, confirm pre-existing tests are unmodified and still green.
- [ ] **Step 6:** Write `docs/adr/0006-adapter-provider-seam.md` (new ADR, not an amendment to 0001).
- [ ] **Step 7:** Commit: `git add src/services/adapters src/components/App.tsx src/replLauncher.tsx tests/ docs/adr/0006-adapter-provider-seam.md && git commit -m "feat: add runtime adapter provider seam"`

---

### Task B4: Task adapter + task lifecycle in store

**No ADR** — additive store-shape extension (onboarding.md step 5 names this as normal product work).

**Files:**
- Modify: `src/state/AppStateStore.ts:63-66`
- Modify: `src/hooks/useTaskListWatcher.ts`
- Create: `src/services/adapters/taskAdapter.ts`

**Interfaces:**
- Consumes: `TaskAdapter` interface from B3.
- Produces: `store.upsertTask(task)`, `store.setTaskStatus(id, status)`.

**Acceptance Criteria:**
- The store exposes `upsertTask`/`setTaskStatus` mutators.
- Adapter-driven events move a task through `idle` → `running` → `completed`. Note: `useTaskListWatcher.ts:6` already computes `runningCount` correctly today — it reads as `0` only because nothing currently sets any task's status away from `idle`. This task makes that reachable; it is not "fixing a broken counter."
- A test drives a fake `TaskAdapter` and asserts the footer's `runningCount` updates in response.

**Dependency:** B3 (adapter seam), B1 (streaming — task status updates should flow through the same store-update path as turn deltas).

- [ ] **Step 1:** Write the failing test: fake `TaskAdapter` emits a status change, assert `runningCount` becomes nonzero.
- [ ] **Step 2:** Run `bun test` — expect FAIL.
- [ ] **Step 3:** Implement `upsertTask`/`setTaskStatus` in `AppStateStore.ts`; wire a `taskAdapter.ts` implementation that calls them.
- [ ] **Step 4:** Run `bun test tests/*.test.ts` — expect PASS.
- [ ] **Step 5:** Commit: `git add src/state/AppStateStore.ts src/hooks/useTaskListWatcher.ts src/services/adapters/taskAdapter.ts tests/ && git commit -m "feat: task adapter drives task lifecycle in store"`

---

### Task B5: Mailbox adapter + store slice

**No ADR** — additive store-shape extension.

**Files:**
- Modify: `src/types.ts`
- Modify: `src/state/AppStateStore.ts`
- Modify: `src/hooks/useMailboxBridge.ts`
- Modify: `src/components/PromptInput/PromptInputFooterLeftSide.tsx`

**Interfaces:**
- Consumes: `MailboxAdapter` interface from B3.
- Produces: `state.mailbox: { unread: number }`.

**Acceptance Criteria:**
- `mailbox: { unread: number }` is added to `AppState`.
- `useMailboxBridge` reads from the store instead of returning a hardcoded literal.
- The footer renders an unread-count badge, hidden when the count is 0.
- A test: a fake adapter emits an event, assert the badge value updates.

**Dependency:** B3 (adapter seam).

- [ ] **Step 1:** Write the failing test: fake `MailboxAdapter` emits an unread-count event, assert `state.mailbox.unread` updates.
- [ ] **Step 2:** Run `bun test` — expect FAIL.
- [ ] **Step 3:** Add the `mailbox` slice to `AppState`/`AppStateStore.ts`; wire `useMailboxBridge` to read it.
- [ ] **Step 4:** Render the badge in `PromptInputFooterLeftSide.tsx`, hidden at 0.
- [ ] **Step 5:** Run `bun test tests/*.test.ts` — expect PASS.
- [ ] **Step 6:** Commit: `git add src/types.ts src/state/AppStateStore.ts src/hooks/useMailboxBridge.ts src/components/PromptInput/PromptInputFooterLeftSide.tsx tests/ && git commit -m "feat: mailbox adapter and unread badge"`

---

### Task B6: Decide fate of remote/SSH/direct-connect stub hooks

**ADR required** — collapses (or deliberately deletes) three parallel architecture seams into one.

**Files:**
- Modify: `src/hooks/useRemoteSession.ts` (only hook with a real caller today: `PromptInputFooterLeftSide.tsx:10`)
- Modify or delete: `src/hooks/useSSHSession.ts`, `src/hooks/useDirectConnect.ts` (confirmed zero callers anywhere in `src/` today)
- Modify: `src/commands/session/index.ts`

**Interfaces:**
- Consumes: `ConnectionAdapter` interface from B3.
- Produces: whichever hooks survive, now backed by `ConnectionAdapter` instead of a hardcoded `{ enabled: false }`.

**Acceptance Criteria:**
- The ADR explicitly records the decision: either (a) all three hooks collapse behind one `ConnectionAdapter`, with `useSSHSession`/`useDirectConnect` gaining real call sites, or (b) the two zero-caller hooks are deleted as dead code and only `useRemoteSession` is adapter-backed. Pick one — do not leave three parallel unused stubs after this task.
- Whichever hooks survive are backed by the `ConnectionAdapter` from B3, not a hardcoded literal.
- `remote.label` renders in `PromptInputFooterLeftSide.tsx:15` from real adapter state.
- The `/session` command reports live connection state instead of a static string.
- The disabled-by-default case still renders identically to today's output.

**Dependency:** B3 (adapter seam).

- [ ] **Step 1:** `grep -rn "useSSHSession\|useDirectConnect" src/` to confirm zero callers (re-verify at implementation time, not just from this plan).
- [ ] **Step 2:** Decide and document the collapse-vs-delete choice in the ADR.
- [ ] **Step 3:** Implement the chosen option; wire surviving hook(s) to `ConnectionAdapter`.
- [ ] **Step 4:** Update `src/commands/session/index.ts` to report live state.
- [ ] **Step 5:** Run `bun test tests/*.test.ts` — expect PASS, disabled-default output unchanged.
- [ ] **Step 6:** Write `docs/adr/0007-connection-adapter-consolidation.md`.
- [ ] **Step 7:** Commit: `git add src/hooks src/commands/session docs/adr/0007-connection-adapter-consolidation.md && git commit -m "feat: consolidate remote/SSH/direct-connect behind ConnectionAdapter"`

---

### Task B7: Transcript search + jump state

**No ADR** — additive store-shape extension.

**Files:**
- Modify: `src/state/AppStateStore.ts`
- Modify: `src/screens/REPL.tsx:44` (move local `scrollOffset` state into the store)
- Modify: `src/components/VirtualMessageList.tsx`
- Modify: `src/hooks/useVirtualScroll.ts`

**Interfaces:**
- Consumes: nothing new.
- Produces: `state.search: { query: string; matchIds: string[]; activeMatch: number }`; `jumpToMessage(id: string, viewportSize: number): void`.

**Acceptance Criteria:**
- `search: { query, matchIds, activeMatch }` is added to state.
- `jumpToMessage`'s signature explicitly takes `viewportSize` — `REPL.tsx:168` hardcodes `viewportSize={12}` while `VirtualMessageList.tsx` defaults to `10`, so the jump logic cannot correctly land inside `useVirtualScroll`'s actual clamp range without knowing which viewport is live.
- next/prev-match navigation wraps at the ends of `matchIds`.
- A pure store test (no render) asserts `jumpToMessage`'s resulting offset against `useVirtualScroll`'s own clamp logic directly (not a hand-derived expected value).

**Dependency:** None.

- [ ] **Step 1:** Write the failing test: seed a long transcript, call `jumpToMessage(id, 12)`, assert the resulting offset satisfies `useVirtualScroll`'s clamp for that viewport size.
- [ ] **Step 2:** Run `bun test` — expect FAIL.
- [ ] **Step 3:** Add the `search` slice and `jumpToMessage` to `AppStateStore.ts`.
- [ ] **Step 4:** Move `REPL.tsx`'s local `scrollOffset` state into the store, replacing the local `useState`.
- [ ] **Step 5:** Run `bun test tests/*.test.ts` — expect PASS.
- [ ] **Step 6:** Commit: `git add src/state/AppStateStore.ts src/screens/REPL.tsx src/components/VirtualMessageList.tsx src/hooks/useVirtualScroll.ts tests/ && git commit -m "feat: transcript search and jump state"`

---

### Task B8: PTY e2e harness

**ADR required — new ADR, not an amendment.** `docs/adr/0004-testing-strategy.md:24` already says "Interactive e2e coverage can be added later with a PTY harness if needed" — this task fulfills that, it does not change the decision. The actual ADR-worthy content is the exception to `0004:8`'s dependency-light principle if a native PTY dependency (e.g. `node-pty`) turns out to be required. Write a new ADR (`docs/adr/0008-pty-e2e-harness.md`) recording that spike's outcome.

**Files:**
- Create: `tests/e2e/pty-harness.ts`
- Create: `tests/e2e/interactive.test.ts`
- Modify: `package.json` (`test:e2e` script — it currently runs `bun test tests/e2e/*.test.ts` without building `dist/` first; add a build prerequisite)

**Interfaces:**
- Consumes: `dist/main.js` (built artifact).
- Produces: a reusable PTY-spawn-and-drive helper for later interactive e2e tests.

**Acceptance Criteria:**
- The ADR spikes and justifies a specific PTY dependency choice compatible with `bun test` and that does not break `bun build --compile` (no native prebuilt-binary dependency that fights Bun's compile target) — record the chosen approach and at least one rejected alternative, and whether it needs to invoke the dependency-light exception to `docs/adr/0004-testing-strategy.md:8`.
- `test:e2e` (or a pretest step) builds `dist/main.js` before spawning it under the PTY.
- The harness spawns `dist/main.js` under a PTY, sends keystrokes, and waits on rendered output with a timeout.
- A test asserts prompt echo and a `cycle-mode` status change via real terminal output.
- `bun run test:e2e` picks up both e2e files; the new test is stable over 10 consecutive local runs (no flake).

**Dependency:** None. **Sequencing caveat:** if this task lands before B1, its rendering assertions target pre-streaming UI (no `pending`/delta rendering) and will need a follow-up edit once B1 lands — budget for that, it's cheap either ordering.

- [ ] **Step 1:** Spike a PTY dependency (e.g. a WASM/pure-JS option first, falling back to a native one only if required) against `bun test`; record findings.
- [ ] **Step 2:** Write `tests/e2e/pty-harness.ts`: spawn a built binary under a PTY, expose `sendKeys`/`waitForOutput(pattern, timeout)`.
- [ ] **Step 3:** Add a build step to `package.json`'s `test:e2e` script (or a `pretest:e2e` script) that runs `bun run build` first.
- [ ] **Step 4:** Write `tests/e2e/interactive.test.ts`: assert prompt echo and a mode-cycle status change.
- [ ] **Step 5:** Run `bun run test:e2e` ten times in a row locally — expect PASS every time, zero orphaned processes.
- [ ] **Step 6:** Write `docs/adr/0008-pty-e2e-harness.md` (new ADR recording the dependency-choice spike, not an amendment to 0004).
- [ ] **Step 7:** Commit: `git add tests/e2e package.json docs/adr/0008-pty-e2e-harness.md && git commit -m "test: add PTY-based interactive e2e harness"`

---

### Task B9: Interactive search/jump e2e

**No ADR** — test-only, exercises B7 through B8's harness.

**Files:**
- Modify: `tests/e2e/interactive.test.ts` (extends B8's harness)

**Interfaces:**
- Consumes: B8's PTY harness, B7's `jumpToMessage`/`search` state.

**Acceptance Criteria:**
- The harness seeds a transcript longer than the live viewport, using B7's real viewport-aware jump logic.
- Typing a search query marks the active match in rendered PTY output; non-matching messages are unmarked.
- The next-match key moves the viewport so a previously offscreen message becomes visible.
- Wrap-around: next-match past the last hit returns to the first.
- The test exits cleanly — no orphaned PTY process, no timeout — and is stable over 10 consecutive runs.

**Dependency:** B7 (search/jump state must exist), B8 (PTY harness must exist).

- [ ] **Step 1:** Extend `tests/e2e/interactive.test.ts` with a transcript-seeding helper longer than the 12-row viewport.
- [ ] **Step 2:** Drive a search query through the PTY harness; assert the active match is marked in output.
- [ ] **Step 3:** Drive next-match navigation; assert viewport moves and wrap-around works.
- [ ] **Step 4:** Run `bun run test:e2e` ten times — expect PASS every time.
- [ ] **Step 5:** Commit: `git add tests/e2e/interactive.test.ts && git commit -m "test: interactive transcript search/jump e2e coverage"`

---

## Self-Review

**Spec coverage:** All 5 onboarding.md "Future Extensions" items map to tasks: task/mailbox adapters → B4/B5, background work integration → B1/B2, PTY e2e → B8, transcript search/jump tests → B7/B9, remote/direct-connect adapters → B6. Two blocking prerequisite tasks (B0, B3) and B1's streaming foundation were added because the wishlist items are otherwise unimplementable — confirmed by reading `QueryEngine.ts` and `App.tsx` directly during planning, not assumed from the wishlist text.

**Placeholder scan:** No TBD/TODO/vague-handler steps; every step names an exact file/line and exact command.

**Type consistency:** `SubmitTurnArgs`/`SubmitTurnResult`/`QueryEvent` (B1), `TaskAdapter`/`MailboxAdapter`/`ConnectionAdapter` (B3, reused by B4/B5/B6), `jumpToMessage(id, viewportSize)` (B7, reused by B9) are named consistently across every task that references them.

**Dependency graph:** B0 blocks B3 (render-test harness needed for adapter mount tests) — B1 does not depend on B0 since its test is a plain unit test, not a render test. B3 blocks B4/B5/B6. B1 blocks B2 and B4. B7+B8 block B9. Verified two "blocker" claims from the architect review by reading `QueryEngine.ts` and `App.tsx` directly during consensus: `submitTurn` does buffer all events into an array and return them, but the caller (`REPL.tsx:101`) discards `result.events` — so "discarded" describes the effective behavior, not a literal bug in `QueryEngine` itself; the ADR for B1 should describe it that way rather than as a false claim about `QueryEngine`.
