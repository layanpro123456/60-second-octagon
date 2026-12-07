import type { AnimationGroup } from "@babylonjs/core";
import type { Disposable } from "../utils/DisposableGroup";
import {
  FIGHTER_ANIMATION_STATES,
  type FighterAnimationState,
} from "./Fighter.ts";
import type { FighterAssetManifest } from "./FighterStats";

const LOOPING_STATES = new Set<FighterAnimationState>([
  "idle",
  "guard",
  "walk",
]);

/**
 * Resolves and plays named AnimationGroups for a fighter with safe fallback
 * when an optional animation is missing.
 */
export class FighterAnimator implements Disposable {
  private readonly groups: Map<FighterAnimationState, AnimationGroup>;
  private activeGroup: AnimationGroup | null = null;
  private activeState: FighterAnimationState = "idle";
  private disposed = false;

  public constructor(groups: Map<FighterAnimationState, AnimationGroup>) {
    this.groups = groups;
  }

  public static fromAnimationGroups(
    loadedGroups: readonly AnimationGroup[],
    manifest: FighterAssetManifest,
  ): Map<FighterAnimationState, AnimationGroup> {
    const byName = new Map<string, AnimationGroup>();
    for (const group of loadedGroups) {
      byName.set(group.name.toLowerCase(), group);
    }

    const mapped = new Map<FighterAnimationState, AnimationGroup>();
    for (const state of FIGHTER_ANIMATION_STATES) {
      const aliases = manifest.animationAliases[state];
      for (const alias of aliases) {
        const match = byName.get(alias.toLowerCase());
        if (match) {
          mapped.set(state, match);
          break;
        }
      }
    }
    return mapped;
  }

  public get currentState(): FighterAnimationState {
    return this.activeState;
  }

  public hasAnimation(state: FighterAnimationState): boolean {
    return this.groups.has(state);
  }

  public play(state: FighterAnimationState, speedRatio = 1): boolean {
    if (this.disposed) {
      return false;
    }

    const target = this.groups.get(state) ?? this.groups.get("idle") ?? null;
    const resolvedState = this.groups.has(state) ? state : "idle";

    if (
      this.activeGroup === target &&
      this.activeState === resolvedState &&
      target?.isPlaying
    ) {
      return true;
    }

    if (this.activeGroup && this.activeGroup !== target) {
      this.activeGroup.stop();
    }

    this.activeState = resolvedState;
    this.activeGroup = target;

    if (!target) {
      return false;
    }

    const shouldLoop = LOOPING_STATES.has(resolvedState);
    target.start(shouldLoop, speedRatio);
    return this.groups.has(state);
  }

  public stopAll(): void {
    for (const group of this.groups.values()) {
      group.stop();
    }
    this.activeGroup = null;
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.stopAll();
    for (const group of this.groups.values()) {
      group.dispose();
    }
    this.groups.clear();
  }
}
