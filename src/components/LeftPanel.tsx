import React from 'react';
import { Code2, Copy, Layers, Pause, Play, Shuffle, Sparkles, Wand2 } from 'lucide-react';
import { BiomeType, PostFilter, RenderLayersConfig, RenderStyle, SandboxConfig } from '../types';
import { RENDER_LAYER_DEFS, STARTER_PRESETS, createRandomConfig, getActivePresetId } from '../engine/promptBuilder';

interface LeftPanelProps {
  config: SandboxConfig;
  onChange: (updater: (prev: SandboxConfig) => SandboxConfig) => void;
  onExportShader: () => void;
  onGeneratePrompt: () => void;
  onCopyUrl: () => void;
}

const RENDER_STYLES: { id: RenderStyle; label: string }[] = [
  { id: 'toon', label: 'Toon / Cel-Shaded' },
  { id: 'lowpoly', label: 'Low-Poly / Stylized' },
  { id: 'psx', label: 'Retro PSX / 32-bit' },
  { id: 'pbr', label: 'Photorealistic PBR' },
  { id: 'synthwave', label: 'Synthwave / Neon' },
  { id: 'wireframe', label: 'Technical Wireframe / Blueprint' },
];

const BIOMES: { id: BiomeType; label: string }[] = [
  { id: 'asphalt', label: 'Asphalt Highway' },
  { id: 'mud', label: 'Mud & River Ford' },
  { id: 'desert', label: 'Desert / Sand Dunes' },
  { id: 'snow', label: 'Snowy / Icy Pass' },
];

const POST_FILTERS: { id: PostFilter; label: string }[] = [
  { id: 'none', label: 'Clean' },
  { id: 'cinematic', label: 'Cinematic' },
  { id: 'crt', label: 'CRT / VHS' },
  { id: 'noir', label: 'Noir' },
  { id: 'nightvision', label: 'Night Vis' },
  { id: 'thermal', label: 'Thermal' },
];

