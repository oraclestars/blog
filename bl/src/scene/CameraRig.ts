import * as THREE from 'three';
import gsap from 'gsap';
import type {
  FollowSceneMode,
  JourneyPhase,
  LobbyZone,
  MoreSubSection,
} from '../store/useJourneyStore';
import type { DeviceClass, SignalTier } from '../utils/deviceSync';

interface CameraWaypoint {
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
}

export interface CameraViewportSync {
  width: number;
  height: number;
  aspect: number;
  deviceClass: DeviceClass;
  gpuMode: 'Hardware' | 'Software';
  signalTier: SignalTier;
}

const WAYPOINTS: Record<string, CameraWaypoint> = {
  arrival: {
    pos: [0, 3.9, 82],
    look: [0, 9.5, 12],
    fov: 54,
  },
  approaching_plaza: {
    pos: [0, 3.6, 22],
    look: [0, 5.2, 8],
    fov: 52,
  },
  lobby_home: {
    pos: [0, 3.8, 3.5],
    look: [0, 4.4, -12],
    fov: 58,
  },
  lobby_tools: {
    pos: [-11.8, 4.55, -12.0],
    look: [-27.8, 4.55, -12.0],
    fov: 62,
  },
  lobby_projects: {
    pos: [10.5, 3.8, -11],
    look: [22, 3.2, -12],
    fov: 56,
  },
  lobby_more: {
    pos: [0, 4.0, -18],
    look: [0, 5.2, -34],
    fov: 58,
  },
};

export function computeEngineSyncedFov(
  baseFov: number,
  sync: CameraViewportSync
): number {
  const aspect = Math.max(0.42, sync.aspect || 16 / 9);
  let synced = baseFov;

  if (aspect < 1.32) {
    // Hor+ preservation for Portrait Mobile / Tablet so building facade, gallery walls & rooms stay framed cleanly
    const hfovBoost = THREE.MathUtils.clamp(1.24 / aspect, 1.0, 1.46);
    const halfRad = THREE.MathUtils.degToRad(baseFov * 0.5);
    synced = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(halfRad) * hfovBoost));
  } else if (sync.deviceClass === 'mobile') {
    // Wide Landscape Mobile gets gentle extra vertical headroom below compact HUD bars
    synced = baseFov + 3.0;
  } else if (aspect > 2.05) {
    // Ultrawide PC displays clamp horizontal stretch gently
    synced = baseFov - Math.min(5.0, (aspect - 2.05) * 4.5);
  }

  // Software GL renders slightly tighter far frustum/FOV cost cleanly without altering scene layout
  if (sync.gpuMode === 'Software' && aspect >= 1.32) {
    synced = Math.min(synced, baseFov);
  }

  return Math.round(THREE.MathUtils.clamp(synced, 46, 76) * 10) / 10;
}

export class CameraRig {
  private camera: THREE.PerspectiveCamera;
  private basePos = new THREE.Vector3(...WAYPOINTS.arrival.pos);
  private baseLook = new THREE.Vector3(...WAYPOINTS.arrival.look);
  private currentLook = new THREE.Vector3(...WAYPOINTS.arrival.look);
  private targetOffset = new THREE.Vector3(0, 0, 0);
  private dampedOffset = new THREE.Vector3(0, 0, 0);
  private lookDelta = new THREE.Vector2(0, 0);
  private dampedLookDelta = new THREE.Vector2(0, 0);
  private userYaw = 0;
  private dampedYaw = 0;
  private userPitch = 0;
  private dampedPitch = 0;
  private activeTween: gsap.core.Timeline | null = null;
  private followTarget = new THREE.Vector3();
  private hasFollowTarget = false;
  private followSceneMode: FollowSceneMode = 'auto';
  private followOrbitYaw = 0;
  private dampedFollowYaw = 0;
  private followOrbitPitch = 0.24;
  private dampedFollowPitch = 0.24;
  private followOrbitDist = 4.8;
  private dampedFollowDist = 4.8;
  private followPanOffset = new THREE.Vector3(0, 0, 0);
  private dampedFollowPan = new THREE.Vector3(0, 0, 0);
  private followManualInteractUntil = 0;
  private tourDriftActive = false;
  private tourElapsed = 0;
  private tourSwayBlend = 0;
  private _followPosTmp = new THREE.Vector3();
  private _followLookTmp = new THREE.Vector3();

