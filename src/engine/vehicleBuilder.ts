import * as THREE from 'three';
import { VehicleType } from '../types';

export interface BuiltVehicle {
  group: THREE.Group;
  chassis: THREE.Group;
  roofGroup: THREE.Group;
  steeringWheel: THREE.Group;
  wheels: THREE.Group[];
  steeringPivots: THREE.Group[];
  exhaustTips: THREE.Vector3[];
  taillights: THREE.Mesh[];
  colliderHelper: THREE.Box3Helper;
}

function createKnobbyWheel(
  radius: number,
  width: number,
  knobby: boolean,
  rimColor: number
): THREE.Group {
  const wheelGroup = new THREE.Group();

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1b1d21,
    roughness: 0.88,
    metalness: 0.08,
  });
  const mudRingMat = new THREE.MeshStandardMaterial({
    color: 0x4b3621,
    roughness: 0.95,
    metalness: 0.02,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    roughness: 0.35,
    metalness: 0.78,
  });

  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  tire.receiveShadow = true;
  wheelGroup.add(tire);

  // Sidewall mud ring
  const sidewallGeo = new THREE.CylinderGeometry(
    radius * 0.82,
    radius * 0.82,
    width + 0.015,
    18
  );
  sidewallGeo.rotateZ(Math.PI / 2);
  const sidewall = new THREE.Mesh(sidewallGeo, mudRingMat);
  wheelGroup.add(sidewall);

  // Metallic rim
  const rimGeo = new THREE.CylinderGeometry(
    radius * 0.56,
    radius * 0.56,
    width + 0.03,
    12
  );
  rimGeo.rotateZ(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, rimMat);
  wheelGroup.add(rim);

  // Aggressive knobby treads for off-road vehicles
  if (knobby) {
    const treadGeo = new THREE.BoxGeometry(width * 0.86, 0.07, 0.14);
    const treadCount = 14;
    for (let i = 0; i < treadCount; i++) {
      const angle = (i / treadCount) * Math.PI * 2;
      const tread = new THREE.Mesh(treadGeo, tireMat);
      tread.position.set(
        0,
        Math.cos(angle) * (radius + 0.015),
        Math.sin(angle) * (radius + 0.015)
      );
      tread.rotation.x = -angle;
      tread.castShadow = true;
      wheelGroup.add(tread);
    }
  }

  return wheelGroup;
}

function addTube(
  parent: THREE.Object3D,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  radius: number,
  mat: THREE.Material
) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(radius, radius, len, 8);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(p1).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.clone().normalize()
  );
  mesh.castShadow = true;
  parent.add(mesh);
}

