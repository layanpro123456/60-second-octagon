# AGENTS.md — Rules for AI Coding Agents

These rules are mandatory for every automated or human-assisted code change in this repository.

## 1. Work protocol

1. Read `SPEC.md`, `ARCHITECTURE.md`, `PLAN.md`, and the relevant section of `TASKS.md` before editing.
2. Inspect the existing implementation. Do not assume a task is unimplemented.
3. Select exactly one unchecked task from `TASKS.md`, unless the user explicitly requests a coordinated batch.
4. State the task ID and intended files before making changes.
5. Implement only the selected task. Do not opportunistically refactor unrelated code.
6. Run the narrowest relevant test, then `npm run typecheck` and `npm run build`.
7. Fix errors introduced by the change before reporting completion.
8. Mark a task `[x]` only when implementation and verification are complete.
9. Report changed files, commands run, results, and known limitations.
10. Never claim a feature is complete when it is a stub, placeholder, or unverified.

## 2. TypeScript rules

- `strict: true` is mandatory.
- Also enable `noImplicitOverride`, `noFallthroughCasesInSwitch`, and `noUncheckedIndexedAccess`.
- Do not use `any`. Use `unknown` and narrow it when handling untrusted data.
- Avoid non-null assertions (`!`). If unavoidable at an integration boundary, add a short explanation and validate the value nearby.
- Use explicit return types for exported functions and public class methods.
- Use discriminated unions for stateful data and exhaustive `switch` statements.
- Keep shared interfaces and enums in canonical modules; do not duplicate type declarations.
- Use `import type` for type-only imports.
- No `@ts-ignore`. If a library typing defect requires a suppression, use a narrowly scoped `@ts-expect-error` with a comment explaining the upstream mismatch.
- Do not weaken compiler settings to make a task pass.

## 3. Babylon.js and Havok rules

- Use Babylon.js APIs from the installed, pinned version. Verify signatures in local TypeScript declarations when uncertain.
- Use `HavokPlugin` through Babylon.js physics integration. Do not create a second unmanaged Havok simulation loop.
- Physics is reserved for ring/static collision and KO ragdoll in the MVP. Do not convert every animated strike or spectator into a physics body.
- Normal fighter locomotion and strikes are animation-driven.
- Keep all physics body creation and disposal inside the owning system.
- Do not add physics bodies to crowd instances or decorative meshes.
- Bone names must be resolved through the asset manifest; never silently assume a particular rig's naming convention.
- Combat hit timing is owned by the combat system, not by render-frame timing alone.

## 4. Performance budgets

The following budgets are release constraints:

| Metric | Budget |
|---|---:|
| Draw calls | under 30 target; investigate any scene above 30 |
| Mid-range mobile frame rate | 60 FPS target; sustained below 45 FPS is a defect |
| Initial playable load | under 3 seconds target |
| Spectators | 1,200+ thin instances, not individual scene nodes |
| Active particles | fewer than 250 |
| Havok bodies outside KO | fewer than 30 |
| Crowd animation updates | 15–20 Hz acceptable for CPU path |
| Temporary hot-path allocations | zero recurring allocations where practical |

Rules:

- Reuse `Vector3`, `Matrix`, typed arrays, scratch objects, and temporary collections in per-frame code.
- Do not create closures, arrays, meshes, materials, textures, or observables every frame.
- Use thin instances for repeated crowd geometry.
- Share materials and geometry where possible.
- Keep shadows, post-processing, and particle effects optional/adaptive.
- Avoid expensive real volumetric lighting; use simple transparent cone meshes.
- Do not load optional high-resolution assets before the first playable scene.
- Measure draw calls and frame time; do not state that a budget is met without measurement.

## 5. Memory and disposal hygiene

Every system that allocates resources must own and dispose them.

- Dispose meshes, materials, textures, particle systems, animation groups, physics aggregates, observers, event listeners, and object URLs.
- Remove observable callbacks using the exact observer token returned by Babylon.js.
- Use `AbortController` for DOM listeners where appropriate.
- Do not dispose shared materials/textures from a child that does not own them.
- Revoke `URL.createObjectURL` values after the user finishes download/share or when the owning view is disposed.
- Stop `MediaRecorder` and media tracks during recorder disposal.
- On rematch, ensure old ragdoll bodies/joints and temporary effects are removed or reset.
- Do not retain references to disposed scene objects.
- Test at least ten rematches for monotonic resource growth.

## 6. Architecture and code quality

- Keep modules small and focused; avoid god classes.
- Use dependency injection through constructors or explicit factory parameters for scene-dependent systems.
- Do not import global game state from arbitrary modules.
- Keep DOM UI logic separate from Babylon scene logic.
- Use a single central update loop and explicit state machine.
- Keep combat rules deterministic enough to unit-test.
- Use seeded randomness in AI tests.
- Do not introduce a state-management framework for this MVP.
- Prefer browser-native APIs over dependencies when they satisfy the requirement.

## 7. Dependencies and assets

- Do not add unrequested dependencies.
- Before adding a dependency, explain why built-in platform or existing project APIs are insufficient and ask for approval unless the task explicitly authorizes it.
- Pin dependency versions; avoid floating `latest` versions.
- Do not download assets or use third-party APIs unless the user explicitly authorizes them.
- Do not use copyrighted UFC branding, real fighter likenesses, broadcast clips, or unlicensed music.
- Track asset source, license, and attribution in `public/assets/ATTRIBUTION.md`.
- Procedural placeholders must be clearly labeled as placeholders.

## 8. Input, browser, and privacy rules

- Use Pointer Events for touch/mouse parity.
- Apply `touch-action: none` only to the active combat surface, not the entire document.
- Keep all interactive touch targets at least 44 × 44 CSS px.
- Handle unsupported `MediaRecorder`, `captureStream`, and Web Share APIs without crashing.
- Never capture microphone audio in MVP.
- Never upload recordings or personal data. Sharing is explicitly user-initiated.
- Respect reduced-motion preferences for camera shake and flashing effects.
- Do not prevent normal keyboard accessibility or focus navigation for DOM controls.

## 9. Error handling

- Do not swallow exceptions silently.
- Show recoverable UI errors for engine, asset, physics, and recording failures.
- Use typed error results or narrow caught values as `unknown`.
- Provide a safe placeholder when an optional asset fails.
- Do not leave the game in a half-transitioned state after a failed state change.
- Avoid logging per-frame messages. Development diagnostics should be rate-limited.

## 10. Testing and verification

For every task:

- Add or update unit tests for pure combat, input, and state logic.
- Test state transitions and boundary values.
- Verify mobile layout at narrow viewport sizes.
- Verify unsupported browser API paths with mocks or feature checks.
- Run `npm run typecheck` and `npm run build` after each task.
- If a command cannot run, state exactly why; do not imply it passed.
- For visual/physics work, provide a manual test procedure and record the observed result.
- For performance work, record device/browser, draw calls, FPS/frame time, and crowd instance count.

## 11. Git discipline

- Do not rewrite history, force-push, or delete branches.
- Do not commit secrets, API keys, personal data, or generated video files.
- Keep commits focused and descriptive when the user asks for commits.
- Do not modify lockfiles manually; use the package manager.
- Do not mark a task complete merely because code compiles.

## 12. Completion report format

At the end of each task, report:

```text
Task: A01 — <task title>
Status: Complete | Blocked | Partial

Changed files:
- path/to/file

Verification:
- npm run typecheck — PASS/FAIL/NOT RUN
- npm run build — PASS/FAIL/NOT RUN
- Additional tests/manual checks — ...

Notes:
- Remaining limitations or follow-up task IDs
```
