import type {
  AbstractMesh,
  AnimationGroup,
  HavokPlugin,
  Scene,
  Skeleton,
  TransformNode,
  Vector3,
} from "@babylonjs/core";
import type {
  CombatAction,
  FighterId,
  FighterRuntime,
  FighterStats,
} from "../combat/CombatTypes";
import type { Disposable } from "../utils/DisposableGroup";
import type { FighterAnimator } from "./FighterAnimator";
import type { FighterAssetManifest } from "./FighterStats";

export type FighterAnimationState =
  | "idle"
  | "guard"
  | "walk"
  | "jab"
  | "cross"
  | "hook_lead"
  | "hook_rear"
  | "head_kick"
  | "hit_react"
  | "ko";

export const FIGHTER_ANIMATION_STATES: readonly FighterAnimationState[] = [
  "idle",
  "guard",
  "walk",
  "jab",
  "cross",
  "hook_lead",
  "hook_rear",
  "head_kick",
  "hit_react",
  "ko",
];

export interface HitboxDefinition {
  readonly id: string;
  readonly boneName: string;
  readonly radius: number;
  readonly localOffset: Vector3;
  readonly damageScale: number;
}

export interface BoneHitboxRig extends Disposable {
  attach(skeleton: Skeleton, definitions: HitboxDefinition[]): void;
  setAttackActive(
    attackInstanceId: number,
    move: CombatAction,
    active: boolean,
  ): void;
  update(): void;
}

export interface RagdollController extends Disposable {
  build(skeleton: Skeleton, scene: Scene, plugin: HavokPlugin): void;
  activateFromCurrentPose(): void;
  setEnabled(enabled: boolean): void;
}

export interface Fighter extends Disposable {
  readonly id: FighterId;
  readonly manifest: FighterAssetManifest;
  readonly isPlaceholder: boolean;
  readonly root: TransformNode;
  readonly visualRoot: TransformNode;
  readonly hitboxRoot: TransformNode;
  readonly meshes: readonly AbstractMesh[];
  readonly skeleton?: Skeleton;
  readonly animations: ReadonlyMap<FighterAnimationState, AnimationGroup>;
  readonly animator: FighterAnimator;
  readonly stats: FighterStats;
  readonly runtime: FighterRuntime;
  readonly hitboxRig: BoneHitboxRig;
  readonly ragdoll: RagdollController;
}
