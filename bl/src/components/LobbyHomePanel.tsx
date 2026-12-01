import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, BookOpen, Compass, FolderKanban, ShieldCheck, Wrench } from 'lucide-react';
import { CATS, HERO_IDENTITY, ROTATING_TOPICS, TOOLS } from '../data/bsdContent';
import { getUiCopy } from '../data/i18n';
import { useJourneyStore } from '../store/useJourneyStore';
import { ViewSwipeStrip } from './SwipeNavigator';

export function LobbyHomePanel() {
  const lang = useJourneyStore((s) => s.lang);
  const navigateZone = useJourneyStore((s) => s.navigateZone);
  const startGuidedTour = useJourneyStore((s) => s.startGuidedTour);
  const lastSwipeDirection = useJourneyStore((s) => s.lastSwipeDirection);
  const copy = getUiCopy(lang);
  const [topicIdx, setTopicIdx] = useState(0);
  const [showCategories, setShowCategories] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTopicIdx((i) => (i + 1) % ROTATING_TOPICS.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, []);

  const catCounts = useMemo(() => {
    const map: Record<string, number> = {};
    CATS.forEach((c) => (map[c] = 0));
    TOOLS.forEach((t) => {
      map[t.cat] = (map[t.cat] || 0) + 1;
    });
    const max = Math.max(...Object.values(map), 1);
    return { map, max };
  }, []);

  const enterX = lastSwipeDirection !== 0 ? lastSwipeDirection * 38 : 0;

  return (
    <motion.div
      initial={{ opacity: 0, x: enterX, y: enterX ? 0 : 22, scale: 0.98 }}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: -enterX, y: enterX ? 0 : 22, scale: 0.98 }}
      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-2.5 pb-24 sm:px-6 sm:pb-6"
    >
      <div className="bsd-scroll pointer-events-auto max-h-[calc(100dvh-7.5rem)] w-full max-w-5xl overflow-y-auto rounded-2xl border-2 border-[var(--line)] bg-[var(--surface-solid)] p-3.5 shadow-2xl sm:max-h-none sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--fg)]">
            <span className="font-mono-tech font-bold text-[var(--accent)]">
              {HERO_IDENTITY.legacyBrand}
            </span>
            <span>·</span>
            <span>
              Sekarang membahas:{' '}
              <strong className="font-bold text-[var(--accent2)]">
                {ROTATING_TOPICS[topicIdx]}
              </strong>
            </span>
          </div>
          <ViewSwipeStrip compact />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-[var(--fg)] sm:text-3xl">
              {HERO_IDENTITY.legacyBrand} — Lobi Utama
            </h2>
            <p className="mt-1.5 text-xs font-medium leading-relaxed text-[var(--fg)] sm:text-sm">
              {HERO_IDENTITY.lead}
            </p>

            <div className="mt-3.5 grid grid-cols-2 gap-2 sm:mt-4 sm:flex sm:flex-wrap">
              <button
                type="button"
                onClick={() => navigateZone('tools')}
                className="col-span-2 flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)] transition-transform hover:-translate-y-0.5 sm:col-span-1 sm:justify-start"
              >
                <Wrench className="h-3.5 w-3.5 shrink-0" />
                <span>Jelajahi 25 Tools</span>
              </button>
              <button
                type="button"
                onClick={() => navigateZone('projects')}
                className="flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] px-3 text-xs font-semibold text-[var(--fg)] transition-colors hover:border-[var(--accent)] sm:justify-start sm:gap-2 sm:px-3.5"
              >
                <FolderKanban className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                <span>Proyek AsyaAI</span>
              </button>
              <button
                type="button"
                onClick={() => navigateZone('more', 'blog')}
                className="flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] px-3 text-xs font-semibold text-[var(--fg)] transition-colors hover:border-[var(--accent)] sm:justify-start sm:gap-2 sm:px-3.5"
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                <span>Artikel & Blog</span>
              </button>
              <button
                type="button"
                onClick={() => navigateZone('more', 'rules')}
                className="flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] px-3 text-xs font-semibold text-[var(--fg)] transition-colors hover:border-[var(--accent)] sm:justify-start sm:gap-2 sm:px-3.5"
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                <span>Peraturan</span>
              </button>
              <button
                type="button"
                onClick={startGuidedTour}
                className="flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--accent)]/60 bg-[var(--panel)] px-3 text-xs font-semibold text-[var(--fg)] transition-colors hover:border-[var(--accent)] sm:justify-start sm:gap-2 sm:px-3.5"
              >
                <Compass className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                <span>{copy.tour.startBtn}</span>
              </button>
            </div>
          </div>

          {/* Interactive 17 Categories Compact Breakdown */}
          <div className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-3">
            <div className="flex items-center justify-between gap-2 pb-2">
              <span className="font-mono-tech text-xs font-semibold text-[var(--fg)]">
                17 Kategori Tools
              </span>
              <button
                type="button"
                onClick={() => setShowCategories((v) => !v)}
                className="text-xs font-semibold text-[var(--accent)] hover:underline"
              >
                {showCategories ? 'Ringkas' : 'Lihat semua'}
              </button>
            </div>

            <div className="bsd-scroll grid max-h-36 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
              {(showCategories ? CATS : CATS.slice(0, 6)).map((cat) => {
                const count = catCounts.map[cat] || 0;
                const pct = Math.round((count / catCounts.max) * 100);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => navigateZone('tools', undefined, cat)}
                    className="group flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors hover:bg-[var(--surface-solid)]"
                  >
                    <span className="min-w-0 flex-1 truncate font-medium text-[var(--fg)]">
                      {cat}
                    </span>
                    <span className="h-1.5 w-12 shrink-0 overflow-hidden rounded-full bg-[var(--line)]">
                      <span
                        className="block h-full rounded-full bg-[var(--accent)]"
                        style={{ width: `${pct}%` }}
                      />
                    </span>
                    <span className="font-mono-tech w-4 text-right tabular-nums text-[var(--muted)]">
                      {count}
                    </span>
                    <ArrowUpRight className="h-3 w-3 shrink-0 text-[var(--muted)] opacity-0 transition-opacity group-hover:opacity-100" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