  private canonicalFov = WAYPOINTS.arrival.fov;
  private viewportSync: CameraViewportSync = {
    width: 1280,
    height: 720,
    aspect: 16 / 9,
    deviceClass: 'desktop',
    gpuMode: 'Hardware',
    signalTier: 'fast',
  };

  constructor(camera: THREE.PerspectiveCamera, initialSync?: CameraViewportSync) {
    this.camera = camera;
    if (initialSync) {
      this.viewportSync = initialSync;
    }
    this.camera.position.copy(this.basePos);
    this.camera.lookAt(this.baseLook);
    this.applySyncedProjection(true);
  }

  private applySyncedProjection(forceMatrixUpdate = false) {
    const targetFov = computeEngineSyncedFov(this.canonicalFov, this.viewportSync);
    const nextAspect = Math.max(0.35, this.viewportSync.aspect || 16 / 9);
    const fovChanged = Math.abs(this.camera.fov - targetFov) > 0.02;
    const aspectChanged = Math.abs(this.camera.aspect - nextAspect) > 0.002;
    if (forceMatrixUpdate || fovChanged || aspectChanged) {
      this.camera.fov = targetFov;
      this.camera.aspect = nextAspect;
      this.camera.updateProjectionMatrix();
    }
  }

  syncToViewport(sync: CameraViewportSync) {
    this.viewportSync = sync;
    if (this.hasFollowTarget) {
      this.followOrbitDist =
        sync.aspect < 0.85 ? 5.9 : sync.deviceClass === 'mobile' ? 5.3 : 4.8;
    }
    this.applySyncedProjection(true);
  }

  getSyncedFov(): number {
    return Math.round(this.camera.fov * 10) / 10;
  }