export function buildVehicle(type: VehicleType): BuiltVehicle {
  const group = new THREE.Group();
  const chassis = new THREE.Group();
  const roofGroup = new THREE.Group();
  const steeringWheel = new THREE.Group();
  group.add(chassis);
  chassis.add(roofGroup);
  chassis.add(steeringWheel);

  // Sleek cockpit steering wheel + dash bezel (visible in Cockpit View)
  const dashMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6, metalness: 0.3 });
  const rimWheelMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.6 });
  const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 18), dashMat);
  const wheelSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.035, 0.02), rimWheelMat);
  steeringWheel.add(wheelRing, wheelSpoke);
  steeringWheel.position.set(0, 1.08, 0.62);
  steeringWheel.rotation.x = -0.35;

  const wheels: THREE.Group[] = [];
  const steeringPivots: THREE.Group[] = [];
  const taillights: THREE.Mesh[] = [];
  const exhaustTips: THREE.Vector3[] = [];

  const tailGlowMat = new THREE.MeshStandardMaterial({
    color: 0xff2222,
    emissive: 0xff1e00,
    emissiveIntensity: 3.2,
    roughness: 0.2,
  });

  if (type === 'buggy') {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xc2410c, // Burnt rally orange
      roughness: 0.45,
      metalness: 0.35,
    });
    const mudSplatterMat = new THREE.MeshStandardMaterial({
      color: 0x3f2e1e,
      roughness: 0.94,
      metalness: 0.05,
    });
    const cageMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.8,
    });
    const shockMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x78350f,
      emissiveIntensity: 0.4,
      roughness: 0.3,
      metalness: 0.7,
    });

    // Lower skid plate & tub
    const tub = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.42, 3.2), mudSplatterMat);
    tub.position.set(0, 0.68, 0);
    tub.castShadow = true;
    chassis.add(tub);

    // Sculpted rally hood & side panels
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.32, 1.35), bodyMat);
    hood.position.set(0, 0.92, 0.78);
    hood.rotation.x = 0.14;
    hood.castShadow = true;
    chassis.add(hood);

    const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.38, 1.05), bodyMat);
    rearDeck.position.set(0, 0.96, -0.95);
    rearDeck.rotation.x = -0.08;
    rearDeck.castShadow = true;
    chassis.add(rearDeck);

    // Mud-splattered side skirts
    for (const sx of [-0.78, 0.78]) {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 2.2), mudSplatterMat);
      skirt.position.set(sx, 0.68, -0.05);
      chassis.add(skirt);
    }

    // Exposed tubular roll cage
    const fl = new THREE.Vector3(-0.66, 0.98, 0.55);
    const fr = new THREE.Vector3(0.66, 0.98, 0.55);
    const rl = new THREE.Vector3(-0.66, 0.98, -1.35);
    const rr = new THREE.Vector3(0.66, 0.98, -1.35);
    const tfl = new THREE.Vector3(-0.56, 1.62, 0.15);
    const tfr = new THREE.Vector3(0.56, 1.62, 0.15);
    const trl = new THREE.Vector3(-0.56, 1.56, -0.92);
    const trr = new THREE.Vector3(0.56, 1.56, -0.92);

    addTube(roofGroup, fl, tfl, 0.045, cageMat);
    addTube(roofGroup, fr, tfr, 0.045, cageMat);
    addTube(roofGroup, tfl, tfr, 0.045, cageMat);
    addTube(roofGroup, tfl, trl, 0.045, cageMat);
    addTube(roofGroup, tfr, trr, 0.045, cageMat);
    addTube(roofGroup, trl, trr, 0.045, cageMat);
    addTube(roofGroup, trl, rl, 0.045, cageMat);
    addTube(roofGroup, trr, rr, 0.045, cageMat);
    addTube(roofGroup, tfl, trr, 0.032, cageMat);

    // Roof LED light bar
    const lightBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.1, 0.12),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xfef3c7,
        emissiveIntensity: 2.2,
      })
    );
    lightBar.position.set(0, 1.67, 0.15);
    roofGroup.add(lightBar);

    // Glowing LED taillights
    for (const tx of [-0.52, 0.52]) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.08), tailGlowMat);
      tail.position.set(tx, 1.04, -1.48);
      chassis.add(tail);
      taillights.push(tail);
    }

    // Dual exhaust pipes
    for (const ex of [-0.36, 0.36]) {
      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.07, 0.45, 10),
        cageMat
      );
      pipe.rotation.x = Math.PI / 2 - 0.2;
      pipe.position.set(ex, 0.72, -1.62);
      chassis.add(pipe);
      exhaustTips.push(new THREE.Vector3(ex, 0.76, -1.85));
    }

    // Spare tire mounted on rear slant
    const spare = createKnobbyWheel(0.42, 0.28, true, 0xf59e0b);
    spare.rotation.y = Math.PI / 2;
    spare.rotation.x = -0.55;
    spare.position.set(0, 1.24, -1.18);
    chassis.add(spare);

    // 4 Independent Suspension Wheels
    const wheelOffsets: [number, number, number, boolean][] = [
      [-0.98, 0.5, 1.18, true],
      [0.98, 0.5, 1.18, true],
      [-0.98, 0.5, -1.18, false],
      [0.98, 0.5, -1.18, false],
    ];

    for (const [wx, wy, wz, isFront] of wheelOffsets) {
      // Suspension A-arm + coilover shock
      addTube(
        chassis,
        new THREE.Vector3(wx * 0.45, 0.62, wz),
        new THREE.Vector3(wx * 0.92, wy, wz),
        0.038,
        cageMat
      );
      addTube(
        chassis,
        new THREE.Vector3(wx * 0.55, 1.02, wz),
        new THREE.Vector3(wx * 0.85, wy + 0.06, wz),
        0.042,
        shockMat
      );

      const pivot = new THREE.Group();
      pivot.position.set(wx, wy, wz);
      const wheel = createKnobbyWheel(0.5, 0.38, true, 0xd97706);
      pivot.add(wheel);
      group.add(pivot);
      wheels.push(wheel);
      if (isFront) steeringPivots.push(pivot);
    }
  } else if (type === 'suv') {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.32,
      metalness: 0.72,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.1,
      metalness: 0.9,
    });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.62, 3.6), bodyMat);
    base.position.set(0, 0.78, 0);
    base.castShadow = true;
    chassis.add(base);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.56, 2.0), glassMat);
    cabin.position.set(0, 1.32, -0.15);
    cabin.castShadow = true;
    roofGroup.add(cabin);

    const rearBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.09, 0.08),
      tailGlowMat
    );
    rearBar.position.set(0, 0.96, -1.81);
    chassis.add(rearBar);
    taillights.push(rearBar);

    const frontBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.08, 0.08),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 2.5,
      })
    );
    frontBar.position.set(0, 0.94, 1.81);
    chassis.add(frontBar);

    exhaustTips.push(new THREE.Vector3(-0.5, 0.55, -1.85));

    const offsets: [number, number, number, boolean][] = [
      [-1.02, 0.48, 1.25, true],
      [1.02, 0.48, 1.25, true],
      [-1.02, 0.48, -1.25, false],
      [1.02, 0.48, -1.25, false],
    ];
    for (const [wx, wy, wz, isFront] of offsets) {
      const pivot = new THREE.Group();
      pivot.position.set(wx, wy, wz);
      const wheel = createKnobbyWheel(0.48, 0.34, true, 0x38bdf8);
      pivot.add(wheel);
      group.add(pivot);
      wheels.push(wheel);
      if (isFront) steeringPivots.push(pivot);
    }
  } else if (type === 'muscle') {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      roughness: 0.25,
      metalness: 0.65,
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.3,
    });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.52, 3.8), bodyMat);
    body.position.set(0, 0.62, 0);
    body.castShadow = true;
    chassis.add(body);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.65), bodyMat);
    cabin.position.set(0, 1.08, -0.2);
    cabin.castShadow = true;
    roofGroup.add(cabin);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 3.82), stripeMat);
    stripe.position.set(0, 0.625, 0);
    chassis.add(stripe);

    const blower = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.24, 0.55),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.15 })
    );
    blower.position.set(0, 0.96, 1.05);
    chassis.add(blower);

    for (const tx of [-0.6, 0.6]) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.08), tailGlowMat);
      tail.position.set(tx, 0.68, -1.91);
      chassis.add(tail);
      taillights.push(tail);
    }

    exhaustTips.push(new THREE.Vector3(-0.48, 0.42, -1.95), new THREE.Vector3(0.48, 0.42, -1.95));

    const offsets: [number, number, number, boolean][] = [
      [-0.96, 0.4, 1.25, true],
      [0.96, 0.4, 1.25, true],
      [-0.98, 0.42, -1.25, false],
      [0.98, 0.42, -1.25, false],
    ];
    for (const [wx, wy, wz, isFront] of offsets) {
      const pivot = new THREE.Group();
      pivot.position.set(wx, wy, wz);
      const wheel = createKnobbyWheel(0.4, 0.3, false, 0xe2e8f0);
      pivot.add(wheel);
      group.add(pivot);
      wheels.push(wheel);
      if (isFront) steeringPivots.push(pivot);
    }
  } else {
    // Low-Poly Micro Kart
    const kartMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.4,
      flatShading: true,
    });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.28, 2.1), kartMat);
    frame.position.set(0, 0.38, 0);
    frame.castShadow = true;
    chassis.add(frame);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.08, 0.32), kartMat);
    wing.position.set(0, 0.85, -0.95);
    chassis.add(wing);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 0.08), tailGlowMat);
    tail.position.set(0, 0.48, -1.06);
    chassis.add(tail);
    taillights.push(tail);

    exhaustTips.push(new THREE.Vector3(0.28, 0.42, -1.1));

    const offsets: [number, number, number, boolean][] = [
      [-0.68, 0.28, 0.72, true],
      [0.68, 0.28, 0.72, true],
      [-0.74, 0.32, -0.75, false],
      [0.74, 0.32, -0.75, false],
    ];
    for (const [wx, wy, wz, isFront] of offsets) {
      const pivot = new THREE.Group();
      pivot.position.set(wx, wy, wz);
      const wheel = createKnobbyWheel(isFront ? 0.28 : 0.32, 0.24, false, 0xfef08a);
      pivot.add(wheel);
      group.add(pivot);
      wheels.push(wheel);
      if (isFront) steeringPivots.push(pivot);
    }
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
    wheels,
    steeringPivots,
    exhaustTips,
    taillights,
    colliderHelper,
  };
}
