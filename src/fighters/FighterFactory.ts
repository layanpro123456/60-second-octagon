import {
  Animation,
  AnimationGroup,
  Color3,
  LoadAssetContainerAsync,
  Mesh,
  MeshBuilder,
  StandardMaterial,
  TransformNode,
  Vector3,
  type AbstractMesh,
  type Scene,
  type Skeleton,
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF/index.js";
import {
  createInitialFighterRuntime,
  DEFAULT_FIGHTER_STATS,
  type FighterId,
} from "../combat/CombatTypes.ts";
import {
  FIGHTER_ANIMATION_STATES,
  type BoneHitboxRig,
  type Fighter,
  type FighterAnimationState,
  type RagdollController,
} from "./Fighter.ts";
import { FighterAnimator } from "./FighterAnimator.ts";
import {
  validateSkeletonBones,
  type FighterAssetManifest,
} from "./FighterStats.ts";

class NoopBoneHitboxRig implements BoneHitboxRig {
  public attach(): void {
    // Implemented in Section F
  }

  public setAttackActive(): void {
    // Implemented in Section F
  }

  public update(): void {
    // Implemented in Section F
  }

  public dispose(): void {
    // No resources owned
  }
}

class NoopRagdollController implements RagdollController {
  public build(): void {
    // Implemented in Section H
  }

  public activateFromCurrentPose(): void {
    // Implemented in Section H
  }

  public setEnabled(): void {
    // Implemented in Section H
  }

  public dispose(): void {
    // No resources owned
  }
}

interface PlaceholderParts {
  readonly meshes: AbstractMesh[];
  readonly animations: Map<FighterAnimationState, AnimationGroup>;
}

function createPlaceholderAnimationGroup(
  state: FighterAnimationState,
  id: FighterId,
  visualRoot: TransformNode,
  leftGlove: Mesh,
  rightGlove: Mesh,
  rightLeg: Mesh,
  scene: Scene,
): AnimationGroup {
  const group = new AnimationGroup(`placeholder_${id}_${state}`, scene);
  const fps = 30;

  const addVec3Track = (
    target: TransformNode | Mesh,
    property: string,
    frames: Array<{ frame: number; value: Vector3 }>,
  ): void => {
    const anim = new Animation(
      `${id}_${state}_${target.name}_${property}`,
      property,
      fps,
      Animation.ANIMATIONTYPE_VECTOR3,
      Animation.ANIMATIONLOOPMODE_CYCLE,
    );
    anim.setKeys(frames);
    group.addTargetedAnimation(anim, target);
  };

  switch (state) {
    case "idle":
      addVec3Track(visualRoot, "position", [
        { frame: 0, value: new Vector3(0, 0, 0) },
        { frame: 15, value: new Vector3(0, 0.03, 0) },
        { frame: 30, value: new Vector3(0, 0, 0) },
      ]);
      break;
    case "guard":
      addVec3Track(leftGlove, "position", [
        { frame: 0, value: new Vector3(-0.22, 1.38, 0.36) },
        { frame: 15, value: new Vector3(-0.2, 1.4, 0.38) },
      ]);
      addVec3Track(rightGlove, "position", [
        { frame: 0, value: new Vector3(0.22, 1.38, 0.36) },
        { frame: 15, value: new Vector3(0.2, 1.4, 0.38) },
      ]);
      break;
    case "walk":
      addVec3Track(visualRoot, "position", [
        { frame: 0, value: new Vector3(0, 0, 0) },
        { frame: 10, value: new Vector3(0, 0.05, 0) },
        { frame: 20, value: new Vector3(0, 0, 0) },
      ]);
      break;
    case "jab":
      addVec3Track(leftGlove, "position", [
        { frame: 0, value: new Vector3(-0.28, 1.32, 0.32) },
        { frame: 4, value: new Vector3(-0.18, 1.38, 0.95) },
        { frame: 12, value: new Vector3(-0.28, 1.32, 0.32) },
      ]);
      break;
    case "cross":
      addVec3Track(rightGlove, "position", [
        { frame: 0, value: new Vector3(0.28, 1.32, 0.28) },
        { frame: 5, value: new Vector3(0.12, 1.38, 1.02) },
        { frame: 15, value: new Vector3(0.28, 1.32, 0.28) },
      ]);
      break;
    case "hook_lead":
      addVec3Track(leftGlove, "position", [
        { frame: 0, value: new Vector3(-0.28, 1.32, 0.32) },
        { frame: 6, value: new Vector3(-0.48, 1.36, 0.72) },
        { frame: 10, value: new Vector3(0.1, 1.38, 0.84) },
        { frame: 18, value: new Vector3(-0.28, 1.32, 0.32) },
      ]);
      break;
    case "hook_rear":
      addVec3Track(rightGlove, "position", [
        { frame: 0, value: new Vector3(0.28, 1.32, 0.28) },
        { frame: 7, value: new Vector3(0.5, 1.36, 0.7) },
        { frame: 11, value: new Vector3(-0.1, 1.38, 0.84) },
        { frame: 20, value: new Vector3(0.28, 1.32, 0.28) },
      ]);
      break;
    case "head_kick":
      addVec3Track(rightLeg, "rotation", [
        { frame: 0, value: Vector3.Zero() },
        { frame: 10, value: new Vector3(-1.35, 0, 0.25) },
        { frame: 24, value: Vector3.Zero() },
      ]);
      break;
    case "hit_react":
      addVec3Track(visualRoot, "rotation", [
        { frame: 0, value: Vector3.Zero() },
        { frame: 4, value: new Vector3(-0.22, 0, 0) },
        { frame: 12, value: Vector3.Zero() },
      ]);
      break;
    case "ko":
      addVec3Track(visualRoot, "rotation", [
        { frame: 0, value: Vector3.Zero() },
        { frame: 15, value: new Vector3(-Math.PI / 2, 0, 0) },
      ]);
      addVec3Track(visualRoot, "position", [
        { frame: 0, value: Vector3.Zero() },
        { frame: 15, value: new Vector3(0, 0.22, -0.45) },
      ]);
      break;
  }

  return group;
}

function buildPlaceholderFighter(
  id: FighterId,
  scene: Scene,
  visualRoot: TransformNode,
): PlaceholderParts {
  const isPlayer = id === "player";
  const bodyColor = isPlayer
    ? new Color3(0.18, 0.45, 0.88)
    : new Color3(0.84, 0.2, 0.22);
  const gloveColor = isPlayer
    ? new Color3(0.95, 0.52, 0.14)
    : new Color3(0.9, 0.85, 0.2);

  const bodyMat = new StandardMaterial(`placeholder_${id}_body_mat`, scene);
  bodyMat.diffuseColor = bodyColor;
  bodyMat.specularColor = new Color3(0.2, 0.2, 0.25);

  const gloveMat = new StandardMaterial(`placeholder_${id}_glove_mat`, scene);
  gloveMat.diffuseColor = gloveColor;
  gloveMat.specularColor = new Color3(0.25, 0.25, 0.25);

  const torso = MeshBuilder.CreateCapsule(
    `placeholder_${id}_torso`,
    { height: 0.78, radius: 0.22 },
    scene,
  );
  torso.position.set(0, 1.15, 0);
  torso.material = bodyMat;
  torso.parent = visualRoot;

  const head = MeshBuilder.CreateSphere(
    `placeholder_${id}_head`,
    { diameter: 0.3, segments: 12 },
    scene,
  );
  head.position.set(0, 1.68, 0);
  head.material = bodyMat;
  head.parent = visualRoot;

  const leftGlove = MeshBuilder.CreateSphere(
    `placeholder_${id}_leftGlove`,
    { diameter: 0.19, segments: 10 },
    scene,
  );
  leftGlove.position.set(-0.28, 1.32, 0.32);
  leftGlove.material = gloveMat;
  leftGlove.parent = visualRoot;

  const rightGlove = MeshBuilder.CreateSphere(
    `placeholder_${id}_rightGlove`,
    { diameter: 0.19, segments: 10 },
    scene,
  );
  rightGlove.position.set(0.28, 1.32, 0.28);
  rightGlove.material = gloveMat;
  rightGlove.parent = visualRoot;

  const leftLeg = MeshBuilder.CreateCapsule(
    `placeholder_${id}_leftLeg`,
    { height: 0.76, radius: 0.11 },
    scene,
  );
  leftLeg.position.set(-0.15, 0.42, 0.06);
  leftLeg.material = bodyMat;
  leftLeg.parent = visualRoot;

  const rightLeg = MeshBuilder.CreateCapsule(
    `placeholder_${id}_rightLeg`,
    { height: 0.76, radius: 0.11 },
    scene,
  );
  rightLeg.position.set(0.15, 0.42, -0.06);
  rightLeg.material = bodyMat;
  rightLeg.parent = visualRoot;

  const meshes: AbstractMesh[] = [
    torso,
    head,
    leftGlove,
    rightGlove,
    leftLeg,
    rightLeg,
  ];
  for (const mesh of meshes) {
    mesh.isPickable = false;
  }

  const animations = new Map<FighterAnimationState, AnimationGroup>();
  for (const state of FIGHTER_ANIMATION_STATES) {
    animations.set(
      state,
      createPlaceholderAnimationGroup(
        state,
        id,
        visualRoot,
        leftGlove,
        rightGlove,
        rightLeg,
        scene,
      ),
    );
  }

  return { meshes, animations };
}

/**
 * Loads a fighter model from the manifest URL via LoadAssetContainerAsync,
 * falling back to a clearly labeled procedural placeholder fighter if unavailable.
 */
export async function createFighter(
  scene: Scene,
  parent: TransformNode,
  id: FighterId,
  manifest: FighterAssetManifest,
): Promise<Fighter> {
  const root = new TransformNode(`${id}Root`, scene);
  root.parent = parent;
  root.position.set(0, 0, id === "player" ? -1.6 : 1.6);
  root.rotation.y = id === "player" ? 0 : Math.PI;

  const visualRoot = new TransformNode("visualRoot", scene);
  visualRoot.parent = root;

  const hitboxRoot = new TransformNode("hitboxRoot", scene);
  hitboxRoot.parent = root;

  let meshes: AbstractMesh[] = [];
  let skeleton: Skeleton | undefined;
  let animations = new Map<FighterAnimationState, AnimationGroup>();
  let isPlaceholder = manifest.isPlaceholder || manifest.modelUrl.length === 0;

  if (!isPlaceholder) {
    try {
      const container = await LoadAssetContainerAsync(manifest.modelUrl, scene);
      container.addAllToScene();

      for (const mesh of container.meshes) {
        if (!mesh.parent) {
          mesh.parent = visualRoot;
        }
        mesh.isPickable = false;
      }

      meshes = container.meshes;
      skeleton = container.skeletons[0];
      if (skeleton) {
        const validation = validateSkeletonBones(skeleton, manifest);
        if (!validation.ok) {
          console.warn(
            `Fighter "${manifest.id}" missing required bones: ${validation.missing.join(", ")}`,
          );
        }
      }

      animations = FighterAnimator.fromAnimationGroups(
        container.animationGroups,
        manifest,
      );
    } catch (error: unknown) {
      console.warn(
        `Failed to load fighter "${manifest.id}" from "${manifest.modelUrl}". Using procedural placeholder.`,
        error,
      );
      isPlaceholder = true;
    }
  }

  if (isPlaceholder) {
    const placeholder = buildPlaceholderFighter(id, scene, visualRoot);
    meshes = placeholder.meshes;
    animations = placeholder.animations;
  }

  const animator = new FighterAnimator(animations);
  animator.play("idle");

  const stats = DEFAULT_FIGHTER_STATS;
  const runtime = createInitialFighterRuntime(id, stats);
  const hitboxRig = new NoopBoneHitboxRig();
  const ragdoll = new NoopRagdollController();

  return {
    id,
    manifest,
    isPlaceholder,
    root,
    visualRoot,
    hitboxRoot,
    meshes,
    skeleton,
    animations,
    animator,
    stats,
    runtime,
    hitboxRig,
    ragdoll,
    dispose: () => {
      animator.dispose();
      hitboxRig.dispose();
      ragdoll.dispose();
      for (const mesh of meshes) {
        mesh.dispose(false, true);
      }
      hitboxRoot.dispose();
      visualRoot.dispose();
      root.dispose();
    },
  };
}
