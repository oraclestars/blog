import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getTheme } from '../data/themes';
import { GUIDED_TOUR_STOPS } from '../data/tourStops';
import {
  useJourneyStore,
  type GraphicsQuality,
  type LobbyZone,
} from '../store/useJourneyStore';
import type { NpcRoleId } from '../data/i18n';
import { buildBSDWorld, type WorldHandles } from './architecture';
import { CameraRig, type CameraViewportSync } from './CameraRig';
import {
  detectDeviceAndNetworkProfile,
  isConstrainedRamDevice as checkConstrainedRamDevice,
  subscribeDeviceNetworkChanges,
  type DeviceNetworkProfile,
} from '../utils/deviceSync';
import {
  getTouchMoveInput,
  resetTouchMoveInput,
} from '../utils/cameraInputBridge';

const FOLLOW_CYCLE_NPCS: readonly NpcRoleId[] = [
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

function isConstrainedRamDevice(): boolean {
  // Evaluates navigator.deviceMemory <= 4 GB via deviceSync
  return checkConstrainedRamDevice();
}

function applyQuality(
  quality: GraphicsQuality,
  renderer: THREE.WebGLRenderer,
  world: WorldHandles,
  isSoftwareGl: boolean,
  vw = typeof window !== 'undefined' ? window.innerWidth : 1280,
  vh = typeof window !== 'undefined' ? window.innerHeight : 720,
  profile?: DeviceNetworkProfile,
  adaptiveScale = 1.0
) {
  const nativeDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const hwProfile = profile ?? detectDeviceAndNetworkProfile(vw, vh, isSoftwareGl);
  const lowRam = isConstrainedRamDevice() || hwProfile.lowRam;
  const slowSignal = hwProfile.signalTier === 'constrained';
  let baseDpr = 1;
  let enableShadows = false;

  if (quality === 'low') {
    baseDpr = 0.75;
    enableShadows = false;
  } else if (quality === 'medium') {
    baseDpr = isSoftwareGl ? 0.9 : 1;
    enableShadows = !isSoftwareGl && !lowRam && !slowSignal;
  } else if (quality === 'high') {
    baseDpr = isSoftwareGl ? 1 : Math.min(nativeDpr, 2);
    enableShadows = !isSoftwareGl && !slowSignal;
  } else {
    // Max Ultra: full Retina/HiDPI up to 3x DPR on capable desktop hardware, synced cleanly to device & signal caps
    baseDpr = isSoftwareGl ? 1 : Math.min(Math.max(nativeDpr, 2), 3);
    enableShadows = !isSoftwareGl && !slowSignal;
  }

  let targetDpr = Math.min(baseDpr, hwProfile.recommendedDprCap) * adaptiveScale;

  // 3GB/4GB RAM & Constrained Signal Guard: preserve crisp HD on Ultra/High desktop & tablet while protecting mobile/low presets
  if ((lowRam || slowSignal) && !isSoftwareGl) {
    const isDesktopOrTabletHd =
      hwProfile.deviceClass !== 'mobile' && (quality === 'ultra' || quality === 'high');
    const safeAreaMax = isDesktopOrTabletHd ? 1920 * 1080 * 1.25 : 1280 * 720 * 1.15;
    const screenArea = Math.max(1, vw * vh);
    const maxSafeDpr = Math.sqrt(safeAreaMax / screenArea);
    const ramCap = isDesktopOrTabletHd ? 1.85 : quality === 'ultra' ? 1.35 : 1.0;
    targetDpr = Math.min(targetDpr, maxSafeDpr, ramCap);
  }

  targetDpr = Math.max(isSoftwareGl ? 0.72 : 0.75, Math.round(targetDpr * 100) / 100);

  renderer.setPixelRatio(targetDpr);
  renderer.setSize(vw, vh, false);
  renderer.shadowMap.enabled = enableShadows;
  if (adaptiveScale < 0.8 && quality === 'ultra') {
    world.setQualityTier('high');
  } else {
    world.setQualityTier(quality);
  }
  world.setShadowEnabled(enableShadows);
  if (enableShadows) {
    renderer.shadowMap.needsUpdate = true;
  }
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export default function WorldCanvas() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<CameraRig | null>(null);
  const worldRef = useRef<WorldHandles | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const isSoftwareGlRef = useRef(false);
  const lastCamStateRef = useRef<{ phase: string; zone: string } | null>(null);
  const lastHasOffsetRef = useRef(false);

  const phase = useJourneyStore((s) => s.phase);
  const activeZone = useJourneyStore((s) => s.activeZone);
  const moreSubSection = useJourneyStore((s) => s.moreSubSection);
  const themeId = useJourneyStore((s) => s.themeId);
  const webglStatus = useJourneyStore((s) => s.webglStatus);
  const cameraResetCounter = useJourneyStore((s) => s.cameraResetCounter);
  const graphicsQuality = useJourneyStore((s) => s.graphicsQuality);
  const selectedToolId = useJourneyStore((s) => s.selectedToolId);
  const followNpcId = useJourneyStore((s) => s.followNpcId);
  const followSceneMode = useJourneyStore((s) => s.followSceneMode);
  const tourActive = useJourneyStore((s) => s.tourActive);
  const tourPaused = useJourneyStore((s) => s.tourPaused);
  const tourStepIndex = useJourneyStore((s) => s.tourStepIndex);
  const floorSpotRequest = useJourneyStore((s) => s.floorSpotRequest);

  const phaseRef = useRef(phase);
  const themeRef = useRef(getTheme(themeId));
  phaseRef.current = phase;
  themeRef.current = getTheme(themeId);

  // Initialize WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const store = useJourneyStore.getState();
    store.setLoadProgress(28);

    const probeCanvas = document.createElement('canvas');
    const hasWebgl = Boolean(
      probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl')
    );
    if (!hasWebgl) {
      store.setWebglStatus('fallback');
      store.setLoadProgress(100);
      return;
    }

    const isSoftwareGl = detectSoftwareWebGL();
    isSoftwareGlRef.current = isSoftwareGl;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        stencil: false,
      });
    } catch {
      store.setWebglStatus('fallback');
      store.setLoadProgress(100);
      return;
    }

    rendererRef.current = renderer;
    const initialTheme = getTheme(store.themeId);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = initialTheme.exposure;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(canvas);

    store.setLoadProgress(54);

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(initialTheme.skyColor);
    scene.fog = new THREE.FogExp2(initialTheme.fogColor, initialTheme.fogDensity);
    scene.environmentIntensity = initialTheme.envIntensity;

    // Procedural Studio Environment Map for metallic & glass reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(54, width / height, 0.32, 320);

    let activeProfile = detectDeviceAndNetworkProfile(width, height, isSoftwareGl);
    let adaptiveScale = 1.0;

    const buildCameraSync = (w: number, h: number, prof: DeviceNetworkProfile): CameraViewportSync => ({
      width: w,
      height: h,
      aspect: w / Math.max(1, h),
      deviceClass: prof.deviceClass,
      gpuMode: isSoftwareGl ? 'Software' : 'Hardware',
      signalTier: prof.signalTier,
    });

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const world = buildBSDWorld(initialTheme, maxAniso, isSoftwareGl);
    worldRef.current = world;
    world.setActiveToolId(store.selectedToolId);
    applyQuality(
      store.graphicsQuality,
      renderer,
      world,
      isSoftwareGl,
      width,
      height,
      activeProfile,
      adaptiveScale
    );
    scene.add(world.root);

    const rig = new CameraRig(camera, buildCameraSync(width, height, activeProfile));
    rigRef.current = rig;
    rig.transitionTo(
      store.phase,
      store.activeZone,
      store.moreSubSection,
      true
    );
    lastCamStateRef.current = { phase: store.phase, zone: store.activeZone };

    store.setLoadProgress(84);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    store.setLoadProgress(100);
    store.setWebglStatus('ready');

    // Raycasting on Layer 1 for 3D Portals, AsyaAI Statue & All 25 Floating Tool Cards
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    const activePointers = new Map<number, { x: number; y: number }>();
    let pointerDragStart: { x: number; y: number } | null = null;
    let pointerLastPos: { x: number; y: number } | null = null;
    let lastPinchDist: number | null = null;
    let lastHoverCheck = 0;
    let last3dClickAt = 0;

    const clickableMeshes = world.interactives.map((item) => item.mesh);

    function updatePointer(clientX: number, clientY: number) {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    }

    function getPinchDistance(): number | null {
      if (activePointers.size < 2) return null;
      const pts = Array.from(activePointers.values());
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }

    function onPointerMove(e: PointerEvent) {
      updatePointer(e.clientX, e.clientY);
      rig.setPointerParallax(pointer.x, pointer.y);

      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      // Two-finger pinch zoom along current 360-degree facing direction (or Follow distance)
      if (activePointers.size === 2) {
        const curDist = getPinchDistance();
        if (curDist !== null && lastPinchDist !== null) {
          const deltaDist = curDist - lastPinchDist;
          if (useJourneyStore.getState().followNpcId) {
            rig.zoomFollow(-deltaDist * 0.028);
          } else {
            rig.moveRelative(0, deltaDist * 0.04, 0);
          }
        }
        lastPinchDist = curDist;
        pointerDragStart = null;
        pointerLastPos = null;
        return;
      }

      // Single-pointer mouse/touch drag for unbounded 360-degree rotation (ignore <4px tap jitter)
      if (pointerLastPos && (e.buttons === 1 || e.pointerType === 'touch')) {
        const movedFromStart = pointerDragStart
          ? Math.hypot(e.clientX - pointerDragStart.x, e.clientY - pointerDragStart.y)
          : 99;
        if (movedFromStart > 4) {
          const dx = e.clientX - pointerLastPos.x;
          const dy = e.clientY - pointerLastPos.y;
          rig.rotateView(dx * 0.0042, dy * 0.0032);
          pointerLastPos = { x: e.clientX, y: e.clientY };
          canvas.style.cursor = 'grabbing';
        }
        return;
      }

      const now = performance.now();
      if (now - lastHoverCheck < 55) return;
      lastHoverCheck = now;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      const hitMesh = hits.length > 0 ? hits[0].object : null;
      world.setHoveredInteractive(hitMesh);
      canvas.style.cursor = hitMesh ? 'pointer' : 'grab';
    }

    function onPointerDown(e: PointerEvent) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 2) {
        lastPinchDist = getPinchDistance();
        pointerDragStart = null;
        pointerLastPos = null;
        return;
      }
      if (e.button !== 0 && e.pointerType !== 'touch') return;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore pointer capture fallback
      }
      pointerDragStart = { x: e.clientX, y: e.clientY };
      pointerLastPos = { x: e.clientX, y: e.clientY };
      updatePointer(e.clientX, e.clientY);
    }

    function onPointerUp(e: PointerEvent) {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) {
        lastPinchDist = null;
      }
      try {
        if (canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore release error
      }

      const startPos = pointerDragStart;
      pointerDragStart = null;
      pointerLastPos = null;
      canvas.style.cursor = 'grab';
      if (!startPos) return;

      const dist = Math.hypot(e.clientX - startPos.x, e.clientY - startPos.y);
      if (dist > 6) return; // Dragged 360 camera, not a click

      updatePointer(e.clientX, e.clientY);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const now = performance.now();
        if (now - last3dClickAt < 260) return;
        last3dClickAt = now;

        const hitMesh = hits[0].object;
        const match = world.interactives.find((item) => item.mesh === hitMesh);
        if (!match) return;
        const currentStore = useJourneyStore.getState();
        if (match.type === 'zone') {
          currentStore.navigateZone(match.id as LobbyZone);
        } else if (match.type === 'tool') {
          currentStore.openToolModal(match.id);
        } else if (match.type === 'project') {
          currentStore.navigateZone('projects');
        } else if (match.type === 'asya') {
          world.triggerAsyaPulse();
          currentStore.triggerAsyaNotif('3d');
        } else if (match.type === 'npc') {
          world.triggerNpcPulse(match.id);
          currentStore.triggerNpcInteract(match.id as NpcRoleId);
        }
      }
    }

    function onPointerCancel(e: PointerEvent) {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) lastPinchDist = null;
      try {
        if (canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore release error
      }
      pointerDragStart = null;
      pointerLastPos = null;
    }

    function onPointerLeave() {
      pointerLastPos = null;
      world.setHoveredInteractive(null);
      canvas.style.cursor = 'grab';
    }

    function onWheel(e: WheelEvent) {
      e.preventDefault();
      if (useJourneyStore.getState().followNpcId) {
        const zoomStep = Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY) * 0.008, 0.85);
        rig.zoomFollow(zoomStep);
        return;
      }
      const fwd = -Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY) * 0.014, 1.4);
      rig.moveRelative(0, fwd, 0);
    }

    const pressedKeys = new Set<string>();

    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (useJourneyStore.getState().pinPromptOpen) return;
      pressedKeys.add(e.key.toLowerCase());
    }

    function onKeyUp(e: KeyboardEvent) {
      pressedKeys.delete(e.key.toLowerCase());
    }

    function onWindowBlur() {
      pressedKeys.clear();
      resetTouchMoveInput();
    }

    function onContextLost(e: Event) {
      e.preventDefault();
      useJourneyStore.getState().setWebglStatus('fallback');
    }

    function onContextRestored() {
      useJourneyStore.getState().setWebglStatus('ready');
    }

    function syncDeviceAndViewport() {
      const w = container?.clientWidth || window.innerWidth;
      const h = container?.clientHeight || window.innerHeight;
      if (w <= 0 || h <= 0) return;
      activeProfile = detectDeviceAndNetworkProfile(w, h, isSoftwareGl);
      rig.syncToViewport(buildCameraSync(w, h, activeProfile));
      applyQuality(
        useJourneyStore.getState().graphicsQuality,
        renderer,
        world,
        isSoftwareGl,
        w,
        h,
        activeProfile,
        adaptiveScale
      );
    }

    function onResize() {
      syncDeviceAndViewport();
    }

    canvas.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('pointerdown', onPointerDown, { passive: true });
    canvas.addEventListener('pointerup', onPointerUp, { passive: true });
    canvas.addEventListener('pointercancel', onPointerCancel, { passive: true });
    canvas.addEventListener('pointerleave', onPointerLeave, { passive: true });
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    const unsubNetworkSync = subscribeDeviceNetworkChanges(syncDeviceAndViewport);

    // Render loop with software-WebGL pacing, modal render throttling & real-time telemetry sampling
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    const followPosTmp = new THREE.Vector3();
    let perfWindowStart = performance.now();
    let perfFrames = 0;
    let smoothedDt = 1 / 60;
    let lowFpsStreak = 0;
    let highFpsStreak = 0;
    let modalRenderAccumMs = 0;
    let followCycleElapsed = 0;
    let lastFollowCycleNpc: string | null = null;
    let tourStepElapsed = 0;
    let lastTourStepIdx = -1;
    let lastTourWasActive = false;
    let lastPoseSyncAt = 0;
    let lastSyncedX = Number.NaN;
    let lastSyncedY = Number.NaN;
    let lastSyncedZ = Number.NaN;
    let lastSyncedYaw = Number.NaN;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const rawDelta = Math.min(clock.getDelta(), 0.05);
      smoothedDt = isSoftwareGl
        ? rawDelta
        : THREE.MathUtils.lerp(smoothedDt, rawDelta, 0.24);
      const delta = smoothedDt;
      const elapsed = clock.elapsedTime;

      const st = useJourneyStore.getState();
      const hasBlockingModal = Boolean(
        st.selectedToolId || st.selectedArticleSlug || st.pinPromptOpen
      );

      if (!document.hidden) {
        // Throttle render frequency to ~20 FPS while blocking full-screen modal is open on Hardware GPU
        if (!isSoftwareGl && hasBlockingModal) {
          modalRenderAccumMs += rawDelta * 1000;
          if (modalRenderAccumMs < 50) {
            frameId = requestAnimationFrame(tick);
            return;
          }
          modalRenderAccumMs = 0;
        } else {
          modalRenderAccumMs = 0;
        }

        // Smooth continuous 60 FPS movement from held keyboard keys & on-screen TouchMovePad
        if (!hasBlockingModal) {
          const touchMove = getTouchMoveInput();
          let keyRight = 0;
          let keyFwd = 0;
          let keyUp = 0;
          let keyYaw = 0;
          if (pressedKeys.has('a') || pressedKeys.has('arrowleft')) keyRight -= 1;
          if (pressedKeys.has('d') || pressedKeys.has('arrowright')) keyRight += 1;
          if (pressedKeys.has('w') || pressedKeys.has('arrowup')) keyFwd += 1;
          if (pressedKeys.has('s') || pressedKeys.has('arrowdown')) keyFwd -= 1;
          if (pressedKeys.has('r') || pressedKeys.has('pageup')) keyUp += 1;
          if (pressedKeys.has('f') || pressedKeys.has('pagedown')) keyUp -= 1;
          if (pressedKeys.has('q')) keyYaw += 1;
          if (pressedKeys.has('e')) keyYaw -= 1;

          const moveR = THREE.MathUtils.clamp(keyRight + touchMove.right, -1, 1);
          const moveF = THREE.MathUtils.clamp(keyFwd + touchMove.forward, -1, 1);
          const moveU = THREE.MathUtils.clamp(keyUp + touchMove.up, -1, 1);
          const turnY = THREE.MathUtils.clamp(keyYaw + touchMove.yaw, -1, 1);

          if (moveR !== 0 || moveF !== 0 || moveU !== 0) {
            const speed = st.followNpcId && st.followSceneMode === 'manual' ? 6.4 : 9.2;
            const elevSpeed = 5.4;
            rig.moveRelative(moveR * speed * delta, moveF * speed * delta, moveU * elevSpeed * delta);
          }
          if (turnY !== 0) {
            rig.rotateView(turnY * 1.65 * delta, 0);
          }
        }

        // Guided Auto-Tour auto-advance timer
        if (st.tourActive) {
          if (!lastTourWasActive || lastTourStepIdx !== st.tourStepIndex) {
            lastTourWasActive = true;
            lastTourStepIdx = st.tourStepIndex;
            tourStepElapsed = 0;
          } else if (!st.tourPaused && !hasBlockingModal) {
            const stop = GUIDED_TOUR_STOPS[st.tourStepIndex];
            tourStepElapsed += rawDelta;
            if (stop && tourStepElapsed >= stop.durationSec + stop.dwellSec) {
              tourStepElapsed = 0;
              st.nextTourStep();
            }
          }
        } else {
          lastTourWasActive = false;
          tourStepElapsed = 0;
        }

        // Follow NPC AutoScene auto-cycle (switches NPC every 10s when not dragging/manual)
        const activeFollowId = st.followNpcId;
        if (activeFollowId && phaseRef.current === 'lobby' && world.getNpcPose) {
          const followYaw = world.getNpcPose(activeFollowId, followPosTmp);
          if (followYaw !== null) {
            rig.setFollowTarget(followPosTmp, followYaw);
          } else {
            rig.setFollowTarget(null);
          }

          if (
            st.followSceneMode === 'auto' &&
            !pointerLastPos &&
            !hasBlockingModal &&
            !st.tourActive
          ) {
            if (lastFollowCycleNpc !== activeFollowId) {
              lastFollowCycleNpc = activeFollowId;
              followCycleElapsed = 0;
            }
            followCycleElapsed += rawDelta;
            if (followCycleElapsed >= 10) {
              followCycleElapsed = 0;
              const idx = FOLLOW_CYCLE_NPCS.indexOf(activeFollowId);
              const nextNpc = FOLLOW_CYCLE_NPCS[(idx + 1) % FOLLOW_CYCLE_NPCS.length];
              st.setFollowNpc(nextNpc, false);
            }
          } else {
            followCycleElapsed = 0;
            lastFollowCycleNpc = activeFollowId;
          }
        } else {
          rig.setFollowTarget(null);
          followCycleElapsed = 0;
          lastFollowCycleNpc = null;
        }

        rig.update(delta, phaseRef.current, reducedMotion, world.isDoorOpen());
        const hasOffset = rig.hasUserOffset();
        if (hasOffset !== lastHasOffsetRef.current) {
          lastHasOffsetRef.current = hasOffset;
          st.setCameraHasOffset(hasOffset);
        }
        world.update(
          elapsed,
          delta,
          camera.position,
          themeRef.current,
          phaseRef.current,
          reducedMotion
        );
        renderer.render(scene, camera);

        const now = performance.now();
        if (now - lastPoseSyncAt >= 90) {
          lastPoseSyncAt = now;
          const pose = rig.getCameraSpatialPose();
          if (
            Math.abs(pose.x - lastSyncedX) >= 0.15 ||
            Math.abs(pose.y - lastSyncedY) >= 0.15 ||
            Math.abs(pose.z - lastSyncedZ) >= 0.15 ||
            Math.abs(pose.yaw - lastSyncedYaw) >= 0.05
          ) {
            lastSyncedX = pose.x;
            lastSyncedY = pose.y;
            lastSyncedZ = pose.z;
            lastSyncedYaw = pose.yaw;
            st.setUserSpatialPose(pose);
          }
        }

        perfFrames++;
        const spanMs = now - perfWindowStart;
        if (spanMs >= 500) {
          const fps = Math.max(1, Math.round((perfFrames * 1000) / spanMs));
          const frameMs = Math.round((spanMs / Math.max(1, perfFrames)) * 10) / 10;

          if (!isSoftwareGl && !hasBlockingModal) {
            if (fps < 38) {
              lowFpsStreak++;
              highFpsStreak = 0;
              if (lowFpsStreak >= 2 && adaptiveScale > 0.72) {
                adaptiveScale = adaptiveScale > 0.9 ? 0.85 : 0.72;
                lowFpsStreak = 0;
                syncDeviceAndViewport();
              }
            } else if (fps >= 55) {
              highFpsStreak++;
              lowFpsStreak = 0;
              if (highFpsStreak >= 5 && adaptiveScale < 1.0) {
                adaptiveScale = adaptiveScale < 0.8 ? 0.85 : 1.0;
                highFpsStreak = 0;
                syncDeviceAndViewport();
              }
            } else {
              lowFpsStreak = 0;
            }
          }

          st.setPerfStats({
            fps,
            frameMs,
            drawCalls: renderer.info.render.calls,
            triangles: renderer.info.render.triangles,
            gpuMode: isSoftwareGl ? 'Software' : 'Hardware',
            dpr: Math.round(renderer.getPixelRatio() * 100) / 100,
            ramSafeGuard: isConstrainedRamDevice(),
            deviceClass: activeProfile.deviceClass,
            signalTier: activeProfile.signalTier,
            effectiveType: activeProfile.effectiveType,
            adaptiveScale: Math.round(adaptiveScale * 100) / 100,
            syncedFov: rig.getSyncedFov(),
            modalThrottled: hasBlockingModal,
          });
          perfFrames = 0;
          perfWindowStart = now;
        }
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resetTouchMoveInput();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
      unsubNetworkSync();
      rig.dispose();
      world.dispose();
      envTarget.dispose();
      renderer.dispose();
    };
  }, []);

  // Reset user camera offset cleanly when requested
  useEffect(() => {
    if (cameraResetCounter > 0) {
      rigRef.current?.resetUserOffset();
    }
  }, [cameraResetCounter]);

  // Synchronize Camera Transitions with Journey State
  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;
    const prev = lastCamStateRef.current;
    if (prev && prev.phase === phase && prev.zone === activeZone) return;
    lastCamStateRef.current = { phase, zone: activeZone };

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    rig.transitionTo(
      phase,
      activeZone,
      moreSubSection,
      reducedMotion,
      () => {
        useJourneyStore.getState().completeApproach();
      },
      () => {
        useJourneyStore.getState().completeZoneTransition();
      },
      () => {
        useJourneyStore.getState().completeExit();
      }
    );
  }, [phase, activeZone, moreSubSection]);

  // Synchronize 3D Environment Lighting, Exposure, Fog, Signage & Particles with Manual Theme
  useEffect(() => {
    const scene = sceneRef.current;
    const world = worldRef.current;
    const renderer = rendererRef.current;
    if (!scene || !world || !renderer) return;

    const theme = getTheme(themeId);
    scene.background = new THREE.Color(theme.skyColor);
    scene.fog = new THREE.FogExp2(theme.fogColor, theme.fogDensity);
    scene.environmentIntensity = theme.envIntensity;
    renderer.toneMappingExposure = theme.exposure;
    world.themeApply(theme, renderer.capabilities.getMaxAnisotropy());
    if (renderer.shadowMap.enabled) {
      renderer.shadowMap.needsUpdate = true;
    }
  }, [themeId]);

  // Face active selected tool card smoothly toward camera
  useEffect(() => {
    worldRef.current?.setActiveToolId(selectedToolId);
  }, [selectedToolId]);

  // Synchronize Follow NPC ID & Follow Scene Mode with 3D world
  useEffect(() => {
    worldRef.current?.setFollowedNpcId(followNpcId);
    if (!followNpcId) {
      rigRef.current?.setFollowTarget(null);
    }
  }, [followNpcId]);

  useEffect(() => {
    rigRef.current?.setFollowSceneMode(followSceneMode);
  }, [followSceneMode]);

  // Trigger smooth Guided Auto-Tour camera choreography across all 13 Floor 1 -> Floor 2 stops
  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;
    if (!tourActive) {
      rig.setTourDrift(false);
      return;
    }
    const stop = GUIDED_TOUR_STOPS[tourStepIndex] ?? GUIDED_TOUR_STOPS[0];
    if (!stop) return;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    rig.glideToTourSpot(
      stop.pos,
      stop.look,
      stop.fov,
      stop.durationSec,
      reducedMotion,
      stop.viaPos
    );
  }, [tourActive, tourStepIndex]);

  useEffect(() => {
    rigRef.current?.setTourDrift(tourActive && !tourPaused);
  }, [tourActive, tourPaused]);

  // Glide camera smoothly when user clicks a zone, staircase, or Floor 2 room on the Floor Plan
  useEffect(() => {
    if (!floorSpotRequest || !rigRef.current) return;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    rigRef.current.jumpToWorldSpot(
      floorSpotRequest.pos,
      floorSpotRequest.look,
      floorSpotRequest.fov ?? 58,
      reducedMotion
    );
  }, [floorSpotRequest]);

  // Apply Graphics Quality preset (Low / Med / High / Max Ultra) dynamically to WebGL renderer
  useEffect(() => {
    const renderer = rendererRef.current;
    const world = worldRef.current;
    const container = mountRef.current;
    if (!renderer || !world) return;
    const w = container?.clientWidth || window.innerWidth;
    const h = container?.clientHeight || window.innerHeight;
    const prof = detectDeviceAndNetworkProfile(w, h, isSoftwareGlRef.current);
    rigRef.current?.syncToViewport({
      width: w,
      height: h,
      aspect: w / Math.max(1, h),
      deviceClass: prof.deviceClass,
      gpuMode: isSoftwareGlRef.current ? 'Software' : 'Hardware',
      signalTier: prof.signalTier,
    });
    applyQuality(
      graphicsQuality,
      renderer,
      world,
      isSoftwareGlRef.current,
      w,
      h,
      prof,
      1.0
    );
  }, [graphicsQuality]);

  if (webglStatus === 'fallback') {
    const theme = getTheme(themeId);
    return (
      <div
        aria-label="BSDblog Architectural Backdrop"
        className="fixed inset-0 z-0 overflow-hidden"
        style={{
          background: `radial-gradient(circle at 50% 35%, ${theme.uiAccent}26 0%, transparent 62%), linear-gradient(180deg, ${theme.skyColor} 0%, ${theme.uiBg} 100%)`,
        }}
      >
        <svg
          className="h-full w-full opacity-35"
          viewBox="0 0 1200 720"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="bsd-grid-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={theme.uiAccent} stopOpacity="0.4" />
              <stop offset="100%" stopColor={theme.uiAccent2} stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <path
            d="M0 520 L520 340 L680 340 L1200 520 L1200 720 L0 720 Z"
            fill="url(#bsd-grid-grad)"
          />
          <rect
            x="450"
            y="140"
            width="300"
            height="240"
            rx="4"
            fill="none"
            stroke={theme.uiAccent}
            strokeWidth="2"
          />
          <line x1="600" y1="380" x2="600" y2="720" stroke={theme.uiAccent} strokeDasharray="16 14" strokeWidth="3" />
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 z-0 h-full w-full touch-none select-none"
      aria-label="Interactive 3D BSDblog World"
    />
  );
}
