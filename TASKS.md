# 60-Second Octagon — Engineering Task Checklist

Tasks are ordered by dependency. An AI coding agent should take one unchecked task at a time, inspect the repository, implement only that task, run the required verification, and report changed files plus test output.

## A. Repository and build foundation

- [x] A01 — Inspect the existing repository and report current files, scripts, and runtime versions without changing code.
- [x] A02 — Create or normalize the Vite + TypeScript project configuration.
- [x] A03 — Enable TypeScript `strict`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, and `noUncheckedIndexedAccess`.
- [x] A04 — Add pinned Babylon.js core and loader dependencies.
- [x] A05 — Add a Babylon-compatible Havok V2 dependency and verify its installed initialization API.
- [x] A06 — Add `dev`, `build`, `preview`, and `typecheck` scripts.
- [x] A07 — Create responsive `index.html` with `#game-canvas` and an accessible loading overlay.
- [x] A08 — Create base CSS for full-viewport canvas, safe-area insets, HUD layer, and touch-action behavior.
- [x] A09 — Add `src/main.ts` and app bootstrap with explicit startup error handling.
- [x] A10 — Verify clean install, typecheck, and production build.

## B. Engine and scene lifecycle

- [x] B01 — Implement `GameConfig.ts` with typed performance and gameplay constants.
- [x] B02 — Implement `Game.ts` as the owner of engine, scene, systems, and lifecycle.
- [x] B03 — Create WebGL2 `Engine` with conservative mobile settings and resize handling.
- [x] B04 — Create `SceneFactory.ts` with camera, clear color, and exponential fog.
- [x] B05 — Implement a `DisposableGroup` for observer tokens and owned disposables.
- [x] B06 — Add a single render/update loop with clamped delta and fixed-step accumulator.
- [x] B07 — Add development-only `SceneInstrumentation`/`EngineInstrumentation`.
- [x] B08 — Add WebGL context lost/restored handling and visible recovery UI.
- [x] B09 — Verify scene disposal and recreation without duplicate render loops.

## C. Arena and lighting

- [x] C01 — Implement octagon vertex generation for exactly eight sides.
- [x] C02 — Build octagon floor mesh and assign one shared material.
- [x] C03 — Build eight fence panel meshes with shared alpha chain-link material.
- [x] C04 — Add padded boundary and corner posts using shared geometry/material where possible.
- [x] C05 — Add simple ring floor physics aggregate and gameplay boundary constraints.
- [x] C06 — Add dark stadium background and exponential fog tuning.
- [x] C07 — Add overhead `SpotLight` and low-cost ambient fill.
- [x] C08 — Add two to four transparent fake volumetric cone meshes.
- [x] C09 — Count draw calls and merge/reuse static geometry where practical.

## D. Fighter setup and animation

- [x] D01 — Define canonical `FighterStats`, `FighterRuntime`, and fighter ID types in `combat/CombatTypes.ts`.
- [x] D02 — Define `FighterAssetManifest` and required bone alias validation.
- [x] D03 — Implement `FighterFactory` with procedural placeholder fallback.
- [x] D04 — Load a fighter model through Babylon.js `SceneLoader`/asset container API.
- [x] D05 — Implement `FighterAnimator` with named animation lookup and safe fallback.
- [x] D06 — Create player and opponent roots with consistent forward orientation.
- [x] D07 — Add idle, guard, walk, strike, hit-react, and KO animation state mapping.
- [x] D08 — Verify both fighters load and can play each mapped animation.

### L. Realistic GLB fighter integration (TODO)

