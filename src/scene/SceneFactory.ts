import {
  Color3,
  Color4,
  Scene,
  TransformNode,
  type Engine,
} from "@babylonjs/core";
import type { GameConfig } from "../app/GameConfig";
import { buildOctagonArena, type ArenaBuildResult } from "./ArenaBuilder";
import { CameraDirector } from "./CameraDirector";
import { createArenaLighting, type ArenaLightingRig } from "./Lighting";

export interface SceneRoots {
  readonly environment: TransformNode;
  readonly fighters: TransformNode;
  readonly effects: TransformNode;
}

export interface CreatedScene {
  readonly scene: Scene;
  readonly cameraDirector: CameraDirector;
  readonly arena: ArenaBuildResult;
  readonly lighting: ArenaLightingRig;
  readonly roots: SceneRoots;
}

/**
 * Creates a configured Babylon.js Scene with clear color, exponential fog,
 * octagon arena, lighting rig, camera director, and named root TransformNodes.
 */
export function createGameScene(
  engine: Engine,
  config: GameConfig,
): CreatedScene {
  const scene = new Scene(engine);
  const { clearColor, fogColor, fogDensity } = config.scene;

  scene.clearColor = new Color4(
    clearColor.r,
    clearColor.g,
    clearColor.b,
    clearColor.a,
  );
  scene.fogMode = Scene.FOGMODE_EXP2;
  scene.fogColor = new Color3(fogColor.r, fogColor.g, fogColor.b);
  scene.fogDensity = fogDensity;
  scene.skipPointerMovePicking = true;

  const environment = new TransformNode("__environment", scene);
  const fighters = new TransformNode("__fighters", scene);
  const effects = new TransformNode("__effects", scene);

  const cameraDirector = new CameraDirector(scene);
  const arena = buildOctagonArena(scene, environment, config);
  const lighting = createArenaLighting(scene, environment);

  return {
    scene,
    cameraDirector,
    arena,
    lighting,
    roots: {
      environment,
      fighters,
      effects,
    },
  };
}
