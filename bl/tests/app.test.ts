import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CATS, HERO_IDENTITY, TESTIMONIALS, TOOLS } from '../src/data/bsdContent';
import {
  detectBrowserLang,
  getLocalizedTools,
  getUiCopy,
  resolveAppLang,
} from '../src/data/i18n';
import { getTheme, THEMES } from '../src/data/themes';
import {
  resolveSwipeZone,
  SWIPE_ZONES,
  useJourneyStore,
} from '../src/store/useJourneyStore';

function resetStoreToArrival() {
  useJourneyStore.setState({
    phase: 'arrival',
    activeZone: 'home',
    moreSubSection: 'overview',
    isCameraMoving: false,
    history: [],
    themeId: 'ocean',
    langPreference: 'auto',
    lang: 'id',
    soundEnabled: false,
    toolCategory: 'Semua',
    toolQuery: '',
    selectedToolId: null,
    toolCustomImages: {},
    selectedArticleSlug: null,
    blogCategory: 'Semua',
    blogQuery: '',
    checkedSecurity: [],
    myTestimonials: [],
    hudMinimized: false,
    pinPromptOpen: false,
    cameraHasOffset: false,
    cameraResetCounter: 0,
    toastMessage: null,
    asyaNotif: null,
    activeNpcNotif: null,
    asyaMascotHidden: false,
    asyaTipIndex: 0,
    perfMonitorOpen: false,
    graphicsQuality: 'ultra',
    followNpcId: null,
    followSceneMode: 'auto',
    tourActive: false,
    tourPaused: false,
    tourStepIndex: 0,
    touchPadOpen: false,
    perfStats: {
      fps: 60,
      frameMs: 16.7,
      drawCalls: 0,
      triangles: 0,
      gpuMode: 'Hardware',
      dpr: 1,
      ramSafeGuard: false,
      modalThrottled: false,
    },
  });
}

test('Catalog integrity: 25 unique tools across 17 categories and 7 themes with ocean primary', () => {
  assert.equal(TOOLS.length, 25);
  assert.equal(CATS.length, 17);
  assert.equal(HERO_IDENTITY.brand, 'BSDblog');

  const ids = new Set(TOOLS.map((t) => t.id));
  assert.equal(ids.size, 25);

  for (const tool of TOOLS) {
    assert.ok(tool.name.length > 0);
    assert.ok(CATS.includes(tool.cat), `Unknown category ${tool.cat} on ${tool.id}`);
    assert.ok(tool.f.length > 0);
    assert.ok(tool.u.length > 0);
  }

  assert.equal(THEMES.length, 7);
  assert.equal(THEMES[0].id, 'ocean');
  assert.equal(getTheme('ocean').id, 'ocean');
});

test('Anti-spam PIN & entry guards prevent duplicate starts or invalid state transitions', () => {
  resetStoreToArrival();
  const store = useJourneyStore.getState();

  store.openPinPrompt();
  assert.equal(useJourneyStore.getState().pinPromptOpen, true);

  // Spam-opening PIN prompt should remain idempotent
  store.openPinPrompt();
  assert.equal(useJourneyStore.getState().pinPromptOpen, true);

  // Start journey transitions once to approaching and closes PIN modal
  store.startJourney();
  assert.equal(useJourneyStore.getState().phase, 'approaching');
  assert.equal(useJourneyStore.getState().pinPromptOpen, false);

  // Spam-calling startJourney or navigateZone during approaching must be ignored
  store.startJourney();
  store.navigateZone('tools');
  store.goBack();
  assert.equal(useJourneyStore.getState().phase, 'approaching');
  assert.equal(useJourneyStore.getState().activeZone, 'home');
});

test('AsyaAI statue & companion spam-click cooldown avoids notification flooding', async () => {
  resetStoreToArrival();
  useJourneyStore.setState({ phase: 'lobby', activeZone: 'projects' });
  const store = useJourneyStore.getState();

  // Wait past any prior global cooldown
  await new Promise((r) => setTimeout(r, 300));

  // Rapid burst of 10 spam clicks should trigger only 1 update
  for (let i = 0; i < 10; i++) {
    store.triggerAsyaNotif('3d');
  }
  const firstNotif = useJourneyStore.getState().asyaNotif;
  assert.ok(firstNotif);
  assert.equal(useJourneyStore.getState().asyaTipIndex, 1);

  // After cooldown expires, next click advances cleanly with a strictly higher ID
  await new Promise((r) => setTimeout(r, 310));
  store.triggerAsyaNotif('mascot');
  const secondNotif = useJourneyStore.getState().asyaNotif;
  assert.ok(secondNotif);
  assert.ok(secondNotif.id > firstNotif.id);
  assert.equal(useJourneyStore.getState().asyaTipIndex, 2);
});

test('Theme switch ignores active theme spam & randomizer respects cooldown', async () => {
  resetStoreToArrival();
  const store = useJourneyStore.getState();

  // Redundant setTheme('ocean') must not emit toast
  store.setTheme('ocean', true);
  assert.equal(useJourneyStore.getState().toastMessage, null);

  await new Promise((r) => setTimeout(r, 250));
  store.randomizeTheme();
  const firstPick = useJourneyStore.getState().themeId;
  assert.notEqual(firstPick, 'ocean');

  // Immediate spam call within 220ms must keep the same theme
  store.randomizeTheme();
  assert.equal(useJourneyStore.getState().themeId, firstPick);
});

test('Testimonials enforce cooldown & reject empty/duplicate spam', async () => {
  resetStoreToArrival();
  const store = useJourneyStore.getState();

  store.addTestimonial('Budi', 'a'); // too short
  assert.equal(useJourneyStore.getState().myTestimonials.length, 0);

  await new Promise((r) => setTimeout(r, 950));
  store.addTestimonial('Budi', 'Mantap tampilannya!');
  store.addTestimonial('Budi', 'Mantap tampilannya!'); // immediate spam duplicate
  assert.equal(useJourneyStore.getState().myTestimonials.length, 1);
  assert.equal(TESTIMONIALS.length, 10);
});

test('Static SEO artifacts: index.html JSON-LD, robots.txt, and sitemap.xml cover all 25 blog slugs', () => {
  const rootDir = process.cwd();
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const robots = fs.readFileSync(path.join(rootDir, 'public/robots.txt'), 'utf8');
  const sitemap = fs.readFileSync(path.join(rootDir, 'public/sitemap.xml'), 'utf8');

  assert.match(html, /application\/ld\+json/);
  assert.match(html, /name="robots" content="index, follow"/);
  assert.match(html, /property="og:site_name"/);
  assert.match(html, /name="twitter:title"/);
  assert.match(robots, /Sitemap:\s*\/sitemap\.xml/);
  assert.match(sitemap, /<loc>\/<\/loc>/);

  for (const tool of TOOLS) {
    assert.ok(
      sitemap.includes(`/blog/${tool.id}`),
      `Missing sitemap entry for /blog/${tool.id}`
    );
  }
});

test('Scene constraints: Bloom removed, lamp-only lighting, Sport and MPV 3D cars present', () => {
  const rootDir = process.cwd();
  const canvasSrc = fs.readFileSync(path.join(rootDir, 'src/scene/WorldCanvas.tsx'), 'utf8');
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');

  assert.equal(canvasSrc.includes('UnrealBloomPass'), false);
  assert.equal(canvasSrc.includes('EffectComposer'), false);
  assert.match(archSrc, /'sport'/);
  assert.match(archSrc, /'mpv'/);
  assert.match(archSrc, /lampEmissiveMat/);
});

test('Swipe-to-navigate switches cleanly between home, tools, and projects with phase/modal guards', async () => {
  assert.deepEqual(SWIPE_ZONES, ['home', 'tools', 'projects']);
  assert.equal(resolveSwipeZone('home', 'left'), 'tools');
  assert.equal(resolveSwipeZone('home', 'right'), null);
  assert.equal(resolveSwipeZone('tools', 'left'), 'projects');
  assert.equal(resolveSwipeZone('tools', 'right'), 'home');
  assert.equal(resolveSwipeZone('projects', 'left'), null);
  assert.equal(resolveSwipeZone('projects', 'right'), 'tools');
  assert.equal(resolveSwipeZone('more', 'right'), 'projects');

  // Arrival phase must ignore swipe navigation
  resetStoreToArrival();
  const store = useJourneyStore.getState();
  assert.equal(store.swipeZone('left'), false);
  assert.equal(useJourneyStore.getState().activeZone, 'home');

  // Enter lobby and test swipe navigation home -> tools -> projects -> tools -> home
  useJourneyStore.setState({ phase: 'lobby', activeZone: 'home', isCameraMoving: false });
  await new Promise((r) => setTimeout(r, 260));
  assert.equal(store.swipeZone('left'), true);
  assert.equal(useJourneyStore.getState().activeZone, 'tools');
  assert.equal(useJourneyStore.getState().lastSwipeDirection, 1);

  // Cooldown prevents accidental double-skip
  assert.equal(store.swipeZone('left'), false);
  assert.equal(useJourneyStore.getState().activeZone, 'tools');

  await new Promise((r) => setTimeout(r, 260));
  assert.equal(store.swipeZone('left'), true);
  assert.equal(useJourneyStore.getState().activeZone, 'projects');

  // Open tool detail modal -> swipe should be blocked while modal is open
  useJourneyStore.setState({ selectedToolId: 'ip-scanner' });
  await new Promise((r) => setTimeout(r, 260));
  assert.equal(store.swipeZone('right'), false);
  assert.equal(useJourneyStore.getState().activeZone, 'projects');

  // Close modal -> swipe right navigates projects -> tools -> home
  useJourneyStore.setState({ selectedToolId: null });
  assert.equal(store.swipeZone('right'), true);
  assert.equal(useJourneyStore.getState().activeZone, 'tools');
  assert.equal(useJourneyStore.getState().lastSwipeDirection, -1);

  await new Promise((r) => setTimeout(r, 260));
  assert.equal(store.swipeZone('right'), true);
  assert.equal(useJourneyStore.getState().activeZone, 'home');
});

test('AsyaAI mascot X close/hide action and custom tool photo upload/reset work cleanly', async () => {
  resetStoreToArrival();
  const store = useJourneyStore.getState();

  assert.equal(store.asyaMascotHidden, false);
  store.hideAsyaMascot();
  assert.equal(useJourneyStore.getState().asyaMascotHidden, true);
  assert.equal(useJourneyStore.getState().asyaNotif, null);

  await new Promise((r) => setTimeout(r, 300));
  store.triggerAsyaNotif('3d');
  assert.equal(useJourneyStore.getState().asyaMascotHidden, false);
  assert.ok(useJourneyStore.getState().asyaNotif);

  // Custom photo upload and reset for any of the 25 tools
  const sampleImg = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
  const saved = store.setToolCustomImage(TOOLS[0].id, sampleImg);
  assert.equal(saved, true);
  assert.equal(useJourneyStore.getState().toolCustomImages[TOOLS[0].id], sampleImg);

  store.removeToolCustomImage(TOOLS[0].id);
  assert.equal(useJourneyStore.getState().toolCustomImages[TOOLS[0].id], undefined);
});