- [ ] L01 — Source two free, commercially licensed rigged muscular male fighter models (MakeHuman/MPFB2 CC0 or verified Sketchfab CC0/CC-BY) and document sources/licenses in `public/assets/ATTRIBUTION.md`.
- [ ] L02 — Prepare and export `public/assets/fighters/fighter_blue.glb` and `fighter_red.glb` in Blender (`+Z` forward, feet at `y = 0`, `1 unit = 1 m`, ≤ 2–3 merged meshes, ≤ 18k triangles, ≤ 1024×1024 PBR textures, ≤ 65 bones).
- [ ] L03 — Verify humanoid skeleton bone naming, skin weights, and root-motion-free animations (`idle`, `guard`, `walk`, `jab`, `cross`, `hook_lead`, `hook_rear`, `head_kick`, `hit_react`, `ko`).
- [ ] L04 — Update `FighterStats.ts` manifests (`modelUrl` with `import.meta.env.BASE_URL`, `isPlaceholder: false`) and extend bone aliases for ragdoll limbs if needed.
- [ ] L05 — Update `FighterFactory.ts` for GLB orientation normalization, clean container disposal on validation failure, and optional shared `AssetContainer` instancing.
- [ ] L06 — Update `FighterAnimator.ts` to add smooth animation cross-fade blending and duration scaling aligned with combat timings.
- [ ] L07 — Add lightweight IBL environment lighting (`environmentTexture`) in `SceneFactory.ts` / `Lighting.ts` for accurate PBR skin and gear rendering on mobile.
- [ ] L08 — Add unit tests for realistic GLB skeleton bone validation and failed-GLB disposal/fallback.
- [ ] L09 — Verify draw calls (< 30), load time (< 3s), and 60 FPS target on desktop and mobile emulation with both GLB fighters loaded.

## E. Input and gestures

- [ ] E01 — Define `GestureSample`, `GestureConfig`, and `CombatAction`.
- [ ] E02 — Implement pointer down/move/up sampling on the canvas overlay.
- [ ] E03 — Recognize tap with configured duration and distance thresholds.
- [ ] E04 — Recognize hold and emit `BLOCK_START`/`BLOCK_END`.
- [ ] E05 — Recognize horizontal swipe and select lead/rear hook.
- [ ] E06 — Recognize upward swipe as head kick.
- [ ] E07 — Recognize downward/backward swipe as slip.
- [ ] E08 — Add keyboard fallback mapping.
- [ ] E09 — Add input queue so UI and combat update consume intents deterministically.
- [ ] E10 — Add controls help overlay and pause controls.
- [ ] E11 — Verify gestures with mouse, touch emulation, and at least one physical phone.

## F. Combat and hit detection

- [ ] F01 — Define typed `AttackDefinition` and attack catalog for jab, cross, hooks, kick, and counter jab.
- [ ] F02 — Implement fighter action phases: startup, active, recovery, idle.
- [ ] F03 — Implement stamina spend, regeneration, and clamping.
- [ ] F04 — Implement attack rejection when stamina is insufficient.
- [ ] F05 — Implement block state and move-specific damage mitigation.
- [ ] F06 — Implement slip state and timed counter window.
- [ ] F07 — Implement counter damage multiplier and expiry.
- [ ] F08 — Implement `BoneHitboxRig` interface and no-op placeholder implementation.
- [ ] F09 — Resolve skeleton bone aliases and attach invisible hand/foot hitboxes.
- [ ] F10 — Update hitbox transforms centrally from bone world matrices.
- [ ] F11 — Implement active-window overlap checks and attack instance IDs.
- [ ] F12 — Prevent more than one hit per target per attack instance.
- [ ] F13 — Implement `DamageResolver` and health clamping.
- [ ] F14 — Add unit tests for move costs, timing, damage, block, slip, and counter rules.
- [ ] F15 — Verify attacks connect only during active windows.

## G. Opponent AI and match state

- [ ] G01 — Define `OpponentIntent` and decision context.
- [ ] G02 — Implement deterministic seeded random helper for testable AI.
- [ ] G03 — Implement opponent decision cadence and intent selection.
- [ ] G04 — Add minimum 250 ms visible telegraph before attack activation.
- [ ] G05 — Add opponent guard, approach, recover, and attack transitions.
- [ ] G06 — Implement `GameState` enum and transition validation.
- [ ] G07 — Implement `GameStateMachine` with terminal `DISPOSED` state.
- [ ] G08 — Implement 60-second round timer and pause/resume behavior.
- [ ] G09 — Implement KO and timeout result calculation including draw tolerance.
- [ ] G10 — Add development-only test controls to force KO and time expiry.
- [ ] G11 — Verify complete player-win, opponent-win, and draw flows.

