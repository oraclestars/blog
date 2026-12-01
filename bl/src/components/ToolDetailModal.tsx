import { useEffect, useRef, type ChangeEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, ImagePlus, RotateCcw, Share2, X } from 'lucide-react';
import { TOOLS } from '../data/bsdContent';
import { getUiCopy, localizeTool } from '../data/i18n';
import { useJourneyStore } from '../store/useJourneyStore';
import { renderToolPreviewSvg } from '../utils/toolPreviewSvg';
import { readAndCompressImageFile } from '../utils/imageUpload';

export function ToolDetailModal() {
  const lang = useJourneyStore((s) => s.lang);
  const selectedToolId = useJourneyStore((s) => s.selectedToolId);
  const toolCustomImages = useJourneyStore((s) => s.toolCustomImages);
  const openToolModal = useJourneyStore((s) => s.openToolModal);
  const openArticle = useJourneyStore((s) => s.openArticle);
  const navigateZone = useJourneyStore((s) => s.navigateZone);
  const setToolCustomImage = useJourneyStore((s) => s.setToolCustomImage);
  const removeToolCustomImage = useJourneyStore((s) => s.removeToolCustomImage);
  const showToast = useJourneyStore((s) => s.showToast);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const copy = getUiCopy(lang);

  const currentIdx = selectedToolId
    ? TOOLS.findIndex((t) => t.id === selectedToolId)
    : -1;
  const rawTool = currentIdx >= 0 ? TOOLS[currentIdx] : null;
  const tool = rawTool ? localizeTool(rawTool, lang) : null;

  useEffect(() => {
    if (!tool) return;
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape') {
        openToolModal(null);
      } else if (e.key === 'ArrowLeft') {
        const prev = TOOLS[(currentIdx - 1 + TOOLS.length) % TOOLS.length];
        openToolModal(prev.id);
      } else if (e.key === 'ArrowRight') {
        const next = TOOLS[(currentIdx + 1) % TOOLS.length];
        openToolModal(next.id);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tool, currentIdx, openToolModal]);

  const handleCopyShareLink = async () => {
    if (!tool) return;
    const path = `/blog/${encodeURIComponent(tool.id)}`;
    const url = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`${copy.toolDetail.copiedLink}: ${path}`);
    } catch {
      showToast(`URL: ${path}`);
    }
  };

  return (
    <AnimatePresence>
      {tool && (
        <motion.div
          key="tool-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) openToolModal(null);
          }}
        >
          <motion.div
            key={tool.id}
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="tool-detail-title"
            className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface-solid)] text-[var(--fg)] shadow-2xl"
          >
            {/* Title bar */}
            <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3 sm:px-5">
              <div className="font-mono-tech flex min-w-0 items-center gap-2 text-xs text-[var(--muted)]">
                <span className="truncate">C:\BSD\tools\{tool.id}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="glass-chip glass-touch flex h-10 items-center gap-1.5 rounded-lg border border-[var(--line)] px-3 text-xs font-medium text-[var(--fg)] sm:h-9"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{copy.toolDetail.share}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openToolModal(null)}
                  aria-label={copy.toolDetail.closeAria}
                  className="glass-chip glass-touch flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)] sm:h-9 sm:w-9"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="bsd-scroll flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-[1.05fr_1fr] md:items-start lg:gap-7">
                <div className="md:sticky md:top-0">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    aria-label={copy.toolDetail.uploadPhoto}
                    className="hidden"
                    onChange={async (e: ChangeEvent<HTMLInputElement>) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file || !tool) return;
                      try {
                        const compressed = await readAndCompressImageFile(file);
                        setToolCustomImage(tool.id, compressed);
                      } catch (err) {
                        showToast(err instanceof Error ? err.message : copy.toasts.loadImgFailed);
                      }
                    }}
                  />
                  <figure className="aspect-[16/10] w-full overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--bg)]">
                    {toolCustomImages[tool.id] ? (
                      <img
                        src={toolCustomImages[tool.id]}
                        alt={tool.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div
                        className="h-full w-full [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
                        dangerouslySetInnerHTML={{ __html: renderToolPreviewSvg(tool) }}
                      />
                    )}
                  </figure>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 text-xs font-bold text-[var(--accent-ink)] transition-transform hover:-translate-y-0.5"
                    >
                      <ImagePlus className="h-4 w-4" />
                      <span>
                        {toolCustomImages[tool.id]
                          ? copy.toolDetail.replacePhoto
                          : copy.toolDetail.uploadPhoto}
                      </span>
                    </button>
                    {toolCustomImages[tool.id] && (
                      <button
                        type="button"
                        onClick={() => removeToolCustomImage(tool.id)}
                        className="glass-chip glass-touch flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--line)] px-3 text-xs font-semibold text-[var(--fg)] hover:border-rose-500 hover:text-rose-600 dark:hover:border-rose-400 dark:hover:text-rose-400"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>{copy.toolDetail.reset}</span>
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const slug = tool.id;
                      openToolModal(null);
                      navigateZone('more', 'blog');
                      openArticle(slug);
                    }}
                    className="glass-chip glass-touch mt-2 h-10 w-full rounded-xl border border-[var(--line)] text-xs font-semibold text-[var(--fg)]"
                  >
                    {copy.toolDetail.openAsArticle}
                  </button>
                </div>

                <div>
                  <div className="font-mono-tech flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--fg)]">
                    <span className="rounded bg-[var(--accent)]/15 px-2 py-0.5 font-bold text-[var(--accent)]">
                      {tool.cat}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{tool.st}</span>
                    <span aria-hidden="true">·</span>
                    <span>{tool.plat}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums text-[var(--accent2)]">
                      Tool {currentIdx + 1} {copy.toolDetail.toolIndexOf} {TOOLS.length}
                    </span>
                  </div>

                  <h3
                    id="tool-detail-title"
                    className="mt-2 font-display text-2xl font-bold text-[var(--fg)] sm:text-3xl"
                  >
                    {tool.name}
                  </h3>

                  <p className="mt-3 text-sm font-medium leading-relaxed text-[var(--fg)]">
                    {tool.d}
                  </p>

                  <div className="mt-4 rounded-xl border-2 border-[var(--line)] bg-[var(--panel)] p-3.5">
                    <h4 className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                      {copy.toolDetail.specificFeatures}
                    </h4>
                    <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm font-medium text-[var(--fg)]">
                      {tool.f.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-3 rounded-xl border-2 border-[var(--line)] bg-[var(--panel)] p-3.5">
                    <h4 className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[var(--accent2)]">
                      {copy.toolDetail.howToUse}
                    </h4>
                    <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm font-medium text-[var(--fg)]">
                      {tool.u.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  </div>

                  <div className="mt-3 rounded-xl border-2 border-[var(--accent)]/45 bg-[var(--panel)] p-3.5 text-xs font-medium leading-relaxed text-[var(--fg)] sm:text-sm">
                    <strong className="font-bold text-[var(--accent)]">
                      {copy.toolDetail.securityNote}{' '}
                    </strong>
                    {tool.n}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Prev/Next */}
            <div className="flex items-center justify-between gap-3 border-t border-[var(--line)] px-4 py-3 sm:px-5">
              <button
                type="button"
                onClick={() => {
                  const prev = TOOLS[(currentIdx - 1 + TOOLS.length) % TOOLS.length];
                  openToolModal(prev.id);
                }}
                className="glass-chip glass-touch flex h-10 items-center gap-1.5 rounded-xl border border-[var(--line)] px-4 text-xs font-semibold text-[var(--fg)]"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>{copy.toolDetail.prev}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = TOOLS[(currentIdx + 1) % TOOLS.length];
                  openToolModal(next.id);
                }}
                className="glass-chip glass-touch flex h-10 items-center gap-1.5 rounded-xl border border-[var(--line)] px-4 text-xs font-semibold text-[var(--fg)]"
              >
                <span>{copy.toolDetail.next}</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
