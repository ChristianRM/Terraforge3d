import React from 'react';
import { Columns2, Github, Star } from 'lucide-react';
import { TelemetryData } from '../types';

interface TopHeaderProps {
  telemetry: TelemetryData;
  compareWipe: boolean;
  onToggleCompare: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  telemetry,
  compareWipe,
  onToggleCompare,
}) => {
  return (
    <header className="pointer-events-auto relative z-30 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-950/75 px-3 py-2 sm:px-4 sm:py-2.5 backdrop-blur-xl">
      {/* Top Left: GitHub Navigation + Live Telemetry */}
      <div className="flex items-center gap-2 sm:gap-3">
        <a
          href="https://github.com/ChristianRM/Terraforge3d"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] sm:text-xs font-medium text-slate-200 transition hover:border-amber-400/50 hover:text-white"
        >
          <Github className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white" />
          <span className="hidden sm:inline font-mono-tech tracking-tight">
            github.com/ChristianRM/Terraforge3d
          </span>
          <span className="sm:hidden font-mono-tech tracking-tight">Terraforge3d</span>
        </a>

        <div className="hidden xl:flex items-center gap-2 rounded-md border border-emerald-500/25 bg-slate-900/70 px-2.5 py-1 font-mono-tech text-[11px] text-slate-300">
          <span className="text-emerald-400">FPS: {telemetry.fps}</span>
          <span className="text-slate-600">|</span>
          <span>Draw Calls: {telemetry.drawCalls}</span>
          <span className="text-slate-600">|</span>
          <span>Tris: {telemetry.tris}k</span>
          <span className="text-slate-600">|</span>
          <span>VRAM: {telemetry.vram}MB</span>
        </div>
      </div>

      {/* Center: Title & Subtitle */}
      <div className="order-last sm:order-none flex w-full sm:w-auto flex-col items-center text-center">
        <h1 className="font-display text-xs sm:text-base lg:text-lg font-extrabold tracking-wider text-white drop-shadow-[0_0_12px_rgba(255,255,255,0.22)]">
          TERRAFORGE <span className="text-amber-400">3D</span>
        </h1>
        <p className="hidden sm:block text-[10px] sm:text-[11px] font-medium tracking-wide text-slate-400">
          Interactive WebGL Engine &amp; Shader Deconstructor
        </p>
      </div>

      {/* Top Right: Compare Wipe + GitHub Star Link */}
      <div className="flex items-center gap-2">
        <button
          data-testid="compare-wipe-toggle"
          onClick={onToggleCompare}
          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 sm:py-1.5 text-[10px] sm:text-xs font-bold transition ${
            compareWipe
              ? 'border-cyan-400 bg-cyan-500/25 text-cyan-200 shadow-[0_0_14px_rgba(34,211,238,0.4)]'
              : 'border-white/15 bg-white/5 text-slate-200 hover:border-cyan-400/50 hover:text-white'
          }`}
          title="Before / After Split-Screen Wipe"
        >
          <Columns2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Compare Wipe</span>
          <span className="sm:hidden">Wipe</span>
        </button>

        <a
          href="https://github.com/ChristianRM/Terraforge3d"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 rounded-lg border border-amber-300/70 bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-[10px] sm:text-xs font-bold tracking-wide text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.55)] transition hover:brightness-110 active:scale-95"
        >
          <Star className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-slate-950" />
          <span className="hidden sm:inline">Star on GitHub</span>
          <span className="sm:hidden">Star</span>
        </a>
      </div>
    </header>
  );
};
