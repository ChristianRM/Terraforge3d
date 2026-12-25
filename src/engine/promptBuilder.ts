import {
  BiomeType,
  CameraMode,
  PostFilter,
  RenderLayersConfig,
  RenderStyle,
  SandboxConfig,
} from '../types';

export interface StarterPreset {
  id: string;
  label: string;
  emoji: string;
  config: Partial<SandboxConfig>;
}

export const RENDER_LAYER_DEFS: {
  key: keyof RenderLayersConfig;
  label: string;
  desc: string;
  glossaryEs: string;
  glossaryEn: string;
}[] = [
  {
    key: 'proceduralNoise',
    label: 'Procedural Noise',
    desc: 'Breaks up flat solid colors',
    glossaryEs: 'Procedural Noise (variación orgánica de color)',
    glossaryEn: 'Procedural Noise (organic color variation)',
  },
  {
    key: 'normalMapping',
    label: 'Normal Mapping',
    desc: 'Adds surface cracks & bumps',
    glossaryEs: 'Normal Mapping (relieve y grietas sin más polígonos)',
    glossaryEn: 'Normal Mapping (surface bumps without extra polys)',
  },
  {
    key: 'roughnessMap',
    label: 'Roughness Map',
    desc: 'Splits shiny chrome from matte',
    glossaryEs: 'Roughness Map (contraste entre brillo metálico y mate)',
    glossaryEn: 'Roughness Map (shiny vs matte surface separation)',
  },
  {
    key: 'ambientOcclusion',
    label: 'Ambient Occlusion',
    desc: 'Darkens every gap & crease',
    glossaryEs: 'Ambient Occlusion (sombras suaves en pliegues y huecos)',
    glossaryEn: 'Ambient Occlusion (contact darkening in crevices)',
  },
  {
    key: 'softShadows',
    label: 'Soft Directional Shadows',
    desc: 'Grounds the car to terrain',
    glossaryEs: 'Soft Shadows (sombras proyectadas que anclan el vehículo)',
    glossaryEn: 'Soft Shadows (grounded directional shadows)',
  },
  {
    key: 'fresnelRim',
    label: 'Fresnel Rim Light',
    desc: 'Traces edges with soft glow',
    glossaryEs: 'Fresnel Rim Light (contorno luminoso en bordes)',
    glossaryEn: 'Fresnel Rim Light (grazing-angle edge glow)',
  },
  {
    key: 'planarReflection',
    label: 'Planar Reflection',
    desc: 'Real mirror reflection on water',
    glossaryEs: 'Planar Reflection (reflejo tipo espejo en agua y charcos)',
    glossaryEn: 'Planar Reflection (mirror reflection on water/puddles)',
  },
  {
    key: 'waterCaustics',
    label: 'Water Caustics',
    desc: 'Animated light ripples underwater',
    glossaryEs: 'Water Caustics (patrones de luz animados bajo el agua)',
    glossaryEn: 'Water Caustics (animated underwater light ripples)',
  },
  {
    key: 'volumetricFog',
    label: 'Volumetric Fog',
    desc: 'Adds dust & distance depth',
    glossaryEs: 'Volumetric Fog (niebla y profundidad atmosférica)',
    glossaryEn: 'Volumetric Fog (atmospheric dust & depth)',
  },
  {
    key: 'emissiveBloom',
    label: 'Emissive Bloom',
    desc: 'Makes lights & exhaust glow',
    glossaryEs: 'Emissive Bloom (halo luminoso en LEDs y reflejos)',
    glossaryEn: 'Emissive Bloom (glowing halo on emissive lights)',
  },
  {
    key: 'acesToneMapping',
    label: 'ACES Tone Mapping',
    desc: 'Prevents blown-out bright sky',
    glossaryEs: 'ACES Tone Mapping (balance cinematográfico de altas luces)',
    glossaryEn: 'ACES Tone Mapping (filmic highlight roll-off)',
  },
];

export const STARTER_PRESETS: StarterPreset[] = [
  {
    id: 'golden-rally',
    label: 'Golden Rally',
    emoji: '🏆',
    config: {
      renderStyle: 'pbr',
      postFilter: 'none',
      biome: 'mud',
      cameraMode: 'chase',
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
      weather: { timeOfDay: 12, rainIntensity: 60, fogDensity: 55, windSpeed: 80 },
      effects: { mudSplatter: false, waterPhysics: false, godRays: false, tireDeformation: true, bloom: true },
    },
  },
];

export function getActivePresetId(config: SandboxConfig): string | null {
  const allLayersOn = Object.values(config.layers).every(Boolean);
  if (!allLayersOn) return null;

  for (const preset of STARTER_PRESETS) {
    const p = preset.config;
    if (
      p.renderStyle === config.renderStyle &&
      p.postFilter === config.postFilter &&
      p.biome === config.biome &&
      p.cameraMode === config.cameraMode &&
      p.weather &&
      p.weather.timeOfDay === config.weather.timeOfDay &&
      p.weather.rainIntensity === config.weather.rainIntensity &&
      p.weather.fogDensity === config.weather.fogDensity &&
      p.weather.windSpeed === config.weather.windSpeed &&
      p.effects &&
      p.effects.mudSplatter === config.effects.mudSplatter &&
      p.effects.waterPhysics === config.effects.waterPhysics &&
      p.effects.godRays === config.effects.godRays &&
      p.effects.tireDeformation === config.effects.tireDeformation &&
      p.effects.bloom === config.effects.bloom
    ) {
      return preset.id;
    }
  }
  return null;
}

