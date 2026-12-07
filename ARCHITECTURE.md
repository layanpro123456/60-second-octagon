# 60-Second Octagon — Technical Architecture

## 1. Technology baseline

- Vite + TypeScript with `strict: true`.
- Babylon.js core packages: `@babylonjs/core`, `@babylonjs/loaders`.
- Havok integration: `@babylonjs/havok` and the official Havok WASM runtime package/version compatible with the selected Babylon.js release.
- Browser APIs: Pointer Events, MediaRecorder, `HTMLCanvasElement.captureStream`, Web Share API.
- No UI framework required for MVP; use DOM overlays for menus/HUD and Babylon.js for the 3D scene.

Pin Babylon.js and Havok package versions together. Confirm the exact package API against the installed version rather than copying code from a different Babylon.js release.

## 2. Repository structure

```text
60-second-octagon/
├── public/
│   ├── assets/
│   │   ├── fighters/
│   │   ├── arena/
│   │   ├── audio/
│   │   └── textures/
│   └── favicon.svg
├── src/
│   ├── app/
│   │   ├── bootstrap.ts
│   │   ├── Game.ts
│   │   └── GameConfig.ts
│   ├── scene/
│   │   ├── SceneFactory.ts
│   │   ├── ArenaBuilder.ts
│   │   ├── CameraDirector.ts
│   │   ├── Lighting.ts
│   │   └── WalkoutController.ts
│   ├── fighters/
│   │   ├── Fighter.ts
│   │   ├── FighterFactory.ts
│   │   ├── FighterAnimator.ts
│   │   ├── BoneHitboxRig.ts
│   │   ├── FighterStats.ts
│   │   └── RagdollController.ts
│   ├── combat/
│   │   ├── CombatSystem.ts
│   │   ├── AttackCatalog.ts
│   │   ├── HitDetection.ts
│   │   ├── DamageResolver.ts
│   │   ├── OpponentAI.ts
│   │   └── CombatTypes.ts
│   ├── input/
│   │   ├── GestureRecognizer.ts
│   │   ├── InputController.ts
│   │   └── InputTypes.ts
│   ├── crowd/
│   │   ├── CrowdSystem.ts
│   │   └── CrowdData.ts
│   ├── effects/
│   │   ├── SweatEffect.ts
│   │   ├── CameraFlashSystem.ts
│   │   └── HitFeedback.ts
│   ├── sharing/
│   │   ├── ClipRecorder.ts
│   │   └── ShareController.ts
│   ├── game-state/
│   │   ├── GameStateMachine.ts
│   │   └── GameState.ts
│   ├── ui/
│   │   ├── Hud.ts
│   │   ├── MenuView.ts
│   │   └── ResultView.ts
│   ├── utils/
│   │   ├── DisposableGroup.ts
│   │   ├── MathUtils.ts
│   │   └── PerformanceMonitor.ts
│   ├── styles/
│   │   └── main.css
│   └── main.ts
├── tests/
│   ├── combat/
│   ├── input/
│   └── state/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## 3. Core TypeScript contracts

```ts
import type {
  AbstractMesh,
  AnimationGroup,
  Engine,
  HavokPlugin,
  Scene,
  Skeleton,
  TransformNode,
  Vector3,
} from "@babylonjs/core";

export enum GameState {
  BOOT = "BOOT",
  MENU = "MENU",
  WALKOUT = "WALKOUT",
  ROUND_INTRO = "ROUND_INTRO",
  FIGHTING = "FIGHTING",
  HIT_STOP = "HIT_STOP",
  KNOCKOUT = "KNOCKOUT",
  RESULT = "RESULT",
  PAUSED = "PAUSED",
  DISPOSED = "DISPOSED",
}

export interface GameContext {
  engine: Engine;
  scene: Scene;
  havok: HavokPlugin;
  player: Fighter;
  opponent: Fighter;
  elapsedRoundMs: number;
  remainingRoundMs: number;
}

