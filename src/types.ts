export type RenderStyle =
  | 'toon'
  | 'lowpoly'
  | 'psx'
  | 'pbr'
  | 'synthwave'
  | 'wireframe';

export type BiomeType = 'asphalt' | 'mud' | 'desert' | 'snow';

export type CameraMode = 'chase' | 'drone' | 'isometric' | 'cockpit';

export type VehicleType = 'buggy' | 'suv' | 'muscle' | 'kart';

export type PostFilter =
  | 'none'
  | 'cinematic'
  | 'crt'
  | 'noir'
  | 'nightvision'
  | 'thermal';

export interface WeatherConfig {
  timeOfDay: number; // 0..100 (72 = Golden Hour)
  rainIntensity: number; // 0..100
  fogDensity: number; // 0..100
  windSpeed: number; // 0..100
}

export interface EffectsConfig {
  mudSplatter: boolean;
  waterPhysics: boolean;
  godRays: boolean;
  tireDeformation: boolean;
  bloom: boolean;
}

export interface DebugConfig {
  showColliders: boolean;
  showWireframe: boolean;
  normalMapPass: boolean;
  physicsVectors: boolean;
}

export interface RenderLayersConfig {
  proceduralNoise: boolean;
  normalMapping: boolean;
  roughnessMap: boolean;
  ambientOcclusion: boolean;
  softShadows: boolean;
  fresnelRim: boolean;
  planarReflection: boolean;
  waterCaustics: boolean;
  volumetricFog: boolean;
  emissiveBloom: boolean;
  acesToneMapping: boolean;
}

export interface SandboxConfig {
  renderStyle: RenderStyle;
  postFilter: PostFilter;
  biome: BiomeType;
  autoTransition: boolean;
  compareWipe: boolean;
  compareSplit: number; // 0..100
  weather: WeatherConfig;
  effects: EffectsConfig;
  layers: RenderLayersConfig;
  cameraMode: CameraMode;
  vehicle: VehicleType;
  debug: DebugConfig;
}

export interface TelemetryData {
  fps: number;
  drawCalls: number;
  tris: number;
  vram: number;
  speedKmh: number;
  gear: string;
  currentBiome: BiomeType;
  upcomingBiome: BiomeType;
  trackProgress: number; // 0..1
}
