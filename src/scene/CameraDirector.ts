import {
  ArcRotateCamera,
  Vector3,
  type Scene,
} from "@babylonjs/core";

export type CameraMode = "ARENA" | "KO_CLOSEUP";

/**
 * Manages the primary broadcast-style octagon camera and responsive framing
 * across portrait mobile and landscape desktop viewports.
 */
export class CameraDirector {
  public readonly camera: ArcRotateCamera;
  private mode: CameraMode = "ARENA";

  public constructor(scene: Scene) {
    this.camera = new ArcRotateCamera(
      "arena-camera",
      -Math.PI / 2,
      Math.PI / 2.65,
      11.5,
      new Vector3(0, 1.0, 0),
      scene,
    );
    this.camera.minZ = 0.2;
    this.camera.maxZ = 120;
    this.camera.fov = 0.78;
    this.updateViewportFraming();
  }

  public get currentMode(): CameraMode {
    return this.mode;
  }

  public setMode(mode: CameraMode, target?: Vector3): void {
    this.mode = mode;
    if (mode === "KO_CLOSEUP" && target) {
      this.camera.setTarget(target);
      this.camera.radius = 4.2;
      this.camera.beta = Math.PI / 2.4;
      return;
    }

    this.camera.setTarget(new Vector3(0, 1.0, 0));
    this.updateViewportFraming();
  }

  public updateViewportFraming(): void {
    if (this.mode !== "ARENA") {
      return;
    }

    const engine = this.camera.getScene().getEngine();
    const width = engine.getRenderWidth();
    const height = engine.getRenderHeight();
    const aspect = height > 0 ? width / height : 1;

    if (aspect < 0.85) {
      // Portrait mobile: pull back slightly so both corners of the octagon stay framed
      this.camera.radius = 13.5;
      this.camera.fov = 0.85;
    } else {
      this.camera.radius = 11.2;
      this.camera.fov = 0.75;
    }
  }
}
