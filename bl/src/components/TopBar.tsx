import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Activity,
  ArrowLeft,
  Compass,
  Eye,
  EyeOff,
  Gamepad2,
  Languages,
  LogOut,
  Map as MapIcon,
  Menu,
  Palette,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getUiCopy, type LangPreference } from '../data/i18n';
import { useJourneyStore, type LobbyZone } from '../store/useJourneyStore';
import { ThemeDrawer } from './ThemeDrawer';

const NAV_ITEMS: Array<{ id: LobbyZone; label: string }> = [
  { id: 'home', label: 'MAIN' },
  { id: 'tools', label: 'TOOLS' },
  { id: 'projects', label: 'PROJECTS' },
  { id: 'more', label: 'MORE' },
];

const LANG_OPTIONS: Array<{ id: LangPreference; short: string; label: string }> = [
  { id: 'auto', short: 'AUTO', label: 'Auto Detect' },
  { id: 'id', short: 'ID', label: 'Indonesia' },
  { id: 'en', short: 'EN', label: 'English' },
  { id: 'zh', short: '中文', label: '中文' },
];

export function TopBar() {
  const phase = useJourneyStore((s) => s.phase);
  const activeZone = useJourneyStore((s) => s.activeZone);
  const isCameraMoving = useJourneyStore((s) => s.isCameraMoving);
  const history = useJourneyStore((s) => s.history);
  const soundEnabled = useJourneyStore((s) => s.soundEnabled);
  const hudMinimized = useJourneyStore((s) => s.hudMinimized);
  const cameraHasOffset = useJourneyStore((s) => s.cameraHasOffset);
  const perfMonitorOpen = useJourneyStore((s) => s.perfMonitorOpen);
  const floorPlanOpen = useJourneyStore((s) => s.floorPlanOpen);
  const tourActive = useJourneyStore((s) => s.tourActive);
  const touchPadOpen = useJourneyStore((s) => s.touchPadOpen);
  const lang = useJourneyStore((s) => s.lang);
  const langPreference = useJourneyStore((s) => s.langPreference);
  const setLangPreference = useJourneyStore((s) => s.setLangPreference);
  const navigateZone = useJourneyStore((s) => s.navigateZone);
  const exitBuilding = useJourneyStore((s) => s.exitBuilding);
  const goBack = useJourneyStore((s) => s.goBack);
  const toggleSound = useJourneyStore((s) => s.toggleSound);
  const setHudMinimized = useJourneyStore((s) => s.setHudMinimized);
  const resetCamera = useJourneyStore((s) => s.resetCamera);
  const togglePerfMonitor = useJourneyStore((s) => s.togglePerfMonitor);
  const setPerfMonitorOpen = useJourneyStore((s) => s.setPerfMonitorOpen);
  const toggleFloorPlan = useJourneyStore((s) => s.toggleFloorPlan);
  const startGuidedTour = useJourneyStore((s) => s.startGuidedTour);
  const stopGuidedTour = useJourneyStore((s) => s.stopGuidedTour);
  const toggleTouchPad = useJourneyStore((s) => s.toggleTouchPad);

  const [themeOpen, setThemeOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const copy = getUiCopy(lang);
  const inLobby = phase === 'lobby';
  const canGoBack = inLobby && (history.length > 0 || activeZone !== 'home');

  return (
    <>
      <header className="glass-panel fixed inset-x-0 top-0 z-40 border-b border-[var(--line)] px-2.5 pt-[env(safe-area-inset-top)] sm:px-5 lg:px-6">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-1.5 sm:gap-3">
          {/* Left: Brand + optional Back button */}
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            {canGoBack && (
              <button
                type="button"
                onClick={goBack}
                aria-label={copy.nav.backAria}
                className="glass-chip glass-touch flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--line)] text-[var(--fg)] sm:h-10 sm:w-10"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (inLobby) navigateZone('home');
              }}
              className="flex items-center gap-2 whitespace-nowrap text-left font-display text-base font-bold tracking-tight text-[var(--fg)] sm:text-xl"
            >
              <svg
                viewBox="0 0 28 28"
                aria-hidden="true"
                className="h-6 w-6 shrink-0 sm:h-7 sm:w-7"
                fill="none"
              >
                <rect
                  x="2"
                  y="3"
                  width="24"
                  height="17"
                  rx="3"
                  fill="var(--screen)"
                  stroke="var(--accent)"
                  strokeWidth="2"
                />
                <rect x="5.5" y="7" width="9" height="2" rx="1" fill="var(--accent)" />
                <rect x="5.5" y="10.8" width="14" height="1.8" rx="0.9" fill="var(--accent2)" />
                <rect x="5.5" y="14.2" width="10" height="1.8" rx="0.9" fill="#e2e8f0" fillOpacity="0.85" />
                <path d="M12 20V23.5H16V20" fill="var(--accent)" />
                <rect x="8" y="23.5" width="12" height="2" rx="1" fill="var(--accent)" />
              </svg>
              <span>BSDblog</span>
            </button>
          </div>

          {/* Center: Tablet & PC Lobby Navigation (MAIN, TOOLS, PROJECTS, MORE, EXIT) */}
          {inLobby && (
            <nav
              aria-label="Navigasi Lobi Utama"
              className="glass-chip hidden items-center gap-1 rounded-xl border border-[var(--line)] p-1 md:flex"
            >
              {NAV_ITEMS.map((item) => {
                const active = activeZone === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateZone(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-semibold tracking-wider transition-all lg:px-3.5 lg:text-xs ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_0_12px_color-mix(in_srgb,var(--accent)_45%,transparent)]'
                        : 'glass-touch text-[var(--fg)]/85 hover:text-[var(--fg)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}

              <span className="mx-0.5 h-4 w-px bg-[var(--line)]" aria-hidden="true" />

              <button
                type="button"
                onClick={exitBuilding}
                aria-label={copy.nav.exitBuilding}
                className="glass-touch flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-[var(--fg)] lg:px-3.5 lg:text-xs"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{copy.nav.exit}</span>
              </button>
            </nav>
          )}

          {/* Right: Reset Camera, Show/Hide Panel, Sound, Theme, Unified Hamburger Menu (PC/Tab/HP) */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5 lg:gap-2">
            {cameraHasOffset && !isCameraMoving && (
              <button
                type="button"
                onClick={resetCamera}
                aria-label={copy.topBar.resetCamera}
                title={copy.topBar.resetCamera}
                className="glass-chip glass-touch flex h-9 w-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--line)] text-xs font-medium text-[var(--fg)] sm:h-10 sm:w-auto sm:px-2.5 xl:px-3"
              >
                <RotateCcw className="h-4 w-4 text-[var(--accent)]" />
                <span className="hidden xl:inline">{copy.topBar.resetCamera}</span>
              </button>
            )}

            {(inLobby || phase === 'arrival') && !isCameraMoving && (
              <button
                type="button"
                onClick={() => setHudMinimized(!hudMinimized)}
                aria-label={
                  hudMinimized
                    ? copy.topBar.showPanel
                    : phase === 'arrival'
                    ? copy.topBar.hideCard
                    : copy.topBar.inspect3d
                }
                title={
                  hudMinimized
                    ? copy.topBar.showPanel
                    : phase === 'arrival'
                    ? copy.topBar.hideCard
                    : copy.topBar.inspect3d
                }
                className="glass-chip glass-touch flex h-9 w-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--line)] text-xs font-medium text-[var(--fg)] sm:h-10 sm:w-auto sm:px-2.5 lg:px-3"
              >
                {hudMinimized ? (
                  <Eye className="h-4 w-4 text-[var(--accent)]" />
                ) : (
                  <EyeOff className="h-4 w-4" />
                )}
                <span className="hidden lg:inline">
                  {hudMinimized
                    ? copy.topBar.showPanel
                    : phase === 'arrival'
                    ? copy.topBar.hideCard
                    : copy.topBar.inspect3d}
                </span>
              </button>
            )}

            <button
              type="button"
              data-sfx="toggle"
              onClick={toggleSound}
              aria-label={soundEnabled ? copy.topBar.soundOff : copy.topBar.soundOn}
              aria-pressed={soundEnabled}
              className="glass-chip glass-touch flex h-9 w-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--line)] text-xs font-medium text-[var(--fg)] sm:h-10 sm:w-auto sm:px-2.5 lg:px-3"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-[var(--accent)]" />
              ) : (
                <VolumeX className="h-4 w-4 text-[var(--muted)]" />
              )}
              <span className="hidden xl:inline">
                {soundEnabled ? copy.topBar.soundOn : copy.topBar.soundOff}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setThemeOpen((v) => {
                  const next = !v;
                  if (next && typeof window !== 'undefined' && window.innerWidth < 768) {
                    setPerfMonitorOpen(false);
                  }
                  return next;
                });
                setMobileMenuOpen(false);
              }}
              aria-expanded={themeOpen}
              aria-label={copy.themeDrawer.title}
              className="glass-chip glass-touch flex h-9 w-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--line)] text-xs font-medium text-[var(--fg)] sm:h-10 sm:w-auto sm:px-2.5 lg:px-3"
            >
              <Palette className="h-4 w-4 text-[var(--accent)]" />
              <span className="hidden lg:inline">{copy.topBar.theme}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen((v) => !v);
                setThemeOpen(false);
              }}
              aria-expanded={mobileMenuOpen}
              aria-label={copy.nav.mobileNavAria}
              title={`${copy.nav.mobileNavAria} · ${copy.nav.language}`}
              className={`glass-chip glass-touch flex h-9 w-9 items-center justify-center rounded-xl border sm:h-10 sm:w-10 ${
                mobileMenuOpen
                  ? 'border-[var(--accent)] text-[var(--accent)]'
                  : 'border-[var(--line)] text-[var(--fg)]'
              }`}
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Compact Floating 3-Line Hamburger Menu (only wraps menu functions, never stretches full header) */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            aria-label={copy.nav.mobileNavAria}
            className="bsd-scroll glass-panel fixed right-2.5 top-[calc(env(safe-area-inset-top)+4rem)] z-40 max-h-[calc(100dvh-5rem)] w-[min(20.5rem,calc(100vw-20px))] overflow-y-auto rounded-2xl border border-[var(--line)] p-3 shadow-2xl sm:right-5 lg:right-6"
          >
            <div className="grid grid-cols-2 gap-2">
              {inLobby &&
                NAV_ITEMS.map((item) => {
                  const active = activeZone === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        navigateZone(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`h-10 rounded-xl text-xs font-semibold tracking-wider transition-all ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_0_14px_color-mix(in_srgb,var(--accent)_45%,transparent)]'
                          : 'glass-chip glass-touch border border-[var(--line)] text-[var(--fg)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              <button
                type="button"
                onClick={() => {
                  if (!perfMonitorOpen && typeof window !== 'undefined' && window.innerWidth < 768) {
                    setThemeOpen(false);
                  }
                  togglePerfMonitor();
                  setMobileMenuOpen(false);
                }}
                aria-pressed={perfMonitorOpen}
                className={`glass-chip glass-touch col-span-1 flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-2 text-xs font-semibold ${
                  perfMonitorOpen
                    ? 'border-[var(--accent)] text-[var(--accent)]'
                    : 'border-[var(--line)] text-[var(--fg)]'
                }`}
              >
                <Activity className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span className="truncate">{copy.topBar.perfMonitor}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleFloorPlan();
                  setMobileMenuOpen(false);
                }}
                aria-pressed={floorPlanOpen}
                aria-label={copy.floorPlan.title}
                className={`glass-chip glass-touch col-span-1 flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-2 text-xs font-semibold ${
                  floorPlanOpen
                    ? 'border-[var(--accent)] text-[var(--accent)]'
                    : 'border-[var(--line)] text-[var(--fg)]'
                }`}
              >
                <MapIcon className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span className="truncate">{copy.floorPlan.buttonLabel}</span>
              </button>
              {inLobby && (
                <button
                  type="button"
                  onClick={() => {
                    if (tourActive) stopGuidedTour(false);
                    else startGuidedTour();
                    setMobileMenuOpen(false);
                  }}
                  aria-pressed={tourActive}
                  className={`glass-chip glass-touch col-span-1 flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-2 text-xs font-semibold ${
                    tourActive
                      ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]'
                      : 'border-[var(--line)] text-[var(--fg)]'
                  }`}
                >
                  <Compass className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <span className="truncate">{copy.tour.startBtn}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  toggleTouchPad();
                  setMobileMenuOpen(false);
                }}
                aria-pressed={touchPadOpen}
                className={`glass-chip glass-touch ${inLobby ? 'col-span-1' : 'col-span-2'} flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-2 text-xs font-semibold ${
                  touchPadOpen
                    ? 'border-[var(--accent)] text-[var(--accent)]'
                    : 'border-[var(--line)] text-[var(--fg)]'
                }`}
              >
                <Gamepad2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span className="truncate">{copy.followModes.moveToggleBtn}</span>
              </button>
              <div className="glass-chip col-span-2 rounded-xl border border-[var(--line)] p-2">
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-[var(--muted)]">
                  <span className="flex items-center gap-1.5 text-[var(--fg)]">
                    <Languages className="h-3.5 w-3.5 text-[var(--accent)]" />
                    {copy.nav.language}
                  </span>
                  <span className="font-mono-tech text-[var(--accent)]">
                    {langPreference === 'auto' ? `${copy.autoLabel} (${copy.langShort})` : copy.langName}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {LANG_OPTIONS.map((opt) => {
                    const active = langPreference === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setLangPreference(opt.id, true)}
                        className={`h-9 rounded-lg text-[11px] font-bold transition-all ${
                          active
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_0_12px_color-mix(in_srgb,var(--accent)_45%,transparent)]'
                            : 'glass-chip glass-touch border border-[var(--line)] text-[var(--fg)]'
                        }`}
                      >
                        {opt.short}
                      </button>
                    );
                  })}
                </div>
              </div>
              {inLobby && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    exitBuilding();
                  }}
                  className="glass-chip glass-touch col-span-2 flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--accent)]/60 text-xs font-semibold tracking-wider text-[var(--fg)]"
                >
                  <LogOut className="h-4 w-4 text-[var(--accent)]" />
                  <span>{copy.nav.exitBuilding}</span>
                </button>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      <ThemeDrawer open={themeOpen} onClose={() => setThemeOpen(false)} />
    </>
  );
}
