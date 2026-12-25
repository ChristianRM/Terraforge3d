import React from 'react';
import { Sparkles } from 'lucide-react';
import { SandboxConfig } from '../types';
import { MobileTab } from './MobileDock';

interface ActiveRecipeBarProps {
  config: SandboxConfig;
  onJumpToTab?: (tab: MobileTab) => void;
  onToggleLayer: (key: keyof SandboxConfig['layers']) => void;
  onOpenPrompt: () => void;
}

export const ActiveRecipeBar: React.FC<ActiveRecipeBarProps> = ({
  config,
  onJumpToTab,
  onToggleLayer,
  onOpenPrompt,
}) => {
  const pills: { label: string; onClick: () => void; accent?: string }[] = [
    {
      label: config.renderStyle === 'pbr' ? 'CLEAN PBR' : config.renderStyle.toUpperCase(),
      onClick: () => onJumpToTab?.('styles'),
      accent: 'border-amber-400/50 bg-amber-500/20 text-amber-200',
    },
  ];

  if (config.postFilter !== 'none') {
    pills.push({
      label: config.postFilter.toUpperCase(),
      onClick: () => onJumpToTab?.('styles'),
      accent: 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200',
    });
  }

  const layerShort: { key: keyof SandboxConfig['layers']; label: string }[] = [
    { key: 'acesToneMapping', label: 'ACES' },
    { key: 'fresnelRim', label: 'Rim Light' },
    { key: 'normalMapping', label: 'Normal Map' },
    { key: 'roughnessMap', label: 'Roughness' },
    { key: 'ambientOcclusion', label: 'AO' },
    { key: 'softShadows', label: 'Shadows' },
    { key: 'volumetricFog', label: 'Volumetric Fog' },
    { key: 'emissiveBloom', label: 'Bloom' },
    { key: 'planarReflection', label: 'Reflections' },
    { key: 'waterCaustics', label: 'Caustics' },
  ];

  for (const l of layerShort) {
    if (config.layers[l.key]) {
      pills.push({
        label: l.label,
        onClick: () => {
          onJumpToTab?.('layers');
          onToggleLayer(l.key);
        },
      });
    }
  }

  return (
    <div className="pointer-events-auto mx-2 mb-1 flex items-center gap-1.5 rounded-xl border border-white/12 bg-slate-950/78 px-2 py-1 backdrop-blur-xl lg:mx-auto lg:max-w-2xl">
      <button
        onClick={onOpenPrompt}
        className="flex shrink-0 items-center gap-1 rounded-md bg-amber-500/20 px-1.5 py-0.5 font-mono-tech text-[9px] font-bold text-amber-300 border border-amber-400/40 hover:bg-amber-500/30"
        title="Copy AI Prompt"
      >
        <Sparkles className="h-2.5 w-2.5" />
        <span>RECIPE</span>
      </button>

      <div className="panel-scroll flex flex-1 items-center gap-1 overflow-x-auto no-scrollbar">
        {pills.map((pill) => (
          <button
            key={pill.label}
            onClick={pill.onClick}
            className={`shrink-0 rounded-md border px-1.5 py-0.5 font-mono-tech text-[9px] font-semibold transition hover:brightness-125 ${
              pill.accent ?? 'border-emerald-400/30 bg-emerald-500/12 text-emerald-200'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>
    </div>
  );
};