test('Perf HUD restored with shortcut P, telemetry & quality presets, glass panels active, and symmetric 16:10 posters', () => {
  resetStoreToArrival();
  const store = useJourneyStore.getState();

  assert.equal(store.perfMonitorOpen, false);
  store.togglePerfMonitor();
  assert.equal(useJourneyStore.getState().perfMonitorOpen, true);
  store.setGraphicsQuality('low');
  assert.equal(useJourneyStore.getState().graphicsQuality, 'low');
  store.setPerfStats({
    fps: 58,
    frameMs: 17.2,
    drawCalls: 142,
    triangles: 48200,
    gpuMode: 'Hardware',
    dpr: 0.75,
  });
  assert.equal(useJourneyStore.getState().perfStats.drawCalls, 142);

  const rootDir = process.cwd();
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');
  const canvasSrc = fs.readFileSync(path.join(rootDir, 'src/scene/WorldCanvas.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');
  const topBarSrc = fs.readFileSync(path.join(rootDir, 'src/components/TopBar.tsx'), 'utf8');
  const themeSrc = fs.readFileSync(path.join(rootDir, 'src/components/ThemeDrawer.tsx'), 'utf8');
  const arrivalSrc = fs.readFileSync(path.join(rootDir, 'src/components/ArrivalOverlay.tsx'), 'utf8');
  const mascotSrc = fs.readFileSync(path.join(rootDir, 'src/components/AsyaRobotCompanion.tsx'), 'utf8');
  const svgSrc = fs.readFileSync(path.join(rootDir, 'src/utils/toolPreviewSvg.ts'), 'utf8');
  const toolsZoneSrc = fs.readFileSync(path.join(rootDir, 'src/components/ToolsZone.tsx'), 'utf8');
  const moreZoneSrc = fs.readFileSync(path.join(rootDir, 'src/components/MoreZone.tsx'), 'utf8');

  // Perf HUD restored end-to-end
  assert.equal(fs.existsSync(path.join(rootDir, 'src/components/PerformanceHud.tsx')), true);
  assert.match(appSrc, /<PerformanceHud/);
  assert.match(appSrc, /e\.key === 'p' \|\| e\.key === 'P'/);
  assert.match(topBarSrc, /togglePerfMonitor/);
  assert.match(canvasSrc, /setPerfStats/);
  assert.match(archSrc, /setShadowEnabled/);

  // Glass transparent styling applied to TopBar, ThemeDrawer, and ArrivalOverlay
  assert.match(topBarSrc, /glass-panel/);
  assert.match(themeSrc, /glass-panel/);
  assert.match(arrivalSrc, /glass-panel/);

  // Mascot X symbol button present
  assert.match(mascotSrc, /hideAsyaMascot/);

  // Symmetric 16:10 (320x200) poster & banner framing
  assert.match(svgSrc, /viewBox="0 0 320 200"/);
  assert.match(toolsZoneSrc, /aspect-\[16\/10\]/);
  assert.equal(moreZoneSrc.includes('aspect-[16/9]'), false);

  // Project boards remain clear of East Wing zoom corridor and fade on proximity
  assert.equal(archSrc.includes('pos: [11, 0.24, -12]'), false);
  assert.match(archSrc, /projSlab\.position\.set\(3\.2,\s*5\.2,\s*-6\.5\)/);
  assert.match(archSrc, /Camera proximity auto-fade/);
});

test('Responsive PC / Tablet / HP UI flexibility across all features with safe-area & LobbyHomePanel untouched', () => {
  const rootDir = process.cwd();
  const topBarSrc = fs.readFileSync(path.join(rootDir, 'src/components/TopBar.tsx'), 'utf8');
  const arrivalSrc = fs.readFileSync(path.join(rootDir, 'src/components/ArrivalOverlay.tsx'), 'utf8');
  const perfHudSrc = fs.readFileSync(path.join(rootDir, 'src/components/PerformanceHud.tsx'), 'utf8');
  const pinGateSrc = fs.readFileSync(path.join(rootDir, 'src/components/PinGateModal.tsx'), 'utf8');
  const swipeSrc = fs.readFileSync(path.join(rootDir, 'src/components/SwipeNavigator.tsx'), 'utf8');
  const toolsZoneSrc = fs.readFileSync(path.join(rootDir, 'src/components/ToolsZone.tsx'), 'utf8');
  const projectsZoneSrc = fs.readFileSync(path.join(rootDir, 'src/components/ProjectsZone.tsx'), 'utf8');
  const moreZoneSrc = fs.readFileSync(path.join(rootDir, 'src/components/MoreZone.tsx'), 'utf8');
  const detailModalSrc = fs.readFileSync(path.join(rootDir, 'src/components/ToolDetailModal.tsx'), 'utf8');
  const mascotSrc = fs.readFileSync(path.join(rootDir, 'src/components/AsyaRobotCompanion.tsx'), 'utf8');
  const themeSrc = fs.readFileSync(path.join(rootDir, 'src/components/ThemeDrawer.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');

  // Safe-area insets for notched mobile devices & iOS/Android gesture bars
  assert.match(topBarSrc, /safe-area-inset-top/);
  assert.match(arrivalSrc, /safe-area-inset-bottom/);
  assert.match(toolsZoneSrc, /safe-area-inset-top/);
  assert.match(projectsZoneSrc, /safe-area-inset-bottom/);
  assert.match(moreZoneSrc, /safe-area-inset-bottom/);
  assert.match(themeSrc, /safe-area-inset-top/);
  assert.match(appSrc, /safe-area-inset-bottom/);

  // Mobile/Tablet/PC adaptive ergonomics
  assert.match(perfHudSrc, /setCompact/);
  assert.match(perfHudSrc, /setDock/);
  assert.match(pinGateSrc, /max-height:560px/);
  assert.match(toolsZoneSrc, /2xl:grid-cols-4/);
  assert.match(moreZoneSrc, /<ViewSwipeStrip/);
  assert.match(moreZoneSrc, /2xl:grid-cols-4/);
  assert.match(moreZoneSrc, /lg:sticky/);
  assert.match(detailModalSrc, /md:sticky/);
  assert.match(swipeSrc, /w-full .*justify-between.*sm:w-auto/);
  assert.match(mascotSrc, /visualViewport/);
});

test('Max Ultra default graphics resolution selectable from Perf HUD, calibrated 7-theme lamps, and monitor SVG icon', () => {
  const rootDir = process.cwd();
  const storeSrc = fs.readFileSync(path.join(rootDir, 'src/store/useJourneyStore.ts'), 'utf8');
  const perfHudSrc = fs.readFileSync(path.join(rootDir, 'src/components/PerformanceHud.tsx'), 'utf8');
  const canvasSrc = fs.readFileSync(path.join(rootDir, 'src/scene/WorldCanvas.tsx'), 'utf8');
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const topBarSrc = fs.readFileSync(path.join(rootDir, 'src/components/TopBar.tsx'), 'utf8');

  // Default graphics quality is Max Ultra ('ultra') and selectable in Perf HUD
  assert.match(storeSrc, /return 'ultra'/);
  assert.match(perfHudSrc, /id:\s*'ultra',\s*label:\s*'Max Ultra'/);
  assert.match(canvasSrc, /Math\.min\(Math\.max\(nativeDpr,\s*2\),\s*3\)/);

  resetStoreToArrival();
  const store = useJourneyStore.getState();
  assert.equal(store.graphicsQuality, 'ultra');
  store.setGraphicsQuality('medium');
  assert.equal(useJourneyStore.getState().graphicsQuality, 'medium');
  store.setGraphicsQuality('ultra');
  assert.equal(useJourneyStore.getState().graphicsQuality, 'ultra');

  // All 7 themes define calibrated lamp & environment lighting fields
  for (const theme of THEMES) {
    assert.ok(theme.envIntensity > 0 && theme.envIntensity <= 1.2);
    assert.ok(theme.exposure > 0.8 && theme.exposure <= 1.3);
    assert.ok(theme.lampLightIntensity > 0);
    assert.ok(theme.lampBulbIntensity > 0);
    assert.ok(theme.interiorLightIntensity >= 20);
    assert.match(theme.lampLightColor, /^#[0-9a-f]{6}$/i);
    assert.match(theme.interiorLightColor, /^#[0-9a-f]{6}$/i);
  }
  assert.match(canvasSrc, /scene\.environmentIntensity = theme\.envIntensity/);
  assert.match(canvasSrc, /renderer\.toneMappingExposure = theme\.exposure/);
  assert.match(archSrc, /theme\.lampBulbEmissive/);
  assert.match(archSrc, /theme\.interiorLightIntensity/);

  // Monitor SVG icon in favicon and TopBar brand
  assert.equal(fs.existsSync(path.join(rootDir, 'public/favicon.svg')), true);
  const faviconSvg = fs.readFileSync(path.join(rootDir, 'public/favicon.svg'), 'utf8');
  assert.match(faviconSvg, /<svg[\s\S]*<rect/);
  assert.match(htmlSrc, /href="\/favicon\.svg"/);
  assert.match(topBarSrc, /viewBox="0 0 28 28"/);
});

test('Inner door lights are flicker-free with non-overlapping threshold, floor, and door seal geometry', () => {
  const rootDir = process.cwd();
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');

  // No sinusoidal strobing on lift status or door edge emissives
  assert.equal(archSrc.includes('Math.sin(elapsed * 10)'), false);
  assert.match(archSrc, /liftStatusMat\.emissiveIntensity = THREE\.MathUtils\.lerp/);
  assert.match(archSrc, /doorEdgeMat\.emissiveIntensity = THREE\.MathUtils\.lerp/);

  // Non-overlapping plazaBase / lobbyFloor seam and non-overlapping closed inner door seals
  assert.match(archSrc, /plazaBase\.position\.set\(0,\s*0\.12,\s*22\.1\)/);
  assert.match(archSrc, /lobbyFloor\.position\.set\(0,\s*0\.24,\s*-15\.5\)/);
  assert.match(archSrc, /leftInnerDoor\.position\.set\(-0\.945,\s*0\.28,\s*10\.62\)/);
  assert.match(archSrc, /rightInnerDoor\.position\.set\(0\.945,\s*0\.28,\s*10\.62\)/);
  assert.match(archSrc, /BoxGeometry\(0\.04,\s*h - 0\.18,\s*d - 0\.01\)/);
});

test('Mobile performance optimizations, camera-facing 3D interactives, smooth reveal timing, and light/dark UI contrast', () => {
  const rootDir = process.cwd();
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');
  const canvasSrc = fs.readFileSync(path.join(rootDir, 'src/scene/WorldCanvas.tsx'), 'utf8');
  const storeSrc = fs.readFileSync(path.join(rootDir, 'src/store/useJourneyStore.ts'), 'utf8');
  const perfHudSrc = fs.readFileSync(path.join(rootDir, 'src/components/PerformanceHud.tsx'), 'utf8');
  const pinGateSrc = fs.readFileSync(path.join(rootDir, 'src/components/PinGateModal.tsx'), 'utf8');

  // InstancedMesh + merged static geometry + quality tier budgets
  assert.match(archSrc, /new THREE\.InstancedMesh/);
  assert.match(archSrc, /BufferGeometryUtils\.mergeGeometries/);
  assert.match(archSrc, /setQualityTier/);
  assert.match(archSrc, /setActiveToolId/);

  // Sliding door glass uses single-sided 2.4cm BoxGeometry (no DoubleSide alpha flicker)
  assert.match(archSrc, /side:\s*THREE\.FrontSide/);
  assert.match(archSrc, /BoxGeometry\(w - 0\.28,\s*h \* 0\.5 - 0\.57,\s*0\.024\)/);

  // Camera-facing 3D interactive elements
  assert.match(archSrc, /dampAngleY\(asyaGroup\.rotation\.y/);
  assert.match(archSrc, /dampAngleY\(projSlab\.rotation\.y/);
  assert.match(archSrc, /dampAngleY\(pmMeta\.group\.rotation\.y/);
  assert.match(archSrc, /entry\.group\.quaternion\.slerp/);

  // Static cached shadow maps & quality sync in WorldCanvas
  assert.match(canvasSrc, /renderer\.shadowMap\.autoUpdate = false/);
  assert.match(canvasSrc, /world\.setQualityTier\(quality\)/);
  assert.match(canvasSrc, /setActiveToolId\(selectedToolId\)/);

  // Fast panel reveal without 3000ms artificial stall
  const delayMatch = storeSrc.match(/const PANEL_REVEAL_DELAY_MS = (\d+);/);
  assert.ok(delayMatch);
  assert.ok(Number(delayMatch[1]) <= 300);

  // Light/dark theme accessible contrast pairs
  assert.match(perfHudSrc, /text-emerald-600 dark:text-emerald-400/);
  assert.match(pinGateSrc, /dark:text-emerald-300/);
});

test('Auto-detect & trilingual translation (ID / EN / ZH) works across UI copy and all 25 tools', () => {
  assert.equal(resolveAppLang('id'), 'id');
  assert.equal(resolveAppLang('en'), 'en');
  assert.equal(resolveAppLang('zh'), 'zh');
  assert.ok(['id', 'en', 'zh'].includes(detectBrowserLang()));

  const idTools = getLocalizedTools('id');
  const enTools = getLocalizedTools('en');
  const zhTools = getLocalizedTools('zh');
  assert.equal(idTools.length, 25);
  assert.equal(enTools.length, 25);
  assert.equal(zhTools.length, 25);
  assert.notEqual(enTools[0].d, idTools[0].d);
  assert.notEqual(zhTools[0].d, enTools[0].d);

  assert.equal(getUiCopy('id').toolsZone.allCategory, 'Semua');
  assert.equal(getUiCopy('en').toolsZone.allCategory, 'All');
  assert.equal(getUiCopy('zh').toolsZone.allCategory, '全部');

  resetStoreToArrival();
  const store = useJourneyStore.getState();
  store.setLangPreference('en', false);
  assert.equal(useJourneyStore.getState().lang, 'en');
  store.setLangPreference('zh', false);
  assert.equal(useJourneyStore.getState().lang, 'zh');
  store.setLangPreference('auto', false);
  assert.equal(useJourneyStore.getState().langPreference, 'auto');
});

test('8 white indoor split AC units, 5 interactive Roblox NPCs with shirt job labels, and 3/4 GB RAM guard', async () => {
  const rootDir = process.cwd();
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');
  const texSrc = fs.readFileSync(path.join(rootDir, 'src/scene/textures.ts'), 'utf8');
  const canvasSrc = fs.readFileSync(path.join(rootDir, 'src/scene/WorldCanvas.tsx'), 'utf8');
  const topBarSrc = fs.readFileSync(path.join(rootDir, 'src/components/TopBar.tsx'), 'utf8');

  // TopBar exposes Auto / ID / EN / 中文 switcher
  assert.match(topBarSrc, /setLangPreference/);

  // 8 outside white split AC units + 3 room-centered ACs + 2 lobby above-door ACs (#f8fafc white shell)
  const acStart = archSrc.indexOf('const splitAcPositions');
  const acArrayStart = archSrc.indexOf('= [', acStart);
  const acSection = archSrc.slice(acArrayStart, archSrc.indexOf('const roomAcPositions', acArrayStart));
  const acCount = (acSection.match(/rotY:/g) ?? []).length;
  assert.equal(acCount, 8);
  assert.match(archSrc, /color:\s*'#f8fafc'/);
  assert.match(archSrc, /acBodyInst/);

  // 5 interactive Roblox NPCs + shirt job label renderer
  assert.match(texSrc, /export function createNpcShirtTexture/);
  assert.match(texSrc, /export function createNpcFaceTexture/);
  assert.match(archSrc, /id:\s*'outdoor-security'[\s\S]*jobLabel:\s*'Security'[\s\S]*gender:\s*'male'/);
  assert.match(archSrc, /id:\s*'main-staff'[\s\S]*jobLabel:\s*'Staff'[\s\S]*gender:\s*'female'/);
  assert.match(archSrc, /id:\s*'tools-staff'[\s\S]*jobLabel:\s*'Staff'[\s\S]*gender:\s*'male'/);
  assert.match(archSrc, /id:\s*'project-engineer'[\s\S]*jobLabel:\s*'Engineer'[\s\S]*gender:\s*'male'/);
  assert.match(archSrc, /id:\s*'more-author'[\s\S]*jobLabel:\s*'Author'[\s\S]*gender:\s*'male'[\s\S]*variant:\s*'author'/);

  // 3GB/4GB RAM safe pixel buffer & shadow guard
  assert.match(canvasSrc, /function isConstrainedRamDevice/);
  assert.match(canvasSrc, /deviceMemory/);
  assert.match(canvasSrc, /ramSafeGuard:\s*isConstrainedRamDevice\(\)/);

  // Interactive NPC dialog state works cleanly with cooldown
  resetStoreToArrival();
  const store = useJourneyStore.getState();
  await new Promise((r) => setTimeout(r, 250));
  store.triggerNpcInteract('main-staff');
  assert.equal(useJourneyStore.getState().activeNpcNotif?.jobLabel, 'Staff');
  assert.equal(useJourneyStore.getState().activeNpcNotif?.personaTag, 'Female Staff');
  store.dismissNpcNotif();
  assert.equal(useJourneyStore.getState().activeNpcNotif, null);
});

test('Black/black Author NPC, unified hamburger menu language selector, vertical PIN modal to Security, 4-unit Server/Electric racks, 8 PCs, sofas, partitions & 4 Operator NPCs', async () => {
  const rootDir = process.cwd();
  const topBarSrc = fs.readFileSync(path.join(rootDir, 'src/components/TopBar.tsx'), 'utf8');
  const pinGateSrc = fs.readFileSync(path.join(rootDir, 'src/components/PinGateModal.tsx'), 'utf8');
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');
  const canvasSrc = fs.readFileSync(path.join(rootDir, 'src/scene/WorldCanvas.tsx'), 'utf8');
  const texSrc = fs.readFileSync(path.join(rootDir, 'src/scene/textures.ts'), 'utf8');

  // 1. Author NPC black/black outfit
  assert.match(
    archSrc,
    /id:\s*'more-author'[\s\S]*shirtHex:\s*'#09090b'[\s\S]*badgeBgHex:\s*'#050507'[\s\S]*pantsHex:\s*'#050507'[\s\S]*shoeHex:\s*'#050507'/
  );

  // 2. Translate button removed from TopBar main header row & unified inside 3-line hamburger across PC/Tab/HP
  assert.equal(topBarSrc.includes('cycleLanguage'), false);
  assert.equal(topBarSrc.includes("inLobby ? 'md:hidden' : 'sm:hidden'"), false);
  assert.match(topBarSrc, /<Menu className="h-4 w-4" \/>/);
  assert.match(topBarSrc, /setLangPreference\(opt\.id, true\)/);

  // 3. Vertical PinGateModal without showing 8888 & directing info to Security NPC
  assert.match(pinGateSrc, /max-w-\[336px\]/);
  assert.match(pinGateSrc, /flex-col gap-3/);
  assert.equal(pinGateSrc.includes('showPin'), false);
  assert.equal(pinGateSrc.includes('EyeOff'), false);
  assert.equal(pinGateSrc.includes('{VALID_PIN}'), false);
  assert.match(pinGateSrc, /triggerNpcInteract\('outdoor-security'\)/);

  // 4. 4-unit joined Server Rack + 4-unit joined Electric Panel Rack + Acrylic Boards + 11 PCs/Desks/Chairs + Sofas
  assert.match(texSrc, /export function createServerRackTexture/);
  assert.match(texSrc, /export function createElectricPanelTexture/);
  assert.match(texSrc, /export function createPcMonitorTexture/);
  assert.match(archSrc, /for \(let u = 0; u < 4; u\+\+\)/);
  assert.match(archSrc, /serverLedCyanInst/);
  assert.match(archSrc, /elecFrameParts/);
  assert.match(archSrc, /mergedAcrylicPanels/);
  assert.match(archSrc, /casterWheelGeo/);
  assert.match(archSrc, /sofaFabricParts/);

  // Count 16 spread workstations across all bays in workstationSpots
  const wsStart = archSrc.indexOf('const workstationSpots');
  const wsArrayStart = archSrc.indexOf('= [', wsStart);
  const wsSection = archSrc.slice(wsArrayStart, archSrc.indexOf('const getChairSpot', wsArrayStart));
  assert.equal((wsSection.match(/rotY:/g) ?? []).length, 16);

  // 5. 4 Operator NPCs (female-2 / male-2) with same shirt color (#0369a1)
  assert.match(
    archSrc,
    /id:\s*'operator-m1'[\s\S]*jobLabel:\s*'Operator'[\s\S]*gender:\s*'male'[\s\S]*pos:\s*\[13\.57,\s*0\.24,\s*-31\.4\]/
  );
  assert.match(
    archSrc,
    /id:\s*'operator-f1'[\s\S]*jobLabel:\s*'Operator'[\s\S]*gender:\s*'female'[\s\S]*pos:\s*\[2\.8,\s*11\.18,\s*-30\.9\]/
  );
  assert.match(archSrc, /id:\s*'operator-m2'[\s\S]*jobLabel:\s*'Operator'[\s\S]*gender:\s*'male'/);
  assert.match(archSrc, /id:\s*'operator-f2'[\s\S]*jobLabel:\s*'Operator'[\s\S]*gender:\s*'female'/);

  // 6. Resolution buffer sync in WorldCanvas applyQuality
  assert.match(canvasSrc, /renderer\.setSize\(vw,\s*vh,\s*false\)/);

  // Interactive Operator NPC store check
  resetStoreToArrival();
  const store = useJourneyStore.getState();
  await new Promise((r) => setTimeout(r, 250));
  store.triggerNpcInteract('operator-f1');
  assert.equal(useJourneyStore.getState().activeNpcNotif?.jobLabel, 'Operator');
  assert.equal(useJourneyStore.getState().activeNpcNotif?.personaTag, 'Female Operator (Tool Developer)');
  store.dismissNpcNotif();
});

test('Compact floating hamburger drawer, no duplicate FPS header button, indoor glass-touch, corner walls & 12s DevTool-to-Author NPC patrol', () => {
  const rootDir = process.cwd();
  const topBarSrc = fs.readFileSync(path.join(rootDir, 'src/components/TopBar.tsx'), 'utf8');
  const cssSrc = fs.readFileSync(path.join(rootDir, 'src/index.css'), 'utf8');
  const appSrc = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');
  const swipeSrc = fs.readFileSync(path.join(rootDir, 'src/components/SwipeNavigator.tsx'), 'utf8');
  const toolsZoneSrc = fs.readFileSync(path.join(rootDir, 'src/components/ToolsZone.tsx'), 'utf8');
  const projectsZoneSrc = fs.readFileSync(path.join(rootDir, 'src/components/ProjectsZone.tsx'), 'utf8');
  const moreZoneSrc = fs.readFileSync(path.join(rootDir, 'src/components/MoreZone.tsx'), 'utf8');
  const soundSrc = fs.readFileSync(path.join(rootDir, 'src/utils/sound.ts'), 'utf8');
  const storeSrc = fs.readFileSync(path.join(rootDir, 'src/store/useJourneyStore.ts'), 'utf8');
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');

  // 1. Header stays clean single-row without duplicate FPS button; hamburger drawer floats compactly outside <header>
  const headerStart = topBarSrc.indexOf('<header');
  const headerEnd = topBarSrc.indexOf('</header>', headerStart);
  const headerBlock = topBarSrc.slice(headerStart, headerEnd);
  assert.match(headerBlock, /glass-panel/);
  assert.equal(headerBlock.includes('togglePerfMonitor'), false);

  const navStart = topBarSrc.indexOf('<motion.nav');
  const navEnd = topBarSrc.indexOf('</motion.nav>', navStart);
  const navBlock = topBarSrc.slice(navStart, navEnd);
  assert.ok(navStart > headerEnd, 'Hamburger drawer must render outside <header> as compact floating menu');
  assert.match(navBlock, /w-\[min\(20\.5rem,calc\(100vw-20px\)\)\]/);
  assert.equal(navBlock.includes('toggleSound'), false);
  assert.match(navBlock, /togglePerfMonitor/);
  assert.match(navBlock, /setLangPreference/);

  // 2. Transparent glass-chip + theme-reactive glass-touch glow on padded buttons
  assert.match(cssSrc, /\.glass-touch:active/);
  assert.match(topBarSrc, /glass-chip glass-touch/);
  assert.match(swipeSrc, /glass-chip glass-touch/);
  assert.match(toolsZoneSrc, /glass-chip glass-touch/);
  assert.match(projectsZoneSrc, /glass-chip glass-touch/);
  assert.match(moreZoneSrc, /glass-chip glass-touch/);

  // 3. Both front-corner indoor wall gaps sealed flush into side walls with fillet detailing & exposed void roof preserved
  assert.match(archSrc, /frontCornerWallL\.position\.set\(-31\.625,\s*12,\s*12\)/);
  assert.match(archSrc, /frontCornerWallR\.position\.set\(31\.625,\s*12,\s*12\)/);
  assert.match(archSrc, /mergedCornerFillets/);
  assert.match(archSrc, /mergedCornerTrim/);
  assert.match(archSrc, /mergedCornerAccent/);
  assert.match(archSrc, /new THREE\.BoxGeometry\(58,\s*1\.8,\s*56\)/);

  // 4. Audio SFX deduplicated
  assert.match(soundSrc, /suppressTapUntil/);
  assert.match(soundSrc, /setEnabled\(val:\s*boolean,\s*silent\s*=\s*false\)/);
  assert.match(storeSrc, /soundEngine\.setEnabled\(initialSound,\s*true\)/);
  assert.match(appSrc, /target\.closest\('\[data-sfx\]'\)/);
  assert.equal(projectsZoneSrc.includes("soundEngine.play('bot')"), false);

  // 5. Continuous looping NPC choreographies & seated PC postures
  assert.match(archSrc, /const PATROL_PAUSE_SEC = 12;/);
  assert.match(archSrc, /femToCoffeePath/);
  assert.match(archSrc, /legLPivot/);
  assert.match(archSrc, /femPatrol\.phase === 'at_coffee'/);
});

test('Glass skylight roof panels, NPC-proportioned PC/Sofa & joint 22s Author+DevTool sofa choreography', () => {
  const rootDir = process.cwd();
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');

  // 1. Realistic tinted skylight glass bays + mullions covering side roof void openings
  assert.match(archSrc, /const roofGlassMat = track\(/);
  assert.match(archSrc, /skylightGlassL\.position\.set\(-31\.35,\s*24\.16,\s*-15\.6\)/);
  assert.match(archSrc, /skylightGlassR\.position\.set\(31\.35,\s*24\.16,\s*-15\.6\)/);
  assert.match(archSrc, /mergedSkylightFrames/);
  assert.match(archSrc, /roofGlassMat\.color\.set\(theme\.buildingGlass\)/);

  // 2. Outdoor Security remains stationary at front post (reverted from patrol)
  assert.equal(archSrc.includes('secPatrol'), false);
  assert.equal(archSrc.includes('FRONT_PATROL_PAUSE_SEC'), false);

  // 3. Tools Specialist choreography: Reception (5s) -> 5x CardTool monitor check (5s) -> SW PC Sit (18s)
  assert.match(archSrc, /const RECEPTION_INTERACT_SEC = 5;/);
  assert.match(archSrc, /const CARD_CHECK_SEC = 5;/);
  assert.match(archSrc, /const TOOLS_PC_SIT_SEC = 18;/);
  assert.match(archSrc, /const PC_SIT_SEC = 12;/);
  assert.match(archSrc, /cardInspectSpots/);
  assert.match(archSrc, /toolsPatrol/);

  // 4. Author & Female DevTool Operator joint 22s DevTool sofa-table hangout + return to original spots
  assert.match(archSrc, /const SOFA_HANGOUT_SEC = 30;/);
  assert.match(archSrc, /authorPatrol/);
  assert.match(archSrc, /authorToCoffeePath/);
  assert.match(archSrc, /authorToSeSofaPath/);
  assert.match(archSrc, /authorSeSofaToPcPath/);
  assert.match(archSrc, /femToCoffeePath/);
  assert.match(archSrc, /femToSeSofaPath/);
  assert.match(archSrc, /femSeSofaToPcPath/);

  // 5. PC Workstations & Lounge Sofas calibrated to 2.94m Roblox NPC proportions
  assert.match(archSrc, /new THREE\.BoxGeometry\(2\.75,\s*0\.11,\s*1\.32\)/);
  assert.match(archSrc, /new THREE\.BoxGeometry\(1\.18,\s*0\.14,\s*1\.02\)/);
  assert.match(archSrc, /new THREE\.BoxGeometry\(4\.36,\s*0\.46,\s*1\.52\)/);
  assert.match(archSrc, /new THREE\.BoxGeometry\(2\.4,\s*0\.1,\s*1\.12\)/);
  assert.match(archSrc, /blueFrontPatrol/);
  assert.match(archSrc, /npc\.legL\.rotation\.x = THREE\.MathUtils\.lerp\(npc\.legL\.rotation\.x,\s*-1\.46/);
  assert.match(archSrc, /npc\.legR\.rotation\.x = THREE\.MathUtils\.lerp\(npc\.legR\.rotation\.x,\s*-1\.46/);
});

test('Doorway-only wall containment, spatial muteable NPC footsteps, Guest NPCs (22s SW sofa) & smooth limb transitions', async () => {
  const rootDir = process.cwd();
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');
  const rigSrc = fs.readFileSync(path.join(rootDir, 'src/scene/CameraRig.ts'), 'utf8');
  const canvasSrc = fs.readFileSync(path.join(rootDir, 'src/scene/WorldCanvas.tsx'), 'utf8');
  const soundSrc = fs.readFileSync(path.join(rootDir, 'src/utils/sound.ts'), 'utf8');
  const i18nSrc = fs.readFileSync(path.join(rootDir, 'src/data/i18n.ts'), 'utf8');
  const appSrc = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');

  // 1. Main indoor/outdoor camera routes strictly through open doorway without passing through main wall
  assert.match(archSrc, /isDoorOpen:\s*\(\)\s*=>\s*doorRawProgress\s*>=\s*0\.72/);
  assert.match(rigSrc, /private absorbCurrentCameraPose\(\)/);
  assert.match(rigSrc, /private enforceWallBounds\(/);
  assert.match(rigSrc, /doorsOpen(?::\s*boolean)?\s*=\s*false/);
  assert.match(canvasSrc, /rig\.update\(delta,\s*phaseRef\.current,\s*reducedMotion,\s*world\.isDoorOpen\(\)\)/);

  // 2. Spatial NPC footstep audio attenuates to 0 with distance / closed main wall & respects mute state
  assert.match(soundSrc, /private masterGain:\s*GainNode\s*\|\s*null\s*=\s*null/);
  assert.match(soundSrc, /unlock\(\)/);
  assert.match(soundSrc, /playFootstep\(attenuation:\s*number/);
  assert.match(archSrc, /const MAX_FOOTSTEP_DIST = 14;/);
  assert.match(archSrc, /soundEngine\.playFootstep\(/);
  assert.match(appSrc, /soundEngine\.unlock\(\)/);

  // 3. Left (Red) & Right (Pink) Guest NPCs seated on separate SW/SE Sofas (never standing idle) with max-2-NPC mainjob mutex
  assert.match(i18nSrc, /'guest-left'\s*\|\s*'guest-right'/);
  assert.match(archSrc, /id:\s*'guest-left'[\s\S]*shirtHex:\s*'#dc2626'/);
  assert.match(archSrc, /id:\s*'guest-right'[\s\S]*shirtHex:\s*'#ec4899'/);
  assert.match(archSrc, /swGuestSofaSeat:\s*readonly\s*\[number,\s*number\]\s*=\s*\[-17\.8,\s*4\.75\]/);
  assert.match(archSrc, /seGuestSofaSeat:\s*readonly\s*\[number,\s*number\]\s*=\s*\[21\.6,\s*7\.48\]/);
  assert.match(archSrc, /phase:\s*'sofa_wait'/);
  assert.match(archSrc, /let receptionBusyBy:\s*null\s*\|\s*'tools'\s*\|\s*'guest-left'\s*\|\s*'guest-right'/);
  assert.match(archSrc, /const rightGuestNeedsOp2 =/);
  assert.match(archSrc, /guestLeftPatrol/);
  assert.match(archSrc, /guestRightPatrol/);
  assert.match(appSrc, /case 'guest-left':/);
  assert.match(appSrc, /case 'guest-right':/);

  // 4. White-helmet Lead Engineer sequential chat with both operators -> Floor 2 server inspect (30s) -> chat round 2 -> PC
  assert.match(archSrc, /id:\s*'project-engineer'[\s\S]*hatColor:\s*'#f8fafc'/);
  assert.match(archSrc, /const engToFloor2Path/);
  assert.match(archSrc, /const engFloor2ToM1Path/);
  assert.match(archSrc, /inspect_server/);
  assert.match(archSrc, /m1Patrol/);
  assert.match(archSrc, /m2Patrol/);
  assert.match(archSrc, /engPatrol/);

  // 5. Smooth exponential limb interpolation across walking/idle/seated postures
  assert.match(archSrc, /const limbBlend = 1 - Math\.exp\(-12 \* dt\);/);

  // 6. Interactive Guest & Lead Engineer NPC store dispatch works cleanly
  resetStoreToArrival();
  const store = useJourneyStore.getState();
  await new Promise((r) => setTimeout(r, 250));
  store.triggerNpcInteract('guest-left');
  assert.equal(useJourneyStore.getState().activeNpcNotif?.npcId, 'guest-left');
  await new Promise((r) => setTimeout(r, 250));
  store.triggerNpcInteract('guest-right');
  assert.equal(useJourneyStore.getState().activeNpcNotif?.npcId, 'guest-right');
  store.dismissNpcNotif();
  assert.equal(useJourneyStore.getState().activeNpcNotif, null);
});

test('Ceiling-height Cloud/More/ToolDev rooms, 4 auto sliding glass doors, Acrylic reception desk, symmetric banners, 13 ACs, 11 PCs & dark-room lighting', () => {
  const rootDir = process.cwd();
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');
  const texSrc = fs.readFileSync(path.join(rootDir, 'src/scene/textures.ts'), 'utf8');

  // 1. Procedural perforated metal (Plat Besi Berlubang) & acrylic textures
  assert.match(texSrc, /export function createPerforatedMetalTexture/);
  assert.match(texSrc, /export function createAcrylicBoardTexture/);

  // 2. Ceiling-height partitions: Cloud perforated metal + More & ToolDev high-transparency glass (AI, Reception, Guest Sofas & CardTool unpartitioned)
  assert.match(archSrc, /const ROOM_CEIL_TOP = 23\.8;/);
  assert.match(archSrc, /mergedPerforatedWalls/);
  assert.match(archSrc, /mergedGlassPartitions/);
  assert.equal(archSrc.includes('woodPartitionSpecs'), false);
  assert.equal(archSrc.includes('woodSlatInst'), false);

  // 3. 3 Automatic front sliding glass doors triggered smoothly by NPCs or camera proximity (More center-only door)
  assert.match(archSrc, /buildAutoRoomSlidingDoor\('cloud-front',\s*21\.1,\s*-29\.0/);
  assert.match(archSrc, /buildAutoRoomSlidingDoor\('more-front',\s*0,\s*-22\.5/);
  assert.match(archSrc, /buildAutoRoomSlidingDoor\('tooldev-front',\s*-22\.0,\s*-27\.2/);
  assert.match(archSrc, /const DOOR_TRIGGER_RADIUS = 6\.4;/);

  // 4. Acrylic reception desk shield (low height 1.56m so Card Info / portals remain completely clear)
  assert.match(archSrc, /const acrylicBoardSpecs:/);
  assert.match(archSrc, /x:\s*-5\.2,\s*z:\s*-2\.42,\s*len:\s*2\.95,\s*height:\s*1\.56/);

  // 5. Banners ONLY in Tool Gallery & AI Wing (no back room banners)
  assert.match(archSrc, /leftMural\.position\.set\(-33\.15,\s*14\.8,\s*-12\)/);
  assert.match(archSrc, /rightMural\.position\.set\(33\.15,\s*14\.8,\s*-12\)/);
  assert.equal(archSrc.includes('toolDevBanner'), false);
  assert.equal(archSrc.includes('cloudBanner'), false);
  assert.equal(archSrc.includes('backMural'), false);

  // 6. Rebalanced ACs: 8 outside rooms + 6 in rooms (2 per room) + 2 above lobby entrance door = 16 total
  const roomAcStart = archSrc.indexOf('const roomAcPositions');
  const roomAcSlice = archSrc.slice(
    archSrc.indexOf('= [', roomAcStart),
    archSrc.indexOf('const lobbyDoorAcPositions', roomAcStart)
  );
  const doorAcStart = archSrc.indexOf('const lobbyDoorAcPositions');
  const doorAcSlice = archSrc.slice(
    archSrc.indexOf('= [', doorAcStart),
    archSrc.indexOf('const allAcPositions', doorAcStart)
  );
  assert.equal((roomAcSlice.match(/rotY:/g) ?? []).length, 6);
  assert.equal((doorAcSlice.match(/rotY:/g) ?? []).length, 2);

  // 7. Dedicated ceiling lights inside enclosed rooms synced to all 7 themes
  assert.match(archSrc, /const toolDevRoomLight = new THREE\.PointLight/);
  assert.match(archSrc, /const moreRoomLight = new THREE\.PointLight/);
  assert.match(archSrc, /const cloudRoomLight = new THREE\.PointLight/);
  assert.match(archSrc, /partitionGlassMat\.color\.set\(theme\.buildingGlass\)/);
  assert.match(archSrc, /perforatedMetalMat\.color\.set\(/);
  assert.match(archSrc, /acLedMat\.color\.set\(theme\.uiAccent\)/);
});

test('Open More Room (no rotunda pillars), door-only glass columns, center-only More door, Cloud PCs near rack/panel, small room labels, no Reception chair, room camera entry, Follow stability & bounded swivel chairs', async () => {
  const rootDir = process.cwd();
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');
  const texSrc = fs.readFileSync(path.join(rootDir, 'src/scene/textures.ts'), 'utf8');
  const soundSrc = fs.readFileSync(path.join(rootDir, 'src/utils/sound.ts'), 'utf8');
  const rigSrc = fs.readFileSync(path.join(rootDir, 'src/scene/CameraRig.ts'), 'utf8');
  const canvasSrc = fs.readFileSync(path.join(rootDir, 'src/scene/WorldCanvas.tsx'), 'utf8');
  const toolsSrc = fs.readFileSync(path.join(rootDir, 'src/components/ToolsZone.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');
  const i18nSrc = fs.readFileSync(path.join(rootDir, 'src/data/i18n.ts'), 'utf8');

  // 1. More Room rotunda pillars removed cleanly + door-only vertical columns across ALL rooms (including Cloud)
  assert.equal(archSrc.includes('rotundaColParts'), false);
  assert.equal(archSrc.includes('rotundaEvenParts'), false);
  assert.equal(archSrc.includes('const postGeo ='), false);

  // 2. Sealed partitions; More Room ONLY center door (more-front); Cloud strictly keeps ONLY 1 main door; Cloud PCs near racks clear of door
  assert.match(archSrc, /addPartitionSpan\('glass',\s*-11\.4,\s*-42\.25,\s*-11\.4,\s*-22\.5/);
  assert.match(archSrc, /addPartitionSpan\('glass',\s*11\.4,\s*-29\.0,\s*11\.4,\s*-22\.5/);
  assert.equal(archSrc.includes('more-east'), false);
  assert.equal(archSrc.includes('tooldev-more'), false);
  assert.equal((archSrc.match(/buildAutoRoomSlidingDoor\('cloud-/g) ?? []).length, 1);
  assert.match(archSrc, /\{\s*x:\s*12\.35,\s*z:\s*-31\.4,\s*rotY:\s*Math\.PI \/ 2\s*\}/);
  assert.match(archSrc, /\{\s*x:\s*32\.15,\s*z:\s*-37\.6,\s*rotY:\s*-Math\.PI \/ 2\s*\}/);

  // 3. Compact room info labels & elevated clickable MORE portal + no PC chair at Reception
  assert.match(texSrc, /export function createSmallRoomLabelTexture/);
  assert.match(archSrc, /const roomLabelSpecs = \[/);
  assert.match(archSrc, /zone:\s*'more'[\s\S]*pos:\s*\[0,\s*5\.68,\s*-22\.2\][\s\S]*elevated:\s*true/);
  assert.match(archSrc, /\{\s*x:\s*-5\.2,\s*z:\s*-3\.18,\s*rotY:\s*Math\.PI,\s*noChair:\s*true\s*\}/);
  assert.match(archSrc, /if \(ws\.noChair\) return;/);

  // 4. ToolDev NW Corner Sofa + 6 ToolDev PCs + 4 More PCs + 8 Seated Staff NPCs
  assert.match(archSrc, /\{\s*x:\s*-29\.0,\s*z:\s*-39\.8,\s*rotY:\s*0\s*\}/);
  for (const id of [
    'staff-dev-1',
    'staff-dev-2',
    'staff-dev-3',
    'staff-dev-4',
    'staff-dev-5',
    'staff-more-1',
    'staff-more-2',
    'staff-more-3',
  ]) {
    assert.ok(archSrc.includes(`id: '${id}'`), `Missing seated NPC ${id}`);
    assert.ok(i18nSrc.includes(`'${id}'`), `Missing i18n copy for ${id}`);
  }

  // 5. Lead Engineer & Author 22s PC sit + Author walks to Support NPC with anti-collision supportBusyBy mutex
  assert.match(archSrc, /const AUTHOR_PC_SIT_SEC = 30;/);
  assert.match(archSrc, /const ENG_PC_SIT_SEC = 30;/);
  assert.match(archSrc, /let supportBusyBy:\s*null\s*\|\s*'author'\s*\|\s*'guest-right'/);
  assert.match(archSrc, /authorToCoffeePath/);
  assert.match(archSrc, /authorToSeSofaPath/);
  assert.match(archSrc, /authorSeSofaToPcPath/);

  // 6. Dynamic Swivel PC Chairs following NPCs (exact seatedPcNpcSet + bounded swivel) & subtle Cloud Room spatial ambient audio
  assert.match(archSrc, /const pcChairs:\s*PcChairHandle\[\]/);
  assert.match(archSrc, /seatedPcNpcSet\.has\(n\.id\)/);
  assert.match(archSrc, /ch\.seatPivot\.rotation\.y = ch\.swivelY;/);
  assert.match(soundSrc, /playCloudHum\(attenuation:\s*number\)/);
  assert.match(archSrc, /soundEngine\.playCloudHum\(/);

  // 7. Tool Gallery + Follow NPC AutoScene mode, orbit stability (no tap/click spin), and full indoor room navigation
  assert.match(rigSrc, /setFollowTarget\(/);
  assert.match(rigSrc, /private followOrbitYaw = 0;/);
  assert.match(rigSrc, /-52,\s*\n\s*52/);
  assert.match(canvasSrc, /world\.getNpcPose\(/);
  assert.match(canvasSrc, /movedFromStart > 4/);
  assert.match(toolsSrc, /followNpcBtn/);
  assert.match(appSrc, /key="autoscene-follow-hud"/);
  assert.match(appSrc, /followCloseAria/);

  resetStoreToArrival();
  const store = useJourneyStore.getState();
  store.startJourney();
  store.completeApproach();
  store.setFollowNpc('more-author');
  assert.equal(useJourneyStore.getState().followNpcId, 'more-author');
  assert.equal(useJourneyStore.getState().hudMinimized, true);
  store.setFollowNpc(null);
  assert.equal(useJourneyStore.getState().followNpcId, null);
});

test('Corner-opposite Cloud PCs, NPC-proximate AC placement, More small glass box removed, anti-melamun Support/Author PC idle & Large Guest Coffee Bar', () => {
  const rootDir = process.cwd();
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');
  const texSrc = fs.readFileSync(path.join(rootDir, 'src/scene/textures.ts'), 'utf8');

  // 1. Cloud PCs in opposite corners against plate/wall (clear of Cloud SE L-staircase & door)
  assert.match(archSrc, /\{\s*x:\s*12\.35,\s*z:\s*-31\.4,\s*rotY:\s*Math\.PI \/ 2\s*\}/);
  assert.match(archSrc, /\{\s*x:\s*32\.15,\s*z:\s*-37\.6,\s*rotY:\s*-Math\.PI \/ 2\s*\}/);

  // 2. ACs mounted at realistic room/NPC height (6.8m..9.2m) right above/near NPCs
  assert.match(archSrc, /\{\s*pos:\s*\[\-26\.2,\s*6\.8,\s*-41\.95\],\s*rotY:\s*0\s*\}/);
  assert.match(archSrc, /\{\s*pos:\s*\[32\.95,\s*6\.8,\s*5\.8\],\s*rotY:\s*-Math\.PI \/ 2\s*\}/);
  assert.equal(archSrc.includes('19.6, -41.95'), false);

  // 3. Small glass divider boxes inside More Room removed cleanly
  assert.equal(archSrc.includes('{ x: -10.25, z: -34.0'), false);
  assert.equal(archSrc.includes('{ x: 10.25, z: -34.0'), false);

  // 4. Anti-melamun: Support NPC (operator-f2) & Author (more-author) sit/play at PCs when idle
  assert.match(archSrc, /const blueFrontPatrol = \{\s*phase:\s*'sit_pc'/);
  assert.match(archSrc, /const authorPatrol = \{\s*phase:\s*'home_pc'/);

  // 5. Large Guest Coffee Bar & detailed decorations in SE Guest Corner + themeable Menu Board
  assert.match(texSrc, /export function createCoffeeBarMenuTexture/);
  assert.match(archSrc, /coffeeMenuMat/);
  assert.match(archSrc, /coffeeCounterTopMat/);
  assert.match(archSrc, /mergedBarGlass/);
  assert.match(archSrc, /barPastryParts/);
  assert.match(archSrc, /barFoliageParts/);
});

test('Door-only Cloud columns, Author bar stool + Barista NPC, flush shelves/rods/cups, direct Lead Engineer path & aligned Left ACs', async () => {
  const rootDir = process.cwd();
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');
  const i18nSrc = fs.readFileSync(path.join(rootDir, 'src/data/i18n.ts'), 'utf8');
  const appSrc = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');
  const toolsSrc = fs.readFileSync(path.join(rootDir, 'src/components/ToolsZone.tsx'), 'utf8');

  // 1. Cloud Room structural columns ONLY at door (no intermediate postGeo loop)
  assert.equal(archSrc.includes('const postGeo ='), false);
  assert.match(archSrc, /buildAutoRoomSlidingDoor\('cloud-front',\s*21\.1,\s*-29\.0/);

  // 2. Coffee Bar Staff Barista NPC & Author sitting flush on Bar Stool (onBarStool)
  assert.match(i18nSrc, /'coffee-barista'/);
  assert.match(archSrc, /id:\s*'coffee-barista'[\s\S]*subRole:\s*'BARISTA'/);
  assert.match(archSrc, /baristaPatrol/);
  assert.match(archSrc, /authorToCoffeePath/);
  assert.match(archSrc, /authorToSeSofaPath/);
  assert.match(archSrc, /onBarStool/);
  assert.match(appSrc, /case 'coffee-barista':/);
  assert.match(toolsSrc, /'coffee-barista'/);

  // 3. Flush Coffee Bar wall shelves with brackets, ceiling-reaching canopy rods, flush cups & non-overlapping countertop
  assert.match(archSrc, /shelfBracketGeo/);
  assert.match(archSrc, /CylinderGeometry\(0\.035,\s*0\.035,\s*19\.04/);
  assert.match(archSrc, /worldOffset\(25\.85,\s*4\.45,\s*0,\s*0\.06,\s*2\.205/);
  assert.match(archSrc, /menuFrameMesh\.position\.set\(33\.2,/);
  assert.match(archSrc, /retTopGeo = new THREE\.BoxGeometry\(3\.12,\s*0\.12,\s*1\.34\)/);

  // 4. Direct Lead Engineer path (zero looping detour) & initial seated state
  assert.equal(archSrc.includes('[16.8, -23.5]'), false);
  assert.match(archSrc, /const engPatrol = \{\s*phase:\s*'sit_pc'/);

  // 5. Left Wall ACs horizontally aligned at y = 9.4 above CardTool images
  const leftAcMatches = archSrc.match(/\{\s*pos:\s*\[\-32\.95,\s*9\.4,\s*-?(?:21|15|9|3)\.0\],\s*rotY:\s*Math\.PI \/ 2\s*\}/g);
  assert.equal(leftAcMatches?.length, 4);

  resetStoreToArrival();
  const store = useJourneyStore.getState();
  await new Promise((r) => setTimeout(r, 250));
  store.triggerNpcInteract('coffee-barista');
  assert.equal(useJourneyStore.getState().activeNpcNotif?.npcId, 'coffee-barista');
  store.dismissNpcNotif();
});

test('Symmetrical corner diagonal L-staircases with stairwell holes, East Bar Sofa hangout & collision-free Support/Guest seating', () => {
  const rootDir = process.cwd();
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');

  // 1. All 3 Mezzanine rooms have L-shaped stairwell holes (3 slab rects per room = 9 calls) and symmetrical corner diagonal L-staircases (3 calls)
  const slabMatches = archSrc.match(/addMezzanineSlabRect\(/g);
  assert.equal((slabMatches?.length ?? 0) >= 9, true);
  const stairMatches = archSrc.match(/addDiagonalLStaircase\(\{/g);
  assert.equal(stairMatches?.length, 3);

  // 2. Author & Female DevTool hangout on East Break Lounge Sofa beside Barista (NOT SE Guest Sofa)
  assert.match(archSrc, /barSofaAuthorYaw/);
  assert.match(archSrc, /barSofaFemYaw/);
  assert.match(archSrc, /\[29\.90,\s*-1\.45\]/);
  assert.match(archSrc, /\[29\.90,\s*-3\.55\]/);

  // 3. Support Staff sits cleanly on SE Guest Sofa beside Pink Guest clearing stage & coffee table
  assert.match(archSrc, /seStandSpot:\s*readonly\s*\[number,\s*number\]\s*=\s*\[19\.75,\s*7\.48\]/);
  assert.match(archSrc, /isOnStairs/);
});

test('Interactive FloorPlan HUD, wall-mounted Cloud ACs with pipelines, NE corner Lead/Support PCs, lined Gudang racks, extended whiteboard & Author/DevTool F1->F2 loop', () => {
  const rootDir = process.cwd();
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');
  const appSrc = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');
  const floorPlanSrc = fs.readFileSync(path.join(rootDir, 'src/components/FloorPlanHud.tsx'), 'utf8');
  const rigSrc = fs.readFileSync(path.join(rootDir, 'src/scene/CameraRig.ts'), 'utf8');
  const canvasSrc = fs.readFileSync(path.join(rootDir, 'src/scene/WorldCanvas.tsx'), 'utf8');

  // 1. Live 2D Spatial Floor Plan HUD synced with 3D camera pose (Floor 1, L-Stairs, Floor 2)
  assert.match(appSrc, /<FloorPlanHud\s*\/>/);
  assert.match(floorPlanSrc, /userSpatialPose/);
  assert.match(floorPlanSrc, /jumpToFloorSpot/);
  assert.match(rigSrc, /getCameraSpatialPose\(/);
  assert.match(rigSrc, /jumpToWorldSpot\(/);
  assert.match(canvasSrc, /setUserSpatialPose\(/);

  // 2. Cloud Floor 2 ACs mounted on solid concrete walls (never mid-air or on platbesi) + brackets & pipelines
  assert.equal(archSrc.includes('[17.5, 17.6, -37.0]'), false);
  assert.match(archSrc, /\{\s*pos:\s*\[16\.6,\s*18\.2,\s*-41\.95\],\s*rotY:\s*0\s*\}/);
  assert.match(archSrc, /\{\s*pos:\s*\[26\.2,\s*18\.2,\s*-41\.95\],\s*rotY:\s*0\s*\}/);
  assert.match(archSrc, /\{\s*pos:\s*\[32\.95,\s*18\.2,\s*-38\.6\],\s*rotY:\s*-Math\.PI \/ 2\s*\}/);
  assert.match(archSrc, /\{\s*pos:\s*\[32\.95,\s*18\.2,\s*-34\.0\],\s*rotY:\s*-Math\.PI \/ 2\s*\}/);
  assert.match(archSrc, /cloudAcBracketParts/);
  assert.match(archSrc, /cloudAcPipeParts/);

  // 3. Lead Engineer & Support PCs in NE AI Wing corner parallel facing East wall
  assert.match(archSrc, /\{\s*x:\s*32\.15,\s*z:\s*-23\.4,\s*rotY:\s*-Math\.PI \/ 2\s*\}/);
  assert.match(archSrc, /\{\s*x:\s*32\.15,\s*z:\s*-26\.8,\s*rotY:\s*-Math\.PI \/ 2\s*\}/);

  // 4. Lined-up Gudang racks & large furniture + Extended Floor 2 More whiteboard to corner
  assert.match(archSrc, /\[-23\.6,\s*-21\.0,\s*-18\.4\]\.forEach/);
  assert.match(archSrc, /\[-23\.2,\s*-20\.6,\s*-18\.0,\s*-15\.4\]\.forEach/);
  assert.match(archSrc, /workbenchTopGeo/);
  assert.match(archSrc, /steelCabBodyGeo/);
  assert.match(archSrc, /wbBoardGeo = new THREE\.PlaneGeometry\(12\.9,\s*2\.1\)/);
  assert.match(archSrc, /worldOffset\(11\.22,\s*-35\.6/);

  // 5. Author & Female DevTool flexible Floor 1 workstation stage before Floor 2 laptop loop & Y-gated chairs
  assert.match(archSrc, /const F1_PC_WORK_SEC = 30;/);
  assert.match(archSrc, /authorSeSofaToF1Path/);
  assert.match(archSrc, /femSeSofaToF1Path/);
  assert.match(archSrc, /'to_f1_pc'/);
  assert.match(archSrc, /'at_f1_pc'/);
  assert.match(archSrc, /Math\.abs\(n\.group\.position\.y - ROOM_FLOOR_TOP\) < 1\.0/);

  // 6. Store FloorPlan state & PIN-gated floor spot jump
  resetStoreToArrival();
  const s = useJourneyStore.getState();
  s.toggleFloorPlan();
  assert.equal(useJourneyStore.getState().floorPlanOpen, true);
  s.jumpToFloorSpot([0, 3.6, -24], [0, 2.2, -35]);
  // In arrival phase, indoor jump opens PIN prompt rather than bypassing security
  assert.equal(useJourneyStore.getState().pinPromptOpen, true);
  s.closePinPrompt();
  s.startJourney();
  s.completeApproach();
  s.jumpToFloorSpot([0, 14.6, -26], [0, 12.8, -34], 60);
  assert.ok(useJourneyStore.getState().floorSpotRequest);
  assert.equal(useJourneyStore.getState().floorSpotRequest?.pos[1], 14.6);
});

test('Navbar FloorPlan toggle beside FPS, no bottom Show Panel pill, non-overlapping Follow NPC HUD, unblocked Gudang stairs & flicker-free Cloud floor', () => {
  const rootDir = process.cwd();
  const topBarSrc = fs.readFileSync(path.join(rootDir, 'src/components/TopBar.tsx'), 'utf8');
  const floorPlanSrc = fs.readFileSync(path.join(rootDir, 'src/components/FloorPlanHud.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');

  // 1. FloorPlan toggle moved into hamburger drawer beside Monitor FPS
  assert.match(topBarSrc, /toggleFloorPlan/);
  assert.match(topBarSrc, /copy\.floorPlan\.buttonLabel/);
  assert.match(topBarSrc, /togglePerfMonitor[\s\S]*?toggleFloorPlan/);
  assert.equal(floorPlanSrc.includes('!floorPlanOpen ?'), false);

  // 2. Bottom "Show Panel" pill removed from App.tsx (header Eye icon handles it)
  assert.equal(appSrc.includes('showRestorePanelBtn'), false);
  assert.equal(appSrc.includes('restoreLabel'), false);

  // 3. ViewSwipeStrip (MAIN/TOOLS/PROJECTS) stacked cleanly above autoscene-follow-hud at bottom-center
  assert.match(appSrc, /showCompactSwipeStrip[\s\S]*?<ViewSwipeStrip\s+compact\s*\/>[\s\S]*?key="autoscene-follow-hud"/);

  // 4. Gudang SW L-staircase cleared of West rack bay & shifted center/south racks
  assert.match(archSrc, /for\s*\(let\s+rk\s*=\s*0;\s*rk\s*<\s*2;\s*rk\+\+\)/);
  assert.match(archSrc, /tmpM\.makeTranslation\(-27\.8,\s*MEZZANINE_FLOOR_Y \+ 0\.09,\s*-37\.8\)/);

  // 5. Cloud floor anti-Z-fighting & seamless mezzanine UVs
  assert.match(archSrc, /const mezzanineFloorMat = track\(/);
  assert.match(archSrc, /polygonOffset:\s*true/);
  assert.match(archSrc, /mezzanineFloorMat\.color\.set\(theme\.lobbyFloor\)/);
});

test('Signal & device FPS sync, engine-synced CameraRig FOV/damping, and All-in-One Docs quick install guide across Windows/Linux/Termux/macOS', async () => {
  const rootDir = process.cwd();
  const deviceSyncSrc = fs.readFileSync(path.join(rootDir, 'src/utils/deviceSync.ts'), 'utf8');
  const canvasSrc = fs.readFileSync(path.join(rootDir, 'src/scene/WorldCanvas.tsx'), 'utf8');
  const rigSrc = fs.readFileSync(path.join(rootDir, 'src/scene/CameraRig.ts'), 'utf8');
  const perfHudSrc = fs.readFileSync(path.join(rootDir, 'src/components/PerformanceHud.tsx'), 'utf8');
  const docsDataSrc = fs.readFileSync(path.join(rootDir, 'src/data/docsInstallData.ts'), 'utf8');
  const moreZoneSrc = fs.readFileSync(path.join(rootDir, 'src/components/MoreZone.tsx'), 'utf8');

  // 1. Device & network signal profiling + adaptive DPR + frame smoothing in WorldCanvas
  assert.match(deviceSyncSrc, /export function detectDeviceAndNetworkProfile/);
  assert.match(deviceSyncSrc, /export function subscribeDeviceNetworkChanges/);
  assert.match(deviceSyncSrc, /effectiveType/);
  assert.match(deviceSyncSrc, /saveData/);
  assert.match(canvasSrc, /smoothedDt/);
  assert.match(canvasSrc, /adaptiveScale/);
  assert.match(canvasSrc, /orientationchange/);
  assert.match(canvasSrc, /subscribeDeviceNetworkChanges/);
  assert.match(perfHudSrc, /copy\.perfHud\.syncLabel/);
  assert.match(perfHudSrc, /copy\.perfHud\.fovLabel/);

  // 2. Engine & device synchronized CameraRig (Hor+ FOV, portrait pullback, device parallax, GPU engine damping)
  assert.match(rigSrc, /export function computeEngineSyncedFov/);
  assert.match(rigSrc, /syncToViewport\(sync:\s*CameraViewportSync\)/);
  assert.match(rigSrc, /getDeviceAdaptedWaypoint/);
  assert.match(rigSrc, /viewportSync\.gpuMode === 'Software' \? 11\.5 : 9\.4/);
  assert.match(canvasSrc, /rig\.syncToViewport\(/);

  // 3. All-in-One Document Copy/Paste Quick Install Guide across Windows, Linux, Termux, macOS
  const {
    OS_RUNTIMES,
    DOC_INSTALL_ENTRIES,
    ALL_IN_ONE_BOOTSTRAP,
  } = await import('../src/data/docsInstallData');

  assert.deepEqual(
    OS_RUNTIMES.map((o) => o.id).sort(),
    ['linux', 'macos', 'termux', 'windows']
  );

  for (const osId of ['linux', 'windows', 'termux', 'macos'] as const) {
    assert.ok(ALL_IN_ONE_BOOTSTRAP[osId].length > 100, `Missing bootstrap script for ${osId}`);
    for (const entry of DOC_INSTALL_ENTRIES) {
      assert.ok(
        entry.commands[osId].trim().length > 0,
        `Missing command for ${entry.id} on ${osId}`
      );
    }
  }

  // Verify coverage of all requested topics: Toolchain/Build, Database, Server, Git/SSH/HTTPS, Library, PY/JS/PHP/C/.NET/C++/Java, Reverse APK/EXE, TUI
  for (const keyword of [
    'cmake',
    'python',
    'nodejs',
    'php',
    'gcc',
    'dotnet',
    'openjdk',
    'postgresql',
    'nginx',
    'git',
    'ssh-keygen',
    'openssl',
    'apktool',
    'radare2',
    'tmux',
    'neovim',
  ]) {
    assert.match(docsDataSrc.toLowerCase(), new RegExp(keyword));
  }
  assert.match(moreZoneSrc, /ALL_IN_ONE_BOOTSTRAP/);
  assert.match(moreZoneSrc, /DOC_INSTALL_ENTRIES/);
  assert.match(moreZoneSrc, /copyAllBtn/);
});

test('Floor 2 More & Gudang fixes: more-gudang-m2 glass cutout & sill, Y-gated doors, pilaster-clear rack, white whiteboard, mini bar & breakout lounge', () => {
  const rootDir = process.cwd();
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');
  const floorPlanSrc = fs.readFileSync(path.join(rootDir, 'src/components/FloorPlanHud.tsx'), 'utf8');

  // 1. Glass partition between More & Gudang cleanly cut open for Floor 2 more-gudang-m2 sliding door + threshold bridge
  assert.match(archSrc, /addPartitionSpan\('glass',\s*-11\.4,\s*-42\.25,\s*-11\.4,\s*-35\.6,\s*11\.20/);
  assert.match(archSrc, /addPartitionSpan\('glass',\s*-11\.4,\s*-32\.4,\s*-11\.4,\s*-22\.5,\s*11\.20/);
  assert.match(archSrc, /doorSillGeo/);
  assert.match(archSrc, /Math\.abs\(cameraPos\.y - \(door\.baseFloorY \+ 2\.2\)\)/);

  // 2. Gudang West rack cleared from NW pilaster + glowing TV screen
  assert.match(archSrc, /const rz = -39\.5 \+ rk \* 2\.4/);
  assert.match(archSrc, /gudangScreenParts/);

  // 3. Floor 2 More matte-white whiteboard, stone mini bar with stools, and breakout sofa + coffee table
  assert.match(archSrc, /const whiteboardMat = track/);
  assert.match(archSrc, /meetingWhiteboardParts\.push\(toMergeable\(wbBoardGeo/);
  assert.match(archSrc, /meetingCounterTopParts/);
  assert.match(archSrc, /meetTableTopGeo/);

  // 4. FloorPlan Floor 2 More & Gudang camera viewpoints clear furniture
  assert.match(floorPlanSrc, /id:\s*'f2-gudang'[\s\S]*camPos:\s*\[-14\.2,\s*14\.8,\s*-32\.6\]/);
  assert.match(floorPlanSrc, /id:\s*'f2-more'[\s\S]*camPos:\s*\[1\.8,\s*14\.8,\s*-26\.2\]/);
});

test('Floor 2 More, Gudang & Cloud crossing-line fixes: flush room ceilings, seamless extruded slabs, clean glass/perforated UVs & wall-flush AC pipes', () => {
  const rootDir = process.cwd();
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');
  const texSrc = fs.readFileSync(path.join(rootDir, 'src/scene/textures.ts'), 'utf8');

  // 1. Overhead beams confined to front atrium (3 beams) + flush rear room ceiling soffits & troffers over Gudang, More & Cloud
  assert.match(archSrc, /for \(let i = 0; i < 3; i\+\+\)/);
  assert.match(archSrc, /roomCeilingParts/);
  assert.match(archSrc, /roomTrofferGeo/);

  // 2. No extra horizontal mullions or coplanar glass seams on Floor 2 More-Gudang glass wall
  assert.match(archSrc, /yBottom < MEZZANINE_FLOOR_Y - 0\.1/);
  assert.match(archSrc, /MEZZANINE_FLOOR_Y \+ 0\.015/);
  assert.match(archSrc, /MEZZANINE_FLOOR_Y - 0\.015/);

  // 3. Seamless L-cutout ExtrudeGeometry mezzanine slabs (zero internal seam lines) & renderOrder=2 railing glass
  assert.match(archSrc, /function flushSeamlessMezzanineSlabs\(\)/);
  assert.match(archSrc, /new THREE\.ExtrudeGeometry\(shape/);
  assert.match(archSrc, /mergedMezzanineRailingGlass\.renderOrder = 2/);

  // 4. World-space UVs for perforated walls + seamless borderless perforated & softened floor textures
  assert.match(archSrc, /const PERF_UV_SCALE = 0\.52;/);
  assert.equal(texSrc.includes('tex.repeat.set(3, 8)'), false);
  assert.equal(texSrc.includes('g.strokeRect(1.5, 1.5, 253, 253)'), false);

  // 5. Cloud AC floor-crossing pipes removed & corner pilaster reveal snapped flush
  assert.equal(archSrc.includes('feedPipeGeo'), false);
  assert.match(archSrc, /cx \+ \(cx > 0 \? -0\.8 : 0\.8\)/);
});

test('Guided Auto-Tour, NPC/chair distance culling, modal render throttle, Follow AutoScene/Manual, UV texture scrolling, Time-of-Day & smooth 60 FPS move across PC/Tab/HP', async () => {
  const rootDir = process.cwd();
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');
  const texSrc = fs.readFileSync(path.join(rootDir, 'src/scene/textures.ts'), 'utf8');
  const rigSrc = fs.readFileSync(path.join(rootDir, 'src/scene/CameraRig.ts'), 'utf8');
  const canvasSrc = fs.readFileSync(path.join(rootDir, 'src/scene/WorldCanvas.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');
  const topBarSrc = fs.readFileSync(path.join(rootDir, 'src/components/TopBar.tsx'), 'utf8');
  const themeDrawerSrc = fs.readFileSync(path.join(rootDir, 'src/components/ThemeDrawer.tsx'), 'utf8');
  const perfHudSrc = fs.readFileSync(path.join(rootDir, 'src/components/PerformanceHud.tsx'), 'utf8');
  const tourHudSrc = fs.readFileSync(path.join(rootDir, 'src/components/GuidedTourHud.tsx'), 'utf8');
  const touchPadSrc = fs.readFileSync(path.join(rootDir, 'src/components/TouchMovePad.tsx'), 'utf8');

  const { GUIDED_TOUR_STOPS } = await import('../src/data/tourStops');
  assert.equal(GUIDED_TOUR_STOPS.length, 13);
  assert.deepEqual(
    GUIDED_TOUR_STOPS.map((s) => s.id),
    [
      'tour-aula',
      'tour-rseepsion',
      'tour-pc-galeri-tamu',
      'tour-toolcard',
      'tour-bar',
      'tour-robot',
      'tour-pc-lead-sup',
      'tour-devtool',
      'tour-more',
      'tour-cloud1',
      'tour-cloud2',
      'tour-mejalaptop',
      'tour-gudang',
    ]
  );

  // 1. Guided Auto-Tour store actions (13 stops F1 -> F2 continuous loop) & HUD
  resetStoreToArrival();
  const store = useJourneyStore.getState();
  store.startJourney();
  store.completeApproach();
  store.startGuidedTour();
  assert.equal(useJourneyStore.getState().tourActive, true);
  assert.equal(useJourneyStore.getState().tourStepIndex, 0);
  store.nextTourStep();
  assert.equal(useJourneyStore.getState().tourStepIndex, 1);
  store.prevTourStep();
  assert.equal(useJourneyStore.getState().tourStepIndex, 0);
  store.setTourStep(12);
  assert.equal(useJourneyStore.getState().tourStepIndex, 12);
  store.nextTourStep();
  assert.equal(useJourneyStore.getState().tourStepIndex, 0);
  store.toggleTourPause();
  assert.equal(useJourneyStore.getState().tourPaused, true);
  store.stopGuidedTour(true);
  assert.equal(useJourneyStore.getState().tourActive, false);
  assert.match(tourHudSrc, /GUIDED_TOUR_STOPS/);
  assert.match(rigSrc, /glideToTourSpot\(/);
  assert.match(rigSrc, /tourSwayBlend/);
  assert.match(rigSrc, /CatmullRomCurve3/);
  assert.match(appSrc, /<GuidedTourHud\s*\/>/);

  // 2. NPC & swivel chair distance culling deleted + HD anisotropic NPC & architectural textures
  assert.equal(archSrc.includes('npcAnimCullDist'), false);
  assert.equal(archSrc.includes('chairCullDist'), false);
  assert.match(texSrc, /safeAniso\(maxAnisotropy\)/);
  assert.match(texSrc, /LinearMipmapLinearFilter/);
  assert.match(archSrc, /createNpcShirtTexture\([\s\S]*?maxAnisotropy/);
  assert.match(archSrc, /createNpcFaceTexture\([\s\S]*?maxAnisotropy/);

  // 3. Modal render throttle on Hardware GPU
  assert.match(canvasSrc, /const hasBlockingModal = Boolean\(/);
  assert.match(canvasSrc, /modalRenderAccumMs < 50/);
  assert.match(canvasSrc, /modalThrottled:\s*hasBlockingModal/);
  assert.match(perfHudSrc, /perfStats\.modalThrottled/);

  // 4. AutoScene vs Manual Scene Follow NPC modes + 10s Auto-Cycle
  store.setFollowNpc('more-author');
  assert.equal(useJourneyStore.getState().followSceneMode, 'auto');
  store.setFollowSceneMode('manual', false);
  assert.equal(useJourneyStore.getState().followSceneMode, 'manual');
  assert.match(rigSrc, /setFollowSceneMode\(/);
  assert.match(rigSrc, /zoomFollow\(/);
  assert.match(canvasSrc, /followCycleElapsed >= 10/);
  assert.match(appSrc, /copy\.followModes\.manualScene/);

  // 5. UV Texture Scrolling for Infrastructure Data Conduits & Wayfinding Portals
  assert.match(texSrc, /export function createDataConduitTexture/);
  assert.match(texSrc, /export function createPortalEnergyTexture/);
  assert.match(archSrc, /dataConduitTex\.offset\.x = \(elapsed \* 0\.45\) % 1/);
  assert.match(archSrc, /portalEnergyTex\.offset\.y = -\(elapsed \* 0\.62\) % 1/);

  // 6. Time-of-Day feature completely removed across architecture, store, and drawers
  assert.equal(archSrc.includes('setTimeOfDay'), false);
  assert.equal(themeDrawerSrc.includes('setTimeOfDay'), false);
  assert.equal(topBarSrc.includes('setTimeOfDay'), false);

  // 7. Continuous 60 FPS held-key movement & TouchMovePad across PC/Tab/HP
  assert.match(canvasSrc, /pressedKeys = new Set<string>\(\)/);
  assert.match(canvasSrc, /getTouchMoveInput\(\)/);
  assert.match(touchPadSrc, /setTouchMoveAxis/);
  assert.match(appSrc, /<TouchMovePad\s*\/>/);
});

test('80% footstep/tap SFX, 100% server & Coffee Bar ambient SFX, symmetrical 8-server Cloud F2 FRONT2FRONT + 1/1 overhead pipes, and no unused artifacts', () => {
  const rootDir = process.cwd();
  const soundSrc = fs.readFileSync(path.join(rootDir, 'src/utils/sound.ts'), 'utf8');
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');
  const tourSrc = fs.readFileSync(path.join(rootDir, 'src/data/tourStops.ts'), 'utf8');
  const floorPlanSrc = fs.readFileSync(path.join(rootDir, 'src/components/FloorPlanHud.tsx'), 'utf8');

  // 1. Audio calibration: 80% tapMix (ketukan/footstep), 100% backgroundMix (embedded Cloud MP3 server F1/F2 + Coffee Bar), clarity compressor
  assert.match(soundSrc, /private readonly tapMix = 0\.8;/);
  assert.match(soundSrc, /private readonly backgroundMix = 1\.0;/);
  assert.match(soundSrc, /const SERVER_AUDIO_BASE64 = '\/\/PkZ/);
  assert.match(soundSrc, /createDynamicsCompressor/);
  assert.match(soundSrc, /startServerLoop\(/);
  assert.match(soundSrc, /playCoffeeBarAmbient\(attenuation:\s*number\)/);
  assert.match(soundSrc, /getAmbientNoiseBuffer\(/);
  assert.match(archSrc, /const distF1 = Math\.hypot/);
  assert.match(archSrc, /const distF2 = Math\.hypot/);
  assert.match(archSrc, /soundEngine\.playCloudHum\(/);
  assert.match(archSrc, /soundEngine\.playCoffeeBarAmbient\(/);

  // 2. Cloud Floor 2: 8 symmetrical horizontal FRONT2FRONT servers + 1/1 overhead hanging pipes clear of SE stairs
  assert.match(archSrc, /const m2RowXSlots = \[17\.2,\s*18\.8,\s*20\.4,\s*22\.0\] as const;/);
  assert.match(archSrc, /const m2NorthZ = -39\.0;/);
  assert.match(archSrc, /const m2SouthZ = -34\.4;/);
  assert.match(archSrc, /cloudM2PipeParts/);
  assert.match(archSrc, /cloudM2PipeClampParts/);
  assert.match(archSrc, /cloudM2ConduitParts/);
  assert.match(archSrc, /cloudM2LedCyanInst/);
  assert.match(archSrc, /cloudM2LedGreenInst/);
  assert.match(archSrc, /m2PipeDropGeo/);

  // 3. Updated central aisle viewpoint for Cloud Floor 2 (tour + FloorPlanHud) & zero leftover/separate files in public/assets
  assert.match(tourSrc, /id:\s*'tour-cloud2'[\s\S]*?pos:\s*\[27\.4,\s*14\.6,\s*-36\.7\]/);
  assert.match(floorPlanSrc, /id:\s*'f2-cloud'[\s\S]*?camPos:\s*\[27\.4,\s*14\.6,\s*-36\.7\]/);
  assert.equal(
    fs.existsSync(path.join(rootDir, 'public/assets/aistudio/BAGASY1AHblog__3__3c5eeecb.html')),
    false
  );
  assert.equal(
    fs.existsSync(path.join(rootDir, 'public/assets/aistudio/soundserver_7d117580.mp3')),
    false
  );
});

test('Roof/ceiling and skylight-corner only gypsum, wall gypsum removal, Lead Engineer alternating Floor 1 briefing with job resumption, and isolated shaker & wind SFX', () => {
  const rootDir = process.cwd();
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');
  const soundSrc = fs.readFileSync(path.join(rootDir, 'src/utils/sound.ts'), 'utf8');

  // 1. Plaster gypsum strictly on roof/ceiling (atap) & curved skylight corners
  assert.match(archSrc, /const gypsumMat = track\(/);
  assert.match(archSrc, /const themeTrimMat = track\(/);
  assert.match(archSrc, /const themeTrimSecMat = track\(/);
  assert.match(archSrc, /gypsumMat\.color\.set\(/);
  assert.match(archSrc, /themeTrimMat\.color\.set\(theme\.uiAccent\)/);
  assert.match(archSrc, /themeTrimSecMat\.color\.set\(theme\.uiAccent2\)/);

  // 2. Aesthetic curved wall-corner vaulted skylights & roof parapet
  assert.match(archSrc, /function createCurvedSkylightGlassGeo\(/);
  assert.match(archSrc, /new THREE\.TubeGeometry\(/);
  assert.match(archSrc, /skylightCoveLampParts/);
  assert.match(archSrc, /roofParapetFBGeo/);
  assert.match(archSrc, /springGypGeo/);
  assert.match(archSrc, /gableGeo/);
  assert.match(archSrc, /const addCeilingCofferFrame = \(/);
  assert.match(archSrc, /beamGypFlankGeo/);

  // 3. Wall gypsum removed per user prompt ("Hapus gypsum dinding, hanya atap dan sudut skylight aja gypsum nya")
  assert.equal(archSrc.includes('bridgeArchShape'), false, 'bridgeArchShape wall gypsum must be removed');
  assert.equal(archSrc.includes('addGypsumPartitionArch'), false, 'partition arch wall gypsum must be removed');
  assert.equal(archSrc.includes('archRimShape'), false, 'arch rim wall gypsum must be removed');
  assert.equal(archSrc.includes('muralHorizGypGeo'), false, 'mural frame wall gypsum must be removed');
  assert.equal(archSrc.includes('sideDadoGypGeo'), false, 'side dado wall gypsum must be removed');

  // 4. Lead Engineer alternating briefing with both Cloud Operators on Floor 1 and job resumption
  assert.match(archSrc, /const engToM1Path/);
  assert.match(archSrc, /const engToM2Path/);
  assert.match(archSrc, /const m1UnitToEngPath/);
  assert.match(archSrc, /const m2UnitToEngPath/);
  assert.match(archSrc, /engM1Spot/);
  assert.match(archSrc, /engM2Spot/);
  assert.match(archSrc, /m1MeetSpot/);
  assert.match(archSrc, /m2MeetSpot/);
  assert.match(archSrc, /infraEngNext/);

  // 5. Background sound isolation by distance & SFX types ("shake aja" bar & "angin aja" server)
  assert.match(archSrc, /MAX_CLOUD_DIST\s*=\s*11/);
  assert.match(archSrc, /MAX_BAR_DIST\s*=\s*8\.5/);
  assert.match(soundSrc, /airBreeze/); // wind airflow EQ shaping (zero bass)
  assert.match(soundSrc, /strokeOffsets/); // beverage shaker SFX

  assert.ok(
    archSrc.indexOf('const _mPos = new THREE.Vector3()') < archSrc.indexOf('_mPos.set('),
    '_mPos must be declared before its first .set() call'
  );
});

test('Partition wall 2 vertical lines removed, retaining only door jamb and leaves with working animation', () => {
  const rootDir = process.cwd();
  const archSrc = fs.readFileSync(path.join(rootDir, 'src/scene/architecture.ts'), 'utf8');

  // 1. Two vertical lines flanking room doors on partition walls removed
  assert.equal(archSrc.includes('doorJambTrimF1Geo'), false, 'doorJambTrimF1Geo must be removed');
  assert.equal(archSrc.includes('doorJambTrimF2Geo'), false, 'doorJambTrimF2Geo must be removed');

  // 2. Door jamb / frame ("kusen") and door leaves ("daun pintu") retained
  assert.match(archSrc, /const doorJambGeo = track\(new THREE\.BoxGeometry\(0\.18, jambH, 0\.22\)\);/);
  assert.match(archSrc, /const dJambL = new THREE\.Mesh\(doorJambGeo, brushedMetalMat\);/);
  assert.match(archSrc, /const dJambR = new THREE\.Mesh\(doorJambGeo, brushedMetalMat\);/);
  assert.match(archSrc, /const dTrack = new THREE\.Mesh\(/);
  assert.match(archSrc, /const makeLeaf = \(\) =>/);
  assert.match(archSrc, /const leftLeaf = makeLeaf\(\);/);
  assert.match(archSrc, /const rightLeaf = makeLeaf\(\);/);

  // 3. Sliding door proximity animation works smoothly
  assert.match(archSrc, /for \(let d = 0; d < autoRoomDoors\.length; d\+\+\) \{/);
  assert.match(archSrc, /door\.leftLeaf\.position\.x = -door\.baseOffset - slide;/);
  assert.match(archSrc, /door\.rightLeaf\.position\.x = door\.baseOffset \+ slide;/);
  assert.match(archSrc, /DOOR_TRIGGER_RADIUS = 6\.4;/);
});