  private getDeviceAdaptedWaypoint(
    wp: CameraWaypoint,
    phase: JourneyPhase,
    zone: LobbyZone
  ): CameraWaypoint {
    if (this.viewportSync.aspect >= 0.85) return wp;
    // On narrow portrait phones/tablets, pull back slightly along view axis so subjects frame cleanly
    const pullback =
      phase === 'arrival'
        ? 3.5
        : zone === 'tools' || zone === 'projects' || zone === 'more'
        ? 2.2
        : 1.6;
    const dx = wp.pos[0] - wp.look[0];
    const dy = wp.pos[1] - wp.look[1];
    const dz = wp.pos[2] - wp.look[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const nx = wp.pos[0] + (dx / len) * pullback;
    const ny = wp.pos[1] + (dy / len) * pullback * 0.25;
    const nz = wp.pos[2] + (dz / len) * pullback;
    const [cx, cy, cz] =
      phase === 'lobby'
        ? [
            THREE.MathUtils.clamp(nx, -31.0, 31.0),
            THREE.MathUtils.clamp(ny, 1.8, 21.0),
            THREE.MathUtils.clamp(nz, -39.5, 9.8),
          ]
        : [nx, ny, nz];
    return {
      pos: [cx, cy, cz],
      look: wp.look,
      fov: wp.fov,
    };
  }

  private killTween() {
    if (this.activeTween) {
      this.activeTween.kill();
      this.activeTween = null;
    }
  }

  private getBaseSpherical() {
    const dx = this.baseLook.x - this.basePos.x;
    const dy = this.baseLook.y - this.basePos.y;
    const dz = this.baseLook.z - this.basePos.z;
    const len = Math.hypot(dx, dy, dz) || 1;
    const basePitch = Math.asin(THREE.MathUtils.clamp(dy / len, -0.98, 0.98));
    const baseYaw = Math.atan2(dx, dz);
    return { baseYaw, basePitch, len };
  }

  setPointerParallax(nx: number, ny: number) {
    this.lookDelta.set(nx, ny);
  }

  setFollowSceneMode(mode: FollowSceneMode) {
    this.followSceneMode = mode;
    if (mode === 'auto') {
      this.followPanOffset.set(0, 0, 0);
      this.followManualInteractUntil = 0;
    }
  }

  resetFollowFraming() {
    this.followPanOffset.set(0, 0, 0);
    this.followOrbitPitch = 0.24;
    this.followOrbitDist =
      this.viewportSync.aspect < 0.85
        ? 5.9
        : this.viewportSync.deviceClass === 'mobile'
        ? 5.3
        : 4.8;
  }

  setFollowTarget(pos: THREE.Vector3 | null, _yaw = 0) {
    if (!pos) {
      this.hasFollowTarget = false;
      this.followPanOffset.set(0, 0, 0);
      this.dampedFollowPan.set(0, 0, 0);
      return;
    }
    if (!this.hasFollowTarget) {
      this.killTween();
      this.tourDriftActive = false;
      this.absorbCurrentCameraPose();
      this.hasFollowTarget = true;
      const dx = this.camera.position.x - pos.x;
      const dz = this.camera.position.z - pos.z;
      const horiz = Math.hypot(dx, dz);
      this.followOrbitYaw = horiz > 0.25 ? Math.atan2(dx, dz) : 0;
      this.dampedFollowYaw = this.followOrbitYaw;
      this.followOrbitPitch = 0.24;
      this.dampedFollowPitch = 0.24;
      this.followOrbitDist =
        this.viewportSync.aspect < 0.85
          ? 5.9
          : this.viewportSync.deviceClass === 'mobile'
          ? 5.3
          : 4.8;
      this.dampedFollowDist = this.followOrbitDist;
      this.followPanOffset.set(0, 0, 0);
      this.dampedFollowPan.set(0, 0, 0);
    }
    this.followTarget.copy(pos);
  }

  rotateView(dYaw: number, dPitch: number) {
    if (this.hasFollowTarget) {
      this.followOrbitYaw += dYaw;
      this.followOrbitPitch = THREE.MathUtils.clamp(
        this.followOrbitPitch + dPitch,
        -0.12,
        0.74
      );
      if (this.followSceneMode === 'auto') {
        this.followManualInteractUntil =
          (typeof performance !== 'undefined' ? performance.now() : Date.now()) + 3200;
      }
      return;
    }
    this.userYaw += dYaw;
    this.userPitch = THREE.MathUtils.clamp(
      this.userPitch + dPitch,
      -Math.PI * 0.38,
      Math.PI * 0.38
    );
  }

  moveRelative(rightAmt: number, forwardAmt: number, upAmt = 0) {
    if (this.hasFollowTarget) {
      if (this.followSceneMode === 'manual') {
        // Manual Scene mode allows smooth 3D horizontal strafe/walk & vertical elevation around NPC + wheel zoom
        const fx = -Math.sin(this.followOrbitYaw);
        const fz = -Math.cos(this.followOrbitYaw);
        const rx = Math.cos(this.followOrbitYaw);
        const rz = -Math.sin(this.followOrbitYaw);
        this.followPanOffset.x = THREE.MathUtils.clamp(
          this.followPanOffset.x + rx * rightAmt + fx * forwardAmt,
          -9.5,
          9.5
        );
        this.followPanOffset.y = THREE.MathUtils.clamp(
          this.followPanOffset.y + upAmt,
          -1.6,
          6.5
        );
        this.followPanOffset.z = THREE.MathUtils.clamp(
          this.followPanOffset.z + rz * rightAmt + fz * forwardAmt,
          -9.5,
          9.5
        );
      } else {
        this.followOrbitDist = THREE.MathUtils.clamp(
          this.followOrbitDist - forwardAmt * 0.85,
          2.6,
          10.5
        );
        this.followOrbitYaw += rightAmt * 0.14;
      }
      return;
    }
    const { baseYaw } = this.getBaseSpherical();
    const yaw = baseYaw + this.userYaw;
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    // Right-hand horizontal vector = forward x UP = (-fz, 0, fx)
    const rx = -fz;
    const rz = fx;
    this.targetOffset.x = THREE.MathUtils.clamp(
      this.targetOffset.x + rx * rightAmt + fx * forwardAmt,
      -52,
      52
    );
    this.targetOffset.y = THREE.MathUtils.clamp(
      this.targetOffset.y + upAmt,
      -2.2,
      18.5
    );
    this.targetOffset.z = THREE.MathUtils.clamp(
      this.targetOffset.z + rz * rightAmt + fz * forwardAmt,
      -56,
      56
    );
  }

  nudgeOffset(dx: number, dy: number, dz: number) {
    this.targetOffset.x = THREE.MathUtils.clamp(this.targetOffset.x + dx, -52, 52);
    this.targetOffset.y = THREE.MathUtils.clamp(this.targetOffset.y + dy, -2.2, 18.5);
    this.targetOffset.z = THREE.MathUtils.clamp(this.targetOffset.z + dz, -56, 56);
  }

  zoomFollow(deltaDist: number) {
    if (!this.hasFollowTarget) return;
    this.followOrbitDist = THREE.MathUtils.clamp(
      this.followOrbitDist + deltaDist,
      2.4,
      11.0
    );
  }

  resetUserOffset() {
    this.targetOffset.set(0, 0, 0);
    // Wrap dampedYaw into [-PI, PI] so resetting after a 360+ degree spin takes the shortest path
    const twoPi = Math.PI * 2;
    let wrapped = this.dampedYaw % twoPi;
    if (wrapped > Math.PI) wrapped -= twoPi;
    if (wrapped < -Math.PI) wrapped += twoPi;
    this.dampedYaw = wrapped;
    this.userYaw = 0;
    this.userPitch = 0;
    if (this.hasFollowTarget) {
      this.resetFollowFraming();
    }
  }

  private absorbCurrentCameraPose() {
    const curPos = this.camera.position;
    const curLook = this.currentLook;
    if (curPos.lengthSq() > 0 && curLook.lengthSq() > 0) {
      this.basePos.copy(curPos);
      this.baseLook.copy(curLook);
    }
    this.targetOffset.set(0, 0, 0);
    this.dampedOffset.set(0, 0, 0);
    this.userYaw = 0;
    this.dampedYaw = 0;
    this.userPitch = 0;
    this.dampedPitch = 0;
  }

  private enforceWallBounds(
    x: number,
    y: number,
    z: number,
    phase: JourneyPhase,
    doorsOpen: boolean
  ): [number, number, number] {
    if (phase === 'approaching' || phase === 'exiting') {
      if (z > 9.4 && z < 14.6) {
        return [
          THREE.MathUtils.clamp(x, -2.4, 2.4),
          THREE.MathUtils.clamp(y, 1.8, 6.4),
          z,
        ];
      }
      return [x, y, z];
    }

    if (phase === 'lobby') {
      let cx = THREE.MathUtils.clamp(x, -31.5, 31.5);
      let cy = THREE.MathUtils.clamp(y, 1.4, 21.5);
      let cz = Math.max(-40.0, z);

      const insideDoorWidth = Math.abs(cx) < 2.85;
      if (!insideDoorWidth || !doorsOpen) {
        cz = Math.min(cz, 10.3);
      } else {
        if (cz > 10.3) {
          cx = THREE.MathUtils.clamp(cx, -2.8, 2.8);
          cy = THREE.MathUtils.clamp(cy, 1.4, 6.6);
          cz = Math.min(cz, 16.5);
        }
      }
      return [cx, cy, cz];
    }

    if (phase === 'arrival') {
      let cx = THREE.MathUtils.clamp(x, -56, 56);
      let cy = THREE.MathUtils.clamp(y, 1.4, 28);
      let cz = THREE.MathUtils.clamp(z, 7.5, 104);

      const insideDoorWidth = Math.abs(cx) < 2.85;
      if (!insideDoorWidth || !doorsOpen) {
        cz = Math.max(cz, 13.7);
      } else if (cz < 13.7) {
        cx = THREE.MathUtils.clamp(cx, -2.8, 2.8);
        cy = THREE.MathUtils.clamp(cy, 1.4, 6.6);
      }
      return [cx, cy, cz];
    }

    return [x, y, z];
  }

  hasUserOffset(): boolean {
    return (
      Math.abs(this.userYaw) > 0.015 ||
      Math.abs(this.userPitch) > 0.015 ||
      this.targetOffset.lengthSq() > 0.02 ||
      this.followPanOffset.lengthSq() > 0.02
    );
  }

  getCameraSpatialPose(): { x: number; y: number; z: number; yaw: number } {
    const pos = this.camera.position;
    const dx = this.currentLook.x - pos.x;
    const dz = this.currentLook.z - pos.z;
    const yaw = Math.atan2(dx, dz);
    return {
      x: Math.round(pos.x * 10) / 10,
      y: Math.round(pos.y * 10) / 10,
      z: Math.round(pos.z * 10) / 10,
      yaw: Math.round(yaw * 100) / 100,
    };
  }

  jumpToWorldSpot(
    pos: [number, number, number],
    look: [number, number, number],
    fov = 58,
    reducedMotion = false
  ) {
    this.killTween();
    this.tourDriftActive = false;
    this.hasFollowTarget = false;
    this.absorbCurrentCameraPose();
    this.animateToWaypoint(
      { pos, look, fov },
      reducedMotion ? 0.01 : 0.85
    );
  }

  glideToTourSpot(
    pos: [number, number, number],
    look: [number, number, number],
    fov = 58,
    durationSec = 1.85,
    reducedMotion = false,
    viaPos?: [number, number, number]
  ) {
    this.killTween();
    this.hasFollowTarget = false;
    this.absorbCurrentCameraPose();
    this.tourDriftActive = !reducedMotion;
    this.tourElapsed = 0;
    this.tourSwayBlend = 0;
    const adapted = this.getDeviceAdaptedWaypoint(
      { pos, look, fov },
      pos[2] > 12.5 ? 'arrival' : 'lobby',
      'home'
    );

    if (viaPos && !reducedMotion) {
      const startPos = this.basePos.clone();
      const midPos = new THREE.Vector3(viaPos[0], viaPos[1], viaPos[2]);
      const endPos = new THREE.Vector3(...adapted.pos);
      const curve = new THREE.CatmullRomCurve3([startPos, midPos, endPos], false, 'centripetal', 0.45);
      const startLook = this.baseLook.clone();
      const endLook = new THREE.Vector3(...adapted.look);
      const startFov = this.canonicalFov;
      const tmpPt = new THREE.Vector3();
      const state = { t: 0 };

      const tl = gsap.timeline({
        onComplete: () => {
          this.activeTween = null;
        },
      });
      tl.to(state, {
        t: 1,
        duration: durationSec,
        ease: 'power2.inOut',
        onUpdate: () => {
          curve.getPoint(state.t, tmpPt);
          this.basePos.copy(tmpPt);
          this.baseLook.lerpVectors(startLook, endLook, state.t);
          this.canonicalFov = THREE.MathUtils.lerp(startFov, adapted.fov, state.t);
          this.applySyncedProjection();
        },
      });
      this.activeTween = tl;
      return;
    }

    this.animateToWaypoint(
      adapted,
      reducedMotion ? 0.01 : durationSec
    );
  }

  setTourDrift(active: boolean) {
    this.tourDriftActive = active;
  }

  transitionTo(
    phase: JourneyPhase,
    zone: LobbyZone,
    _moreSub: MoreSubSection,
    reducedMotion: boolean,
    onApproachComplete?: () => void,
    onZoneComplete?: () => void,
    onExitComplete?: () => void
  ) {
    this.killTween();
    this.tourDriftActive = false;
    this.absorbCurrentCameraPose();

    if (phase === 'arrival') {
      const wp = this.getDeviceAdaptedWaypoint(WAYPOINTS.arrival, 'arrival', 'home');
      this.animateToWaypoint(wp, reducedMotion ? 0.01 : 1.0, onZoneComplete);
      return;
    }

    if (phase === 'approaching') {
      const homeWp = this.getDeviceAdaptedWaypoint(WAYPOINTS.lobby_home, 'lobby', 'home');
      if (reducedMotion) {
        this.basePos.set(...homeWp.pos);
        this.baseLook.set(...homeWp.look);
        this.canonicalFov = homeWp.fov;
        this.applySyncedProjection(true);
        onApproachComplete?.();
        return;
      }

      const tl = gsap.timeline({
        onComplete: () => {
          this.activeTween = null;
          onApproachComplete?.();
        },
      });
      tl.to(this.basePos, {
        x: WAYPOINTS.approaching_plaza.pos[0],
        y: WAYPOINTS.approaching_plaza.pos[1],
        z: WAYPOINTS.approaching_plaza.pos[2],
        duration: 1.5,
        ease: 'power2.inOut',
      });
      tl.to(
        this.baseLook,
        {
          x: WAYPOINTS.approaching_plaza.look[0],
          y: WAYPOINTS.approaching_plaza.look[1],
          z: WAYPOINTS.approaching_plaza.look[2],
          duration: 1.5,
          ease: 'power2.inOut',
        },
        '<'
      );
      tl.to(this.basePos, {
        x: 0,
        y: 3.6,
        z: 12.0,
        duration: 0.72,
        ease: 'power1.inOut',
      });
      tl.to(
        this.baseLook,
        {
          x: 0,
          y: 4.5,
          z: -6,
          duration: 0.72,
          ease: 'power1.inOut',
        },
        '<'
      );
      tl.to(this.basePos, {
        x: homeWp.pos[0],
        y: homeWp.pos[1],
        z: homeWp.pos[2],
        duration: 0.9,
        ease: 'power2.out',
      });
      tl.to(
        this.baseLook,
        {
          x: homeWp.look[0],
          y: homeWp.look[1],
          z: homeWp.look[2],
          duration: 0.9,
          ease: 'power2.out',
        },
        '<'
      );
      tl.to(
        this,
        {
          canonicalFov: homeWp.fov,
          duration: 1.15,
          onUpdate: () => {
            this.applySyncedProjection();
          },
        },
        '<'
      );
      this.activeTween = tl;
      return;
    }

    if (phase === 'exiting') {
      const arrivalWp = this.getDeviceAdaptedWaypoint(WAYPOINTS.arrival, 'arrival', 'home');
      if (reducedMotion) {
        this.basePos.set(...arrivalWp.pos);
        this.baseLook.set(...arrivalWp.look);
        this.canonicalFov = arrivalWp.fov;
        this.applySyncedProjection(true);
        onExitComplete?.();
        return;
      }

      const tl = gsap.timeline({
        onComplete: () => {
          this.activeTween = null;
          onExitComplete?.();
        },
      });
      if (this.basePos.z < -4 || Math.abs(this.basePos.x) > 4.2) {
        tl.to(this.basePos, {
          x: 0,
          y: 3.65,
          z: 0.5,
          duration: 0.55,
          ease: 'power2.inOut',
        });
        tl.to(
          this.baseLook,
          {
            x: 0,
            y: 4.5,
            z: 14,
            duration: 0.55,
            ease: 'power2.inOut',
          },
          '<'
        );
      }
      tl.to(this.basePos, {
        x: 0,
        y: 3.55,
        z: 6.8,
        duration: 0.68,
        ease: 'power2.inOut',
      });
      tl.to(
        this.baseLook,
        {
          x: 0,
          y: 4.5,
          z: 15,
          duration: 0.68,
          ease: 'power2.inOut',
        },
        '<'
      );
      tl.to(this.basePos, {
        x: 0,
        y: 3.55,
        z: 12.0,
        duration: 0.55,
        ease: 'power1.inOut',
      });
      tl.to(this.basePos, {
        x: 0,
        y: 3.6,
        z: 22.0,
        duration: 0.85,
        ease: 'power2.inOut',
      });
      tl.to(
        this.baseLook,
        {
          x: 0,
          y: 7.5,
          z: 8,
          duration: 0.85,
          ease: 'power2.inOut',
        },
        '<'
      );
      tl.to(this.basePos, {
        x: arrivalWp.pos[0],
        y: arrivalWp.pos[1],
        z: arrivalWp.pos[2],
        duration: 1.5,
        ease: 'power2.out',
      });
      tl.to(
        this.baseLook,
        {
          x: arrivalWp.look[0],
          y: arrivalWp.look[1],
          z: arrivalWp.look[2],
          duration: 1.5,
          ease: 'power2.out',
        },
        '<'
      );
      tl.to(
        this,
        {
          canonicalFov: arrivalWp.fov,
          duration: 1.5,
          onUpdate: () => {
            this.applySyncedProjection();
          },
        },
        '<'
      );
      this.activeTween = tl;
      return;
    }

    const key =
      zone === 'tools'
        ? 'lobby_tools'
        : zone === 'projects'
        ? 'lobby_projects'
        : zone === 'more'
        ? 'lobby_more'
        : 'lobby_home';

    const adapted = this.getDeviceAdaptedWaypoint(WAYPOINTS[key], 'lobby', zone);
    this.animateToWaypoint(adapted, reducedMotion ? 0.01 : 0.92, onZoneComplete);
  }

  private animateToWaypoint(
    wp: CameraWaypoint,
    duration: number,
    onComplete?: () => void
  ) {
    const tl = gsap.timeline({
      onComplete: () => {
        this.activeTween = null;
        onComplete?.();
      },
    });
    tl.to(this.basePos, {
      x: wp.pos[0],
      y: wp.pos[1],
      z: wp.pos[2],
      duration,
      ease: 'power3.inOut',
    });
    tl.to(
      this.baseLook,
      {
        x: wp.look[0],
        y: wp.look[1],
        z: wp.look[2],
        duration,
        ease: 'power3.inOut',
      },
      '<'
    );
    tl.to(
      this,
      {
        canonicalFov: wp.fov,
        duration,
        ease: 'power3.inOut',
        onUpdate: () => {
          this.applySyncedProjection();
        },
      },
      '<'
    );
    this.activeTween = tl;
  }

  update(delta: number, phase: JourneyPhase, reducedMotion: boolean, doorsOpen = false) {
    const dt = Math.min(delta, 0.05);
    const engineLambda = this.viewportSync.gpuMode === 'Software' ? 11.5 : 9.4;
    const isFollowing = this.hasFollowTarget && phase === 'lobby' && !this.activeTween;
    if (isFollowing) {
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (this.followSceneMode === 'auto' && !reducedMotion && nowMs > this.followManualInteractUntil) {
        this.followOrbitYaw += dt * 0.19;
        this.followOrbitPitch = THREE.MathUtils.damp(this.followOrbitPitch, 0.24, 2.2, dt);
      }

      const followDamp = this.viewportSync.gpuMode === 'Software' ? 9.5 : 7.5;
      this.dampedFollowYaw = THREE.MathUtils.damp(this.dampedFollowYaw, this.followOrbitYaw, followDamp, dt);
      this.dampedFollowPitch = THREE.MathUtils.damp(this.dampedFollowPitch, this.followOrbitPitch, followDamp, dt);
      this.dampedFollowDist = THREE.MathUtils.damp(this.dampedFollowDist, this.followOrbitDist, followDamp, dt);
      const panFactor = 1 - Math.exp(-followDamp * dt);
      this.dampedFollowPan.lerp(this.followPanOffset, panFactor);

      const followLerp = 1 - Math.exp(-6.2 * dt);
      const horizDist = Math.cos(this.dampedFollowPitch) * this.dampedFollowDist;
      const desiredX = THREE.MathUtils.clamp(
        this.followTarget.x + Math.sin(this.dampedFollowYaw) * horizDist + this.dampedFollowPan.x,
        -31.0,
        31.0
      );
      const desiredZ = THREE.MathUtils.clamp(
        this.followTarget.z + Math.cos(this.dampedFollowYaw) * horizDist + this.dampedFollowPan.z,
        -39.6,
        10.0
      );
      const desiredY = THREE.MathUtils.clamp(
        this.followTarget.y + 1.85 + Math.sin(this.dampedFollowPitch) * this.dampedFollowDist + this.dampedFollowPan.y,
        2.0,
        22.5
      );
      this._followPosTmp.set(desiredX, desiredY, desiredZ);
      this._followLookTmp.set(
        this.followTarget.x + this.dampedFollowPan.x * 0.45,
        this.followTarget.y + 1.85 + this.dampedFollowPan.y * 0.35,
        this.followTarget.z + this.dampedFollowPan.z * 0.45
      );
      this.basePos.lerp(this._followPosTmp, followLerp);
      this.baseLook.lerp(this._followLookTmp, followLerp);
      this.userYaw = 0;
      this.userPitch = 0;
      this.dampedYaw = 0;
      this.dampedPitch = 0;
      this.targetOffset.set(0, 0, 0);
      this.dampedOffset.set(0, 0, 0);
    }

    // Engine-calibrated exponential damping: snappy convergence on software WebGL, silky glide on Hardware GPU
    const dampFactor = 1 - Math.exp(-engineLambda * dt);
    this.dampedOffset.lerp(this.targetOffset, dampFactor);
    this.dampedLookDelta.lerp(this.lookDelta, dampFactor);
    this.dampedYaw = THREE.MathUtils.damp(this.dampedYaw, this.userYaw, engineLambda, dt);
    this.dampedPitch = THREE.MathUtils.damp(this.dampedPitch, this.userPitch, engineLambda, dt);

    const canDrift = this.tourDriftActive && !this.activeTween && !isFollowing && !reducedMotion;
    this.tourSwayBlend = THREE.MathUtils.damp(this.tourSwayBlend, canDrift ? 1 : 0, canDrift ? 2.8 : 7.5, dt);
    if (canDrift) {
      this.tourElapsed += dt;
    }
    const tourSwayX =
      this.tourSwayBlend > 0.002 ? Math.sin(this.tourElapsed * 0.52) * 0.32 * this.tourSwayBlend : 0;
    const tourSwayY =
      this.tourSwayBlend > 0.002 ? Math.sin(this.tourElapsed * 0.38) * 0.11 * this.tourSwayBlend : 0;

    const { baseYaw, basePitch, len } = this.getBaseSpherical();
    const deviceParallax =
      this.viewportSync.deviceClass === 'mobile'
        ? 0
        : this.viewportSync.deviceClass === 'tablet'
        ? 0.35
        : 1.0;
    const parallaxScale = isFollowing ? 0 : deviceParallax;
    const totalYaw =
      baseYaw +
      this.dampedYaw -
      this.dampedLookDelta.x * 0.075 * parallaxScale +
      tourSwayX * 0.035;
    const totalPitch = THREE.MathUtils.clamp(
      basePitch + this.dampedPitch - this.dampedLookDelta.y * 0.05 * parallaxScale,
      -Math.PI * 0.44,
      Math.PI * 0.44
    );

    const rawX = this.basePos.x + this.dampedOffset.x + tourSwayX;
    const rawY = this.basePos.y + this.dampedOffset.y + tourSwayY;
    const rawZ = this.basePos.z + this.dampedOffset.z;
    const [camX, camY, camZ] = this.enforceWallBounds(rawX, rawY, rawZ, phase, doorsOpen);
    if (camX !== rawX && !this.tourDriftActive) this.dampedOffset.x = camX - this.basePos.x;
    if (camY !== rawY && !this.tourDriftActive) this.dampedOffset.y = camY - this.basePos.y;
    if (camZ !== rawZ && !this.tourDriftActive) this.dampedOffset.z = camZ - this.basePos.z;
    this.camera.position.set(camX, camY, camZ);

    const cosP = Math.cos(totalPitch);
    const dirX = Math.sin(totalYaw) * cosP;
    const dirY = Math.sin(totalPitch);
    const dirZ = Math.cos(totalYaw) * cosP;

    this.currentLook.set(
      camX + dirX * len,
      camY + dirY * len,
      camZ + dirZ * len
    );
    this.camera.lookAt(this.currentLook);
  }

  dispose() {
    this.killTween();
  }
}
