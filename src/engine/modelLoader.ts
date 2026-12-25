import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

export interface HeroGlbAssets {
  root: THREE.Group;
  wheels: THREE.Object3D[];
  steeringPivots: THREE.Object3D[];
  steeringWheel: THREE.Object3D | null;
  taillights: THREE.Mesh[];
}

export async function loadHeroCarGlb(): Promise<HeroGlbAssets | null> {
  try {
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);

    const gltf = await loader.loadAsync('./models/hero-car.glb');
    draco.dispose();

    const root = gltf.scene;

    // Normalize scale & center so hero car fits track/camera proportions
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.z, 0.001);
    const scale = 3.85 / maxDim;
    root.scale.setScalar(scale);
    root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    root.rotation.y = Math.PI; // ferrari.glb faces -Z by default; flip to +Z

    const bodyPaintMat = new THREE.MeshPhysicalMaterial({
      color: 0xb91c1c,
      metalness: 0.68,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.45,
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x070b14,
      roughness: 0.05,
      metalness: 0.12,
      transparent: true,
      opacity: 0.86,
      clearcoat: 1.0,
      envMapIntensity: 1.8,
    });

    const tailEmissiveMat = new THREE.MeshStandardMaterial({
      color: 0xff2200,
      emissive: 0xff1e00,
      emissiveIntensity: 2.8,
      roughness: 0.18,
    });

    const headEmissiveMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef3c7,
      emissiveIntensity: 2.4,
      roughness: 0.15,
    });

    const wheels: THREE.Object3D[] = [];
    const steeringPivots: THREE.Object3D[] = [];
    const taillights: THREE.Mesh[] = [];
    let steeringWheel: THREE.Object3D | null = null;

    // Collect named wheel nodes first so we don't mutate hierarchy mid-traversal
    const wheelNodes: THREE.Object3D[] = [];

    root.traverse((obj) => {
      const name = obj.name.toLowerCase();
      if (
        name === 'wheel_fl' ||
        name === 'wheel_fr' ||
        name === 'wheel_rl' ||
        name === 'wheel_rr'
      ) {
        wheelNodes.push(obj);
      } else if (name.includes('steering_wheel') && !steeringWheel) {
        steeringWheel = obj;
      }

      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const orig = mesh.material as THREE.MeshStandardMaterial;
        const matName = (orig?.name || '').toLowerCase();

        if (name.includes('glass') || matName.includes('glass') || name.includes('windshield')) {
          mesh.material = glassMat;
        } else if (name.includes('tail') || matName.includes('tail') || matName.includes('brake_light')) {
          mesh.material = tailEmissiveMat;
          taillights.push(mesh);
        } else if (name.includes('headlight') || matName.includes('headlight')) {
          mesh.material = headEmissiveMat;
        } else if (
          name.includes('body') ||
          matName.includes('body') ||
          matName.includes('paint') ||
          matName.includes('car_paint')
        ) {
          mesh.material = bodyPaintMat;
        } else if (orig && orig.isMeshStandardMaterial) {
          orig.envMapIntensity = 1.15;
        }
      }
    });

    // Wrap front wheels in steering pivots and register all 4 wheels for spin
    for (const w of wheelNodes) {
      const isFront = w.name.toLowerCase().includes('_f');
      if (isFront && w.parent) {
        const pivot = new THREE.Group();
        pivot.position.copy(w.position);
        w.parent.add(pivot);
        w.position.set(0, 0, 0);
        pivot.add(w);
        steeringPivots.push(pivot);
      }
      wheels.push(w);
    }

    const wrapper = new THREE.Group();
    wrapper.add(root);

    return {
      root: wrapper,
      wheels,
      steeringPivots,
      steeringWheel,
      taillights,
    };
  } catch {
    return null;
  }
}

export async function loadPbrTreeGlb(): Promise<THREE.Group | null> {
  try {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync('./models/tree.glb');
    return gltf.scene;
  } catch {
    return null;
  }
}