export const LeftPanel: React.FC<LeftPanelProps> = ({
  config,
  onChange,
  onExportShader,
  onGeneratePrompt,
  onCopyUrl,
}) => {
  const setStyle = (renderStyle: RenderStyle) =>
    onChange((prev) => ({ ...prev, renderStyle, postFilter: 'none' }));

  const setBiome = (biome: BiomeType) =>
    onChange((prev) => ({ ...prev, biome, autoTransition: false }));

  const setWeather = (key: keyof SandboxConfig['weather'], val: number) =>
    onChange((prev) => ({ ...prev, weather: { ...prev.weather, [key]: val } }));

  const toggleEffect = (key: keyof SandboxConfig['effects']) =>
    onChange((prev) => ({
      ...prev,
      effects: { ...prev.effects, [key]: !prev.effects[key] },
    }));

  const toggleLayer = (key: keyof RenderLayersConfig) =>
    onChange((prev) => ({
      ...prev,
      layers: { ...prev.layers, [key]: !prev.layers[key] },
    }));

  return (
    <aside className="pointer-events-auto panel-scroll flex max-h-[56dvh] lg:max-h-[calc(100vh-140px)] w-full lg:w-76 flex-col gap-3 overflow-y-auto overscroll-contain rounded-2xl border border-white/15 bg-slate-950/85 lg:bg-slate-950/65 p-3.5 pb-5 shadow-2xl backdrop-blur-xl">
      {/* 1-CLICK VIBES & SURPRISE ME */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <h2 className="font-mono-tech text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
            1-Click Vibes
          </h2>
          <button
            onClick={() => onChange((prev) => createRandomConfig(prev))}
            className="flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 font-mono-tech text-[9px] font-bold text-amber-200 transition hover:bg-amber-500/25"
          >
            <Shuffle className="h-2.5 w-2.5" />
            <span>Surprise Me</span>
          </button>
        </div>
        <div className="flex flex-wrap gap-1">
          {STARTER_PRESETS.map((preset) => {
            const active = getActivePresetId(config) === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    ...preset.config,
                    postFilter: preset.config.postFilter ?? 'none',
                    layers: {
                      proceduralNoise: true,
                      normalMapping: true,
                      roughnessMap: true,
                      ambientOcclusion: true,
                      softShadows: true,
                      fresnelRim: true,
                      planarReflection: true,
                      waterCaustics: true,
                      volumetricFog: true,
                      emissiveBloom: true,
                      acesToneMapping: true,
                    },
                    autoTransition: false,
                  }))
                }
                className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] transition ${
                  active
                    ? 'border-amber-300 bg-amber-500 font-semibold text-slate-950 shadow-[0_0_10px_rgba(245,158,11,0.4)]'
                    : 'border-white/10 bg-white/5 font-medium text-slate-200 hover:border-amber-400/40 hover:bg-amber-500/15'
                }`}
              >
                <span>{preset.emoji}</span>
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-white/10" />

      {/* RENDER STYLE & SHADERS */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-mono-tech text-[11px] font-bold tracking-wider text-amber-400 uppercase">
            Render Style &amp; Shaders
          </h2>
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
        </div>
        <div className="flex flex-col gap-1">
          {RENDER_STYLES.map((item) => {
            const active = config.renderStyle === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setStyle(item.id)}
                className={`flex items-center gap-2 rounded-lg px-2 py-1 text-left text-xs transition ${
                  active
                    ? 'border border-amber-400/50 bg-amber-500/15 font-semibold text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                    : 'border border-transparent text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span
                  className={`flex h-3.5 w-3.5 items-center justify-center rounded border text-[9px] ${
                    active
                      ? 'border-amber-400 bg-amber-400 text-slate-950 font-bold'
                      : 'border-slate-500 bg-slate-900/60'
                  }`}
                >
                  {active ? '✓' : ''}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-white/10" />

      {/* RENDER LAYERS (DECONSTRUCT) */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <h2 className="font-mono-tech text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
            Render Layers (Deconstruct)
          </h2>
          <Layers className="h-3.5 w-3.5 text-emerald-300" />
        </div>
        <div className="flex flex-col gap-1">
          {RENDER_LAYER_DEFS.map((layer) => {
            const active = config.layers[layer.key];
            return (
              <button
                key={layer.key}
                onClick={() => toggleLayer(layer.key)}
                className={`flex items-start gap-2 rounded-lg border px-2 py-1.5 text-left transition ${
                  active
                    ? 'border-emerald-400/35 bg-emerald-500/12 text-slate-100'
                    : 'border-transparent bg-white/[0.02] text-slate-400 hover:bg-white/5'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border text-[9px] ${
                    active
                      ? 'border-emerald-400 bg-emerald-400 text-slate-950 font-bold'
                      : 'border-slate-600 bg-slate-900/60'
                  }`}
                >
                  {active ? '✓' : ''}
                </span>
                <div className="flex flex-col leading-tight">
                  <span className="text-[11px] font-semibold">{layer.label}</span>
                  <span className="text-[9.5px] text-slate-400">{layer.desc}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-white/10" />

      {/* BIOMES & TERRAIN */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <h2 className="font-mono-tech text-[10px] font-bold tracking-wider text-cyan-300 uppercase">
            Biomes &amp; Terrain
          </h2>
          <button
            onClick={() =>
              onChange((prev) => ({ ...prev, autoTransition: !prev.autoTransition }))
            }
            className={`flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-semibold transition ${
              config.autoTransition
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                : 'bg-white/5 text-slate-400 border border-white/10'
            }`}
          >
            {config.autoTransition ? (
              <Pause className="h-2.5 w-2.5" />
            ) : (
              <Play className="h-2.5 w-2.5" />
            )}
            <span>Auto-Transition 8s</span>
          </button>
        </div>
        <div className="flex flex-col gap-1">
          {BIOMES.map((b) => {
            const active = config.biome === b.id;
            return (
              <button
                key={b.id}
                onClick={() => setBiome(b.id)}
                className={`flex items-center gap-2 rounded-lg px-2 py-1 text-left text-xs transition ${
                  active
                    ? 'bg-cyan-500/15 font-semibold text-cyan-200 border border-cyan-400/40'
                    : 'text-slate-300 hover:bg-white/5 border border-transparent'
                }`}
              >
                <span
                  className={`h-3 w-3 rounded-full border flex items-center justify-center ${
                    active ? 'border-cyan-400' : 'border-slate-500'
                  }`}
                >
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />}
                </span>
                <span>{b.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-white/10" />

      {/* WEATHER & ENVIRONMENT */}
      <div>
        <h2 className="mb-2 font-mono-tech text-[10px] font-bold tracking-wider text-slate-300 uppercase">
          Weather &amp; Environment
        </h2>
        <div className="flex flex-col gap-2">
          {[
            { key: 'timeOfDay' as const, label: 'Time of Day', tag: 'Golden Hour' },
            { key: 'rainIntensity' as const, label: 'Rain Intensity', tag: 'Wet Road' },
            { key: 'fogDensity' as const, label: 'Fog Density', tag: `${config.weather.fogDensity}%` },
            { key: 'windSpeed' as const, label: 'Wind Speed', tag: `${config.weather.windSpeed} km/h` },
          ].map((slider) => (
            <div key={slider.key} className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-300">{slider.label}</span>
                <span className="font-mono-tech text-[10px] text-amber-300">{slider.tag}</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={config.weather[slider.key]}
                onChange={(e) => setWeather(slider.key, Number(e.target.value))}
                className="sandbox-slider w-full"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="h-px bg-white/10" />

      {/* EFFECTS & PARTICLES */}
      <div>
        <h2 className="mb-1.5 font-mono-tech text-[10px] font-bold tracking-wider text-slate-300 uppercase">
          Effects &amp; Particles
        </h2>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { key: 'bloom' as const, label: 'HDR Bloom' },
            { key: 'mudSplatter' as const, label: 'Volumetric Mud' },
            { key: 'waterPhysics' as const, label: 'Water Physics' },
            { key: 'godRays' as const, label: 'God Rays' },
            { key: 'tireDeformation' as const, label: 'Tire Deform' },
          ].map((ef) => {
            const active = config.effects[ef.key];
            return (
              <button
                key={ef.key}
                onClick={() => toggleEffect(ef.key)}
                className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-medium transition ${
                  active
                    ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                    : 'border-white/10 bg-white/5 text-slate-400'
                }`}
              >
                <span
                  className={`h-2.5 w-2.5 rounded-sm flex items-center justify-center text-[8px] ${
                    active ? 'bg-amber-400 text-slate-950 font-bold' : 'bg-slate-700'
                  }`}
                >
                  {active ? '✓' : ''}
                </span>
                <span className="truncate">{ef.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-white/10" />

      {/* CAMERA POST-FILTERS */}
      <div>
        <h2 className="mb-1.5 font-mono-tech text-[10px] font-bold tracking-wider text-slate-300 uppercase">
          Lens &amp; Color Filters
        </h2>
        <div className="grid grid-cols-3 gap-1">
          {POST_FILTERS.map((f) => {
            const active = config.postFilter === f.id;
            return (
              <button
                key={f.id}
                onClick={() => onChange((prev) => ({ ...prev, postFilter: f.id }))}
                className={`rounded-md border px-1.5 py-1 text-[10px] font-medium transition ${
                  active
                    ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200 font-semibold'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Buttons */}
      <div className="mt-1 flex flex-col gap-1.5">
        <button
          onClick={onGeneratePrompt}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-amber-300/60 bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-2 font-mono-tech text-[10px] font-extrabold text-slate-950 shadow-[0_0_16px_rgba(245,158,11,0.4)] transition hover:brightness-110"
        >
          <Wand2 className="h-3.5 w-3.5" />
          <span>COPY PROMPT FOR AGENT</span>
        </button>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={onCopyUrl}
            className="flex items-center justify-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-2 py-1.5 font-mono-tech text-[9px] font-bold text-cyan-200 transition hover:bg-cyan-500/25"
          >
            <Copy className="h-3 w-3" />
            <span>SHARE LINK</span>
          </button>
          <button
            onClick={onExportShader}
            className="flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1.5 font-mono-tech text-[9px] font-semibold text-slate-300 transition hover:bg-white/10"
          >
            <Code2 className="h-3 w-3" />
            <span>GLSL / JSON</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
