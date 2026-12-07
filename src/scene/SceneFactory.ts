import {
  Color3,
  Color4,
  FreeCamera,
  HemisphericLight,
  Scene,
  TransformNode,
  Vector3,
  type Engine,
} from "@babylonjs/core";
import type { GameConfig } from "../app/GameConfig";

export interface SceneRoots {
  readonly environment: TransformNode;
  readonly fighters: TransformNode;
  readonly effects: TransformNode;
}

export interface CreatedScene {
  readonly scene: Scene;
  readonly camera: FreeCamera;
  readonly roots: SceneRoots;
}

/**
 * Creates a configured Babylon.js Scene with clear color, exponential fog,
 * default camera/fill light, and named root TransformNodes for explicit ownership.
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

  const camera = new FreeCamera(
    "main-camera",
    new Vector3(0, 2.4, -8.5),
    scene,
  );
  camera.setTarget(new Vector3(0, 1.1, 0));

  const ambientFill = new HemisphericLight(
    "ambient-fill",
    new Vector3(0, 1, 0),
    scene,
  );
  ambientFill.intensity = 0.65;
  ambientFill.parent = environment;

  return {
    scene,
    camera,
    roots: {
      environment,
      fighters,
      effects,
    },
  };
}
