import {
  BiomeType,
  CameraMode,
  PostFilter,
  RenderStyle,
  SandboxConfig,
  VehicleType,
} from '../types';

export interface StarterPreset {
  id: string;
  label: string;
  emoji: string;
  config: Partial<SandboxConfig>;
}

export const STARTER_PRESETS: StarterPreset[] = [
  {
    id: 'golden-rally',
    label: 'Golden Rally',
    emoji: '🏆',
    config: {
      renderStyle: 'pbr',
      postFilter: 'cinematic',
      biome: 'mud',
      cameraMode: 'chase',
      vehicle: 'buggy',
      weather: { timeOfDay: 72, rainIntensity: 45, fogDensity: 28, windSpeed: 40 },
      effects: { mudSplatter: true, waterPhysics: true, godRays: true, tireDeformation: true, bloom: true },
    },
  },
  {
    id: 'cyber-rain',
    label: 'Cyberpunk Rain',
    emoji: '🌆',
    config: {
      renderStyle: 'synthwave',
      postFilter: 'none',
      biome: 'asphalt',
      cameraMode: 'chase',
      vehicle: 'suv',
      weather: { timeOfDay: 8, rainIntensity: 85, fogDensity: 45, windSpeed: 65 },
      effects: { mudSplatter: false, waterPhysics: true, godRays: false, tireDeformation: true, bloom: true },
    },
  },
  {
    id: 'psx-98',
    label: "PS1 Rally '98",
    emoji: '🕹️',
    config: {
      renderStyle: 'psx',
      postFilter: 'crt',
      biome: 'mud',
      cameraMode: 'chase',
      vehicle: 'buggy',
      weather: { timeOfDay: 55, rainIntensity: 20, fogDensity: 35, windSpeed: 30 },
      effects: { mudSplatter: true, waterPhysics: true, godRays: false, tireDeformation: false, bloom: false },
    },
  },
  {
    id: 'anime-drift',
    label: 'Anime Drift',
    emoji: '⚡',
    config: {
      renderStyle: 'toon',
      postFilter: 'none',
      biome: 'asphalt',
      cameraMode: 'drone',
      vehicle: 'muscle',
      weather: { timeOfDay: 50, rainIntensity: 10, fogDensity: 12, windSpeed: 25 },
      effects: { mudSplatter: false, waterPhysics: false, godRays: true, tireDeformation: true, bloom: true },
    },
  },
  {
    id: 'arctic-recon',
    label: 'Arctic Recon',
    emoji: '❄️',
    config: {
      renderStyle: 'lowpoly',
      postFilter: 'nightvision',
      biome: 'snow',
      cameraMode: 'isometric',
      vehicle: 'suv',
      weather: { timeOfDay: 12, rainIntensity: 60, fogDensity: 55, windSpeed: 80 },
      effects: { mudSplatter: false, waterPhysics: false, godRays: false, tireDeformation: true, bloom: true },
    },
  },
];

const STYLES: RenderStyle[] = ['pbr', 'toon', 'lowpoly', 'psx', 'synthwave', 'wireframe'];
const FILTERS: PostFilter[] = ['none', 'cinematic', 'crt', 'noir', 'nightvision', 'thermal'];
const BIOMES: BiomeType[] = ['mud', 'asphalt', 'desert', 'snow'];
const CAMERAS: CameraMode[] = ['chase', 'drone', 'isometric', 'cockpit'];
const VEHICLES: VehicleType[] = ['buggy', 'suv', 'muscle', 'kart'];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function createRandomConfig(current: SandboxConfig): SandboxConfig {
  return {
    ...current,
    renderStyle: pick(STYLES),
    postFilter: pick(FILTERS),
    biome: pick(BIOMES),
    autoTransition: false,
    cameraMode: pick(CAMERAS),
    vehicle: pick(VEHICLES),
    weather: {
      timeOfDay: Math.floor(Math.random() * 100),
      rainIntensity: Math.floor(Math.random() * 90),
      fogDensity: Math.floor(Math.random() * 65),
      windSpeed: Math.floor(Math.random() * 100),
    },
    effects: {
      mudSplatter: Math.random() > 0.35,
      waterPhysics: Math.random() > 0.35,
      godRays: Math.random() > 0.4,
      tireDeformation: Math.random() > 0.3,
      bloom: Math.random() > 0.25,
    },
  };
}

