import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { VehicleType } from '../types';

const glbCache = new Map<VehicleType, THREE.Group>();
let preloadStarted = false;

/**
 * Progressively preloads external .glb models listed in /models/manifest.json
 * during browser idle time so initial page load stays instantaneous.
 */
export function scheduleBackgroundModelPreload(
  onModelReady?: (type: VehicleType, scene: THREE.Group) => void
) {
  if (preloadStarted) return;
  preloadStarted = true;

  const run = async () => {
    try {
      const res = await fetch('./models/manifest.json');
      if (!res.ok) return;
      const manifest = (await res.json()) as Partial<Record<VehicleType, string>>;
      const entries = Object.entries(manifest) as [VehicleType, string][];
      if (entries.length === 0) return;

      const draco = new DRACOLoader();
      draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
      const loader = new GLTFLoader();
      loader.setDRACOLoader(draco);

      for (const [type, url] of entries) {
        if (!url || glbCache.has(type)) continue;
        try {
          const gltf = await loader.loadAsync(url);
          gltf.scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
            }
          });
          glbCache.set(type, gltf.scene);
          onModelReady?.(type, gltf.scene);
        } catch {
          // Gracefully keep procedural fallback if a model fails to load
        }
      }
      draco.dispose();
    } catch {
      // No manifest or offline; procedural vehicles remain active
    }
  };

  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
    (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback(
      () => {
        void run();
      },
      { timeout: 2500 }
    );
  } else {
    setTimeout(() => {
      void run();
    }, 1500);
  }
}

export function getCachedGlbModel(type: VehicleType): THREE.Group | null {
  const cached = glbCache.get(type);
  return cached ? cached.clone(true) : null;
}
