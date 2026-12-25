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

const UPCOMING_LABEL: Record<BiomeType, string> = {
  mud: 'UPCOMING: RIVER FORD',
  asphalt: 'UPCOMING: ASPHALT PASS',
  desert: 'UPCOMING: DESERT DUNES',
  snow: 'UPCOMING: SNOW PASS',
};

export const BottomHud: React.FC<BottomHudProps> = ({ telemetry }) => {
  const speedPct = Math.min(1, telemetry.speedKmh / 160);
  const strokeDash = 2 * Math.PI * 30;
  const strokeOffset = strokeDash * (1 - speedPct * 0.78);

  return (
    <div className="pointer-events-none relative z-30 flex justify-center px-2 pb-2 sm:pb-3">
      <div className="pointer-events-auto flex items-center gap-3 sm:gap-4 rounded-2xl border border-white/15 bg-slate-950/75 px-3 py-1.5 sm:px-4 sm:py-2 shadow-2xl backdrop-blur-xl">
        {/* Circular Digital Speedometer */}
        <div className="relative flex h-12 w-12 sm:h-16 sm:w-16 items-center justify-center">
          <svg className="h-12 w-12 sm:h-16 sm:w-16 -rotate-[220deg]" viewBox="0 0 72 72">
            <circle
              cx="36"
              cy="36"
              r="30"
              fill="none"
              stroke="rgba(148,163,184,0.2)"
              strokeWidth="5"
              strokeDasharray={`${strokeDash * 0.78} ${strokeDash}`}
              strokeLinecap="round"
            />
            <circle
              cx="36"
              cy="36"
              r="30"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="5"
              strokeDasharray={strokeDash}
              strokeDashoffset={strokeOffset}
              strokeLinecap="round"
              className="transition-all duration-100"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
            <span className="font-display text-sm font-extrabold text-white">
              {telemetry.speedKmh}
            </span>
            <span className="font-mono-tech text-[8px] text-slate-400">KM/H</span>
          </div>
          <span className="absolute -bottom-0.5 rounded bg-amber-500/20 px-1.5 py-0.5 font-mono-tech text-[9px] font-bold text-amber-300 border border-amber-400/40">
            {telemetry.gear}
          </span>
        </div>

        {/* Center Terrain Badge */}
        <div className="flex flex-col items-start gap-1">
          <div
            data-testid="hud-terrain-badge"
            className="rounded-md border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1 font-mono-tech text-[11px] font-bold tracking-wide text-cyan-200"
          >
            {BIOME_BADGE[telemetry.currentBiome]}
          </div>
          <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono-tech">
            <span>4WD LOCK</span>
            <span className="text-slate-600">•</span>
            <span className="text-emerald-400">TRACTION: 94%</span>
          </div>
        </div>

        {/* Mini Wireframe Path Graphic */}
        <div className="hidden sm:flex flex-col items-center gap-0.5 border-l border-white/10 pl-4">
          <svg width="86" height="36" viewBox="0 0 86 36" className="opacity-90">
            <ellipse
              cx="43"
              cy="18"
              rx="34"
              ry="12"
              fill="none"
              stroke="rgba(56,189,248,0.35)"
              strokeWidth="2"
              strokeDasharray="3 2"
            />
            <ellipse
              cx="43"
              cy="18"
              rx="34"
              ry="12"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2"
              strokeDasharray="38 140"
              strokeDashoffset={-telemetry.trackProgress * 145}
            />
            <circle
              cx={43 + Math.cos(telemetry.trackProgress * Math.PI * 2) * 34}
              cy={18 + Math.sin(telemetry.trackProgress * Math.PI * 2) * 12}
              r="3.2"
              fill="#f59e0b"
            />
          </svg>
          <span className="font-mono-tech text-[9px] font-semibold tracking-wider text-amber-300">
            {UPCOMING_LABEL[telemetry.upcomingBiome]}
          </span>
        </div>
      </div>
    </div>
  );
};
