import type { Observable, Observer } from "@babylonjs/core";

export interface Disposable {
  dispose(): void;
}

interface ObserverBinding {
  detach: () => void;
}

/**
 * Tracks owned disposables, Babylon.js observable tokens, AbortControllers,
 * and custom cleanup callbacks so a system can release all resources deterministically.
 */
export class DisposableGroup implements Disposable {
  private readonly disposables: Disposable[] = [];
  private readonly observerBindings: ObserverBinding[] = [];
  private readonly cleanups: Array<() => void> = [];
  private disposed = false;

  public get isDisposed(): boolean {
    return this.disposed;
  }

  public add<T extends Disposable>(resource: T): T {
    if (this.disposed) {
      resource.dispose();
      throw new Error("Cannot add resource to a disposed DisposableGroup.");
    }
    this.disposables.push(resource);
    return resource;
  }

  public addObserver<T>(
    observable: Observable<T>,
    callback: (eventData: T) => void,
  ): Observer<T> | null {
    if (this.disposed) {
      throw new Error("Cannot add observer to a disposed DisposableGroup.");
    }
    const observer = observable.add(callback);
    if (observer) {
      this.observerBindings.push({
        detach: () => {
          observable.remove(observer);
        },
      });
    }
    return observer;
  }

  public addAbortController(controller: AbortController): AbortController {
    if (this.disposed) {
      controller.abort();
      throw new Error("Cannot add AbortController to a disposed DisposableGroup.");
    }
    this.cleanups.push(() => {
      controller.abort();
    });
    return controller;
  }

  public addCleanup(cleanup: () => void): void {
    if (this.disposed) {
      cleanup();
      throw new Error("Cannot add cleanup to a disposed DisposableGroup.");
    }
    this.cleanups.push(cleanup);
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;

    for (let i = this.observerBindings.length - 1; i >= 0; i -= 1) {
      const binding = this.observerBindings[i];
      if (binding) {
        binding.detach();
      }
    }
    this.observerBindings.length = 0;

    for (let i = this.cleanups.length - 1; i >= 0; i -= 1) {
      const cleanup = this.cleanups[i];
      if (cleanup) {
        cleanup();
      }
    }
    this.cleanups.length = 0;

    for (let i = this.disposables.length - 1; i >= 0; i -= 1) {
      const resource = this.disposables[i];
      if (resource) {
        resource.dispose();
      }
    }
    this.disposables.length = 0;
  }
}