export function buildAiPrompt(config: SandboxConfig, lang: 'es' | 'en'): string {
  const styleNames: Record<RenderStyle, [string, string]> = {
    pbr: ['fotorrealista PBR con reflejos HDRI', 'photorealistic PBR with HDRI reflections'],
    toon: ['Toon / Cel-Shaded estilo anime', 'Toon / Cel-Shaded anime style'],
    lowpoly: ['Low-Poly estilizado con sombreado plano', 'stylized Low-Poly with flat shading'],
    psx: ['retro PSX / 32-bit pixelado', 'retro PSX / 32-bit pixelated'],
    synthwave: ['Synthwave / Neón con grid brillante', 'Synthwave / Neon with glowing wireframe grid'],
    wireframe: ['Blueprint / Wireframe técnico', 'technical Blueprint / Wireframe'],
  };

  const biomeNames: Record<BiomeType, [string, string]> = {
    mud: ['camino de lodo con cruce de río y bosque de pinos', 'muddy dirt road with river ford crossing and pine forest'],
    asphalt: ['autopista de asfalto húmedo con charcos reflectantes', 'wet asphalt highway with reflective puddles'],
    desert: ['dunas de desierto y formaciones rocosas', 'desert sand dunes and rock formations'],
    snow: ['paso montañoso nevado y carretera helada', 'snowy mountain pass and icy road'],
  };

  const vehicleNames: Record<VehicleType, [string, string]> = {
    buggy: ['Buggy Trophy 4x4 con jaula tubular y suspensión independiente', '4x4 Trophy Buggy with exposed roll cage and independent suspension'],
    suv: ['SUV Eléctrico Cyber con barra LED', 'Cyber Electric SUV with LED lightbar'],
    muscle: ['Muscle Car clásico con supercargador', 'Classic Muscle Car with hood blower'],
    kart: ['Micro Kart Low-Poly de carreras', 'Low-Poly racing Micro Kart'],
  };

  const camNames: Record<CameraMode, [string, string]> = {
    chase: ['cámara persecución dinámica', 'dynamic third-person chase camera'],
    drone: ['cámara dron cinemática orbital', 'cinematic orbiting drone camera'],
    isometric: ['vista arcade isométrica', 'isometric arcade camera'],
    cockpit: ['vista en primera persona (cockpit)', 'first-person cockpit camera'],
  };

  const timeDesc =
    config.weather.timeOfDay < 20 || config.weather.timeOfDay > 90
      ? lang === 'es'
        ? 'iluminación nocturna'
        : 'nighttime lighting'
      : config.weather.timeOfDay > 60
      ? lang === 'es'
        ? 'luz de hora dorada (atardecer cálido)'
        : 'warm golden-hour sunset lighting'
      : lang === 'es'
      ? 'luz de mediodía brillante'
      : 'bright midday lighting';

  const fxList: string[] = [];
  if (config.effects.bloom) fxList.push('Bloom HDR');
  if (config.effects.godRays) fxList.push('God Rays');
  if (config.effects.waterPhysics) fxList.push(lang === 'es' ? 'salpicaduras de agua' : 'water splash physics');
  if (config.effects.mudSplatter) fxList.push(lang === 'es' ? 'partículas de lodo' : 'mud splatter particles');
  if (config.effects.tireDeformation) fxList.push(lang === 'es' ? 'deformación de llantas' : 'tire deformation');
  if (config.postFilter !== 'none') fxList.push(lang === 'es' ? `filtro ${config.postFilter}` : `${config.postFilter} post-filter`);

  const idx = lang === 'es' ? 0 : 1;

  if (lang === 'es') {
    return `Quiero crear un juego 3D en WebGL (Three.js + React + TypeScript) con esta dirección visual exacta:
- Estilo gráfico: ${styleNames[config.renderStyle][idx]}.
- Escenario / Bioma principal: ${biomeNames[config.biome][idx]}.
- Vehículo y Cámara: ${vehicleNames[config.vehicle][idx]} manejado con WASD/flechas y ${camNames[config.cameraMode][idx]}.
- Atmósfera y Clima: ${timeDesc}, intensidad de lluvia ${config.weather.rainIntensity}%, niebla ${config.weather.fogDensity}% y viento ${config.weather.windSpeed}%.
- Efectos y Post-procesado: ${fxList.length ? fxList.join(', ') : 'iluminación estándar'}.
- Interfaz (HUD): HUD minimalista glassmorphic con velocímetro digital y controles adaptados a desktop y móvil.`;
  }

  return `Build a 3D WebGL game (Three.js + React + TypeScript) matching this exact visual direction:
- Art Style: ${styleNames[config.renderStyle][idx]}.
- Environment / Biome: ${biomeNames[config.biome][idx]}.
- Vehicle & Camera: ${vehicleNames[config.vehicle][idx]} with WASD/arrow controls and a ${camNames[config.cameraMode][idx]}.
- Atmosphere & Weather: ${timeDesc}, ${config.weather.rainIntensity}% rain intensity, ${config.weather.fogDensity}% fog density, and ${config.weather.windSpeed}% wind speed.
- Effects & Post-Processing: ${fxList.length ? fxList.join(', ') : 'standard shading'}.
- UI / HUD: Sleek glassmorphic HUD with digital speedometer and responsive desktop/mobile layout.`;
}
