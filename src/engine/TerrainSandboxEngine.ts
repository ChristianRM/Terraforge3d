import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import {
  BiomeType,
  CameraMode,
  RenderStyle,
  SandboxConfig,
  TelemetryData,
} from '../types';
import { buildHeroPlaceholder, BuiltVehicle } from './vehicleBuilder';
import { loadHeroCarGlb, loadPbrTreeGlb } from './modelLoader';

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  kind: 'water' | 'mud' | 'smoke' | 'dust';
}

const BIOME_ORDER: BiomeType[] = ['mud', 'asphalt', 'desert', 'snow'];

const TRACK_RX = 78;
const TRACK_RZ = 58;

export class TerrainSandboxEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private isMobile: boolean;
  private bloomSprites: THREE.Sprite[] = [];
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private sunLight: THREE.DirectionalLight;
  private sunOffset = new THREE.Vector3(60, 32, -45);
  private sky!: Sky;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  private terrainMesh!: THREE.Mesh;
  private terrainMat!: THREE.MeshStandardMaterial;
  private terrainNoiseValues!: Float32Array;
  private currentPaintedBiomeKey = '';
  private currentAppliedStyle: RenderStyle | null = null;
  private terrainAlbedoTex!: THREE.CanvasTexture;
  private terrainNormalTex!: THREE.CanvasTexture;
  private terrainRoughTex!: THREE.CanvasTexture;
  private contactShadowMesh!: THREE.Mesh;
  private particleTex!: THREE.CanvasTexture;
  private waterMesh!: THREE.Mesh;
  private waterMat!: THREE.MeshStandardMaterial;
  private puddleMat!: THREE.MeshStandardMaterial;
  private causticsMesh!: THREE.Mesh;
  private activeFog: THREE.FogExp2;
  private puddleGroup = new THREE.Group();
  private godRayGroup = new THREE.Group();
  private propsGroup = new THREE.Group();
  private asphaltMarkingsGroup = new THREE.Group();
  private tarmacMat!: THREE.MeshStandardMaterial;
  private centerLineMat!: THREE.MeshStandardMaterial;
  private edgeLineMat!: THREE.MeshStandardMaterial;
  private tempAsphaltMaterials: THREE.Material[] = [];
  private treesGroup = new THREE.Group();
  private pbrTreesGroup = new THREE.Group();
  private pbrTreesLoaded = false;
  private treeMatrices: THREE.Matrix4[] = [];
  private tempPropMaterials: THREE.Material[] = [];
  private tempPropEdges: THREE.LineSegments[] = [];
  private colliderHelpers: THREE.Box3Helper[] = [];

  private vehicle!: BuiltVehicle;
  private tempVehicleMaterials: THREE.Material[] = [];
  private tempVehicleEdges: THREE.LineSegments[] = [];

  private config: SandboxConfig;
  private onTelemetry: (data: TelemetryData) => void;

  // Driving state
  private trackAngle = 0.08; // Start right in Mud & River Ford
  private laneOffset = 0;
  private speed = 31.1; // ~112 km/h
  private steerAngle = 0;
  private keys: Record<string, boolean> = {};
  private manualOverrideTimer = 0;
  private touchDragging = false;
  private touchStartX = 0;
  private touchSteer = 0;
  private nitroButtonActive = false;
  private currentFovOffset = 0;
  private currentCamBank = 0;

  // Nitro flames, volumetric dust puffs & skid marks
  private nitroFlames: THREE.Mesh[] = [];
  private dustPool: {
    sprite: THREE.Sprite;
    vx: number;
    vy: number;
    vz: number;
    life: number;
    maxLife: number;
  }[] = [];
  private skidMeshes: THREE.Mesh[] = [];
  private skidIndex = 0;
  private skidTimer = 0;
  private groundRaycaster = new THREE.Raycaster();
  private downVec = new THREE.Vector3(0, -1, 0);
  private rayOrigin = new THREE.Vector3();

  // Camera smoothing
  private camPos = new THREE.Vector3();
  private camTarget = new THREE.Vector3();
  private droneAngle = 0;

  // Particles
  private particles: Particle[] = [];
  private waterPoints!: THREE.Points;
  private mudPoints!: THREE.Points;
  private smokePoints!: THREE.Points;
  private rainPoints!: THREE.Points;

  // Debug vectors
  private debugGroup = new THREE.Group();
  private velArrow!: THREE.ArrowHelper;
  private fwdArrow!: THREE.ArrowHelper;
  private suspArrow!: THREE.ArrowHelper;

  // Normal pass override
  private normalMat = new THREE.MeshNormalMaterial();
  private wireframeOverlayMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    wireframe: true,
    transparent: true,
    opacity: 0.35,
  });
  private terrainWireOverlay!: THREE.Mesh;

  // Loop & telemetry
  private animId = 0;
  private lastTime = performance.now();
  private fpsFrames = 0;
  private fpsAccum = 0;
  private currentFps = 120;
  private telemetryTimer = 0;

  constructor(
    container: HTMLElement,
    initialConfig: SandboxConfig,
    onTelemetry: (data: TelemetryData) => void
  ) {
    this.container = container;
    this.config = structuredClone(initialConfig);
    this.onTelemetry = onTelemetry;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.isMobile = width < 768;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isMobile,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isMobile ? Math.min(window.devicePixelRatio, 1.35) : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1e293b);
    this.activeFog = new THREE.FogExp2(0xd99b66, 0.0045);
    this.scene.fog = this.activeFog;

    // Lightweight HDRI environment reflections for PBR & wet puddles
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(this.isMobile ? 70 : 62, width / height, 0.2, 420);

    // Lighting
    this.hemiLight = new THREE.HemisphereLight(0xfde68a, 0x334155, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffb86c, 2.8);
    this.sunLight.position.set(60, 32, -45);
    this.sunLight.castShadow = true;
    const shadowRes = this.isMobile ? 1024 : 2048;
    this.sunLight.shadow.mapSize.set(shadowRes, shadowRes);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 160;
    const d = 25;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.04;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Atmospheric Sky Shader
    this.sky = new Sky();
    this.sky.scale.setScalar(900);
    this.scene.add(this.sky);

    this.rimLight = new THREE.DirectionalLight(0xffedd5, 1.1);
    this.rimLight.position.set(-40, 18, 50);
    this.scene.add(this.rimLight);

    this.buildTerrain();
    this.buildEnvironmentProps();
    this.buildGodRays();
    this.buildParticles();
    this.buildDustAndSkids();
    this.buildDebugVectors();
    this.spawnHeroVehicle();

    this.applyConfig(this.config);

    // Load Forza-level hero-car.glb asynchronously and upgrade in place
    void loadHeroCarGlb().then((hero) => {
      if (!hero || !this.vehicle) return;
      this.cleanupVehicleTempResources();
      this.vehicle.chassis.clear();
      this.vehicle.chassis.add(hero.root);
      this.vehicle.wheels = hero.wheels;
      this.vehicle.steeringPivots = hero.steeringPivots;
      if (hero.steeringWheel) this.vehicle.steeringWheel = hero.steeringWheel;
      if (hero.taillights.length > 0) this.vehicle.taillights = hero.taillights;

      this.cacheVehicleMaterials();
      this.attachVehicleLightsAndFlames();
      this.applyVehicleStyle(this.config.renderStyle);
    });

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);

    this.lastTime = performance.now();
    this.animate();
  }

  private getTrackPoint(angle: number, lateral = 0): THREE.Vector3 {
    const x = Math.cos(angle) * (TRACK_RX + lateral);
    const z = Math.sin(angle) * (TRACK_RZ + lateral);
    const y = this.getHeightAt(x, z);
    return new THREE.Vector3(x, y, z);
  }

  private getBiomeAtAngle(angle: number): BiomeType {
    const norm = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    if (norm < Math.PI * 0.5) return 'mud';
    if (norm < Math.PI) return 'asphalt';
    if (norm < Math.PI * 1.5) return 'desert';
    return 'snow';
  }

  private getHeightAt(x: number, z: number): number {
    const r = Math.sqrt((x / TRACK_RX) ** 2 + (z / TRACK_RZ) ** 2);
    const roadDist = Math.abs(r - 1.0);
    const angle = Math.atan2(z, x);
    const normAngle = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

    // Gentle hills along the circuit
    let baseH = Math.sin(normAngle * 2) * 1.8 + Math.cos(normAngle * 3) * 0.9;

    // River ford dip in Mud quadrant (angle ~ 0..0.45)
    if (normAngle >= 0 && normAngle <= 0.55) {
      const dip = Math.sin((normAngle / 0.55) * Math.PI);
      baseH -= dip * 1.35;
    }

    // Smoothly flatten roadbed inside road half-width (roadDist <= 0.08) while keeping raised snowbanks/hills outside
    const roadBlend = THREE.MathUtils.smoothstep(roadDist, 0.08, 0.18);
    const mountainFactor = Math.max(0, roadDist - 0.13) * 16.0;
    const noise =
      Math.sin(x * 0.08) * Math.cos(z * 0.08) * 3.5 +
      Math.sin(x * 0.21 + z * 0.15) * 1.2;

    return (
      baseH +
      roadBlend *
        (mountainFactor * (0.6 + 0.4 * Math.sin(x * 0.05)) + noise)
    );
  }

  private buildTerrain() {
    const size = 280;
    const segs = 160;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const noiseVals = new Float32Array(pos.count);
    const initialColors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = this.getHeightAt(x, z);
      pos.setY(i, y);

      noiseVals[i] =
        (Math.sin(x * 0.09 + Math.cos(z * 0.07)) +
          Math.cos(z * 0.11 - Math.sin(x * 0.08))) *
        0.028;
    }

    this.terrainNoiseValues = noiseVals;
    geo.setAttribute('color', new THREE.BufferAttribute(initialColors, 3));
    geo.computeVertexNormals();

    // 1024x1024 Procedural PBR Terrain Textures (map, normalMap, roughnessMap)
    const texSize = 1024;
    const albedoCanvas = document.createElement('canvas');
    const normalCanvas = document.createElement('canvas');
    const roughCanvas = document.createElement('canvas');
    albedoCanvas.width = normalCanvas.width = roughCanvas.width = texSize;
    albedoCanvas.height = normalCanvas.height = roughCanvas.height = texSize;

    const aCtx = albedoCanvas.getContext('2d')!;
    const nCtx = normalCanvas.getContext('2d')!;
    const rCtx = roughCanvas.getContext('2d')!;
    const aImg = aCtx.createImageData(texSize, texSize);
    const nImg = nCtx.createImageData(texSize, texSize);
    const rImg = rCtx.createImageData(texSize, texSize);

    // Seamless multi-octave 2D value noise (eliminates all directional sine stripes & moire)
    const makeGrid = (n: number, seed: number) => {
      const g = new Float32Array(n * n);
      for (let i = 0; i < g.length; i++) {
        const v = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
        g[i] = v - Math.floor(v);
      }
      return g;
    };
    const sampleGrid = (g: Float32Array, n: number, u: number, v: number) => {
      const fx = u * n;
      const fy = v * n;
      const x0 = Math.floor(fx) % n;
      const y0 = Math.floor(fy) % n;
      const x1 = (x0 + 1) % n;
      const y1 = (y0 + 1) % n;
      const tx = fx - Math.floor(fx);
      const ty = fy - Math.floor(fy);
      const sx = tx * tx * (3 - 2 * tx);
      const sy = ty * ty * (3 - 2 * ty);
      const a = g[y0 * n + x0];
      const b = g[y0 * n + x1];
      const c = g[y1 * n + x0];
      const d = g[y1 * n + x1];
      return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
    };

    const g1 = makeGrid(16, 1.3);
    const g2 = makeGrid(32, 4.7);
    const g3 = makeGrid(64, 9.1);

    const hField = new Float32Array(texSize * texSize);
    for (let y = 0; y < texSize; y++) {
      const v = y / texSize;
      for (let x = 0; x < texSize; x++) {
        const u = x / texSize;
        const idx = y * texSize + x;
        const grain =
          (sampleGrid(g1, 16, u, v) * 0.55 +
            sampleGrid(g2, 32, u, v) * 0.3 +
            sampleGrid(g3, 64, u, v) * 0.15 -
            0.5) *
          0.9;
        hField[idx] = grain;

        const baseShade = 218 + Math.round(grain * 32);
        const p = idx * 4;
        aImg.data[p] = THREE.MathUtils.clamp(baseShade, 165, 250);
        aImg.data[p + 1] = THREE.MathUtils.clamp(baseShade - 3, 162, 248);
        aImg.data[p + 2] = THREE.MathUtils.clamp(baseShade - 6, 158, 245);
        aImg.data[p + 3] = 255;

        const roughVal = THREE.MathUtils.clamp(175 + Math.round(grain * 55), 85, 242);
        rImg.data[p] = roughVal;
        rImg.data[p + 1] = roughVal;
        rImg.data[p + 2] = roughVal;
        rImg.data[p + 3] = 255;
      }
    }

    for (let y = 0; y < texSize; y++) {
      for (let x = 0; x < texSize; x++) {
        const idx = y * texSize + x;
        const xm = (x - 1 + texSize) % texSize;
        const xp = (x + 1) % texSize;
        const ym = (y - 1 + texSize) % texSize;
        const yp = (y + 1) % texSize;
        const dx = (hField[y * texSize + xp] - hField[y * texSize + xm]) * 2.2;
        const dy = (hField[yp * texSize + x] - hField[ym * texSize + x]) * 2.2;
        const nz = 1.0;
        const len = Math.sqrt(dx * dx + dy * dy + nz * nz);
        const p = idx * 4;
        nImg.data[p] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
        nImg.data[p + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
        nImg.data[p + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
        nImg.data[p + 3] = 255;
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    nCtx.putImageData(nImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    const setupTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(6, 6);
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = maxAniso;
      if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    this.terrainAlbedoTex = setupTex(albedoCanvas, true);
    this.terrainNormalTex = setupTex(normalCanvas, false);
    this.terrainRoughTex = setupTex(roughCanvas, false);

    this.terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.terrainAlbedoTex,
      normalMap: this.terrainNormalTex,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: this.terrainRoughTex,
      roughness: 0.78,
      metalness: 0.06,
    });

    this.terrainMesh = new THREE.Mesh(geo, this.terrainMat);
    this.terrainMesh.castShadow = false;
    this.terrainMesh.receiveShadow = true;
    this.scene.add(this.terrainMesh);

    this.terrainWireOverlay = new THREE.Mesh(geo, this.wireframeOverlayMat);
    this.terrainWireOverlay.position.y = 0.04;
    this.terrainWireOverlay.visible = false;
    this.scene.add(this.terrainWireOverlay);

    // River ford water plane in the Mud quadrant
    const waterGeo = new THREE.PlaneGeometry(46, 34, 32, 32);
    waterGeo.rotateX(-Math.PI / 2);
    this.waterMat = new THREE.MeshStandardMaterial({
      color: 0x1e607a,
      roughness: 0.12,
      metalness: 0.65,
      transparent: true,
      opacity: 0.78,
    });
    this.waterMesh = new THREE.Mesh(waterGeo, this.waterMat);
    this.waterMesh.position.set(TRACK_RX - 2, -0.35, 14);
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);

    // Animated water caustics ripple plane
    const causticsGeo = new THREE.PlaneGeometry(42, 30, 16, 16);
    causticsGeo.rotateX(-Math.PI / 2);
    const causticsMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      wireframe: true,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.causticsMesh = new THREE.Mesh(causticsGeo, causticsMat);
    this.causticsMesh.position.set(TRACK_RX - 2, -0.28, 14);
    this.scene.add(this.causticsMesh);

    // Reflective puddles along road transition (sky-tinted, never flat black)
    this.puddleMat = new THREE.MeshStandardMaterial({
      color: 0x6488a8,
      roughness: 0.06,
      metalness: 0.62,
      envMapIntensity: 2.2,
      transparent: true,
      opacity: 0.84,
    });
    for (let i = 0; i < 14; i++) {
      const a = 0.48 + i * 0.08;
      const pt = this.getTrackPoint(a, (i % 2 === 0 ? -1 : 1) * 2.2);
      const puddle = new THREE.Mesh(
        new THREE.CircleGeometry(1.4 + (i % 3) * 0.6, 16),
        this.puddleMat
      );
      puddle.rotation.x = -Math.PI / 2;
      puddle.position.set(pt.x, pt.y + 0.05, pt.z);
      this.puddleGroup.add(puddle);
    }
    this.scene.add(this.puddleGroup);

    // Crisp dark asphalt road ribbon + weathered highway lane markings for Asphalt Highway
    this.tarmacMat = new THREE.MeshStandardMaterial({
      color: 0x111419,
      map: this.terrainAlbedoTex,
      normalMap: this.terrainNormalTex,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.38,
      metalness: 0.16,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    this.centerLineMat = new THREE.MeshStandardMaterial({
      color: 0xc99e2c,
      roughness: 0.65,
      transparent: true,
      opacity: 0.58,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.edgeLineMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.65,
      transparent: true,
      opacity: 0.48,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const segCount = 128;
    for (let i = 0; i < segCount; i++) {
      const a = (i / segCount) * Math.PI * 2;
      const nextSegA = ((i + 1) / segCount) * Math.PI * 2;
      const nextA = ((i + 0.55) / segCount) * Math.PI * 2;

      // Crisp dark tarmac surface slab on flattened roadbed (+0.08 above terrain)
      const r1 = this.getTrackPoint(a, 0);
      const r2 = this.getTrackPoint(nextSegA, 0);
      const rLen = r1.distanceTo(r2) + 0.45;
      const tarmac = new THREE.Mesh(new THREE.PlaneGeometry(11.6, rLen), this.tarmacMat);
      tarmac.position.set((r1.x + r2.x) * 0.5, (r1.y + r2.y) * 0.5 + 0.08, (r1.z + r2.z) * 0.5);
      tarmac.lookAt(r2.x, r2.y + 0.08, r2.z);
      tarmac.rotateX(-Math.PI / 2);
      tarmac.receiveShadow = true;
      tarmac.userData.theta = a;
      tarmac.userData.asphaltRole = 'tarmac';
      this.asphaltMarkingsGroup.add(tarmac);

      const p1 = this.getTrackPoint(a, 0);
      const p2 = this.getTrackPoint(nextA, 0);
      const len = p1.distanceTo(p2);

      // Dashed weathered yellow center line (+0.11 above terrain)
      if (i % 2 === 0) {
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.22, len), this.centerLineMat);
        dash.position.set((p1.x + p2.x) * 0.5, (p1.y + p2.y) * 0.5 + 0.11, (p1.z + p2.z) * 0.5);
        dash.lookAt(p2.x, p2.y + 0.11, p2.z);
        dash.rotateX(-Math.PI / 2);
        dash.receiveShadow = true;
        dash.userData.theta = a;
        dash.userData.asphaltRole = 'center';
        this.asphaltMarkingsGroup.add(dash);
      }

      // Weathered white edge lines narrowed inward (75% of asphalt half-width)
      for (const side of [-4.3, 4.3]) {
        const e1 = this.getTrackPoint(a, side);
        const e2 = this.getTrackPoint(nextSegA, side);
        const eLen = e1.distanceTo(e2) + 0.25;
        const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.16, eLen), this.edgeLineMat);
        edge.position.set((e1.x + e2.x) * 0.5, (e1.y + e2.y) * 0.5 + 0.11, (e1.z + e2.z) * 0.5);
        edge.lookAt(e2.x, e2.y + 0.11, e2.z);
        edge.rotateX(-Math.PI / 2);
        edge.receiveShadow = true;
        edge.userData.theta = a;
        edge.userData.asphaltRole = 'edge';
        this.asphaltMarkingsGroup.add(edge);
      }
    }
    this.asphaltMarkingsGroup.visible = false;
    this.scene.add(this.asphaltMarkingsGroup);
  }

  private createCraggyRockGeometry(radius: number, seed: number, isDesert: boolean): THREE.BufferGeometry {
    const geo = new THREE.IcosahedronGeometry(radius, 1);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const lowCol = new THREE.Color(isDesert ? 0x5c260e : 0x292524);
    const highCol = new THREE.Color(isDesert ? 0xc26d38 : 0x78716c);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n =
        Math.sin(vx * 2.1 + seed) * Math.cos(vz * 2.1 - seed) * 0.28 +
        Math.sin(vy * 3.3 + seed * 0.7) * 0.14;
      const factor = 1 + n;
      pos.setXYZ(i, vx * factor, vy * (0.78 + n * 0.4), vz * factor);

      const t = THREE.MathUtils.clamp((vy / radius) * 0.5 + 0.5 + n * 0.4, 0, 1);
      c.copy(lowCol).lerp(highCol, t);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }

  private buildEnvironmentProps() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3f2a1d, roughness: 0.92, flatShading: true });
    const foliageMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      flatShading: true,
    });
    const snowFoliageMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.82,
      flatShading: true,
    });
    const cragMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.terrainAlbedoTex,
      normalMap: this.terrainNormalTex,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughness: 0.78,
      flatShading: false,
    });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.9 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x8a6446, roughness: 0.88 });
    const flagAmberMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x78350f,
      emissiveIntensity: 0.35,
      side: THREE.DoubleSide,
    });
    const flagCyanMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x075985,
      emissiveIntensity: 0.35,
      side: THREE.DoubleSide,
    });

    for (let i = 0; i < 110; i++) {
      const angle = (i / 110) * Math.PI * 2;
      const side = i % 2 === 0 ? 1 : -1;
      const offset = side * (12.5 + (i % 5) * 4.5);
      const pt = this.getTrackPoint(angle, offset);
      const biome = this.getBiomeAtAngle(angle);

      if (biome === 'mud' || biome === 'asphalt' || biome === 'snow') {
        // Faceted procedural cone tree (used in Low-Poly, Toon, PSX, Synthwave, Wireframe)
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 2.4, 7), trunkMat);
        trunk.position.y = 1.2;
        trunk.castShadow = true;
        tree.add(trunk);

        for (let tier = 0; tier < 3; tier++) {
          const mat =
            biome === 'snow' && tier === 2 && i % 2 === 0 ? snowFoliageMat : foliageMat;
          const cone = new THREE.Mesh(
            new THREE.ConeGeometry(2.1 - tier * 0.48, 2.9 - tier * 0.35, 6),
            mat
          );
          cone.position.y = 2.5 + tier * 1.45;
          cone.rotation.y = tier * 0.6 + i * 0.3;
          cone.castShadow = true;
          tree.add(cone);
        }
        const scale = 0.85 + (i % 4) * 0.24;
        tree.scale.setScalar(scale);
        tree.rotation.z = ((i % 5) - 2) * 0.025;
        tree.rotation.x = ((i % 3) - 1) * 0.02;
        tree.updateMatrixWorld(true);

        const tBox = new THREE.Box3().setFromObject(tree);
        const groundY = Math.max(
          pt.y,
          this.getHeightAt(pt.x + 1.4, pt.z),
          this.getHeightAt(pt.x - 1.4, pt.z),
          this.getHeightAt(pt.x, pt.z + 1.4),
          this.getHeightAt(pt.x, pt.z - 1.4)
        );
        tree.position.set(pt.x, groundY - tBox.min.y - 0.1, pt.z);
        tree.updateMatrix();
        this.treeMatrices.push(tree.matrix.clone());
        this.treesGroup.add(tree);

        const helper = new THREE.Box3Helper(new THREE.Box3().setFromObject(tree), 0x22c55e);
        helper.visible = false;
        this.scene.add(helper);
        this.colliderHelpers.push(helper);
      } else {
        // Displaced craggy desert rock formation grounded via Box3
        const rock = new THREE.Mesh(
          this.createCraggyRockGeometry(1.7 + (i % 3) * 0.85, i * 1.7, true),
          cragMat
        );
        rock.scale.set(1.25, 1.35, 1.05);
        rock.rotation.y = i * 0.9;
        rock.updateMatrixWorld(true);
        const rBox = new THREE.Box3().setFromObject(rock);
        const minRockGroundY = Math.min(
          pt.y,
          this.getHeightAt(pt.x + 1.5, pt.z),
          this.getHeightAt(pt.x - 1.5, pt.z),
          this.getHeightAt(pt.x, pt.z + 1.5),
          this.getHeightAt(pt.x, pt.z - 1.5)
        );
        rock.position.set(pt.x, minRockGroundY - rBox.min.y - 0.35, pt.z);
        rock.castShadow = true;
        rock.receiveShadow = true;
        this.propsGroup.add(rock);
      }

      // Craggy river rocks near ford grounded via Box3
      if (biome === 'mud' && i % 3 === 0) {
        const rPt = this.getTrackPoint(angle, side * 6.8);
        const riverRock = new THREE.Mesh(
          this.createCraggyRockGeometry(0.85, i * 2.3, false),
          cragMat
        );
        riverRock.scale.set(1.3, 0.72, 1.1);
        riverRock.updateMatrixWorld(true);
        const rrBox = new THREE.Box3().setFromObject(riverRock);
        const minRiverY = Math.min(
          rPt.y,
          this.getHeightAt(rPt.x + 0.8, rPt.z),
          this.getHeightAt(rPt.x - 0.8, rPt.z),
          this.getHeightAt(rPt.x, rPt.z + 0.8),
          this.getHeightAt(rPt.x, rPt.z - 0.8)
        );
        riverRock.position.set(rPt.x, minRiverY - rrBox.min.y - 0.25, rPt.z);
        riverRock.castShadow = true;
        this.propsGroup.add(riverRock);
      }
    }
    this.propsGroup.add(this.treesGroup);
    this.pbrTreesGroup.visible = false;
    this.scene.add(this.pbrTreesGroup);

    // Load realistic branching tree.glb and render via InstancedMesh for PBR mode
    void loadPbrTreeGlb().then((treeScene) => {
      if (!treeScene || this.treeMatrices.length === 0) return;
      treeScene.updateMatrixWorld(true);
      const count = this.treeMatrices.length;

      treeScene.traverse((obj) => {
        if (!(obj as THREE.Mesh).isMesh) return;
        const m = obj as THREE.Mesh;
        const geo = m.geometry.clone();
        geo.applyMatrix4(m.matrixWorld);

        const isFoliage = m.name.toLowerCase().includes('foliage');
        const mat = new THREE.MeshStandardMaterial({
          color: isFoliage ? 0x2a5a2c : 0x4e3524,
          map: this.terrainAlbedoTex,
          normalMap: this.terrainNormalTex,
          normalScale: new THREE.Vector2(isFoliage ? 0.7 : 1.1, isFoliage ? 0.7 : 1.1),
          roughness: isFoliage ? 0.8 : 0.92,
          metalness: 0.03,
        });

        const inst = new THREE.InstancedMesh(geo, mat, count);
        inst.castShadow = true;
        inst.receiveShadow = true;
        for (let idx = 0; idx < count; idx++) {
          inst.setMatrixAt(idx, this.treeMatrices[idx]);
        }
        inst.instanceMatrix.needsUpdate = true;
        this.pbrTreesGroup.add(inst);
      });

      this.pbrTreesLoaded = true;
      const showPbr = this.config.renderStyle === 'pbr';
      this.pbrTreesGroup.visible = showPbr;
      this.treesGroup.visible = !showPbr;
    });

    // Roadside speed & scale props: wooden guardrails, rally flags, mile markers
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const nextA = ((i + 1) / 48) * Math.PI * 2;
      const side = i % 2 === 0 ? 1 : -1;

      // Wooden guardrail segments on outer/inner curves
      if (i % 2 === 0) {
        const p1 = this.getTrackPoint(a, 7.6);
        const p2 = this.getTrackPoint(nextA, 7.6);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 0.18), postMat);
        post.position.set(p1.x, p1.y + 0.45, p1.z);
        post.castShadow = true;
        this.propsGroup.add(post);

        const segVec = new THREE.Vector3().subVectors(p2, p1);
        const len = segVec.length();
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, len), railMat);
        rail.position.copy(p1).addScaledVector(segVec, 0.5);
        rail.position.y += 0.68;
        rail.lookAt(p2.x, p2.y + 0.68, p2.z);
        rail.castShadow = true;
        this.propsGroup.add(rail);
      }

      // Rally flags & mile markers every few segments
      if (i % 4 === 0) {
        const fPt = this.getTrackPoint(a, side * 7.8);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.2, 6), postMat);
        pole.position.set(fPt.x, fPt.y + 1.6, fPt.z);
        pole.castShadow = true;
        this.propsGroup.add(pole);

        const banner = new THREE.Mesh(
          new THREE.PlaneGeometry(0.95, 0.55),
          i % 8 === 0 ? flagAmberMat : flagCyanMat
        );
        banner.position.set(fPt.x, fPt.y + 2.85, fPt.z);
        banner.rotation.y = -a + Math.PI / 2;
        this.propsGroup.add(banner);
      }
    }

    // Distant low-poly mountain & canyon perimeter ring so the horizon never ends in a void
    const mtnMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.92,
      flatShading: true,
    });
    const canyonMat = new THREE.MeshStandardMaterial({
      color: 0x7c4a2d,
      roughness: 0.9,
      flatShading: true,
    });
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const dist = 148 + (i % 3) * 14;
      const h = 24 + (i % 5) * 9;
      const r = 22 + (i % 4) * 7;
      const peak = new THREE.Mesh(
        new THREE.ConeGeometry(r, h, 5 + (i % 2)),
        i % 3 === 1 ? canyonMat : mtnMat
      );
      peak.position.set(Math.cos(a) * dist, h * 0.42 - 2, Math.sin(a) * dist);
      peak.rotation.y = a + i;
      this.propsGroup.add(peak);
    }

    this.propsGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.userData.originalMaterial = mesh.material;
      }
    });
    this.scene.add(this.propsGroup);
  }

  private buildGodRays() {
    const rayMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.048,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    for (let i = 0; i < 8; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(7.5, 48, 12, 1, true), rayMat);
      cone.position.set(TRACK_RX - 8 + i * 3.5, 16, -12 + i * 8);
      cone.rotation.z = -0.52;
      cone.rotation.x = 0.25;
      this.godRayGroup.add(cone);
    }
    this.scene.add(this.godRayGroup);
  }

  private createSoftParticleTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.65)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  private createParticlePoints(color: number, size: number, count: number, opacity: number) {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color,
      size,
      map: this.particleTex,
      transparent: true,
      opacity,
      alphaTest: 0.01,
      depthWrite: false,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    this.scene.add(pts);
    return pts;
  }

  private buildParticles() {
    this.particleTex = this.createSoftParticleTexture();
    this.waterPoints = this.createParticlePoints(0xe0f2fe, 0.2, 180, 0.65);
    this.mudPoints = this.createParticlePoints(0x5c4033, 0.18, 180, 0.78);
    this.smokePoints = this.createParticlePoints(0xcbd5e1, 0.3, 120, 0.32);

    // Rain streaks
    const rainGeo = new THREE.BufferGeometry();
    const rainPos = new Float32Array(600 * 3);
    for (let i = 0; i < 600; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 90;
      rainPos[i * 3 + 1] = Math.random() * 35;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xbae6fd,
      size: 0.11,
      map: this.particleTex,
      transparent: true,
      opacity: 0.42,
      alphaTest: 0.01,
      depthWrite: false,
    });
    this.rainPoints = new THREE.Points(rainGeo, rainMat);
    this.rainPoints.frustumCulled = false;
    this.scene.add(this.rainPoints);
  }

  private buildDustAndSkids() {
    for (let i = 0; i < 36; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.particleTex,
        color: 0x8c6239,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.scene.add(sprite);
      this.dustPool.push({ sprite, vx: 0, vy: 0, vz: 0, life: 1, maxLife: 1 });
    }

    const skidGeo = new THREE.PlaneGeometry(0.36, 1.45);
    skidGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 80; i++) {
      const skidMat = new THREE.MeshBasicMaterial({
        map: this.particleTex,
        color: 0x0f172a,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(skidGeo, skidMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.skidMeshes.push(mesh);
    }
  }

  private buildDebugVectors() {
    this.velArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(0, 1.2, 0),
      4,
      0x22c55e
    );
    this.fwdArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(0, 1.5, 0),
      3,
      0x38bdf8
    );
    this.suspArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 1.2, 0),
      2.2,
      0xf59e0b
    );
    this.debugGroup.add(this.velArrow, this.fwdArrow, this.suspArrow);
    this.debugGroup.visible = false;
    this.scene.add(this.debugGroup);
  }

  private cacheVehicleMaterials() {
    this.vehicle.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && !obj.userData.isHelper) {
        const mesh = obj as THREE.Mesh;
        if (!mesh.userData.originalMaterial) {
          mesh.userData.originalMaterial = mesh.material;
        }
      }
    });
  }

  private attachVehicleLightsAndFlames() {
    for (const s of this.bloomSprites) {
      s.parent?.remove(s);
      (s.material as THREE.SpriteMaterial).dispose();
    }
    this.bloomSprites = [];
    for (const f of this.nitroFlames) {
      f.parent?.remove(f);
      f.geometry.dispose();
      (f.material as THREE.Material).dispose();
    }
    this.nitroFlames = [];

    for (const tl of this.vehicle.taillights) {
      const haloMat = new THREE.SpriteMaterial({
        map: this.particleTex,
        color: 0xff3b1f,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(0.95, 0.55, 1);
      tl.add(halo);
      this.bloomSprites.push(halo);
    }

    for (const tip of this.vehicle.exhaustTips) {
      const flameGeo = new THREE.ConeGeometry(0.14, 0.95, 8);
      flameGeo.rotateX(-Math.PI / 2);
      const flameMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.userData.isHelper = true;
      flame.position.copy(tip).add(new THREE.Vector3(0, 0, -0.45));
      flame.visible = false;
      flame.scale.set(0, 0, 0);
      this.vehicle.chassis.add(flame);
      this.nitroFlames.push(flame);
    }
  }

  private spawnHeroVehicle() {
    this.cleanupVehicleTempResources();
    if (this.vehicle) {
      this.scene.remove(this.vehicle.group);
    }
    this.vehicle = buildHeroPlaceholder();
    this.cacheVehicleMaterials();
    this.scene.add(this.vehicle.group);
    this.vehicle.colliderHelper.visible = this.config.debug.showColliders;

    // Grounded contact shadow decal directly beneath the chassis (fades to 0% well before edges)
    const csCanvas = document.createElement('canvas');
    csCanvas.width = 128;
    csCanvas.height = 128;
    const csCtx = csCanvas.getContext('2d')!;
    const csGrad = csCtx.createRadialGradient(64, 64, 4, 64, 64, 48);
    csGrad.addColorStop(0, 'rgba(0,0,0,0.58)');
    csGrad.addColorStop(0.55, 'rgba(0,0,0,0.18)');
    csGrad.addColorStop(1, 'rgba(0,0,0,0)');
    csCtx.fillStyle = csGrad;
    csCtx.fillRect(0, 0, 128, 128);
    const csTex = new THREE.CanvasTexture(csCanvas);
    this.contactShadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 4.3),
      new THREE.MeshBasicMaterial({
        map: csTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    this.contactShadowMesh.userData.isHelper = true;
    this.contactShadowMesh.rotation.x = -Math.PI / 2;
    this.contactShadowMesh.position.y = 0.01;
    this.vehicle.group.add(this.contactShadowMesh);

    this.attachVehicleLightsAndFlames();
    this.applyVehicleStyle(this.config.renderStyle);
  }

  private cleanupVehicleTempResources() {
    for (const edge of this.tempVehicleEdges) {
      edge.parent?.remove(edge);
      edge.geometry.dispose();
      (edge.material as THREE.Material).dispose();
    }
    this.tempVehicleEdges = [];
    for (const mat of this.tempVehicleMaterials) {
      mat.dispose();
    }
    this.tempVehicleMaterials = [];
  }

  private cleanupPropTempResources() {
    for (const edge of this.tempPropEdges) {
      edge.parent?.remove(edge);
      edge.geometry.dispose();
      (edge.material as THREE.Material).dispose();
    }
    this.tempPropEdges = [];
    for (const mat of this.tempPropMaterials) {
      mat.dispose();
    }
    this.tempPropMaterials = [];
  }

  private applyAsphaltStyle(style: RenderStyle) {
    for (const m of this.tempAsphaltMaterials) m.dispose();
    this.tempAsphaltMaterials = [];

    let tMat: THREE.Material = this.tarmacMat;
    let cMat: THREE.Material = this.centerLineMat;
    let eMat: THREE.Material = this.edgeLineMat;

    if (style === 'pbr') {
      tMat = this.tarmacMat;
      cMat = this.centerLineMat;
      eMat = this.edgeLineMat;
    } else if (style === 'lowpoly') {
      tMat = new THREE.MeshStandardMaterial({
        color: 0x181c24,
        flatShading: true,
        roughness: 0.9,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      cMat = this.centerLineMat;
      eMat = this.edgeLineMat;
      this.tempAsphaltMaterials.push(tMat);
    } else if (style === 'toon') {
      tMat = new THREE.MeshToonMaterial({ color: 0x181c24 });
      cMat = new THREE.MeshToonMaterial({ color: 0xfacc15 });
      eMat = new THREE.MeshToonMaterial({ color: 0xf8fafc });
      this.tempAsphaltMaterials.push(tMat, cMat, eMat);
    } else if (style === 'psx') {
      const pt = new THREE.MeshStandardMaterial({
        color: 0x161a22,
        flatShading: true,
        roughness: 0.88,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      const pc = new THREE.MeshStandardMaterial({
        color: 0xd9ad26,
        flatShading: true,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      const pe = new THREE.MeshStandardMaterial({
        color: 0xdbe2ea,
        flatShading: true,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      this.applyPsxShader(pt, true);
      this.applyPsxShader(pc, true);
      this.applyPsxShader(pe, true);
      tMat = pt;
      cMat = pc;
      eMat = pe;
      this.tempAsphaltMaterials.push(pt, pc, pe);
    } else if (style === 'synthwave') {
      tMat = new THREE.MeshStandardMaterial({
        color: 0x0c0618,
        roughness: 0.85,
        emissive: 0x1b0530,
        emissiveIntensity: 0.35,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      cMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
      eMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
      this.tempAsphaltMaterials.push(tMat, cMat, eMat);
    } else if (style === 'wireframe') {
      tMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true });
      cMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, wireframe: true });
      eMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true });
      this.tempAsphaltMaterials.push(tMat, cMat, eMat);
    }

    for (const child of this.asphaltMarkingsGroup.children) {
      const mesh = child as THREE.Mesh;
      const role = mesh.userData.asphaltRole;
      if (role === 'tarmac') mesh.material = tMat;
      else if (role === 'center') mesh.material = cMat;
      else if (role === 'edge') mesh.material = eMat;
    }
  }

  private applyPropsStyle(style: RenderStyle) {
    this.cleanupPropTempResources();

    const wireMat =
      style === 'wireframe'
        ? new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true })
        : null;
    const synthMat =
      style === 'synthwave'
        ? new THREE.MeshStandardMaterial({
            color: 0x0d0d1a,
            roughness: 0.88,
            metalness: 0.15,
            emissive: 0x1e0536,
            emissiveIntensity: 0.3,
          })
        : null;
    const synthEdgePink =
      style === 'synthwave' ? new THREE.LineBasicMaterial({ color: 0xf43f5e }) : null;
    const synthEdgeCyan =
      style === 'synthwave' ? new THREE.LineBasicMaterial({ color: 0x22d3ee }) : null;

    if (wireMat) this.tempPropMaterials.push(wireMat);
    if (synthMat) this.tempPropMaterials.push(synthMat);
    if (synthEdgePink) this.tempPropMaterials.push(synthEdgePink);
    if (synthEdgeCyan) this.tempPropMaterials.push(synthEdgeCyan);

    const toonCache = new Map<THREE.Material, THREE.MeshToonMaterial>();
    const lowPolyCache = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    const psxCache = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    let idx = 0;

    this.propsGroup.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      const orig = mesh.userData.originalMaterial as THREE.MeshStandardMaterial | undefined;
      if (!orig) return;

      if (style === 'pbr') {
        mesh.material = orig;
      } else if (style === 'lowpoly') {
        let lp = lowPolyCache.get(orig);
        if (!lp) {
          lp = new THREE.MeshStandardMaterial({
            color: orig.color ? orig.color.clone() : 0xffffff,
            vertexColors: orig.vertexColors,
            flatShading: true,
            roughness: 0.94,
            metalness: 0.04,
            side: orig.side,
          });
          lowPolyCache.set(orig, lp);
          this.tempPropMaterials.push(lp);
        }
        mesh.material = lp;
      } else if (style === 'wireframe' && wireMat) {
        mesh.material = wireMat;
      } else if (style === 'synthwave' && synthMat) {
        mesh.material = synthMat;
        if (idx % 2 === 0 || mesh.geometry.attributes.position.count < 200) {
          const edgeGeo = new THREE.EdgesGeometry(mesh.geometry, 25);
          const edgeMat = (idx % 2 === 0 ? synthEdgePink : synthEdgeCyan)!.clone();
          const edges = new THREE.LineSegments(edgeGeo, edgeMat);
          mesh.add(edges);
          this.tempPropEdges.push(edges);
        }
      } else if (style === 'toon') {
        let tm = toonCache.get(orig);
        if (!tm) {
          tm = new THREE.MeshToonMaterial({
            color: orig.color ? orig.color.clone() : 0xffffff,
            vertexColors: orig.vertexColors,
            side: orig.side,
          });
          toonCache.set(orig, tm);
          this.tempPropMaterials.push(tm);
        }
        mesh.material = tm;
      } else if (style === 'psx') {
        let pm = psxCache.get(orig);
        if (!pm) {
          pm = new THREE.MeshStandardMaterial({
            color: orig.color ? orig.color.clone() : 0xffffff,
            vertexColors: orig.vertexColors,
            flatShading: true,
            roughness: 0.9,
            side: orig.side,
          });
          this.applyPsxShader(pm, true);
          psxCache.set(orig, pm);
          this.tempPropMaterials.push(pm);
        }
        mesh.material = pm;
      }

      idx++;
    });
  }

  private applyPsxShader(mat: THREE.Material, enabled: boolean) {
    if (enabled) {
      mat.customProgramCacheKey = () => 'psx_retro_v1';
      mat.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
           gl_Position.xyz = floor(gl_Position.xyz * 130.0 + 0.5) / 130.0;`
        );
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <dithering_fragment>',
          `#include <dithering_fragment>
           gl_FragColor.rgb = floor(gl_FragColor.rgb * 31.0 + 0.5) / 31.0;`
        );
      };
    } else {
      mat.customProgramCacheKey = () => 'standard_v1';
      mat.onBeforeCompile = () => {};
    }
    mat.needsUpdate = true;
  }

  private applyVehicleStyle(style: RenderStyle) {
    if (!this.vehicle) return;
    this.cleanupVehicleTempResources();

    const L = this.config.layers;
    let meshIdx = 0;

    this.vehicle.group.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh || obj.userData.isHelper) return;
      const mesh = obj as THREE.Mesh;
      const orig = mesh.userData.originalMaterial as THREE.Material | THREE.Material[] | undefined;
      if (!orig) return;

      const baseMat = Array.isArray(orig) ? orig[0] : orig;
      const std = baseMat as THREE.MeshStandardMaterial;
      const baseColor = std.color ? std.color.clone() : new THREE.Color(0xcbd5e1);
      const baseMap = std.map ?? null;

      // Restore smooth texture filtering when not in PSX mode
      if (baseMap && style !== 'psx') {
        baseMap.minFilter = THREE.LinearMipmapLinearFilter;
        baseMap.magFilter = THREE.LinearFilter;
        baseMap.needsUpdate = true;
      }

      if (style === 'pbr') {
        mesh.material = orig;
        const mats = Array.isArray(orig) ? orig : [orig];
        for (const m of mats) {
          const sm = m as THREE.MeshStandardMaterial;
          if (sm.isMeshStandardMaterial) {
            sm.envMapIntensity = L.roughnessMap ? 1.0 : 0.15;
            if (sm.normalMap) {
              sm.normalScale.set(L.normalMapping ? 1 : 0, L.normalMapping ? 1 : 0);
            }
            if (sm.bumpMap) {
              sm.bumpScale = L.normalMapping ? 0.35 : 0;
            }
          }
        }
      } else if (style === 'lowpoly') {
        const lpMat = new THREE.MeshStandardMaterial({
          color: baseColor,
          map: baseMap,
          flatShading: true,
          roughness: 0.88,
          metalness: 0.08,
          emissive: std.emissive ? std.emissive.clone() : new THREE.Color(0x000000),
          emissiveIntensity: std.emissiveIntensity ?? 0,
        });
        mesh.material = lpMat;
        this.tempVehicleMaterials.push(lpMat);
      } else if (style === 'toon') {
        const toonMat = new THREE.MeshToonMaterial({
          color: baseColor,
          map: baseMap,
          emissive: std.emissive ? std.emissive.clone() : new THREE.Color(0x000000),
          emissiveIntensity: std.emissiveIntensity ?? 0,
        });
        mesh.material = toonMat;
        this.tempVehicleMaterials.push(toonMat);
      } else if (style === 'psx') {
        if (baseMap) {
          baseMap.minFilter = THREE.NearestFilter;
          baseMap.magFilter = THREE.NearestFilter;
          baseMap.needsUpdate = true;
        }
        const psxMat = new THREE.MeshStandardMaterial({
          color: baseColor,
          map: baseMap,
          flatShading: true,
          roughness: 0.85,
          metalness: 0.1,
          emissive: std.emissive ? std.emissive.clone() : new THREE.Color(0x000000),
          emissiveIntensity: std.emissiveIntensity ?? 0,
        });
        this.applyPsxShader(psxMat, true);
        mesh.material = psxMat;
        this.tempVehicleMaterials.push(psxMat);
      } else if (style === 'synthwave') {
        const darkMat = new THREE.MeshStandardMaterial({
          color: 0x0f0720,
          roughness: 0.82,
          metalness: 0.22,
          emissive: 0x240046,
          emissiveIntensity: 0.45,
        });
        mesh.material = darkMat;
        this.tempVehicleMaterials.push(darkMat);

        const edgeGeo = new THREE.EdgesGeometry(mesh.geometry, 24);
        const edgeMat = new THREE.LineBasicMaterial({
          color: meshIdx % 2 === 0 ? 0xf43f5e : 0x22d3ee,
        });
        const edges = new THREE.LineSegments(edgeGeo, edgeMat);
        mesh.add(edges);
        this.tempVehicleEdges.push(edges);
      } else if (style === 'wireframe') {
        const coreMat = new THREE.MeshBasicMaterial({
          color: 0x071426,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1,
        });
        mesh.material = coreMat;
        this.tempVehicleMaterials.push(coreMat);

        const edgeGeo = new THREE.EdgesGeometry(mesh.geometry, 26);
        const edgeMat = new THREE.LineBasicMaterial({ color: 0x38bdf8 });
        const edges = new THREE.LineSegments(edgeGeo, edgeMat);
        mesh.add(edges);
        this.tempVehicleEdges.push(edges);
      }

      meshIdx++;
    });
  }

  private paintTerrainColors(cfg: SandboxConfig) {
    const key = `${cfg.autoTransition ? 'loop' : cfg.biome}_${cfg.layers.proceduralNoise}`;
    if (key === this.currentPaintedBiomeKey) return;
    this.currentPaintedBiomeKey = key;

    const geo = this.terrainMesh.geometry;
    const pos = geo.attributes.position;
    const colorAttr = geo.attributes.color as THREE.BufferAttribute;
    const arr = colorAttr.array as Float32Array;
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const angle = ((Math.atan2(z, x) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const r = Math.sqrt((x / TRACK_RX) ** 2 + (z / TRACK_RZ) ** 2);
      const onRoad = Math.abs(r - 1.0) < 0.13;

      const b: BiomeType = cfg.autoTransition
        ? angle < Math.PI * 0.5
          ? 'mud'
          : angle < Math.PI
          ? 'asphalt'
          : angle < Math.PI * 1.5
          ? 'desert'
          : 'snow'
        : cfg.biome;

      if (b === 'mud') {
        c.setHex(onRoad ? 0x4b382a : 0x2f4528);
      } else if (b === 'asphalt') {
        c.setHex(onRoad ? 0x111419 : 0x1e2e18);
      } else if (b === 'desert') {
        c.setHex(onRoad ? 0xb47b44 : 0xd49b57);
      } else {
        c.setHex(onRoad ? 0x94a3b8 : 0xe2e8f0);
      }

      const n = cfg.layers.proceduralNoise ? this.terrainNoiseValues[i] : 0;
      arr[i * 3] = THREE.MathUtils.clamp(c.r + n, 0, 1);
      arr[i * 3 + 1] = THREE.MathUtils.clamp(c.g + n, 0, 1);
      arr[i * 3 + 2] = THREE.MathUtils.clamp(c.b + n, 0, 1);
    }

    colorAttr.needsUpdate = true;
  }

  public setNitro(active: boolean) {
    this.nitroButtonActive = active;
  }

  public updateConfig(next: SandboxConfig) {
    this.config = structuredClone(next);
    this.applyConfig(next);
  }

  private applyConfig(cfg: SandboxConfig) {
    // 1. Render Style
    this.applyRenderStyle(cfg.renderStyle);

    // 2. Weather, Time of Day & Atmospheric Sky Shader
    const t = cfg.weather.timeOfDay / 100; // 0 = night, 0.72 = golden hour, 0.5 = noon
    const isGolden = t > 0.6 && t < 0.85;
    const isNight = t < 0.2 || t > 0.9;
    const sunElev = isGolden ? 14 : Math.sin(t * Math.PI) * 52 + 4;
    const sunAzim = (t - 0.5) * 140;
    this.sunOffset.set(sunAzim, sunElev, -55);

    const showSky = cfg.renderStyle !== 'synthwave' && cfg.renderStyle !== 'wireframe';
    this.sky.visible = showSky;
    if (showSky) {
      const skyUniforms = this.sky.material.uniforms;
      skyUniforms['turbidity'].value = isGolden ? 6.5 : isNight ? 2.0 : 4.2;
      skyUniforms['rayleigh'].value = isGolden ? 2.2 : isNight ? 0.45 : 1.6;
      skyUniforms['mieCoefficient'].value = isGolden ? 0.005 : 0.004;
      skyUniforms['mieDirectionalG'].value = isGolden ? 0.82 : 0.76;
      skyUniforms['sunPosition'].value.copy(this.sunOffset).normalize().multiplyScalar(400);
    }

    if (cfg.renderStyle === 'pbr' || cfg.renderStyle === 'toon' || cfg.renderStyle === 'lowpoly') {
      if (isNight) {
        this.scene.background = new THREE.Color(0x090d16);
        this.sunLight.color.setHex(0x60a5fa);
        this.sunLight.intensity = 1.05;
        this.activeFog.color.setHex(0x0f172a);
        this.puddleMat.color.setHex(0x334155);
      } else if (isGolden) {
        this.scene.background = new THREE.Color(0x4a3525);
        this.sunLight.color.setHex(0xffb366);
        this.sunLight.intensity = 2.65;
        this.activeFog.color.setHex(0xd99b66);
        this.puddleMat.color.setHex(0x9a7b5c);
      } else {
        this.scene.background = new THREE.Color(0x385878);
        this.sunLight.color.setHex(0xfffbeb);
        this.sunLight.intensity = 1.75;
        this.activeFog.color.setHex(0x94a3b8);
        this.puddleMat.color.setHex(0x6488a8);
      }
    }

    // 2b. Apply 11 Deconstruct Render Layers
    const L = cfg.layers;

    // Show highway lane markings ONLY on Asphalt Highway (or strictly inside [0.54π, 0.96π] during Auto-Transition)
    this.asphaltMarkingsGroup.visible =
      cfg.biome === 'asphalt' || cfg.autoTransition;
    if (this.asphaltMarkingsGroup.visible) {
      for (const child of this.asphaltMarkingsGroup.children) {
        if (cfg.autoTransition) {
          const theta = child.userData.theta as number;
          child.visible = theta >= Math.PI * 0.54 && theta <= Math.PI * 0.96;
        } else {
          child.visible = true;
        }
      }
    }

    // 1. Procedural Noise & In-Place Biome Terrain Painting (never teleports the car)
    this.paintTerrainColors(cfg);

    // 2. Normal Mapping (terrain + asphalt + PBR trees + rocks)
    const normScale = L.normalMapping ? 1.15 : 0;
    this.terrainMat.normalMap = L.normalMapping ? this.terrainNormalTex : null;
    this.terrainMat.normalScale.set(normScale, normScale);
    this.terrainMat.needsUpdate = true;

    if (this.tarmacMat) {
      this.tarmacMat.normalMap = L.normalMapping ? this.terrainNormalTex : null;
      this.tarmacMat.normalScale.set(L.normalMapping ? 0.5 : 0, L.normalMapping ? 0.5 : 0);
      this.tarmacMat.needsUpdate = true;
    }

    this.pbrTreesGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (m.normalMap) {
          m.normalScale.set(L.normalMapping ? 0.9 : 0, L.normalMapping ? 0.9 : 0);
        }
      }
    });

    this.propsGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const orig = obj.userData.originalMaterial as THREE.MeshStandardMaterial | undefined;
        if (orig?.normalMap) {
          orig.normalScale.set(L.normalMapping ? 1.4 : 0, L.normalMapping ? 1.4 : 0);
        }
      }
    });

    // 3. Roughness Map (high-contrast wet/glossy reflections vs flat matte across terrain, asphalt & car)
    const wetness = cfg.weather.rainIntensity / 100;
    this.terrainMat.roughnessMap = L.roughnessMap ? this.terrainRoughTex : null;
    this.terrainMat.roughness = L.roughnessMap ? Math.max(0.18, 0.85 - wetness * 0.6) : 0.65;
    if (this.tarmacMat) {
      this.tarmacMat.roughness = L.roughnessMap ? Math.max(0.16, 0.42 - wetness * 0.24) : 0.72;
    }
    this.scene.environmentIntensity = L.roughnessMap ? 1.15 : 0.05;

    if (cfg.renderStyle === 'pbr') {
      this.vehicle.group.traverse((obj) => {
        if (!(obj as THREE.Mesh).isMesh || obj.userData.isHelper) return;
        const m = (obj as THREE.Mesh).material as THREE.MeshPhysicalMaterial;
        if (m && m.isMeshPhysicalMaterial) {
          m.clearcoat = L.roughnessMap ? 1.0 : 0.0;
          m.envMapIntensity = L.roughnessMap ? 1.45 : 0.1;
          m.needsUpdate = true;
        }
      });
    }

    // 4. Ambient Occlusion (deep crease & contact shadow contrast)
    this.hemiLight.intensity = L.ambientOcclusion ? 0.72 : 1.45;
    this.hemiLight.groundColor.setHex(L.ambientOcclusion ? 0x0b1120 : 0xcbd5e1);
    if (this.contactShadowMesh) {
      (this.contactShadowMesh.material as THREE.MeshBasicMaterial).opacity = L.ambientOcclusion
        ? 0.9
        : 0.15;
    }

    // 5. Soft Directional Shadows
    this.renderer.shadowMap.enabled = L.softShadows;
    this.sunLight.castShadow = L.softShadows;

    // 6. Fresnel Rim Light (unmistakable warm silhouette highlight)
    this.rimLight.intensity = L.fresnelRim ? 3.2 : 0;

    // 7. Planar Reflection
    this.puddleGroup.visible = L.planarReflection;
    this.waterMat.metalness = L.planarReflection ? 0.72 : 0.1;
    this.waterMat.roughness = L.planarReflection ? 0.08 : 0.55;

    // 8. Water Caustics
    this.causticsMesh.visible = L.waterCaustics;

    // 9. Volumetric Fog & God Rays (lower density so distant horizon stays readable)
    this.activeFog.density = L.volumetricFog
      ? 0.0018 + (cfg.weather.fogDensity / 100) * 0.011
      : 0;
    this.scene.fog = L.volumetricFog && !cfg.debug.normalMapPass ? this.activeFog : null;
    this.godRayGroup.visible = L.volumetricFog && cfg.effects.godRays && !isNight && !cfg.debug.normalMapPass;

    // 10. Emissive Bloom (additive light halos + emissive boost, 100% mobile-safe)
    const bloomOn =
      L.emissiveBloom &&
      cfg.effects.bloom &&
      !cfg.debug.normalMapPass &&
      cfg.renderStyle !== 'wireframe';
    for (const halo of this.bloomSprites) {
      halo.visible = bloomOn;
    }
    for (const tl of this.vehicle.taillights) {
      (tl.material as THREE.MeshStandardMaterial).emissiveIntensity = bloomOn ? 2.6 : 0.6;
    }

    // Hide contact shadow in Wireframe / Synthwave / Normal Pass so no box appears
    if (this.contactShadowMesh) {
      this.contactShadowMesh.visible =
        cfg.renderStyle !== 'wireframe' &&
        cfg.renderStyle !== 'synthwave' &&
        !cfg.debug.normalMapPass;
    }

    // 11. ACES Tone Mapping (clear contrast & highlight roll-off jump)
    this.renderer.toneMapping = L.acesToneMapping
      ? THREE.ACESFilmicToneMapping
      : THREE.NoToneMapping;
    this.renderer.toneMappingExposure = L.acesToneMapping
      ? isGolden
        ? 0.82
        : 0.88
      : 1.15;

    this.rainPoints.visible = cfg.weather.rainIntensity > 5;

    // 3. Effects
    this.waterPoints.visible = cfg.effects.waterPhysics;
    this.mudPoints.visible = cfg.effects.mudSplatter;

    // 4. Debug tools
    this.vehicle.colliderHelper.visible = cfg.debug.showColliders;
    for (const h of this.colliderHelpers) h.visible = cfg.debug.showColliders;
    this.terrainWireOverlay.visible = cfg.debug.showWireframe || cfg.renderStyle === 'synthwave';
    this.debugGroup.visible = cfg.debug.physicsVectors;
    this.scene.overrideMaterial = cfg.debug.normalMapPass ? this.normalMat : null;
    if (cfg.debug.normalMapPass) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private applyRenderStyle(style: RenderStyle) {
    const prevStyle = this.currentAppliedStyle;
    this.currentAppliedStyle = style;

    // Only resize/change pixelRatio and PSX shader when entering or leaving PSX pixelated mode
    if (style === 'psx' || prevStyle === 'psx') {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      const targetRatio =
        style === 'psx'
          ? 0.55
          : this.isMobile
          ? Math.min(window.devicePixelRatio, 1.35)
          : Math.min(window.devicePixelRatio, 2);
      this.renderer.setPixelRatio(targetRatio);
      this.renderer.domElement.style.imageRendering = style === 'psx' ? 'pixelated' : 'auto';
      this.renderer.setSize(w, h, false);

      // Authentic PS1 vertex jitter + 15-bit quantization on terrain + NearestFilter
      const isPsx = style === 'psx';
      for (const tex of [this.terrainAlbedoTex, this.terrainNormalTex, this.terrainRoughTex]) {
        tex.minFilter = isPsx ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter;
        tex.magFilter = isPsx ? THREE.NearestFilter : THREE.LinearFilter;
        tex.needsUpdate = true;
      }
      this.applyPsxShader(this.terrainMat, isPsx);
    }

    this.terrainMat.wireframe = false;
    this.terrainMat.flatShading = false;
    if (style === 'psx' || style === 'lowpoly') {
      this.terrainMat.flatShading = true;
    } else if (style === 'wireframe') {
      this.scene.background = new THREE.Color(0x071426);
      this.activeFog.color.setHex(0x071426);
      this.terrainMat.wireframe = true;
    } else if (style === 'synthwave') {
      this.scene.background = new THREE.Color(0x160829);
      this.activeFog.color.setHex(0x2e0854);
      this.terrainWireOverlay.visible = true;
      this.wireframeOverlayMat.color.setHex(0xf43f5e);
    } else {
      this.wireframeOverlayMat.color.setHex(0x38bdf8);
    }

    this.terrainMat.needsUpdate = true;
    this.applyVehicleStyle(style);
    this.applyPropsStyle(style);
    this.applyAsphaltStyle(style);
    if (this.pbrTreesLoaded) {
      const showPbr = style === 'pbr';
      this.pbrTreesGroup.visible = showPbr;
      this.treesGroup.visible = !showPbr;
    }
  }

  private emitParticles(dt: number, pos: THREE.Vector3, forward: THREE.Vector3, biome: BiomeType) {
    const speedFactor = Math.min(1.5, Math.abs(this.speed) / 25);
    const windDriftX = (this.config.weather.windSpeed / 100) * 3.5;

    // Volumetric expanding dust puffs behind rear tires
    const dustColor =
      biome === 'snow'
        ? 0xe2e8f0
        : biome === 'asphalt'
        ? 0x475569
        : biome === 'desert'
        ? 0xd49b57
        : 0x8c6239;

    if (speedFactor > 0.25 && Math.random() < 0.75) {
      const slot = this.dustPool.find((d) => !d.sprite.visible);
      if (slot) {
        const side = Math.random() > 0.5 ? 0.92 : -0.92;
        const rear = new THREE.Vector3(side, 0.35, -1.35)
          .applyQuaternion(this.vehicle.group.quaternion)
          .add(pos);
        slot.sprite.position.copy(rear);
        slot.sprite.scale.setScalar(0.65);
        (slot.sprite.material as THREE.SpriteMaterial).color.setHex(dustColor);
        (slot.sprite.material as THREE.SpriteMaterial).opacity = 0.36;
        slot.sprite.visible = true;
        slot.vx = -forward.x * 1.5 + windDriftX + (Math.random() - 0.5) * 1.2;
        slot.vy = 0.9 + Math.random() * 0.8;
        slot.vz = -forward.z * 1.5 + (Math.random() - 0.5) * 1.2;
        slot.life = 0;
        slot.maxLife = 0.95;
      }
    }

    for (const d of this.dustPool) {
      if (!d.sprite.visible) continue;
      d.life += dt;
      if (d.life >= d.maxLife) {
        d.sprite.visible = false;
        continue;
      }
      const p = d.life / d.maxLife;
      d.sprite.position.x += d.vx * dt;
      d.sprite.position.y += d.vy * dt;
      d.sprite.position.z += d.vz * dt;
      d.sprite.scale.setScalar(0.65 + p * 2.5);
      (d.sprite.material as THREE.SpriteMaterial).opacity = 0.34 * (1 - p);
    }

    // Skid marks / tire tracks behind rear wheels
    this.skidTimer += dt;
    if (speedFactor > 0.3 && this.skidTimer >= 0.045) {
      this.skidTimer = 0;
      for (const side of [-0.92, 0.92]) {
        const skid = this.skidMeshes[this.skidIndex % this.skidMeshes.length];
        this.skidIndex++;
        const rear = new THREE.Vector3(side, 0, -1.25)
          .applyQuaternion(this.vehicle.group.quaternion)
          .add(pos);
        const groundY = this.getHeightAt(rear.x, rear.z);
        skid.position.set(rear.x, groundY + 0.05, rear.z);
        skid.rotation.set(0, Math.atan2(forward.x, forward.z), 0);
        (skid.material as THREE.MeshBasicMaterial).opacity =
          biome === 'asphalt' ? 0.32 : 0.22;
        skid.visible = true;
      }
    }
    for (const skid of this.skidMeshes) {
      if (!skid.visible) continue;
      const mat = skid.material as THREE.MeshBasicMaterial;
      mat.opacity -= dt * 0.09;
      if (mat.opacity <= 0.01) skid.visible = false;
    }

    // Exhaust smoke
    if (Math.random() < 0.75) {
      for (const tip of this.vehicle.exhaustTips) {
        const worldTip = tip.clone().applyQuaternion(this.vehicle.group.quaternion).add(pos);
        this.particles.push({
          x: worldTip.x,
          y: worldTip.y,
          z: worldTip.z,
          vx: -forward.x * 2 + (Math.random() - 0.5) * 0.8,
          vy: 1.2 + Math.random() * 0.8,
          vz: -forward.z * 2 + (Math.random() - 0.5) * 0.8,
          life: 0,
          maxLife: 0.75,
          kind: 'smoke',
        });
      }
    }

    // Tire spray & mud clods
    if (speedFactor > 0.25) {
      const rearOffsets = [
        new THREE.Vector3(-0.95, 0.25, -1.2),
        new THREE.Vector3(0.95, 0.25, -1.2),
      ];
      for (const off of rearOffsets) {
        const worldWheel = off.clone().applyQuaternion(this.vehicle.group.quaternion).add(pos);
        if (biome === 'mud' && this.config.effects.waterPhysics && Math.random() < 0.85) {
          this.particles.push({
            x: worldWheel.x,
            y: worldWheel.y + 0.1,
            z: worldWheel.z,
            vx: -forward.x * 4 + (Math.random() - 0.5) * 3.5,
            vy: 3.5 + Math.random() * 3.5,
            vz: -forward.z * 4 + (Math.random() - 0.5) * 3.5,
            life: 0,
            maxLife: 0.55,
            kind: 'water',
          });
        }
        if (this.config.effects.mudSplatter && Math.random() < 0.8) {
          this.particles.push({
            x: worldWheel.x,
            y: worldWheel.y,
            z: worldWheel.z,
            vx: -forward.x * 5 + (Math.random() - 0.5) * 2.5,
            vy: 2.2 + Math.random() * 2.8,
            vz: -forward.z * 5 + (Math.random() - 0.5) * 2.5,
            life: 0,
            maxLife: 0.65,
            kind: 'mud',
          });
        }
      }
    }

    // Update particles
    const wArr = (this.waterPoints.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
    const mArr = (this.mudPoints.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
    const sArr = (this.smokePoints.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;

    let wi = 0;
    let mi = 0;
    let si = 0;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.kind !== 'smoke') p.vy -= 11.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      if (p.kind === 'water' && wi < 180) {
        wArr[wi * 3] = p.x;
        wArr[wi * 3 + 1] = p.y;
        wArr[wi * 3 + 2] = p.z;
        wi++;
      } else if (p.kind === 'mud' && mi < 180) {
        mArr[mi * 3] = p.x;
        mArr[mi * 3 + 1] = p.y;
        mArr[mi * 3 + 2] = p.z;
        mi++;
      } else if (p.kind === 'smoke' && si < 120) {
        sArr[si * 3] = p.x;
        sArr[si * 3 + 1] = p.y;
        sArr[si * 3 + 2] = p.z;
        si++;
      }
    }

    for (let k = wi; k < 180; k++) wArr[k * 3 + 1] = -999;
    for (let k = mi; k < 180; k++) mArr[k * 3 + 1] = -999;
    for (let k = si; k < 120; k++) sArr[k * 3 + 1] = -999;

    this.waterPoints.geometry.attributes.position.needsUpdate = true;
    this.mudPoints.geometry.attributes.position.needsUpdate = true;
    this.smokePoints.geometry.attributes.position.needsUpdate = true;
  }

  private updateCamera(dt: number, pos: THREE.Vector3, forward: THREE.Vector3, nitroActive: boolean) {
    const mode: CameraMode = this.config.cameraMode;
    const desiredPos = new THREE.Vector3();
    // On mobile portrait, bias look target slightly lower so the car sits in the upper visible 65% above the dock
    const mobileYBias = this.isMobile ? -1.15 : 0;
    const desiredLook = new THREE.Vector3()
      .copy(pos)
      .add(new THREE.Vector3(0, 1.3 + mobileYBias, 0));

    // Smooth camera lateral lag on turns
    const rightVec = new THREE.Vector3(-forward.z, 0, forward.x);

    if (mode === 'chase') {
      desiredPos
        .copy(pos)
        .addScaledVector(forward, this.isMobile ? -8.4 : -7.2)
        .addScaledVector(rightVec, -this.steerAngle * 1.4)
        .add(new THREE.Vector3(0, this.isMobile ? 3.5 : 3.1, 0));
      desiredLook.addScaledVector(forward, 5.5);
    } else if (mode === 'drone') {
      this.droneAngle += dt * 0.45;
      const radius = this.isMobile ? 12.2 : 9.8;
      desiredPos.set(
        pos.x + Math.cos(this.droneAngle) * radius,
        pos.y + (this.isMobile ? 5.8 : 4.8),
        pos.z + Math.sin(this.droneAngle) * radius
      );
      desiredLook.copy(pos).addScaledVector(forward, 1.8).add(new THREE.Vector3(0, 1.1 + mobileYBias, 0));
    } else if (mode === 'isometric') {
      const isoDist = this.isMobile ? 14.5 : 13.5;
      desiredPos.set(pos.x + isoDist, pos.y + isoDist * 1.15, pos.z + isoDist);
      desiredLook.copy(pos).add(new THREE.Vector3(0, 0.9 + (this.isMobile ? -1.6 : 0), 0));
    } else if (mode === 'cockpit') {
      desiredPos
        .copy(pos)
        .addScaledVector(forward, 0.35)
        .add(new THREE.Vector3(0, 1.38, 0));
      desiredLook.copy(pos).addScaledVector(forward, 16).add(new THREE.Vector3(0, 1.15, 0));
    }

    // Hide overhead roll-cage/roof in Cockpit View to prevent near-plane clipping
    this.vehicle.roofGroup.visible = mode !== 'cockpit';

    if (this.camPos.lengthSq() === 0) {
      this.camPos.copy(desiredPos);
      this.camTarget.copy(desiredLook);
    } else {
      const lerpFactor = mode === 'cockpit' ? 0.35 : 1 - Math.exp(-7.5 * dt);
      this.camPos.lerp(desiredPos, lerpFactor);
      this.camTarget.lerp(desiredLook, lerpFactor);
    }

    // Clamp Chase/Drone/Isometric camera above terrain so hills never occlude or clip the view
    if (mode !== 'cockpit') {
      const minCamY = this.getHeightAt(this.camPos.x, this.camPos.z) + 1.2;
      if (this.camPos.y < minCamY) {
        this.camPos.y = minCamY;
      }
    }

    // Dynamic Nitro FOV (+10 deg) & subtle speed shake
    const baseFov = this.isMobile ? 70 : 62;
    const targetFovOffset = nitroActive ? 10 : 0;
    this.currentFovOffset += (targetFovOffset - this.currentFovOffset) * Math.min(1, 6 * dt);
    if (Math.abs(this.camera.fov - (baseFov + this.currentFovOffset)) > 0.05) {
      this.camera.fov = baseFov + this.currentFovOffset;
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.copy(this.camPos);
    if (nitroActive) {
      const t = performance.now() * 0.045;
      this.camera.position.x += Math.sin(t * 1.7) * 0.07;
      this.camera.position.y += Math.cos(t * 2.3) * 0.05;
    }
    this.camera.lookAt(this.camTarget);

    // Smooth camera banking on turns
    const targetBank = mode === 'chase' || mode === 'cockpit' ? -this.steerAngle * 0.08 : 0;
    this.currentCamBank += (targetBank - this.currentCamBank) * Math.min(1, 8 * dt);
    this.camera.rotateZ(this.currentCamBank);
  }

  private animate = () => {
    this.animId = requestAnimationFrame(this.animate);
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    // FPS measurement
    this.fpsFrames++;
    this.fpsAccum += dt;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsFrames = 0;
      this.fpsAccum = 0;
    }

    // Driving input (WASD / Arrows + Shift Nitro + Touch Drag Steering)
    const accel = this.keys['KeyW'] || this.keys['ArrowUp'];
    const brake = this.keys['KeyS'] || this.keys['ArrowDown'];
    const left = this.keys['KeyA'] || this.keys['ArrowLeft'];
    const right = this.keys['KeyD'] || this.keys['ArrowRight'];
    const nitroActive =
      this.nitroButtonActive || this.keys['ShiftLeft'] || this.keys['ShiftRight'];

    for (let i = 0; i < this.nitroFlames.length; i++) {
      const flame = this.nitroFlames[i];
      flame.visible = nitroActive;
      if (nitroActive) {
        const flicker = 0.85 + Math.sin(now * 0.06 + i) * 0.35;
        flame.scale.set(1, 1, flicker);
        (flame.material as THREE.MeshBasicMaterial).color.setHex(
          Math.sin(now * 0.04 + i) > 0 ? 0x38bdf8 : 0xf97316
        );
      } else {
        flame.scale.set(0, 0, 0);
      }
    }

    if (accel || brake || left || right || nitroActive || Math.abs(this.touchSteer) > 0.02) {
      this.manualOverrideTimer = 4.0;
    } else {
      this.manualOverrideTimer = Math.max(0, this.manualOverrideTimer - dt);
    }

    if (this.manualOverrideTimer > 0) {
      if (nitroActive) this.speed = Math.min(54, this.speed + 38 * dt);
      else if (accel) this.speed = Math.min(44, this.speed + 24 * dt);
      else if (brake) this.speed = Math.max(-12, this.speed - 30 * dt);
      else if (Math.abs(this.touchSteer) > 0.02) this.speed += (31.1 - this.speed) * 2.0 * dt;
      else this.speed *= 1 - 0.6 * dt;

      const keySteer = (left ? 1 : 0) - (right ? 1 : 0);
      const steerTarget = keySteer !== 0 ? keySteer : this.touchSteer;
      this.steerAngle += (steerTarget * 0.42 - this.steerAngle) * 10 * dt;
      this.laneOffset = THREE.MathUtils.clamp(
        this.laneOffset + steerTarget * this.speed * 0.25 * dt,
        -6.5,
        6.5
      );
    } else {
      // Auto-cruise at ~112 KM/H (31.1 m/s)
      this.speed += (31.1 - this.speed) * 2.5 * dt;
      this.steerAngle += (Math.sin(now * 0.0015) * 0.08 - this.steerAngle) * 5 * dt;
      this.laneOffset += (Math.sin(this.trackAngle * 3) * 1.4 - this.laneOffset) * 1.5 * dt;
    }

    // Advance continuously along the infinite loop (never teleports/resets)
    const angularSpeed = this.speed / ((TRACK_RX + TRACK_RZ) * 0.5);
    this.trackAngle += angularSpeed * dt;

    const pos = this.getTrackPoint(this.trackAngle, this.laneOffset);
    const ahead = this.getTrackPoint(this.trackAngle + 0.03, this.laneOffset);
    const forward = new THREE.Vector3().subVectors(ahead, pos).normalize();
    const rightVec = new THREE.Vector3(-forward.z, 0, forward.x).normalize();

    // Sample actual rendered mesh height via downward Raycaster across 4 wheel points + center
    const sampleGround = (sx: number, sz: number) => {
      const mathY = this.getHeightAt(sx, sz);
      this.rayOrigin.set(sx, mathY + 12, sz);
      this.groundRaycaster.set(this.rayOrigin, this.downVec);
      const targets: THREE.Object3D[] = this.asphaltMarkingsGroup.visible
        ? [this.terrainMesh, this.asphaltMarkingsGroup]
        : [this.terrainMesh];
      const hits = this.groundRaycaster.intersectObjects(targets, true);
      return hits.length > 0 ? Math.max(mathY, hits[0].point.y) : mathY;
    };

    const cY = sampleGround(pos.x, pos.z);
    const flY = sampleGround(pos.x + forward.x * 1.3 - rightVec.x * 0.85, pos.z + forward.z * 1.3 - rightVec.z * 0.85);
    const frY = sampleGround(pos.x + forward.x * 1.3 + rightVec.x * 0.85, pos.z + forward.z * 1.3 + rightVec.z * 0.85);
    const rlY = sampleGround(pos.x - forward.x * 1.3 - rightVec.x * 0.85, pos.z - forward.z * 1.3 - rightVec.z * 0.85);
    const rrY = sampleGround(pos.x - forward.x * 1.3 + rightVec.x * 0.85, pos.z - forward.z * 1.3 + rightVec.z * 0.85);
    pos.y = Math.max(cY, flY, frY, rlY, rrY) + 0.04;

    this.vehicle.group.position.copy(pos);
    const targetLook = pos.clone().add(forward);
    this.vehicle.group.lookAt(targetLook);

    // Tightly follow vehicle with DirectionalLight shadow frustum (-25..+25)
    this.sunLight.position.copy(pos).add(this.sunOffset);
    this.sunLight.target.position.copy(pos);
    this.sunLight.target.updateMatrixWorld();

    // Suspension bounce (always >= 0 so tires never dip below ground)
    const bump = Math.abs(Math.sin(now * 0.018)) * 0.04 * (Math.abs(this.speed) / 30);
    this.vehicle.chassis.position.y = bump;
    this.vehicle.chassis.rotation.z = this.steerAngle * 0.14;
    this.vehicle.steeringWheel.rotation.z = this.steerAngle * 2.2;

    for (const pivot of this.vehicle.steeringPivots) {
      pivot.rotation.y = this.steerAngle;
    }
    for (const wheel of this.vehicle.wheels) {
      wheel.rotation.x += this.speed * dt * 1.8;
      if (this.config.effects.tireDeformation) {
        const squash = 1 - Math.abs(bump) * 1.4;
        wheel.scale.set(1, squash, 1 + (1 - squash) * 0.5);
      } else {
        wheel.scale.set(1, 1, 1);
      }
    }

    // Update water ripples & caustics
    this.waterMesh.position.y = -0.35 + Math.sin(now * 0.004) * 0.04;
    if (this.causticsMesh.visible) {
      this.causticsMesh.position.x = TRACK_RX - 2 + Math.sin(now * 0.002) * 1.2;
      this.causticsMesh.position.z = 14 + Math.cos(now * 0.0025) * 1.2;
    }

    // Sway trees with wind
    const windFactor = this.config.weather.windSpeed / 100;
    this.treesGroup.rotation.z = Math.sin(now * 0.002) * 0.012 * windFactor;

    // Rain animation
    if (this.rainPoints.visible) {
      const rArr = (this.rainPoints.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
      for (let i = 0; i < 600; i++) {
        rArr[i * 3 + 1] -= 36 * dt;
        rArr[i * 3] -= windFactor * 8 * dt;
        if (rArr[i * 3 + 1] < 0) {
          rArr[i * 3] = pos.x + (Math.random() - 0.5) * 70;
          rArr[i * 3 + 1] = pos.y + 24 + Math.random() * 10;
          rArr[i * 3 + 2] = pos.z + (Math.random() - 0.5) * 70;
        }
      }
      this.rainPoints.geometry.attributes.position.needsUpdate = true;
    }

    const currentBiome = this.config.autoTransition
      ? this.getBiomeAtAngle(this.trackAngle)
      : this.config.biome;
    const nextIdx = (BIOME_ORDER.indexOf(currentBiome) + 1) % BIOME_ORDER.length;
    const upcomingBiome = BIOME_ORDER[nextIdx];

    this.emitParticles(dt, pos, forward, currentBiome);

    // Debug vectors
    if (this.debugGroup.visible) {
      this.debugGroup.position.copy(pos);
      this.velArrow.setDirection(forward);
      this.velArrow.setLength(Math.max(1.5, Math.abs(this.speed) * 0.14));
      this.fwdArrow.setDirection(forward);
    }

    this.updateCamera(dt, pos, forward, nitroActive);

    if (this.config.compareWipe) {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      const splitX = Math.round((this.config.compareSplit / 100) * w);

      this.renderer.setScissorTest(true);

      // Left side: Raw Flat Baseline
      if (splitX > 0) {
        const prevSun = this.sunLight.intensity;
        const prevRim = this.rimLight.intensity;
        const prevHemi = this.hemiLight.intensity;
        const prevEnv = this.scene.environmentIntensity;
        const prevFog = this.scene.fog;
        const prevTone = this.renderer.toneMapping;
        const prevShadow = this.renderer.shadowMap.enabled;
        const prevGod = this.godRayGroup.visible;
        const prevSky = this.sky.visible;

        this.sunLight.intensity = 0;
        this.rimLight.intensity = 0;
        this.hemiLight.intensity = 1.6;
        this.scene.environmentIntensity = 0;
        this.scene.fog = null;
        this.renderer.toneMapping = THREE.NoToneMapping;
        this.renderer.shadowMap.enabled = false;
        this.godRayGroup.visible = false;
        this.sky.visible = false;

        this.renderer.setScissor(0, 0, splitX, h);
        this.renderer.render(this.scene, this.camera);

        this.sunLight.intensity = prevSun;
        this.rimLight.intensity = prevRim;
        this.hemiLight.intensity = prevHemi;
        this.scene.environmentIntensity = prevEnv;
        this.scene.fog = prevFog;
        this.renderer.toneMapping = prevTone;
        this.renderer.shadowMap.enabled = prevShadow;
        this.godRayGroup.visible = prevGod;
        this.sky.visible = prevSky;
      }

      // Right side: Full Active Render Stack
      if (splitX < w) {
        this.renderer.setScissor(splitX, 0, w - splitX, h);
        this.renderer.render(this.scene, this.camera);
      }

      this.renderer.setScissorTest(false);
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    // Emit telemetry ~10x/sec
    this.telemetryTimer += dt;
    if (this.telemetryTimer >= 0.1) {
      this.telemetryTimer = 0;
      const kmh = Math.round(Math.abs(this.speed) * 3.6);
      const gear =
        kmh < 5 ? 'N' : kmh < 30 ? 'D1' : kmh < 60 ? 'D2' : kmh < 95 ? 'D3' : kmh < 130 ? 'D4' : 'D5';
      const norm = (((this.trackAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2);

      this.onTelemetry({
        fps: this.currentFps,
        drawCalls: this.renderer.info.render.calls || 172,
        tris: Math.round((this.renderer.info.render.triangles || 320000) / 1000),
        vram: 142,
        speedKmh: kmh,
        gear,
        currentBiome,
        upcomingBiome,
        trackProgress: norm,
      });
    }
  };

  private handleResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.isMobile = w < 768;
    this.camera.fov = this.isMobile ? 70 : 62;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (this.config.compareWipe) return;
    this.touchDragging = true;
    this.touchStartX = e.clientX;
    this.touchSteer = 0;
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.touchDragging || this.config.compareWipe) return;
    const dx = e.clientX - this.touchStartX;
    this.touchSteer = THREE.MathUtils.clamp(-dx / 90, -1, 1);
  };

  private handlePointerUp = () => {
    this.touchDragging = false;
    this.touchSteer = 0;
  };

  public dispose() {
    cancelAnimationFrame(this.animId);
    this.cleanupVehicleTempResources();
    this.cleanupPropTempResources();
    for (const m of this.tempAsphaltMaterials) m.dispose();
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
