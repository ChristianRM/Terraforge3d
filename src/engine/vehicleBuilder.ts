import * as THREE from 'three';

export interface BuiltVehicle {
  group: THREE.Group;
  chassis: THREE.Group;
  roofGroup: THREE.Group;
  steeringWheel: THREE.Object3D;
  wheels: THREE.Object3D[];
  steeringPivots: THREE.Object3D[];
  exhaustTips: THREE.Vector3[];
  taillights: THREE.Mesh[];
  colliderHelper: THREE.Box3Helper;
}

/**
 * Lightweight initial hero silhouette while hero-car.glb streams in (~0.2s).
 */
export function buildHeroPlaceholder(): BuiltVehicle {
  const group = new THREE.Group();
  const chassis = new THREE.Group();
  const roofGroup = new THREE.Group();
  const steeringWheel = new THREE.Group();
  group.add(chassis);
  chassis.add(roofGroup);
  chassis.add(steeringWheel);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: 0xb91c1c,
    metalness: 0.68,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.45,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.48, 3.7), paintMat);
  body.position.set(0, 0.56, 0);
  body.castShadow = true;
  chassis.add(body);

  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff2200,
    emissive: 0xff1e00,
    emissiveIntensity: 2.8,
  });
  const taillights: THREE.Mesh[] = [];
  for (const tx of [-0.6, 0.6]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.08), tailMat);
    tail.position.set(tx, 0.64, -1.86);
    chassis.add(tail);
    taillights.push(tail);
  }

  const box = new THREE.Box3().setFromObject(group);
  const colliderHelper = new THREE.Box3Helper(box, 0x22c55e);
  colliderHelper.visible = false;
  group.add(colliderHelper);

  return {
    group,
    chassis,
    roofGroup,
    steeringWheel,
    wheels: [],
    steeringPivots: [],
    exhaustTips: [new THREE.Vector3(-0.48, 0.38, -1.88), new THREE.Vector3(0.48, 0.38, -1.88)],
    taillights,
    colliderHelper,
  };
}