export interface Fighter {
  id: "player" | "opponent";
  root: TransformNode;
  visualRoot: TransformNode;
  meshes: AbstractMesh[];
  skeleton?: Skeleton;
  animations: Map<string, AnimationGroup>;
  stats: FighterRuntime;
  hitboxRig: BoneHitboxRig;
  ragdoll: RagdollController;
}

export interface HitboxDefinition {
  id: string;
  boneName: string;
  radius: number;
  localOffset: Vector3;
  damageScale: number;
}

export interface ActiveHitbox {
  attackInstanceId: number;
  ownerId: "player" | "opponent";
  targetId: "player" | "opponent";
  moveId: CombatAction;
  mesh: AbstractMesh;
  activeUntilMs: number;
  alreadyHit: Set<string>;
}

export interface BoneHitboxRig {
  attach(skeleton: Skeleton, definitions: HitboxDefinition[]): void;
  setAttackActive(attackInstanceId: number, move: CombatAction, active: boolean): void;
  update(): void;
  dispose(): void;
}

export interface RagdollController {
  build(skeleton: Skeleton, scene: Scene, plugin: HavokPlugin): void;
  activateFromCurrentPose(): void;
  setEnabled(enabled: boolean): void;
  dispose(): void;
}

export interface GameSystem {
  update(deltaMs: number): void;
  dispose(): void;
}
```

`FighterRuntime` and `CombatAction` are defined in `SPEC.md`; move their canonical declarations into `combat/CombatTypes.ts` during implementation to avoid duplicate definitions.

## 4. Bootstrap and Havok V2

Initialize the engine and scene once. Use `Engine` or `WebGPUEngine` only after capability checks; the MVP default should be `Engine` for broad WebGL2 compatibility.

```ts
import {
  Engine,
  HavokPlugin,
  Scene,
  Vector3,
} from "@babylonjs/core";
import HavokPhysics from "@babylonjs/havok";

const canvas = document.querySelector<HTMLCanvasElement>("#game-canvas");
if (!canvas) throw new Error("Missing #game-canvas");

const engine = new Engine(canvas, true, {
  preserveDrawingBuffer: false,
  stencil: true,
  antialias: false,
  powerPreference: "high-performance",
});

const scene = new Scene(engine);
scene.gravity = new Vector3(0, -9.81, 0);

