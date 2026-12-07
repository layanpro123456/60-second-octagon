# 60-Second Octagon — Game Specification

**Document status:** MVP implementation baseline  
**Target:** Mobile-first browser game  
**Stack:** Babylon.js, TypeScript, Vite, Havok Physics V2  
**Primary mode:** Single-player arcade bout against a CPU opponent

## 1. Product definition

60-Second Octagon is a compact, replayable MMA-inspired arcade game. A bout lasts one 60-second round. The player wins by knockout or by having more health when the timer expires. The experience prioritizes readable combat, responsive gesture controls, dramatic knockouts, and a frictionless shareable replay.

This is an original arcade game inspired by the broad rules and presentation of MMA. Do not use UFC trademarks, fighter likenesses, broadcast footage, licensed music, or protected logos without the appropriate rights. Use fictional fighters, original UI, and original or licensed assets.

### MVP non-goals

- Online multiplayer, accounts, matchmaking, leaderboards, monetization.
- Full grappling, submissions, ground-and-pound, clinch transitions, or judging rounds.
- Realistic anatomical simulation or fully physical locomotion.
- User-uploaded content or server-side video processing.
- Guaranteed identical physics outcomes across devices.

## 2. Core loop

1. Load the arena and two fictional fighters.
2. Play a short walkout sequence (skippable).
3. Start a 60-second round.
4. Read the opponent's telegraphed attack and choose strike, block, or slip.
5. Manage stamina and exploit counter windows.
6. End on KO or time expiry.
7. Show result, offer replay, and offer a share clip of the last five seconds.

### Match outcomes

```ts
export enum MatchResult {
  PlayerKO = "PLAYER_KO",
  OpponentKO = "OPPONENT_KO",
  TimeDecisionPlayer = "TIME_DECISION_PLAYER",
  TimeDecisionOpponent = "TIME_DECISION_OPPONENT",
  TimeDecisionDraw = "TIME_DECISION_DRAW",
}
```

Health is a normalized value from `0` to `100`. At `0`, the fighter is knocked out. If time expires, compare remaining health; a difference smaller than or equal to `0.5` is a draw.

## 3. Controls

Controls must work with touch, mouse, and keyboard. Touch is the primary target. Use Pointer Events so touch and mouse share one input path.

| Gesture | Action | Rules |
|---|---|---|
| Tap | Jab / cross | Short tap; alternate jab and cross based on combo index |
| Swipe left/right | Hook | Horizontal swipe; direction selects lead/rear hook |
| Swipe up | Head kick | High stamina cost and longer recovery |
| Hold | Block | Hold pointer for at least 120 ms; release to stop blocking |
| Swipe down/back | Slip / counter | A defensive slip; if an incoming strike overlaps the slip window, open a counter window |
| Tap during counter window | Counter strike | Higher damage and hit-stop; consumes additional stamina |
| UI button | Pause / resume | Available outside KO and result sequences |

### Gesture recognition contract

```ts
export type CombatAction =
  | "JAB"
  | "CROSS"
  | "HOOK_LEAD"
  | "HOOK_REAR"
  | "HEAD_KICK"
  | "BLOCK_START"
  | "BLOCK_END"
  | "SLIP"
  | "COUNTER";

export interface GestureSample {
  pointerId: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  startTimeMs: number;
  endTimeMs: number;
  pointerType: "touch" | "mouse" | "pen";
}

export interface GestureConfig {
  tapMaxDurationMs: number;     // 220
  tapMaxDistancePx: number;     // 18
  holdThresholdMs: number;      // 120
  swipeMinDistancePx: number;   // 42
  swipeMaxDurationMs: number;   // 500
}
```

Use normalized screen coordinates for direction classification where possible. Scale pixel thresholds by `window.devicePixelRatio` only after testing on physical devices. Prevent browser page scrolling on the combat surface with CSS `touch-action: none`; do not disable scrolling globally.

### Keyboard fallback

- `J`: jab/cross
- `H`: hook
- `K`: head kick
- `Space`: block
- `A` / `D`: slip left/right
- `Escape`: pause

## 4. Combat model

### Fighter stats

```ts
export interface FighterStats {
  maxHealth: number;       // 100
  maxStamina: number;      // 100
  movementSpeed: number;   // world units per second
  guardMitigation: number; // 0..1
  counterMultiplier: number;
}

export interface FighterRuntime {
  id: "player" | "opponent";
  health: number;
  stamina: number;
  isBlocking: boolean;
  isSlipping: boolean;
  isStunned: boolean;
  isKnockedOut: boolean;
  lastActionAtMs: number;
  comboIndex: number;
}
```

### Baseline move data

