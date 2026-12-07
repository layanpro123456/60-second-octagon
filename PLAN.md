# 60-Second Octagon — Two-Week MVP Plan

**Schedule:** 10 working days  
**Delivery principle:** Every milestone leaves the repository buildable.  
**Suggested daily cadence:** 2–4 small tasks, verify each task, then commit.

## Scope lock

The two-week MVP delivers a playable 60-second bout with placeholder/optimized fighter assets, touch controls, arcade striking, CPU opponent, octagon arena, KO presentation, and best-effort five-second clip export. The full 1,200-person thin-instance crowd and walkout are included as lightweight visual systems, but may use procedural geometry and placeholder art.

## Day 1 — Project foundation

**Goal:** Clean Vite + TypeScript application boots.

- Create Vite TypeScript project and strict compiler configuration.
- Add pinned Babylon.js, loaders, and Havok dependencies.
- Create `#game-canvas`, responsive CSS, and bootstrap.
- Add a minimal Babylon scene, resize handling, and disposal path.

**Verification:** `npm run build`; open in desktop and mobile emulation; no console errors.

## Day 2 — Scene, camera, and arena

**Goal:** A stable octagon arena renders.

- Add scene factory and camera director.
- Add exponential fog, ambient fill, overhead spotlight, and fake light cones.
- Generate eight-sided floor and eight fence panels.
- Add simple ring collision boundary or gameplay bounds.

**Verification:** Confirm exactly eight sides; resize and orientation changes; inspect draw calls.

## Day 3 — Fighter entities and animation

**Goal:** Two fighters can be placed and animated.

- Define fighter contracts and asset manifest.
- Implement fighter factory with placeholder meshes if final assets are unavailable.
- Load animation groups and map idle/guard/walk/jab/cross/hook/kick/KO states.
- Add animation controller and root transforms.

**Verification:** Both fighters load; animations can be triggered; missing asset fallback works.

## Day 4 — Input and gesture recognition

**Goal:** Touch/mouse/keyboard input creates deterministic combat intents.

- Implement Pointer Events gesture sampler.
- Add tap, hold, horizontal swipe, upward swipe, and backward/downward slip recognition.
- Add keyboard fallback and input queue.
- Add controls overlay and touch-action styling.

**Verification:** Test all gestures with mouse and touch emulation; no page scroll on combat surface.

## Day 5 — Combat engine

**Goal:** Strikes, stamina, block, slip, and counter windows work.

- Add attack catalog and combat action timers.
- Implement stamina costs/regeneration and health.
- Implement active hit windows and bone hitbox rig interface.
- Implement overlap resolver and one-hit-per-attack protection.
- Add counter window and damage multiplier.

**Verification:** Unit-test move costs/timing/damage; test block and slip cases; no repeated hit per attack.

## Day 6 — Opponent AI and round flow

**Goal:** A full round can be won or lost.

- Add lightweight opponent decision controller.
- Add telegraph animations and attack selection.
- Add round timer, timeout decision, KO detection, and result model.
- Implement explicit game-state machine and pause/resume.

**Verification:** Start and finish a 60-second round; force KO with a development test command; test timeout and draw.

## Day 7 — KO, Havok, and effects

**Goal:** KO presentation is functional.

- Initialize Havok V2 and create floor/body physics aggregates.
- Implement fighter ragdoll controller for the selected skeleton.
- Add hit-stop and 0.2x time-scale presentation.
- Add close-up camera, camera shake, sweat burst, and crowd hype signal.

**Verification:** Trigger KO repeatedly; confirm no duplicate physics bodies; rematch returns to clean state.

## Day 8 — Crowd and walkout

**Goal:** Arena feels populated and match entry is cinematic.

- Create one low-poly spectator mesh and 1,200+ thin instances.
- Add phased bounce/hype animation with reusable buffers.
- Create `Path3D` walkout route and fighter path-follow controller.
- Add tracking spotlight, skip action, and camera cut.

**Verification:** Confirm no per-spectator scene nodes; inspect draw calls; skip walkout on touch and keyboard.

## Day 9 — Clip recording and mobile polish

**Goal:** User can export a highlight and play on a phone.

- Implement rolling MediaRecorder chunk buffer.
- Add Web Share file capability check and download fallback.
- Add mobile HUD layout, large touch targets, reduced motion, mute, and pause.
- Add performance quality settings and low-end fallback.

**Verification:** Record/export on desktop Chromium and Android Chrome where available; test unsupported API fallback.

## Day 10 — Stabilization and release candidate

**Goal:** Clean build, playable match, measurable performance.

- Run acceptance checklist and fix high-priority defects.
- Test ten rematches and dispose/recreate cycles.
- Measure draw calls, frame time, load time, and crowd count on target device.
- Optimize textures, assets, and hot-path allocations.
- Write README with setup, controls, browser support, known limitations, and attribution.

**Verification:** `npm ci`, `npm run build`, manual smoke test, and no known P0/P1 bugs.

## Milestone gates

| Gate | Must be true before proceeding |
|---|---|
| M1 Foundation | App boots and strict TypeScript build passes |
| M2 Combat vertical slice | Player can strike and damage a target |
| M3 Complete match | CPU opponent, timer, KO, and result all work |
| M4 Presentation | KO slow motion/ragdoll and arena visuals work |
| M5 Shareable MVP | Clip export/fallback works and performance is measured |

## Risk register

| Risk | Mitigation |
|---|---|
| Fighter rig bone names differ | Create an asset manifest and validate required aliases at load time |
| Havok ragdoll setup takes longer than MVP | Keep normal combat animation-driven; implement one validated KO rig first |
| MediaRecorder chunks do not concatenate on a browser | Detect support; use a post-KO five-second recording fallback |
| Mobile GPU cannot sustain target | Lower crowd update rate, disable shadows, reduce render scale and particles |
| Under-3-second load target is missed | Keep first scene procedural; lazy-load optional assets and compress textures |
| Scope expands into grappling/multiplayer | Treat all non-goals as out of scope for this release |

## Realistic GLB Fighter Upgrade (TODO)

Tracked in `TASKS.md` as **Section L (`L01`–`L09`)** (not yet implemented; currently using procedural placeholder fighters):

- Source two free, commercially licensed rigged muscular male fighters (MakeHuman/MPFB2 CC0 or verified Sketchfab CC0/CC-BY) and track attribution in `public/assets/ATTRIBUTION.md`.
- Optimize and export `fighter_blue.glb` and `fighter_red.glb` in Blender (`+Z` forward, `y = 0` feet, `≤ 2–3` meshes, `≤ 1024×1024` PBR textures, `≤ 65` bones).
- Add GLB orientation normalization, animation blending, lightweight PBR environment lighting (IBL), and mobile budget verification (`< 30` draw calls, `< 3s` load).
