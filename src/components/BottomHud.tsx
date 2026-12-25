import React from 'react';
import { Flame } from 'lucide-react';
import { BiomeType, TelemetryData } from '../types';

interface BottomHudProps {
  telemetry: TelemetryData;
  onNitroChange: (active: boolean) => void;
}

const BIOME_BADGE: Record<BiomeType, string> = {
  mud: 'TERRAIN: RIVER FORD / MUD',
  asphalt: 'TERRAIN: ASPHALT HIGHWAY',
  desert: 'TERRAIN: DESERT DUNES',
  snow: 'TERRAIN: SNOWY / ICY PASS',
};

export const BottomHud: React.FC<BottomHudProps> = ({ telemetry, onNitroChange }) => {
  return (
    <div className="pointer-events-none relative z-30 flex items-center justify-center gap-2 px-2 pb-2 sm:pb-3">
      <div
        data-testid="hud-terrain-badge"
        className="pointer-events-auto rounded-xl border border-cyan-400/35 bg-slate-950/75 px-3.5 py-1.5 font-mono-tech text-[11px] font-bold tracking-wide text-cyan-200 shadow-2xl backdrop-blur-xl"
      >
        {BIOME_BADGE[telemetry.currentBiome]}
      </div>

      <button
        data-testid="nitro-button"
        onPointerDown={() => onNitroChange(true)}
        onPointerUp={() => onNitroChange(false)}
        onPointerLeave={() => onNitroChange(false)}
        onPointerCancel={() => onNitroChange(false)}
        className="pointer-events-auto flex items-center gap-1 rounded-xl border border-orange-400/60 bg-gradient-to-r from-orange-500/85 to-sky-500/85 px-3 py-1.5 font-mono-tech text-[11px] font-extrabold tracking-wider text-white shadow-[0_0_14px_rgba(249,115,22,0.5)] backdrop-blur-xl active:scale-95"
      >
        <Flame className="h-3.5 w-3.5" />
        <span>NITRO</span>
      </button>
    </div>
  );
};
