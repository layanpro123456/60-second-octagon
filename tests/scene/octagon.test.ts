import assert from "node:assert/strict";
import test from "node:test";
import {
  OCTAGON_SIDES,
  clampPointToOctagonXZ,
  generateOctagonVertices,
} from "../../src/scene/ArenaBuilder.ts";

test("generateOctagonVertices returns exactly 8 equidistant vertices on y=0", () => {
  const radius = 5.5;
  const vertices = generateOctagonVertices(radius);

  assert.equal(vertices.length, OCTAGON_SIDES);
  assert.equal(vertices.length, 8);

  for (const vertex of vertices) {
    assert.equal(vertex.y, 0);
    const dist = Math.hypot(vertex.x, vertex.z);
    assert.ok(
      Math.abs(dist - radius) < 1e-6,
      `Expected distance ${radius}, got ${dist}`,
    );
  }
});

test("clampPointToOctagonXZ keeps interior points unchanged and clamps exterior points", () => {
  const apothem = 4.5;

  const inside = clampPointToOctagonXZ(1.2, -2.0, apothem);
  assert.equal(inside.x, 1.2);
  assert.equal(inside.z, -2.0);

  const outsideCardinal = clampPointToOctagonXZ(10, 0, apothem);
  assert.ok(Math.abs(outsideCardinal.x - apothem) < 1e-6);
  assert.ok(Math.abs(outsideCardinal.z) < 1e-6);

  const outsideDiagonal = clampPointToOctagonXZ(10, 10, apothem);
  const diagonalProj =
    outsideDiagonal.x * Math.SQRT1_2 + outsideDiagonal.z * Math.SQRT1_2;
  assert.ok(
    diagonalProj <= apothem + 1e-6,
    `Expected diagonal projection <= ${apothem}, got ${diagonalProj}`,
  );
});