const havokInstance = await HavokPhysics();
const havokPlugin = new HavokPlugin(true, havokInstance);
scene.enablePhysics(scene.gravity, havokPlugin);
```

Treat this as a version-sensitive integration sketch. Verify the installed Havok package's import and initialization shape. Do not block the first loading screen on optional crowd or walkout assets. If Havok WASM fails to initialize, show a recoverable error and allow a non-physics practice mode only if explicitly implemented.

Use Havok V2 through Babylon.js `HavokPlugin`. Use `PhysicsAggregate` / `PhysicsShapeType` for simple rigid bodies where supported by the installed version. Keep physics bodies limited to floor, ring boundaries, and KO ragdoll. Use collision groups/masks to prevent ragdoll bodies colliding with irrelevant decorative geometry.

## 5. Scene graph

```text
Scene
├── __environment
│   ├── arenaRoot
│   │   ├── octagonFloor
│   │   ├── paddedBoundary
│   │   ├── fenceSegments[8]
│   │   ├── cornerPosts
│   │   └── walkoutAisle
│   ├── crowdRoot
│   │   └── crowdThinInstanceMesh (1,200+ instances)
│   ├── lightingRoot
│   │   ├── ambientFill
│   │   ├── overheadSpot
│   │   ├── fakeVolumeCone[2..4]
│   │   └── cameraFlashEmitter
│   └── fog/background
├── __fighters
│   ├── playerRoot
│   │   ├── visualRoot
│   │   │   └── imported fighter mesh + skeleton
│   │   └── hitboxRoot
│   └── opponentRoot
│       ├── visualRoot
│       └── hitboxRoot
├── __effects
│   ├── sweatParticles
│   └── hitFeedback
└── __debug (development only)
```

Use named root `TransformNode`s to make ownership and disposal explicit. Keep debug meshes disabled in production builds.

## 6. Octagon construction

Generate eight perimeter points around a radius `r`:

```ts
const sides = 8;
const points = Array.from({ length: sides }, (_, i) => {
  const angle = (Math.PI * 2 * i) / sides + Math.PI / 8;
  return new Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
});
```

Create floor geometry from a triangulated polygon or a simple octagonal custom mesh. Create eight fence panels between adjacent points. Reuse one fence material with alpha and a tiled chain-link texture. Use thin geometry and avoid double-sided rendering unless required. Add a simple collider for the ring floor and low boundary only; the fence can be visual-only in MVP if fighter movement is constrained by gameplay bounds.

## 7. Bone-attached hitbox rig

- Resolve bone names once after the fighter skeleton loads.
- Required bone mapping: `mixamorig:RightHand`, `mixamorig:LeftHand`, `mixamorig:RightFoot`, `mixamorig:LeftFoot`, plus head/chest hurtbox anchors. Asset bone names may differ; normalize them in a fighter asset manifest.
- Create invisible sphere/capsule meshes under a dedicated hitbox root.
- Update collider world positions from the bone's world matrix each simulation step.
- If using `Bone.getTransformNode()` in the installed Babylon.js version, parent a collider to that transform node and apply a local offset. Otherwise compute the bone absolute transform matrix and update the collider transform explicitly.
- Do not rely on render-frame animation events alone for collision timing. Drive active windows from the attack timeline.
- Keep a per-attack `Set<string>` of already-hit fighter IDs to prevent repeated damage.

Example asset manifest:

```ts
export interface FighterAssetManifest {
  id: string;
  modelUrl: string;
  skeletonBoneAliases: {
    leftHand: string[];
    rightHand: string[];
    leftFoot: string[];
    rightFoot: string[];
    head: string[];
    chest: string[];
  };
  animationUrls: Record<string, string>;
}
```

## 8. Combat update order

Use one central update loop with a fixed simulation step and render interpolation.

1. Read input events and enqueue combat intents.
2. Advance game-state machine.
3. Update fighter action timers and animation groups.
4. Update bone-attached hitbox transforms.
5. Resolve overlaps and apply damage once per attack instance.
6. Update opponent decision timer.
7. Regenerate stamina and update round clock.
8. Update camera/effects/UI.

For a first MVP, a clamped delta update is acceptable. For physics, call the Babylon.js physics step through the scene's supported engine integration; do not manually step the Havok world in parallel with Babylon.js.

```ts
const FIXED_STEP_MS = 1000 / 60;
const MAX_FRAME_DELTA_MS = 100;
let accumulatorMs = 0;

function updateFrame(deltaMs: number): void {
  accumulatorMs += Math.min(deltaMs, MAX_FRAME_DELTA_MS);
  while (accumulatorMs >= FIXED_STEP_MS) {
    game.update(FIXED_STEP_MS);
    accumulatorMs -= FIXED_STEP_MS;
  }
  scene.render();
}
```

If the render loop drops frames, cap catch-up iterations to avoid a spiral of death and record the dropped simulation time in development diagnostics.

## 9. State machine

```mermaid
stateDiagram-v2
    [*] --> BOOT
    BOOT --> MENU: assets ready
    MENU --> WALKOUT: start match
    WALKOUT --> ROUND_INTRO: path complete or skip
    ROUND_INTRO --> FIGHTING: bell / countdown complete
    FIGHTING --> HIT_STOP: confirmed heavy hit
    HIT_STOP --> FIGHTING: hit-stop elapsed and no KO
    FIGHTING --> KNOCKOUT: health reaches zero
    HIT_STOP --> KNOCKOUT: KO confirmed
    FIGHTING --> RESULT: timer reaches zero
    KNOCKOUT --> RESULT: KO presentation complete
    RESULT --> MENU: rematch / exit
    FIGHTING --> PAUSED: pause requested
    PAUSED --> FIGHTING: resume
    MENU --> DISPOSED: unload
    RESULT --> DISPOSED: unload
