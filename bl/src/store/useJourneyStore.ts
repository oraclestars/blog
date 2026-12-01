import { create } from 'zustand';
import { getTheme, THEMES, type ThemeId } from '../data/themes';
import { TOOLS, type TestimonialItem } from '../data/bsdContent';
import {
  getUiCopy,
  resolveAppLang,
  type AppLang,
  type LangPreference,
  type NpcRoleId,
} from '../data/i18n';
import { soundEngine } from '../utils/sound';
import { GUIDED_TOUR_STOPS } from '../data/tourStops';

export type JourneyPhase = 'arrival' | 'approaching' | 'lobby' | 'exiting';
export type LobbyZone = 'home' | 'tools' | 'projects' | 'more';
export type GraphicsQuality = 'ultra' | 'high' | 'medium' | 'low';
export type FollowSceneMode = 'auto' | 'manual';

export interface PerfStats {
  fps: number;
  frameMs: number;
  drawCalls: number;
  triangles: number;
  gpuMode: 'Hardware' | 'Software';
  dpr: number;
  ramSafeGuard?: boolean;
  deviceClass?: 'mobile' | 'tablet' | 'desktop';
  signalTier?: 'fast' | 'moderate' | 'constrained';
  effectiveType?: string;
  adaptiveScale?: number;
  syncedFov?: number;
  modalThrottled?: boolean;
}

export interface UserSpatialPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface FloorSpotTarget {
  seq: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov?: number;
}

export interface NpcNotifPayload {
  id: number;
  npcId: NpcRoleId;
  jobLabel: string;
  personaTag: string;
  zoneTag: string;
  greeting: string;
  actionLabel: string;
}

export const SWIPE_ZONES: readonly LobbyZone[] = ['home', 'tools', 'projects'];

export function resolveSwipeZone(
  currentZone: LobbyZone,
  direction: 'left' | 'right'
): LobbyZone | null {
  const idx = SWIPE_ZONES.indexOf(currentZone);
  if (idx === -1) {
    return direction === 'right' ? SWIPE_ZONES[SWIPE_ZONES.length - 1] : null;
  }
  const nextIdx = direction === 'left' ? idx + 1 : idx - 1;
  if (nextIdx < 0 || nextIdx >= SWIPE_ZONES.length) return null;
  return SWIPE_ZONES[nextIdx];
}
export type MoreSubSection =
  | 'overview'
  | 'blog'
  | 'docs'
  | 'rules'
  | 'security'
  | 'contact'
  | 'testimonials';

export type AsyaCommandAction =
  | 'enter'
  | 'tools'
  | 'projects'
  | 'security'
  | 'theme'
  | 'asyaai'
  | 'blog';

export interface AsyaNotifPayload {
  id: number;
  command: string;
  message: string;
  actionLabel: string;
  actionType: AsyaCommandAction;
}

interface HistorySnapshot {
  phase: JourneyPhase;
  zone: LobbyZone;
  moreSub: MoreSubSection;
  toolCategory: string;
}

interface JourneyState {
  phase: JourneyPhase;
  activeZone: LobbyZone;
  moreSubSection: MoreSubSection;
  isCameraMoving: boolean;
  history: HistorySnapshot[];
  themeId: ThemeId;
  langPreference: LangPreference;
  lang: AppLang;
  soundEnabled: boolean;
  toolCategory: string;
  toolQuery: string;
  selectedToolId: string | null;
  toolCustomImages: Record<string, string>;
  selectedArticleSlug: string | null;
  blogCategory: string;
  blogQuery: string;
  checkedSecurity: number[];
  myTestimonials: TestimonialItem[];
  loadProgress: number;
  webglStatus: 'loading' | 'ready' | 'fallback';
  hudMinimized: boolean;
  pinPromptOpen: boolean;
  cameraHasOffset: boolean;
  cameraResetCounter: number;
  lastSwipeDirection: -1 | 0 | 1;
  toastMessage: string | null;
  asyaNotif: AsyaNotifPayload | null;
  activeNpcNotif: NpcNotifPayload | null;
  asyaMascotHidden: boolean;
  asyaTipIndex: number;
  perfMonitorOpen: boolean;
  graphicsQuality: GraphicsQuality;
  perfStats: PerfStats;
  followNpcId: NpcRoleId | null;
  followSceneMode: FollowSceneMode;
  tourActive: boolean;
  tourPaused: boolean;
  tourStepIndex: number;
  touchPadOpen: boolean;
  userSpatialPose: UserSpatialPose;
  floorPlanOpen: boolean;
  floorSpotRequest: FloorSpotTarget | null;

