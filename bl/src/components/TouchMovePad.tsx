import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';
import { getUiCopy } from '../data/i18n';
import { useJourneyStore } from '../store/useJourneyStore';
import { resetTouchMoveInput, setTouchMoveAxis } from '../utils/cameraInputBridge';

export function TouchMovePad() {
  const touchPadOpen = useJourneyStore((s) => s.touchPadOpen);
  const followNpcId = useJourneyStore((s) => s.followNpcId);
  const followSceneMode = useJourneyStore((s) => s.followSceneMode);
  const pinPromptOpen = useJourneyStore((s) => s.pinPromptOpen);
  const selectedToolId = useJourneyStore((s) => s.selectedToolId);
  const selectedArticleSlug = useJourneyStore((s) => s.selectedArticleSlug);
  const tourActive = useJourneyStore((s) => s.tourActive);
  const lang = useJourneyStore((s) => s.lang);
  const setTouchPadOpen = useJourneyStore((s) => s.setTouchPadOpen);

  const [activeKey, setActiveKey] = useState<string | null>(null);
  const copy = getUiCopy(lang);

  const showPad =
    !pinPromptOpen &&
    !selectedToolId &&
    !selectedArticleSlug &&
    !tourActive &&
    (touchPadOpen || (Boolean(followNpcId) && followSceneMode === 'manual'));

  useEffect(() => {
    if (!showPad) {
      resetTouchMoveInput();
      setActiveKey(null);
    }
    return () => {
      resetTouchMoveInput();
    };
  }, [showPad]);

  const bindAxis = (
    key: string,
    axis: 'forward' | 'right' | 'up',
    val: number
  ) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore fallback
      }
      setActiveKey(key);
      setTouchMoveAxis(axis, val);
    },
    onPointerUp: () => {
      setActiveKey(null);
      setTouchMoveAxis(axis, 0);
    },
    onPointerCancel: () => {
      setActiveKey(null);
      setTouchMoveAxis(axis, 0);
    },
    onPointerLeave: () => {
      setActiveKey((cur) => {
        if (cur === key) {
          setTouchMoveAxis(axis, 0);
          return null;
        }
        return cur;
      });
    },
  });

  return (
    <AnimatePresence>
      {showPad && (
        <motion.div
          key="touch-move-pad"
          initial={{ opacity: 0, y: 12, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.94 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          role="group"
          aria-label={copy.followModes.movePadAria}
          className="fixed bottom-[max(5.8rem,calc(env(safe-area-inset-bottom)+5.2rem))] left-2.5 z-30 flex items-end gap-1.5 rounded-2xl border border-[var(--line)] bg-[var(--surface-solid)]/92 p-2 shadow-2xl sm:bottom-5 sm:left-5"
        >
          {/* Directional D-Pad */}
          <div className="grid grid-cols-3 gap-1">
            <span aria-hidden="true" className="h-10 w-10 sm:h-9 sm:w-9" />
            <button
              type="button"
              aria-label={copy.followModes.moveUp}
              {...bindAxis('fwd', 'forward', 1)}
              className={`glass-touch flex h-10 w-10 touch-none items-center justify-center rounded-xl border transition-colors sm:h-9 sm:w-9 ${
                activeKey === 'fwd'
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border-[var(--line)] bg-[var(--panel)] text-[var(--fg)]'
              }`}
            >
              <ArrowUp className="h-4 w-4" />
            </button>
            {touchPadOpen ? (
              <button
                type="button"
                aria-label="Close Move Pad"
                onClick={() => {
                  resetTouchMoveInput();
                  setTouchPadOpen(false);
                }}
                className="glass-chip glass-touch flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line)] text-[var(--muted)] hover:text-rose-500 sm:h-9 sm:w-9"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <span aria-hidden="true" className="h-10 w-10 sm:h-9 sm:w-9" />
            )}

            <button
              type="button"
              aria-label={copy.followModes.moveLeft}
              {...bindAxis('left', 'right', -1)}
              className={`glass-touch flex h-10 w-10 touch-none items-center justify-center rounded-xl border transition-colors sm:h-9 sm:w-9 ${
                activeKey === 'left'
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border-[var(--line)] bg-[var(--panel)] text-[var(--fg)]'
              }`}
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label={copy.followModes.moveDown}
              {...bindAxis('back', 'forward', -1)}
              className={`glass-touch flex h-10 w-10 touch-none items-center justify-center rounded-xl border transition-colors sm:h-9 sm:w-9 ${
                activeKey === 'back'
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border-[var(--line)] bg-[var(--panel)] text-[var(--fg)]'
              }`}
            >
              <ArrowDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label={copy.followModes.moveRight}
              {...bindAxis('right', 'right', 1)}
              className={`glass-touch flex h-10 w-10 touch-none items-center justify-center rounded-xl border transition-colors sm:h-9 sm:w-9 ${
                activeKey === 'right'
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border-[var(--line)] bg-[var(--panel)] text-[var(--fg)]'
              }`}
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Elevation / Floor Climb controls */}
          <div className="flex flex-col gap-1 border-l border-[var(--line)] pl-1.5">
            <button
              type="button"
              aria-label={copy.followModes.climbUp}
              title={copy.followModes.climbUp}
              {...bindAxis('up', 'up', 1)}
              className={`glass-touch flex h-10 w-9 touch-none items-center justify-center rounded-xl border transition-colors sm:h-9 sm:w-9 ${
                activeKey === 'up'
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border-[var(--line)] bg-[var(--panel)] text-[var(--fg)]'
              }`}
            >
              <ChevronUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label={copy.followModes.climbDown}
              title={copy.followModes.climbDown}
              {...bindAxis('down', 'up', -1)}
              className={`glass-touch flex h-10 w-9 touch-none items-center justify-center rounded-xl border transition-colors sm:h-9 sm:w-9 ${
                activeKey === 'down'
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border-[var(--line)] bg-[var(--panel)] text-[var(--fg)]'
              }`}
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
