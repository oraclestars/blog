import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Compass, Pause, Play, X } from 'lucide-react';
import { GUIDED_TOUR_STOPS } from '../data/tourStops';
import { getUiCopy } from '../data/i18n';
import { useJourneyStore } from '../store/useJourneyStore';

export function GuidedTourHud() {
  const tourActive = useJourneyStore((s) => s.tourActive);
  const tourPaused = useJourneyStore((s) => s.tourPaused);
  const tourStepIndex = useJourneyStore((s) => s.tourStepIndex);
  const pinPromptOpen = useJourneyStore((s) => s.pinPromptOpen);
  const selectedToolId = useJourneyStore((s) => s.selectedToolId);
  const selectedArticleSlug = useJourneyStore((s) => s.selectedArticleSlug);
  const lang = useJourneyStore((s) => s.lang);

  const toggleTourPause = useJourneyStore((s) => s.toggleTourPause);
  const nextTourStep = useJourneyStore((s) => s.nextTourStep);
  const prevTourStep = useJourneyStore((s) => s.prevTourStep);
  const setTourStep = useJourneyStore((s) => s.setTourStep);
  const stopGuidedTour = useJourneyStore((s) => s.stopGuidedTour);

  const copy = getUiCopy(lang);
  const stop = GUIDED_TOUR_STOPS[tourStepIndex] ?? GUIDED_TOUR_STOPS[0];
  const visible = tourActive && !pinPromptOpen && !selectedToolId && !selectedArticleSlug;

  return (
    <AnimatePresence>
      {visible && stop && (
        <motion.aside
          key="guided-tour-hud"
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.96 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          aria-label={copy.tour.activeTag}
          className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-2.5 sm:bottom-5 sm:px-4"
        >
          <div className="pointer-events-auto w-full max-w-xl rounded-2xl border-2 border-[var(--accent)] bg-[var(--surface-solid)]/95 p-3 text-[var(--fg)] shadow-2xl sm:p-3.5">
            {/* Step progress segments (13 stops: Floor 1 -> Floor 2) */}
            <div className="mb-2 flex items-center gap-1" role="tablist" aria-label={copy.tour.activeTag}>
              {GUIDED_TOUR_STOPS.map((item, idx) => {
                const active = idx === tourStepIndex;
                const passed = idx < tourStepIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={item.title[lang]}
                    title={`${idx + 1}. ${item.title[lang]}`}
                    onClick={() => setTourStep(idx)}
                    className={`h-2 min-w-0 flex-1 rounded-sm transition-all ${
                      active
                        ? 'bg-[var(--accent)] shadow-[0_0_8px_color-mix(in_srgb,var(--accent)_55%,transparent)]'
                        : passed
                        ? 'bg-[var(--accent)]/45 hover:bg-[var(--accent)]/70'
                        : 'bg-[var(--line)] hover:bg-[var(--muted)]/50'
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-md bg-[var(--accent)]/15 px-1.5 py-0.5 font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
                    <Compass className="h-3 w-3 shrink-0" />
                    <span>{copy.tour.activeTag}</span>
                  </span>
                  <span className="font-mono-tech text-[10px] font-bold tabular-nums text-[var(--muted)]">
                    {tourStepIndex + 1} / {GUIDED_TOUR_STOPS.length}
                  </span>
                  <span className="font-mono-tech text-[10px] font-semibold text-[var(--accent2)]">
                    · {stop.floorLabel[lang]}
                  </span>
                </div>
                <h3 className="mt-1 truncate font-display text-sm font-bold text-[var(--fg)] sm:text-base">
                  {stop.title[lang]}
                </h3>
                <p className="mt-0.5 line-clamp-2 text-[11px] font-medium leading-snug text-[var(--muted)] sm:text-xs">
                  {stop.caption[lang]}
                </p>
              </div>

              <div className="flex shrink-0 items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={prevTourStep}
                  aria-label={copy.tour.prevBtn}
                  title={copy.tour.prevBtn}
                  className="glass-chip glass-touch flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line)] text-[var(--fg)] hover:border-[var(--accent)] sm:h-9 sm:w-9"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={toggleTourPause}
                  aria-pressed={tourPaused}
                  className="flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--accent)] px-3 text-xs font-bold text-[var(--accent-ink)] shadow-sm transition-transform active:scale-95 sm:h-9"
                >
                  {tourPaused ? (
                    <>
                      <Play className="h-3.5 w-3.5 shrink-0" />
                      <span>{copy.tour.resumeBtn}</span>
                    </>
                  ) : (
                    <>
                      <Pause className="h-3.5 w-3.5 shrink-0" />
                      <span>{copy.tour.pauseBtn}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={nextTourStep}
                  aria-label={copy.tour.nextBtn}
                  title={copy.tour.nextBtn}
                  className="glass-chip glass-touch flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line)] text-[var(--fg)] hover:border-[var(--accent)] sm:h-9 sm:w-9"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stopGuidedTour(false)}
                  aria-label={copy.tour.stopBtn}
                  title={copy.tour.stopBtn}
                  className="glass-chip glass-touch flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line)] text-[var(--fg)] hover:border-rose-500 hover:text-rose-500 sm:h-9 sm:w-9"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