  setFollowNpc: (npcId: NpcRoleId | null, announce?: boolean) => void;
  setFollowSceneMode: (mode: FollowSceneMode, announce?: boolean) => void;
  startGuidedTour: () => void;
  stopGuidedTour: (silent?: boolean) => void;
  toggleTourPause: () => void;
  nextTourStep: () => void;
  prevTourStep: () => void;
  setTourStep: (index: number) => void;
  setTouchPadOpen: (open: boolean) => void;
  toggleTouchPad: () => void;
  setUserSpatialPose: (pose: UserSpatialPose) => void;
  setFloorPlanOpen: (open: boolean) => void;
  toggleFloorPlan: () => void;
  jumpToFloorSpot: (
    pos: [number, number, number],
    look: [number, number, number],
    fov?: number
  ) => void;
  setLoadProgress: (p: number) => void;
  setWebglStatus: (status: 'loading' | 'ready' | 'fallback') => void;
  setTheme: (id: ThemeId, announce?: boolean) => void;
  setLangPreference: (pref: LangPreference, announce?: boolean) => void;
  randomizeTheme: () => void;
  toggleSound: () => void;
  setHudMinimized: (v: boolean) => void;
  setPerfMonitorOpen: (open: boolean) => void;
  togglePerfMonitor: () => void;
  setGraphicsQuality: (q: GraphicsQuality) => void;
  setPerfStats: (stats: PerfStats) => void;
  openPinPrompt: () => void;
  closePinPrompt: () => void;
  setCameraHasOffset: (v: boolean) => void;
  resetCamera: () => void;
  showToast: (msg: string) => void;

  startJourney: () => void;
  exitBuilding: () => void;
  completeApproach: () => void;
  completeExit: () => void;
  completeZoneTransition: () => void;
  navigateZone: (zone: LobbyZone, moreSub?: MoreSubSection, category?: string) => void;
  swipeZone: (direction: 'left' | 'right') => boolean;
  setMoreSubSection: (sub: MoreSubSection) => void;
  goBack: () => void;
  triggerAsyaNotif: (source?: '3d' | 'mascot') => void;
  dismissAsyaNotif: () => void;
  triggerNpcInteract: (npcId: NpcRoleId) => void;
  dismissNpcNotif: () => void;
  hideAsyaMascot: () => void;
  showAsyaMascot: () => void;

  setToolCategory: (cat: string) => void;
  setToolQuery: (q: string) => void;
  openToolModal: (id: string | null) => void;
  setToolCustomImage: (toolId: string, dataUrl: string) => boolean;
  removeToolCustomImage: (toolId: string) => void;

  openArticle: (slug: string | null) => void;
  setBlogCategory: (cat: string) => void;
  setBlogQuery: (q: string) => void;

  toggleSecurityItem: (idx: number) => void;
  addTestimonial: (name: string, text: string) => void;
  clearMyTestimonials: () => void;
}

function readStore(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStore(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore storage errors
  }
}

function resolveInitialTheme(): ThemeId {
  const saved = readStore('bsd-skin-v2') as ThemeId | null;
  if (saved && THEMES.some((t) => t.id === saved)) return saved;
  return 'ocean';
}

function resolveInitialSound(): boolean {
  const saved = readStore('bsd-sfx-enabled');
  if (saved === 'false') return false;
  return true;
}

function resolveInitialQuality(): GraphicsQuality {
  const saved = readStore('bsd-gfx-quality-v2');
  if (saved === 'low' || saved === 'medium' || saved === 'high' || saved === 'ultra') {
    return saved;
  }
  return 'ultra';
}

function resolveInitialLangPreference(): LangPreference {
  const saved = readStore('bsd-lang-v1');
  if (saved === 'auto' || saved === 'id' || saved === 'en' || saved === 'zh') {
    return saved;
  }
  return 'auto';
}

