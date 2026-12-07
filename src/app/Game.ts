import { Engine } from "@babylonjs/core";
import type { Fighter } from "../fighters/Fighter";
import { createFighter } from "../fighters/FighterFactory";
import {
  DEFAULT_OPPONENT_MANIFEST,
  DEFAULT_PLAYER_MANIFEST,
} from "../fighters/FighterStats";
import { createGameScene, type CreatedScene } from "../scene/SceneFactory";
import { DisposableGroup, type Disposable } from "../utils/DisposableGroup";
import { PerformanceMonitor } from "../utils/PerformanceMonitor";
import { DEFAULT_GAME_CONFIG, type GameConfig } from "./GameConfig";

export interface GameSystem extends Disposable {
  update(deltaMs: number): void;
}

export interface GameLifecycleCallbacks {
  readonly onContextLost?: () => void;
  readonly onContextRestored?: () => void;
}

export class Game implements Disposable {
  public readonly config: GameConfig;
  public readonly engine: Engine;

  private readonly engineDisposables = new DisposableGroup();
  private sceneDisposables = new DisposableGroup();
  private readonly systems: GameSystem[] = [];
  private readonly callbacks: GameLifecycleCallbacks;

  private currentScene: CreatedScene;
  private perfMonitor: PerformanceMonitor;
  private playerFighter: Fighter | null = null;
  private opponentFighter: Fighter | null = null;
  private renderLoopActive = false;
  private contextLost = false;
  private disposed = false;

  private accumulatorMs = 0;
  private lastFrameTimeMs = 0;
  private renderTickCount = 0;

  public constructor(
    canvas: HTMLCanvasElement,
    config: GameConfig = DEFAULT_GAME_CONFIG,
    callbacks: GameLifecycleCallbacks = {},
  ) {
    this.config = config;
    this.callbacks = callbacks;

    this.engine = new Engine(canvas, true, {
      preserveDrawingBuffer: config.engine.preserveDrawingBuffer,
      stencil: config.engine.stencil,
      antialias: config.engine.antialias,
      powerPreference: config.engine.powerPreference,
    });

    const dpr = window.devicePixelRatio || 1;
    const clampedScaling = Math.min(dpr, config.engine.maxHardwareScalingLevel);
    if (clampedScaling > 0) {
      this.engine.setHardwareScalingLevel(1 / clampedScaling);
    }

    this.currentScene = createGameScene(this.engine, this.config);
    this.perfMonitor = this.createPerformanceMonitor();

    this.bindEngineEvents();
  }

  public get scene(): CreatedScene["scene"] {
    return this.currentScene.scene;
  }

  public get isDisposed(): boolean {
    return this.disposed;
  }

  public get isContextLost(): boolean {
    return this.contextLost;
  }

  public get isRenderLoopActive(): boolean {
    return this.renderLoopActive;
  }

  public get totalRenderedFrames(): number {
    return this.renderTickCount;
  }

  public get player(): Fighter | null {
    return this.playerFighter;
  }

  public get opponent(): Fighter | null {
    return this.opponentFighter;
  }

  public async loadFighters(): Promise<void> {
    if (this.disposed) {
      throw new Error("Cannot load fighters on a disposed Game.");
    }

    const { scene, roots } = this.currentScene;
    const [player, opponent] = await Promise.all([
      createFighter(scene, roots.fighters, "player", DEFAULT_PLAYER_MANIFEST),
      createFighter(
        scene,
        roots.fighters,
        "opponent",
        DEFAULT_OPPONENT_MANIFEST,
      ),
    ]);

    if (this.disposed || this.currentScene.scene !== scene) {
      player.dispose();
      opponent.dispose();
      return;
    }

    this.playerFighter = this.sceneDisposables.add(player);
    this.opponentFighter = this.sceneDisposables.add(opponent);
  }

  public registerSystem(system: GameSystem): void {
    if (this.disposed) {
      system.dispose();
      throw new Error("Cannot register system on a disposed Game.");
    }
    this.systems.push(system);
    this.sceneDisposables.add(system);
  }

