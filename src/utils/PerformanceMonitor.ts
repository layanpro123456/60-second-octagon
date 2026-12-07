import {
  EngineInstrumentation,
  SceneInstrumentation,
  type Engine,
  type Scene,
} from "@babylonjs/core";
import type { Disposable } from "./DisposableGroup";

export interface PerformanceSnapshot {
  readonly drawCalls: number;
  readonly activeMeshes: number;
  readonly activeParticles: number;
  readonly frameTimeMs: number;
  readonly gpuFrameTimeMs: number;
  readonly droppedSimulationMs: number;
}

/**
 * Wraps Babylon.js EngineInstrumentation and SceneInstrumentation for
 * development-only diagnostics. Disabled in production builds.
 */
export class PerformanceMonitor implements Disposable {
  private readonly engineInstrumentation: EngineInstrumentation | null;
  private readonly sceneInstrumentation: SceneInstrumentation | null;
  private readonly scene: Scene;
  private readonly logIntervalMs: number;
  private elapsedSinceLogMs = 0;
  private droppedSimulationMs = 0;
  private disposed = false;

  public constructor(
    engine: Engine,
    scene: Scene,
    enabled: boolean,
    logIntervalMs: number,
  ) {
    this.scene = scene;
    this.logIntervalMs = logIntervalMs;

    if (enabled) {
      this.engineInstrumentation = new EngineInstrumentation(engine);
      this.engineInstrumentation.captureGPUFrameTime = true;

      this.sceneInstrumentation = new SceneInstrumentation(scene);
      this.sceneInstrumentation.captureFrameTime = true;
      this.sceneInstrumentation.captureActiveMeshesEvaluationTime = true;
    } else {
      this.engineInstrumentation = null;
      this.sceneInstrumentation = null;
    }
  }

  public recordDroppedSimulation(ms: number): void {
    if (ms > 0) {
      this.droppedSimulationMs += ms;
    }
  }

  public getSnapshot(): PerformanceSnapshot | null {
    if (!this.engineInstrumentation || !this.sceneInstrumentation) {
      return null;
    }

    return {
      drawCalls: this.sceneInstrumentation.drawCallsCounter.current,
      activeMeshes: this.scene.getActiveMeshes().length,
      activeParticles: this.scene.getActiveParticles(),
      frameTimeMs: this.sceneInstrumentation.frameTimeCounter.lastSecAverage,
      gpuFrameTimeMs:
        this.engineInstrumentation.gpuFrameTimeCounter.lastSecAverage / 1_000_000,
      droppedSimulationMs: this.droppedSimulationMs,
    };
  }

  public tick(deltaMs: number): void {
    if (this.disposed || !this.sceneInstrumentation) {
      return;
    }

    this.elapsedSinceLogMs += deltaMs;
    if (this.elapsedSinceLogMs < this.logIntervalMs) {
      return;
    }
    this.elapsedSinceLogMs = 0;

    const snapshot = this.getSnapshot();
    if (snapshot && snapshot.droppedSimulationMs > 0) {
      console.debug(
        `[Perf] drawCalls=${snapshot.drawCalls} activeMeshes=${snapshot.activeMeshes} droppedSimMs=${snapshot.droppedSimulationMs.toFixed(1)}`,
      );
      this.droppedSimulationMs = 0;
    }
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.sceneInstrumentation?.dispose();
    this.engineInstrumentation?.dispose();
  }
}
