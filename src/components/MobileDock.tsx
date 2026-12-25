import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Copy, Shuffle, Wand2 } from 'lucide-react';
import {
  BiomeType,
  CameraMode,
  PostFilter,
  RenderLayersConfig,
  RenderStyle,
  SandboxConfig,
  VehicleType,
} from '../types';
import { RENDER_LAYER_DEFS, STARTER_PRESETS, createRandomConfig, getActivePresetId } from '../engine/promptBuilder';

export type MobileTab = 'vibes' | 'styles' | 'layers' | 'biomes' | 'camera' | 'car' | 'debug';

interface MobileDockProps {
  config: SandboxConfig;
  onChange: (updater: (prev: SandboxConfig) => SandboxConfig) => void;
  onGeneratePrompt: () => void;
  onCopyUrl: () => void;
}

const TABS: { id: MobileTab; label: string }[] = [
  { id: 'vibes', label: 'Vibes' },
  { id: 'styles', label: 'Styles' },
  { id: 'layers', label: 'Layers' },
  { id: 'biomes', label: 'Biomes' },
  { id: 'camera', label: 'Camera' },
  { id: 'car', label: 'Car' },
  { id: 'debug', label: 'Debug' },
];

const STYLES: { id: RenderStyle; label: string }[] = [
  { id: 'pbr', label: 'Photorealistic PBR' },
  { id: 'toon', label: 'Toon / Cel-Shaded' },
  { id: 'lowpoly', label: 'Low-Poly' },
  { id: 'psx', label: 'Retro PSX 32-bit' },
  { id: 'synthwave', label: 'Synthwave / Neon' },
  { id: 'wireframe', label: 'Wireframe / Blueprint' },
];

const FILTERS: { id: PostFilter; label: string }[] = [
  { id: 'none', label: 'Clean' },
  { id: 'cinematic', label: 'Cinematic' },
  { id: 'crt', label: 'CRT' },
  { id: 'noir', label: 'Noir' },
  { id: 'nightvision', label: 'NightVis' },
  { id: 'thermal', label: 'Thermal' },
];

const BIOMES: { id: BiomeType; label: string }[] = [
  { id: 'mud', label: 'Mud & River Ford' },
  { id: 'asphalt', label: 'Asphalt Highway' },
  { id: 'desert', label: 'Desert Dunes' },
  { id: 'snow', label: 'Snowy / Icy Pass' },
];

const CAMERAS: { id: CameraMode; label: string }[] = [
  { id: 'chase', label: 'Dynamic Chase' },
  { id: 'drone', label: 'Cinematic Drone' },
  { id: 'isometric', label: 'Isometric Arcade' },
  { id: 'cockpit', label: 'Cockpit View' },
];

const VEHICLES: { id: VehicleType; label: string }[] = [
  { id: 'buggy', label: '4x4 Trophy Buggy' },
  { id: 'suv', label: 'Cyber Electric SUV' },
  { id: 'muscle', label: 'Classic Muscle Car' },
  { id: 'kart', label: 'Low-Poly Micro Kart' },
];

