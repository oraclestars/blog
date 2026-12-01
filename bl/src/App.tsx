import { lazy, Suspense, useEffect } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopBar } from './components/TopBar';
import { ArrivalOverlay } from './components/ArrivalOverlay';
import { LobbyHomePanel } from './components/LobbyHomePanel';
import { ToolsZone } from './components/ToolsZone';
import { ProjectsZone } from './components/ProjectsZone';
import { MoreZone } from './components/MoreZone';
import { ToolDetailModal } from './components/ToolDetailModal';
import { PinGateModal } from './components/PinGateModal';
import { AsyaRobotCompanion } from './components/AsyaRobotCompanion';
import { FloorPlanHud } from './components/FloorPlanHud';
import { PerformanceHud } from './components/PerformanceHud';
import { GuidedTourHud } from './components/GuidedTourHud';
import { TouchMovePad } from './components/TouchMovePad';
import { LobbySwipeDeck, ViewSwipeStrip } from './components/SwipeNavigator';
import { ArrowRight, Plus, RotateCcw, UserCheck, Video, X } from 'lucide-react';
import { getUiCopy, type NpcRoleId } from './data/i18n';
import { useJourneyStore } from './store/useJourneyStore';
import { soundEngine } from './utils/sound';

const AUTOSCENE_NPC_LIST: readonly NpcRoleId[] = [
  'tools-staff',
  'operator-f1',
  'more-author',
  'project-engineer',
  'operator-m1',
  'operator-m2',
  'operator-f2',
  'main-staff',
  'guest-left',
  'guest-right',
  'coffee-barista',
];

const WorldCanvas = lazy(() => import('./scene/WorldCanvas'));

function SceneFallbackLoader() {
  const lang = useJourneyStore((s) => s.lang);
  const copy = getUiCopy(lang);
  return (
    <div className="fixed inset-0 z-0 flex items-center justify-center bg-[var(--bg)] text-[var(--muted)]">
      <p className="font-mono-tech text-xs">{copy.app.sceneLoading}</p>
    </div>
  );
}