```

State transitions must be explicit and validated. `PAUSED` stores the previous resumable state; pause is not allowed during `KNOCKOUT` or `DISPOSED`. `DISPOSED` is terminal.

## 10. Ragdoll transition

The fighter remains animation-driven until KO. At KO:

1. Capture current skeleton bone world transforms.
2. Stop or blend out active `AnimationGroup`s.
3. Enable ragdoll bodies and initialize their transforms/velocities from the captured pose.
4. Disable fighter movement and combat hitboxes.
5. Allow Havok to simulate the body for the KO presentation.
6. On rematch, dispose the ragdoll body aggregates and restore the animated pose, or rebuild from a clean pooled rig.

Do not create a second full visual skeleton for ragdoll unless the chosen asset pipeline requires it. Ragdoll joint configuration is asset-specific and must be validated with the actual fighter model.

## 11. Crowd Thin Instance system

Use one low-poly spectator mesh (or a very small number of variants) and one shared material. Create `1,200+` transform matrices and set them with `thinInstanceSetBuffer("matrix", matrices, 16, true)`. Store per-instance phase/amplitude data in an additional buffer or encode variation in a custom shader. Do not instantiate one `Mesh` per spectator.

```ts
export interface CrowdConfig {
  count: number;             // 1200 minimum
  radius: number;
  rows: number;
  seatsPerRow: number;
  bounceAmplitude: number;   // <= 0.08 world units
  bounceFrequencyHz: number; // <= 2.0
}

export interface CrowdSystem extends GameSystem {
  setHype(value: number): void; // clamp 0..1
}
```

For CPU matrix animation, update a reusable `Float32Array` and call `thinInstanceBufferUpdated("matrix")`; avoid allocating arrays each frame. Update at 15–20 Hz if a shader-based animation is not used. Crowd geometry can be disabled on low-performance devices while retaining a static silhouette.

## 12. Walkout controller

Use `Path3D` to create a route from tunnel entrance to octagon entry. Sample the path with `getPointAt()` and `getTangentAt()`; orient the fighter root toward the tangent. Drive a walk `AnimationGroup` while moving the root along the path. Spotlight follows the fighter using a `SpotLight` target or a lightweight target `TransformNode`. On completion, cut to the octagon camera and transition to `ROUND_INTRO`. Provide skip input at all times during walkout.

## 13. Recording subsystem

`ClipRecorder` is isolated from gameplay and must not own the engine or scene. It receives the canvas and exposes:

```ts
export interface ClipRecorder {
  start(): Promise<void>;
  stopAndExport(): Promise<ClipExportResult>;
  dispose(): void;
  readonly isRecording: boolean;
}
```

Keep at most five one-second chunks plus the current chunk. Handle `MediaRecorder.onerror`, `onstop`, and missing browser APIs. The exact concatenation behavior must be tested on Chrome Android and desktop Chromium. `ShareController` receives the resulting Blob and filename, creates a `File`, and attempts Web Share only when `navigator.canShare({ files: [file] })` returns true.

## 14. Performance and lifecycle

- Enable `scene.freezeMaterials()` only after all dynamic material properties are finalized.
- Use `scene.skipPointerMovePicking = true` if scene picking is not needed continuously.
- Reuse `Vector3`, `Matrix`, arrays, and temporary objects in hot paths.
- Use `scene.onBeforeRenderObservable` for a small number of central systems; remove observer tokens on dispose.
- Dispose meshes, materials, textures, particle systems, animation groups, physics aggregates, and object URLs owned by a system.
- Use `EngineInstrumentation` and `SceneInstrumentation` in development only.
- Track draw calls, active meshes, active particles, frame time, and approximate memory trend.

## 15. Failure handling

- WebGL context lost: show a recoverable overlay; do not continue updating disposed resources.
- Havok initialization failure: show a clear error and allow retry.
- Asset load failure: use a clearly labeled placeholder fighter/arena asset.
- Share unsupported: provide download fallback.
- Device performance low: reduce crowd animation rate, particle count, shadow quality, and render scale before reducing combat responsiveness.