## H. Havok KO ragdoll and effects

- [ ] H01 — Initialize Havok WASM and `HavokPlugin` with a recoverable error path.
- [ ] H02 — Enable scene physics and create static floor physics body.
- [ ] H03 — Implement `RagdollController` interface for the selected fighter rig.
- [ ] H04 — Configure body aggregates and joints for the validated skeleton.
- [ ] H05 — Capture animated pose and transfer transforms/velocities at KO.
- [ ] H06 — Disable normal combat hitboxes and movement when ragdoll activates.
- [ ] H07 — Implement hit-stop using simulation-time scaling, not render-loop pausing.
- [ ] H08 — Implement 0.2x KO slow motion and close-up camera transition.
- [ ] H09 — Add capped sweat particle burst.
- [ ] H10 — Add subtle camera shake with reduced-motion preference support.
- [ ] H11 — Dispose ragdoll bodies/joints on rematch and verify no duplicates.

## I. Crowd and walkout

- [ ] I01 — Create one low-poly spectator mesh and shared material.
- [ ] I02 — Generate 1,200+ placement matrices in a reusable typed array.
- [ ] I03 — Apply crowd matrices with `thinInstanceSetBuffer("matrix", ...)`.
- [ ] I04 — Add staggered bounce phases and bounded hype amplitude.
- [ ] I05 — Update matrices using reusable buffers or a shader; do not create per-spectator nodes.
- [ ] I06 — Add static crowd fallback for low-performance devices.
- [ ] I07 — Create walkout route points and `Path3D`.
- [ ] I08 — Move fighter along sampled path points and orient to path tangent.
- [ ] I09 — Add walk animation and tracking spotlight target.
- [ ] I10 — Add skip action and camera cut into octagon.
- [ ] I11 — Verify crowd count, draw calls, and walkout skip behavior.

## J. Clip recording and sharing

- [ ] J01 — Define `ClipCaptureOptions` and `ClipExportResult`.
- [ ] J02 — Detect `captureStream` and `MediaRecorder` availability.
- [ ] J03 — Select a supported WebM MIME type using `isTypeSupported`.
- [ ] J04 — Implement one-second chunk capture and retain a bounded five-second buffer.
- [ ] J05 — Implement stop/export flow with Blob assembly and error handling.
- [ ] J06 — Add dedicated post-KO recording fallback if rolling chunks fail browser validation.
- [ ] J07 — Implement `ShareController` using `navigator.canShare({ files })`.
- [ ] J08 — Add download fallback and object URL revocation.
- [ ] J09 — Add one-click clip action to result UI.
- [ ] J10 — Verify export in desktop Chromium and Android Chrome where available.

## K. UI, performance, and release

- [ ] K01 — Implement HUD for health, stamina, timer, and action feedback.
- [ ] K02 — Add responsive mobile layout and 44 px minimum touch targets.
- [ ] K03 — Add mute, pause, controls help, and reduced-motion setting.
- [ ] K04 — Add result screen with rematch and clip export actions.
- [ ] K05 — Add adaptive quality settings for crowd, particles, shadows, and render scale.
- [ ] K06 — Keep active particles below 250 and Havok bodies below 30 outside KO.
- [ ] K07 — Verify draw calls below 30 in the arena scene on the agreed test device.
- [ ] K08 — Run ten rematches and inspect memory/observer/body cleanup.
- [ ] K09 — Verify initial playable load target and lazy-load optional assets.
- [ ] K10 — Write README setup, controls, browser support, asset attribution, and known limitations.
- [ ] K11 — Run clean `npm ci`, `npm run typecheck`, `npm run build`, and acceptance smoke test.
- [ ] K12 — Tag MVP release only after all P0 acceptance criteria pass.
