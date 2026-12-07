import {
  Color3,
  HemisphericLight,
  Mesh,
  MeshBuilder,
  SpotLight,
  StandardMaterial,
  TransformNode,
  Vector3,
  type Scene,
} from "@babylonjs/core";

export interface ArenaLightingRig {
  readonly lightingRoot: TransformNode;
  readonly ambientFill: HemisphericLight;
  readonly overheadSpot: SpotLight;
  readonly fakeVolumeCones: readonly Mesh[];
}

/**
 * Creates low-cost arena lighting: an ambient hemispheric fill, an overhead
 * SpotLight aimed at the octagon center, and transparent fake volumetric cones.
 */
export function createArenaLighting(
  scene: Scene,
  parent: TransformNode,
): ArenaLightingRig {
  const lightingRoot = new TransformNode("lightingRoot", scene);
  lightingRoot.parent = parent;

  const ambientFill = new HemisphericLight(
    "ambientFill",
    new Vector3(0, 1, 0),
    scene,
  );
  ambientFill.intensity = 0.42;
  ambientFill.diffuse = new Color3(0.75, 0.82, 0.95);
  ambientFill.groundColor = new Color3(0.08, 0.1, 0.14);
  ambientFill.parent = lightingRoot;

  const overheadSpot = new SpotLight(
    "overheadSpot",
    new Vector3(0, 9.5, 0),
    new Vector3(0, -1, 0),
    Math.PI / 2.6,
    1.8,
    scene,
  );
  overheadSpot.intensity = 1.65;
  overheadSpot.diffuse = new Color3(1, 0.96, 0.9);
  overheadSpot.specular = new Color3(0.9, 0.92, 1);
  overheadSpot.parent = lightingRoot;

  const coneMaterial = new StandardMaterial("fake-volume-cone-mat", scene);
  coneMaterial.emissiveColor = new Color3(0.65, 0.78, 1);
  coneMaterial.disableLighting = true;
  coneMaterial.alpha = 0.055;
  coneMaterial.backFaceCulling = false;

  const coneOffsets: readonly Vector3[] = [
    new Vector3(-2.8, 5.2, 2.2),
    new Vector3(2.8, 5.2, 2.2),
    new Vector3(0, 5.5, -2.5),
  ];

  const fakeVolumeCones: Mesh[] = [];
  for (let i = 0; i < coneOffsets.length; i += 1) {
    const offset = coneOffsets[i];
    if (!offset) {
      continue;
    }
    const cone = MeshBuilder.CreateCylinder(
      `fakeVolumeCone_${i}`,
      {
        diameterTop: 0.35,
        diameterBottom: 3.6,
        height: 8.5,
        tessellation: 14,
      },
      scene,
    );
    cone.position.copyFrom(offset);
    cone.lookAt(Vector3.Zero());
    cone.rotate(Vector3.Right(), Math.PI / 2);
    cone.material = coneMaterial;
    cone.isPickable = false;
    cone.parent = lightingRoot;
    fakeVolumeCones.push(cone);
  }

  return {
    lightingRoot,
    ambientFill,
    overheadSpot,
    fakeVolumeCones,
  };
}