  public start(): void {
    if (this.disposed || this.renderLoopActive) {
      return;
    }

    this.renderLoopActive = true;
    this.accumulatorMs = 0;
    this.lastFrameTimeMs = performance.now();

    this.engine.runRenderLoop(() => {
      this.onFrame();
    });
  }

  /**
   * Disposes the current scene and its scene-scoped systems, then creates
   * a clean replacement scene without registering a duplicate render loop.
   */
  public recreateScene(): CreatedScene {
    if (this.disposed) {
      throw new Error("Cannot recreate scene on a disposed Game.");
    }

    this.systems.length = 0;
    this.playerFighter = null;
    this.opponentFighter = null;
    this.sceneDisposables.dispose();
    this.sceneDisposables = new DisposableGroup();

    this.currentScene.scene.dispose();
    this.currentScene = createGameScene(this.engine, this.config);
    this.perfMonitor = this.createPerformanceMonitor();

    this.accumulatorMs = 0;
    this.lastFrameTimeMs = performance.now();

    return this.currentScene;
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;

    if (this.renderLoopActive) {
      this.engine.stopRenderLoop();
      this.renderLoopActive = false;
    }

    this.systems.length = 0;
    this.playerFighter = null;
    this.opponentFighter = null;
    this.sceneDisposables.dispose();
    this.currentScene.scene.dispose();
    this.engineDisposables.dispose();
    this.engine.dispose();
  }

  private createPerformanceMonitor(): PerformanceMonitor {
    const monitor = new PerformanceMonitor(
      this.engine,
      this.currentScene.scene,
      import.meta.env.DEV,
      this.config.budgets.diagnosticLogIntervalMs,
    );
    return this.sceneDisposables.add(monitor);
  }

  private bindEngineEvents(): void {
    const windowListeners = this.engineDisposables.addAbortController(
      new AbortController(),
    );

    window.addEventListener(
      "resize",
      () => {
        if (!this.disposed && !this.contextLost) {
          this.engine.resize();
          this.currentScene.cameraDirector.updateViewportFraming();
        }
      },
      { signal: windowListeners.signal },
    );

    this.engineDisposables.addObserver(this.engine.onContextLostObservable, () => {
      this.contextLost = true;
      this.callbacks.onContextLost?.();
    });

    this.engineDisposables.addObserver(
      this.engine.onContextRestoredObservable,
      () => {
        this.contextLost = false;
        this.accumulatorMs = 0;
        this.lastFrameTimeMs = performance.now();
        this.engine.resize();
        this.callbacks.onContextRestored?.();
      },
    );
  }

  private onFrame(): void {
    if (this.disposed || this.contextLost) {
      return;
    }

    const nowMs = performance.now();
    const rawDeltaMs = Math.max(0, nowMs - this.lastFrameTimeMs);
    this.lastFrameTimeMs = nowMs;

    const clampedDeltaMs = Math.min(
      rawDeltaMs,
      this.config.simulation.maxFrameDeltaMs,
    );
    this.accumulatorMs += clampedDeltaMs;

    const { fixedStepMs, maxCatchupSteps } = this.config.simulation;
    let steps = 0;

    while (this.accumulatorMs >= fixedStepMs && steps < maxCatchupSteps) {
      this.updateFixed(fixedStepMs);
      this.accumulatorMs -= fixedStepMs;
      steps += 1;
    }

    if (this.accumulatorMs >= fixedStepMs) {
      const droppedMs = this.accumulatorMs;
      this.accumulatorMs = 0;
      this.perfMonitor.recordDroppedSimulation(droppedMs);
    }

    this.perfMonitor.tick(clampedDeltaMs);
    this.currentScene.scene.render();
    this.renderTickCount += 1;
  }

  private updateFixed(stepMs: number): void {
    for (let i = 0; i < this.systems.length; i += 1) {
      const system = this.systems[i];
      if (system) {
        system.update(stepMs);
      }
    }
  }
}
