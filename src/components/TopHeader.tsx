import React, { useState } from 'react';
import { GitFork, Github, Star } from 'lucide-react';
import { TelemetryData } from '../types';

interface TopHeaderProps {
  telemetry: TelemetryData;
}

export const TopHeader: React.FC<TopHeaderProps> = ({ telemetry }) => {
  const [starred, setStarred] = useState(false);
  const starCount = starred ? '8.5k' : '8.4k';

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

        <div className="hidden md:flex items-center gap-1.5">
          <button
            onClick={() => setStarred((s) => !s)}
            className="flex items-center gap-1 rounded-md border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.3)] transition hover:bg-amber-500/25"
          >
            <Star className={`h-3 w-3 ${starred ? 'fill-amber-300' : 'fill-amber-400/80'}`} />
            <span>Star {starCount}</span>
          </button>

          <span className="flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-medium text-slate-300">
            <GitFork className="h-3 w-3 text-slate-400" />
            Fork 1.2k
          </span>
        </div>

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
          TERRAIN &amp; SHADER SANDBOX <span className="text-amber-400">v1.5</span>
        </h1>
        <p className="hidden sm:block text-[10px] sm:text-[11px] font-medium tracking-wide text-slate-400">
          Interactive WebGL Engine Demo for Game Devs
        </p>
      </div>

      {/* Top Right: Prominent Glowing Amber-Gold CTA */}
      <div className="flex items-center">
        <button
          onClick={() => setStarred(true)}
          className="flex items-center gap-1.5 rounded-lg border border-amber-300/70 bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-[10px] sm:text-xs font-bold tracking-wide text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.55)] transition hover:brightness-110 active:scale-95"
        >
          <Star className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-slate-950" />
          <span className="hidden sm:inline">STAR ON GITHUB</span>
          <span className="sm:hidden">STAR {starCount}</span>
        </button>
      </div>
    </header>
  );
};
