import assert from "node:assert/strict";
import test from "node:test";
import { Bone, NullEngine, Scene, Skeleton, TransformNode } from "@babylonjs/core";
import {
  createInitialFighterRuntime,
  DEFAULT_FIGHTER_STATS,
} from "../../src/combat/CombatTypes.ts";
import { FIGHTER_ANIMATION_STATES } from "../../src/fighters/Fighter.ts";
import { createFighter } from "../../src/fighters/FighterFactory.ts";
import {
  DEFAULT_OPPONENT_MANIFEST,
  DEFAULT_PLAYER_MANIFEST,
  validateSkeletonBones,
} from "../../src/fighters/FighterStats.ts";

test("createInitialFighterRuntime initializes health and stamina from stats", () => {
  const runtime = createInitialFighterRuntime("player");
  assert.equal(runtime.id, "player");
  assert.equal(runtime.health, DEFAULT_FIGHTER_STATS.maxHealth);
  assert.equal(runtime.stamina, DEFAULT_FIGHTER_STATS.maxStamina);
  assert.equal(runtime.isBlocking, false);
  assert.equal(runtime.isKnockedOut, false);
});

test("validateSkeletonBones resolves aliases and detects missing bones", () => {
  const engine = new NullEngine();
  const scene = new Scene(engine);

  try {
    const skeleton = new Skeleton("test-skel", "test-skel", scene);
    new Bone("LeftHand", skeleton);
    new Bone("RightHand", skeleton);
    new Bone("LeftFoot", skeleton);
    new Bone("RightFoot", skeleton);
    new Bone("Head", skeleton);

    const incomplete = validateSkeletonBones(skeleton, DEFAULT_PLAYER_MANIFEST);
    assert.equal(incomplete.ok, false);
    if (!incomplete.ok) {
      assert.deepEqual(incomplete.missing, ["chest"]);
    }

    new Bone("Spine2", skeleton);
    const complete = validateSkeletonBones(skeleton, DEFAULT_PLAYER_MANIFEST);
    assert.equal(complete.ok, true);
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

test("createFighter loads both fighters with opposite facing and plays all mapped animations", async () => {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  const fightersRoot = new TransformNode("__fighters", scene);

  try {
    const player = await createFighter(
      scene,
      fightersRoot,
      "player",
      DEFAULT_PLAYER_MANIFEST,
    );
    const opponent = await createFighter(
      scene,
      fightersRoot,
      "opponent",
      DEFAULT_OPPONENT_MANIFEST,
    );

    assert.equal(player.isPlaceholder, true);
    assert.equal(opponent.isPlaceholder, true);
    assert.equal(player.root.rotation.y, 0);
    assert.equal(opponent.root.rotation.y, Math.PI);
    assert.ok(player.root.position.z < 0);
    assert.ok(opponent.root.position.z > 0);

    for (const state of FIGHTER_ANIMATION_STATES) {
      assert.equal(
        player.animator.hasAnimation(state),
        true,
        `Player missing animation state: ${state}`,
      );
      assert.equal(
        opponent.animator.hasAnimation(state),
        true,
        `Opponent missing animation state: ${state}`,
      );
      assert.equal(player.animator.play(state), true);
      assert.equal(opponent.animator.play(state), true);
    }

    player.dispose();
    opponent.dispose();
  } finally {
    scene.dispose();
    engine.dispose();
  }
});
