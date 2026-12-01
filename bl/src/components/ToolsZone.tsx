import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { motion } from 'motion/react';
import { ImagePlus, Plus, RotateCcw, Search, Video, X } from 'lucide-react';
import { CATS, TOOLS } from '../data/bsdContent';
import { getLocalizedTools, getUiCopy, type NpcRoleId } from '../data/i18n';
import { useJourneyStore } from '../store/useJourneyStore';
import { renderToolPreviewSvg } from '../utils/toolPreviewSvg';
import { readAndCompressImageFile } from '../utils/imageUpload';
import { ViewSwipeStrip } from './SwipeNavigator';

const FOLLOWABLE_NPCS: readonly NpcRoleId[] = [
  'tools-staff',
  'operator-f1',
  'more-author',
  'project-engineer',
  'operator-m1',
  'operator-m2',
  'operator-f2',
  'main-staff',
  'guest-left',
  'guest-right',
  'coffee-barista',
];

export function ToolsZone() {
  const lang = useJourneyStore((s) => s.lang);
  const toolCategory = useJourneyStore((s) => s.toolCategory);
  const toolQuery = useJourneyStore((s) => s.toolQuery);
  const lastSwipeDirection = useJourneyStore((s) => s.lastSwipeDirection);
  const toolCustomImages = useJourneyStore((s) => s.toolCustomImages);
  const followNpcId = useJourneyStore((s) => s.followNpcId);
  const followSceneMode = useJourneyStore((s) => s.followSceneMode);
  const setToolCategory = useJourneyStore((s) => s.setToolCategory);
  const setToolQuery = useJourneyStore((s) => s.setToolQuery);
  const openToolModal = useJourneyStore((s) => s.openToolModal);
  const setToolCustomImage = useJourneyStore((s) => s.setToolCustomImage);
  const removeToolCustomImage = useJourneyStore((s) => s.removeToolCustomImage);
  const setFollowNpc = useJourneyStore((s) => s.setFollowNpc);
  const setFollowSceneMode = useJourneyStore((s) => s.setFollowSceneMode);
  const showToast = useJourneyStore((s) => s.showToast);

  const [selectedFollowNpc, setSelectedFollowNpc] = useState<NpcRoleId>('tools-staff');

  const copy = getUiCopy(lang);
  const localizedTools = useMemo(() => getLocalizedTools(lang), [lang]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetIdRef = useRef<string | null>(null);

  const triggerPhotoPicker = (toolId: string) => {
    uploadTargetIdRef.current = toolId;
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = uploadTargetIdRef.current;
    e.target.value = '';
    if (!file || !targetId) return;
    try {
      const compressed = await readAndCompressImageFile(file);
      setToolCustomImage(targetId, compressed);
    } catch (err) {
      showToast(err instanceof Error ? err.message : copy.toasts.loadImgFailed);
    }
  };

  const filteredTools = useMemo(() => {
    const q = toolQuery.trim().toLowerCase();
    return localizedTools.filter((t) => {
      const matchCat = toolCategory === 'Semua' || t.cat === toolCategory;
      const matchQ =
        !q ||
        `${t.name} ${t.cat} ${t.d} ${t.plat} ${t.f.join(' ')} ${t.u.join(' ')}`
          .toLowerCase()
          .includes(q);
      return matchCat && matchQ;
    });
  }, [localizedTools, toolCategory, toolQuery]);

  const allCategories = useMemo(() => ['Semua', ...CATS], []);
  const enterX = lastSwipeDirection !== 0 ? lastSwipeDirection * 38 : 0;

  return (
    <motion.section
      initial={{ opacity: 0, x: enterX, y: enterX ? 0 : 18 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, x: -enterX, y: enterX ? 0 : 12 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Zona Tools"
      className="pointer-events-none fixed inset-x-0 bottom-0 top-[calc(env(safe-area-inset-top)+3.5rem)] z-20 flex justify-center p-2 sm:p-4 lg:p-6"
    >
      <div className="pointer-events-auto flex h-full w-full max-w-7xl flex-col overflow-hidden rounded-2xl border-2 border-[var(--line)] bg-[var(--surface-solid)] shadow-2xl">
        {/* Header & Filters */}
        <div className="border-b border-[var(--line)] p-3 sm:p-4 lg:p-5">
          <div className="mb-2 flex flex-col gap-2 sm:mb-2.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-mono-tech text-xs font-bold tracking-wide text-[var(--accent)]">
              {copy.toolsZone.wingTag}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {/* AutoScene Follow NPC Picker */}
              <div
                data-no-swipe="true"
                className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--panel)] p-1"
              >
                <Video className="ml-1.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                <label htmlFor="tools-autoscene-select" className="sr-only">
                  {copy.toolsZone.followSelectLabel}
                </label>
                <select
                  id="tools-autoscene-select"
                  value={followNpcId ?? selectedFollowNpc}
                  onChange={(e) => {
                    const nextId = e.target.value as NpcRoleId;
                    setSelectedFollowNpc(nextId);
                    if (followNpcId) setFollowNpc(nextId);
                  }}
                  className="h-8 max-w-[11rem] rounded-lg bg-transparent px-1.5 text-xs font-semibold text-[var(--fg)] focus:outline-none sm:max-w-[14rem]"
                >
                  {FOLLOWABLE_NPCS.map((id) => (
                    <option key={id} value={id} className="bg-[var(--surface-solid)] text-[var(--fg)]">
                      {copy.npcs[id]?.personaTag ?? id}
                    </option>
                  ))}
                </select>
                <div
                  role="group"
                  aria-label="Follow Mode"
                  className="flex items-center rounded-lg border border-[var(--line)] bg-[var(--surface-solid)] p-0.5"
                >
                  <button
                    type="button"
                    aria-pressed={followSceneMode === 'auto'}
                    onClick={() => setFollowSceneMode('auto', Boolean(followNpcId))}
                    className={`h-7 whitespace-nowrap rounded-md px-2 text-[10px] font-bold transition-all ${
                      followSceneMode === 'auto'
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                        : 'text-[var(--muted)] hover:text-[var(--fg)]'
                    }`}
                  >
                    {copy.followModes.autoScene}
                  </button>
                  <button
                    type="button"
                    aria-pressed={followSceneMode === 'manual'}
                    onClick={() => setFollowSceneMode('manual', Boolean(followNpcId))}
                    className={`h-7 whitespace-nowrap rounded-md px-2 text-[10px] font-bold transition-all ${
                      followSceneMode === 'manual'
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                        : 'text-[var(--muted)] hover:text-[var(--fg)]'
                    }`}
                  >
                    {copy.followModes.manualScene}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setFollowNpc(selectedFollowNpc)}
                  className="flex h-8 items-center gap-1 whitespace-nowrap rounded-lg bg-[var(--accent)] px-2.5 text-xs font-bold text-[var(--accent-ink)] shadow-sm transition-transform active:scale-95"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{copy.toolsZone.followNpcBtn}</span>
                </button>
                {followNpcId && (
                  <button
                    type="button"
                    onClick={() => setFollowNpc(null)}
                    aria-label={copy.toolsZone.followCloseAria}
                    className="glass-chip glass-touch flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--fg)] hover:text-rose-500"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <ViewSwipeStrip />
            </div>
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--fg)] sm:text-2xl">
                {copy.toolsZone.heading}
              </h2>
              <p className="mt-1 hidden text-xs font-medium text-[var(--fg)]/90 sm:block sm:text-sm">
                {copy.toolsZone.subheading}
              </p>
            </div>

            <div className="flex w-full items-center gap-2 rounded-xl border-2 border-[var(--line)] bg-[var(--panel)] px-3 sm:w-72 lg:w-80 focus-within:border-[var(--accent)]">
              <Search className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <label htmlFor="tool-search-input" className="sr-only">
                {copy.toolsZone.searchAria}
              </label>
              <input
                id="tool-search-input"
                type="search"
                value={toolQuery}
                onChange={(e) => setToolQuery(e.target.value)}
                placeholder={copy.toolsZone.searchPlaceholder}
                className="h-10 w-full min-w-0 bg-transparent text-sm font-medium text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none"
              />
              {toolQuery && (
                <button
                  type="button"
                  onClick={() => setToolQuery('')}
                  aria-label={copy.toolsZone.clearSearchAria}
                  className="text-[var(--fg)] hover:text-[var(--accent)]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Interactive Category Filter Bar */}
          <div
            role="group"
            aria-label="Filter kategori"
            data-no-swipe="true"
            className="bsd-scroll mt-3 flex gap-1.5 overflow-x-auto pb-1"
          >
            {allCategories.map((cat) => {
              const active = toolCategory === cat;
              const label = cat === 'Semua' ? copy.toolsZone.allCategory : cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setToolCategory(cat)}
                  className={`h-9 shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_0_12px_color-mix(in_srgb,var(--accent)_40%,transparent)]'
                      : 'glass-chip glass-touch border border-[var(--line)] text-[var(--fg)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <p
            className="font-mono-tech mt-2 text-xs font-semibold text-[var(--fg)] tabular-nums"
            aria-live="polite"
          >
            {copy.toolsZone.showingPrefix} {filteredTools.length} {copy.toolsZone.ofWord} {TOOLS.length}{' '}
            {copy.toolsZone.toolUnit}
          </p>
        </div>

        {/* Tool Cards Grid */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          aria-label={copy.toolsZone.ownPhoto}
          className="hidden"
        />
        <div className="bsd-scroll flex-1 overflow-y-auto p-3 pb-[calc(env(safe-area-inset-bottom)+5.5rem)] sm:p-5 sm:pb-6">
          {filteredTools.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <p className="text-sm font-medium text-[var(--fg)]">
                {copy.toolsZone.emptyMsg}
              </p>
              <button
                type="button"
                onClick={() => {
                  setToolCategory('Semua');
                  setToolQuery('');
                }}
                className="glass-chip glass-touch mt-3 h-10 rounded-xl border border-[var(--line)] px-4 text-xs font-bold text-[var(--fg)]"
              >
                {copy.toolsZone.resetFilter}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {filteredTools.map((tool) => {
                const customImg = toolCustomImages[tool.id];
                return (
                <article
                  key={tool.id}
                  className="group flex flex-col overflow-hidden rounded-xl border-2 border-[var(--line)] bg-[var(--panel)] transition-transform duration-200 hover:-translate-y-1 hover:border-[var(--accent)]"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--line)] bg-[var(--bg)]">
                    {customImg ? (
                      <img
                        src={customImg}
                        alt={tool.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div
                        className="h-full w-full [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
                        dangerouslySetInnerHTML={{ __html: renderToolPreviewSvg(tool) }}
                      />
                    )}
                    <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => triggerPhotoPicker(tool.id)}
                        aria-label={`${customImg ? copy.toolsZone.replacePhoto : copy.toolsZone.ownPhoto} ${tool.name}`}
                        className="glass-chip glass-touch flex h-9 items-center gap-1.5 rounded-lg border border-[var(--line)] px-2.5 text-[11px] font-bold text-[var(--fg)] shadow sm:h-8"
                      >
                        <ImagePlus className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>{customImg ? copy.toolsZone.replacePhoto : copy.toolsZone.ownPhoto}</span>
                      </button>
                      {customImg && (
                        <button
                          type="button"
                          onClick={() => removeToolCustomImage(tool.id)}
                          aria-label={`${copy.toolsZone.resetPhotoAria} ${tool.name}`}
                          title={copy.toolsZone.resetPhotoAria}
                          className="glass-chip glass-touch flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--fg)] shadow hover:border-rose-500 hover:text-rose-600 dark:hover:border-rose-400 dark:hover:text-rose-400 sm:h-8 sm:w-8"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col gap-2.5 p-4">
                    <div className="font-mono-tech flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[var(--fg)]">
                      <span className="rounded bg-[var(--accent)]/15 px-1.5 py-0.5 font-bold text-[var(--accent)]">
                        {tool.cat}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{tool.st}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tool.plat}</span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-[var(--fg)]">
                      {tool.name}
                    </h3>

                    <p className="text-xs leading-relaxed text-[var(--fg)] sm:text-sm">
                      {tool.d}
                    </p>

                    <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-solid)] p-2.5">
                      <p className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
                        {copy.toolsZone.specificFeatures}
                      </p>
                      <ul className="mt-1 space-y-1 text-xs font-medium text-[var(--fg)]">
                        {tool.f.map((feat) => (
                          <li key={feat} className="flex items-start gap-1.5">
                            <span
                              aria-hidden="true"
                              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent2)]"
                            />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-auto pt-1">
                      <button
                        type="button"
                        onClick={() => openToolModal(tool.id)}
                        className="glass-chip glass-touch h-10 w-full rounded-lg border border-[var(--line)] px-4 text-xs font-bold text-[var(--fg)] group-hover:border-[var(--accent)] sm:h-9"
                      >
                        {copy.toolsZone.detailBtn}
                      </button>
                    </div>
                  </div>
                </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </motion.section>
  );
}