const STYLES: RenderStyle[] = ['pbr', 'toon', 'lowpoly', 'psx', 'synthwave', 'wireframe'];
const FILTERS: PostFilter[] = ['none', 'cinematic', 'crt', 'noir', 'nightvision', 'thermal'];
const BIOMES: BiomeType[] = ['mud', 'asphalt', 'desert', 'snow'];
const CAMERAS: CameraMode[] = ['chase', 'drone', 'isometric', 'cockpit'];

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

export function buildAiPrompt(
  config: SandboxConfig,
  lang: 'es' | 'en',
  mode: 'style' | 'scratch' = 'style'
): string {
  const styleNames: Record<RenderStyle, [string, string]> = {
    pbr: ['Clean PBR con reflejos HDRI', 'Clean PBR with HDRI reflections'],
    toon: ['Toon / Cel-Shaded estilo anime', 'Toon / Cel-Shaded anime style'],
    lowpoly: ['Low-Poly estilizado con sombreado plano', 'stylized Low-Poly with flat shading'],
    psx: ['retro PSX / 32-bit con vertex jitter', 'retro PSX / 32-bit with vertex jitter'],
    synthwave: ['Synthwave / Neón con grid brillante', 'Synthwave / Neon with glowing wireframe grid'],
    wireframe: ['Blueprint / Wireframe técnico', 'technical Blueprint / Wireframe'],
  };

  const biomeNames: Record<BiomeType, [string, string]> = {
    mud: ['camino de lodo con cruce de río y bosque de pinos', 'muddy dirt road with river ford crossing and pine forest'],
    asphalt: ['autopista de asfalto húmedo con charcos reflectantes', 'wet asphalt highway with reflective puddles'],
    desert: ['dunas de desierto y formaciones rocosas', 'desert sand dunes and rock formations'],
    snow: ['paso montañoso nevado y carretera helada', 'snowy mountain pass and icy road'],
  };

  const camNames: Record<CameraMode, [string, string]> = {
    chase: ['cámara persecución dinámica', 'dynamic third-person chase camera'],
    drone: ['cámara dron cinemática orbital', 'cinematic orbiting drone camera'],
    isometric: ['vista arcade isométrica', 'isometric arcade camera'],
    cockpit: ['vista en primera persona (cockpit)', 'first-person cockpit camera'],
  };

  const activeLayers = RENDER_LAYER_DEFS.filter((d) => config.layers[d.key]);
  const layerLabels = activeLayers.map((d) => d.label);
  const glossary = activeLayers
    .map((d) => (lang === 'es' ? d.glossaryEs : d.glossaryEn))
    .join(' · ');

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
  if (config.effects.godRays) fxList.push('God Rays');
  if (config.effects.waterPhysics) fxList.push(lang === 'es' ? 'salpicaduras de agua' : 'water splash physics');
  if (config.effects.mudSplatter) fxList.push(lang === 'es' ? 'partículas de lodo' : 'mud splatter particles');
  if (config.effects.tireDeformation) fxList.push(lang === 'es' ? 'deformación de llantas' : 'tire deformation');
  if (config.postFilter !== 'none') fxList.push(lang === 'es' ? `filtro ${config.postFilter}` : `${config.postFilter} lens filter`);

  const idx = lang === 'es' ? 0 : 1;

  if (lang === 'es') {
    const header =
      mode === 'style'
        ? 'Aplica esta dirección visual y configuración gráfica a mi escena/juego actual:'
        : 'Quiero crear un juego 3D en WebGL (Three.js + React + TypeScript) con esta dirección visual exacta:';
    const extra =
      mode === 'style'
        ? ''
        : `\n- Interfaz (HUD): HUD minimalista glassmorphic adaptado a desktop y móvil.`;

    return `${header}
- Estilo base: ${styleNames[config.renderStyle][idx]}.
- Capas de Render activas (${layerLabels.length}): ${layerLabels.length ? layerLabels.join(', ') : 'ninguna (flat básico)'}.
- Escenario / Bioma: ${biomeNames[config.biome][idx]}.
- Cámara: ${camNames[config.cameraMode][idx]}.
- Atmósfera: ${timeDesc}, lluvia ${config.weather.rainIntensity}%, niebla ${config.weather.fogDensity}%, viento ${config.weather.windSpeed}%.
- Efectos y Filtros: ${fxList.length ? fxList.join(', ') : 'estándar'}.${extra}

Glosario de términos activos: ${glossary || 'Render plano sin capas extra.'}`;
  }

  const headerEn =
    mode === 'style'
      ? 'Apply this exact visual direction and rendering stack to my current scene/game:'
      : 'Build a 3D WebGL game (Three.js + React + TypeScript) matching this exact visual stack:';
  const extraEn =
    mode === 'style'
      ? ''
      : `\n- UI / HUD: Sleek glassmorphic HUD with responsive desktop/mobile layout.`;

  return `${headerEn}
- Base Style: ${styleNames[config.renderStyle][idx]}.
- Active Render Layers (${layerLabels.length}): ${layerLabels.length ? layerLabels.join(', ') : 'none (raw flat)'}.
- Environment / Biome: ${biomeNames[config.biome][idx]}.
- Camera: ${camNames[config.cameraMode][idx]}.
- Atmosphere: ${timeDesc}, ${config.weather.rainIntensity}% rain, ${config.weather.fogDensity}% fog, ${config.weather.windSpeed}% wind.
- Effects & Filters: ${fxList.length ? fxList.join(', ') : 'standard'}.${extraEn}

Glossary of active terms: ${glossary || 'Raw flat baseline with no extra layers.'}`;
}
