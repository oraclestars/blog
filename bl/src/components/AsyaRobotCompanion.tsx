import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ExternalLink, Terminal, X } from 'lucide-react';
import { getUiCopy } from '../data/i18n';
import { useJourneyStore, type AsyaCommandAction } from '../store/useJourneyStore';

const ROBOT_W = 68;
const ROBOT_H = 92;
const TOP_SAFE = 66;
const MARGIN = 10;

function clampPos(x: number, y: number) {
  if (typeof window === 'undefined') return { x, y };
  const maxX = Math.max(MARGIN, window.innerWidth - ROBOT_W - MARGIN);
  const maxY = Math.max(TOP_SAFE, window.innerHeight - ROBOT_H - MARGIN);
  return {
    x: Math.max(MARGIN, Math.min(maxX, x)),
    y: Math.max(TOP_SAFE, Math.min(maxY, y)),
  };
}

export function AsyaRobotCompanion() {
  const lang = useJourneyStore((s) => s.lang);
  const asyaNotif = useJourneyStore((s) => s.asyaNotif);
  const asyaMascotHidden = useJourneyStore((s) => s.asyaMascotHidden);
  const triggerAsyaNotif = useJourneyStore((s) => s.triggerAsyaNotif);
  const dismissAsyaNotif = useJourneyStore((s) => s.dismissAsyaNotif);
  const hideAsyaMascot = useJourneyStore((s) => s.hideAsyaMascot);
  const openPinPrompt = useJourneyStore((s) => s.openPinPrompt);
  const navigateZone = useJourneyStore((s) => s.navigateZone);
  const randomizeTheme = useJourneyStore((s) => s.randomizeTheme);
  const copy = getUiCopy(lang);

  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 24, y: 24 };
    return clampPos(window.innerWidth - ROBOT_W - 16, window.innerHeight - ROBOT_H - 16);
  });

  const [viewport, setViewport] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  useEffect(() => {
    function onResize() {
      const vw = window.visualViewport?.width ?? window.innerWidth;
      const vh = window.visualViewport?.height ?? window.innerHeight;
      setViewport({ w: vw, h: vh });
      setPos((cur) => clampPos(cur.x, cur.y));
    }
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, []);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const executeCommand = (actionType: AsyaCommandAction) => {
    dismissAsyaNotif();
    switch (actionType) {
      case 'enter':
        openPinPrompt();
        break;
      case 'tools':
        navigateZone('tools');
        break;
      case 'projects':
        navigateZone('projects');
        break;
      case 'security':
        navigateZone('more', 'security');
        break;
      case 'blog':
        navigateZone('more', 'blog');
        break;
      case 'theme':
        randomizeTheme();
        break;
      case 'asyaai':
        window.open('https://asyaai.pages.dev', '_blank', 'noopener,noreferrer');
        break;
    }
  };

  // Mathematical clamping so the notification bubble NEVER leaves the viewport
  const bubbleW = Math.min(310, Math.max(230, viewport.w - 24));
  const desiredLeftInViewport = Math.max(
    12,
    Math.min(viewport.w - bubbleW - 12, pos.x + ROBOT_W - bubbleW)
  );
  const bubbleLeftRelative = desiredLeftInViewport - pos.x;
  const placeBelow = pos.y < Math.min(230, viewport.h * 0.42);

  if (asyaMascotHidden) {
    return null;
  }

  return (
    <div
      className="pointer-events-none fixed left-0 top-0 z-40"
      style={{
        width: `${ROBOT_W}px`,
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
      }}
    >
      {/* Dynamic Command Notification Bubble (guaranteed inside viewport bounds) */}
      <AnimatePresence>
        {asyaNotif && (
          <motion.div
            key={asyaNotif.id}
            initial={{ opacity: 0, y: placeBelow ? -6 : 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: placeBelow ? -4 : 6, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            aria-live="polite"
            style={{
              width: `${bubbleW}px`,
              left: `${bubbleLeftRelative}px`,
              ...(placeBelow
                ? { top: `${ROBOT_H + 8}px` }
                : { bottom: `${ROBOT_H + 8}px` }),
            }}
            className="bsd-scroll pointer-events-auto absolute max-h-[calc(100dvh-9rem)] overflow-y-auto rounded-2xl border border-[var(--accent)] bg-[var(--surface-solid)] p-3.5 text-[var(--fg)] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="font-mono-tech flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-[var(--accent)]">
                <Terminal className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{asyaNotif.command}</span>
              </div>
              <button
                type="button"
                onClick={dismissAsyaNotif}
                aria-label={copy.asya.closeNotifAria}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--muted)] hover:bg-[var(--panel)] hover:text-[var(--fg)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
              {asyaNotif.message}
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => executeCommand(asyaNotif.actionType)}
                className="flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-ink)] transition-transform hover:-translate-y-0.5"
              >
                <span>{asyaNotif.actionLabel}</span>
                {asyaNotif.actionType === 'asyaai' ? (
                  <ExternalLink className="h-3 w-3" />
                ) : (
                  <ArrowRight className="h-3 w-3" />
                )}
              </button>

              <button
                type="button"
                onClick={() => triggerAsyaNotif('mascot')}
                className="h-8 whitespace-nowrap rounded-lg border border-[var(--line)] px-2.5 text-[11px] font-medium text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--fg)]"
              >
                {copy.asya.otherCmd}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Draggable AsyaAI Robot Mascot + Close (X) Symbol */}
      <div className="relative w-full">
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            hideAsyaMascot();
          }}
          aria-label={copy.asya.hideMascotAria}
          title={copy.asya.hideMascotAria}
          className="pointer-events-auto absolute -right-1.5 -top-1.5 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface-solid)] text-[var(--fg)] shadow-md transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-ink)] sm:h-7 sm:w-7"
        >
          <X className="h-3.5 w-3.5" />
        </button>

        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          transition={{ duration: 0.16 }}
          aria-label={copy.asya.mascotAria}
        onPointerDown={(e) => {
          if (dragRef.current) return;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore pointer capture fallback
          }
          dragRef.current = {
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            origX: pos.x,
            origY: pos.y,
            moved: false,
          };
        }}
        onPointerMove={(e) => {
          const d = dragRef.current;
          if (!d || d.pointerId !== e.pointerId) return;
          const dx = e.clientX - d.startX;
          const dy = e.clientY - d.startY;
          if (Math.hypot(dx, dy) > 6) d.moved = true;
          if (d.moved) {
            setPos(clampPos(d.origX + dx, d.origY + dy));
          }
        }}
        onPointerUp={(e) => {
          const d = dragRef.current;
          if (!d || d.pointerId !== e.pointerId) return;
          try {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          } catch {
            // ignore release error
          }
          const wasMoved = d.moved;
          dragRef.current = null;
          if (!wasMoved) {
            triggerAsyaNotif('mascot');
          }
        }}
        onPointerCancel={(e) => {
          if (dragRef.current?.pointerId === e.pointerId) {
            dragRef.current = null;
          }
        }}
        className="pointer-events-auto flex w-full cursor-grab flex-col items-center touch-none select-none focus-visible:outline-none active:cursor-grabbing"
      >
        <div className="w-14 drop-shadow-lg sm:w-16">
          <svg viewBox="0 0 100 118" aria-hidden="true" className="block h-auto w-full">
            <line
              x1="50"
              y1="8"
              x2="50"
              y2="20"
              stroke="var(--accent)"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle cx="50" cy="6" r="5" fill="var(--accent2)" />
            <rect
              x="16"
              y="20"
              width="68"
              height="48"
              rx="18"
              fill="var(--surface-solid)"
              stroke="var(--accent)"
              strokeWidth="3.5"
            />
            <rect x="24" y="28" width="52" height="32" rx="12" fill="var(--screen)" />
            <ellipse cx="39" cy="44" rx="5" ry="6" fill="var(--accent2)" />
            <ellipse cx="61" cy="44" rx="5" ry="6" fill="var(--accent2)" />
            <path
              d="M42 54 Q50 59 58 54"
              fill="none"
              stroke="var(--accent2)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <rect
              x="28"
              y="72"
              width="44"
              height="34"
              rx="12"
              fill="var(--surface-solid)"
              stroke="var(--accent)"
              strokeWidth="3.5"
            />
            <circle cx="50" cy="88" r="6" fill="var(--accent)" />
            <rect x="14" y="76" width="10" height="24" rx="5" fill="var(--accent)" />
            <rect x="76" y="76" width="10" height="24" rx="5" fill="var(--accent)" />
            <rect x="34" y="106" width="12" height="8" rx="4" fill="var(--accent)" />
            <rect x="54" y="106" width="12" height="8" rx="4" fill="var(--accent)" />
          </svg>
        </div>
        <span className="font-mono-tech mt-0.5 rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[var(--accent-ink)] shadow">
          AsyaAI
        </span>
        </motion.button>
      </div>
    </div>
  );
}
