import {
  useCallback,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, MoveHorizontal } from 'lucide-react';
import { getUiCopy } from '../data/i18n';
import {
  resolveSwipeZone,
  SWIPE_ZONES,
  useJourneyStore,
  type LobbyZone,
} from '../store/useJourneyStore';

const ZONE_LABELS: Record<LobbyZone, string> = {
  home: 'MAIN',
  tools: 'TOOLS',
  projects: 'PROJECTS',
  more: 'MORE',
};

function isInsideHorizontalScroller(el: HTMLElement | null): boolean {
  let cur: HTMLElement | null = el;
  while (cur) {
    if (cur.dataset?.noSwipe === 'true') return true;
    const tag = cur.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (cur.scrollWidth > cur.clientWidth + 4) {
      const style = window.getComputedStyle(cur);
      if (style.overflowX === 'auto' || style.overflowX === 'scroll') {
        return true;
      }
    }
    cur = cur.parentElement;
  }
  return false;
}

interface SwipeTrackingState {
  pointerId: number;
  startX: number;
  startY: number;
  startAt: number;
  axis: 'pending' | 'horizontal' | 'vertical';
}

export function LobbySwipeDeck({ children }: { children: ReactNode }) {
  const phase = useJourneyStore((s) => s.phase);
  const activeZone = useJourneyStore((s) => s.activeZone);
  const isCameraMoving = useJourneyStore((s) => s.isCameraMoving);
  const pinPromptOpen = useJourneyStore((s) => s.pinPromptOpen);
  const selectedToolId = useJourneyStore((s) => s.selectedToolId);
  const selectedArticleSlug = useJourneyStore((s) => s.selectedArticleSlug);
  const swipeZone = useJourneyStore((s) => s.swipeZone);

  const trackRef = useRef<SwipeTrackingState | null>(null);
  const lastWheelSwipeAtRef = useRef(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [previewTarget, setPreviewTarget] = useState<{
    zone: LobbyZone;
    dir: 'left' | 'right';
  } | null>(null);

  const swipeEligible =
    phase === 'lobby' &&
    !isCameraMoving &&
    !pinPromptOpen &&
    !selectedToolId &&
    !selectedArticleSlug;

  const resetVisualDrag = useCallback(() => {
    trackRef.current = null;
    setDragOffset(0);
    setPreviewTarget(null);
  }, []);

  // Panel-body swipe: touch & pen only so desktop mouse text-selection inside cards works normally
  const onDeckPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!swipeEligible || e.pointerType === 'mouse') return;
    if (trackRef.current) return;
    const targetEl = e.target as HTMLElement | null;
    if (isInsideHorizontalScroller(targetEl)) return;

    trackRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startAt: performance.now(),
      axis: 'pending',
    };
  };

  const onDeckPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const tr = trackRef.current;
    if (!tr || tr.pointerId !== e.pointerId) return;

    const dx = e.clientX - tr.startX;
    const dy = e.clientY - tr.startY;

    if (tr.axis === 'pending') {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) {
        tr.axis = 'vertical';
        return;
      }
      if (Math.abs(dx) > 16 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        tr.axis = 'horizontal';
      } else {
        return;
      }
    }

    if (tr.axis !== 'horizontal') return;
    const dir: 'left' | 'right' = dx < 0 ? 'left' : 'right';
    const nextZone = resolveSwipeZone(activeZone, dir);
    const damped = nextZone
      ? Math.max(-54, Math.min(54, dx * 0.28))
      : Math.max(-18, Math.min(18, dx * 0.12));

    setDragOffset(damped);
    setPreviewTarget(nextZone && Math.abs(dx) > 26 ? { zone: nextZone, dir } : null);
  };

  const onDeckPointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    const tr = trackRef.current;
    if (!tr || tr.pointerId !== e.pointerId) return;

    const dx = e.clientX - tr.startX;
    const dy = e.clientY - tr.startY;
    const dt = Math.max(1, performance.now() - tr.startAt);
    const velocity = Math.abs(dx) / dt;
    const wasHorizontal = tr.axis === 'horizontal';

    resetVisualDrag();

    if (
      wasHorizontal &&
      Math.abs(dx) > Math.abs(dy) * 1.3 &&
      (Math.abs(dx) >= 58 || (Math.abs(dx) >= 34 && velocity >= 0.42))
    ) {
      swipeZone(dx < 0 ? 'left' : 'right');
    }
  };

  // Trackpad two-finger horizontal swipe on UI panels (never fires on 3D canvas because wrapper is pointer-events-none)
  const onDeckWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (!swipeEligible) return;
    const targetEl = e.target as HTMLElement | null;
    if (isInsideHorizontalScroller(targetEl)) return;

    if (Math.abs(e.deltaX) > 44 && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.8) {
      const now = Date.now();
      if (now - lastWheelSwipeAtRef.current < 650) return;
      lastWheelSwipeAtRef.current = now;
      swipeZone(e.deltaX > 0 ? 'left' : 'right');
    }
  };

  // Screen-edge swipe gutters (allow mouse & touch edge-swipes even when panels are hidden in Inspect 3D mode)
  const edgeTrackRef = useRef<{
    pointerId: number;
    edge: 'left' | 'right';
    startX: number;
    startY: number;
  } | null>(null);

  const onEdgePointerDown =
    (edge: 'left' | 'right') => (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!swipeEligible) return;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore pointer capture fallback
      }
      edgeTrackRef.current = {
        pointerId: e.pointerId,
        edge,
        startX: e.clientX,
        startY: e.clientY,
      };
    };

  const onEdgePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const ed = edgeTrackRef.current;
    if (!ed || ed.pointerId !== e.pointerId) return;
    const dx = e.clientX - ed.startX;
    const dy = e.clientY - ed.startY;
    if (Math.abs(dy) > Math.abs(dx) * 1.2 && Math.abs(dy) > 20) {
      edgeTrackRef.current = null;
      setPreviewTarget(null);
      return;
    }
    if (ed.edge === 'left' && dx > 20) {
      const target = resolveSwipeZone(activeZone, 'right');
      setPreviewTarget(target ? { zone: target, dir: 'right' } : null);
    } else if (ed.edge === 'right' && dx < -20) {
      const target = resolveSwipeZone(activeZone, 'left');
      setPreviewTarget(target ? { zone: target, dir: 'left' } : null);
    }
  };

  const onEdgePointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    const ed = edgeTrackRef.current;
    if (!ed || ed.pointerId !== e.pointerId) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore release error
    }
    const dx = e.clientX - ed.startX;
    const dy = e.clientY - ed.startY;
    edgeTrackRef.current = null;
    setPreviewTarget(null);

    if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (ed.edge === 'left' && dx > 0) {
        swipeZone('right');
      } else if (ed.edge === 'right' && dx < 0) {
        swipeZone('left');
      }
    }
  };

  return (
    <>
      <div
        onPointerDown={onDeckPointerDown}
        onPointerMove={onDeckPointerMove}
        onPointerUp={onDeckPointerEnd}
        onPointerCancel={resetVisualDrag}
        onWheel={onDeckWheel}
        style={{
          touchAction: 'pan-y',
          transform: dragOffset ? `translate3d(${dragOffset}px, 0, 0)` : undefined,
          transition: dragOffset ? 'none' : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="pointer-events-none fixed inset-0 z-20"
      >
        {children}
      </div>

      {/* Left & Right Screen-Edge Swipe Gutters (isolated from 3D world canvas) */}
      {swipeEligible && (
        <>
          <div
            aria-hidden="true"
            onPointerDown={onEdgePointerDown('left')}
            onPointerMove={onEdgePointerMove}
            onPointerUp={onEdgePointerEnd}
            onPointerCancel={() => {
              edgeTrackRef.current = null;
              setPreviewTarget(null);
            }}
            style={{ touchAction: 'pan-y' }}
            className="pointer-events-auto fixed inset-y-14 left-0 z-20 w-3 sm:w-4 lg:w-5"
          />
          <div
            aria-hidden="true"
            onPointerDown={onEdgePointerDown('right')}
            onPointerMove={onEdgePointerMove}
            onPointerUp={onEdgePointerEnd}
            onPointerCancel={() => {
              edgeTrackRef.current = null;
              setPreviewTarget(null);
            }}
            style={{ touchAction: 'pan-y' }}
            className="pointer-events-auto fixed inset-y-14 right-0 z-20 w-3 sm:w-4 lg:w-5"
          />
        </>
      )}

      {/* Live Directional Swipe Preview Pill */}
      <AnimatePresence>
        {previewTarget && (
          <motion.div
            key={`${previewTarget.dir}-${previewTarget.zone}`}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.14 }}
            className={`pointer-events-none fixed top-1/2 z-30 -translate-y-1/2 rounded-xl border-2 border-[var(--accent)] bg-[var(--surface-solid)] px-3.5 py-2 text-xs font-bold tracking-wider text-[var(--fg)] shadow-2xl ${
              previewTarget.dir === 'right' ? 'left-4' : 'right-4'
            }`}
          >
            <span className="flex items-center gap-1.5 font-mono-tech">
              {previewTarget.dir === 'right' && (
                <ChevronLeft className="h-4 w-4 text-[var(--accent)]" />
              )}
              <span>{ZONE_LABELS[previewTarget.zone]}</span>
              {previewTarget.dir === 'left' && (
                <ChevronRight className="h-4 w-4 text-[var(--accent)]" />
              )}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function ViewSwipeStrip({ compact = false }: { compact?: boolean }) {
  const lang = useJourneyStore((s) => s.lang);
  const activeZone = useJourneyStore((s) => s.activeZone);
  const navigateZone = useJourneyStore((s) => s.navigateZone);
  const swipeZone = useJourneyStore((s) => s.swipeZone);
  const copy = getUiCopy(lang);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    moved: boolean;
  } | null>(null);
  const suppressClickUntilRef = useRef(0);

  const canSwipeLeft = resolveSwipeZone(activeZone, 'left') !== null;
  const canSwipeRight = resolveSwipeZone(activeZone, 'right') !== null;

  return (
    <div
      data-no-swipe="true"
      onPointerDown={(e) => {
        dragRef.current = {
          pointerId: e.pointerId,
          startX: e.clientX,
          moved: false,
        };
      }}
      onPointerMove={(e) => {
        const d = dragRef.current;
        if (!d || d.pointerId !== e.pointerId) return;
        if (Math.abs(e.clientX - d.startX) > 10) d.moved = true;
      }}
      onPointerUp={(e) => {
        const d = dragRef.current;
        if (!d || d.pointerId !== e.pointerId) return;
        const dx = e.clientX - d.startX;
        const wasMoved = d.moved;
        dragRef.current = null;
        if (wasMoved && Math.abs(dx) >= 28) {
          suppressClickUntilRef.current = performance.now() + 180;
          swipeZone(dx < 0 ? 'left' : 'right');
        }
      }}
      onPointerCancel={() => {
        dragRef.current = null;
      }}
      style={{ touchAction: 'none' }}
      aria-label={copy.swipe.ariaLabel}
      className={`glass-chip inline-flex w-full cursor-grab select-none items-center justify-between gap-1 rounded-xl border border-[var(--line)] px-1.5 py-1 active:cursor-grabbing sm:w-auto sm:justify-start ${
        compact ? 'text-[11px]' : 'text-xs'
      }`}
    >
      <button
        type="button"
        disabled={!canSwipeRight}
        onClick={() => {
          if (performance.now() < suppressClickUntilRef.current) return;
          swipeZone('right');
        }}
        aria-label={copy.swipe.prevAria}
        className="glass-chip glass-touch flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-transparent text-[var(--fg)] hover:text-[var(--accent)] disabled:opacity-30 sm:h-8 sm:w-8"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <div className="flex flex-1 items-center justify-center gap-1 sm:flex-initial">
        {SWIPE_ZONES.map((z) => {
          const active = activeZone === z;
          return (
            <button
              key={z}
              type="button"
              onClick={() => {
                if (performance.now() < suppressClickUntilRef.current) return;
                navigateZone(z);
              }}
              aria-current={active ? 'page' : undefined}
              className={`font-mono-tech min-h-[34px] flex-1 rounded-lg px-2.5 py-1 text-[11px] font-bold tracking-wider transition-all sm:flex-initial sm:min-h-[30px] ${
                active
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_0_14px_color-mix(in_srgb,var(--accent)_45%,transparent)]'
                  : 'glass-chip glass-touch border border-transparent text-[var(--fg)]/85 hover:text-[var(--fg)]'
              }`}
            >
              {ZONE_LABELS[z]}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={!canSwipeLeft}
        onClick={() => {
          if (performance.now() < suppressClickUntilRef.current) return;
          swipeZone('left');
        }}
        aria-label={copy.swipe.nextAria}
        className="glass-chip glass-touch flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-transparent text-[var(--fg)] hover:text-[var(--accent)] disabled:opacity-30 sm:h-8 sm:w-8"
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      {!compact && (
        <span className="hidden items-center gap-1 border-l border-[var(--line)] pl-2 pr-1 text-[11px] font-semibold text-[var(--fg)]/80 sm:inline-flex">
          <MoveHorizontal className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>{copy.swipe.swipeLabel}</span>
        </span>
      )}
    </div>
  );
}
