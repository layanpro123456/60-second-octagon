import {
  Color4,
  Engine,
  FreeCamera,
  HemisphericLight,
  Scene,
  Vector3,
} from "@babylonjs/core";

export interface BootstrapHandle {
  dispose: () => void;
}

function getRequiredElement<T extends HTMLElement>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) {
    throw new Error(`Required DOM element missing: ${selector}`);
  }
  return el;
}

function formatErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.length > 0) {
    return error.message;
  }
  return "An unexpected error occurred while initializing the 3D engine.";
}

export async function bootstrap(): Promise<BootstrapHandle> {
  const canvas = getRequiredElement<HTMLCanvasElement>("#game-canvas");
  const loadingOverlay = getRequiredElement<HTMLElement>("#loading-overlay");
  const errorOverlay = getRequiredElement<HTMLElement>("#error-overlay");
  const errorMessageEl = getRequiredElement<HTMLElement>("#error-message");
  const retryButton = getRequiredElement<HTMLButtonElement>("#error-retry-btn");

  const listeners = new AbortController();
  let engine: Engine | null = null;
  let scene: Scene | null = null;
  let disposed = false;

  const showError = (error: unknown): void => {
    loadingOverlay.hidden = true;
    errorMessageEl.textContent = formatErrorMessage(error);
    errorOverlay.hidden = false;
  };

  const dispose = (): void => {
    if (disposed) {
      return;
    }
    disposed = true;
    listeners.abort();

    if (engine) {
      engine.stopRenderLoop();
    }
    if (scene) {
      scene.dispose();
      scene = null;
    }
    if (engine) {
      engine.dispose();
      engine = null;
    }
  };

  retryButton.addEventListener(
    "click",
    () => {
      window.location.reload();
    },
    { signal: listeners.signal },
  );

  try {
    errorOverlay.hidden = true;
    loadingOverlay.hidden = false;

    engine = new Engine(canvas, true, {
      preserveDrawingBuffer: false,
      stencil: true,
      antialias: false,
      powerPreference: "high-performance",
    });

    scene = new Scene(engine);
    scene.clearColor = new Color4(0.03, 0.04, 0.06, 1);

    const camera = new FreeCamera(
      "boot-camera",
      new Vector3(0, 2.2, -8),
      scene,
    );
    camera.setTarget(Vector3.Zero());

    const fillLight = new HemisphericLight(
      "boot-fill-light",
      new Vector3(0, 1, 0),
      scene,
    );
    fillLight.intensity = 0.7;

    window.addEventListener(
      "resize",
      () => {
        engine?.resize();
      },
      { signal: listeners.signal },
    );

    const activeEngine = engine;
    const activeScene = scene;

    activeEngine.runRenderLoop(() => {
      if (!disposed) {
        activeScene.render();
      }
    });

    loadingOverlay.hidden = true;
  } catch (error: unknown) {
    dispose();
    showError(error);
    throw error;
  }

  return { dispose };
}
