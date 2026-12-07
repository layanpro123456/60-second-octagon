import {
  Color3,
  DynamicTexture,
  Mesh,
  MeshBuilder,
  PhysicsAggregate,
  PhysicsShapeType,
  StandardMaterial,
  TransformNode,
  Vector3,
  type Scene,
} from "@babylonjs/core";
import type { GameConfig } from "../app/GameConfig";

export const OCTAGON_SIDES = 8;
const OCTAGON_HALF_STEP_RAD = Math.PI / OCTAGON_SIDES;
const FENCE_HEIGHT = 1.65;
const FLOOR_HEIGHT = 0.24;

export interface ArenaBuildResult {
  readonly arenaRoot: TransformNode;
  readonly floorMesh: Mesh;
  readonly fenceMesh: Mesh;
  readonly paddedBoundaryMesh: Mesh;
  readonly cornerPostsMesh: Mesh;
  readonly perimeterVertices: readonly Vector3[];
  readonly playableApothem: number;
  attachFloorPhysics: () => PhysicsAggregate | null;
}

/**
 * Generates exactly eight perimeter vertices on the XZ plane (y = 0)
 * centered at the origin, rotated by pi/8 so flat sides align with cardinal axes.
 */
export function generateOctagonVertices(radius: number): Vector3[] {
  const vertices: Vector3[] = [];
  for (let i = 0; i < OCTAGON_SIDES; i += 1) {
    const angle = (Math.PI * 2 * i) / OCTAGON_SIDES + OCTAGON_HALF_STEP_RAD;
    vertices.push(
      new Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius),
    );
  }
  return vertices;
}

/**
 * Clamps an XZ coordinate inside a regular octagon defined by its apothem
 * (perpendicular distance from center to each flat edge).
 */
export function clampPointToOctagonXZ(
  x: number,
  z: number,
  apothem: number,
): { x: number; z: number } {
  let clampedX = x;
  let clampedZ = z;

  for (let i = 0; i < OCTAGON_SIDES; i += 1) {
    const normalAngle = (Math.PI * 2 * i) / OCTAGON_SIDES;
    const nx = Math.cos(normalAngle);
    const nz = Math.sin(normalAngle);
    const projection = clampedX * nx + clampedZ * nz;
    if (projection > apothem) {
      const excess = projection - apothem;
      clampedX -= nx * excess;
      clampedZ -= nz * excess;
    }
  }

  return { x: clampedX, z: clampedZ };
}

function createChainLinkTexture(scene: Scene): DynamicTexture {
  const size = 128;
  const texture = new DynamicTexture(
    "chain-link-tex",
    { width: size, height: size },
    scene,
    true,
  );
  const ctx = texture.getContext();
  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = "rgba(180, 195, 215, 0.72)";
  ctx.lineWidth = 3;
  const step = 32;

  for (let y = -size; y < size * 2; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y + size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(size, y);
    ctx.lineTo(0, y + size);
    ctx.stroke();
  }

  texture.hasAlpha = true;
  texture.wrapU = 1;
  texture.wrapV = 1;
  texture.uScale = 10;
  texture.vScale = 4;
  texture.update();
  return texture;
}

function mergeStaticMeshes(
  meshes: Mesh[],
  name: string,
  material: StandardMaterial,
  parent: TransformNode,
): Mesh {
  const merged = Mesh.MergeMeshes(meshes, true, true, undefined, false, false);
  if (!merged) {
    throw new Error(`Failed to merge arena static meshes for "${name}".`);
  }
  merged.name = name;
  merged.material = material;
  merged.isPickable = false;
  merged.parent = parent;
  return merged;
}

/**
 * Builds the eight-sided octagon arena with shared materials and merged static
 * geometry to keep draw calls minimal.
 */