| Move | Damage | Stamina | Startup | Active | Recovery |
|---|---:|---:|---:|---:|---:|
| Jab | 5 | 5 | 100 ms | 90 ms | 210 ms |
| Cross | 8 | 8 | 150 ms | 100 ms | 300 ms |
| Lead hook | 9 | 10 | 190 ms | 100 ms | 360 ms |
| Rear hook | 11 | 12 | 230 ms | 110 ms | 420 ms |
| Head kick | 14 | 18 | 340 ms | 120 ms | 600 ms |
| Counter jab | 9 | 7 | 70 ms | 100 ms | 260 ms |

All values are tuning defaults, not claims about real-world force. Apply damage only when the move is in its active phase and the target is in range. A hit may connect once per attack instance.

### Stamina

- Regenerate at `12` points/second while not attacking.
- Regenerate at `5` points/second while blocking.
- No regeneration during attack startup, active, or recovery.
- If stamina is below the move cost, reject the action and play a short exhausted feedback animation.
- Clamp stamina to `[0, 100]`.

### Blocking and slipping

- Blocking reduces incoming body-strike damage by `70%`.
- Blocking reduces head-kick damage by `40%`.
- A successful slip requires the player to be in the slip state when the opponent's active hitbox overlaps the player hurtbox.
- Successful slip opens a `650 ms` counter window.
- Counter damage uses the move's base damage multiplied by `1.5`.
- A counter window expires even if the player does nothing.
- Do not allow block and slip to be active simultaneously.

### Opponent AI

Use a lightweight finite-state opponent controller, not a behavior-tree dependency.

```ts
export type OpponentIntent =
  | "APPROACH"
  | "GUARD"
  | "JAB"
  | "CROSS"
  | "HOOK"
  | "HEAD_KICK"
  | "RECOVER";

export interface OpponentDecisionContext {
  distance: number;
  playerIsAttacking: boolean;
  playerIsBlocking: boolean;
  playerIsSlipping: boolean;
  playerHealth: number;
  opponentHealth: number;
  opponentStamina: number;
  elapsedRoundMs: number;
}
```

Decision cadence: every `250–450 ms` with seeded randomness. Prefer guard when the player is in attack startup, punish repeated blocking with hooks, and occasionally feint by entering a telegraph animation without activating a hitbox. The opponent must visibly telegraph attacks for at least `250 ms`.

## 5. Animation and hit detection

- Use animation-driven combat for normal movement and strikes.
- Hitboxes are short-lived `AbstractMesh`/`Mesh` colliders attached to named skeleton bones through `Bone`/`Skeleton` transforms.
- The attack system owns hitbox activation windows. Animation events may trigger activation, but combat timing must remain testable in code.
- Prefer simple capsule or sphere overlap tests for strike detection; use Havok for rigid-body response and KO ragdoll, not every strike's damage decision.
- Use `scene.onBeforeRenderObservable` or a centralized fixed-step update for hit checks. Avoid one observer per hitbox.
- A target can only receive one hit from a given `attackInstanceId`.

## 6. Knockout presentation

On KO:

1. Freeze normal combat input and AI.
2. Trigger a short hit-stop (`80–120 ms`) using a controlled simulation-time accumulator; do not pause the browser render loop.
3. Switch combat camera to a close-up `ArcRotateCamera` or `UniversalCamera` shot.
4. Set gameplay time scale to `0.2` for approximately `1.5–2.0 s`.
5. Blend from animation pose to Havok ragdoll.
6. Spawn a bounded burst of sweat particles.
7. Play a subtle camera shake and optional crowd reaction.
8. Show result UI and enable clip export after the replay buffer has enough data.

Ragdoll activation is only for the KO state. Normal combat remains animation-driven to keep performance predictable.

## 7. Viral clip sharing

### Required behavior

- Keep a rolling five-second replay buffer.
- Provide a one-tap **Create KO Clip** action after a KO, and a **Share Highlight** action when supported.
- Capture the rendered canvas using `HTMLCanvasElement.captureStream(30)` and `MediaRecorder`.
- Record only the game canvas; do not capture microphone audio.
- Prefer `video/webm;codecs=vp9`, then `video/webm;codecs=vp8`, then browser default supported WebM.
- Use `MediaRecorder.isTypeSupported` before selecting a MIME type.
- If `MediaRecorder` or `captureStream` is unavailable, offer a clear fallback message; do not crash the match.
- Use `navigator.canShare({ files })` where supported. Otherwise create a downloadable Blob URL and expose a normal download action.
- Revoke object URLs after download/share lifecycle ends.

### Five-second rolling capture

