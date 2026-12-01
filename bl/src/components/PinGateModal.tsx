import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Delete, LockKeyhole, ShieldCheck, UserCheck, X } from 'lucide-react';
import { getUiCopy } from '../data/i18n';
import { useJourneyStore } from '../store/useJourneyStore';
import { soundEngine } from '../utils/sound';

const VALID_PIN = '8888';

export function PinGateModal() {
  const phase = useJourneyStore((s) => s.phase);
  const lang = useJourneyStore((s) => s.lang);
  const pinPromptOpen = useJourneyStore((s) => s.pinPromptOpen);
  const closePinPrompt = useJourneyStore((s) => s.closePinPrompt);
  const startJourney = useJourneyStore((s) => s.startJourney);
  const triggerNpcInteract = useJourneyStore((s) => s.triggerNpcInteract);
  const copy = getUiCopy(lang);

  const [digits, setDigits] = useState('');
  const [status, setStatus] = useState<'idle' | 'error' | 'success'>('idle');
  const timersRef = useRef<number[]>([]);
  const lockedRef = useRef(false);

  const clearPendingTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  const open = phase === 'arrival' && pinPromptOpen;

  useEffect(() => {
    clearPendingTimers();
    lockedRef.current = false;
    if (open) {
      setDigits('');
      setStatus('idle');
    }
    return clearPendingTimers;
  }, [open, clearPendingTimers]);

  const submitPin = useCallback(
    (code: string) => {
      if (lockedRef.current) return;
      lockedRef.current = true;
      if (code === VALID_PIN) {
        setStatus('success');
        soundEngine.play('ok');
        scheduleTimer(() => {
          startJourney();
        }, 360);
      } else {
        setStatus('error');
        soundEngine.play('bot');
        scheduleTimer(() => {
          lockedRef.current = false;
          setDigits('');
          setStatus('idle');
        }, 560);
      }
    },
    [startJourney, scheduleTimer]
  );

  const pressDigit = useCallback(
    (d: string) => {
      if (lockedRef.current || status !== 'idle') return;
      setDigits((prev) => {
        if (prev.length >= 4 || lockedRef.current) return prev;
        const next = prev + d;
        if (next.length === 4) {
          scheduleTimer(() => submitPin(next), 90);
        }
        return next;
      });
    },
    [status, submitPin, scheduleTimer]
  );

  const handleBackspace = useCallback(() => {
    if (lockedRef.current || status !== 'idle') return;
    clearPendingTimers();
    setDigits((prev) => prev.slice(0, -1));
  }, [status, clearPendingTimers]);

  const handleClear = useCallback(() => {
    if (lockedRef.current || status !== 'idle') return;
    clearPendingTimers();
    setDigits('');
  }, [status, clearPendingTimers]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        clearPendingTimers();
        closePinPrompt();
      } else if (/^[0-9]$/.test(e.key)) {
        soundEngine.play('tap');
        pressDigit(e.key);
      } else if (e.key === 'Backspace') {
        soundEngine.play('tap');
        handleBackspace();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, closePinPrompt, pressDigit, handleBackspace, clearPendingTimers]);

  const keypadRows = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="pin-gate-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closePinPrompt();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pin-gate-title"
            className="bsd-scroll max-h-[92dvh] w-full max-w-[336px] overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--surface-solid)] p-4 text-[var(--fg)] shadow-2xl sm:p-5 [@media(max-height:560px)]:max-w-[320px]"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--panel)] text-[var(--accent)]">
                  {status === 'success' ? (
                    <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <LockKeyhole className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                    {copy.pinGate.badge}
                  </p>
                  <h2 id="pin-gate-title" className="font-display text-lg font-bold">
                    {copy.pinGate.title}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={closePinPrompt}
                aria-label={copy.pinGate.closeAria}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--fg)] sm:h-9 sm:w-9"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-3">
              <div>
                {/* 4-Digit Masked Display */}
                <motion.div
                  animate={status === 'error' ? { x: [-8, 8, -6, 6, 0] } : { x: 0 }}
                  transition={{ duration: 0.34 }}
                  className="flex justify-center gap-2.5 sm:gap-3"
                  aria-live="polite"
                >
                  {[0, 1, 2, 3].map((idx) => {
                    const ch = digits[idx] ?? '';
                    const isActive = idx === digits.length && status === 'idle';
                    return (
                      <div
                        key={idx}
                        className={`font-mono-tech flex h-13 w-12 items-center justify-center rounded-xl border text-2xl font-bold transition-colors sm:h-14 ${
                          status === 'success'
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400 dark:text-emerald-300'
                            : status === 'error'
                            ? 'border-rose-500 bg-rose-500/15 text-rose-700 dark:border-rose-400 dark:text-rose-300'
                            : isActive
                            ? 'border-[var(--accent)] bg-[var(--panel)] text-[var(--fg)] ring-2 ring-[var(--accent)]/30'
                            : 'border-[var(--line)] bg-[var(--panel)] text-[var(--fg)]'
                        }`}
                      >
                        {ch ? '•' : ''}
                      </div>
                    );
                  })}
                </motion.div>

                {/* Security NPC Info Banner (never reveals PIN directly) */}
                <div className="mt-3.5 flex flex-col gap-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] p-3">
                  <div className="flex items-start gap-2">
                    <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[var(--fg)]">
                        {copy.pinGate.securityInfoTitle}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-[var(--muted)]">
                        {copy.pinGate.securityInfoDesc}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    data-sfx="bot"
                    onClick={() => {
                      clearPendingTimers();
                      closePinPrompt();
                      triggerNpcInteract('outdoor-security');
                    }}
                    className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--accent)] bg-[var(--surface-solid)] px-3 text-xs font-bold text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>{copy.pinGate.askSecurityBtn}</span>
                  </button>
                </div>

                {/* Status Feedback */}
                <p
                  className={`mt-2.5 min-h-[18px] text-center text-xs font-medium ${
                    status === 'error'
                      ? 'text-rose-600 dark:text-rose-400'
                      : status === 'success'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-[var(--muted)]'
                  }`}
                >
                  {status === 'error'
                    ? copy.pinGate.errMsg
                    : status === 'success'
                    ? copy.pinGate.okMsg
                    : copy.pinGate.idleMsg}
                </p>
              </div>

              {/* Vertical On-Screen 4-Digit Keypad */}
              <div className="grid grid-cols-3 gap-2">
                {keypadRows.flat().map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => pressDigit(num)}
                    disabled={status !== 'idle'}
                    className="font-mono-tech flex h-12 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--panel)] text-lg font-bold text-[var(--fg)] transition-all hover:border-[var(--accent)] hover:bg-[var(--surface)] active:scale-95 disabled:opacity-50 [@media(max-height:560px)]:h-11"
                  >
                    {num}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={handleClear}
                  disabled={status !== 'idle'}
                  className="flex h-12 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--panel)] text-xs font-semibold text-[var(--muted)] transition-all hover:border-[var(--accent)] hover:text-[var(--fg)] active:scale-95 disabled:opacity-50 [@media(max-height:560px)]:h-11"
                >
                  {copy.pinGate.clear}
                </button>

                <button
                  type="button"
                  onClick={() => pressDigit('0')}
                  disabled={status !== 'idle'}
                  className="font-mono-tech flex h-12 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--panel)] text-lg font-bold text-[var(--fg)] transition-all hover:border-[var(--accent)] hover:bg-[var(--surface)] active:scale-95 disabled:opacity-50 [@media(max-height:560px)]:h-11"
                >
                  0
                </button>

                <button
                  type="button"
                  onClick={handleBackspace}
                  disabled={status !== 'idle'}
                  aria-label={copy.pinGate.backspaceAria}
                  className="flex h-12 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[var(--muted)] transition-all hover:border-[var(--accent)] hover:text-[var(--fg)] active:scale-95 disabled:opacity-50 [@media(max-height:560px)]:h-11"
                >
                  <Delete className="h-5 w-5" />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
