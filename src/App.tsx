import { useEffect, useRef, useState } from 'react';
import { X, Wand2 } from 'lucide-react';
import { TerrainSandboxEngine } from './engine/TerrainSandboxEngine';
import { generateExportPayload } from './engine/shaderPresets';
import { buildAiPrompt } from './engine/promptBuilder';
import { PostFilter, SandboxConfig, TelemetryData } from './types';
import { TopHeader } from './components/TopHeader';
import { LeftPanel } from './components/LeftPanel';
import { RightPanel } from './components/RightPanel';
import { MobileDock, MobileTab } from './components/MobileDock';
import { ActiveRecipeBar } from './components/ActiveRecipeBar';
import { BottomHud } from './components/BottomHud';

declare global {
  interface Window {
    __TERRAFORGE_STATE__?: {
      biome: string;
      style: string;
      layers: SandboxConfig['layers'];
      camera: string;
      compareWipe: boolean;
      hash: string;
      errors: string[];
    };
  }
}

const FILTER_CSS: Record<PostFilter, string> = {
  none: '',
  cinematic: 'contrast(1.12) saturate(1.18) sepia(0.12)',
  crt: 'contrast(1.2) saturate(1.25) brightness(0.95)',
  noir: 'grayscale(1) contrast(1.35) brightness(0.95)',
  nightvision: 'grayscale(1) sepia(1) hue-rotate(72deg) saturate(2.8) contrast(1.2)',
  thermal: 'hue-rotate(190deg) saturate(3.0) contrast(1.35)',
};

const INITIAL_CONFIG: SandboxConfig = {
  renderStyle: 'pbr',
  postFilter: 'none',
  biome: 'mud',
  autoTransition: true,
  compareWipe: false,
  compareSplit: 50,
  weather: {
    timeOfDay: 72,
    rainIntensity: 45,
    fogDensity: 28,
    windSpeed: 40,
  },
  effects: {
    mudSplatter: true,
    waterPhysics: true,
    godRays: true,
    tireDeformation: true,
    bloom: true,
  },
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
  cameraMode: 'chase',
  debug: {
    showColliders: false,
    showWireframe: false,
    normalMapPass: false,
    physicsVectors: false,
  },
};

const INITIAL_TELEMETRY: TelemetryData = {
  fps: 120,
  drawCalls: 172,
  tris: 320,
  vram: 142,
  speedKmh: 112,
  gear: 'D4',
  currentBiome: 'mud',
  upcomingBiome: 'snow',
  trackProgress: 0.08,
};

function getInitialConfig(): SandboxConfig {
  try {
    const hash = window.location.hash;
    if (hash.startsWith('#cfg=')) {
      const decoded = JSON.parse(atob(hash.slice(5)));
      return {
        ...INITIAL_CONFIG,
        ...decoded,
        weather: { ...INITIAL_CONFIG.weather, ...decoded.weather },
        effects: { ...INITIAL_CONFIG.effects, ...decoded.effects },
        layers: { ...INITIAL_CONFIG.layers, ...decoded.layers },
        debug: { ...INITIAL_CONFIG.debug, ...decoded.debug },
      };
    }
  } catch {
    // Ignore malformed share hash
  }
  return INITIAL_CONFIG;
}

