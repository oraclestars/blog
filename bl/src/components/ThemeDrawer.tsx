import { motion, AnimatePresence } from 'motion/react';
import { Dices, X } from 'lucide-react';
import { getUiCopy } from '../data/i18n';
import { THEMES } from '../data/themes';
import { useJourneyStore } from '../store/useJourneyStore';

interface ThemeDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function ThemeDrawer({ open, onClose }: ThemeDrawerProps) {
  const themeId = useJourneyStore((s) => s.themeId);
  const lang = useJourneyStore((s) => s.lang);
  const setTheme = useJourneyStore((s) => s.setTheme);
  const randomizeTheme = useJourneyStore((s) => s.randomizeTheme);
  const copy = getUiCopy(lang);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-label={copy.themeDrawer.title}
          className="bsd-scroll glass-panel fixed right-2.5 top-[calc(env(safe-area-inset-top)+4rem)] z-50 max-h-[calc(100dvh-5.5rem)] w-[min(400px,calc(100vw-20px))] overflow-y-auto rounded-2xl border border-[var(--line)] p-4 text-[var(--fg)] sm:right-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold">{copy.themeDrawer.title}</h3>
              <p className="mt-0.5 text-xs text-[var(--fg)]/85">
                {copy.themeDrawer.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.themeDrawer.closeAria}
              className="glass-chip glass-touch flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--fg)] sm:h-9 sm:w-9"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 min-[340px]:grid-cols-2">
            {THEMES.map((t) => {
              const active = t.id === themeId;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-sfx="theme"
                  aria-pressed={active}
                  onClick={() => setTheme(t.id, true)}
                  className={`glass-touch flex min-h-[44px] flex-col gap-1.5 rounded-xl border p-2.5 text-left transition-all ${
                    active
                      ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                      : 'border-[var(--line)] hover:border-[var(--accent)]'
                  }`}
                  style={{
                    backgroundColor: t.dark ? 'rgba(6, 20, 38, 0.72)' : 'rgba(255, 255, 255, 0.88)',
                    color: t.dark ? '#f1f5f9' : '#13243b',
                  }}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-3.5 w-3.5 rounded-full"
                      style={{ backgroundColor: t.uiAccent }}
                    />
                    <span
                      className="h-3.5 w-3.5 rounded-full"
                      style={{ backgroundColor: t.uiAccent2 }}
                    />
                    <span
                      className="ml-auto h-1.5 w-6 rounded-full opacity-50"
                      style={{ backgroundColor: t.dark ? '#ffffff' : '#13243b' }}
                    />
                  </div>
                  <span className="truncate text-xs font-semibold">{t.name}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              data-sfx="theme"
              onClick={randomizeTheme}
              className="glass-chip glass-touch flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--line)] px-4 text-xs font-semibold text-[var(--fg)] sm:h-10"
            >
              <Dices className="h-4 w-4 text-[var(--accent)]" />
              <span>{copy.themeDrawer.randomize}</span>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
