import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Activity, ArrowDownUp, Maximize2, Minimize2, X } from 'lucide-react';
import { getUiCopy } from '../data/i18n';
import { useJourneyStore, type GraphicsQuality } from '../store/useJourneyStore';

const QUALITY_OPTIONS: Array<{ id: GraphicsQuality; label: string }> = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Med' },
  { id: 'high', label: 'High' },
  { id: 'ultra', label: 'Max Ultra' },
];

export function PerformanceHud() {
  const perfMonitorOpen = useJourneyStore((s) => s.perfMonitorOpen);
  const setPerfMonitorOpen = useJourneyStore((s) => s.setPerfMonitorOpen);
  const graphicsQuality = useJourneyStore((s) => s.graphicsQuality);
  const setGraphicsQuality = useJourneyStore((s) => s.setGraphicsQuality);
  const perfStats = useJourneyStore((s) => s.perfStats);
  const lang = useJourneyStore((s) => s.lang);
  const copy = getUiCopy(lang);

  const [fpsHistory, setFpsHistory] = useState<number[]>(() => Array(16).fill(60));
  const [compact, setCompact] = useState(false);
  const [dockBottom, setDockBottom] = useState(false);

  useEffect(() => {
    if (!perfMonitorOpen) return;
    setFpsHistory((prev) => [...prev.slice(-15), perfStats.fps]);
  }, [perfMonitorOpen, perfStats]);

  const fpsColor =
    perfStats.fps >= 50
      ? 'text-emerald-600 dark:text-emerald-400'
      : perfStats.fps >= 30
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-rose-600 dark:text-rose-400';

  const barTone =
    perfStats.fps >= 50
      ? 'bg-emerald-500 dark:bg-emerald-400'
      : perfStats.fps >= 30
      ? 'bg-amber-500 dark:bg-amber-400'
      : 'bg-rose-500 dark:bg-rose-400';

  const dockClass = dockBottom
    ? 'bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-2.5 sm:left-5 lg:left-6'
    : 'right-2.5 top-[calc(env(safe-area-inset-top)+4.1rem)] sm:right-5 lg:right-6';

  return (
    <AnimatePresence>
      {perfMonitorOpen && (
        <motion.aside
          key="perf-hud"
          initial={{ opacity: 0, y: dockBottom ? 10 : -10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: dockBottom ? 10 : -10, scale: 0.96 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          aria-label="Performance Monitor HUD"
          className={`fixed z-30 rounded-xl border-2 border-[var(--line)] bg-[var(--surface-solid)] text-[var(--fg)] shadow-2xl ${dockClass} ${
            compact
              ? 'w-auto max-w-[calc(100vw-20px)] p-2'
              : 'bsd-scroll max-h-[calc(100dvh-5.5rem)] w-[min(19.5rem,calc(100vw-20px))] overflow-y-auto p-3'
          }`}
        >
          {compact ? (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span className={`font-mono-tech text-sm font-bold tabular-nums ${fpsColor}`}>
                  {perfStats.fps} FPS
                </span>
              </div>
              <div role="group" aria-label="Preset kualitas grafis" className="flex gap-1">
                {QUALITY_OPTIONS.map((opt) => {
                  const active = graphicsQuality === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setGraphicsQuality(opt.id)}
                      className={`h-7 rounded-md px-2 text-[11px] font-bold transition-all ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_0_10px_color-mix(in_srgb,var(--accent)_40%,transparent)]'
                          : 'glass-chip glass-touch border border-[var(--line)] text-[var(--fg)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setCompact(false)}
                aria-label={copy.perfHud.expandMode}
                className="glass-chip glass-touch flex h-7 w-7 items-center justify-center rounded-md border border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)]"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPerfMonitorOpen(false)}
                aria-label={copy.perfHud.closeAria}
                className="glass-chip glass-touch flex h-7 w-7 items-center justify-center rounded-md border border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="flex items-center justify-between gap-1.5 border-b border-[var(--line)] pb-2">
                <div className="flex items-center gap-1.5">
                  <Activity className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span className="font-mono-tech text-[11px] font-bold tracking-wider text-[var(--fg)]">
                    {copy.perfHud.title}
                  </span>
                  <span className="font-mono-tech hidden rounded border border-[var(--line)] bg-[var(--panel)] px-1 py-0.5 text-[9px] font-bold text-[var(--muted)] sm:inline">
                    P
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setDockBottom((v) => !v)}
                    aria-label={dockBottom ? copy.perfHud.moveUp : copy.perfHud.moveDown}
                    title={dockBottom ? copy.perfHud.moveUp : copy.perfHud.moveDown}
                    className="glass-chip glass-touch flex h-7 w-7 items-center justify-center rounded-md border border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)]"
                  >
                    <ArrowDownUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompact(true)}
                    aria-label={copy.perfHud.compactMode}
                    title={copy.perfHud.compactMode}
                    className="glass-chip glass-touch flex h-7 w-7 items-center justify-center rounded-md border border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)]"
                  >
                    <Minimize2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPerfMonitorOpen(false)}
                    aria-label={copy.perfHud.closeAria}
                    className="glass-chip glass-touch flex h-7 w-7 items-center justify-center rounded-md border border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Primary FPS + Frame Time */}
              <div className="mt-2.5 flex items-end justify-between gap-2">
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span
                      className={`font-mono-tech text-2xl font-bold tabular-nums leading-none ${fpsColor}`}
                    >
                      {perfStats.fps}
                    </span>
                    <span className="font-mono-tech text-[10px] font-semibold text-[var(--muted)]">
                      FPS
                    </span>
                  </div>
                  <p className="font-mono-tech mt-0.5 text-[10px] font-medium tabular-nums text-[var(--muted)]">
                    {perfStats.frameMs.toFixed(1)} {copy.perfHud.frameUnit}
                  </p>
                </div>

                {/* 16-bar Sparkline */}
                <div
                  aria-hidden="true"
                  className="flex h-9 w-24 items-end justify-end gap-[2px] rounded-md border border-[var(--line)] bg-[var(--panel)] p-1"
                >
                  {fpsHistory.map((val, idx) => {
                    const hPct = Math.max(12, Math.min(100, Math.round((val / 60) * 100)));
                    return (
                      <span
                        key={idx}
                        className={`w-1 rounded-t-sm ${barTone}`}
                        style={{ height: `${hPct}%`, opacity: 0.45 + (idx / 16) * 0.55 }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* WebGL Telemetry Grid */}
              <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                <div className="rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 py-1.5">
                  <p className="font-mono-tech text-[9px] font-bold uppercase text-[var(--muted)]">
                    {copy.perfHud.drawCalls}
                  </p>
                  <p className="font-mono-tech text-xs font-bold tabular-nums text-[var(--fg)]">
                    {perfStats.drawCalls.toLocaleString('en-US')}
                  </p>
                </div>
                <div className="rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 py-1.5">
                  <p className="font-mono-tech text-[9px] font-bold uppercase text-[var(--muted)]">
                    {copy.perfHud.triangles}
                  </p>
                  <p className="font-mono-tech text-xs font-bold tabular-nums text-[var(--fg)]">
                    {perfStats.triangles >= 1000
                      ? `${(perfStats.triangles / 1000).toFixed(1)}k`
                      : perfStats.triangles}
                  </p>
                </div>
              </div>

              <div className="font-mono-tech mt-1.5 flex items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 py-1 text-[10px] font-semibold text-[var(--fg)]">
                <span className="text-[var(--muted)]">{copy.perfHud.renderer}</span>
                <span className="tabular-nums">
                  {perfStats.gpuMode} · DPR {perfStats.dpr}x
                </span>
              </div>

              <div className="font-mono-tech mt-1.5 rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 py-1.5 text-[10px] font-semibold text-[var(--fg)]">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--muted)]">{copy.perfHud.syncLabel}</span>
                  <span className="tabular-nums uppercase">
                    {perfStats.deviceClass ?? 'desktop'} ·{' '}
                    {perfStats.signalTier === 'constrained'
                      ? copy.perfHud.signalConstrained
                      : perfStats.signalTier === 'moderate'
                      ? copy.perfHud.signalModerate
                      : copy.perfHud.signalFast}{' '}
                    ({perfStats.effectiveType ?? '4g'})
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[var(--muted)]">
                  <span>{copy.perfHud.fovLabel}</span>
                  <span className="tabular-nums text-[var(--fg)]">
                    {(perfStats.syncedFov ?? 54).toFixed(1)}° ·{' '}
                    {Math.round((perfStats.adaptiveScale ?? 1) * 100)}%
                  </span>
                </div>
              </div>

              {perfStats.modalThrottled && (
                <p className="mt-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                  {copy.perfHud.modalThrottled}
                </p>
              )}

              {perfStats.ramSafeGuard && (
                <p className="mt-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                  {copy.perfHud.ramGuardNote}
                </p>
              )}

              {/* 1-Tap Graphics Resolution & Optimization Presets */}
              <div className="mt-2.5">
                <p className="font-mono-tech mb-1 text-[9px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  {copy.perfHud.resolutionLabel}
                </p>
                <div
                  role="group"
                  aria-label={copy.perfHud.resolutionLabel}
                  className="grid grid-cols-2 gap-1 sm:grid-cols-4"
                >
                  {QUALITY_OPTIONS.map((opt) => {
                    const active = graphicsQuality === opt.id;
                    const presetCopy = copy.perfHud.presets[opt.id];
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        title={presetCopy.hint}
                        onClick={() => setGraphicsQuality(opt.id)}
                        className={`h-8 rounded-md px-1.5 text-[10px] font-bold whitespace-nowrap transition-all ${
                          active
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_0_10px_color-mix(in_srgb,var(--accent)_40%,transparent)]'
                            : 'glass-chip glass-touch border border-[var(--line)] text-[var(--fg)]'
                        }`}
                      >
                        {presetCopy.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