export default function App() {
  const lang = useJourneyStore((s) => s.lang);
  const phase = useJourneyStore((s) => s.phase);
  const activeZone = useJourneyStore((s) => s.activeZone);
  const isCameraMoving = useJourneyStore((s) => s.isCameraMoving);
  const hudMinimized = useJourneyStore((s) => s.hudMinimized);
  const pinPromptOpen = useJourneyStore((s) => s.pinPromptOpen);
  const toastMessage = useJourneyStore((s) => s.toastMessage);
  const activeNpcNotif = useJourneyStore((s) => s.activeNpcNotif);
  const followNpcId = useJourneyStore((s) => s.followNpcId);
  const followSceneMode = useJourneyStore((s) => s.followSceneMode);
  const tourActive = useJourneyStore((s) => s.tourActive);
  const setHudMinimized = useJourneyStore((s) => s.setHudMinimized);
  const togglePerfMonitor = useJourneyStore((s) => s.togglePerfMonitor);
  const toggleFloorPlan = useJourneyStore((s) => s.toggleFloorPlan);
  const dismissNpcNotif = useJourneyStore((s) => s.dismissNpcNotif);
  const openPinPrompt = useJourneyStore((s) => s.openPinPrompt);
  const navigateZone = useJourneyStore((s) => s.navigateZone);
  const setFollowNpc = useJourneyStore((s) => s.setFollowNpc);
  const setFollowSceneMode = useJourneyStore((s) => s.setFollowSceneMode);
  const resetCamera = useJourneyStore((s) => s.resetCamera);
  const startGuidedTour = useJourneyStore((s) => s.startGuidedTour);
  const stopGuidedTour = useJourneyStore((s) => s.stopGuidedTour);

  const copy = getUiCopy(lang);

  // Global tactile click feedback (skip elements marked with data-sfx to prevent duplicate audio)
  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      soundEngine.unlock();
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const interactive = target.closest('a[href], button, label, [role="button"]');
      if (
        interactive &&
        !(interactive as HTMLButtonElement).disabled &&
        !target.closest('[data-sfx]')
      ) {
        soundEngine.play('tap');
      }
    }
    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  // Keyboard shortcuts: 'H' toggles HUD panels, 'P' toggles Performance HUD
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const st = useJourneyStore.getState();
      if (st.pinPromptOpen) return;
      if (
        (e.key === 'h' || e.key === 'H') &&
        !st.isCameraMoving &&
        (st.phase === 'lobby' || st.phase === 'arrival')
      ) {
        setHudMinimized(!st.hudMinimized);
      } else if (e.key === 'p' || e.key === 'P') {
        togglePerfMonitor();
      } else if (e.key === 'm' || e.key === 'M') {
        toggleFloorPlan();
      } else if (
        (e.key === 't' || e.key === 'T') &&
        st.phase === 'lobby' &&
        !st.isCameraMoving
      ) {
        if (st.tourActive) stopGuidedTour(false);
        else startGuidedTour();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setHudMinimized, togglePerfMonitor, toggleFloorPlan, startGuidedTour, stopGuidedTour]);

  const handleNpcAction = (npcId: NpcRoleId) => {
    dismissNpcNotif();
    switch (npcId) {
      case 'outdoor-security':
        openPinPrompt();
        break;
      case 'main-staff':
      case 'tools-staff':
      case 'operator-f1':
      case 'staff-dev-1':
      case 'staff-dev-2':
      case 'staff-dev-3':
      case 'staff-dev-4':
      case 'staff-dev-5':
        navigateZone('tools');
        break;
      case 'project-engineer':
      case 'operator-m2':
        navigateZone('projects');
        break;
      case 'more-author':
      case 'staff-more-1':
      case 'staff-more-2':
      case 'staff-more-3':
        navigateZone('more', 'docs');
        break;
      case 'operator-m1':
        navigateZone('more', 'security');
        break;
      case 'operator-f2':
      case 'guest-right':
      case 'coffee-barista':
        navigateZone('home');
        break;
      case 'guest-left':
        navigateZone('tools');
        break;
    }
  };

  const showLobbyPanel = phase === 'lobby' && !isCameraMoving && !hudMinimized;
  const showCompactSwipeStrip =
    phase === 'lobby' && !isCameraMoving && hudMinimized && !pinPromptOpen && !tourActive;
  const showFollowNpcHud =
    phase === 'lobby' && Boolean(followNpcId) && !pinPromptOpen && !tourActive;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative h-[100dvh] w-screen overflow-hidden bg-[var(--bg)] text-[var(--fg)]">
        {/* Continuous Interactive 3D World */}
        <ErrorBoundary>
          <Suspense fallback={<SceneFallbackLoader />}>
            <WorldCanvas />
          </Suspense>
        </ErrorBoundary>

        {/* Top Navigation Bar */}
        <TopBar />

        {/* Scene 01 Arrival Card (hidden during approaching/exiting camera travel) */}
        <ArrivalOverlay />

        {/* Scene 03 & 04: Lobby Views wrapped in Swipe-to-Navigate Deck (Home <-> Tools <-> Projects) */}
        <LobbySwipeDeck>
          <AnimatePresence mode="wait">
            {showLobbyPanel && activeZone === 'home' && <LobbyHomePanel key="zone-home" />}
            {showLobbyPanel && activeZone === 'tools' && <ToolsZone key="zone-tools" />}
            {showLobbyPanel && activeZone === 'projects' && <ProjectsZone key="zone-projects" />}
            {showLobbyPanel && activeZone === 'more' && <MoreZone key="zone-more" />}
          </AnimatePresence>
        </LobbySwipeDeck>

        {/* Unified Bottom-Center Stack: ViewSwipeStrip (MAIN / TOOLS / PROJECTS) above AutoScene Follow NPC Controller HUD */}
        {(showCompactSwipeStrip || showFollowNpcHud) && (
          <div className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex flex-col items-center gap-2 px-3 sm:bottom-4 sm:px-4">
            <AnimatePresence>
              {showCompactSwipeStrip && (
                <motion.div
                  key="compact-swipe-strip"
                  initial={{ opacity: 0, y: 12, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 12, scale: 0.96 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-auto shadow-xl"
                >
                  <ViewSwipeStrip compact />
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {showFollowNpcHud && followNpcId && (
                <motion.div
                  key="autoscene-follow-hud"
                  initial={{ opacity: 0, y: 12, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 12, scale: 0.96 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-[var(--accent)] bg-[var(--surface-solid)]/95 px-2.5 py-1.5 text-xs text-[var(--fg)] shadow-2xl backdrop-blur-md"
                >
                  <span className="flex items-center gap-1 whitespace-nowrap font-mono-tech text-[11px] font-bold uppercase text-[var(--accent)]">
                    <Video className="h-3.5 w-3.5 shrink-0" />
                    <span className="hidden sm:inline">{copy.toolsZone.followingLabel}:</span>
                  </span>
                  <div
                    role="group"
                    aria-label="Follow Scene Mode"
                    className="flex items-center rounded-lg border border-[var(--line)] bg-[var(--panel)] p-0.5"
                  >
                    <button
                      type="button"
                      aria-pressed={followSceneMode === 'auto'}
                      onClick={() => setFollowSceneMode('auto', true)}
                      className={`h-7 whitespace-nowrap rounded-md px-2 text-[10px] font-bold transition-all ${
                        followSceneMode === 'auto'
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                          : 'text-[var(--muted)] hover:text-[var(--fg)]'
                      }`}
                    >
                      {copy.followModes.autoScene}
                    </button>
                    <button
                      type="button"
                      aria-pressed={followSceneMode === 'manual'}
                      onClick={() => setFollowSceneMode('manual', true)}
                      className={`h-7 whitespace-nowrap rounded-md px-2 text-[10px] font-bold transition-all ${
                        followSceneMode === 'manual'
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                          : 'text-[var(--muted)] hover:text-[var(--fg)]'
                      }`}
                    >
                      {copy.followModes.manualScene}
                    </button>
                  </div>
                  <label htmlFor="hud-follow-npc-select" className="sr-only">
                    {copy.toolsZone.followSelectLabel}
                  </label>
                  <select
                    id="hud-follow-npc-select"
                    value={followNpcId}
                    onChange={(e) => setFollowNpc(e.target.value as NpcRoleId)}
                    className="h-8 max-w-[8.5rem] rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 text-xs font-semibold text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none sm:max-w-[13rem]"
                  >
                    {AUTOSCENE_NPC_LIST.map((id) => (
                      <option key={id} value={id} className="bg-[var(--surface-solid)] text-[var(--fg)]">
                        {copy.npcs[id]?.personaTag ?? id}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const idx = AUTOSCENE_NPC_LIST.indexOf(followNpcId);
                      const nextNpc = AUTOSCENE_NPC_LIST[(idx + 1) % AUTOSCENE_NPC_LIST.length];
                      setFollowNpc(nextNpc);
                    }}
                    className="flex h-8 items-center gap-1 whitespace-nowrap rounded-lg bg-[var(--accent)] px-2.5 text-xs font-bold text-[var(--accent-ink)]"
                  >
                    <Plus className="h-3.5 w-3.5 shrink-0" />
                    <span>{copy.toolsZone.followNpcBtn}</span>
                  </button>
                  {followSceneMode === 'manual' && (
                    <button
                      type="button"
                      onClick={resetCamera}
                      title={copy.followModes.resetViewShort}
                      aria-label={copy.followModes.resetViewShort}
                      className="glass-chip glass-touch flex h-8 items-center gap-1 whitespace-nowrap rounded-lg border border-[var(--line)] px-2 text-[11px] font-semibold text-[var(--fg)] hover:border-[var(--accent)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-[var(--accent)]" />
                      <span className="hidden md:inline">{copy.followModes.resetViewShort}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setFollowNpc(null);
                      setHudMinimized(false);
                    }}
                    aria-label={copy.toolsZone.followCloseAria}
                    className="glass-chip glass-touch flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--fg)] hover:border-rose-500 hover:text-rose-500"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Interactive Roblox NPC Dialogue Banner */}
        <AnimatePresence>
          {activeNpcNotif && (
            <motion.div
              key={activeNpcNotif.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              role="dialog"
              aria-label={activeNpcNotif.personaTag}
              className={`pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3 ${
                showFollowNpcHud
                  ? 'bottom-[max(8.5rem,calc(env(safe-area-inset-bottom)+7.5rem))] sm:bottom-28'
                  : 'bottom-[max(4.5rem,calc(env(safe-area-inset-bottom)+3.75rem))] sm:bottom-20'
              }`}
            >
              <div className="pointer-events-auto w-full max-w-md rounded-2xl border-2 border-[var(--accent)] bg-[var(--surface-solid)]/95 p-3.5 text-[var(--fg)] shadow-2xl backdrop-blur-md">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-ink)]">
                      <UserCheck className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-[var(--accent)]/15 px-1.5 py-0.5 font-mono-tech text-[11px] font-bold uppercase text-[var(--accent)]">
                          {activeNpcNotif.jobLabel}
                        </span>
                        <span className="truncate text-xs font-bold text-[var(--fg)]">
                          {activeNpcNotif.personaTag}
                        </span>
                      </div>
                      <p className="font-mono-tech truncate text-[10px] font-semibold text-[var(--muted)]">
                        {activeNpcNotif.zoneTag}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={dismissNpcNotif}
                    aria-label="Close NPC dialog"
                    className="glass-chip glass-touch flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <p className="mt-2 text-xs font-medium leading-relaxed text-[var(--fg)]">
                  {activeNpcNotif.greeting}
                </p>

                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleNpcAction(activeNpcNotif.npcId)}
                    className="flex h-9 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 text-xs font-bold text-[var(--accent-ink)] transition-transform hover:-translate-y-0.5"
                  >
                    <span>{activeNpcNotif.actionLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Real-time 2D Spatial Floor Plan Map HUD (Shortcut: M) */}
        <FloorPlanHud />

        {/* Real-time WebGL Performance Monitor HUD (Shortcut: P) */}
        <PerformanceHud />

        {/* Guided Auto-Tour Architecture Bar (Shortcut: T) */}
        <GuidedTourHud />

        {/* Smooth 60 FPS Touch & Keyboard Movement D-Pad */}
        <TouchMovePad />

        {/* Interactive AsyaAI Robot Mascot + Dynamic Command Notifications */}
        <AsyaRobotCompanion />

        {/* 4-Digit Entry PIN Gate Modal (8888) */}
        <PinGateModal />

        {/* Tool Detail & SVG Preview Modal */}
        <ToolDetailModal />

        {/* Toast Notification */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              key="bsd-toast"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              role="status"
              aria-live="polite"
              className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex justify-center px-4 sm:bottom-5"
            >
              <div className="rounded-xl border border-[var(--line)] bg-[var(--fg)] px-4 py-2 text-xs font-semibold text-[var(--bg)] shadow-xl">
                {toastMessage}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