export function App() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<TerrainSandboxEngine | null>(null);

  const [config, setConfig] = useState<SandboxConfig>(() => getInitialConfig());
  const [telemetry, setTelemetry] = useState<TelemetryData>(INITIAL_TELEMETRY);
  const [toast, setToast] = useState<string | null>(null);
  const [exportModal, setExportModal] = useState<string | null>(null);
  const [promptOpen, setPromptOpen] = useState(false);
  const [promptLang, setPromptLang] = useState<'es' | 'en'>('en');
  const [promptMode, setPromptMode] = useState<'style' | 'scratch'>('style');
  const [mobileTab, setMobileTab] = useState<MobileTab>('vibes');
  const [draggingWipe, setDraggingWipe] = useState(false);
  const errorsRef = useRef<string[]>([]);

  const syncedTelemetry: TelemetryData = config.autoTransition
    ? telemetry
    : { ...telemetry, currentBiome: config.biome };

  useEffect(() => {
    if (!viewportRef.current) return;
    const engine = new TerrainSandboxEngine(
      viewportRef.current,
      config,
      (data) => setTelemetry(data)
    );
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.updateConfig(config);
  }, [config]);

  useEffect(() => {
    try {
      const encoded = btoa(JSON.stringify(config));
      const nextHash = `#cfg=${encoded}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
      }
      window.__TERRAFORGE_STATE__ = {
        biome: syncedTelemetry.currentBiome,
        style: config.renderStyle,
        layers: config.layers,
        camera: config.cameraMode,
        compareWipe: config.compareWipe,
        hash: nextHash,
        errors: errorsRef.current,
      };
    } catch {
      // ignore
    }
  }, [config, syncedTelemetry.currentBiome]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleExportShader = () => {
    const payload = generateExportPayload(config);
    setExportModal(JSON.stringify(payload, null, 2));
  };

  const handleCopyUrl = async () => {
    try {
      const encoded = btoa(JSON.stringify(config));
      const url = `${window.location.origin}${window.location.pathname}#cfg=${encoded}`;
      await navigator.clipboard.writeText(url);
      showToast('Config URL copied to clipboard!');
    } catch {
      showToast('Config encoded in URL hash');
    }
  };

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-slate-950">
      {/* 3D WebGL Viewport */}
      <div
        ref={viewportRef}
        style={{ filter: FILTER_CSS[config.postFilter] || undefined }}
        className="absolute inset-0 h-full w-full transition-[filter] duration-300"
      />

      {/* Optional CRT Scanlines Overlay */}
      {config.postFilter === 'crt' && (
        <div
          className="pointer-events-none fixed inset-0 z-10 opacity-30"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(0,0,0,0.65) 0px, rgba(0,0,0,0.65) 1px, transparent 1px, transparent 3px)',
          }}
        />
      )}

      {/* Subtle cinematic vignette */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_center,transparent_58%,rgba(2,6,23,0.48)_100%)]" />

      {/* Before / After Compare Wipe Draggable Divider */}
      {config.compareWipe && (
        <div
          className="fixed inset-0 z-10 pointer-events-auto cursor-ew-resize"
          onPointerDown={() => setDraggingWipe(true)}
          onPointerUp={() => setDraggingWipe(false)}
          onPointerLeave={() => setDraggingWipe(false)}
          onPointerMove={(e) => {
            if (!draggingWipe) return;
            const pct = Math.max(5, Math.min(95, (e.clientX / window.innerWidth) * 100));
            setConfig((prev) => ({ ...prev, compareSplit: pct }));
          }}
          onClick={(e) => {
            const pct = Math.max(5, Math.min(95, (e.clientX / window.innerWidth) * 100));
            setConfig((prev) => ({ ...prev, compareSplit: pct }));
          }}
        >
          <div
            style={{ left: `${config.compareSplit}%` }}
            className="absolute top-0 bottom-0 w-0.5 -translate-x-1/2 bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.9)]"
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border-2 border-cyan-300 bg-slate-950/90 font-mono-tech text-xs font-bold text-cyan-200 shadow-lg">
              ⇆
            </div>
            <span className="absolute top-24 right-3 rounded bg-slate-950/80 px-2 py-0.5 font-mono-tech text-[9px] font-bold text-slate-300 border border-white/15 whitespace-nowrap">
              RAW FLAT
            </span>
            <span className="absolute top-24 left-3 rounded bg-cyan-950/85 px-2 py-0.5 font-mono-tech text-[9px] font-bold text-cyan-300 border border-cyan-400/40 whitespace-nowrap">
              RENDER STACK
            </span>
          </div>
        </div>
      )}

      {/* Non-overlapping Flex Layout Shell */}
      <div className="pointer-events-none relative z-20 flex h-full w-full flex-col justify-between">
        {/* Top Header */}
        <TopHeader
          telemetry={syncedTelemetry}
          compareWipe={config.compareWipe}
          onToggleCompare={() =>
            setConfig((prev) => ({ ...prev, compareWipe: !prev.compareWipe }))
          }
        />

        {/* Desktop Panels Area (hidden on mobile; 3D scene stays 65-70%+ open) */}
        <div className="relative flex min-h-0 flex-1 items-start justify-between px-4 py-3">
          <div className="hidden lg:block h-full">
            <LeftPanel
              config={config}
              onChange={setConfig}
              onExportShader={handleExportShader}
              onGeneratePrompt={() => setPromptOpen(true)}
              onCopyUrl={handleCopyUrl}
            />
          </div>

          <div className="hidden lg:block h-full">
            <RightPanel config={config} onChange={setConfig} />
          </div>
        </div>

        {/* Live Active Recipe Bar + Mobile Compact Single-Section Dock + Bottom HUD */}
        <div className="flex flex-col">
          <ActiveRecipeBar
            config={config}
            onJumpToTab={(tab) => setMobileTab(tab)}
            onToggleLayer={(key) =>
              setConfig((prev) => ({
                ...prev,
                layers: { ...prev.layers, [key]: !prev.layers[key] },
              }))
            }
            onOpenPrompt={() => setPromptOpen(true)}
          />
          <MobileDock
            config={config}
            activeTab={mobileTab}
            onTabChange={setMobileTab}
            onChange={setConfig}
            onGeneratePrompt={() => setPromptOpen(true)}
            onCopyUrl={handleCopyUrl}
          />
          <BottomHud
            telemetry={syncedTelemetry}
            onNitroChange={(active) => engineRef.current?.setNitro(active)}
          />
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-amber-400/50 bg-slate-950/90 px-4 py-2 font-mono-tech text-xs text-amber-200 shadow-xl backdrop-blur-md">
          {toast}
        </div>
      )}

      {/* AI Prompt Generator Modal */}
      {promptOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="flex max-h-[85vh] w-full max-w-xl flex-col rounded-2xl border border-amber-400/30 bg-slate-900 p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wand2 className="h-4 w-4 text-amber-400" />
                <h3 className="font-mono-tech text-xs font-bold tracking-wider text-amber-300 uppercase">
                  AI Game Prompt Builder
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setPromptMode((m) => (m === 'style' ? 'scratch' : 'style'))}
                  className="rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-amber-200 hover:bg-amber-500/25"
                >
                  {promptMode === 'style'
                    ? promptLang === 'es'
                      ? 'Solo Estilo'
                      : 'Style Only'
                    : promptLang === 'es'
                    ? 'Desde Cero'
                    : 'From Scratch'}
                </button>
                <button
                  onClick={() => setPromptLang((l) => (l === 'es' ? 'en' : 'es'))}
                  className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-cyan-300 hover:bg-white/10"
                >
                  {promptLang === 'es' ? '🇲🇽 ES' : '🇺🇸 EN'}
                </button>
                <button
                  onClick={() => setPromptOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <p className="mb-2 text-[11px] text-slate-400">
              {promptLang === 'en'
                ? promptMode === 'style'
                  ? 'Copy these visual specs to apply this exact look to your current scene:'
                  : 'Copy this full prompt to build the game from scratch:'
                : promptMode === 'style'
                ? 'Copia estas características visuales para aplicarlas a tu escena actual:'
                : 'Copia este prompt completo para crear el juego desde cero:'}
            </p>
            <pre className="panel-scroll whitespace-pre-wrap overflow-auto rounded-xl border border-white/10 bg-slate-950 p-3 font-sans text-xs leading-relaxed text-slate-100">
              {buildAiPrompt(config, promptLang, promptMode)}
            </pre>
            <div className="mt-3 flex justify-end gap-2">
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(buildAiPrompt(config, promptLang, promptMode));
                  showToast('AI Prompt copied!');
                  setPromptOpen(false);
                }}
                className="rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:brightness-110"
              >
                Copy Prompt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shader Export Modal */}
      {exportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
          <div className="flex max-h-[80vh] w-full max-w-xl flex-col rounded-2xl border border-white/15 bg-slate-900 p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-mono-tech text-xs font-bold tracking-wider text-amber-400 uppercase">
                Exported Shader &amp; Engine Config (.json / GLSL)
              </h3>
              <button
                onClick={() => setExportModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <pre className="panel-scroll overflow-auto rounded-xl border border-white/10 bg-slate-950 p-3 font-mono-tech text-[11px] text-emerald-300">
              {exportModal}
            </pre>
            <div className="mt-3 flex justify-end gap-2">
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(exportModal);
                  showToast('Shader JSON copied!');
                  setExportModal(null);
                }}
                className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                Copy to Clipboard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