export const MobileDock: React.FC<MobileDockProps> = ({
  config,
  onChange,
  onGeneratePrompt,
  onCopyUrl,
}) => {
  const [activeTab, setActiveTab] = useState<MobileTab>('vibes');
  const [collapsed, setCollapsed] = useState(false);

  const selectTab = (tab: MobileTab) => {
    if (activeTab === tab && !collapsed) {
      setCollapsed(true);
    } else {
      setActiveTab(tab);
      setCollapsed(false);
    }
  };

  const toggleLayer = (key: keyof RenderLayersConfig) =>
    onChange((prev) => ({
      ...prev,
      layers: { ...prev.layers, [key]: !prev.layers[key] },
    }));

  return (
    <div className="pointer-events-auto mx-2 mb-1.5 flex max-h-[34dvh] flex-col rounded-2xl border border-white/15 bg-slate-950/88 shadow-2xl backdrop-blur-xl lg:hidden">
      {/* Horizontal Scrollable Tab Bar + Collapse Button */}
      <div className="flex items-center gap-1 border-b border-white/10 px-2 py-1.5">
        <div className="panel-scroll flex flex-1 items-center gap-1 overflow-x-auto no-scrollbar">
          {TABS.map((t) => {
            const active = !collapsed && activeTab === t.id;
            return (
              <button
                key={t.id}
                data-testid={`mobile-tab-${t.id}`}
                onClick={() => selectTab(t.id)}
                className={`shrink-0 rounded-lg px-2.5 py-1 font-mono-tech text-[10px] font-bold transition ${
                  active
                    ? 'bg-amber-500 text-slate-950 shadow-[0_0_10px_rgba(245,158,11,0.45)]'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <button
          data-testid="mobile-dock-collapse"
          onClick={() => setCollapsed((c) => !c)}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300"
          aria-label={collapsed ? 'Expand controls' : 'Collapse controls'}
        >
          {collapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Single-Section Compact Body */}
      {!collapsed && (
        <div className="flex flex-col gap-2 p-2.5">
          <div className="panel-scroll max-h-[19dvh] overflow-y-auto overscroll-contain pr-0.5">
            {activeTab === 'vibes' && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => onChange((prev) => createRandomConfig(prev))}
                  className="flex items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-500/20 px-2.5 py-1.5 text-[11px] font-bold text-amber-200"
                >
                  <Shuffle className="h-3 w-3" />
                  <span>Surprise Me</span>
                </button>
                {STARTER_PRESETS.map((p) => {
                  const active = getActivePresetId(config) === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          ...p.config,
                          postFilter: p.config.postFilter ?? 'none',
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
                      className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] transition ${
                        active
                          ? 'border-amber-300 bg-amber-500 font-semibold text-slate-950 shadow-[0_0_12px_rgba(245,158,11,0.45)]'
                          : 'border-white/12 bg-white/5 font-medium text-slate-200'
                      }`}
                    >
                      <span>{p.emoji}</span>
                      <span>{p.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {activeTab === 'styles' && (
              <div className="flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-1.5">
                  {STYLES.map((s) => {
                    const active = config.renderStyle === s.id;
                    return (
                      <button
                        key={s.id}
                        data-testid={`style-${s.id}`}
                        onClick={() =>
                          onChange((prev) => ({ ...prev, renderStyle: s.id, postFilter: 'none' }))
                        }
                        className={`rounded-lg border px-2 py-1.5 text-left text-[11px] font-medium transition ${
                          active
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200 font-semibold'
                            : 'border-white/10 bg-white/5 text-slate-300'
                        }`}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {FILTERS.map((f) => {
                    const active = config.postFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        onClick={() => onChange((prev) => ({ ...prev, postFilter: f.id }))}
                        className={`rounded-md border px-1.5 py-1 text-[10px] font-medium ${
                          active
                            ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 font-semibold'
                            : 'border-white/10 bg-white/5 text-slate-400'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'layers' && (
              <div className="grid grid-cols-1 gap-1">
                {RENDER_LAYER_DEFS.map((layer) => {
                  const active = config.layers[layer.key];
                  return (
                    <button
                      key={layer.key}
                      data-testid={`layer-${layer.key}`}
                      onClick={() => toggleLayer(layer.key)}
                      className={`flex items-center gap-2 rounded-lg border px-2 py-1 text-left ${
                        active
                          ? 'border-emerald-400/40 bg-emerald-500/15 text-slate-100'
                          : 'border-white/5 bg-white/[0.02] text-slate-400'
                      }`}
                    >
                      <span
                        className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border text-[9px] ${
                          active
                            ? 'border-emerald-400 bg-emerald-400 text-slate-950 font-bold'
                            : 'border-slate-600'
                        }`}
                      >
                        {active ? '✓' : ''}
                      </span>
                      <div className="flex flex-col leading-tight">
                        <span className="text-[11px] font-semibold">{layer.label}</span>
                        <span className="text-[9px] text-slate-400">{layer.desc}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {activeTab === 'biomes' && (
              <div className="flex flex-col gap-1.5">
                <div className="grid grid-cols-2 gap-1.5">
                  {BIOMES.map((b) => {
                    const active = config.biome === b.id;
                    return (
                      <button
                        key={b.id}
                        data-testid={`biome-${b.id}`}
                        onClick={() =>
                          onChange((prev) => ({ ...prev, biome: b.id, autoTransition: false }))
                        }
                        className={`rounded-lg border px-2 py-1.5 text-left text-[11px] font-medium ${
                          active
                            ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 font-semibold'
                            : 'border-white/10 bg-white/5 text-slate-300'
                        }`}
                      >
                        {b.label}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() =>
                    onChange((prev) => ({ ...prev, autoTransition: !prev.autoTransition }))
                  }
                  className={`rounded-lg border px-2.5 py-1 text-[10px] font-semibold ${
                    config.autoTransition
                      ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                      : 'border-white/10 bg-white/5 text-slate-400'
                  }`}
                >
                  {config.autoTransition ? '⏸ Pause Auto-Transition 8s' : '▶ Resume Auto-Transition 8s'}
                </button>
              </div>
            )}

            {activeTab === 'camera' && (
              <div className="grid grid-cols-2 gap-1.5">
                {CAMERAS.map((c) => {
                  const active = config.cameraMode === c.id;
                  return (
                    <button
                      key={c.id}
                      data-testid={`camera-${c.id}`}
                      onClick={() => onChange((prev) => ({ ...prev, cameraMode: c.id }))}
                      className={`rounded-lg border px-2 py-1.5 text-left text-[11px] font-medium ${
                        active
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 font-semibold'
                          : 'border-white/10 bg-white/5 text-slate-300'
                      }`}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            )}

            {activeTab === 'car' && (
              <div className="grid grid-cols-2 gap-1.5">
                {VEHICLES.map((v) => {
                  const active = config.vehicle === v.id;
                  return (
                    <button
                      key={v.id}
                      data-testid={`vehicle-${v.id}`}
                      onClick={() => onChange((prev) => ({ ...prev, vehicle: v.id }))}
                      className={`rounded-lg border px-2 py-1.5 text-left text-[11px] font-medium ${
                        active
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200 font-semibold'
                          : 'border-white/10 bg-white/5 text-slate-300'
                      }`}
                    >
                      {v.label}
                    </button>
                  );
                })}
              </div>
            )}

            {activeTab === 'debug' && (
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { key: 'showColliders' as const, label: 'Show Colliders' },
                  { key: 'showWireframe' as const, label: 'Show Wireframe' },
                  { key: 'normalMapPass' as const, label: 'Normal Map Pass' },
                  { key: 'physicsVectors' as const, label: 'Physics Vectors' },
                ].map((d) => {
                  const active = config.debug[d.key];
                  return (
                    <button
                      key={d.key}
                      data-testid={`debug-${d.key}`}
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          debug: { ...prev.debug, [d.key]: !prev.debug[d.key] },
                        }))
                      }
                      className={`rounded-lg border px-2 py-1.5 text-left text-[11px] font-medium ${
                        active
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 font-semibold'
                          : 'border-white/10 bg-white/5 text-slate-300'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Prompt & Share Row */}
          <div className="flex items-center gap-1.5 border-t border-white/10 pt-1.5">
            <button
              onClick={onGeneratePrompt}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1.5 font-mono-tech text-[10px] font-extrabold text-slate-950"
            >
              <Wand2 className="h-3 w-3" />
              <span>COPY PROMPT FOR AGENT</span>
            </button>
            <button
              onClick={onCopyUrl}
              className="flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1.5 font-mono-tech text-[10px] font-bold text-cyan-200"
            >
              <Copy className="h-3 w-3" />
              <span>SHARE</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
