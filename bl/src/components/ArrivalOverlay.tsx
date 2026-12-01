import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Compass, EyeOff } from 'lucide-react';
import { HERO_IDENTITY } from '../data/bsdContent';
import { getUiCopy } from '../data/i18n';
import { useJourneyStore } from '../store/useJourneyStore';

export function ArrivalOverlay() {
  const phase = useJourneyStore((s) => s.phase);
  const lang = useJourneyStore((s) => s.lang);
  const isCameraMoving = useJourneyStore((s) => s.isCameraMoving);
  const hudMinimized = useJourneyStore((s) => s.hudMinimized);
  const pinPromptOpen = useJourneyStore((s) => s.pinPromptOpen);
  const asyaMascotHidden = useJourneyStore((s) => s.asyaMascotHidden);
  const loadProgress = useJourneyStore((s) => s.loadProgress);
  const openPinPrompt = useJourneyStore((s) => s.openPinPrompt);
  const setHudMinimized = useJourneyStore((s) => s.setHudMinimized);

  const copy = getUiCopy(lang);
  const showArrivalCard =
    phase === 'arrival' && !isCameraMoving && !hudMinimized && !pinPromptOpen;

  return (
    <AnimatePresence>
      {showArrivalCard && (
        <motion.div
          key="arrival-hud"
          initial={{ opacity: 0, y: 22, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 22, scale: 0.98 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-3 sm:px-5 sm:pb-8 lg:pb-10 ${
            asyaMascotHidden
              ? 'pb-[max(1rem,env(safe-area-inset-bottom))]'
              : 'pb-[calc(env(safe-area-inset-bottom)+5.25rem)] [@media(max-height:520px)]:pb-3'
          }`}
        >
          <div className="bsd-scroll glass-panel pointer-events-auto max-h-[calc(100dvh-6.25rem)] w-full max-w-xl overflow-y-auto rounded-2xl border border-[var(--line)] p-4 sm:max-h-[calc(100dvh-7.5rem)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--fg)]">
              <span className="font-mono-tech text-[var(--accent)]">{HERO_IDENTITY.legacyBrand}</span>
              <div className="flex items-center gap-2.5">
                <span className="hidden min-[380px]:inline">{copy.arrival.stats}</span>
                <button
                  type="button"
                  onClick={() => setHudMinimized(true)}
                  aria-label={copy.topBar.hideCard}
                  title={copy.topBar.hideCard}
                  className="glass-chip inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--line)] px-2.5 text-[11px] font-bold text-[var(--fg)] transition-colors hover:border-[var(--accent)] sm:h-8"
                >
                  <EyeOff className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>{copy.arrival.hide}</span>
                </button>
              </div>
            </div>

            <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[var(--fg)] sm:mt-2 sm:text-4xl">
              {HERO_IDENTITY.brand}
            </h1>
            <p className="mt-1.5 text-xs font-medium leading-relaxed text-[var(--fg)] sm:mt-2 sm:text-base">
              {copy.arrival.welcome}
            </p>

            {/* Loading Progress Indicator */}
            {loadProgress < 100 && (
              <div className="mt-3.5 sm:mt-4">
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--fg)]">
                  <span>{copy.arrival.loading3d}</span>
                  <span className="font-mono-tech tabular-nums">{loadProgress}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--line)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                    style={{ width: `${loadProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2.5 sm:mt-5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <button
                type="button"
                onClick={openPinPrompt}
                disabled={pinPromptOpen || isCameraMoving}
                className="flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--accent)] px-6 text-sm font-bold text-[var(--accent-ink)] shadow-lg transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 sm:w-auto sm:min-w-[170px]"
              >
                <span>{copy.arrival.enterJourney}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--fg)] sm:text-xs">
                <Compass className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span>{copy.arrival.controlsHint}</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