The browser MediaRecorder API does not provide a universal way to retroactively export arbitrary earlier frames from a continuously running stream. Implement a bounded chunk buffer using `MediaRecorder.start(1000)` and `dataavailable` events, retain the most recent five one-second chunks, then assemble those chunks into a Blob. Test MIME/container validity on target browsers. If chunk concatenation is unreliable on a browser, record a dedicated five-second post-KO highlight window and label it honestly.

```ts
export interface ClipCaptureOptions {
  durationMs: 5000;
  frameRate: 30;
  mimeTypePreference: string[];
}

export interface ClipExportResult {
  blob: Blob;
  fileName: string;
  mimeType: string;
  durationMs: number;
}
```

Privacy: no upload, analytics, or server storage in MVP. The user explicitly initiates export/share. The clip must not include personal data.

## 8. Arena and presentation

- Darkened stadium with `scene.fogMode = Scene.FOGMODE_EXP2`.
- Eight-sided octagon ring with floor, padded perimeter, and alpha chain-link fence material.
- Use a small number of materials and shared meshes.
- Fake volumetric spotlight cones using transparent meshes and carefully controlled depth/write settings; do not rely on expensive real volumetric scattering.
- Crowd: at least `1,200` spectators via `Mesh.thinInstanceSetBuffer` / thin instances, grouped by shared geometry/material. Animate a compact per-instance matrix buffer or shader attributes; avoid creating 1,200 Babylon.js nodes.
- Crowd hype/bounce uses a low-frequency deterministic sine animation or shader. Stagger phases to avoid synchronized motion.
- Camera flashes use a capped `ParticleSystem` or `GPUParticleSystem` if device support is adequate; default to CPU particle system with a low particle cap.
- Walkout aisle uses `Path3D` to define a route. Move fighter along sampled path points; do not rely on physics locomotion.

## 9. Scene and performance budgets

| Metric | Target | Hard failure threshold |
|---|---:|---:|
| Mid-range mobile frame rate | 60 FPS | sustained below 45 FPS |
| Draw calls | under 30 | over 40 |
| Initial playable load | under 3 s on target test network | over 5 s |
| Crowd | 1,200+ thin instances | individual crowd meshes |
| Active particles | under 250 | unbounded |
| Active Havok bodies | under 30 outside KO | unbounded |
| Texture memory | target under 64 MB | unbounded |
| JS heap growth after 10 replays | no monotonic leak | repeatable growth |

Use compressed textures where supported, lazy-load nonessential walkout/crowd assets, and use low-poly placeholder fighters until licensed/optimized models are available. Avoid blocking initial render on optional assets.

## 10. Accessibility and UX

- Controls help overlay available before the first round and from pause.
- Provide a reduced camera shake setting.
- Do not communicate hit success using color alone; combine animation, sound, and UI.
- Provide mute toggle and a pause action.
- Keep touch targets at least `44 × 44 CSS px`.
- Respect `prefers-reduced-motion` by reducing camera shake and disabling nonessential flashes.

## 11. Acceptance criteria

### Build and launch
- [ ] `npm ci` and `npm run build` succeed from a clean checkout.
- [ ] `npm run dev -- --host 0.0.0.0` launches the game locally.
- [ ] Initial playable arena appears without uncaught console errors.

### Gameplay
- [ ] A match begins at 60 seconds and ends at KO or timeout.
- [ ] All six touch gestures map to the specified actions.
- [ ] Mouse and keyboard fallback controls work.
- [ ] Stamina costs, regeneration, guard mitigation, and counter window are enforced.
- [ ] Attack hitboxes activate only during active frames and cannot multi-hit one target per attack.
- [ ] CPU telegraphs attacks and can be countered.

### KO and sharing
- [ ] KO triggers hit-stop, 0.2x slow motion, close-up camera, ragdoll, and bounded sweat particles.
- [ ] Ragdoll bodies are disposed or returned to a pool after the result/restart.
- [ ] Clip action exports the most recent five seconds where supported, with fallback behavior otherwise.
- [ ] Share/download action is user-initiated and object URLs are revoked.

### Arena and performance
- [ ] Crowd has at least 1,200 thin instances and no per-spectator scene nodes.
- [ ] Octagon has eight sides and translucent chain-link fence.
- [ ] Walkout uses a `Path3D` path and can be skipped.
- [ ] Draw calls remain below 30 on the agreed test device in the arena scene.
- [ ] Ten consecutive rematches do not show monotonic memory growth.

## 12. Definition of done

A feature is done only when its code is implemented, tested or manually verified, documented where necessary, and `npm run build` succeeds. A visual placeholder is acceptable only when clearly labeled and does not falsely imply the feature is complete.
