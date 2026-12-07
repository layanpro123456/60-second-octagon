import { Game } from "./Game";
import { DEFAULT_GAME_CONFIG } from "./GameConfig";

export interface BootstrapHandle {
  readonly game: Game;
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

  const uiListeners = new AbortController();
  let game: Game | null = null;
  let disposed = false;

  const showError = (message: string): void => {
    loadingOverlay.hidden = true;
    errorMessageEl.textContent = message;
    errorOverlay.hidden = false;
  };

  const hideError = (): void => {
    errorOverlay.hidden = true;
  };

  const dispose = (): void => {
    if (disposed) {
      return;
    }
    disposed = true;
    uiListeners.abort();

    if (game) {
      game.dispose();
      game = null;
    }
  };

  retryButton.addEventListener(
    "click",
    () => {
      window.location.reload();
    },
    { signal: uiListeners.signal },
  );

  try {
    hideError();
    loadingOverlay.hidden = false;

    game = new Game(canvas, DEFAULT_GAME_CONFIG, {
      onContextLost: () => {
        showError(
          "Graphics context was lost. Waiting for browser recovery, or tap Retry to reload.",
        );
      },
      onContextRestored: () => {
        hideError();
      },
    });

    await game.loadFighters();
    game.start();
    loadingOverlay.hidden = true;
  } catch (error: unknown) {
    dispose();
    showError(formatErrorMessage(error));
    throw error;
  }

  return { game, dispose };
}
