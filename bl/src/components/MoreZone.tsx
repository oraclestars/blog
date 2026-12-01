import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FileText,
  Mail,
  MessageCircle,
  Pause,
  Play,
  Scale,
  Search,
  Share2,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  CATS,
  HERO_IDENTITY,
  TESTIMONIALS,
  TOOLS,
} from '../data/bsdContent';
import {
  ALL_IN_ONE_BOOTSTRAP,
  DOC_CATEGORIES,
  DOC_INSTALL_ENTRIES,
  OS_RUNTIMES,
  type DocStackCategory,
  type OsRuntimeId,
} from '../data/docsInstallData';
import {
  getLocalizedContacts,
  getLocalizedLead,
  getLocalizedRules,
  getLocalizedSecurityChecklist,
  getLocalizedTools,
  getLocalizedUsageSteps,
  getUiCopy,
} from '../data/i18n';
import { useJourneyStore, type MoreSubSection } from '../store/useJourneyStore';
import { renderToolPreviewSvg } from '../utils/toolPreviewSvg';
import { soundEngine } from '../utils/sound';
import { ViewSwipeStrip } from './SwipeNavigator';

function detectInitialOsRuntime(): OsRuntimeId {
  if (typeof navigator === 'undefined') return 'linux';
  const ua = (navigator.userAgent || '').toLowerCase();
  if (ua.includes('android')) return 'termux';
  if (ua.includes('windows')) return 'windows';
  if (ua.includes('mac os') || ua.includes('macintosh')) return 'macos';
  return 'linux';
}

const TAB_ICON_MAP = {
  blog: BookOpen,
  docs: FileText,
  rules: Scale,
  security: ShieldCheck,
  contact: Mail,
  testimonials: MessageCircle,
} as const;

