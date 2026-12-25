import React from 'react';
import { BiomeType, TelemetryData } from '../types';

interface BottomHudProps {
  telemetry: TelemetryData;
}

const BIOME_BADGE: Record<BiomeType, string> = {
  mud: 'TERRAIN: RIVER FORD / MUD',
  asphalt: 'TERRAIN: ASPHALT HIGHWAY',
  desert: 'TERRAIN: DESERT DUNES',
  snow: 'TERRAIN: SNOWY / ICY PASS',
};

export const BottomHud: React.FC<BottomHudProps> = ({ telemetry }) => {
  return (
    <div className="pointer-events-none relative z-30 flex justify-center px-2 pb-2 sm:pb-3">
      <div
        data-testid="hud-terrain-badge"
        className="pointer-events-auto rounded-xl border border-cyan-400/35 bg-slate-950/75 px-3.5 py-1.5 font-mono-tech text-[11px] font-bold tracking-wide text-cyan-200 shadow-2xl backdrop-blur-xl"
      >
        {BIOME_BADGE[telemetry.currentBiome]}
      </div>
    </div>
  );
};