function resolveInitialToolImages(): Record<string, string> {
  try {
    const raw = JSON.parse(readStore('bsd-tool-images') || '{}');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) {
      if (typeof v === 'string' && v.startsWith('data:image/')) {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

function resolveInitialSecurity(): number[] {
  try {
    const raw = JSON.parse(readStore('bsd-chk') || '[]');
    return Array.isArray(raw) ? raw.filter((n) => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

function resolveInitialTestimonials(): TestimonialItem[] {
  try {
    const raw = JSON.parse(readStore('bsd-testi') || '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((m) => m && typeof m.n === 'string' && typeof m.t === 'string')
      .slice(-30);
  } catch {
    return [];
  }
}

const DEFAULT_SITE_TITLE = 'BSDblog — BAGASY1AHblog';
const DEFAULT_SITE_DESC =
  'Immersive 3D WebGL architectural journey and catalog of 25 tools, projects, security checklists, documentation, and articles by BAGASY1AHblog.';

function resolveInitialArticleFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const pathMatch = window.location.pathname.match(/^\/blog\/([^/]+)\/?$/);
  if (pathMatch) {
    const slug = decodeURIComponent(pathMatch[1]);
    if (TOOLS.some((t) => t.id === slug)) return slug;
  }
  const params = new URLSearchParams(window.location.search);
  const querySlug = params.get('article');
  if (querySlug && TOOLS.some((t) => t.id === querySlug)) {
    return querySlug;
  }
  return null;
}

function updateMetaTag(selector: string, content: string) {
  if (typeof document === 'undefined') return;
  const el = document.querySelector(selector);
  if (el) el.setAttribute('content', content);
}

function syncArticleUrl(slug: string | null) {
  if (typeof window === 'undefined') return;
  try {
    const tool = slug ? TOOLS.find((t) => t.id === slug) ?? null : null;
    const nextPath = tool ? `/blog/${encodeURIComponent(tool.id)}` : '/';
    if (window.location.pathname !== nextPath || window.location.search) {
      window.history.replaceState({}, '', nextPath);
    }
    if (typeof document !== 'undefined') {
      const nextTitle = tool ? `${tool.name} — BSDblog` : DEFAULT_SITE_TITLE;
      const nextDesc = tool ? tool.d : DEFAULT_SITE_DESC;
      document.title = nextTitle;
      updateMetaTag('meta[name="description"]', nextDesc);
      updateMetaTag('meta[property="og:title"]', nextTitle);
      updateMetaTag('meta[property="og:description"]', nextDesc);
      updateMetaTag('meta[name="twitter:title"]', nextTitle);
      updateMetaTag('meta[name="twitter:description"]', nextDesc);
      let canonical = document.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
      }
      canonical.setAttribute('href', `${window.location.origin}${nextPath}`);
    }
  } catch {
    // ignore history errors
  }
}

const initialTheme = resolveInitialTheme();
const initialSound = resolveInitialSound();
const initialLangPref = resolveInitialLangPreference();
const initialLang = resolveAppLang(initialLangPref);
const initialArticle = resolveInitialArticleFromUrl();
if (initialArticle) {
  syncArticleUrl(initialArticle);
} else if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  syncArticleUrl(null);
}
if (typeof document !== 'undefined') {
  document.documentElement.setAttribute('data-skin', initialTheme);
  document.documentElement.lang = initialLang;
}
soundEngine.setEnabled(initialSound, true);

let toastTimer: number | undefined;
let asyaTimer: number | undefined;
let npcTimer: number | undefined;
let zoneFallbackTimer: number | undefined;
let panelRevealTimer: number | undefined;
let asyaNotifSeq = 0;
let npcNotifSeq = 0;
let lastAsyaTriggerAt = 0;
let lastNpcTriggerAt = 0;
let lastThemeRandomAt = 0;
let lastNavAt = 0;
let lastTestiAt = 0;
let lastTestiSig = '';

const PANEL_REVEAL_DELAY_MS = 140;

function clearTimers() {
  if (typeof window === 'undefined') return;
  window.clearTimeout(zoneFallbackTimer);
  window.clearTimeout(panelRevealTimer);
}

function schedulePanelReveal(cb: () => void) {
  if (typeof window === 'undefined') {
    cb();
    return;
  }
  window.clearTimeout(panelRevealTimer);
  const reduced =
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  panelRevealTimer = window.setTimeout(cb, reduced ? 40 : PANEL_REVEAL_DELAY_MS);
}

const ASYA_COMMANDS: Array<{
  command: string;
  message: string;
  actionLabel: string;
  actionType: AsyaCommandAction;
}> = [
  {
    command: 'CMD://OPEN_TOOLS',
    message: 'Katalog 25 tools dalam 17 kategori siap dijelajahi di West Wing.',
    actionLabel: 'Buka Tools',
    actionType: 'tools',
  },
  {
    command: 'CMD://SWITCH_THEME',
    message: 'Ganti suasana kota, pencahayaan gedung, dan lobi secara instan dari 7 tema.',
    actionLabel: 'Acak Tema',
    actionType: 'theme',
  },
  {
    command: 'CMD://SECURITY_AUDIT',
    message: 'Pastikan 6 checklist keamanan akun dan mesin virtual sudah tercentang.',
    actionLabel: 'Cek Keamanan',
    actionType: 'security',
  },
  {
    command: 'CMD://READ_BLOG',
    message: 'Baca dokumentasi dan panduan lengkap setiap tool dengan tautan berbagi.',
    actionLabel: 'Buka Blog',
    actionType: 'blog',
  },
  {
    command: 'CMD://VISIT_ASYAAI',
    message: 'Ingin mengobrol langsung dengan AI? Kunjungi situs resmi proyek AsyaAI.',
    actionLabel: 'Buka asyaai.pages.dev',
    actionType: 'asyaai',
  },
  {
    command: 'CMD://PROJECTS_HUB',
    message: 'Lihat linimasa pengembangan BSDblog dan patung 3D AsyaAI di East Wing.',
    actionLabel: 'Ke Projects',
    actionType: 'projects',
  },
];

export const useJourneyStore = create<JourneyState>((set, get) => ({
  phase: initialArticle ? 'lobby' : 'arrival',
  activeZone: initialArticle ? 'more' : 'home',
  moreSubSection: initialArticle ? 'blog' : 'overview',
  isCameraMoving: false,
  history: [],
  themeId: initialTheme,
  langPreference: initialLangPref,
  lang: initialLang,
  soundEnabled: initialSound,
  toolCategory: 'Semua',
  toolQuery: '',
  selectedToolId: null,
  toolCustomImages: resolveInitialToolImages(),
  selectedArticleSlug: initialArticle,
  blogCategory: 'Semua',
  blogQuery: '',
  checkedSecurity: resolveInitialSecurity(),
  myTestimonials: resolveInitialTestimonials(),
  loadProgress: 12,
  webglStatus: 'loading',
  hudMinimized: false,
  pinPromptOpen: false,
  cameraHasOffset: false,
  cameraResetCounter: 0,
  lastSwipeDirection: 0,
  toastMessage: null,
  asyaNotif: null,
  activeNpcNotif: null,
  asyaMascotHidden: false,
  asyaTipIndex: 0,
  perfMonitorOpen: false,
  graphicsQuality: resolveInitialQuality(),
  perfStats: {
    fps: 60,
    frameMs: 16.7,
    drawCalls: 0,
    triangles: 0,
    gpuMode: 'Hardware',
    dpr: 1,
    deviceClass: 'desktop',
    signalTier: 'fast',
    effectiveType: '4g',
    adaptiveScale: 1,
    syncedFov: 54,
  },
  followNpcId: null,
  followSceneMode: 'auto',
  tourActive: false,
  tourPaused: false,
  tourStepIndex: 0,
  touchPadOpen: false,
  userSpatialPose: { x: 0, y: 3.9, z: 82, yaw: Math.PI },
  floorPlanOpen: false,
  floorSpotRequest: null,

  setUserSpatialPose: (userSpatialPose) => set({ userSpatialPose }),
  setFloorPlanOpen: (floorPlanOpen) => set({ floorPlanOpen }),
  toggleFloorPlan: () => set((s) => ({ floorPlanOpen: !s.floorPlanOpen })),
  setTouchPadOpen: (touchPadOpen) => set({ touchPadOpen }),
  toggleTouchPad: () => set((s) => ({ touchPadOpen: !s.touchPadOpen })),

  setFollowSceneMode: (followSceneMode, announce = true) => {
    if (get().followSceneMode === followSceneMode) return;
    soundEngine.play('navigate');
    set({ followSceneMode });
    if (announce) {
      const copy = getUiCopy(get().lang);
      const label =
        followSceneMode === 'auto'
          ? copy.followModes.autoScene
          : copy.followModes.manualScene;
      get().showToast(`Follow NPC · ${label}`);
    }
  },

  startGuidedTour: () => {
    const cur = get();
    if (cur.phase === 'approaching' || cur.phase === 'exiting') return;
    clearTimers();
    soundEngine.play('navigate');
    const copy = getUiCopy(cur.lang);
    set({
      phase: 'lobby',
      followNpcId: null,
      floorPlanOpen: false,
      pinPromptOpen: false,
      selectedToolId: null,
      selectedArticleSlug: null,
      activeNpcNotif: null,
      hudMinimized: true,
      isCameraMoving: false,
      tourActive: true,
      tourPaused: false,
      tourStepIndex: 0,
    });
    get().showToast(copy.tour.startedToast);
  },

  stopGuidedTour: (silent = false) => {
    const cur = get();
    if (!cur.tourActive) return;
    set({ tourActive: false, tourPaused: false });
    if (!silent) {
      const copy = getUiCopy(cur.lang);
      get().showToast(copy.tour.stoppedToast);
    }
  },

  toggleTourPause: () => {
    if (!get().tourActive) return;
    set((s) => ({ tourPaused: !s.tourPaused }));
  },

  nextTourStep: () => {
    const cur = get();
    if (!cur.tourActive) return;
    const total = GUIDED_TOUR_STOPS.length;
    set({ tourStepIndex: (cur.tourStepIndex + 1) % total });
  },

  prevTourStep: () => {
    const cur = get();
    if (!cur.tourActive) return;
    const total = GUIDED_TOUR_STOPS.length;
    set({ tourStepIndex: (cur.tourStepIndex + total - 1) % total });
  },

  setTourStep: (index) => {
    const total = GUIDED_TOUR_STOPS.length;
    const clamped = ((index % total) + total) % total;
    set({ tourStepIndex: clamped });
  },

  jumpToFloorSpot: (pos, look, fov = 58) => {
    const cur = get();
    if (cur.phase === 'approaching' || cur.phase === 'exiting') return;
    if (cur.phase === 'arrival' && pos[2] < 13.7) {
      cur.openPinPrompt();
      return;
    }
    soundEngine.play('navigate');
    const nextSeq = (cur.floorSpotRequest?.seq ?? 0) + 1;
    set({
      followNpcId: null,
      tourActive: false,
      tourPaused: false,
      hudMinimized: cur.phase === 'lobby' ? true : cur.hudMinimized,
      selectedToolId: null,
      selectedArticleSlug: null,
      floorSpotRequest: { seq: nextSeq, pos, look, fov },
    });
  },

  setFollowNpc: (npcId, announce = true) => {
    if (!npcId) {
      if (get().followNpcId !== null) {
        set({ followNpcId: null });
      }
      return;
    }
    const cur = get();
    if (cur.phase === 'approaching' || cur.phase === 'exiting') return;
    soundEngine.play('navigate');
    set({
      phase: 'lobby',
      followNpcId: npcId,
      tourActive: false,
      tourPaused: false,
      hudMinimized: true,
      selectedToolId: null,
      selectedArticleSlug: null,
      activeNpcNotif: null,
      isCameraMoving: false,
    });
    if (announce) {
      const copy = getUiCopy(cur.lang);
      const npcSpec = copy.npcs[npcId];
      get().showToast(`${copy.toolsZone.followToast}: ${npcSpec ? npcSpec.personaTag : npcId}`);
    }
  },

  setLoadProgress: (p) => set({ loadProgress: Math.min(100, Math.max(0, p)) }),
  setWebglStatus: (webglStatus) => set({ webglStatus }),

  setTheme: (id, announce = true) => {
    if (id === get().themeId) return;
    const theme = getTheme(id);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-skin', theme.id);
    }
    writeStore('bsd-skin-v2', theme.id);
    set({ themeId: theme.id });
    if (announce) {
      soundEngine.play('theme');
      const copy = getUiCopy(get().lang);
      get().showToast(`${copy.themeDrawer.themeToast}: ${theme.name}`);
    }
  },

  setLangPreference: (langPreference, announce = true) => {
    const resolved = resolveAppLang(langPreference);
    writeStore('bsd-lang-v1', langPreference);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = resolved;
    }
    set({ langPreference, lang: resolved });
    if (announce) {
      const copy = getUiCopy(resolved);
      const label =
        langPreference === 'auto'
          ? `${copy.autoLabel} (${copy.langName})`
          : copy.langName;
      get().showToast(`${copy.nav.language}: ${label}`);
    }
  },

  randomizeTheme: () => {
    const now = Date.now();
    if (now - lastThemeRandomAt < 220) return;
    lastThemeRandomAt = now;
    const current = get().themeId;
    const pool = THEMES.filter((t) => t.id !== current);
    const next = pool[Math.floor(Math.random() * pool.length)];
    if (next) get().setTheme(next.id, true);
  },

  toggleSound: () => {
    const next = !get().soundEnabled;
    soundEngine.setEnabled(next);
    writeStore('bsd-sfx-enabled', String(next));
    set({ soundEnabled: next });
    const copy = getUiCopy(get().lang);
    get().showToast(next ? copy.topBar.soundOnToast : copy.topBar.soundOffToast);
  },

  setHudMinimized: (hudMinimized) => set({ hudMinimized }),

  setPerfMonitorOpen: (perfMonitorOpen) => set({ perfMonitorOpen }),

  togglePerfMonitor: () => {
    const next = !get().perfMonitorOpen;
    set({ perfMonitorOpen: next });
  },

  setGraphicsQuality: (graphicsQuality) => {
    if (get().graphicsQuality === graphicsQuality) return;
    writeStore('bsd-gfx-quality-v2', graphicsQuality);
    set({ graphicsQuality });
    const copy = getUiCopy(get().lang);
    const presetLabel = copy.perfHud.presets[graphicsQuality].toast;
    get().showToast(`${copy.perfHud.resolutionLabel}: ${presetLabel}`);
  },

  setPerfStats: (perfStats) => set({ perfStats }),

  openPinPrompt: () => {
    const { phase, isCameraMoving, pinPromptOpen } = get();
    if (phase !== 'arrival' || isCameraMoving || pinPromptOpen) return;
    set({ pinPromptOpen: true });
  },

  closePinPrompt: () => {
    if (!get().pinPromptOpen) return;
    set({ pinPromptOpen: false });
  },

  setCameraHasOffset: (cameraHasOffset) => {
    if (get().cameraHasOffset !== cameraHasOffset) {
      set({ cameraHasOffset });
    }
  },

  resetCamera: () => {
    if (!get().cameraHasOffset) return;
    set((s) => ({
      cameraResetCounter: s.cameraResetCounter + 1,
      cameraHasOffset: false,
    }));
  },

  showToast: (msg) => {
    if (typeof window !== 'undefined') {
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => {
        set({ toastMessage: null });
      }, 2400);
    }
    set({ toastMessage: msg });
  },

  startJourney: () => {
    const { phase, webglStatus } = get();
    if (phase !== 'arrival') return;
    clearTimers();
    soundEngine.play('door');
    set({
      phase: 'approaching',
      isCameraMoving: true,
      hudMinimized: false,
      pinPromptOpen: false,
      cameraHasOffset: false,
      selectedToolId: null,
      selectedArticleSlug: null,
    });
    if (webglStatus === 'fallback' && typeof window !== 'undefined') {
      zoneFallbackTimer = window.setTimeout(() => {
        get().completeApproach();
      }, 900);
    }
  },

  exitBuilding: () => {
    const { phase, webglStatus } = get();
    if (phase !== 'lobby') return;
    clearTimers();
    soundEngine.play('door');
    syncArticleUrl(null);
    set({
      phase: 'exiting',
      isCameraMoving: true,
      hudMinimized: false,
      followNpcId: null,
      tourActive: false,
      tourPaused: false,
      selectedToolId: null,
      selectedArticleSlug: null,
    });
    if (webglStatus === 'fallback' && typeof window !== 'undefined') {
      zoneFallbackTimer = window.setTimeout(() => {
        get().completeExit();
      }, 900);
    }
  },

  completeApproach: () => {
    clearTimers();
    set((s) => ({
      phase: 'lobby',
      activeZone: 'home',
      isCameraMoving: true,
      history: [
        ...s.history,
        {
          phase: 'arrival',
          zone: 'home',
          moreSub: 'overview',
          toolCategory: s.toolCategory,
        },
      ],
    }));
    schedulePanelReveal(() => {
      set({ isCameraMoving: false });
    });
  },

  completeExit: () => {
    clearTimers();
    set({
      phase: 'arrival',
      activeZone: 'home',
      isCameraMoving: true,
      history: [],
    });
    schedulePanelReveal(() => {
      set({ isCameraMoving: false });
    });
  },

  completeZoneTransition: () => {
    clearTimers();
    schedulePanelReveal(() => {
      set({ isCameraMoving: false });
    });
  },

  navigateZone: (zone, moreSub, category) => {
    const cur = get();
    if (cur.phase === 'approaching' || cur.phase === 'exiting') return;

    const targetMoreSub =
      moreSub ?? (zone === 'more' ? cur.moreSubSection : 'overview');
    const targetCategory = category ?? cur.toolCategory;
    const sameZone =
      cur.phase === 'lobby' &&
      cur.activeZone === zone &&
      cur.moreSubSection === targetMoreSub &&
      cur.toolCategory === targetCategory;

    if (sameZone && !cur.hudMinimized) return;

    const now = Date.now();
    if (cur.phase === 'lobby' && cur.activeZone !== zone && now - lastNavAt < 240) {
      return;
    }
    lastNavAt = now;

    soundEngine.play('navigate');
    const snapshot: HistorySnapshot = {
      phase: cur.phase,
      zone: cur.activeZone,
      moreSub: cur.moreSubSection,
      toolCategory: cur.toolCategory,
    };

    const needsCameraTravel = cur.phase !== 'lobby' || cur.activeZone !== zone;

    if (needsCameraTravel) {
      clearTimers();
    }

    const lastHist = cur.history[cur.history.length - 1];
    const isDupHist =
      lastHist &&
      lastHist.phase === snapshot.phase &&
      lastHist.zone === snapshot.zone &&
      lastHist.moreSub === snapshot.moreSub &&
      lastHist.toolCategory === snapshot.toolCategory;

    set({
      phase: 'lobby',
      activeZone: zone,
      isCameraMoving: needsCameraTravel ? true : cur.isCameraMoving,
      moreSubSection: targetMoreSub,
      toolCategory: targetCategory,
      hudMinimized: false,
      followNpcId: null,
      tourActive: false,
      tourPaused: false,
      lastSwipeDirection: 0,
      history: sameZone || isDupHist ? cur.history : [...cur.history.slice(-15), snapshot],
    });

    if (needsCameraTravel && cur.webglStatus === 'fallback' && typeof window !== 'undefined') {
      zoneFallbackTimer = window.setTimeout(() => {
        get().completeZoneTransition();
      }, 450);
    }
  },

  swipeZone: (direction) => {
    const cur = get();
    if (
      cur.phase !== 'lobby' ||
      cur.isCameraMoving ||
      cur.pinPromptOpen ||
      cur.selectedToolId ||
      cur.selectedArticleSlug
    ) {
      return false;
    }

    const target = resolveSwipeZone(cur.activeZone, direction);
    if (!target) return false;

    const now = Date.now();
    if (now - lastNavAt < 240) return false;
    lastNavAt = now;

    clearTimers();
    soundEngine.play('navigate');

    const snapshot: HistorySnapshot = {
      phase: cur.phase,
      zone: cur.activeZone,
      moreSub: cur.moreSubSection,
      toolCategory: cur.toolCategory,
    };

    const lastHist = cur.history[cur.history.length - 1];
    const isDupHist =
      lastHist &&
      lastHist.phase === snapshot.phase &&
      lastHist.zone === snapshot.zone &&
      lastHist.moreSub === snapshot.moreSub &&
      lastHist.toolCategory === snapshot.toolCategory;

    set({
      phase: 'lobby',
      activeZone: target,
      isCameraMoving: false,
      lastSwipeDirection: direction === 'left' ? 1 : -1,
      history: isDupHist ? cur.history : [...cur.history.slice(-15), snapshot],
    });
    return true;
  },

  setMoreSubSection: (sub) => {
    const cur = get();
    if (cur.phase === 'approaching' || cur.phase === 'exiting') return;
    if (cur.phase === 'lobby' && cur.activeZone === 'more' && cur.moreSubSection === sub) {
      return;
    }
    const snapshot: HistorySnapshot = {
      phase: cur.phase,
      zone: cur.activeZone,
      moreSub: cur.moreSubSection,
      toolCategory: cur.toolCategory,
    };
    set({
      phase: 'lobby',
      activeZone: 'more',
      moreSubSection: sub,
      history: [...cur.history.slice(-15), snapshot],
    });
  },

  goBack: () => {
    const cur = get();
    if (cur.phase === 'approaching' || cur.phase === 'exiting') return;
    const now = Date.now();
    if (now - lastNavAt < 220) return;
    lastNavAt = now;

    if (cur.selectedToolId) {
      set({ selectedToolId: null });
      return;
    }
    if (cur.selectedArticleSlug) {
      syncArticleUrl(null);
      set({ selectedArticleSlug: null });
      return;
    }
    if (cur.history.length > 0) {
      const prev = cur.history[cur.history.length - 1];
      if (prev.phase === 'arrival') {
        get().exitBuilding();
        return;
      }
      const needsCameraTravel = cur.phase !== prev.phase || cur.activeZone !== prev.zone;
      if (needsCameraTravel) clearTimers();
      soundEngine.play('navigate');
      set({
        phase: prev.phase,
        activeZone: prev.zone,
        isCameraMoving: needsCameraTravel ? true : cur.isCameraMoving,
        moreSubSection: prev.moreSub,
        toolCategory: prev.toolCategory,
        followNpcId: null,
        history: cur.history.slice(0, -1),
      });
      if (needsCameraTravel && cur.webglStatus === 'fallback' && typeof window !== 'undefined') {
        zoneFallbackTimer = window.setTimeout(() => {
          get().completeZoneTransition();
        }, 450);
      }
      return;
    }
    if (cur.phase === 'lobby' && cur.activeZone !== 'home') {
      clearTimers();
      soundEngine.play('navigate');
      set({ activeZone: 'home', isCameraMoving: true });
      if (cur.webglStatus === 'fallback' && typeof window !== 'undefined') {
        zoneFallbackTimer = window.setTimeout(() => {
          get().completeZoneTransition();
        }, 450);
      }
    } else if (cur.phase === 'lobby' && cur.activeZone === 'home') {
      get().exitBuilding();
    }
  },

  triggerAsyaNotif: () => {
    const now = Date.now();
    if (now - lastAsyaTriggerAt < 280) return;
    lastAsyaTriggerAt = now;

    const cur = get();
    const copy = getUiCopy(cur.lang);
    soundEngine.play('bot');

    if (cur.phase === 'arrival') {
      const payload: AsyaNotifPayload = {
        id: ++asyaNotifSeq,
        command: 'CMD://ENTER_LOBBY',
        message: copy.asya.enterMsg,
        actionLabel: copy.asya.enterAction,
        actionType: 'enter',
      };
      set({ asyaNotif: payload, asyaMascotHidden: false });
    } else {
      const cmds = copy.asya.commands.length > 0 ? copy.asya.commands : ASYA_COMMANDS;
      const idx = cur.asyaTipIndex % cmds.length;
      const item = cmds[idx];
      set({
        asyaTipIndex: idx + 1,
        asyaMascotHidden: false,
        asyaNotif: {
          id: ++asyaNotifSeq,
          command: item.command,
          message: item.message,
          actionLabel: item.actionLabel,
          actionType: item.actionType,
        },
      });
    }

    if (typeof window !== 'undefined') {
      window.clearTimeout(asyaTimer);
      asyaTimer = window.setTimeout(() => {
        set({ asyaNotif: null });
      }, 6500);
    }
  },

  dismissAsyaNotif: () => {
    if (typeof window !== 'undefined') {
      window.clearTimeout(asyaTimer);
    }
    set({ asyaNotif: null });
  },

  triggerNpcInteract: (npcId) => {
    const now = Date.now();
    if (now - lastNpcTriggerAt < 220) return;
    lastNpcTriggerAt = now;

    const cur = get();
    const copy = getUiCopy(cur.lang);
    const spec = copy.npcs[npcId];
    if (!spec) return;
    soundEngine.play('bot');

    set({
      activeNpcNotif: {
        id: ++npcNotifSeq,
        npcId,
        jobLabel: spec.jobLabel,
        personaTag: spec.personaTag,
        zoneTag: spec.zoneTag,
        greeting: spec.greeting,
        actionLabel: spec.actionLabel,
      },
    });

    if (typeof window !== 'undefined') {
      window.clearTimeout(npcTimer);
      npcTimer = window.setTimeout(() => {
        set({ activeNpcNotif: null });
      }, 7500);
    }
  },

  dismissNpcNotif: () => {
    if (typeof window !== 'undefined') {
      window.clearTimeout(npcTimer);
    }
    set({ activeNpcNotif: null });
  },

  hideAsyaMascot: () => {
    if (typeof window !== 'undefined') {
      window.clearTimeout(asyaTimer);
    }
    set({ asyaMascotHidden: true, asyaNotif: null });
  },

  showAsyaMascot: () => {
    soundEngine.play('bot');
    set({ asyaMascotHidden: false });
  },

  setToolCategory: (toolCategory) => set({ toolCategory }),
  setToolQuery: (toolQuery) => set({ toolQuery }),
  openToolModal: (selectedToolId) => {
    if (selectedToolId === get().selectedToolId) return;
    set({ selectedToolId });
  },
  setToolCustomImage: (toolId, dataUrl) => {
    const copy = getUiCopy(get().lang);
    const next = { ...get().toolCustomImages, [toolId]: dataUrl };
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('bsd-tool-images', JSON.stringify(next));
      } catch {
        get().showToast(copy.toasts.storageFull);
        return false;
      }
    }
    soundEngine.play('ok');
    set({ toolCustomImages: next });
    get().showToast(copy.toasts.photoAdded);
    return true;
  },
  removeToolCustomImage: (toolId) => {
    const cur = get().toolCustomImages;
    if (!cur[toolId]) return;
    const copy = getUiCopy(get().lang);
    const next = { ...cur };
    delete next[toolId];
    writeStore('bsd-tool-images', JSON.stringify(next));
    set({ toolCustomImages: next });
    get().showToast(copy.toasts.photoReset);
  },

  openArticle: (slug) => {
    if (slug === get().selectedArticleSlug) return;
    syncArticleUrl(slug);
    set({ selectedArticleSlug: slug });
  },
  setBlogCategory: (blogCategory) => set({ blogCategory }),
  setBlogQuery: (blogQuery) => set({ blogQuery }),

  toggleSecurityItem: (idx) => {
    const cur = get().checkedSecurity;
    const next = cur.includes(idx) ? cur.filter((x) => x !== idx) : [...cur, idx];
    writeStore('bsd-chk', JSON.stringify(next));
    soundEngine.play('ok');
    set({ checkedSecurity: next });
  },

  addTestimonial: (name, text) => {
    const copy = getUiCopy(get().lang);
    const cleanName = name.trim().replace(/\s+/g, ' ').slice(0, 24) || 'Visitor';
    const cleanText = text.trim().replace(/\s+/g, ' ').slice(0, 160);
    if (cleanText.length < 2) {
      get().showToast(copy.toasts.writeMsgFirst);
      return;
    }
    const now = Date.now();
    const sig = `${cleanName}::${cleanText}`;
    if (now - lastTestiAt < 900 || (sig === lastTestiSig && now - lastTestiAt < 5000)) {
      return;
    }
    lastTestiAt = now;
    lastTestiSig = sig;

    const next = [
      ...get().myTestimonials,
      { n: cleanName, t: cleanText, at: now },
    ].slice(-30);
    writeStore('bsd-testi', JSON.stringify(next));
    soundEngine.play('send');
    set({ myTestimonials: next });
    get().showToast(copy.toasts.testiSaved);
  },

  clearMyTestimonials: () => {
    const copy = getUiCopy(get().lang);
    if (get().myTestimonials.length === 0) {
      get().showToast(copy.toasts.noMsgYet);
      return;
    }
    writeStore('bsd-testi', '[]');
    set({ myTestimonials: [] });
    get().showToast(copy.toasts.testiCleared);
  },
}));