export function MoreZone() {
  const lang = useJourneyStore((s) => s.lang);
  const moreSubSection = useJourneyStore((s) => s.moreSubSection);
  const setMoreSubSection = useJourneyStore((s) => s.setMoreSubSection);
  const selectedArticleSlug = useJourneyStore((s) => s.selectedArticleSlug);
  const openArticle = useJourneyStore((s) => s.openArticle);
  const blogCategory = useJourneyStore((s) => s.blogCategory);
  const blogQuery = useJourneyStore((s) => s.blogQuery);
  const setBlogCategory = useJourneyStore((s) => s.setBlogCategory);
  const setBlogQuery = useJourneyStore((s) => s.setBlogQuery);
  const checkedSecurity = useJourneyStore((s) => s.checkedSecurity);
  const toggleSecurityItem = useJourneyStore((s) => s.toggleSecurityItem);
  const myTestimonials = useJourneyStore((s) => s.myTestimonials);
  const addTestimonial = useJourneyStore((s) => s.addTestimonial);
  const clearMyTestimonials = useJourneyStore((s) => s.clearMyTestimonials);
  const toolCustomImages = useJourneyStore((s) => s.toolCustomImages);
  const showToast = useJourneyStore((s) => s.showToast);

  const [cName, setCName] = useState('');
  const [cMsg, setCMsg] = useState('');
  const [marqueePaused, setMarqueePaused] = useState(false);
  const [selectedOs, setSelectedOs] = useState<OsRuntimeId>(() => detectInitialOsRuntime());
  const [docCategory, setDocCategory] = useState<'all' | DocStackCategory>('all');
  const [docQuery, setDocQuery] = useState('');
  const [copiedBlockId, setCopiedBlockId] = useState<string | null>(null);
  const [showFullScript, setShowFullScript] = useState(false);

  const copy = getUiCopy(lang);
  const localizedTools = useMemo(() => getLocalizedTools(lang), [lang]);
  const localizedLead = useMemo(() => getLocalizedLead(lang), [lang]);
  const localizedUsageSteps = useMemo(() => getLocalizedUsageSteps(lang), [lang]);
  const localizedRules = useMemo(() => getLocalizedRules(lang), [lang]);
  const localizedSecurity = useMemo(() => getLocalizedSecurityChecklist(lang), [lang]);
  const localizedContacts = useMemo(() => getLocalizedContacts(lang), [lang]);

  const moreTabs: Array<{ id: MoreSubSection; label: string }> = [
    { id: 'overview', label: copy.moreZone.tabs.overview },
    { id: 'blog', label: copy.moreZone.tabs.blog },
    { id: 'docs', label: copy.moreZone.tabs.docs },
    { id: 'rules', label: copy.moreZone.tabs.rules },
    { id: 'security', label: copy.moreZone.tabs.security },
    { id: 'contact', label: copy.moreZone.tabs.contact },
    { id: 'testimonials', label: copy.moreZone.tabs.testimonials },
  ];

  const activeArticle = useMemo(
    () =>
      selectedArticleSlug
        ? localizedTools.find((t) => t.id === selectedArticleSlug) ?? null
        : null,
    [localizedTools, selectedArticleSlug]
  );

  const filteredArticles = useMemo(() => {
    const q = blogQuery.trim().toLowerCase();
    return localizedTools.filter((t) => {
      const matchCat = blogCategory === 'Semua' || t.cat === blogCategory;
      const matchQ =
        !q || `${t.name} ${t.cat} ${t.d} ${t.id}`.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [localizedTools, blogCategory, blogQuery]);

  const filteredDocEntries = useMemo(() => {
    const q = docQuery.trim().toLowerCase();
    return DOC_INSTALL_ENTRIES.filter((entry) => {
      const matchCat = docCategory === 'all' || entry.category === docCategory;
      const matchQ =
        !q ||
        `${entry.title} ${entry.tags} ${entry.summary[lang]} ${entry.commands[selectedOs]}`
          .toLowerCase()
          .includes(q);
      return matchCat && matchQ;
    });
  }, [docCategory, docQuery, lang, selectedOs]);

  const allTestimonials = useMemo(
    () => [...TESTIMONIALS, ...myTestimonials],
    [myTestimonials]
  );

  const handleCopy = async (text: string, label: string, blockId?: string) => {
    try {
      await navigator.clipboard.writeText(text);
      soundEngine.play('ok');
      showToast(`${copy.moreZone.copiedToast}: ${label}`);
      if (blockId) {
        setCopiedBlockId(blockId);
        window.setTimeout(() => {
          setCopiedBlockId((cur) => (cur === blockId ? null : cur));
        }, 1600);
      }
    } catch {
      showToast(label);
    }
  };

  const handleShareArticle = async (slug: string) => {
    const url = `${window.location.origin}/blog/${encodeURIComponent(slug)}`;
    await handleCopy(url, url);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Zona More"
      className="pointer-events-none fixed inset-x-0 bottom-0 top-[calc(env(safe-area-inset-top)+3.5rem)] z-20 flex justify-center p-2 sm:p-4 lg:p-6"
    >
      <div className="pointer-events-auto flex h-full w-full max-w-7xl flex-col overflow-hidden rounded-2xl border-2 border-[var(--line)] bg-[var(--surface-solid)] shadow-2xl">
        {/* Top Sub-Navigation */}
        <div className="border-b border-[var(--line)] p-3 sm:p-4 lg:p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-mono-tech text-[11px] font-bold text-[var(--accent)] sm:text-xs">
                {copy.moreZone.wingTag}
              </p>
              <h2 className="mt-0.5 font-display text-lg font-bold text-[var(--fg)] sm:text-2xl">
                {copy.moreZone.heading}
              </h2>
            </div>
            <ViewSwipeStrip />
          </div>

          <div
            role="tablist"
            aria-label="Bagian More"
            className="bsd-scroll mt-3 flex gap-1.5 overflow-x-auto pb-1"
          >
            {moreTabs.map((tab) => {
              const active = moreSubSection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    openArticle(null);
                    setMoreSubSection(tab.id);
                  }}
                  className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-lg px-3.5 text-xs font-bold transition-all sm:h-9 sm:min-h-0 ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_0_12px_color-mix(in_srgb,var(--accent)_40%,transparent)]'
                      : 'glass-chip glass-touch border border-[var(--line)] text-[var(--fg)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Body */}
        <div className="bsd-scroll flex-1 overflow-y-auto p-3 pb-[calc(env(safe-area-inset-bottom)+5.5rem)] sm:p-5 sm:pb-6 lg:p-6">
          {/* OVERVIEW */}
          {moreSubSection === 'overview' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {copy.moreZone.overviewCards.map((card) => {
                const Icon = TAB_ICON_MAP[card.id];
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setMoreSubSection(card.id)}
                    className="glass-chip glass-touch flex flex-col items-start rounded-2xl border-2 border-[var(--line)] p-5 text-left"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-solid)] text-[var(--accent)]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-3 font-display text-lg font-bold text-[var(--fg)]">
                      {card.title}
                    </h3>
                    <p className="mt-1.5 text-xs font-medium leading-relaxed text-[var(--fg)]/90 sm:text-sm">
                      {card.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {/* BLOG / ARTICLE DISCOVERY */}
          {moreSubSection === 'blog' && (
            <div>
              {activeArticle ? (
                <article className="mx-auto max-w-4xl">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-4">
                    <button
                      type="button"
                      onClick={() => openArticle(null)}
                      className="glass-chip glass-touch flex h-10 items-center gap-1.5 rounded-lg border border-[var(--line)] px-3 text-xs font-semibold text-[var(--fg)] sm:h-9"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>{copy.moreZone.backToArticles}</span>
                    </button>

                    <button
                      type="button"
                      data-sfx="ok"
                      onClick={() => handleShareArticle(activeArticle.id)}
                      className="flex h-10 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-ink)] shadow-[0_0_12px_color-mix(in_srgb,var(--accent)_40%,transparent)] transition-all sm:h-9"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>{copy.moreZone.copyUrl}</span>
                    </button>
                  </div>

                  <div className="mt-5">
                    <div className="font-mono-tech flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--fg)]">
                      <span className="rounded bg-[var(--accent)]/15 px-2 py-0.5 font-bold text-[var(--accent)]">
                        {activeArticle.cat}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {copy.moreZone.slugPrefix} {activeArticle.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{activeArticle.st}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeArticle.plat}</span>
                    </div>

                    <h3 className="mt-2 font-display text-2xl font-bold text-[var(--fg)] sm:text-4xl">
                      {activeArticle.name}
                    </h3>

                    <div className="mx-auto mt-5 aspect-[16/10] w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--bg)]">
                      {toolCustomImages[activeArticle.id] ? (
                        <img
                          src={toolCustomImages[activeArticle.id]}
                          alt={activeArticle.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div
                          className="h-full w-full [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
                          dangerouslySetInnerHTML={{
                            __html: renderToolPreviewSvg(activeArticle),
                          }}
                        />
                      )}
                    </div>

                    <p className="mt-5 text-base font-medium leading-relaxed text-[var(--fg)]">
                      {activeArticle.d}
                    </p>

                    <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
                      <div className="rounded-xl border-2 border-[var(--line)] bg-[var(--panel)] p-4">
                        <h4 className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                          {copy.toolDetail.specificFeatures}
                        </h4>
                        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm font-medium text-[var(--fg)]">
                          {activeArticle.f.map((x) => (
                            <li key={x}>{x}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-xl border-2 border-[var(--line)] bg-[var(--panel)] p-4">
                        <h4 className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[var(--accent2)]">
                          {copy.toolDetail.howToUse}
                        </h4>
                        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm font-medium text-[var(--fg)]">
                          {activeArticle.u.map((x) => (
                            <li key={x}>{x}</li>
                          ))}
                        </ol>
                      </div>
                    </div>

                    <div className="mt-5 rounded-xl border-2 border-[var(--accent)]/45 bg-[var(--panel)] p-4 text-sm font-medium text-[var(--fg)]">
                      <strong className="font-bold text-[var(--accent)]">
                        {copy.toolDetail.securityNote}{' '}
                      </strong>
                      {activeArticle.n}
                    </div>
                  </div>
                </article>
              ) : (
                <div>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[var(--fg)]">
                        {copy.moreZone.catalogTitle} ({TOOLS.length})
                      </h3>
                      <p className="text-xs font-medium text-[var(--fg)]/90">
                        {copy.moreZone.catalogDesc}
                      </p>
                    </div>

                    <div className="flex w-full items-center gap-2 rounded-xl border-2 border-[var(--line)] bg-[var(--panel)] px-3 sm:w-72">
                      <Search className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <input
                        type="search"
                        value={blogQuery}
                        onChange={(e) => setBlogQuery(e.target.value)}
                        placeholder={copy.moreZone.searchPlaceholder}
                        aria-label={copy.moreZone.searchPlaceholder}
                        className="h-10 w-full min-w-0 bg-transparent text-sm font-medium text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="bsd-scroll mt-3 flex gap-1.5 overflow-x-auto pb-2">
                    {['Semua', ...CATS].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setBlogCategory(cat)}
                        className={`h-9 shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-all sm:h-8 ${
                          blogCategory === cat
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_0_12px_color-mix(in_srgb,var(--accent)_40%,transparent)]'
                            : 'glass-chip glass-touch border border-[var(--line)] text-[var(--fg)]'
                        }`}
                      >
                        {cat === 'Semua' ? copy.toolsZone.allCategory : cat}
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                    {filteredArticles.map((art) => (
                      <article
                        key={art.id}
                        className="flex flex-col overflow-hidden rounded-xl border-2 border-[var(--line)] bg-[var(--panel)] transition-transform hover:-translate-y-1 hover:border-[var(--accent)]"
                      >
                        <div className="aspect-[16/10] w-full overflow-hidden border-b border-[var(--line)] bg-[var(--bg)]">
                          {toolCustomImages[art.id] ? (
                            <img
                              src={toolCustomImages[art.id]}
                              alt={art.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div
                              className="h-full w-full [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
                              dangerouslySetInnerHTML={{
                                __html: renderToolPreviewSvg(art),
                              }}
                            />
                          )}
                        </div>
                        <div className="flex flex-1 flex-col p-4">
                          <div className="font-mono-tech flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[var(--fg)]">
                            <span className="font-bold text-[var(--accent)]">
                              {art.cat}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>/{art.id}</span>
                          </div>
                          <h4 className="mt-1.5 font-display text-lg font-bold text-[var(--fg)]">
                            {art.name}
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-[var(--fg)]">
                            {art.d}
                          </p>
                          <ul className="mt-2.5 space-y-1 rounded-lg border border-[var(--line)] bg-[var(--surface-solid)] p-2 text-[11px] font-medium text-[var(--fg)]">
                            {art.f.slice(0, 2).map((feat) => (
                              <li key={feat} className="truncate">
                                • {feat}
                              </li>
                            ))}
                          </ul>
                          <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                            <button
                              type="button"
                              onClick={() => openArticle(art.id)}
                              className="h-10 rounded-lg bg-[var(--accent)] px-3.5 text-xs font-bold text-[var(--accent-ink)] shadow-[0_0_12px_color-mix(in_srgb,var(--accent)_38%,transparent)] transition-all hover:brightness-110 sm:h-9"
                            >
                              {copy.moreZone.readArticle}
                            </button>
                            <button
                              type="button"
                              data-sfx="ok"
                              onClick={() => handleShareArticle(art.id)}
                              aria-label={`${copy.moreZone.shareAria} ${art.name}`}
                              className="glass-chip glass-touch flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--fg)] sm:h-9 sm:w-9"
                            >
                              <Share2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* DOCUMENTATION / USAGE & ALL-IN-ONE INSTALL HUB */}
          {moreSubSection === 'docs' && (
            <div className="space-y-8">
              <div>
                <h3 className="font-display text-xl font-bold text-[var(--fg)]">
                  {copy.moreZone.docsHeading}
                </h3>
                <p className="mt-1 text-sm font-medium text-[var(--fg)]">
                  {copy.moreZone.docsSubheading}
                </p>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {localizedUsageSteps.map((step, i) => (
                    <div
                      key={step.title}
                      className="rounded-xl border-2 border-[var(--line)] bg-[var(--panel)] p-5"
                    >
                      <div className="font-mono-tech flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-xs font-bold text-[var(--accent-ink)]">
                        {i + 1}
                      </div>
                      <h4 className="mt-3 font-display text-base font-bold text-[var(--fg)]">
                        {step.title}
                      </h4>
                      <p className="mt-1.5 text-xs font-medium leading-relaxed text-[var(--fg)] sm:text-sm">
                        {step.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* All-in-One Quick Install Copy/Paste Hub */}
              <div className="border-t border-[var(--line)] pt-6">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                  <div className="max-w-3xl">
                    <div className="font-mono-tech flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                      <Terminal className="h-4 w-4 shrink-0" />
                      <span>{copy.moreZone.osRuntimeLabel}</span>
                    </div>
                    <h3 className="mt-1 font-display text-xl font-bold text-[var(--fg)]">
                      {copy.moreZone.installGuideTitle}
                    </h3>
                    <p className="mt-1 text-xs font-medium leading-relaxed text-[var(--fg)]/90 sm:text-sm">
                      {copy.moreZone.installGuideSub}
                    </p>
                  </div>

                  <div className="flex w-full items-center gap-2 rounded-xl border-2 border-[var(--line)] bg-[var(--panel)] px-3 lg:w-80">
                    <Search className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <input
                      type="search"
                      value={docQuery}
                      onChange={(e) => setDocQuery(e.target.value)}
                      placeholder={copy.moreZone.searchDocsPlaceholder}
                      aria-label={copy.moreZone.searchDocsPlaceholder}
                      className="h-10 w-full min-w-0 bg-transparent text-xs font-medium text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none sm:text-sm"
                    />
                  </div>
                </div>

                {/* OS Runtime Selector */}
                <div
                  role="tablist"
                  aria-label={copy.moreZone.osRuntimeLabel}
                  className="bsd-scroll mt-4 flex gap-2 overflow-x-auto pb-1"
                >
                  {OS_RUNTIMES.map((os) => {
                    const active = selectedOs === os.id;
                    return (
                      <button
                        key={os.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedOs(os.id)}
                        className={`flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-4 text-xs font-bold transition-all ${
                          active
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_0_12px_color-mix(in_srgb,var(--accent)_40%,transparent)]'
                            : 'glass-chip glass-touch border border-[var(--line)] text-[var(--fg)]'
                        }`}
                      >
                        <span>{os.label}</span>
                        <span
                          className={`font-mono-tech text-[10px] font-semibold ${
                            active ? 'opacity-90' : 'text-[var(--muted)]'
                          }`}
                        >
                          ({os.pkgMgr})
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Stack Category Strip */}
                <div className="bsd-scroll mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
                  {DOC_CATEGORIES.map((cat) => {
                    const active = docCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setDocCategory(cat.id)}
                        className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-all sm:min-h-[34px] ${
                          active
                            ? 'bg-[var(--accent2)] text-[var(--accent-ink)] shadow-[0_0_10px_color-mix(in_srgb,var(--accent2)_35%,transparent)]'
                            : 'glass-chip glass-touch border border-[var(--line)] text-[var(--fg)]'
                        }`}
                      >
                        {cat.label[lang]}
                      </button>
                    );
                  })}
                </div>

                {/* All-in-One OS Bootstrap Script Card */}
                <div className="mt-4 rounded-2xl border-2 border-[var(--accent)]/45 bg-[var(--panel)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                        {copy.moreZone.allInOneLabel} · {OS_RUNTIMES.find((o) => o.id === selectedOs)?.label}
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-[var(--muted)]">
                        {OS_RUNTIMES.find((o) => o.id === selectedOs)?.pkgMgr}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowFullScript((v) => !v)}
                        className="glass-chip glass-touch flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--line)] px-3 text-xs font-semibold text-[var(--fg)] sm:min-h-[36px]"
                      >
                        {showFullScript ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                        <span>{showFullScript ? 'Hide Script' : 'Preview Script'}</span>
                      </button>
                      <button
                        type="button"
                        data-sfx="ok"
                        onClick={() =>
                          handleCopy(
                            ALL_IN_ONE_BOOTSTRAP[selectedOs],
                            `${selectedOs.toUpperCase()} All-in-One Script`,
                            `all-${selectedOs}`
                          )
                        }
                        className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-xs font-bold text-[var(--accent-ink)] shadow-[0_0_12px_color-mix(in_srgb,var(--accent)_40%,transparent)] transition-all sm:min-h-[36px]"
                      >
                        {copiedBlockId === `all-${selectedOs}` ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {copiedBlockId === `all-${selectedOs}`
                            ? copy.moreZone.copiedCmdBtn
                            : copy.moreZone.copyAllBtn}
                        </span>
                      </button>
                    </div>
                  </div>

                  {showFullScript && (
                    <pre className="bsd-scroll mt-3 max-h-64 overflow-auto rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 font-mono-tech text-[11px] leading-relaxed text-[var(--fg)]">
                      <code>{ALL_IN_ONE_BOOTSTRAP[selectedOs]}</code>
                    </pre>
                  )}
                </div>

                {/* Authorized Lab Note */}
                <p className="mt-3 rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3.5 py-2.5 text-xs font-medium text-[var(--fg)]/90">
                  {copy.moreZone.reverseLegalNote}
                </p>

                {/* Individual Copy/Paste Stack Cards */}
                <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {filteredDocEntries.map((entry) => {
                    const blockId = `${entry.id}-${selectedOs}`;
                    const cmdText = entry.commands[selectedOs];
                    const isCopied = copiedBlockId === blockId;
                    return (
                      <article
                        key={entry.id}
                        className="flex flex-col justify-between rounded-2xl border-2 border-[var(--line)] bg-[var(--panel)] p-4"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="font-display text-base font-bold text-[var(--fg)]">
                                {entry.title}
                              </h4>
                              <p className="mt-0.5 font-mono-tech text-[11px] font-medium text-[var(--accent)]">
                                {entry.tags.split(' ').slice(0, 6).join(' · ')}
                              </p>
                            </div>
                            <button
                              type="button"
                              data-sfx="ok"
                              onClick={() => handleCopy(cmdText, entry.title, blockId)}
                              aria-label={`${copy.moreZone.copyCmdBtn} ${entry.title}`}
                              className="glass-chip glass-touch flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-[var(--line)] px-3 text-xs font-bold text-[var(--fg)] sm:min-h-[36px]"
                            >
                              {isCopied ? (
                                <Check className="h-3.5 w-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {isCopied
                                  ? copy.moreZone.copiedCmdBtn
                                  : copy.moreZone.copyCmdBtn}
                              </span>
                            </button>
                          </div>

                          <p className="mt-2 text-xs font-medium leading-relaxed text-[var(--fg)]/90">
                            {entry.summary[lang]}
                          </p>
                        </div>

                        <pre className="bsd-scroll mt-3 overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 font-mono-tech text-[11px] leading-relaxed text-[var(--fg)]">
                          <code>{cmdText}</code>
                        </pre>
                      </article>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ABOUT & RULES */}
          {moreSubSection === 'rules' && (
            <div className="space-y-6">
              <div className="rounded-2xl border-2 border-[var(--line)] bg-[var(--panel)] p-5">
                <p className="font-mono-tech text-xs font-bold text-[var(--accent)]">
                  {copy.moreZone.aboutPrefix} {HERO_IDENTITY.legacyBrand}
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-[var(--fg)]">
                  {HERO_IDENTITY.legacyBrand} — (C) BSD
                </h3>
                <p className="mt-2 max-w-3xl text-sm font-medium leading-relaxed text-[var(--fg)]">
                  {localizedLead}
                </p>
              </div>

              <div>
                <h3 className="font-display text-xl font-bold text-[var(--fg)]">
                  {copy.moreZone.rulesHeading}
                </h3>
                <p className="mt-1 text-sm font-medium text-[var(--fg)]">
                  {copy.moreZone.rulesSubheading}
                </p>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {localizedRules.map((rule) => (
                    <div
                      key={rule.title}
                      className="rounded-xl border-2 border-[var(--line)] bg-[var(--panel)] p-4"
                    >
                      <h4 className="font-display text-base font-bold text-[var(--fg)]">
                        {rule.title}
                      </h4>
                      <p className="mt-1.5 text-xs font-medium leading-relaxed text-[var(--fg)] sm:text-sm">
                        {rule.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SECURITY */}
          {moreSubSection === 'security' && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
              <div className="order-first h-fit rounded-2xl border-2 border-[var(--line)] bg-[var(--panel)] p-4 sm:p-5 lg:sticky lg:top-0 lg:order-last">
                <p className="font-mono-tech text-xs font-bold text-[var(--accent)]">
                  {copy.moreZone.habitScore}
                </p>
                <div className="mt-2 font-display text-3xl font-bold tabular-nums text-[var(--fg)]">
                  {checkedSecurity.length} {copy.moreZone.ofWord} {localizedSecurity.length}
                </div>
                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[var(--line)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                    style={{
                      width: `${(checkedSecurity.length / localizedSecurity.length) * 100}%`,
                    }}
                  />
                </div>
                <p className="mt-3 text-sm font-medium leading-relaxed text-[var(--fg)]">
                  {checkedSecurity.length === localizedSecurity.length
                    ? copy.moreZone.secDone
                    : checkedSecurity.length === 0
                    ? copy.moreZone.secZero
                    : `${copy.moreZone.secRemainingPrefix} ${
                        localizedSecurity.length - checkedSecurity.length
                      } ${copy.moreZone.secRemainingSuffix}`}
                </p>
              </div>

              <div className="rounded-2xl border-2 border-[var(--line)] bg-[var(--panel)] p-4 sm:p-5">
                <h3 className="font-display text-xl font-bold text-[var(--fg)]">
                  {copy.moreZone.secHeading}
                </h3>
                <p className="mt-1 text-xs font-medium text-[var(--fg)] sm:text-sm">
                  {copy.moreZone.secSubheading}
                </p>

                <div className="mt-4 space-y-2.5">
                  {localizedSecurity.map((item, idx) => {
                    const checked = checkedSecurity.includes(idx);
                    return (
                      <label
                        key={idx}
                        className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] p-3.5 transition-colors hover:border-[var(--accent)]"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSecurityItem(idx)}
                          className="sr-only"
                        />
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 ${
                            checked
                              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                              : 'border-[var(--accent)] bg-transparent'
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </span>
                        <span
                          className={`text-sm font-medium ${
                            checked
                              ? 'text-[var(--muted)] line-through'
                              : 'text-[var(--fg)]'
                          }`}
                        >
                          {item}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* CONTACT */}
          {moreSubSection === 'contact' && (
            <div>
              <h3 className="font-display text-xl font-bold text-[var(--fg)]">
                {copy.moreZone.contactHeading}
              </h3>
              <p className="mt-1 text-sm font-medium text-[var(--fg)]">
                {copy.moreZone.contactSubheading}
              </p>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {localizedContacts.map((c) => (
                  <div
                    key={c.v}
                    className="flex flex-col justify-between rounded-2xl border-2 border-[var(--line)] bg-[var(--panel)] p-4 sm:p-5"
                  >
                    <div>
                      <span className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                        {c.k}
                      </span>
                      <p className="font-mono-tech mt-2 break-all text-base font-bold text-[var(--fg)]">
                        {c.v.replace('https://', '')}
                      </p>
                      <p className="mt-2 text-sm font-medium text-[var(--fg)]">{c.d}</p>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2">
                      <a
                        href={c.v}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-xs font-bold text-[var(--accent-ink)] sm:h-10 sm:flex-initial"
                      >
                        <span>{c.b}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <button
                        type="button"
                        data-sfx="ok"
                        onClick={() => handleCopy(c.v, c.v)}
                        className="glass-chip glass-touch flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--line)] px-4 text-xs font-bold text-[var(--fg)] sm:h-10 sm:flex-initial"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{copy.moreZone.copyLink}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TESTIMONIALS */}
          {moreSubSection === 'testimonials' && (
            <div className="space-y-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-xl font-bold text-[var(--fg)]">
                      {copy.moreZone.testiHeading}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-[var(--fg)] sm:text-sm">
                      {copy.moreZone.testiSubheading}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMarqueePaused((p) => !p)}
                    aria-pressed={marqueePaused}
                    className="glass-chip glass-touch flex h-10 items-center gap-1.5 rounded-xl border border-[var(--line)] px-3.5 text-xs font-semibold text-[var(--fg)] sm:h-9"
                  >
                    {marqueePaused ? (
                      <Play className="h-3.5 w-3.5" />
                    ) : (
                      <Pause className="h-3.5 w-3.5" />
                    )}
                    <span>{marqueePaused ? copy.moreZone.play : copy.moreZone.pause}</span>
                  </button>
                </div>

                {/* Marquee Track */}
                <div className="mt-4 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--panel)] py-3">
                  <div
                    className="flex w-max gap-3"
                    style={{
                      animation: 'marquee-scroll-left 36s linear infinite',
                      animationPlayState: marqueePaused ? 'paused' : 'running',
                    }}
                  >
                    {[...allTestimonials, ...allTestimonials].map((item, idx) => (
                      <div
                        key={`${item.n}-${idx}`}
                        className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-[var(--line)] bg-[var(--surface-solid)] px-3.5 py-2 text-xs"
                      >
                        <strong className="font-mono-tech font-semibold text-[var(--accent)]">
                          {item.n}
                        </strong>
                        <span className="text-[var(--fg)]">{item.t}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Local submission form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addTestimonial(cName, cMsg);
                  if (cMsg.trim().length >= 2) setCMsg('');
                }}
                className="rounded-2xl border border-[var(--line)] bg-[var(--surface-solid)] p-4 sm:p-5"
              >
                <h4 className="font-display text-base font-bold text-[var(--fg)]">
                  {copy.moreZone.writeImpression}
                </h4>
                <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                  <input
                    type="text"
                    maxLength={24}
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    placeholder={copy.moreZone.namePlaceholder}
                    aria-label={copy.moreZone.namePlaceholder}
                    className="h-11 rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-sm text-[var(--fg)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none sm:w-44"
                  />
                  <input
                    type="text"
                    maxLength={160}
                    value={cMsg}
                    onChange={(e) => setCMsg(e.target.value)}
                    placeholder={copy.moreZone.msgPlaceholder}
                    aria-label={copy.moreZone.msgPlaceholder}
                    className="h-11 flex-1 rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 text-sm text-[var(--fg)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    data-sfx="send"
                    className="h-11 w-full rounded-xl bg-[var(--accent)] px-6 text-xs font-semibold text-[var(--accent-ink)] shadow-[0_0_12px_color-mix(in_srgb,var(--accent)_38%,transparent)] transition-all hover:brightness-110 sm:w-auto"
                  >
                    {copy.moreZone.send}
                  </button>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
                  <span>{copy.moreZone.localNotice}</span>
                  <button
                    type="button"
                    onClick={clearMyTestimonials}
                    className="glass-chip glass-touch rounded-lg border border-[var(--line)] px-2.5 py-1 font-semibold text-[var(--accent)]"
                  >
                    {copy.moreZone.deleteMine}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </motion.section>
  );
}