export function buildOctagonArena(
  scene: Scene,
  parent: TransformNode,
  config: GameConfig,
): ArenaBuildResult {
  const arenaRoot = new TransformNode("arenaRoot", scene);
  arenaRoot.parent = parent;

  const radius = config.scene.arenaRadius;
  const perimeterVertices = generateOctagonVertices(radius);
  const playableApothem = radius * Math.cos(OCTAGON_HALF_STEP_RAD) - 0.45;

  const floorMaterial = new StandardMaterial("octagon-floor-mat", scene);
  floorMaterial.diffuseColor = new Color3(0.14, 0.16, 0.2);
  floorMaterial.specularColor = new Color3(0.08, 0.09, 0.12);
  floorMaterial.emissiveColor = new Color3(0.02, 0.025, 0.035);

  const floorMesh = MeshBuilder.CreateCylinder(
    "octagonFloor",
    {
      height: FLOOR_HEIGHT,
      diameter: radius * 2,
      tessellation: OCTAGON_SIDES,
    },
    scene,
  );
  floorMesh.position.y = -FLOOR_HEIGHT / 2;
  floorMesh.rotation.y = OCTAGON_HALF_STEP_RAD;
  floorMesh.material = floorMaterial;
  floorMesh.receiveShadows = true;
  floorMesh.isPickable = false;
  floorMesh.parent = arenaRoot;

  const fenceMaterial = new StandardMaterial("octagon-fence-mat", scene);
  const chainLinkTexture = createChainLinkTexture(scene);
  fenceMaterial.diffuseTexture = chainLinkTexture;
  fenceMaterial.opacityTexture = chainLinkTexture;
  fenceMaterial.useAlphaFromDiffuseTexture = true;
  fenceMaterial.backFaceCulling = false;
  fenceMaterial.specularColor = new Color3(0.25, 0.28, 0.32);

  const fencePanels: Mesh[] = [];
  const padSegments: Mesh[] = [];
  const postSegments: Mesh[] = [];

  const padMaterial = new StandardMaterial("octagon-pad-mat", scene);
  padMaterial.diffuseColor = new Color3(0.08, 0.09, 0.11);
  padMaterial.specularColor = new Color3(0.15, 0.15, 0.18);

  const postMaterial = new StandardMaterial("octagon-post-mat", scene);
  postMaterial.diffuseColor = new Color3(0.75, 0.16, 0.14);
  postMaterial.specularColor = new Color3(0.2, 0.2, 0.2);

  for (let i = 0; i < OCTAGON_SIDES; i += 1) {
    const start = perimeterVertices[i];
    const end = perimeterVertices[(i + 1) % OCTAGON_SIDES];
    if (!start || !end) {
      continue;
    }

    const edge = end.subtract(start);
    const edgeLength = edge.length();
    const mid = start.add(end).scale(0.5);
    const yaw = Math.atan2(edge.x, edge.z);

    const panel = MeshBuilder.CreatePlane(
      `fenceSegment_${i}`,
      { width: edgeLength, height: FENCE_HEIGHT },
      scene,
    );
    panel.position.set(mid.x, FENCE_HEIGHT / 2, mid.z);
    panel.rotation.y = yaw + Math.PI / 2;
    panel.material = fenceMaterial;
    panel.isPickable = false;
    fencePanels.push(panel);

    const topPad = MeshBuilder.CreateBox(
      `topPad_${i}`,
      { width: 0.14, height: 0.14, depth: edgeLength },
      scene,
    );
    topPad.position.set(mid.x, FENCE_HEIGHT, mid.z);
    topPad.rotation.y = yaw;
    topPad.material = padMaterial;
    topPad.isPickable = false;
    padSegments.push(topPad);

    const baseSkirt = MeshBuilder.CreateBox(
      `baseSkirt_${i}`,
      { width: 0.22, height: FLOOR_HEIGHT, depth: edgeLength },
      scene,
    );
    baseSkirt.position.set(mid.x, -FLOOR_HEIGHT / 2, mid.z);
    baseSkirt.rotation.y = yaw;
    baseSkirt.material = padMaterial;
    baseSkirt.isPickable = false;
    padSegments.push(baseSkirt);

    const post = MeshBuilder.CreateCylinder(
      `cornerPost_${i}`,
      {
        height: FENCE_HEIGHT + 0.16,
        diameter: 0.18,
        tessellation: 10,
      },
      scene,
    );
    post.position.set(start.x, (FENCE_HEIGHT + 0.08) / 2, start.z);
    post.material = postMaterial;
    post.isPickable = false;
    postSegments.push(post);
  }

  const fenceMesh = mergeStaticMeshes(
    fencePanels,
    "fenceSegments",
    fenceMaterial,
    arenaRoot,
  );
  const paddedBoundaryMesh = mergeStaticMeshes(
    padSegments,
    "paddedBoundary",
    padMaterial,
    arenaRoot,
  );
  const cornerPostsMesh = mergeStaticMeshes(
    postSegments,
    "cornerPosts",
    postMaterial,
    arenaRoot,
  );

  let floorPhysics: PhysicsAggregate | null = null;
  const attachFloorPhysics = (): PhysicsAggregate | null => {
    if (floorPhysics || !scene.getPhysicsEngine()) {
      return floorPhysics;
    }
    floorPhysics = new PhysicsAggregate(
      floorMesh,
      PhysicsShapeType.CYLINDER,
      { mass: 0, restitution: 0.1, friction: 0.8 },
      scene,
    );
    return floorPhysics;
  };

  return {
    arenaRoot,
    floorMesh,
    fenceMesh,
    paddedBoundaryMesh,
    cornerPostsMesh,
    perimeterVertices,
    playableApothem,
    attachFloorPhysics,
  };
}
