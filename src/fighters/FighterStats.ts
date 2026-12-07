import type { Bone, Skeleton } from "@babylonjs/core";
import type { FighterAnimationState } from "./Fighter";

export type RequiredBoneKey =
  | "leftHand"
  | "rightHand"
  | "leftFoot"
  | "rightFoot"
  | "head"
  | "chest";

export const REQUIRED_BONE_KEYS: readonly RequiredBoneKey[] = [
  "leftHand",
  "rightHand",
  "leftFoot",
  "rightFoot",
  "head",
  "chest",
];

export type SkeletonBoneAliases = Readonly<Record<RequiredBoneKey, readonly string[]>>;
export type ResolvedBoneMap = Readonly<Record<RequiredBoneKey, Bone>>;

export interface FighterAssetManifest {
  readonly id: string;
  readonly displayName: string;
  readonly modelUrl: string;
  readonly isPlaceholder: boolean;
  readonly skeletonBoneAliases: SkeletonBoneAliases;
  readonly animationAliases: Readonly<Record<FighterAnimationState, readonly string[]>>;
}

export type BoneValidationResult =
  | { readonly ok: true; readonly bones: ResolvedBoneMap }
  | { readonly ok: false; readonly missing: readonly RequiredBoneKey[] };

const STANDARD_BONE_ALIASES: SkeletonBoneAliases = {
  leftHand: ["mixamorig:LeftHand", "LeftHand", "hand_l", "L_Hand"],
  rightHand: ["mixamorig:RightHand", "RightHand", "hand_r", "R_Hand"],
  leftFoot: ["mixamorig:LeftFoot", "LeftFoot", "foot_l", "L_Foot"],
  rightFoot: ["mixamorig:RightFoot", "RightFoot", "foot_r", "R_Foot"],
  head: ["mixamorig:Head", "Head", "head"],
  chest: ["mixamorig:Spine2", "Spine2", "Chest", "chest", "spine_02"],
};

const STANDARD_ANIMATION_ALIASES: Readonly<
  Record<FighterAnimationState, readonly string[]>
> = {
  idle: ["idle", "Idle", "combat_idle"],
  guard: ["guard", "Guard", "block", "Block"],
  walk: ["walk", "Walk", "move_forward"],
  jab: ["jab", "Jab", "punch_left"],
  cross: ["cross", "Cross", "punch_right"],
  hook_lead: ["hook_lead", "HookLead", "lead_hook"],
  hook_rear: ["hook_rear", "HookRear", "rear_hook"],
  head_kick: ["head_kick", "HeadKick", "high_kick"],
  hit_react: ["hit_react", "HitReact", "hit"],
  ko: ["ko", "KO", "knockout"],
};

export const DEFAULT_PLAYER_MANIFEST: FighterAssetManifest = {
  id: "placeholder-player",
  displayName: "Corner Blue (Placeholder)",
  modelUrl: "",
  isPlaceholder: true,
  skeletonBoneAliases: STANDARD_BONE_ALIASES,
  animationAliases: STANDARD_ANIMATION_ALIASES,
};

export const DEFAULT_OPPONENT_MANIFEST: FighterAssetManifest = {
  id: "placeholder-opponent",
  displayName: "Corner Red (Placeholder)",
  modelUrl: "",
  isPlaceholder: true,
  skeletonBoneAliases: STANDARD_BONE_ALIASES,
  animationAliases: STANDARD_ANIMATION_ALIASES,
};

/**
 * Resolves required skeleton bones through the manifest's alias list.
 * Never silently assumes a single rig naming convention.
 */
export function validateSkeletonBones(
  skeleton: Skeleton,
  manifest: FighterAssetManifest,
): BoneValidationResult {
  const byName = new Map<string, Bone>();
  for (const bone of skeleton.bones) {
    byName.set(bone.name, bone);
  }

  const resolved: Partial<Record<RequiredBoneKey, Bone>> = {};
  const missing: RequiredBoneKey[] = [];

  for (const key of REQUIRED_BONE_KEYS) {
    const aliases = manifest.skeletonBoneAliases[key];
    let found: Bone | undefined;
    for (const alias of aliases) {
      const candidate = byName.get(alias);
      if (candidate) {
        found = candidate;
        break;
      }
    }
    if (found) {
      resolved[key] = found;
    } else {
      missing.push(key);
    }
  }

  if (missing.length > 0) {
    return { ok: false, missing };
  }

  return {
    ok: true,
    bones: resolved as ResolvedBoneMap,
  };
}
