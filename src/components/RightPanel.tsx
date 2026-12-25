import React from 'react';
import { Camera, Car, Download, Wrench } from 'lucide-react';
import { CameraMode, SandboxConfig, VehicleType } from '../types';

interface RightPanelProps {
  config: SandboxConfig;
  onChange: (updater: (prev: SandboxConfig) => SandboxConfig) => void;
}

const CAMERAS: { id: CameraMode; label: string }[] = [
  { id: 'chase', label: 'Dynamic Chase Cam' },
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

export const RightPanel: React.FC<RightPanelProps> = ({ config, onChange }) => {
  const setCamera = (cameraMode: CameraMode) =>
    onChange((prev) => ({ ...prev, cameraMode }));

  const setVehicle = (vehicle: VehicleType) =>
    onChange((prev) => ({ ...prev, vehicle }));

  const toggleDebug = (key: keyof SandboxConfig['debug']) =>
    onChange((prev) => ({
      ...prev,
      debug: { ...prev.debug, [key]: !prev.debug[key] },
    }));

  return (
    <aside className="pointer-events-auto panel-scroll flex max-h-[56dvh] lg:max-h-[calc(100vh-140px)] w-full lg:w-68 flex-col gap-3 overflow-y-auto overscroll-contain rounded-2xl border border-white/15 bg-slate-950/85 lg:bg-slate-950/65 p-3.5 pb-5 shadow-2xl backdrop-blur-xl">
      {/* CAMERA MODE */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-mono-tech text-[11px] font-bold tracking-wider text-cyan-300 uppercase">
            Camera Mode
          </h2>
          <Camera className="h-3.5 w-3.5 text-cyan-300" />
        </div>
        <div className="flex flex-col gap-1">
          {CAMERAS.map((cam) => {
            const active = config.cameraMode === cam.id;
            return (
              <button
                key={cam.id}
                onClick={() => setCamera(cam.id)}
                className={`flex items-center gap-2 rounded-lg px-2 py-1 text-left text-xs transition ${
                  active
                    ? 'border border-cyan-400/50 bg-cyan-500/15 font-semibold text-cyan-200'
                    : 'border border-transparent text-slate-300 hover:bg-white/5'
                }`}
              >
                <span
                  className={`flex h-3 w-3 items-center justify-center rounded-full border ${
                    active ? 'border-cyan-400' : 'border-slate-500'
                  }`}
                >
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />}
                </span>
                <span>{cam.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-white/10" />

      {/* VEHICLE SELECT */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-mono-tech text-[11px] font-bold tracking-wider text-amber-400 uppercase">
            Vehicle Select
          </h2>
          <Car className="h-3.5 w-3.5 text-amber-400" />
        </div>
        <div className="flex flex-col gap-1">
          {VEHICLES.map((v) => {
            const active = config.vehicle === v.id;
            return (
              <button
                key={v.id}
                onClick={() => setVehicle(v.id)}
                className={`flex items-center gap-2 rounded-lg px-2 py-1 text-left text-xs transition ${
                  active
                    ? 'border border-amber-400/50 bg-amber-500/15 font-semibold text-amber-200'
                    : 'border border-transparent text-slate-300 hover:bg-white/5'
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
                <span>{v.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-white/10" />

      {/* DEVELOPER DEBUG TOOLS */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-mono-tech text-[10px] font-bold tracking-wider text-emerald-400 uppercase">
            Developer Debug Tools
          </h2>
          <Wrench className="h-3.5 w-3.5 text-emerald-400" />
        </div>
        <div className="flex flex-col gap-1">
          {[
            { key: 'showColliders' as const, label: 'Show Colliders' },
            { key: 'showWireframe' as const, label: 'Show Wireframe' },
            { key: 'normalMapPass' as const, label: 'Normal Map Pass' },
            { key: 'physicsVectors' as const, label: 'Physics Vectors' },
          ].map((tool) => {
            const active = config.debug[tool.key];
            return (
              <button
                key={tool.key}
                onClick={() => toggleDebug(tool.key)}
                className={`flex items-center gap-2 rounded-lg px-2 py-1 text-left text-xs transition ${
                  active
                    ? 'border border-emerald-400/40 bg-emerald-500/15 font-semibold text-emerald-200'
                    : 'border border-transparent text-slate-300 hover:bg-white/5'
                }`}
              >
                <span
                  className={`flex h-3.5 w-3.5 items-center justify-center rounded border text-[9px] ${
                    active
                      ? 'border-emerald-400 bg-emerald-400 text-slate-950 font-bold'
                      : 'border-slate-500 bg-slate-900/60'
                  }`}
                >
                  {active ? '✓' : ''}
                </span>
                <span>{tool.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom CTA & Drive Hint */}
      <div className="mt-1 flex flex-col items-center gap-1.5">
        <a
          href="https://github.com/ChristianRM/Terraforge3d"
          target="_blank"
          rel="noreferrer"
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 font-mono-tech text-[10px] font-bold text-white transition hover:border-amber-400/50 hover:bg-white/15"
        >
          <Download className="h-3.5 w-3.5 text-amber-400" />
          <span>DOWNLOAD CODE / ASSETS (GitHub)</span>
        </a>
        <div className="flex items-center gap-1.5 font-mono-tech text-[10px] font-semibold tracking-widest text-slate-400">
          <span className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[9px] text-amber-300">
            W-A-S-D
          </span>
          <span>TO DRIVE</span>
        </div>
      </div>
    </aside>
  );
};
