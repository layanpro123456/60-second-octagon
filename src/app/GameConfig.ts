export interface ColorRgba {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

export interface EngineSettingsConfig {
  readonly preserveDrawingBuffer: boolean;
  readonly stencil: boolean;
  readonly antialias: boolean;
  readonly powerPreference: WebGLPowerPreference;
  readonly maxHardwareScalingLevel: number;
}

export interface SimulationConfig {
  readonly fixedStepMs: number;
  readonly maxFrameDeltaMs: number;
  readonly maxCatchupSteps: number;
  readonly roundDurationMs: number;
  readonly hitStopDurationMs: number;
  readonly koTimeScale: number;
}

export interface SceneVisualConfig {
  readonly clearColor: ColorRgba;
  readonly fogColor: ColorRgba;
  readonly fogDensity: number;
  readonly arenaRadius: number;
}

export interface PerformanceBudgetConfig {
  readonly targetDrawCalls: number;
  readonly maxActiveParticles: number;
  readonly maxNonKoPhysicsBodies: number;
  readonly minCrowdInstances: number;
  readonly diagnosticLogIntervalMs: number;
}

export interface GameConfig {
  readonly engine: EngineSettingsConfig;
  readonly simulation: SimulationConfig;
  readonly scene: SceneVisualConfig;
  readonly budgets: PerformanceBudgetConfig;
}

export const DEFAULT_GAME_CONFIG: GameConfig = {
  engine: {
    preserveDrawingBuffer: false,
    stencil: true,
    antialias: false,
    powerPreference: "high-performance",
    maxHardwareScalingLevel: 2,
  },
  simulation: {
    fixedStepMs: 1000 / 60,
    maxFrameDeltaMs: 100,
    maxCatchupSteps: 5,
    roundDurationMs: 60_000,
    hitStopDurationMs: 75,
    koTimeScale: 0.2,
  },
  scene: {
    clearColor: { r: 0.03, g: 0.04, b: 0.06, a: 1 },
    fogColor: { r: 0.03, g: 0.04, b: 0.06, a: 1 },
    fogDensity: 0.028,
    arenaRadius: 5.5,
  },
  budgets: {
    targetDrawCalls: 30,
    maxActiveParticles: 250,
    maxNonKoPhysicsBodies: 30,
    minCrowdInstances: 1200,
    diagnosticLogIntervalMs: 2000,
  },
};
