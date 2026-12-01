import { useState } from 'react';
import { motion } from 'motion/react';
import { Bot, ExternalLink, MessageSquare } from 'lucide-react';
import { getLocalizedAsyaTips, getLocalizedTimeline, getUiCopy } from '../data/i18n';
import { useJourneyStore } from '../store/useJourneyStore';
import { ViewSwipeStrip } from './SwipeNavigator';

export function ProjectsZone() {
  const [tipIndex, setTipIndex] = useState(0);
  const lang = useJourneyStore((s) => s.lang);
  const lastSwipeDirection = useJourneyStore((s) => s.lastSwipeDirection);
  const navigateZone = useJourneyStore((s) => s.navigateZone);
  const triggerAsyaNotif = useJourneyStore((s) => s.triggerAsyaNotif);

  const copy = getUiCopy(lang);
  const tips = getLocalizedAsyaTips(lang);
  const timeline = getLocalizedTimeline(lang);

  const cycleTip = () => {
    setTipIndex((i) => (i + 1) % tips.length);
    triggerAsyaNotif('mascot');
  };

  const enterX = lastSwipeDirection !== 0 ? lastSwipeDirection * 38 : 0;

  return (
    <motion.section
      initial={{ opacity: 0, x: enterX, y: enterX ? 0 : 18 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, x: -enterX, y: enterX ? 0 : 12 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Zona Proyek"
      className="pointer-events-none fixed inset-x-0 bottom-0 top-[calc(env(safe-area-inset-top)+3.5rem)] z-20 flex justify-center p-2 sm:p-4 lg:p-6"
    >
      <div className="pointer-events-auto flex h-full w-full max-w-6xl flex-col overflow-hidden rounded-2xl border-2 border-[var(--line)] bg-[var(--surface-solid)] shadow-2xl">
        <div className="border-b border-[var(--line)] p-3 sm:p-5">
          <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-mono-tech text-xs font-bold text-[var(--accent)]">
              {copy.projectsZone.wingTag}
            </p>
            <ViewSwipeStrip />
          </div>
          <h2 className="font-display text-lg font-bold text-[var(--fg)] sm:text-2xl">
            {copy.projectsZone.heading}
          </h2>
          <p className="mt-1 hidden text-xs font-medium text-[var(--fg)]/90 sm:block sm:text-sm">
            {copy.projectsZone.subheading}
          </p>
        </div>

        <div className="bsd-scroll flex-1 space-y-4 overflow-y-auto p-3 pb-[calc(env(safe-area-inset-bottom)+5.5rem)] sm:space-y-6 sm:p-6">
          {/* Featured Project: AsyaAI */}
          <div className="grid grid-cols-1 gap-4 rounded-2xl border-2 border-[var(--line)] bg-[var(--panel)] p-4 sm:p-5 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--accent)]">
                <Bot className="h-4 w-4" />
                <span className="font-mono-tech">{copy.projectsZone.featuredBadge}</span>
              </div>
              <h3 className="mt-1.5 font-display text-xl font-bold text-[var(--fg)] sm:text-2xl">
                AsyaAI
              </h3>
              <p className="mt-1.5 max-w-2xl text-xs font-medium text-[var(--fg)] sm:text-sm">
                {copy.projectsZone.featuredDesc}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href="https://asyaai.pages.dev"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--accent)] px-5 text-xs font-bold text-[var(--accent-ink)] transition-transform hover:-translate-y-0.5 sm:w-auto"
              >
                <span>{copy.projectsZone.openAsya}</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Interactive AsyaAI Companion Widget */}
          <div className="rounded-2xl border-2 border-[var(--line)] bg-[var(--panel)] p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-ink)]">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-mono-tech text-xs font-bold text-[var(--accent)]">
                    {copy.projectsZone.mascotGuide}
                  </p>
                  <p className="mt-1 text-xs font-medium text-[var(--fg)] sm:text-sm">
                    “{tips[tipIndex % tips.length]}”
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-sfx="bot"
                onClick={cycleTip}
                className="glass-chip glass-touch h-11 w-full shrink-0 whitespace-nowrap rounded-xl border border-[var(--line)] px-4 text-xs font-bold text-[var(--fg)] sm:h-10 sm:w-auto"
              >
                {copy.projectsZone.nextTip}
              </button>
            </div>
          </div>

          {/* Development Timeline */}
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-[var(--fg)]">
                {copy.projectsZone.timelineHeading}
              </h3>
              <button
                type="button"
                onClick={() => navigateZone('tools')}
                className="glass-chip glass-touch rounded-lg border border-[var(--line)] px-3 py-1.5 text-xs font-bold text-[var(--accent)]"
              >
                {copy.projectsZone.view25Tools}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {timeline.map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border-2 border-[var(--line)] bg-[var(--panel)] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-base font-bold text-[var(--fg)]">
                      {item.title}
                    </h4>
                    <span
                      className={`font-mono-tech text-xs font-bold ${
                        item.tone === 'ok'
                          ? 'text-[var(--accent)]'
                          : item.tone === 'go'
                          ? 'text-[var(--accent2)]'
                          : 'text-[var(--fg)]'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-medium leading-relaxed text-[var(--fg)] sm:text-sm">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
