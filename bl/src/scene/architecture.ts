import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ThemeConfig } from '../data/themes';
import { TOOLS, type ToolItem } from '../data/bsdContent';
import {
  createAcrylicBoardTexture,
  createCarShadowTexture,
  createCoffeeBarMenuTexture,
  createCurtainWallTexture,
  createDataConduitTexture,
  createElectricPanelTexture,
  createInteriorWallTextTexture,
  createLampPoolTexture,
  createLobbyFloorTexture,
  createNpcFaceTexture,
  createNpcShirtTexture,
  createParkingSignTexture,
  createParticleTexture,
  createPcMonitorTexture,
  createPerforatedMetalTexture,
  createPortalEnergyTexture,
  createPortalLabelTexture,
  createRoadTexture,
  createServerRackTexture,
  createSignageTexture,
  createSmallRoomLabelTexture,
  createToolCardTexture,
} from './textures';

import type { GraphicsQuality, JourneyPhase } from '../store/useJourneyStore';
import type { NpcRoleId } from '../data/i18n';
import { soundEngine } from '../utils/sound';

export interface InteractiveTarget {
  type: 'zone' | 'tool' | 'door' | 'project' | 'asya' | 'npc';
  id: string;
  mesh: THREE.Object3D;
  hoverGroup: THREE.Object3D;
  baseY: number;
}

export interface WorldHandles {
  root: THREE.Group;
  themeApply: (theme: ThemeConfig, maxAniso: number) => void;
  setHoveredInteractive: (mesh: THREE.Object3D | null) => void;
  setActiveToolId: (toolId: string | null) => void;
  setFollowedNpcId: (npcId: string | null) => void;
  triggerAsyaPulse: () => void;
  triggerNpcPulse: (npcId: string) => void;
  update: (
    elapsed: number,
    delta: number,
    cameraPos: THREE.Vector3,
    theme: ThemeConfig,
    phase: JourneyPhase,
    reducedMotion: boolean
  ) => void;
  setDoorOpenProgress: (open01: number) => void;
  isDoorOpen: () => boolean;
  setShadowEnabled: (enabled: boolean) => void;
  setQualityTier: (quality: GraphicsQuality) => void;
  getNpcPose?: (npcId: string, outPos: THREE.Vector3) => number | null;
  interactives: InteractiveTarget[];
  dispose: () => void;
}

function toMergeable(
  geo: THREE.BufferGeometry,
  matrix?: THREE.Matrix4
): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (matrix) g.applyMatrix4(matrix);
  if (g.attributes.uv1) g.deleteAttribute('uv1');
  if (g.attributes.tangent) g.deleteAttribute('tangent');
  return g;
}

function dampAngleY(
  current: number,
  target: number,
  lambda: number,
  delta: number
): number {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * (1 - Math.exp(-lambda * delta));
}

export function buildBSDWorld(
  initialTheme: ThemeConfig,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): WorldHandles {
  const root = new THREE.Group();
  const disposables = new Set<{ dispose: () => void }>();
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.add(item);
    return item;
  };
  const swapMap = (
    mat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial,
    nextTex: THREE.CanvasTexture
  ) => {
    const oldTex = mat.map;
    if (oldTex && oldTex !== nextTex) {
      disposables.delete(oldTex);
      oldTex.dispose();
    }
    disposables.add(nextTex);
    mat.map = nextTex;
    if ('emissiveMap' in mat && mat.emissiveMap !== undefined) {
      mat.emissiveMap = nextTex;
    }
    mat.needsUpdate = true;
  };
  const mergeTracked = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => {
    const merged = BufferGeometryUtils.mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    return track(merged);
  };

  const interactives: InteractiveTarget[] = [];

  // Shared lights
  const hemiLight = new THREE.HemisphereLight(
    initialTheme.hemiSky,
    initialTheme.hemiGround,
    initialTheme.hemiIntensity
  );
  hemiLight.position.set(0, 60, 0);
  root.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(
    initialTheme.keyColor,
    initialTheme.keyIntensity
  );
  keyLight.position.set(36, 52, 42);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 5;
    keyLight.shadow.camera.far = 175;
    const d = 52;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
  }
  root.add(keyLight);

  const rimLight = new THREE.DirectionalLight(
    initialTheme.rimColor,
    initialTheme.rimIntensity
  );
  rimLight.position.set(-40, 28, -50);
  root.add(rimLight);

  // Real physical lamp point lights (dynamically scaled by graphics preset)
  const entranceLight = new THREE.PointLight(
    initialTheme.lampLightColor,
    initialTheme.dark ? 7.5 : 2.2,
    40,
    1.1
  );
  entranceLight.position.set(0, 7.0, 14.5);
  root.add(entranceLight);

  const lobbyLight = new THREE.PointLight(
    initialTheme.interiorLightColor,
    initialTheme.interiorLightIntensity,
    82,
    1.0
  );
  lobbyLight.position.set(0, 21.8, -10);
  root.add(lobbyLight);

  const toolsWingLight = new THREE.PointLight(
    initialTheme.interiorLightColor,
    initialTheme.interiorLightIntensity * 0.85,
    56,
    1.0
  );
  toolsWingLight.position.set(-22, 21.5, -12);
  root.add(toolsWingLight);

  const projectsWingLight = new THREE.PointLight(
    initialTheme.interiorLightColor,
    initialTheme.interiorLightIntensity * 0.85,
    56,
    1.0
  );
  projectsWingLight.position.set(22, 21.5, -12);
  root.add(projectsWingLight);

  // Dedicated enclosed room ceiling lights (keeps ToolDev, More & Cloud rooms well-lit in dark themes)
  const toolDevRoomLight = new THREE.PointLight(
    initialTheme.interiorLightColor,
    initialTheme.interiorLightIntensity * 0.9,
    46,
    1.0
  );
  toolDevRoomLight.position.set(-22.3, 20.8, -34.5);
  root.add(toolDevRoomLight);

  const moreRoomLight = new THREE.PointLight(
    initialTheme.interiorLightColor,
    initialTheme.interiorLightIntensity * 0.9,
    46,
    1.0
  );
  moreRoomLight.position.set(0, 20.8, -33.0);
  root.add(moreRoomLight);

  const cloudRoomLight = new THREE.PointLight(
    initialTheme.interiorLightColor,
    initialTheme.interiorLightIntensity * 0.95,
    46,
    1.0
  );
  cloudRoomLight.position.set(22.3, 20.8, -35.5);
  root.add(cloudRoomLight);

  const streetLampLights: THREE.PointLight[] = [];
  const streetLampCoords: Array<[number, number]> = [
    [-11.8, 38],
    [11.8, 38],
    [-11.8, 66],
    [11.8, 66],
  ];
  streetLampCoords.forEach(([lx, lz]) => {
    const sl = new THREE.PointLight(
      initialTheme.lampLightColor,
      initialTheme.lampLightIntensity,
      34,
      1.12
    );
    sl.position.set(lx, 6.75, lz);
    root.add(sl);
    streetLampLights.push(sl);
  });

  let activeQuality: GraphicsQuality = 'ultra';
  let activeToolId: string | null = null;
  let followedNpcId: string | null = null;

  let dataConduitTex = track(
    createDataConduitTexture(initialTheme.uiAccent, initialTheme.uiAccent2, maxAnisotropy)
  );
  const dataConduitMat = track(
    new THREE.MeshStandardMaterial({
      map: dataConduitTex,
      emissive: '#ffffff',
      emissiveMap: dataConduitTex,
      emissiveIntensity: 1.05,
      roughness: 0.3,
      metalness: 0.25,
    })
  );

  let portalEnergyTex = track(
    createPortalEnergyTexture(initialTheme.uiAccent, initialTheme.uiAccent2, maxAnisotropy)
  );
  const portalEnergyMat = track(
    new THREE.MeshBasicMaterial({
      map: portalEnergyTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );

  // Lightweight PBR Materials (mobile-friendly shaders without expensive dual-lobe clearcoat/anisotropy)
  const terrainMat = track(
    new THREE.MeshStandardMaterial({
      color: '#1b2230',
      roughness: 0.92,
      metalness: 0.05,
    })
  );
  const roadTex = track(createRoadTexture(maxAnisotropy));
  const roadMat = track(
    new THREE.MeshStandardMaterial({
      map: roadTex,
      color: initialTheme.roadTint,
      roughness: 0.78,
      metalness: 0.1,
    })
  );
  const sidewalkMat = track(
    new THREE.MeshStandardMaterial({
      color: '#64748b',
      roughness: 0.84,
      metalness: 0.08,
    })
  );
  const facadeConcreteMat = track(
    new THREE.MeshStandardMaterial({
      color: initialTheme.buildingTint,
      roughness: 0.65,
      metalness: 0.18,
    })
  );
  const brushedMetalMat = track(
    new THREE.MeshStandardMaterial({
      color: '#a8b8cc',
      metalness: 0.86,
      roughness: 0.24,
      envMapIntensity: 1.15,
    })
  );
  const glassCurtainMat = track(
    new THREE.MeshStandardMaterial({
      color: initialTheme.buildingGlass,
      metalness: 0.12,
      roughness: 0.22,
      transparent: true,
      opacity: isSoftwareGl ? 0.38 : 0.32,
      envMapIntensity: 0.65,
      side: THREE.FrontSide,
      depthWrite: false,
    })
  );
  // Satin architectural accent trim (non-emissive — lighting is reserved for lamps only)
  const accentEmissiveMat = track(
    new THREE.MeshStandardMaterial({
      color: initialTheme.emissiveAccent,
      emissive: '#000000',
      emissiveIntensity: 0,
      roughness: 0.28,
      metalness: 0.78,
    })
  );
  const secondaryEmissiveMat = track(
    new THREE.MeshStandardMaterial({
      color: initialTheme.emissiveSecondary,
      emissive: '#000000',
      emissiveIntensity: 0,
      roughness: 0.3,
      metalness: 0.75,
    })
  );
  // Crisp architectural gypsum plaster & theme-colored corner/arch trim lists
  const gypsumMat = track(
    new THREE.MeshStandardMaterial({
      color: initialTheme.dark ? '#e8eef6' : '#ffffff',
      roughness: 0.62,
      metalness: 0.04,
      envMapIntensity: 0.72,
    })
  );
  const themeTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: initialTheme.uiAccent,
      emissive: initialTheme.uiAccent,
      emissiveIntensity: initialTheme.dark ? 0.34 : 0.16,
      roughness: 0.24,
      metalness: 0.58,
      envMapIntensity: 0.95,
    })
  );
  const themeTrimSecMat = track(
    new THREE.MeshStandardMaterial({
      color: initialTheme.uiAccent2,
      emissive: initialTheme.uiAccent2,
      emissiveIntensity: initialTheme.dark ? 0.28 : 0.14,
      roughness: 0.26,
      metalness: 0.54,
      envMapIntensity: 0.9,
    })
  );
  // Dedicated glowing lamp bulb/lens material
  const lampEmissiveMat = track(
    new THREE.MeshStandardMaterial({
      color: '#fffcf5',
      emissive: initialTheme.lampBulbEmissive,
      emissiveIntensity: initialTheme.lampBulbIntensity,
      roughness: 0.16,
      metalness: 0.08,
    })
  );
  const lampPoolMat = track(
    new THREE.MeshBasicMaterial({
      map: track(createLampPoolTexture()),
      color: initialTheme.lampLightColor,
      transparent: true,
      opacity: initialTheme.lampPoolOpacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  // =========================================================================
  // 1. URBAN GROUND, ASPHALT BOULEVARD, SIDEWALKS & ARRIVAL PLAZA
  // =========================================================================
  const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(420, 420)), terrainMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.04, 15);
  ground.receiveShadow = !isSoftwareGl;
  root.add(ground);

  const road = new THREE.Mesh(track(new THREE.PlaneGeometry(16, 130)), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.0, 80);
  road.receiveShadow = !isSoftwareGl;
  root.add(road);

  const swGeo = track(new THREE.BoxGeometry(4.4, 0.18, 118));
  const swLeft = new THREE.Mesh(swGeo, sidewalkMat);
  swLeft.position.set(-17.6, 0.09, 85);
  swLeft.receiveShadow = !isSoftwareGl;
  const swRight = new THREE.Mesh(swGeo, sidewalkMat);
  swRight.position.set(17.6, 0.09, 85);
  swRight.receiveShadow = !isSoftwareGl;
  root.add(swLeft, swRight);

  // Arrival Granite Plaza in front of BSDblog HQ (z = 12.1..32.1 so it never overlaps lobbyFloor)
  const plazaMat = track(
    new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.42,
      metalness: 0.22,
    })
  );
  const plazaBase = new THREE.Mesh(track(new THREE.BoxGeometry(56, 0.24, 20)), plazaMat);
  plazaBase.position.set(0, 0.12, 22.1);
  plazaBase.receiveShadow = !isSoftwareGl;
  root.add(plazaBase);

  // Architectural guide strips leading up to the entrance threshold
  const guideGeo = track(new THREE.BoxGeometry(0.18, 0.03, 18.4));
  const guideL = new THREE.Mesh(guideGeo, accentEmissiveMat);
  guideL.position.set(-3.2, 0.255, 22.7);
  const guideR = new THREE.Mesh(guideGeo, accentEmissiveMat);
  guideR.position.set(3.2, 0.255, 22.7);
  root.add(guideL, guideR);

  // Streetlights (12 assemblies merged into 3 draw calls total!)
  const poleBaseGeo = new THREE.CylinderGeometry(0.11, 0.16, 7.2, 8);
  const armBaseGeo = new THREE.BoxGeometry(3.6, 0.12, 0.12);
  const lampHousingBaseGeo = new THREE.BoxGeometry(1.16, 0.11, 0.46);
  const lampHeadGeo = track(new THREE.BoxGeometry(1.02, 0.09, 0.36));
  const lampPoolGeo = track(new THREE.PlaneGeometry(11.5, 11.5));
  lampPoolGeo.rotateX(-Math.PI / 2);

  const streetHardwareParts: THREE.BufferGeometry[] = [];
  const headMatrices: THREE.Matrix4[] = [];
  const poolMatrices: THREE.Matrix4[] = [];
  const tmpM = new THREE.Matrix4();
  const tmpObj = new THREE.Object3D();
  const _mPos = new THREE.Vector3();
  const _mQuat = new THREE.Quaternion();
  const _mEuler = new THREE.Euler();
  const _mScale = new THREE.Vector3(1, 1, 1);

  for (let i = 0; i < 6; i++) {
    const zPos = 32 + i * 16;
    for (const side of [-1, 1]) {
      const gx = side * 15.65;
      const gy = 0.18;
      tmpM.makeTranslation(gx, gy + 3.6, zPos);
      streetHardwareParts.push(toMergeable(poleBaseGeo, tmpM));
      tmpM.makeTranslation(gx - side * 1.7, gy + 7.15, zPos);
      streetHardwareParts.push(toMergeable(armBaseGeo, tmpM));
      tmpM.makeTranslation(gx - side * 3.3, gy + 7.1, zPos);
      streetHardwareParts.push(toMergeable(lampHousingBaseGeo, tmpM));

      tmpObj.position.set(gx - side * 3.3, gy + 7.03, zPos);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      headMatrices.push(tmpObj.matrix.clone());

      tmpObj.position.set(gx - side * 3.3, gy - 0.155, zPos);
      tmpObj.updateMatrix();
      poolMatrices.push(tmpObj.matrix.clone());
    }
  }
  poleBaseGeo.dispose();
  armBaseGeo.dispose();
  lampHousingBaseGeo.dispose();

  const mergedStreetHardware = new THREE.Mesh(
    mergeTracked(streetHardwareParts),
    brushedMetalMat
  );
  mergedStreetHardware.castShadow = !isSoftwareGl;
  root.add(mergedStreetHardware);

  const streetLampHeads = new THREE.InstancedMesh(
    lampHeadGeo,
    lampEmissiveMat,
    headMatrices.length
  );
  headMatrices.forEach((m, idx) => streetLampHeads.setMatrixAt(idx, m));
  streetLampHeads.instanceMatrix.needsUpdate = true;
  streetLampHeads.computeBoundingSphere();
  root.add(streetLampHeads);

  const streetLampPools = new THREE.InstancedMesh(
    lampPoolGeo,
    lampPoolMat,
    poolMatrices.length
  );
  poolMatrices.forEach((m, idx) => streetLampPools.setMatrixAt(idx, m));
  streetLampPools.instanceMatrix.needsUpdate = true;
  streetLampPools.computeBoundingSphere();
  root.add(streetLampPools);

  // =========================================================================
  // REALISTIC 3D PARKING ZONE: 20 INSTANCED MULTI-PART CARS & SIGNPOSTS
  // =========================================================================
  const parkingAsphaltMat = track(
    new THREE.MeshStandardMaterial({
      color: '#1f2530',
      roughness: 0.86,
      metalness: 0.06,
    })
  );
  const parkingApronGeo = track(new THREE.PlaneGeometry(7.6, 42));
  const parkingApronL = new THREE.Mesh(parkingApronGeo, parkingAsphaltMat);
  parkingApronL.rotation.x = -Math.PI / 2;
  parkingApronL.position.set(-11.8, 0.006, 52);
  parkingApronL.receiveShadow = !isSoftwareGl;

  const parkingApronR = new THREE.Mesh(parkingApronGeo, parkingAsphaltMat);
  parkingApronR.rotation.x = -Math.PI / 2;
  parkingApronR.position.set(11.8, 0.006, 52);
  parkingApronR.receiveShadow = !isSoftwareGl;
  root.add(parkingApronL, parkingApronR);

  // Concrete wheel stops & crisp painted white stall divider lines (merged to 2 draw calls)
  const stallLineMat = track(
    new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.65,
      metalness: 0.05,
    })
  );
  const wheelStopMat = track(
    new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.75,
      metalness: 0.1,
    })
  );
  const stallLineBaseGeo = new THREE.BoxGeometry(0.11, 0.015, 4.9);
  const stallBorderBaseGeo = new THREE.BoxGeometry(0.14, 0.016, 40.5);
  const wheelStopBaseGeo = new THREE.BoxGeometry(1.75, 0.13, 0.22);

  const stallLineParts: THREE.BufferGeometry[] = [];
  const wheelStopParts: THREE.BufferGeometry[] = [];

  for (const side of [-1, 1]) {
    tmpObj.position.set(side * 15.1, 0.012, 51.8);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    stallLineParts.push(toMergeable(stallBorderBaseGeo, tmpObj.matrix));

    const bayAngle = -side * Math.PI * 0.34;
    for (let i = 0; i <= 10; i++) {
      const zLine = 33.2 + i * 3.6;
      tmpObj.position.set(side * 11.4, 0.012, zLine);
      tmpObj.rotation.set(0, bayAngle, 0);
      tmpObj.updateMatrix();
      stallLineParts.push(toMergeable(stallLineBaseGeo, tmpObj.matrix));
    }
  }
  stallLineBaseGeo.dispose();
  stallBorderBaseGeo.dispose();

  const mergedStallLines = new THREE.Mesh(mergeTracked(stallLineParts), stallLineMat);
  root.add(mergedStallLines);

  // Realistic 3D "PARKING" Signposts (4 signs)
  const parkingSignMatL = track(
    new THREE.MeshBasicMaterial({
      map: track(
        createParkingSignTexture(initialTheme.uiAccent, 'LEFT ZONE · P1–P10', maxAnisotropy)
      ),
    })
  );
  const parkingSignMatR = track(
    new THREE.MeshBasicMaterial({
      map: track(
        createParkingSignTexture(initialTheme.uiAccent, 'RIGHT ZONE · P1–P10', maxAnisotropy)
      ),
    })
  );

  const signPostPoleGeo = track(new THREE.CylinderGeometry(0.085, 0.11, 4.1, 10));
  const signBaseFlangeGeo = track(new THREE.CylinderGeometry(0.28, 0.32, 0.14, 12));
  const signBoxFrameGeo = track(new THREE.BoxGeometry(1.64, 2.04, 0.14));
  const signFaceGeo = track(new THREE.PlaneGeometry(1.5, 1.9));
  const signHoodGeo = track(new THREE.BoxGeometry(1.7, 0.1, 0.36));
  const signHoodLampGeo = track(new THREE.BoxGeometry(1.36, 0.05, 0.08));

  const parkingSignPositions: Array<{ side: -1 | 1; z: number }> = [
    { side: -1, z: 71.2 },
    { side: 1, z: 71.2 },
    { side: -1, z: 40.0 },
    { side: 1, z: 40.0 },
  ];
  const signPosts: THREE.Mesh[] = [];

  parkingSignPositions.forEach(({ side, z }) => {
    const signGroup = new THREE.Group();
    signGroup.position.set(side * 15.1, 0.18, z);
    const mat = side < 0 ? parkingSignMatL : parkingSignMatR;

    const baseFlange = new THREE.Mesh(signBaseFlangeGeo, brushedMetalMat);
    baseFlange.position.y = 0.07;

    const pole = new THREE.Mesh(signPostPoleGeo, brushedMetalMat);
    pole.position.y = 2.05;
    pole.castShadow = !isSoftwareGl;
    signPosts.push(pole);

    const boardWrap = new THREE.Group();
    boardWrap.position.y = 3.35;
    boardWrap.rotation.y = -side * 0.24;

    const housing = new THREE.Mesh(signBoxFrameGeo, brushedMetalMat);
    const faceFront = new THREE.Mesh(signFaceGeo, mat);
    faceFront.position.z = 0.075;
    const faceBack = new THREE.Mesh(signFaceGeo, mat);
    faceBack.position.z = -0.075;
    faceBack.rotation.y = Math.PI;

    const hood = new THREE.Mesh(signHoodGeo, brushedMetalMat);
    hood.position.set(0, 1.06, 0);
    const hoodLedF = new THREE.Mesh(signHoodLampGeo, lampEmissiveMat);
    hoodLedF.position.set(0, 1.01, 0.13);
    const hoodLedB = new THREE.Mesh(signHoodLampGeo, lampEmissiveMat);
    hoodLedB.position.set(0, 1.01, -0.13);

    boardWrap.add(housing, faceFront, faceBack, hood, hoodLedF, hoodLedB);
    signGroup.add(baseFlange, pole, boardWrap);
    root.add(signGroup);
  });

  // Shared Multi-Part Realistic 3D Car Geometries (Sport, MPV, Sedan, SUV) merged & instanced
  type CarKind = 'sport' | 'mpv' | 'sedan' | 'suv';

  function createExtrudedCarHull(
    pts: Array<[number, number]>,
    width: number,
    bevel = 0.065
  ): THREE.ExtrudeGeometry {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      shape.lineTo(pts[i][0], pts[i][1]);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: width,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: bevel,
      bevelThickness: bevel,
    });
    geo.translate(0, 0, -width / 2);
    geo.rotateY(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }

  const sedanBodyGeo = createExtrudedCarHull(
    [
      [-2.04, 0.28],
      [-2.1, 0.72],
      [-1.96, 0.96],
      [-1.36, 0.99],
      [0.95, 0.99],
      [1.92, 0.85],
      [2.1, 0.64],
      [2.05, 0.26],
    ],
    1.68,
    0.065
  );
  const sedanGlassGeo = track(
    createExtrudedCarHull(
      [
        [-1.4, 0.96],
        [-0.78, 1.37],
        [0.24, 1.39],
        [0.96, 0.96],
      ],
      1.44,
      0.035
    )
  );

  const suvBodyGeo = createExtrudedCarHull(
    [
      [-2.05, 0.32],
      [-2.1, 0.88],
      [-1.98, 1.08],
      [1.02, 1.09],
      [1.96, 0.98],
      [2.12, 0.72],
      [2.07, 0.3],
    ],
    1.74,
    0.07
  );
  const suvGlassGeo = track(
    createExtrudedCarHull(
      [
        [-1.88, 1.06],
        [-1.54, 1.56],
        [0.32, 1.58],
        [1.02, 1.06],
      ],
      1.5,
      0.035
    )
  );

  // SPORT COUPE
  const sportBodyGeo = createExtrudedCarHull(
    [
      [-2.1, 0.24],
      [-2.16, 0.68],
      [-2.02, 0.91],
      [-1.25, 0.93],
      [0.96, 0.88],
      [1.98, 0.7],
      [2.18, 0.46],
      [2.12, 0.2],
    ],
    1.74,
    0.055
  );
  const sportGlassGeo = track(
    createExtrudedCarHull(
      [
        [-1.45, 0.89],
        [-0.58, 1.24],
        [0.2, 1.25],
        [0.92, 0.86],
      ],
      1.4,
      0.03
    )
  );

  // MPV (7-Seater Multi-Purpose Van)
  const mpvBodyGeo = createExtrudedCarHull(
    [
      [-2.1, 0.28],
      [-2.14, 0.88],
      [-2.05, 1.06],
      [1.26, 1.07],
      [1.98, 0.96],
      [2.14, 0.68],
      [2.08, 0.27],
    ],
    1.76,
    0.068
  );
  const mpvGlassGeo = track(
    createExtrudedCarHull(
      [
        [-2.02, 1.04],
        [-1.84, 1.69],
        [0.48, 1.71],
        [1.24, 1.04],
      ],
      1.54,
      0.034
    )
  );

  const sedanRoofCapGeo = new THREE.BoxGeometry(1.42, 0.07, 1.04);
  const suvRoofCapGeo = new THREE.BoxGeometry(1.48, 0.08, 1.84);
  const sportRoofCapGeo = new THREE.BoxGeometry(1.36, 0.06, 0.82);
  const mpvRoofCapGeo = new THREE.BoxGeometry(1.52, 0.08, 2.34);

  const sportSplitterGeo = new THREE.BoxGeometry(1.78, 0.06, 0.34);
  const sportWingBladeGeo = new THREE.BoxGeometry(1.68, 0.06, 0.26);
  const sportWingPillarGeo = new THREE.BoxGeometry(0.06, 0.24, 0.14);
  const exhaustGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.16, 8);
  exhaustGeo.rotateX(Math.PI / 2);

  const mpvRoofRailGeo = new THREE.BoxGeometry(0.06, 0.07, 2.08);
  const mpvSpoilerGeo = new THREE.BoxGeometry(1.54, 0.08, 0.22);
  const mpvTallGrilleGeo = new THREE.BoxGeometry(1.26, 0.38, 0.09);

  const underbodyGeo = new THREE.BoxGeometry(1.62, 0.16, 3.65);
  const tireGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.25, 14);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.26, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.27, 8);
  hubGeo.rotateZ(Math.PI / 2);

  const grilleGeo = new THREE.BoxGeometry(1.16, 0.24, 0.08);
  const headlampGeo = new THREE.BoxGeometry(0.32, 0.12, 0.08);
  const taillightGeo = new THREE.BoxGeometry(0.38, 0.1, 0.08);
  const taillightBarGeo = new THREE.BoxGeometry(1.46, 0.06, 0.07);
  const plateGeo = new THREE.BoxGeometry(0.46, 0.13, 0.03);
  const mirrorGeo = new THREE.BoxGeometry(0.18, 0.1, 0.14);
  const carShadowGeo = track(new THREE.PlaneGeometry(2.3, 4.7));
  carShadowGeo.rotateX(-Math.PI / 2);

  // Merge car parts per CarKind so all 20 multi-part cars render in ~24 draw calls instead of ~480!
  const carPaintGeos: Record<CarKind, THREE.BufferGeometry> = {} as Record<
    CarKind,
    THREE.BufferGeometry
  >;
  const carGlassGeos: Record<CarKind, THREE.BufferGeometry> = {
    sport: sportGlassGeo,
    mpv: mpvGlassGeo,
    sedan: sedanGlassGeo,
    suv: suvGlassGeo,
  };
  const carTrimGeos: Record<CarKind, THREE.BufferGeometry> = {} as Record<
    CarKind,
    THREE.BufferGeometry
  >;
  const carRimGeos: Record<CarKind, THREE.BufferGeometry> = {} as Record<
    CarKind,
    THREE.BufferGeometry
  >;
  const carTireGeos: Record<CarKind, THREE.BufferGeometry> = {} as Record<
    CarKind,
    THREE.BufferGeometry
  >;
  const carHeadlightGeos: Record<CarKind, THREE.BufferGeometry> = {} as Record<
    CarKind,
    THREE.BufferGeometry
  >;
  const carTaillightGeos: Record<CarKind, THREE.BufferGeometry> = {} as Record<
    CarKind,
    THREE.BufferGeometry
  >;
  const carPlateGeos: Record<CarKind, THREE.BufferGeometry> = {} as Record<
    CarKind,
    THREE.BufferGeometry
  >;

  (['sport', 'mpv', 'sedan', 'suv'] as CarKind[]).forEach((kind) => {
    const rawBody =
      kind === 'sport'
        ? sportBodyGeo
        : kind === 'mpv'
        ? mpvBodyGeo
        : kind === 'suv'
        ? suvBodyGeo
        : sedanBodyGeo;
    const rawRoof =
      kind === 'sport'
        ? sportRoofCapGeo
        : kind === 'mpv'
        ? mpvRoofCapGeo
        : kind === 'suv'
        ? suvRoofCapGeo
        : sedanRoofCapGeo;
    const roofPos: [number, number, number] =
      kind === 'sport'
        ? [0, 1.26, -0.19]
        : kind === 'mpv'
        ? [0, 1.72, -0.68]
        : kind === 'suv'
        ? [0, 1.59, -0.62]
        : [0, 1.4, -0.26];
    const mirrorY =
      kind === 'sport' ? 0.92 : kind === 'mpv' ? 1.14 : kind === 'suv' ? 1.12 : 1.02;

    const paintParts: THREE.BufferGeometry[] = [
      toMergeable(rawBody),
      toMergeable(rawRoof, tmpM.makeTranslation(...roofPos)),
      toMergeable(mirrorGeo, tmpM.makeTranslation(-0.98, mirrorY, 0.62)),
      toMergeable(mirrorGeo, tmpM.makeTranslation(0.98, mirrorY, 0.62)),
    ];
    if (kind === 'mpv') {
      paintParts.push(
        toMergeable(mpvSpoilerGeo, tmpM.makeTranslation(0, 1.7, -1.92))
      );
    }
    carPaintGeos[kind] = mergeTracked(paintParts);

    const trackX = kind === 'sport' || kind === 'mpv' ? 0.89 : 0.86;
    const wheelY = kind === 'sport' ? 0.31 : 0.33;
    const wheelOffsets: Array<[number, number]> = [
      [-trackX, 1.28],
      [trackX, 1.28],
      [-trackX, -1.26],
      [trackX, -1.26],
    ];

    const frontY =
      kind === 'sport' ? 0.44 : kind === 'mpv' ? 0.64 : kind === 'suv' ? 0.62 : 0.56;
    const frontZ = kind === 'sport' ? 2.2 : 2.13;
    const rearY =
      kind === 'sport' ? 0.72 : kind === 'mpv' ? 0.94 : kind === 'suv' ? 0.86 : 0.78;
    const rearZ = kind === 'sport' ? -2.18 : -2.12;

    const trimParts: THREE.BufferGeometry[] = [
      toMergeable(
        underbodyGeo,
        tmpM.makeTranslation(0, kind === 'sport' ? 0.23 : 0.28, 0.02)
      ),
      toMergeable(
        kind === 'mpv' ? mpvTallGrilleGeo : grilleGeo,
        tmpM.makeTranslation(0, frontY, frontZ)
      ),
    ];
    const tireParts: THREE.BufferGeometry[] = [];
    const rimParts: THREE.BufferGeometry[] = [];

    wheelOffsets.forEach(([wx, wz]) => {
      const m = tmpM.makeTranslation(wx, wheelY, wz);
      tireParts.push(toMergeable(tireGeo, m));
      rimParts.push(toMergeable(rimGeo, m));
      trimParts.push(toMergeable(hubGeo, m));
    });

    if (kind === 'sport') {
      trimParts.push(
        toMergeable(sportSplitterGeo, tmpM.makeTranslation(0, 0.22, 2.08)),
        toMergeable(sportWingBladeGeo, tmpM.makeTranslation(0, 1.13, -1.96))
      );
      rimParts.push(
        toMergeable(sportWingPillarGeo, tmpM.makeTranslation(-0.52, 0.99, -1.94)),
        toMergeable(sportWingPillarGeo, tmpM.makeTranslation(0.52, 0.99, -1.94))
      );
      [-0.52, -0.38, 0.38, 0.52].forEach((ex) => {
        rimParts.push(toMergeable(exhaustGeo, tmpM.makeTranslation(ex, 0.29, -2.14)));
      });
    } else if (kind === 'mpv') {
      rimParts.push(
        toMergeable(mpvRoofRailGeo, tmpM.makeTranslation(-0.68, 1.78, -0.72)),
        toMergeable(mpvRoofRailGeo, tmpM.makeTranslation(0.68, 1.78, -0.72))
      );
    }

    carTrimGeos[kind] = mergeTracked(trimParts);
    carTireGeos[kind] = mergeTracked(tireParts);
    carRimGeos[kind] = mergeTracked(rimParts);

    const hlY = frontY + (kind === 'mpv' ? 0.2 : 0.14);
    carHeadlightGeos[kind] = mergeTracked([
      toMergeable(headlampGeo, tmpM.makeTranslation(-0.62, hlY, frontZ - 0.02)),
      toMergeable(headlampGeo, tmpM.makeTranslation(0.62, hlY, frontZ - 0.02)),
    ]);

    carTaillightGeos[kind] = mergeTracked([
      toMergeable(taillightGeo, tmpM.makeTranslation(-0.64, rearY, rearZ)),
      toMergeable(taillightGeo, tmpM.makeTranslation(0.64, rearY, rearZ)),
      toMergeable(taillightBarGeo, tmpM.makeTranslation(0, rearY + 0.02, rearZ + 0.01)),
    ]);

    carPlateGeos[kind] = mergeTracked([
      toMergeable(plateGeo, tmpM.makeTranslation(0, frontY - 0.16, frontZ + 0.02)),
      toMergeable(plateGeo, tmpM.makeTranslation(0, rearY - 0.24, rearZ - 0.02)),
    ]);
  });

  // Dispose temporary car raw geometries
  [
    sedanBodyGeo,
    suvBodyGeo,
    sportBodyGeo,
    mpvBodyGeo,
    sedanRoofCapGeo,
    suvRoofCapGeo,
    sportRoofCapGeo,
    mpvRoofCapGeo,
    sportSplitterGeo,
    sportWingBladeGeo,
    sportWingPillarGeo,
    exhaustGeo,
    mpvRoofRailGeo,
    mpvSpoilerGeo,
    mpvTallGrilleGeo,
    underbodyGeo,
    tireGeo,
    rimGeo,
    hubGeo,
    grilleGeo,
    headlampGeo,
    taillightGeo,
    taillightBarGeo,
    plateGeo,
    mirrorGeo,
  ].forEach((g) => g.dispose());

  // Lightweight Standard PBR materials for cars (zero clearcoat dual-lobe shader overhead)
  const tireMat = track(
    new THREE.MeshStandardMaterial({ color: '#14171d', roughness: 0.88, metalness: 0.05 })
  );
  const rimMat = track(
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.24, metalness: 0.88 })
  );
  const sportRimMat = track(
    new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.24, metalness: 0.86 })
  );
  const grilleMat = track(
    new THREE.MeshStandardMaterial({ color: '#0f131b', roughness: 0.55, metalness: 0.45 })
  );
  const carGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: '#0e192e',
      roughness: 0.16,
      metalness: 0.28,
      envMapIntensity: 1.15,
    })
  );
  const headlightMat = track(
    new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: '#e0f2fe',
      emissiveIntensity: initialTheme.dark ? 1.2 : initialTheme.id === 'sakura' ? 0.85 : 0.45,
      roughness: 0.12,
    })
  );
  const taillightMat = track(
    new THREE.MeshStandardMaterial({
      color: '#dc2626',
      emissive: '#ef4444',
      emissiveIntensity: initialTheme.dark ? 0.95 : initialTheme.id === 'sakura' ? 0.72 : 0.4,
      roughness: 0.2,
    })
  );
  const plateMat = track(
    new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.45 })
  );
  const carShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: track(createCarShadowTexture()),
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    })
  );

  const carPaintPalette = [
    '#f1f5f9', // Pearl White
    '#dc2626', // Sport Crimson Red
    '#1d4ed8', // Sapphire Blue
    '#1e293b', // Slate Metallic
    '#eab308', // Racing Amber
    '#94a3b8', // Titanium Silver
    '#0f172a', // Obsidian Black
    '#0f766e', // Emerald Teal
    '#ea580c', // Burnt Copper
    '#334155', // Gunmetal
  ];
  const carPaintInstancedMat = track(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      metalness: 0.62,
      roughness: 0.24,
      envMapIntensity: 1.2,
    })
  );

  // Place 10 parked cars Left + 10 parked cars Right (20 total: Sport, MPV, Sedan, SUV)
  const CAR_KINDS: CarKind[] = ['sport', 'mpv', 'sedan', 'suv'];
  const carsByKind: Record<CarKind, Array<{ matrix: THREE.Matrix4; color: THREE.Color }>> = {
    sport: [],
    mpv: [],
    sedan: [],
    suv: [],
  };
  const allShadowMatrices: THREE.Matrix4[] = [];

  for (let i = 0; i < 10; i++) {
    const zBay = 35.0 + i * 3.6;
    for (const side of [-1, 1] as const) {
      const bayAngle = -side * Math.PI * 0.34;
      tmpObj.position.set(side * 13.0, 0.065, zBay - 0.84);
      tmpObj.rotation.set(0, bayAngle, 0);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      wheelStopParts.push(toMergeable(wheelStopBaseGeo, tmpObj.matrix));

      const carIdx = i * 2 + (side > 0 ? 1 : 0);
      const carKind = CAR_KINDS[(i + (side > 0 ? 2 : 0)) % CAR_KINDS.length];
      const yawJitter = (((carIdx * 17) % 7) - 3) * 0.012;
      const posJitter = (((carIdx * 11) % 5) - 2) * 0.03;

      tmpObj.position.set(side * 11.45 + posJitter * side, 0.008, zBay);
      tmpObj.rotation.set(0, bayAngle + yawJitter, 0);
      tmpObj.updateMatrix();
      const carMat = tmpObj.matrix.clone();

      carsByKind[carKind].push({
        matrix: carMat,
        color: new THREE.Color(carPaintPalette[carIdx % carPaintPalette.length]),
      });

      tmpObj.position.set(side * 11.45 + posJitter * side, 0.023, zBay);
      tmpObj.updateMatrix();
      allShadowMatrices.push(tmpObj.matrix.clone());
    }
  }
  wheelStopBaseGeo.dispose();

  const mergedWheelStops = new THREE.Mesh(mergeTracked(wheelStopParts), wheelStopMat);
  root.add(mergedWheelStops);

  const carShadowInst = new THREE.InstancedMesh(
    carShadowGeo,
    carShadowMat,
    allShadowMatrices.length
  );
  allShadowMatrices.forEach((m, idx) => carShadowInst.setMatrixAt(idx, m));
  carShadowInst.instanceMatrix.needsUpdate = true;
  carShadowInst.computeBoundingSphere();
  root.add(carShadowInst);

  const carBodyInstancedMeshes: THREE.InstancedMesh[] = [];
  CAR_KINDS.forEach((kind) => {
    const list = carsByKind[kind];
    if (list.length === 0) return;

    const bodyInst = new THREE.InstancedMesh(
      carPaintGeos[kind],
      carPaintInstancedMat,
      list.length
    );
    bodyInst.castShadow = !isSoftwareGl;
    bodyInst.receiveShadow = !isSoftwareGl;

    const glassInst = new THREE.InstancedMesh(
      carGlassGeos[kind],
      carGlassMat,
      list.length
    );
    const trimInst = new THREE.InstancedMesh(
      carTrimGeos[kind],
      grilleMat,
      list.length
    );
    const rimInst = new THREE.InstancedMesh(
      carRimGeos[kind],
      kind === 'sport' ? sportRimMat : rimMat,
      list.length
    );
    const tireInst = new THREE.InstancedMesh(
      carTireGeos[kind],
      tireMat,
      list.length
    );
    const hlInst = new THREE.InstancedMesh(
      carHeadlightGeos[kind],
      headlightMat,
      list.length
    );
    const tlInst = new THREE.InstancedMesh(
      carTaillightGeos[kind],
      taillightMat,
      list.length
    );
    const plateInst = new THREE.InstancedMesh(
      carPlateGeos[kind],
      plateMat,
      list.length
    );

    list.forEach((item, idx) => {
      bodyInst.setMatrixAt(idx, item.matrix);
      bodyInst.setColorAt(idx, item.color);
      glassInst.setMatrixAt(idx, item.matrix);
      trimInst.setMatrixAt(idx, item.matrix);
      rimInst.setMatrixAt(idx, item.matrix);
      tireInst.setMatrixAt(idx, item.matrix);
      hlInst.setMatrixAt(idx, item.matrix);
      tlInst.setMatrixAt(idx, item.matrix);
      plateInst.setMatrixAt(idx, item.matrix);
    });
    bodyInst.instanceMatrix.needsUpdate = true;
    if (bodyInst.instanceColor) bodyInst.instanceColor.needsUpdate = true;
    [bodyInst, glassInst, trimInst, rimInst, tireInst, hlInst, tlInst, plateInst].forEach(
      (inst) => {
        inst.instanceMatrix.needsUpdate = true;
        inst.computeBoundingSphere();
        root.add(inst);
      }
    );
    carBodyInstancedMeshes.push(bodyInst);
  });

  // Surrounding BSD Urban Skyline Towers (10 towers merged into 4 draw calls!)
  const windowTex = track(createCurtainWallTexture(maxAnisotropy));
  const cityTowerMat = track(
    new THREE.MeshStandardMaterial({
      color: initialTheme.dark ? '#1e293b' : '#9aa8bc',
      map: windowTex,
      emissive: '#475569',
      emissiveMap: windowTex,
      emissiveIntensity: initialTheme.dark ? 0.16 : 0.04,
      roughness: 0.45,
      metalness: 0.45,
    })
  );

  const citySpecs: Array<[number, number, number, number, number]> = [
    [-28, 38, 12, 26, 14],
    [-34, 62, 16, 34, 16],
    [-26, 86, 11, 22, 14],
    [-38, 108, 15, 29, 15],
    [28, 36, 13, 28, 14],
    [35, 64, 16, 36, 16],
    [27, 88, 12, 24, 13],
    [36, 112, 14, 31, 14],
    [-46, 14, 18, 42, 18],
    [46, 14, 18, 38, 18],
  ];

  const towerBodyParts: THREE.BufferGeometry[] = [];
  const towerCrownParts: THREE.BufferGeometry[] = [];
  const towerStripEvenParts: THREE.BufferGeometry[] = [];
  const towerStripOddParts: THREE.BufferGeometry[] = [];

  citySpecs.forEach(([x, z, w, h, d], idx) => {
    const rawBody = new THREE.BoxGeometry(w, h, d);
    towerBodyParts.push(toMergeable(rawBody, tmpM.makeTranslation(x, h / 2, z)));
    rawBody.dispose();

    const rawCrown = new THREE.BoxGeometry(w * 0.84, 1.4, d * 0.84);
    towerCrownParts.push(toMergeable(rawCrown, tmpM.makeTranslation(x, h + 0.7, z)));
    rawCrown.dispose();

    const rawStrip = new THREE.BoxGeometry(w * 0.86, 0.28, d * 0.86);
    const stripMerged = toMergeable(rawStrip, tmpM.makeTranslation(x, h + 0.15, z));
    rawStrip.dispose();
    if (idx % 2 === 0) towerStripEvenParts.push(stripMerged);
    else towerStripOddParts.push(stripMerged);
  });

  const mergedCityBodies = new THREE.Mesh(mergeTracked(towerBodyParts), cityTowerMat);
  mergedCityBodies.castShadow = !isSoftwareGl;
  mergedCityBodies.receiveShadow = !isSoftwareGl;
  const mergedCityCrowns = new THREE.Mesh(
    mergeTracked(towerCrownParts),
    brushedMetalMat
  );
  const mergedCityStripEven = new THREE.Mesh(
    mergeTracked(towerStripEvenParts),
    accentEmissiveMat
  );
  const mergedCityStripOdd = new THREE.Mesh(
    mergeTracked(towerStripOddParts),
    secondaryEmissiveMat
  );
  root.add(mergedCityBodies, mergedCityCrowns, mergedCityStripEven, mergedCityStripOdd);

  // =========================================================================
  // 2. MONUMENTAL BSDblog HEADQUARTERS & ENTRANCE (z = 12 to z = -44)
  // =========================================================================
  const hqGroup = new THREE.Group();
  const gypsumDetailParts: THREE.BufferGeometry[] = [];
  const themeTrimParts: THREE.BufferGeometry[] = [];
  const themeTrimSecParts: THREE.BufferGeometry[] = [];
  const skylightCoveLampParts: THREE.BufferGeometry[] = [];

  const frontWingGeo = track(new THREE.BoxGeometry(24, 24, 2.2));
  const frontWingL = new THREE.Mesh(frontWingGeo, facadeConcreteMat);
  frontWingL.position.set(-16.5, 12, 12);
  frontWingL.castShadow = !isSoftwareGl;
  frontWingL.receiveShadow = !isSoftwareGl;

  const frontWingR = new THREE.Mesh(frontWingGeo, facadeConcreteMat);
  frontWingR.position.set(16.5, 12, 12);
  frontWingR.castShadow = !isSoftwareGl;
  frontWingR.receiveShadow = !isSoftwareGl;

  // Close both 5.5m front-corner indoor wall gaps flush against sideWallL/sideWallR (x = ±34)
  const frontCornerWallGeo = track(new THREE.BoxGeometry(6.25, 24, 2.2));
  const frontCornerWallL = new THREE.Mesh(frontCornerWallGeo, facadeConcreteMat);
  frontCornerWallL.position.set(-31.625, 12, 12);
  frontCornerWallL.castShadow = !isSoftwareGl;
  frontCornerWallL.receiveShadow = !isSoftwareGl;

  const frontCornerWallR = new THREE.Mesh(frontCornerWallGeo, facadeConcreteMat);
  frontCornerWallR.position.set(31.625, 12, 12);
  frontCornerWallR.castShadow = !isSoftwareGl;
  frontCornerWallR.receiveShadow = !isSoftwareGl;

  const upperBridge = new THREE.Mesh(
    track(new THREE.BoxGeometry(11, 15.98, 2.4)),
    facadeConcreteMat
  );
  upperBridge.position.set(0, 16.01, 12);
  upperBridge.castShadow = !isSoftwareGl;

  // Front glass curtain wall panels including closed corner bays (single-sided non-flicker renderOrder 1)
  const facadeGlassL = new THREE.Mesh(
    track(new THREE.PlaneGeometry(21, 19)),
    glassCurtainMat
  );
  facadeGlassL.position.set(-16.5, 12.5, 13.22);
  facadeGlassL.renderOrder = 1;
  const facadeGlassR = new THREE.Mesh(
    track(new THREE.PlaneGeometry(21, 19)),
    glassCurtainMat
  );
  facadeGlassR.position.set(16.5, 12.5, 13.22);
  facadeGlassR.renderOrder = 1;

  const facadeCornerGlassGeo = track(new THREE.PlaneGeometry(4.2, 19));
  const facadeCornerGlassL = new THREE.Mesh(facadeCornerGlassGeo, glassCurtainMat);
  facadeCornerGlassL.position.set(-31.1, 12.5, 13.22);
  facadeCornerGlassL.renderOrder = 1;
  const facadeCornerGlassR = new THREE.Mesh(facadeCornerGlassGeo, glassCurtainMat);
  facadeCornerGlassR.position.set(31.1, 12.5, 13.22);
  facadeCornerGlassR.renderOrder = 1;

  // Architectural vertical metallic fins merged into 1 draw call
  const finBaseGeo = new THREE.BoxGeometry(0.45, 24.6, 1.4);
  const finParts: THREE.BufferGeometry[] = [];
  [-33.6, -27, -20, -13, -6, 6, 13, 20, 27, 33.6].forEach((fx) => {
    finParts.push(toMergeable(finBaseGeo, tmpM.makeTranslation(fx, 12.3, 13.2)));
  });
  finBaseGeo.dispose();
  hqGroup.add(new THREE.Mesh(mergeTracked(finParts), brushedMetalMat));

  // Roof crown + realistic architectural skylight glass bays over side roof openings
  const roofCrown = new THREE.Mesh(
    track(new THREE.BoxGeometry(58, 1.8, 56)),
    brushedMetalMat
  );
  roofCrown.position.set(0, 24.92, -15);
  const roofBeacon = new THREE.Mesh(
    track(new THREE.BoxGeometry(58.4, 0.38, 1.2)),
    accentEmissiveMat
  );
  roofBeacon.position.set(0, 24.4, 13.15);

  const roofGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: initialTheme.buildingGlass,
      metalness: 0.22,
      roughness: 0.14,
      transparent: true,
      opacity: isSoftwareGl ? 0.48 : 0.38,
      envMapIntensity: 1.2,
      side: THREE.FrontSide,
      depthWrite: false,
    })
  );

  // Aesthetic Curved Wall-Corner Vaulted Skylights ("skylight melengkung pada bagian sudut dinding")
  // Parametric closed thin curved glass arch spanning from vertical side wall cap (|x|=34.0, y=21.20)
  // smoothly along an elliptical quarter-arch up to roofCrown edge (|x|=29.0, y=24.92)
  function createCurvedSkylightGlassGeo(sideSign: -1 | 1): THREE.BufferGeometry {
    const segU = 14;
    const segV = 24;
    const zMinLocal = -26.55; // world z = -42.15
    const zMaxLocal = 26.45;  // world z = +10.85
    const halfThick = 0.04;
    const centerWorldX = sideSign * 31.35;
    const centerWorldY = 24.16;

    const evalPoint = (u: number, v: number, target: THREE.Vector3) => {
      const t = u * (Math.PI * 0.5);
      const wx = sideSign * (29.0 + 5.0 * Math.cos(t));
      const wy = 21.2 + 3.72 * Math.sin(t);
      const wz = zMinLocal + (zMaxLocal - zMinLocal) * v;
      target.set(wx - centerWorldX, wy - centerWorldY, wz);
    };

    const evalNormal = (u: number, v: number, target: THREE.Vector3) => {
      const t = u * (Math.PI * 0.5);
      // Tangent du: dx/dt = -sideSign * 5.0 * sin(t), dy/dt = 3.72 * cos(t)
      const dx = -sideSign * 5.0 * Math.sin(t);
      const dy = 3.72 * Math.cos(t);
      // Rotate 90 deg outward/upward in XY plane
      target.set(sideSign > 0 ? dy : -dy, sideSign > 0 ? -dx : dx, 0);
      if (target.y < 0) target.negate();
      target.normalize();
      void v;
    };

    const cols = segU + 1;
    const rows = segV + 1;
    const surfCount = cols * rows;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const pTmp = new THREE.Vector3();
    const nTmp = new THREE.Vector3();

    // Top layer (0 .. surfCount - 1) and Bottom layer (surfCount .. 2*surfCount - 1)
    for (let layer = 0; layer < 2; layer++) {
      const sign = layer === 0 ? 1 : -1;
      for (let j = 0; j < rows; j++) {
        const v = j / segV;
        for (let i = 0; i < cols; i++) {
          const u = i / segU;
          evalPoint(u, v, pTmp);
          evalNormal(u, v, nTmp);
          positions.push(
            pTmp.x + nTmp.x * halfThick * sign,
            pTmp.y + nTmp.y * halfThick * sign,
            pTmp.z
          );
          uvs.push(u, v * 10);
        }
      }
    }

    const pushTri = (a: number, b: number, c: number, wantUp: boolean) => {
      const ax = positions[a * 3], ay = positions[a * 3 + 1], az = positions[a * 3 + 2];
      const bx = positions[b * 3], by = positions[b * 3 + 1], bz = positions[b * 3 + 2];
      const cx = positions[c * 3], cy = positions[c * 3 + 1], cz = positions[c * 3 + 2];
      const ux = bx - ax, uy = by - ay, uz = bz - az;
      const vx = cx - ax, vy = cy - ay, vz = cz - az;
      const ny = uz * vx - ux * vz;
      if ((ny >= 0) === wantUp) indices.push(a, b, c);
      else indices.push(a, c, b);
    };

    for (let j = 0; j < segV; j++) {
      for (let i = 0; i < segU; i++) {
        const a = j * cols + i;
        const b = a + 1;
        const c = a + cols;
        const d = c + 1;
        pushTri(a, b, d, true);
        pushTri(a, d, c, true);

        const ba = surfCount + a;
        const bb = surfCount + b;
        const bc = surfCount + c;
        const bd = surfCount + d;
        pushTri(ba, bb, bd, false);
        pushTri(ba, bd, bc, false);
      }
    }

    // Stitch closed edge skirts so FrontSide renders cleanly without open edges
    const pushQuad = (a: number, b: number, c: number, d: number) => {
      indices.push(a, b, c, a, c, d);
    };
    for (let j = 0; j < segV; j++) {
      const t0 = j * cols;
      const t1 = (j + 1) * cols;
      pushQuad(t0, t1, surfCount + t1, surfCount + t0);
      const r0 = j * cols + segU;
      const r1 = (j + 1) * cols + segU;
      pushQuad(r0, surfCount + r0, surfCount + r1, r1);
    }
    for (let i = 0; i < segU; i++) {
      pushQuad(i, surfCount + i, surfCount + i + 1, i + 1);
      const s0 = segV * cols + i;
      const s1 = s0 + 1;
      pushQuad(s0, s1, surfCount + s1, surfCount + s0);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return track(geo);
  }

  const skylightGlassL = new THREE.Mesh(createCurvedSkylightGlassGeo(-1), roofGlassMat);
  skylightGlassL.position.set(-31.35, 24.16, -15.6);
  skylightGlassL.renderOrder = 1;
  const skylightGlassR = new THREE.Mesh(createCurvedSkylightGlassGeo(1), roofGlassMat);
  skylightGlassR.position.set(31.35, 24.16, -15.6);
  skylightGlassR.renderOrder = 1;

  // Curved skylight structural arch mullions + longitudinal curved purlins + gypsum & theme-colored corner cornice arches
  const skylightFrameParts: THREE.BufferGeometry[] = [];
  const archSpanCurvePts = (sideSign: -1 | 1, zWorld: number, radiusOffset = 0) => {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 12; k++) {
      const t = (k / 12) * (Math.PI * 0.5);
      const wx = sideSign * (29.0 + (5.0 + radiusOffset) * Math.cos(t));
      const wy = 21.2 + (3.72 + radiusOffset) * Math.sin(t);
      pts.push(new THREE.Vector3(wx, wy, zWorld));
    }
    return new THREE.CatmullRomCurve3(pts);
  };

  for (const sideSign of [-1, 1] as const) {
    // 11 transverse curved steel arch ribs supporting the skylight vault
    const ribZStations = [-42.1, -37.0, -31.8, -26.5, -21.2, -15.6, -10.0, -4.5, 1.0, 6.2, 10.8];
    ribZStations.forEach((rz, rIdx) => {
      const isEnd = rIdx === 0 || rIdx === ribZStations.length - 1;
      const curve = archSpanCurvePts(sideSign, rz, isEnd ? -0.14 : -0.06);
      const ribTube = new THREE.TubeGeometry(curve, 14, isEnd ? 0.13 : 0.085, 6, false);
      skylightFrameParts.push(toMergeable(ribTube));
      ribTube.dispose();

      // Inner curved gypsum corner-rib collar + theme-colored inner curved edge trim at wall corners & partition junctions
      if (isEnd || rz === -26.5 || rz === 1.0) {
        const gypCurve = archSpanCurvePts(sideSign, rz, -0.26);
        const gypTube = new THREE.TubeGeometry(gypCurve, 14, isEnd ? 0.16 : 0.11, 6, false);
        gypsumDetailParts.push(toMergeable(gypTube));
        gypTube.dispose();

        const trimCurve = archSpanCurvePts(sideSign, rz + (rz < -40 ? 0.14 : rz > 9 ? -0.14 : 0), -0.34);
        const trimTube = new THREE.TubeGeometry(trimCurve, 14, 0.055, 6, false);
        themeTrimParts.push(toMergeable(trimTube));
        trimTube.dispose();
      }
    });

    // Longitudinal skylight purlin rails curving smoothly along the vault height
    const purlinAngles = [0.06, 0.52, 1.02, 1.48];
    const purlinGeo = new THREE.BoxGeometry(0.16, 0.16, 53.0);
    purlinAngles.forEach((t, pIdx) => {
      const wx = sideSign * (29.0 + 4.94 * Math.cos(t));
      const wy = 21.2 + 3.66 * Math.sin(t);
      _mPos.set(wx, wy, -15.65);
      _mEuler.set(0, 0, sideSign * t);
      _mQuat.setFromEuler(_mEuler);
      _mScale.set(1, 1, 1);
      skylightFrameParts.push(toMergeable(purlinGeo, tmpM.compose(_mPos, _mQuat, _mScale).clone()));

      // Theme-colored skylight corner springline strip & roof ridge reveal strip
      if (pIdx === 0 || pIdx === 3) {
        const stripGeo = new THREE.BoxGeometry(0.09, 0.09, 53.0);
        const sx = sideSign * (29.0 + (pIdx === 0 ? 4.22 : 0.14));
        const sy = pIdx === 0 ? 21.18 : 24.84;
        themeTrimParts.push(toMergeable(stripGeo, tmpM.makeTranslation(sx, sy, -15.65)));
        stripGeo.dispose();
      }
    });
    purlinGeo.dispose();

    // Sculpted gypsum springline entablature along side wall top (y = 21.18) + indirect sky cove glow strip
    const springGypGeo = new THREE.BoxGeometry(0.46, 0.34, 53.0);
    gypsumDetailParts.push(
      toMergeable(springGypGeo, tmpM.makeTranslation(sideSign * 33.14, 21.18, -15.65))
    );
    springGypGeo.dispose();

    const coveLampGeo = new THREE.BoxGeometry(0.12, 0.08, 51.6);
    skylightCoveLampParts.push(
      toMergeable(coveLampGeo, tmpM.makeTranslation(sideSign * 33.05, 21.38, -15.65))
    );
    coveLampGeo.dispose();

    // End-corner solid spandrel infill at z = -42.2 & z = +10.85 above y = 24.0 up to the curved glass vault
    const tCross = Math.asin((24.0 - 21.2) / 3.72);
    const gableShape = new THREE.Shape();
    gableShape.moveTo(0, 24.0);
    gableShape.lineTo(0, 24.92);
    for (let k = 7; k >= 0; k--) {
      const t = tCross + (k / 8) * (Math.PI * 0.5 - tCross);
      gableShape.lineTo(sideSign * 5.0 * Math.cos(t), 21.2 + 3.72 * Math.sin(t));
    }
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
      depth: 0.36,
      bevelEnabled: false,
      steps: 1,
    });
    gableGeo.translate(sideSign * 29.0, 0, -42.32);
    gypsumDetailParts.push(toMergeable(gableGeo));
    gableGeo.translate(0, 0, 53.04);
    gypsumDetailParts.push(toMergeable(gableGeo));
    gableGeo.dispose();
  }

  // Exterior stepped gypsum roof parapet & theme roofline accent trim around roofCrown
  const roofParapetFBGeo = new THREE.BoxGeometry(58.8, 0.32, 0.42);
  gypsumDetailParts.push(
    toMergeable(roofParapetFBGeo, tmpM.makeTranslation(0, 25.86, 13.05)),
    toMergeable(roofParapetFBGeo, tmpM.makeTranslation(0, 25.86, -43.05))
  );
  roofParapetFBGeo.dispose();
  const roofParapetSideGeo = new THREE.BoxGeometry(0.42, 0.32, 56.4);
  gypsumDetailParts.push(
    toMergeable(roofParapetSideGeo, tmpM.makeTranslation(-29.18, 25.86, -15.0)),
    toMergeable(roofParapetSideGeo, tmpM.makeTranslation(29.18, 25.86, -15.0))
  );
  roofParapetSideGeo.dispose();

  const roofThemeSideGeo = new THREE.BoxGeometry(0.14, 0.14, 56.5);
  themeTrimParts.push(
    toMergeable(roofThemeSideGeo, tmpM.makeTranslation(-29.26, 25.68, -15.0)),
    toMergeable(roofThemeSideGeo, tmpM.makeTranslation(29.26, 25.68, -15.0))
  );
  roofThemeSideGeo.dispose();

  const mergedSkylightFrames = new THREE.Mesh(
    mergeTracked(skylightFrameParts),
    brushedMetalMat
  );

  const canopy = new THREE.Mesh(
    track(new THREE.BoxGeometry(13, 0.5, 5.4)),
    brushedMetalMat
  );
  canopy.position.set(0, 7.55, 16.1);
  const canopyTrim = new THREE.Mesh(
    track(new THREE.BoxGeometry(13.1, 0.1, 5.5)),
    accentEmissiveMat
  );
  canopyTrim.position.set(0, 7.24, 16.1);

  const canopyLampGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.06, 12);
  const canopyLampParts: THREE.BufferGeometry[] = [];
  [-3.8, 0, 3.8].forEach((lx) => {
    canopyLampParts.push(toMergeable(canopyLampGeo, tmpM.makeTranslation(lx, 7.15, 16.1)));
  });
  canopyLampGeo.dispose();
  hqGroup.add(new THREE.Mesh(mergeTracked(canopyLampParts), lampEmissiveMat));

  // Monumental Symmetric BAGASY1AHDEV Signage centered on upper facade
  const signHousing = new THREE.Mesh(
    track(new THREE.BoxGeometry(16.6, 4.3, 0.45)),
    brushedMetalMat
  );
  signHousing.position.set(0, 18.2, 13.85);

  const signMat = track(
    new THREE.MeshBasicMaterial({
      map: track(
        createSignageTexture(
          'BAGASY1AHDEV',
          '',
          initialTheme.uiAccent,
          '#090d16',
          '#ffffff',
          maxAnisotropy
        )
      ),
    })
  );
  const mainSign = new THREE.Mesh(track(new THREE.PlaneGeometry(16, 3.8)), signMat);
  mainSign.position.set(0, 18.2, 14.1);
  hqGroup.add(
    frontWingL,
    frontWingR,
    frontCornerWallL,
    frontCornerWallR,
    upperBridge,
    facadeGlassL,
    facadeGlassR,
    facadeCornerGlassL,
    facadeCornerGlassR,
    roofCrown,
    roofBeacon,
    skylightGlassL,
    skylightGlassR,
    mergedSkylightFrames,
    canopy,
    canopyTrim,
    signHousing,
    mainSign
  );

  // =========================================================================
  // 4-PANEL TELESCOPIC ARCHITECTURAL LIFT PORTAL (flicker-free sliding glass!)
  // =========================================================================
  const liftPortalGroup = new THREE.Group();

  const jambGeo = track(new THREE.BoxGeometry(0.84, 7.01, 2.5));
  const jambL = new THREE.Mesh(jambGeo, brushedMetalMat);
  jambL.position.set(-4.14, 3.755, 12.0);
  const jambR = new THREE.Mesh(jambGeo, brushedMetalMat);
  jambR.position.set(4.14, 3.755, 12.0);

  const jambStripGeo = track(new THREE.BoxGeometry(0.1, 6.85, 0.06));
  const jambStripFL = new THREE.Mesh(jambStripGeo, accentEmissiveMat);
  jambStripFL.position.set(-3.74, 3.75, 13.3);
  const jambStripFR = new THREE.Mesh(jambStripGeo, accentEmissiveMat);
  jambStripFR.position.set(3.74, 3.75, 13.3);
  const jambStripBL = new THREE.Mesh(jambStripGeo, accentEmissiveMat);
  jambStripBL.position.set(-3.74, 3.75, 10.74);
  const jambStripBR = new THREE.Mesh(jambStripGeo, accentEmissiveMat);
  jambStripBR.position.set(3.74, 3.75, 10.74);

  const headerLintel = new THREE.Mesh(
    track(new THREE.BoxGeometry(9.2, 0.72, 2.6)),
    brushedMetalMat
  );
  headerLintel.position.set(0, 7.62, 12.0);

  const pocketTrackBeam = new THREE.Mesh(
    track(new THREE.BoxGeometry(13.2, 0.36, 0.78)),
    brushedMetalMat
  );
  pocketTrackBeam.position.set(0, 7.45, 10.49);

  const thresholdSill = new THREE.Mesh(
    track(new THREE.BoxGeometry(9.2, 0.03, 2.7)),
    brushedMetalMat
  );
  thresholdSill.position.set(0, 0.255, 12.0);

  const liftStatusMat = track(
    new THREE.MeshStandardMaterial({
      color: initialTheme.emissiveSecondary,
      emissive: initialTheme.emissiveSecondary,
      emissiveIntensity: 1.0,
      roughness: 0.28,
      metalness: 0.16,
    })
  );
  const doorEdgeMat = track(
    new THREE.MeshStandardMaterial({
      color: initialTheme.emissiveAccent,
      emissive: initialTheme.emissiveAccent,
      emissiveIntensity: 1.0,
      roughness: 0.28,
      metalness: 0.16,
    })
  );
  // Satin single-sided glass box prevents mobile mediump specular aliasing & DoubleSide sort flicker
  const liftGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: initialTheme.buildingGlass,
      metalness: 0.06,
      roughness: 0.38,
      transparent: true,
      opacity: isSoftwareGl ? 0.3 : 0.22,
      envMapIntensity: 0.32,
      side: THREE.FrontSide,
      depthWrite: false,
    })
  );

  const statusBarFront = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.2, 0.14, 0.06)),
    liftStatusMat
  );
  statusBarFront.position.set(0, 7.72, 13.36);
  const statusBarBack = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.2, 0.14, 0.06)),
    liftStatusMat
  );
  statusBarBack.position.set(0, 7.78, 10.64);

  const lintelSliderGeo = track(new THREE.BoxGeometry(1.6, 0.08, 0.05));
  const lintelSliderL = new THREE.Mesh(lintelSliderGeo, doorEdgeMat);
  lintelSliderL.position.set(-0.92, 7.44, 13.36);
  const lintelSliderR = new THREE.Mesh(lintelSliderGeo, doorEdgeMat);
  lintelSliderR.position.set(0.92, 7.44, 13.36);

  liftPortalGroup.add(
    jambL,
    jambR,
    jambStripFL,
    jambStripFR,
    jambStripBL,
    jambStripBR,
    headerLintel,
    pocketTrackBeam,
    thresholdSill,
    statusBarFront,
    statusBarBack,
    lintelSliderL,
    lintelSliderR
  );

  function buildLiftDoorPanel(edgeSide: 1 | -1, glassRenderOrder: number): THREE.Group {
    const panel = new THREE.Group();
    const w = 1.86;
    const h = 6.94;
    const d = 0.12;

    const kickplate = new THREE.Mesh(
      track(new THREE.BoxGeometry(w, 0.52, d)),
      brushedMetalMat
    );
    kickplate.position.set(0, 0.26, 0);

    const topRail = new THREE.Mesh(
      track(new THREE.BoxGeometry(w, 0.28, d)),
      brushedMetalMat
    );
    topRail.position.set(0, h - 0.14, 0);

    const stileGeo = track(new THREE.BoxGeometry(0.14, h, d));
    const stileL = new THREE.Mesh(stileGeo, brushedMetalMat);
    stileL.position.set(-w / 2 + 0.07, h / 2, 0);
    const stileR = new THREE.Mesh(stileGeo, brushedMetalMat);
    stileR.position.set(w / 2 - 0.07, h / 2, 0);

    const midTransom = new THREE.Mesh(
      track(new THREE.BoxGeometry(w - 0.26, 0.1, d - 0.02)),
      brushedMetalMat
    );
    midTransom.position.set(0, h * 0.5, 0);

    // Thin 2.4cm FrontSide BoxGeometry glass panes (never Z-fight or invert normals on slide)
    const glassLower = new THREE.Mesh(
      track(new THREE.BoxGeometry(w - 0.28, h * 0.5 - 0.57, 0.024)),
      liftGlassMat
    );
    glassLower.position.set(0, 0.52 + (h * 0.5 - 0.57) / 2, 0);
    glassLower.renderOrder = glassRenderOrder;

    const glassUpper = new THREE.Mesh(
      track(new THREE.BoxGeometry(w - 0.28, h * 0.5 - 0.33, 0.024)),
      liftGlassMat
    );
    glassUpper.position.set(0, h * 0.5 + 0.05 + (h * 0.5 - 0.33) / 2, 0);
    glassUpper.renderOrder = glassRenderOrder;

    // Seated cleanly inside door edge so left & right closed seals never overlap/Z-fight
    const safetyEdge = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.04, h - 0.18, d - 0.01)),
      doorEdgeMat
    );
    safetyEdge.position.set(edgeSide * (w / 2 - 0.02), h / 2, 0);

    panel.add(
      kickplate,
      topRail,
      stileL,
      stileR,
      midTransom,
      glassLower,
      glassUpper,
      safetyEdge
    );
    return panel;
  }

  const leftInnerDoor = buildLiftDoorPanel(1, 3);
  leftInnerDoor.position.set(-0.945, 0.28, 10.62);

  const leftOuterDoor = buildLiftDoorPanel(1, 2);
  leftOuterDoor.position.set(-2.78, 0.28, 10.26);

  const rightInnerDoor = buildLiftDoorPanel(-1, 3);
  rightInnerDoor.position.set(0.945, 0.28, 10.62);

  const rightOuterDoor = buildLiftDoorPanel(-1, 2);
  rightOuterDoor.position.set(2.78, 0.28, 10.26);

  liftPortalGroup.add(leftInnerDoor, leftOuterDoor, rightInnerDoor, rightOuterDoor);
  hqGroup.add(liftPortalGroup);

  // =========================================================================
  // 3. MAIN LOBBY ATRIUM (HOME: z = 12 to -43, x = -34 to +34)
  // =========================================================================
  const lobbyFloorTex = track(createLobbyFloorTexture(maxAnisotropy));
  const lobbyFloorMat = track(
    new THREE.MeshStandardMaterial({
      map: lobbyFloorTex,
      color: initialTheme.lobbyFloor,
      roughness: 0.28,
      metalness: 0.24,
      envMapIntensity: 1.05,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    })
  );
  const mezzanineFloorTex = track(lobbyFloorTex.clone());
  mezzanineFloorTex.repeat.set(1, 1);
  mezzanineFloorTex.needsUpdate = true;
  const mezzanineFloorMat = track(
    new THREE.MeshStandardMaterial({
      map: mezzanineFloorTex,
      color: initialTheme.lobbyFloor,
      roughness: 0.34,
      metalness: 0.16,
      envMapIntensity: 0.95,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    })
  );
  const lobbyFloor = new THREE.Mesh(track(new THREE.PlaneGeometry(68, 55)), lobbyFloorMat);
  lobbyFloor.rotation.x = -Math.PI / 2;
  lobbyFloor.position.set(0, 0.24, -15.5);
  lobbyFloor.receiveShadow = !isSoftwareGl;
  hqGroup.add(lobbyFloor);

  const backWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(69.5, 24, 1.5)),
    facadeConcreteMat
  );
  backWall.position.set(0, 12, -43);
  const sideWallL = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.5, 21.2, 56)),
    facadeConcreteMat
  );
  sideWallL.position.set(-34, 10.6, -15);
  const sideWallR = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.5, 21.2, 56)),
    facadeConcreteMat
  );
  sideWallR.position.set(34, 10.6, -15);
  hqGroup.add(backWall, sideWallL, sideWallR);

  // Architectural Corner Fillet Detailing & Theme-Colored Corner Trim Lists across ALL corners
  const filletConcreteParts: THREE.BufferGeometry[] = [];
  const filletMetalParts: THREE.BufferGeometry[] = [];
  const filletAccentParts: THREE.BufferGeometry[] = [];

  const cornerPilasterGeo = new THREE.CylinderGeometry(1.15, 1.15, 20.92, 12);
  const cornerPlinthGeo = new THREE.CylinderGeometry(1.42, 1.52, 0.56, 12);
  const cornerRevealGeo = new THREE.BoxGeometry(0.14, 20.75, 0.14);
  const cornerCollarGeo = new THREE.CylinderGeometry(1.24, 1.24, 0.16, 12);
  const cornerCapitalGeo = new THREE.CylinderGeometry(1.48, 1.24, 0.38, 12);
  const cornerThemeVertGeo = new THREE.BoxGeometry(0.09, 20.75, 0.09);

  const indoorCornerSpecs: Array<[number, number]> = [
    [-33.15, -42.15],
    [33.15, -42.15],
    [-33.15, 10.8],
    [33.15, 10.8],
  ];
  indoorCornerSpecs.forEach(([cx, cz]) => {
    const sx = cx > 0 ? -1 : 1;
    const sz = cz > 0 ? -1 : 1;
    filletConcreteParts.push(toMergeable(cornerPilasterGeo, tmpM.makeTranslation(cx, 10.70, cz)));
    filletMetalParts.push(toMergeable(cornerPlinthGeo, tmpM.makeTranslation(cx, 0.52, cz)));
    filletMetalParts.push(
      toMergeable(
        cornerRevealGeo,
        tmpM.makeTranslation(cx + (cx > 0 ? -0.8 : 0.8), 10.62, cz + sz * 0.8)
      )
    );
    filletAccentParts.push(toMergeable(cornerCollarGeo, tmpM.makeTranslation(cx, 0.88, cz)));
    filletAccentParts.push(toMergeable(cornerCollarGeo, tmpM.makeTranslation(cx, 11.20, cz)));
    filletAccentParts.push(toMergeable(cornerCollarGeo, tmpM.makeTranslation(cx, 20.98, cz)));

    // Continuous vertical theme-colored corner list strips framing both sides + center crease of each corner pilaster
    themeTrimParts.push(
      toMergeable(cornerThemeVertGeo, tmpM.makeTranslation(cx + sx * 0.84, 10.62, cz + sz * 0.84)),
      toMergeable(cornerThemeVertGeo, tmpM.makeTranslation(cx + sx * 1.12, 10.62, cz + sz * 0.12)),
      toMergeable(cornerThemeVertGeo, tmpM.makeTranslation(cx + sx * 0.12, 10.62, cz + sz * 1.12))
    );
  });

  // Outer front corner fillets so side walls & closed front walls meet cleanly with theme-colored corner strips
  const outerFilletGeo = new THREE.CylinderGeometry(0.95, 0.95, 24.0, 12);
  const outerPlinthGeo = new THREE.CylinderGeometry(1.12, 1.18, 0.65, 12);
  const outerVertStripGeo = new THREE.BoxGeometry(0.11, 23.4, 0.11);
  [-34.65, 34.65].forEach((ox) => {
    const sx = ox > 0 ? 1 : -1;
    filletConcreteParts.push(toMergeable(outerFilletGeo, tmpM.makeTranslation(ox, 12, 13.0)));
    filletMetalParts.push(toMergeable(outerPlinthGeo, tmpM.makeTranslation(ox, 0.34, 13.0)));
    filletAccentParts.push(toMergeable(cornerCollarGeo, tmpM.makeTranslation(ox, 23.6, 13.0)));
    themeTrimParts.push(
      toMergeable(outerVertStripGeo, tmpM.makeTranslation(ox + sx * 0.68, 12.0, 13.68)),
      toMergeable(cornerCollarGeo, tmpM.makeTranslation(ox, 0.82, 13.0)),
      toMergeable(cornerCollarGeo, tmpM.makeTranslation(ox, 11.20, 13.0))
    );
  });

  // Floor-wall baseboard cove fillet rails + theme-colored baseboard corner lists along back, left, right & front bays
  const backBaseboardGeo = new THREE.BoxGeometry(66.4, 0.38, 0.24);
  const backBaseTrimGeo = new THREE.BoxGeometry(66.2, 0.075, 0.08);
  filletMetalParts.push(toMergeable(backBaseboardGeo, tmpM.makeTranslation(0, 0.43, -42.14)));
  themeTrimParts.push(toMergeable(backBaseTrimGeo, tmpM.makeTranslation(0, 0.65, -42.06)));
  const sideBaseboardGeo = new THREE.BoxGeometry(0.24, 0.38, 53.0);
  const sideBaseTrimGeo = new THREE.BoxGeometry(0.08, 0.075, 52.8);
  filletMetalParts.push(toMergeable(sideBaseboardGeo, tmpM.makeTranslation(-33.14, 0.43, -15.65)));
  filletMetalParts.push(toMergeable(sideBaseboardGeo, tmpM.makeTranslation(33.14, 0.43, -15.65)));
  themeTrimParts.push(
    toMergeable(sideBaseTrimGeo, tmpM.makeTranslation(-33.06, 0.65, -15.65)),
    toMergeable(sideBaseTrimGeo, tmpM.makeTranslation(33.06, 0.65, -15.65))
  );
  const frontCornerBaseGeo = new THREE.BoxGeometry(28.6, 0.38, 0.24);
  const frontCornerTrimGeo = new THREE.BoxGeometry(28.4, 0.075, 0.08);
  filletMetalParts.push(toMergeable(frontCornerBaseGeo, tmpM.makeTranslation(-18.85, 0.43, 10.78)));
  filletMetalParts.push(toMergeable(frontCornerBaseGeo, tmpM.makeTranslation(18.85, 0.43, 10.78)));
  themeTrimParts.push(
    toMergeable(frontCornerTrimGeo, tmpM.makeTranslation(-18.85, 0.65, 10.70)),
    toMergeable(frontCornerTrimGeo, tmpM.makeTranslation(18.85, 0.65, 10.70))
  );

  [
    cornerPilasterGeo,
    cornerPlinthGeo,
    cornerRevealGeo,
    cornerCollarGeo,
    cornerCapitalGeo,
    cornerThemeVertGeo,
    outerFilletGeo,
    outerPlinthGeo,
    outerVertStripGeo,
    backBaseboardGeo,
    backBaseTrimGeo,
    sideBaseboardGeo,
    sideBaseTrimGeo,
    frontCornerBaseGeo,
    frontCornerTrimGeo,
  ].forEach((g) => g.dispose());

  const mergedCornerFillets = new THREE.Mesh(
    mergeTracked(filletConcreteParts),
    facadeConcreteMat
  );
  mergedCornerFillets.receiveShadow = !isSoftwareGl;
  const mergedCornerTrim = new THREE.Mesh(
    mergeTracked(filletMetalParts),
    brushedMetalMat
  );
  const mergedCornerAccent = new THREE.Mesh(
    mergeTracked(filletAccentParts),
    accentEmissiveMat
  );
  hqGroup.add(mergedCornerFillets, mergedCornerTrim, mergedCornerAccent);

  // Interior Architectural Wall Murals: Banners ONLY in Tool Gallery (West) & AI Wing (East)
  const interiorWallMat = track(
    new THREE.MeshBasicMaterial({
      map: track(
        createInteriorWallTextTexture(
          'LABAGASY1AHDEV',
          'Laboratory Winter Technology',
          initialTheme.uiAccent,
          initialTheme.uiAccent2,
          initialTheme.dark ? '#0a0f1c' : '#11192b',
          '#ffffff',
          maxAnisotropy
        )
      ),
    })
  );

  const leftMural = new THREE.Mesh(
    track(new THREE.PlaneGeometry(20, 5)),
    interiorWallMat
  );
  leftMural.position.set(-33.15, 14.8, -12);
  leftMural.rotation.y = Math.PI / 2;

  const rightMural = new THREE.Mesh(
    track(new THREE.PlaneGeometry(20, 5)),
    interiorWallMat
  );
  rightMural.position.set(33.15, 14.8, -12);
  rightMural.rotation.y = -Math.PI / 2;

  hqGroup.add(leftMural, rightMural);

  // Wall gypsum details removed per user instruction (gypsum strictly on roof/ceiling & curved skylight corners)

  // Split AC Units: 8 outside rooms + 2 per enclosed room (6 total in rooms) + 2 above main lobby door
  // Positioned at room wall height directly above/near each NPC workstation & lounge area
  const splitAcPositions: Array<{ pos: [number, number, number]; rotY: number }> = [
    // 4 on Left Open Wall aligned horizontally right above CardTool arc & below leftMural (facing +X)
    { pos: [-32.95, 9.4, -21.0], rotY: Math.PI / 2 },
    { pos: [-32.95, 9.4, -15.0], rotY: Math.PI / 2 },
    { pos: [-32.95, 9.4, -9.0], rotY: Math.PI / 2 },
    { pos: [-32.95, 9.4, -3.0], rotY: Math.PI / 2 },
    // 4 on Right Open Wall right above Lead Engineer, Support Ops & Guest Coffee Bar (facing -X)
    { pos: [32.95, 6.8, -15.4], rotY: -Math.PI / 2 },
    { pos: [32.95, 6.8, -8.2], rotY: -Math.PI / 2 },
    { pos: [32.95, 6.8, -1.0], rotY: -Math.PI / 2 },
    { pos: [32.95, 6.8, 5.8], rotY: -Math.PI / 2 },
  ];

  const roomAcPositions: Array<{ pos: [number, number, number]; rotY: number }> = [
    // 2 units inside ToolDev Room right above Dev PCs & Lounge
    { pos: [-26.2, 6.8, -41.95], rotY: 0 },
    { pos: [-17.0, 6.8, -41.95], rotY: 0 },
    // 2 units inside More Room right above Author & Docs PCs
    { pos: [-6.8, 6.8, -41.95], rotY: 0 },
    { pos: [6.8, 6.8, -41.95], rotY: 0 },
    // 2 units inside Cloud (Rack & Panel) Room right above Server/Power Ops & Racks
    { pos: [16.6, 6.8, -41.95], rotY: 0 },
    { pos: [26.2, 6.8, -41.95], rotY: 0 },
  ];

  const lobbyDoorAcPositions: Array<{ pos: [number, number, number]; rotY: number }> = [
    // 2 units mounted inside main lobby directly above entrance sliding doors near Reception
    { pos: [-4.8, 8.8, 10.55], rotY: Math.PI },
    { pos: [4.8, 8.8, 10.55], rotY: Math.PI },
  ];

  const allAcPositions: Array<{ pos: [number, number, number]; rotY: number }> = [
    ...splitAcPositions,
    ...roomAcPositions,
    ...lobbyDoorAcPositions,
  ];

  const mezzanineAcPositions: Array<{ pos: [number, number, number]; rotY: number }> = [
    // 2 units on ToolDev Mezzanine (Gudang floor 2)
    { pos: [-26.2, 18.2, -41.95], rotY: 0 },
    { pos: [-17.0, 18.2, -41.95], rotY: 0 },
    // 2 units on More Mezzanine (Floor 2 meeting area)
    { pos: [-6.8, 18.2, -41.95], rotY: 0 },
    { pos: [6.8, 18.2, -41.95], rotY: 0 },
    // 4 units on Cloud Mezzanine mounted flush on CONCRETE Back/East walls (clear of corner pilaster & NEVER on platbesi)
    { pos: [16.6, 18.2, -41.95], rotY: 0 },
    { pos: [26.2, 18.2, -41.95], rotY: 0 },
    { pos: [32.95, 18.2, -38.6], rotY: -Math.PI / 2 },
    { pos: [32.95, 18.2, -34.0], rotY: -Math.PI / 2 },
  ];
  allAcPositions.push(...mezzanineAcPositions);

  // Concrete-wall steel mounting brackets & insulated AC refrigerant/drainage pipelines for Floor 2 Cloud ACs
  const cloudAcBracketParts: THREE.BufferGeometry[] = [];
  const cloudAcPipeParts: THREE.BufferGeometry[] = [];
  const acBracketArmGeo = new THREE.BoxGeometry(0.1, 0.14, 0.62);
  const acBracketBackPlateGeo = new THREE.BoxGeometry(0.14, 0.92, 0.08);
  const acPipeClampGeo = new THREE.BoxGeometry(0.16, 0.1, 0.16);

  const cloudWallAcs = mezzanineAcPositions.slice(4);
  cloudWallAcs.forEach((ac) => {
    const isBackWall = ac.rotY === 0;
    if (isBackWall) {
      [-1.15, 1.15].forEach((ox) => {
        cloudAcBracketParts.push(
          toMergeable(acBracketBackPlateGeo, tmpM.makeTranslation(ac.pos[0] + ox, ac.pos[1] - 0.18, -42.2)),
          toMergeable(acBracketArmGeo, tmpM.makeTranslation(ac.pos[0] + ox, ac.pos[1] - 0.48, -41.92))
        );
      });
      // Vertical insulated refrigerant trunk + condensate drain along concrete Back wall (-42.16) down to Floor 2 edge
      const vPipeGeo = new THREE.CylinderGeometry(0.05, 0.05, 6.8, 10);
      const cPipeGeo = new THREE.CylinderGeometry(0.032, 0.032, 6.8, 8);
      cloudAcPipeParts.push(
        toMergeable(vPipeGeo, tmpM.makeTranslation(ac.pos[0] + 1.48, 14.6, -42.14)),
        toMergeable(cPipeGeo, tmpM.makeTranslation(ac.pos[0] + 1.62, 14.6, -42.14))
      );
      [17.4, 15.6, 13.8, 12.0].forEach((cy) => {
        cloudAcBracketParts.push(
          toMergeable(acPipeClampGeo, tmpM.makeTranslation(ac.pos[0] + 1.55, cy, -42.16))
        );
      });
      vPipeGeo.dispose();
      cPipeGeo.dispose();
    } else {
      [-1.15, 1.15].forEach((oz) => {
        const bp = toMergeable(acBracketBackPlateGeo, tmpM.makeRotationY(-Math.PI / 2));
        bp.translate(33.2, ac.pos[1] - 0.18, ac.pos[2] + oz);
        const arm = toMergeable(acBracketArmGeo, tmpM.makeRotationY(-Math.PI / 2));
        arm.translate(32.92, ac.pos[1] - 0.48, ac.pos[2] + oz);
        cloudAcBracketParts.push(bp, arm);
      });
      // Vertical insulated refrigerant trunk + condensate drain along concrete East wall (33.14) down to Floor 2 slab
      const vPipeGeo = new THREE.CylinderGeometry(0.05, 0.05, 6.8, 10);
      const cPipeGeo = new THREE.CylinderGeometry(0.032, 0.032, 6.8, 8);
      cloudAcPipeParts.push(
        toMergeable(vPipeGeo, tmpM.makeTranslation(33.14, 14.6, ac.pos[2] - 1.48)),
        toMergeable(cPipeGeo, tmpM.makeTranslation(33.14, 14.6, ac.pos[2] - 1.62))
      );
      [17.4, 15.6, 13.8, 12.0].forEach((cy) => {
        cloudAcBracketParts.push(
          toMergeable(acPipeClampGeo, tmpM.makeTranslation(33.16, cy, ac.pos[2] - 1.55))
        );
      });
      vPipeGeo.dispose();
      cPipeGeo.dispose();
    }
  });

  // Horizontal AC manifold headers tucked flush along concrete Back & East walls linking AC risers cleanly without crossing Floor 2 walkway
  const backHeaderPipeGeo = new THREE.CylinderGeometry(0.06, 0.06, 12.2, 10);
  backHeaderPipeGeo.rotateZ(Math.PI / 2);
  cloudAcPipeParts.push(toMergeable(backHeaderPipeGeo, tmpM.makeTranslation(22.4, 11.42, -42.14)));
  backHeaderPipeGeo.dispose();

  const eastHeaderPipeGeo = new THREE.CylinderGeometry(0.06, 0.06, 7.6, 10);
  eastHeaderPipeGeo.rotateX(Math.PI / 2);
  cloudAcPipeParts.push(toMergeable(eastHeaderPipeGeo, tmpM.makeTranslation(33.14, 11.42, -37.2)));
  eastHeaderPipeGeo.dispose();
  acBracketArmGeo.dispose();
  acBracketBackPlateGeo.dispose();
  acPipeClampGeo.dispose();

  const acWhiteMat = track(
    new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      roughness: 0.28,
      metalness: 0.08,
    })
  );
  const acVentMat = track(
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.55,
      metalness: 0.25,
    })
  );
  const acLedMat = track(
    new THREE.MeshStandardMaterial({
      color: initialTheme.uiAccent,
      emissive: initialTheme.uiAccent,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );

  const acBodyGeo = track(new THREE.BoxGeometry(3.2, 0.82, 0.58));
  const acVentGeo = track(new THREE.BoxGeometry(2.86, 0.16, 0.12));
  const acLedGeo = track(new THREE.BoxGeometry(0.42, 0.06, 0.05));

  const acBodyInst = new THREE.InstancedMesh(acBodyGeo, acWhiteMat, allAcPositions.length);
  const acVentInst = new THREE.InstancedMesh(acVentGeo, acVentMat, allAcPositions.length);
  const acLedInst = new THREE.InstancedMesh(acLedGeo, acLedMat, allAcPositions.length);

  const acDummy = new THREE.Object3D();
  allAcPositions.forEach((spec, idx) => {
    acDummy.position.set(...spec.pos);
    acDummy.rotation.set(0, spec.rotY, 0);
    acDummy.scale.set(1, 1, 1);
    acDummy.updateMatrix();
    acBodyInst.setMatrixAt(idx, acDummy.matrix);

    acDummy.position.set(
      spec.pos[0] + Math.sin(spec.rotY) * 0.26,
      spec.pos[1] - 0.26,
      spec.pos[2] + Math.cos(spec.rotY) * 0.26
    );
    acDummy.rotation.set(0, spec.rotY, 0);
    acDummy.updateMatrix();
    acVentInst.setMatrixAt(idx, acDummy.matrix);

    acDummy.position.set(
      spec.pos[0] + Math.sin(spec.rotY) * 0.3 + Math.cos(spec.rotY) * 1.1,
      spec.pos[1] + 0.18,
      spec.pos[2] + Math.cos(spec.rotY) * 0.3 - Math.sin(spec.rotY) * 1.1
    );
    acDummy.rotation.set(0, spec.rotY, 0);
    acDummy.updateMatrix();
    acLedInst.setMatrixAt(idx, acDummy.matrix);
  });
  acBodyInst.instanceMatrix.needsUpdate = true;
  acVentInst.instanceMatrix.needsUpdate = true;
  acLedInst.instanceMatrix.needsUpdate = true;
  acBodyInst.computeBoundingSphere();
  acVentInst.computeBoundingSphere();
  acLedInst.computeBoundingSphere();
  hqGroup.add(
    acBodyInst,
    acVentInst,
    acLedInst,
    new THREE.Mesh(mergeTracked(cloudAcBracketParts), brushedMetalMat),
    new THREE.Mesh(mergeTracked(cloudAcPipeParts), acVentMat)
  );

  // Open-atrium ceiling structural beams, coffered gypsum bays & linear lamp fixtures (front lobby z = 4, -6, -16),
  // plus flush enclosed room ceilings, stepped gypsum cornices & recessed per-room ceiling troffers over Gudang, More & Cloud
  const beamBaseGeo = new THREE.BoxGeometry(58.0, 0.8, 0.9);
  const ceilLampBaseGeo = new THREE.BoxGeometry(52, 0.14, 0.34);
  const beamGypFlankGeo = new THREE.BoxGeometry(57.4, 0.24, 1.32);
  const beamEdgeTrimGeo = new THREE.BoxGeometry(54.0, 0.06, 0.08);
  const beamParts: THREE.BufferGeometry[] = [];
  const ceilLampParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const zBeam = 4 - i * 10;
    beamParts.push(toMergeable(beamBaseGeo, tmpM.makeTranslation(0, 23.2, zBeam)));
    ceilLampParts.push(toMergeable(ceilLampBaseGeo, tmpM.makeTranslation(0, 22.72, zBeam)));
    gypsumDetailParts.push(toMergeable(beamGypFlankGeo, tmpM.makeTranslation(0, 23.56, zBeam)));
    themeTrimSecParts.push(
      toMergeable(beamEdgeTrimGeo, tmpM.makeTranslation(0, 22.80, zBeam - 0.38)),
      toMergeable(beamEdgeTrimGeo, tmpM.makeTranslation(0, 22.80, zBeam + 0.38))
    );
  }
  beamBaseGeo.dispose();
  ceilLampBaseGeo.dispose();
  beamGypFlankGeo.dispose();
  beamEdgeTrimGeo.dispose();

  // Longitudinal skylight inner edge soffit fascia beams (x = ±28.95) & Atrium Coffered Ceiling Trays
  const longSoffitGeo = new THREE.BoxGeometry(0.62, 0.92, 53.0);
  const longSoffitTrimGeo = new THREE.BoxGeometry(0.14, 0.08, 53.0);
  const centerSpineGypGeo = new THREE.BoxGeometry(0.76, 0.32, 33.0);
  [-28.95, 28.95].forEach((sx) => {
    gypsumDetailParts.push(toMergeable(longSoffitGeo, tmpM.makeTranslation(sx, 23.58, -15.65)));
    themeTrimParts.push(toMergeable(longSoffitTrimGeo, tmpM.makeTranslation(sx, 23.09, -15.65)));
  });
  gypsumDetailParts.push(toMergeable(centerSpineGypGeo, tmpM.makeTranslation(0, 23.86, -5.8)));
  longSoffitGeo.dispose();
  longSoffitTrimGeo.dispose();
  centerSpineGypGeo.dispose();

  // 8 Atrium Coffered Ceiling Trays framing open roof slab between structural beams
  const addCeilingCofferFrame = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    yBase: number,
    stepH = 0.22,
    borderW = 0.34
  ) => {
    const cx = (x1 + x2) * 0.5;
    const cz = (z1 + z2) * 0.5;
    const w = Math.abs(x2 - x1);
    const d = Math.abs(z2 - z1);
    const fbGeo = new THREE.BoxGeometry(w, stepH, borderW);
    const lrGeo = new THREE.BoxGeometry(borderW, stepH, Math.max(0.2, d - borderW * 2));
    gypsumDetailParts.push(
      toMergeable(fbGeo, tmpM.makeTranslation(cx, yBase, z1 + borderW * 0.5)),
      toMergeable(fbGeo, tmpM.makeTranslation(cx, yBase, z2 - borderW * 0.5)),
      toMergeable(lrGeo, tmpM.makeTranslation(x1 + borderW * 0.5, yBase, cz)),
      toMergeable(lrGeo, tmpM.makeTranslation(x2 - borderW * 0.5, yBase, cz))
    );
    fbGeo.dispose();
    lrGeo.dispose();

    const trimW = 0.07;
    const tFbGeo = new THREE.BoxGeometry(Math.max(0.2, w - borderW * 1.4), 0.06, trimW);
    const tLrGeo = new THREE.BoxGeometry(trimW, 0.06, Math.max(0.2, d - borderW * 1.4));
    themeTrimParts.push(
      toMergeable(tFbGeo, tmpM.makeTranslation(cx, yBase - stepH * 0.45, z1 + borderW)),
      toMergeable(tFbGeo, tmpM.makeTranslation(cx, yBase - stepH * 0.45, z2 - borderW)),
      toMergeable(tLrGeo, tmpM.makeTranslation(x1 + borderW, yBase - stepH * 0.45, cz)),
      toMergeable(tLrGeo, tmpM.makeTranslation(x2 - borderW, yBase - stepH * 0.45, cz))
    );
    tFbGeo.dispose();
    tLrGeo.dispose();
  };

  const atriumCofferZBays: Array<[number, number]> = [
    [4.65, 10.35],
    [-5.35, 3.35],
    [-15.35, -6.65],
    [-22.15, -16.65],
  ];
  atriumCofferZBays.forEach(([zb1, zb2]) => {
    addCeilingCofferFrame(-28.4, zb1, -0.55, zb2, 23.86, 0.24, 0.36);
    addCeilingCofferFrame(0.55, zb1, 28.4, zb2, 23.86, 0.24, 0.36);
  });

  // Room Ceiling Slabs (Gudang x1=-29.0, Cloud x2=29.0 so side curved corner skylights shine straight down!)
  const roomCeilingParts: THREE.BufferGeometry[] = [];
  const roomCeilSpecs: ReadonlyArray<{ x1: number; z1: number; x2: number; z2: number; lampLen: number }> = [
    { x1: -29.0, z1: -42.25, x2: -11.4, z2: -27.2, lampLen: 12.2 },
    { x1: -11.4, z1: -42.25, x2: 11.4, z2: -22.5, lampLen: 15.6 },
    { x1: 11.4, z1: -42.25, x2: 29.0, z2: -29.0, lampLen: 12.2 },
  ];
  const roomTrofferGeo = new THREE.BoxGeometry(1, 0.08, 0.42);
  roomCeilSpecs.forEach((rc) => {
    const w = rc.x2 - rc.x1;
    const d = rc.z2 - rc.z1;
    const cx = (rc.x1 + rc.x2) * 0.5;
    const cz = (rc.z1 + rc.z2) * 0.5;
    const ceilGeo = new THREE.BoxGeometry(w, 0.24, d);
    roomCeilingParts.push(toMergeable(ceilGeo, tmpM.makeTranslation(cx, 23.92, cz)));
    ceilGeo.dispose();

    tmpObj.position.set(cx, 23.76, cz);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(rc.lampLen, 1, 1);
    tmpObj.updateMatrix();
    ceilLampParts.push(toMergeable(roomTrofferGeo, tmpObj.matrix));

    // Perimeter stepped gypsum cornice & theme-colored ceiling-corner tray molding inside Gudang, More & Cloud
    addCeilingCofferFrame(rc.x1 + 0.18, rc.z1 + 0.18, rc.x2 - 0.18, rc.z2 - 0.18, 23.70, 0.22, 0.34);
    addCeilingCofferFrame(cx - rc.lampLen * 0.54, cz - 1.35, cx + rc.lampLen * 0.54, cz + 1.35, 23.72, 0.16, 0.22);
  });
  roomTrofferGeo.dispose();

  hqGroup.add(
    new THREE.Mesh(mergeTracked(beamParts), brushedMetalMat),
    new THREE.Mesh(mergeTracked(roomCeilingParts), facadeConcreteMat),
    new THREE.Mesh(mergeTracked(ceilLampParts), lampEmissiveMat)
  );

  // Central Kinetic Digital Installation (x=0, z=-10)
  const installationGroup = new THREE.Group();
  installationGroup.position.set(0, 0.24, -10);

  const plinth = new THREE.Mesh(
    track(new THREE.CylinderGeometry(3.2, 3.8, 0.8, 24)),
    brushedMetalMat
  );
  plinth.position.y = 0.4;
  const plinthRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(3.3, 0.08, 10, 36)),
    accentEmissiveMat
  );
  plinthRing.rotation.x = Math.PI / 2;
  plinthRing.position.y = 0.82;

  const gyroOuter = new THREE.Mesh(
    track(new THREE.TorusGeometry(2.5, 0.08, 12, 42)),
    brushedMetalMat
  );
  gyroOuter.position.y = 4.2;

  const gyroInner = new THREE.Mesh(
    track(new THREE.TorusGeometry(1.85, 0.06, 12, 42)),
    accentEmissiveMat
  );
  gyroInner.position.y = 4.2;

  const coreCrystal = new THREE.Mesh(
    track(new THREE.OctahedronGeometry(0.95, 0)),
    secondaryEmissiveMat
  );
  coreCrystal.position.y = 4.2;

  const plinthDataBand = new THREE.Mesh(
    track(new THREE.CylinderGeometry(3.38, 3.44, 0.14, 32, 1, true)),
    dataConduitMat
  );
  plinthDataBand.position.y = 0.62;

  installationGroup.add(plinth, plinthRing, plinthDataBand, gyroOuter, gyroInner, coreCrystal);
  hqGroup.add(installationGroup);

  // Interactive 3D Wayfinding Portals inside the Lobby (MORE portal mounted cleanly above glass sliding door)
  const portalSpecs: Array<{
    zone: 'tools' | 'projects' | 'more';
    label: string;
    caption: string;
    pos: [number, number, number];
    rotY: number;
    elevated?: boolean;
  }> = [
    {
      zone: 'tools',
      label: 'TOOLS',
      caption: '25 TOOLS · 17 KATEGORI',
      pos: [-8.5, 0.24, -19.2],
      rotY: Math.PI / 5,
    },
    {
      zone: 'projects',
      label: 'PROJECTS',
      caption: 'ASYAAI & ROADMAP',
      pos: [8.5, 0.24, -19.2],
      rotY: -Math.PI / 5,
    },
    {
      zone: 'more',
      label: 'MORE',
      caption: 'BLOG · SECURITY · DOCS',
      pos: [0, 5.68, -22.2],
      rotY: 0,
      elevated: true,
    },
  ];

  const portalLabelMats: THREE.MeshBasicMaterial[] = [];
  const portalMeshes: THREE.Mesh[] = [];
  const portalMeta: Array<{
    group: THREE.Group;
    baseRotY: number;
    mesh: THREE.Mesh;
    elevated: boolean;
  }> = [];

  portalSpecs.forEach((spec) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(...spec.pos);
    pGroup.rotation.y = spec.rotY;

    const base = new THREE.Mesh(
      track(
        new THREE.BoxGeometry(
          spec.elevated ? 3.6 : 3.8,
          spec.elevated ? 0.14 : 0.3,
          spec.elevated ? 0.44 : 1.2
        )
      ),
      brushedMetalMat
    );
    base.position.y = spec.elevated ? 0.08 : 0.15;

    const panelMat = track(
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 1,
        map: track(
          createPortalLabelTexture(
            spec.label,
            spec.caption,
            initialTheme.uiAccent,
            maxAnisotropy
          )
        ),
      })
    );
    portalLabelMats.push(panelMat);

    const screen = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 1.7, 0.18)), panelMat);
    screen.position.y = spec.elevated ? 1.05 : 2.1;
    screen.layers.enable(1);
    portalMeshes.push(screen);

    const frameTop = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.6, 0.12, 0.26)),
      accentEmissiveMat
    );
    frameTop.position.y = spec.elevated ? 1.96 : 3.0;

    const portalShimmerGeo = track(new THREE.PlaneGeometry(0.16, 1.62));
    const shimmerL = new THREE.Mesh(portalShimmerGeo, portalEnergyMat);
    shimmerL.position.set(-1.62, screen.position.y, 0.11);
    const shimmerR = new THREE.Mesh(portalShimmerGeo, portalEnergyMat);
    shimmerR.position.set(1.62, screen.position.y, 0.11);

    pGroup.add(base, screen, frameTop, shimmerL, shimmerR);
    hqGroup.add(pGroup);

    portalMeta.push({
      group: pGroup,
      baseRotY: spec.rotY,
      mesh: screen,
      elevated: Boolean(spec.elevated),
    });
    interactives.push({
      type: 'zone',
      id: spec.zone,
      mesh: screen,
      hoverGroup: pGroup,
      baseY: spec.pos[1],
    });
  });

  // =========================================================================
  // 4. WEST WING: SYMMETRIC CURVED 3D TOOL CARDS AMPHITHEATER — ALL 25 TOOLS
  // =========================================================================
  const toolCardMats: Array<{ mat: THREE.MeshBasicMaterial; tool: ToolItem; index: number }> = [];
  const toolCardEntries: Array<{
    id: string;
    group: THREE.Group;
    face: THREE.Mesh;
    basePos: THREE.Vector3;
    baseQuat: THREE.Quaternion;
  }> = [];
  const toolCardsGroup = new THREE.Group();
  const cardBezelGeo = track(new THREE.BoxGeometry(2.58, 1.62, 0.12));
  const cardEdgeGeo = track(new THREE.BoxGeometry(2.64, 0.06, 0.16));
  const cardFaceGeo = track(new THREE.PlaneGeometry(2.44, 1.525));

  const ARC_FOCUS_X = -11.8;
  const ARC_FOCUS_Y = 4.55;
  const ARC_FOCUS_Z = -12.0;
  const rowConfigs = [
    { count: 8, y: 6.75, radius: 16.4 },
    { count: 9, y: 4.55, radius: 16.0 },
    { count: 8, y: 2.35, radius: 16.4 },
  ];
  const angleStep = 0.184;
  let toolCursor = 0;

  rowConfigs.forEach(({ count, y, radius }) => {
    for (let j = 0; j < count && toolCursor < TOOLS.length; j++) {
      const cardIndex = toolCursor++;
      const tool = TOOLS[cardIndex];
      const angle = (j - (count - 1) / 2) * angleStep;
      const cx = ARC_FOCUS_X - Math.cos(angle) * radius;
      const cz = ARC_FOCUS_Z + Math.sin(angle) * radius;

      const cardGroup = new THREE.Group();
      cardGroup.position.set(cx, y, cz);
      cardGroup.lookAt(ARC_FOCUS_X, ARC_FOCUS_Y, ARC_FOCUS_Z);

      const bezel = new THREE.Mesh(cardBezelGeo, brushedMetalMat);
      const edgeGlow = new THREE.Mesh(cardEdgeGeo, accentEmissiveMat);
      edgeGlow.position.y = 0.83;

      const faceMat = track(
        new THREE.MeshBasicMaterial({
          map: track(
            createToolCardTexture(
              tool,
              initialTheme.uiAccent,
              initialTheme.uiAccent2,
              maxAnisotropy,
              cardIndex
            )
          ),
        })
      );
      toolCardMats.push({ mat: faceMat, tool, index: cardIndex });

      const face = new THREE.Mesh(cardFaceGeo, faceMat);
      face.position.z = 0.07;
      face.layers.enable(1);

      cardGroup.add(bezel, edgeGlow, face);
      toolCardsGroup.add(cardGroup);

      toolCardEntries.push({
        id: tool.id,
        group: cardGroup,
        face,
        basePos: cardGroup.position.clone(),
        baseQuat: cardGroup.quaternion.clone(),
      });

      interactives.push({
        type: 'tool',
        id: tool.id,
        mesh: face,
        hoverGroup: cardGroup,
        baseY: y,
      });
    }
  });
  hqGroup.add(toolCardsGroup);

  // =========================================================================
  // 5. EAST WING: PROJECTS PAVILION & 3D ASYAAI ROBOT SCULPTURE (x=+22, z=-12)
  // =========================================================================
  const projectsGroup = new THREE.Group();
  projectsGroup.position.set(22, 0.24, -12);

  const stage = new THREE.Mesh(
    track(new THREE.CylinderGeometry(4.2, 4.6, 0.5, 24)),
    brushedMetalMat
  );
  stage.position.y = 0.25;
  const stageRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(4.25, 0.08, 10, 36)),
    secondaryEmissiveMat
  );
  stageRing.rotation.x = Math.PI / 2;
  stageRing.position.y = 0.52;
  projectsGroup.add(stage, stageRing);

  const asyaGroup = new THREE.Group();
  asyaGroup.position.set(0, 0.8, 0);

  const torso = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.5, 1.4, 1.1)),
    facadeConcreteMat
  );
  torso.position.y = 1.6;
  const chestCore = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.28, 12, 12)),
    accentEmissiveMat
  );
  chestCore.position.set(0, 1.6, 0.55);

  const head = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.9, 1.3, 1.25)),
    brushedMetalMat
  );
  head.position.y = 3.15;
  const visor = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.55, 0.85, 0.15)),
    track(new THREE.MeshStandardMaterial({ color: '#050814', roughness: 0.15 }))
  );
  visor.position.set(0, 3.15, 0.6);

  const eyeGeo = track(new THREE.SphereGeometry(0.14, 10, 10));
  const eyeL = new THREE.Mesh(eyeGeo, secondaryEmissiveMat);
  eyeL.position.set(-0.36, 3.18, 0.68);
  const eyeR = new THREE.Mesh(eyeGeo, secondaryEmissiveMat);
  eyeR.position.set(0.36, 3.18, 0.68);

  const antStem = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 8)),
    brushedMetalMat
  );
  antStem.position.set(0, 4.05, 0);
  const antBulb = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.16, 10, 10)),
    secondaryEmissiveMat
  );
  antBulb.position.set(0, 4.35, 0);

  const armGeoR = track(new THREE.CylinderGeometry(0.16, 0.16, 1.0, 8));
  const armL = new THREE.Mesh(armGeoR, accentEmissiveMat);
  armL.position.set(-1.05, 1.6, 0);
  const armR = new THREE.Mesh(armGeoR, accentEmissiveMat);
  armR.position.set(1.05, 1.6, 0);

  asyaGroup.add(torso, chestCore, head, visor, eyeL, eyeR, antStem, antBulb, armL, armR);
  const asyaHitbox = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.6, 4.4, 2.0)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  asyaHitbox.position.y = 2.4;
  asyaHitbox.layers.enable(1);
  asyaGroup.add(asyaHitbox);
  asyaGroup.rotation.y = -Math.PI / 3;
  projectsGroup.add(asyaGroup);

  interactives.push({
    type: 'asya',
    id: 'asya-robot',
    mesh: asyaHitbox,
    hoverGroup: asyaGroup,
    baseY: 0.8,
  });

  // Project Showcase Slab (elevated clear of camera zoom sightline, fades on proximity & faces camera on interact)
  const projSlabMat = track(
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 1,
      map: track(
        createPortalLabelTexture(
          'AsyaAI',
          'asyaai.pages.dev',
          initialTheme.uiAccent2,
          maxAnisotropy
        )
      ),
    })
  );
  const projSlab = new THREE.Mesh(
    track(new THREE.BoxGeometry(4.2, 2.2, 0.2)),
    projSlabMat
  );
  projSlab.position.set(3.2, 5.2, -6.5);
  projSlab.rotation.y = -Math.PI / 5;
  projSlab.layers.enable(1);
  const projShimmerGeo = track(new THREE.PlaneGeometry(0.18, 2.04));
  const projShimmerL = new THREE.Mesh(projShimmerGeo, portalEnergyMat);
  projShimmerL.position.set(-2.0, 0, 0.115);
  const projShimmerR = new THREE.Mesh(projShimmerGeo, portalEnergyMat);
  projShimmerR.position.set(2.0, 0, 0.115);
  projSlab.add(projShimmerL, projShimmerR);
  projectsGroup.add(projSlab);

  interactives.push({
    type: 'project',
    id: 'asyaai',
    mesh: projSlab,
    hoverGroup: projSlab,
    baseY: 5.2,
  });

  hqGroup.add(projectsGroup);

  // =========================================================================
  // 6. NORTH MORE ROOM: OPEN COLUMN-FREE ATRIUM (Rotunda pillars removed)
  // =========================================================================

  // =========================================================================
  // 6B. 5 INTERACTIVE ROBLOX-STYLE MALE/FEMALE NPCs WITH JOB SHIRT STATUS LABELS
  // =========================================================================
  interface NpcConfig {
    id: NpcRoleId;
    jobLabel: string;
    subRole: string;
    gender: 'male' | 'female';
    variant: 'security' | 'staff' | 'engineer' | 'author' | 'operator' | 'guest';
    pos: [number, number, number];
    baseRotY: number;
    skinHex: string;
    hairHex: string;
    shirtHex: string;
    trimHex: string;
    badgeBgHex: string;
    pantsHex: string;
    shoeHex: string;
    hatColor?: string;
    zoneTrigger: 'outdoor' | 'home' | 'tools' | 'projects' | 'more' | 'infra';
  }

  const NPC_CONFIGS: NpcConfig[] = [
    {
      id: 'outdoor-security',
      jobLabel: 'Security',
      subRole: 'GATE OFFICER',
      gender: 'male',
      variant: 'security',
      pos: [-5.35, 0.24, 14.3],
      baseRotY: 0.36,
      skinHex: '#f1c27d',
      hairHex: '#1e293b',
      shirtHex: '#1e3a5f',
      trimHex: '#fbbf24',
      badgeBgHex: '#0f172a',
      pantsHex: '#0f172a',
      shoeHex: '#111827',
      hatColor: '#0f172a',
      zoneTrigger: 'outdoor',
    },
    {
      id: 'main-staff',
      jobLabel: 'Staff',
      subRole: 'FEMALE HOST',
      gender: 'female',
      variant: 'staff',
      pos: [-5.2, 0.24, -4.4],
      baseRotY: 0.45,
      skinHex: '#fde0c8',
      hairHex: '#3b1d1a',
      shirtHex: '#0f766e',
      trimHex: '#f9a8d4',
      badgeBgHex: '#134e4a',
      pantsHex: '#1e293b',
      shoeHex: '#334155',
      zoneTrigger: 'home',
    },
    {
      id: 'tools-staff',
      jobLabel: 'Staff',
      subRole: 'TOOLS TECH',
      gender: 'male',
      variant: 'staff',
      pos: [-14.6, 0.24, -4.6],
      baseRotY: -0.45,
      skinHex: '#f4c7a1',
      hairHex: '#0f172a',
      shirtHex: '#1d4ed8',
      trimHex: '#38bdf8',
      badgeBgHex: '#0c2461',
      pantsHex: '#1e293b',
      shoeHex: '#0f172a',
      zoneTrigger: 'tools',
    },
    {
      id: 'project-engineer',
      jobLabel: 'Engineer',
      subRole: 'SYSTEMS LEAD',
      gender: 'male',
      variant: 'engineer',
      pos: [30.93, 0.24, -26.8],
      baseRotY: Math.PI / 2,
      skinHex: '#e6b89c',
      hairHex: '#1c1917',
      shirtHex: '#c2410c',
      trimHex: '#fde047',
      badgeBgHex: '#431407',
      pantsHex: '#334155',
      shoeHex: '#1c1917',
      hatColor: '#f8fafc',
      zoneTrigger: 'projects',
    },
    {
      id: 'more-author',
      jobLabel: 'Author',
      subRole: 'BAGASY1AH',
      gender: 'male',
      variant: 'author',
      pos: [-2.8, 11.18, -30.9],
      baseRotY: Math.PI,
      skinHex: '#f5cbb0',
      hairHex: '#111827',
      shirtHex: '#09090b',
      trimHex: '#3f3f46',
      badgeBgHex: '#050507',
      pantsHex: '#050507',
      shoeHex: '#050507',
      zoneTrigger: 'more',
    },
    {
      id: 'operator-m1',
      jobLabel: 'Operator',
      subRole: 'SERVER OPS',
      gender: 'male',
      variant: 'operator',
      pos: [13.57, 0.24, -31.4],
      baseRotY: -Math.PI / 2,
      skinHex: '#f1c27d',
      hairHex: '#0f172a',
      shirtHex: '#0369a1',
      trimHex: '#38bdf8',
      badgeBgHex: '#082f49',
      pantsHex: '#0f172a',
      shoeHex: '#0f172a',
      zoneTrigger: 'infra',
    },
    {
      id: 'operator-m2',
      jobLabel: 'Operator',
      subRole: 'POWER OPS',
      gender: 'male',
      variant: 'operator',
      pos: [26.0, 0.24, -38.4],
      baseRotY: Math.PI,
      skinHex: '#e6b89c',
      hairHex: '#1c1917',
      shirtHex: '#0369a1',
      trimHex: '#38bdf8',
      badgeBgHex: '#082f49',
      pantsHex: '#0f172a',
      shoeHex: '#0f172a',
      zoneTrigger: 'infra',
    },
    {
      id: 'operator-f1',
      jobLabel: 'Operator',
      subRole: 'TOOLS DEV OPS',
      gender: 'female',
      variant: 'operator',
      pos: [2.8, 11.18, -30.9],
      baseRotY: Math.PI,
      skinHex: '#fde0c8',
      hairHex: '#3b1d1a',
      shirtHex: '#0369a1',
      trimHex: '#38bdf8',
      badgeBgHex: '#082f49',
      pantsHex: '#0f172a',
      shoeHex: '#0f172a',
      zoneTrigger: 'infra',
    },
    {
      id: 'operator-f2',
      jobLabel: 'Operator',
      subRole: 'SUPPORT OPS',
      gender: 'female',
      variant: 'operator',
      pos: [30.93, 0.24, -23.4],
      baseRotY: Math.PI / 2,
      skinHex: '#f6d5b8',
      hairHex: '#1e1b18',
      shirtHex: '#0369a1',
      trimHex: '#38bdf8',
      badgeBgHex: '#082f49',
      pantsHex: '#0f172a',
      shoeHex: '#0f172a',
      zoneTrigger: 'infra',
    },
    {
      id: 'guest-left',
      jobLabel: 'Guest',
      subRole: 'LEFT VISITOR',
      gender: 'male',
      variant: 'guest',
      pos: [-17.8, 0.24, 4.75],
      baseRotY: 0,
      skinHex: '#f1c27d',
      hairHex: '#292524',
      shirtHex: '#dc2626',
      trimHex: '#fecaca',
      badgeBgHex: '#7f1d1d',
      pantsHex: '#1e293b',
      shoeHex: '#0f172a',
      zoneTrigger: 'home',
    },
    {
      id: 'guest-right',
      jobLabel: 'Guest',
      subRole: 'RIGHT VISITOR',
      gender: 'female',
      variant: 'guest',
      pos: [21.6, 0.24, 7.48],
      baseRotY: Math.PI,
      skinHex: '#fde0c8',
      hairHex: '#451a03',
      shirtHex: '#ec4899',
      trimHex: '#fce7f3',
      badgeBgHex: '#831843',
      pantsHex: '#1e293b',
      shoeHex: '#111827',
      zoneTrigger: 'home',
    },
    // 8 Seated Desk Staff NPCs occupying unoccupied ToolDev (5) & More Room (3) PCs
    {
      id: 'staff-dev-1',
      jobLabel: 'Staff',
      subRole: 'DEV QA DESK',
      gender: 'female',
      variant: 'staff',
      pos: [-14.8, 0.24, -38.18],
      baseRotY: Math.PI,
      skinHex: '#fde0c8',
      hairHex: '#451a03',
      shirtHex: '#0f766e',
      trimHex: '#5eead4',
      badgeBgHex: '#134e4a',
      pantsHex: '#1e293b',
      shoeHex: '#0f172a',
      zoneTrigger: 'tools',
    },
    {
      id: 'staff-dev-2',
      jobLabel: 'Staff',
      subRole: 'DEV API DESK',
      gender: 'male',
      variant: 'staff',
      pos: [-19.2, 0.24, -38.18],
      baseRotY: Math.PI,
      skinHex: '#f1c27d',
      hairHex: '#1e293b',
      shirtHex: '#1d4ed8',
      trimHex: '#7dd3fc',
      badgeBgHex: '#0c2461',
      pantsHex: '#1e293b',
      shoeHex: '#111827',
      zoneTrigger: 'tools',
    },
    {
      id: 'staff-dev-3',
      jobLabel: 'Staff',
      subRole: 'UI BUILDER',
      gender: 'female',
      variant: 'staff',
      pos: [-23.6, 0.24, -38.18],
      baseRotY: Math.PI,
      skinHex: '#f6d5b8',
      hairHex: '#1c1917',
      shirtHex: '#0f766e',
      trimHex: '#67e8f9',
      badgeBgHex: '#134e4a',
      pantsHex: '#1e293b',
      shoeHex: '#0f172a',
      zoneTrigger: 'tools',
    },
    {
      id: 'staff-dev-4',
      jobLabel: 'Staff',
      subRole: 'SCRIPT OPS',
      gender: 'male',
      variant: 'staff',
      pos: [-19.2, 0.24, -32.58],
      baseRotY: Math.PI,
      skinHex: '#e6b89c',
      hairHex: '#0f172a',
      shirtHex: '#1d4ed8',
      trimHex: '#93c5fd',
      badgeBgHex: '#0c2461',
      pantsHex: '#1e293b',
      shoeHex: '#0f172a',
      zoneTrigger: 'tools',
    },
    {
      id: 'staff-dev-5',
      jobLabel: 'Staff',
      subRole: 'CLI TESTER',
      gender: 'female',
      variant: 'staff',
      pos: [-23.6, 0.24, -32.58],
      baseRotY: Math.PI,
      skinHex: '#fde0c8',
      hairHex: '#3b1d1a',
      shirtHex: '#0f766e',
      trimHex: '#5eead4',
      badgeBgHex: '#134e4a',
      pantsHex: '#1e293b',
      shoeHex: '#111827',
      zoneTrigger: 'tools',
    },
    {
      id: 'staff-more-1',
      jobLabel: 'Staff',
      subRole: 'DOCS EDITOR',
      gender: 'male',
      variant: 'staff',
      pos: [-6.8, 0.24, -36.18],
      baseRotY: Math.PI,
      skinHex: '#f1c27d',
      hairHex: '#1e293b',
      shirtHex: '#1d4ed8',
      trimHex: '#7dd3fc',
      badgeBgHex: '#0c2461',
      pantsHex: '#1e293b',
      shoeHex: '#0f172a',
      zoneTrigger: 'more',
    },
    {
      id: 'staff-more-2',
      jobLabel: 'Staff',
      subRole: 'BLOG CURATOR',
      gender: 'female',
      variant: 'staff',
      pos: [6.8, 0.24, -36.18],
      baseRotY: Math.PI,
      skinHex: '#f6d5b8',
      hairHex: '#3b1d1a',
      shirtHex: '#0f766e',
      trimHex: '#67e8f9',
      badgeBgHex: '#134e4a',
      pantsHex: '#1e293b',
      shoeHex: '#111827',
      zoneTrigger: 'more',
    },
    {
      id: 'staff-more-3',
      jobLabel: 'Staff',
      subRole: 'SECURITY ANALYST',
      gender: 'male',
      variant: 'staff',
      pos: [6.8, 0.24, -31.18],
      baseRotY: Math.PI,
      skinHex: '#e6b89c',
      hairHex: '#1c1917',
      shirtHex: '#1d4ed8',
      trimHex: '#93c5fd',
      badgeBgHex: '#0c2461',
      pantsHex: '#1e293b',
      shoeHex: '#0f172a',
      zoneTrigger: 'more',
    },
    {
      id: 'coffee-barista',
      jobLabel: 'Staff',
      subRole: 'BARISTA',
      gender: 'female',
      variant: 'staff',
      pos: [27.6, 0.24, 5.6],
      baseRotY: -Math.PI / 2,
      skinHex: '#f6d5b8',
      hairHex: '#3b1d1a',
      shirtHex: '#78350f',
      trimHex: '#fbbf24',
      badgeBgHex: '#451a03',
      pantsHex: '#1e293b',
      shoeHex: '#0f172a',
      zoneTrigger: 'home',
    },
  ];

  // Shared Roblox NPC body geometries (disposed cleanly on unmount)
  const npcLegGeo = track(new THREE.BoxGeometry(0.42, 0.92, 0.42));
  const npcShoeGeo = track(new THREE.BoxGeometry(0.44, 0.16, 0.5));
  const npcTorsoGeo = track(new THREE.BoxGeometry(0.92, 1.05, 0.52));
  const npcShirtPlateGeo = track(new THREE.PlaneGeometry(0.9, 1.02));
  const npcArmGeo = track(new THREE.BoxGeometry(0.36, 0.96, 0.4));
  const npcHandGeo = track(new THREE.BoxGeometry(0.34, 0.22, 0.36));
  const npcHeadGeo = track(new THREE.BoxGeometry(0.72, 0.72, 0.72));
  const npcFaceGeo = track(new THREE.PlaneGeometry(0.68, 0.68));
  const npcHitGeo = track(new THREE.BoxGeometry(1.5, 3.1, 1.2));

  interface NpcHandle {
    id: NpcRoleId;
    group: THREE.Group;
    legL: THREE.Group;
    legR: THREE.Group;
    armL: THREE.Group;
    armR: THREE.Group;
    headGroup: THREE.Group;
    hitbox: THREE.Mesh;
    baseRotY: number;
    baseY: number;
    zoneTrigger: NpcConfig['zoneTrigger'];
    pulse: number;
    lastStepHalfCycle: number;
  }
  const npcHandles: NpcHandle[] = [];
  const npcTorsoMeshes: THREE.Mesh[] = [];

  NPC_CONFIGS.forEach((cfg) => {
    const npcGroup = new THREE.Group();
    npcGroup.position.set(...cfg.pos);
    npcGroup.rotation.y = cfg.baseRotY;

    const skinMat = track(new THREE.MeshStandardMaterial({ color: cfg.skinHex, roughness: 0.62 }));
    const hairMat = track(new THREE.MeshStandardMaterial({ color: cfg.hairHex, roughness: 0.48 }));
    const shirtBaseMat = track(new THREE.MeshStandardMaterial({ color: cfg.shirtHex, roughness: 0.55 }));
    const pantsMat = track(new THREE.MeshStandardMaterial({ color: cfg.pantsHex, roughness: 0.7 }));
    const shoeMat = track(new THREE.MeshStandardMaterial({ color: cfg.shoeHex, roughness: 0.5 }));
    const sleeveMat = track(new THREE.MeshStandardMaterial({ color: cfg.shirtHex, roughness: 0.52 }));

    const shirtPlateMat = track(
      new THREE.MeshBasicMaterial({
        map: track(
          createNpcShirtTexture(
            {
              jobLabel: cfg.jobLabel,
              shirtHex: cfg.shirtHex,
              trimHex: cfg.trimHex,
              badgeBgHex: cfg.badgeBgHex,
              subRole: cfg.subRole,
            },
            maxAnisotropy
          )
        ),
      })
    );
    const faceMat = track(
      new THREE.MeshBasicMaterial({
        map: track(
          createNpcFaceTexture(
            {
              gender: cfg.gender,
              variant: cfg.variant,
              skinHex: cfg.skinHex,
            },
            maxAnisotropy
          )
        ),
      })
    );

    // Articulated Hip-Pivoted Legs & Shoes (standing flush on y = 0 inside local group)
    const legLPivot = new THREE.Group();
    legLPivot.position.set(-0.24, 1.08, 0);
    const legL = new THREE.Mesh(npcLegGeo, pantsMat);
    legL.position.set(0, -0.46, 0);
    const shoeL = new THREE.Mesh(npcShoeGeo, shoeMat);
    shoeL.position.set(0, -1.0, 0.04);
    legLPivot.add(legL, shoeL);

    const legRPivot = new THREE.Group();
    legRPivot.position.set(0.24, 1.08, 0);
    const legR = new THREE.Mesh(npcLegGeo, pantsMat);
    legR.position.set(0, -0.46, 0);
    const shoeR = new THREE.Mesh(npcShoeGeo, shoeMat);
    shoeR.position.set(0, -1.0, 0.04);
    legRPivot.add(legR, shoeR);

    // Torso with crisp front & back Shirt Status Label Plates
    const torsoMesh = new THREE.Mesh(npcTorsoGeo, shirtBaseMat);
    torsoMesh.position.set(0, 1.62, 0);
    torsoMesh.castShadow = !isSoftwareGl;
    npcTorsoMeshes.push(torsoMesh);

    const chestFront = new THREE.Mesh(npcShirtPlateGeo, shirtPlateMat);
    chestFront.position.set(0, 1.62, 0.268);
    const chestBack = new THREE.Mesh(npcShirtPlateGeo, shirtPlateMat);
    chestBack.position.set(0, 1.62, -0.268);
    chestBack.rotation.y = Math.PI;

    // Articulated Roblox Arms (pivot at shoulders)
    const armLPivot = new THREE.Group();
    armLPivot.position.set(-0.68, 2.04, 0);
    const armLMesh = new THREE.Mesh(npcArmGeo, sleeveMat);
    armLMesh.position.set(0, -0.44, 0);
    const handLMesh = new THREE.Mesh(npcHandGeo, skinMat);
    handLMesh.position.set(0, -0.96, 0);
    armLPivot.add(armLMesh, handLMesh);

    const armRPivot = new THREE.Group();
    armRPivot.position.set(0.68, 2.04, 0);
    const armRMesh = new THREE.Mesh(npcArmGeo, sleeveMat);
    armRMesh.position.set(0, -0.44, 0);
    const handRMesh = new THREE.Mesh(npcHandGeo, skinMat);
    handRMesh.position.set(0, -0.96, 0);
    armRPivot.add(armRMesh, handRMesh);

    // Head + Hair / Role Accessories
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 2.54, 0);
    const headMesh = new THREE.Mesh(npcHeadGeo, skinMat);
    const facePlane = new THREE.Mesh(npcFaceGeo, faceMat);
    facePlane.position.set(0, 0, 0.368);
    headPivot.add(headMesh, facePlane);

    if (cfg.gender === 'female') {
      const hairTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.8, 0.2, 0.8)), hairMat);
      hairTop.position.set(0, 0.36, -0.02);
      const hairBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.8, 0.72, 0.24)), hairMat);
      hairBack.position.set(0, 0.04, -0.32);
      const hairSideL = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.54, 0.6)), hairMat);
      hairSideL.position.set(-0.37, 0.08, -0.08);
      const hairSideR = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.54, 0.6)), hairMat);
      hairSideR.position.set(0.37, 0.08, -0.08);
      const hairRibbon = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.24, 0.14, 0.14)),
        track(new THREE.MeshStandardMaterial({ color: cfg.trimHex, roughness: 0.35 }))
      );
      hairRibbon.position.set(0.32, 0.44, -0.08);
      headPivot.add(hairTop, hairBack, hairSideL, hairSideR, hairRibbon);
    } else if (cfg.variant === 'security' && cfg.hatColor) {
      const hatMat = track(new THREE.MeshStandardMaterial({ color: cfg.hatColor, roughness: 0.45 }));
      const hatCrown = new THREE.Mesh(track(new THREE.BoxGeometry(0.78, 0.24, 0.78)), hatMat);
      hatCrown.position.set(0, 0.4, -0.01);
      const hatBrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.78, 0.07, 0.32)), hatMat);
      hatBrim.position.set(0, 0.3, 0.46);
      const capBadge = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.16, 0.14, 0.06)),
        track(new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.2, metalness: 0.85 }))
      );
      capBadge.position.set(0, 0.42, 0.4);
      headPivot.add(hatCrown, hatBrim, capBadge);
    } else if (cfg.variant === 'engineer' && cfg.hatColor) {
      const helmetMat = track(new THREE.MeshStandardMaterial({ color: cfg.hatColor, roughness: 0.32 }));
      const helmetShell = new THREE.Mesh(track(new THREE.BoxGeometry(0.8, 0.28, 0.82)), helmetMat);
      helmetShell.position.set(0, 0.42, 0);
      const helmetVisor = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.07, 0.3)), helmetMat);
      helmetVisor.position.set(0, 0.3, 0.44);
      headPivot.add(helmetShell, helmetVisor);
    } else if (cfg.variant === 'author') {
      const hairTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.78, 0.22, 0.78)), hairMat);
      hairTop.position.set(0, 0.38, -0.02);
      const hairSweep = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.18, 0.26)), hairMat);
      hairSweep.position.set(-0.08, 0.44, 0.26);
      hairSweep.rotation.z = -0.14;
      const hairBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.74, 0.44, 0.18)), hairMat);
      hairBack.position.set(0, 0.14, -0.34);
      headPivot.add(hairTop, hairSweep, hairBack);
    } else {
      const hairCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.78, 0.2, 0.78)), hairMat);
      hairCap.position.set(0, 0.37, -0.02);
      const headsetBand = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.84, 0.08, 0.14)),
        brushedMetalMat
      );
      headsetBand.position.set(0, 0.48, 0);
      const earL = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.1, 0.24, 0.22)),
        accentEmissiveMat
      );
      earL.position.set(-0.41, 0.04, 0);
      headPivot.add(hairCap, headsetBand, earL);
    }

    // Invisible Layer-1 clickable hitbox covering full NPC height
    const hitbox = new THREE.Mesh(
      npcHitGeo,
      track(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hitbox.position.set(0, 1.55, 0);
    hitbox.layers.enable(1);

    npcGroup.add(
      legLPivot,
      legRPivot,
      torsoMesh,
      chestFront,
      chestBack,
      armLPivot,
      armRPivot,
      headPivot,
      hitbox
    );
    hqGroup.add(npcGroup);

    npcHandles.push({
      id: cfg.id,
      group: npcGroup,
      legL: legLPivot,
      legR: legRPivot,
      armL: armLPivot,
      armR: armRPivot,
      headGroup: headPivot,
      hitbox,
      baseRotY: cfg.baseRotY,
      baseY: cfg.pos[1],
      zoneTrigger: cfg.zoneTrigger,
      pulse: 0,
      lastStepHalfCycle: 0,
    });

    interactives.push({
      type: 'npc',
      id: cfg.id,
      mesh: hitbox,
      hoverGroup: npcGroup,
      baseY: cfg.pos[1],
    });
  });

  // =========================================================================
  // 6C. INFRASTRUCTURE BAY: 4-UNIT JOINED SERVER RACK, 4-UNIT JOINED ELECTRIC PANEL,
  //     8 SPREAD PCs + DESKS + WHEELED CHAIRS, 4 LOUNGE SOFAS & WOODPANEL PARTITIONS
  // =========================================================================
  const infraWoodMat = track(
    new THREE.MeshStandardMaterial({ color: '#784b2a', roughness: 0.58, metalness: 0.06 })
  );
  const infraDarkFrameMat = track(
    new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.42, metalness: 0.65 })
  );
  const infraCabinetMat = track(
    new THREE.MeshStandardMaterial({ color: '#0b0f19', roughness: 0.38, metalness: 0.72 })
  );
  const infraElectricBodyMat = track(
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.44, metalness: 0.68 })
  );
  const infraHazardMat = track(
    new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.4, metalness: 0.25 })
  );
  const infraSofaFabricMat = track(
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.86, metalness: 0.04 })
  );
  const infraPillowMat = track(
    new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.78, metalness: 0.05 })
  );
  const infraChairPadMat = track(
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.68, metalness: 0.08 })
  );
  const serverFaceMat = track(
    new THREE.MeshBasicMaterial({ map: track(createServerRackTexture(maxAnisotropy)) })
  );
  const electricFaceMat = track(
    new THREE.MeshBasicMaterial({ map: track(createElectricPanelTexture(maxAnisotropy)) })
  );
  const pcScreenMat = track(
    new THREE.MeshBasicMaterial({ map: track(createPcMonitorTexture(maxAnisotropy)) })
  );
  const serverLedCyanMat = track(
    new THREE.MeshStandardMaterial({
      color: '#22d3ee',
      emissive: '#22d3ee',
      emissiveIntensity: 1.4,
      roughness: 0.25,
    })
  );
  const serverLedGreenMat = track(
    new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: '#10b981',
      emissiveIntensity: 1.35,
      roughness: 0.25,
    })
  );

  // 1) RACK SERVER BESAR (4 unit menyatu) at North-East Infra Bay [13.8..20.2, 0.24, -40.3]
  const serverFrameParts: THREE.BufferGeometry[] = [];
  const serverFaceParts: THREE.BufferGeometry[] = [];
  const serverRackCabinetGeo = new THREE.BoxGeometry(1.58, 4.15, 1.38);
  const serverFacePlaneGeo = new THREE.PlaneGeometry(1.44, 3.85);
  const serverBaseGeo = new THREE.BoxGeometry(6.6, 0.18, 1.54);
  const serverBridgeGeo = new THREE.BoxGeometry(6.6, 0.22, 1.48);

  serverFrameParts.push(toMergeable(serverBaseGeo, tmpM.makeTranslation(17.0, 0.338, -40.3)));
  serverFrameParts.push(toMergeable(serverBridgeGeo, tmpM.makeTranslation(17.0, 4.58, -40.3)));

  const serverLedCyanGeo = track(new THREE.BoxGeometry(1.28, 0.06, 0.06));
  const serverLedGreenGeo = track(new THREE.BoxGeometry(0.14, 0.14, 0.06));
  const serverLedCyanInst = new THREE.InstancedMesh(serverLedCyanGeo, serverLedCyanMat, 4);
  const serverLedGreenInst = new THREE.InstancedMesh(serverLedGreenGeo, serverLedGreenMat, 4);

  for (let u = 0; u < 4; u++) {
    const rx = 14.6 + u * 1.6;
    serverFrameParts.push(
      toMergeable(serverRackCabinetGeo, tmpM.makeTranslation(rx, 2.42, -40.3))
    );
    serverFaceParts.push(
      toMergeable(serverFacePlaneGeo, tmpM.makeTranslation(rx, 2.42, -39.595))
    );
    _mPos.set(rx, 4.38, -39.58);
    tmpM.compose(_mPos, _mQuat.identity(), _mScale);
    serverLedCyanInst.setMatrixAt(u, tmpM);

    _mPos.set(rx + 0.56, 4.15, -39.58);
    tmpM.compose(_mPos, _mQuat.identity(), _mScale);
    serverLedGreenInst.setMatrixAt(u, tmpM);
  }
  serverLedCyanInst.instanceMatrix.needsUpdate = true;
  serverLedGreenInst.instanceMatrix.needsUpdate = true;
  serverRackCabinetGeo.dispose();
  serverFacePlaneGeo.dispose();
  serverBaseGeo.dispose();
  serverBridgeGeo.dispose();

  hqGroup.add(
    new THREE.Mesh(mergeTracked(serverFrameParts), infraCabinetMat),
    new THREE.Mesh(mergeTracked(serverFaceParts), serverFaceMat),
    serverLedCyanInst,
    serverLedGreenInst
  );

  // 2) PANEL RACK ELECTRIC (4 unit menyatu) at [22.8..29.2, 0.24, -40.3]
  const elecFrameParts: THREE.BufferGeometry[] = [];
  const elecFaceParts: THREE.BufferGeometry[] = [];
  const elecHazardParts: THREE.BufferGeometry[] = [];
  const elecBodyGeo = new THREE.BoxGeometry(1.58, 3.75, 1.12);
  const elecFaceGeo = new THREE.PlaneGeometry(1.42, 3.46);
  const elecBusbarGeo = new THREE.BoxGeometry(6.58, 0.26, 1.24);
  const elecKickGeo = new THREE.BoxGeometry(6.58, 0.18, 1.28);
  const elecTrimGeo = new THREE.BoxGeometry(6.52, 0.1, 0.08);

  elecFrameParts.push(toMergeable(elecKickGeo, tmpM.makeTranslation(26.0, 0.338, -40.3)));
  elecFrameParts.push(toMergeable(elecBusbarGeo, tmpM.makeTranslation(26.0, 4.22, -40.3)));
  elecHazardParts.push(toMergeable(elecTrimGeo, tmpM.makeTranslation(26.0, 4.08, -39.68)));

  for (let u = 0; u < 4; u++) {
    const ex = 23.6 + u * 1.6;
    elecFrameParts.push(toMergeable(elecBodyGeo, tmpM.makeTranslation(ex, 2.22, -40.3)));
    elecFaceParts.push(toMergeable(elecFaceGeo, tmpM.makeTranslation(ex, 2.22, -39.725)));
  }
  elecBodyGeo.dispose();
  elecFaceGeo.dispose();
  elecBusbarGeo.dispose();
  elecKickGeo.dispose();
  elecTrimGeo.dispose();

  hqGroup.add(
    new THREE.Mesh(mergeTracked(elecFrameParts), infraElectricBodyMat),
    new THREE.Mesh(mergeTracked(elecFaceParts), electricFaceMat),
    new THREE.Mesh(mergeTracked(elecHazardParts), infraHazardMat)
  );

  // Flush UV-scrolling Data Conduit telemetry headers on Server Rack, Electric Rack & Floor 2 Cloud wall
  const conduitParts: THREE.BufferGeometry[] = [];
  const srvConduitGeo = new THREE.BoxGeometry(6.48, 0.14, 0.04);
  conduitParts.push(toMergeable(srvConduitGeo, tmpM.makeTranslation(17.0, 4.585, -39.55)));
  conduitParts.push(toMergeable(srvConduitGeo, tmpM.makeTranslation(26.0, 4.22, -39.67)));
  srvConduitGeo.dispose();
  const cloudBackConduitGeo = new THREE.BoxGeometry(16.8, 0.18, 0.04);
  conduitParts.push(toMergeable(cloudBackConduitGeo, tmpM.makeTranslation(22.2, 11.45, -42.14)));
  cloudBackConduitGeo.dispose();
  hqGroup.add(new THREE.Mesh(mergeTracked(conduitParts), dataConduitMat));

  // 3) CEILING-HEIGHT ROOM PARTITIONS (Cloud Perforated Metal + More/ToolDev High-Transparency Glass),
  //    4 AUTOMATIC SLIDING GLASS DOORS & ACRYLIC RECEPTION/INFO BOARDS (no partition around AI, Reception, Guest Sofas or CardTool!)
  const perforatedMetalTex = track(createPerforatedMetalTexture(maxAnisotropy));
  const perforatedMetalMat = track(
    new THREE.MeshStandardMaterial({
      map: perforatedMetalTex,
      color: initialTheme.dark ? '#94a3b8' : '#64748b',
      roughness: 0.36,
      metalness: 0.72,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
    })
  );
  const partitionGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: initialTheme.buildingGlass,
      metalness: 0.1,
      roughness: 0.12,
      transparent: true,
      opacity: isSoftwareGl ? 0.22 : 0.14,
      envMapIntensity: 0.65,
      side: THREE.FrontSide,
      depthWrite: false,
    })
  );
  const acrylicBoardMat = track(
    new THREE.MeshStandardMaterial({
      map: track(createAcrylicBoardTexture(initialTheme.uiAccent, initialTheme.dark, maxAnisotropy)),
      color: initialTheme.dark ? '#cbd5e1' : '#ffffff',
      roughness: 0.22,
      metalness: 0.06,
      transparent: true,
      opacity: isSoftwareGl ? 0.66 : 0.56,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const ROOM_CEIL_TOP = 23.8;
  const ROOM_FLOOR_TOP = 0.24;
  const ROOM_DOOR_H = 4.36;
  const MEZZANINE_FLOOR_Y = 11.20;

  const perforatedPanelParts: THREE.BufferGeometry[] = [];
  const glassPartitionParts: THREE.BufferGeometry[] = [];
  const roomMullionParts: THREE.BufferGeometry[] = [];
  const unitWallGeo = new THREE.BoxGeometry(1, 1, 0.06);

  const addPartitionSpan = (
    target: 'glass' | 'perforated',
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    yBottom: number,
    yTop: number
  ) => {
    const adjBottom =
      target === 'glass' && Math.abs(yBottom - MEZZANINE_FLOOR_Y) < 0.02
        ? MEZZANINE_FLOOR_Y + 0.015
        : yBottom;
    const adjTop =
      target === 'glass' && Math.abs(yTop - MEZZANINE_FLOOR_Y) < 0.02
        ? MEZZANINE_FLOOR_Y - 0.015
        : yTop;

    const cx = (x1 + x2) * 0.5;
    const cz = (z1 + z2) * 0.5;
    const len = Math.hypot(x2 - x1, z2 - z1);
    const height = Math.max(0.05, adjTop - adjBottom);
    const cy = (adjBottom + adjTop) * 0.5;
    const rotY = Math.atan2(-(z2 - z1), x2 - x1);

    _mPos.set(cx, cy, cz);
    _mEuler.set(0, rotY, 0);
    _mQuat.setFromEuler(_mEuler);
    _mScale.set(len, height, 1);
    const mat4 = tmpM.compose(_mPos, _mQuat, _mScale).clone();
    if (target === 'perforated') {
      const perfPlaneGeo = new THREE.PlaneGeometry(1, 1);
      const uvAttr = perfPlaneGeo.getAttribute('uv') as THREE.BufferAttribute;
      const PERF_UV_SCALE = 0.52;
      for (let i = 0; i < uvAttr.count; i++) {
        uvAttr.setXY(i, uvAttr.getX(i) * len * PERF_UV_SCALE, uvAttr.getY(i) * height * PERF_UV_SCALE);
      }
      uvAttr.needsUpdate = true;
      perforatedPanelParts.push(toMergeable(perfPlaneGeo, mat4));
      perfPlaneGeo.dispose();
    } else {
      glassPartitionParts.push(toMergeable(unitWallGeo, mat4));
    }

    const railH = 0.14;
    const mGeo = new THREE.BoxGeometry(1, railH, 0.14);
    _mScale.set(len, 1, 1);
    // Clean bottom guide rail at Floor 1 or Floor 1 door transom only (never add extra crossing steel bars on Floor 2 glass)
    if (yBottom <= ROOM_FLOOR_TOP + 0.05) {
      _mPos.set(cx, ROOM_FLOOR_TOP + railH * 0.5 + 0.006, cz);
      roomMullionParts.push(toMergeable(mGeo, tmpM.compose(_mPos, _mQuat, _mScale).clone()));
    } else if (yBottom < MEZZANINE_FLOOR_Y - 0.1) {
      // Floor 1 door transom lintel bar
      _mPos.set(cx, yBottom + railH * 0.5, cz);
      roomMullionParts.push(toMergeable(mGeo, tmpM.compose(_mPos, _mQuat, _mScale).clone()));
    }
    mGeo.dispose();
  };

  // A) RACK & PANEL / CLOUD ROOM (Perforated Metal Sheet "Plat Besi Berlubang" to Ceiling — STRICTLY ONLY 1 MAIN DOOR):
  addPartitionSpan('perforated', 11.4, -42.21, 11.4, -29.04, ROOM_FLOOR_TOP, ROOM_CEIL_TOP);
  addPartitionSpan('perforated', 11.44, -29.0, 19.3, -29.0, ROOM_FLOOR_TOP, ROOM_CEIL_TOP);
  addPartitionSpan('perforated', 22.9, -29.0, 33.21, -29.0, ROOM_FLOOR_TOP, ROOM_CEIL_TOP);
  addPartitionSpan('perforated', 19.3, -29.0, 22.9, -29.0, ROOM_FLOOR_TOP + ROOM_DOOR_H, ROOM_CEIL_TOP);

  // B) MORE ROOM (Tightly Sealed High-Transparency Glass to Ceiling — ONLY 1 CENTER FRONT DOOR on F1 + Floor 2 Gudang doorway):
  //    Floor 1: Continuous glass wall (-42.25 .. -22.5) separating More & ToolDev
  //    Floor 2: Split cleanly around more-gudang-m2 connecting door (z = -35.6 .. -32.4, y = 11.20 .. 14.80)
  addPartitionSpan('glass', -11.4, -42.25, -11.4, -22.5, ROOM_FLOOR_TOP, 11.20);
  addPartitionSpan('glass', -11.4, -42.25, -11.4, -35.6, 11.20, ROOM_CEIL_TOP);
  addPartitionSpan('glass', -11.4, -32.4, -11.4, -22.5, 11.20, ROOM_CEIL_TOP);
  addPartitionSpan('glass', -11.4, -35.6, -11.4, -32.4, 11.20 + 3.6, ROOM_CEIL_TOP);
  addPartitionSpan('glass', 11.4, -29.0, 11.4, -22.5, ROOM_FLOOR_TOP, ROOM_CEIL_TOP);
  // Front South glass wall of More Room (ONLY central auto sliding glass door at x = -2.3..2.3)
  addPartitionSpan('glass', -11.4, -22.5, -2.3, -22.5, ROOM_FLOOR_TOP, ROOM_CEIL_TOP);
  addPartitionSpan('glass', 2.3, -22.5, 11.4, -22.5, ROOM_FLOOR_TOP, ROOM_CEIL_TOP);
  addPartitionSpan('glass', -2.3, -22.5, 2.3, -22.5, ROOM_FLOOR_TOP + ROOM_DOOR_H, ROOM_CEIL_TOP);

  // C) TOOLDEV ROOM (Tightly Sealed High-Transparency Glass to Ceiling — door-only structural columns):
  //    Front South glass wall clear north of CardTool row (auto sliding glass door at x = -23.8..-20.2)
  addPartitionSpan('glass', -33.25, -27.2, -23.8, -27.2, ROOM_FLOOR_TOP, ROOM_CEIL_TOP);
  addPartitionSpan('glass', -20.2, -27.2, -11.4, -27.2, ROOM_FLOOR_TOP, ROOM_CEIL_TOP);
  addPartitionSpan('glass', -23.8, -27.2, -20.2, -27.2, ROOM_FLOOR_TOP + ROOM_DOOR_H, ROOM_CEIL_TOP);

  unitWallGeo.dispose();

  const mergedPerforatedWalls = new THREE.Mesh(
    mergeTracked(perforatedPanelParts),
    perforatedMetalMat
  );
  const mergedGlassPartitions = new THREE.Mesh(
    mergeTracked(glassPartitionParts),
    partitionGlassMat
  );
  mergedGlassPartitions.renderOrder = 1;
  const mergedRoomMullions = new THREE.Mesh(
    mergeTracked(roomMullionParts),
    brushedMetalMat
  );
  hqGroup.add(mergedPerforatedWalls, mergedGlassPartitions, mergedRoomMullions);

  // D) AUTOMATIC ROOM SLIDING GLASS DOORS (clean door perimeter frame and bottom guide rail)
  interface AutoRoomDoor {
    id: string;
    cx: number;
    cz: number;
    axis: 'x' | 'z';
    slideSpan: number;
    leftLeaf: THREE.Group;
    rightLeaf: THREE.Group;
    baseOffset: number;
    progress: number;
    baseFloorY: number;
  }
  const autoRoomDoors: AutoRoomDoor[] = [];

  function buildAutoRoomSlidingDoor(
    id: string,
    cx: number,
    cz: number,
    openingWidth: number,
    axis: 'x' | 'z',
    baseFloorY = ROOM_FLOOR_TOP,
    customDoorH = ROOM_DOOR_H
  ) {
    const doorGroup = new THREE.Group();
    doorGroup.position.set(cx, baseFloorY, cz);
    if (axis === 'z') doorGroup.rotation.y = Math.PI / 2;

    const leafW = openingWidth * 0.5;
    const leafH = customDoorH - 0.16;
    const slideSpan = leafW * 0.92;
    const jambH = customDoorH;

    // Kusen pintu (clean door frame strictly at door opening height, no vertical columns stretching up the partition wall)
    const doorJambGeo = track(new THREE.BoxGeometry(0.18, jambH, 0.22));
    const dJambL = new THREE.Mesh(doorJambGeo, brushedMetalMat);
    dJambL.position.set(-openingWidth * 0.5 - 0.09, jambH * 0.5, 0);
    const dJambR = new THREE.Mesh(doorJambGeo, brushedMetalMat);
    dJambR.position.set(openingWidth * 0.5 + 0.09, jambH * 0.5, 0);
    const dTrack = new THREE.Mesh(
      track(new THREE.BoxGeometry(openingWidth + 0.36, 0.16, 0.24)),
      brushedMetalMat
    );
    dTrack.position.set(0, customDoorH - 0.08, 0);

    const makeLeaf = () => {
      const leaf = new THREE.Group();
      const pane = new THREE.Mesh(
        track(new THREE.BoxGeometry(leafW - 0.08, leafH - 0.14, 0.04)),
        liftGlassMat
      );
      pane.position.set(0, leafH * 0.5, 0);
      pane.renderOrder = 2;

      // Clean perimeter frame: top header and bottom guide rail (no vertical stripes)
      const topFrame = new THREE.Mesh(
        track(new THREE.BoxGeometry(leafW, 0.12, 0.08)),
        brushedMetalMat
      );
      topFrame.position.set(0, leafH - 0.06, 0);
      const botFrame = new THREE.Mesh(
        track(new THREE.BoxGeometry(leafW, 0.16, 0.08)),
        brushedMetalMat
      );
      botFrame.position.set(0, 0.08, 0);

      leaf.add(pane, topFrame, botFrame);
      return leaf;
    };

    const baseOffset = leafW * 0.5;
    const leftLeaf = makeLeaf();
    leftLeaf.position.set(-baseOffset, 0, 0.04);
    const rightLeaf = makeLeaf();
    rightLeaf.position.set(baseOffset, 0, -0.04);

    doorGroup.add(dJambL, dJambR, dTrack, leftLeaf, rightLeaf);
    hqGroup.add(doorGroup);

    autoRoomDoors.push({
      id,
      cx,
      cz,
      axis,
      slideSpan,
      leftLeaf,
      rightLeaf,
      baseOffset,
      progress: 0,
      baseFloorY,
    });
  }

  buildAutoRoomSlidingDoor('cloud-front', 21.1, -29.0, 3.6, 'x');
  buildAutoRoomSlidingDoor('more-front', 0, -22.5, 4.6, 'x');
  buildAutoRoomSlidingDoor('tooldev-front', -22.0, -27.2, 3.6, 'x');

  // Partition & wall gypsum removed per user instruction (gypsum strictly on roof/ceiling & curved skylight corners)

  // Floor 2 perimeter concrete-wall corner trim lists inside Gudang, More & Cloud
  const f2BackTrimGeo = new THREE.BoxGeometry(66.2, 0.08, 0.08);
  themeTrimParts.push(toMergeable(f2BackTrimGeo, tmpM.makeTranslation(0, 11.24, -42.16)));
  f2BackTrimGeo.dispose();
  const f2WestTrimGeo = new THREE.BoxGeometry(0.08, 0.08, 15.0);
  themeTrimParts.push(toMergeable(f2WestTrimGeo, tmpM.makeTranslation(-33.16, 11.24, -34.7)));
  f2WestTrimGeo.dispose();
  const f2EastTrimGeo = new THREE.BoxGeometry(0.08, 0.08, 13.2);
  themeTrimParts.push(toMergeable(f2EastTrimGeo, tmpM.makeTranslation(33.16, 11.24, -35.6)));
  f2EastTrimGeo.dispose();

  // Vertical partition accent stripes removed per user request (retaining only door jamb and sliding door leaves)

  // Compact Architectural Room Info Nameplates (small plaques mounted above each room door, NOT cardpanels)
  const roomLabelSpecs = [
    {
      title: 'TOOLDEV ROOM',
      subtitle: 'DEV LAB · 6 PC · LOUNGE',
      pos: [-22.0, 4.92, -26.98] as const,
    },
    {
      title: 'MORE ROOM',
      subtitle: 'DOCS · BLOG · 4 PC',
      pos: [0, 4.92, -22.34] as const,
    },
    {
      title: 'CLOUD ROOM',
      subtitle: 'SERVER & POWER · 2 PC',
      pos: [21.1, 4.92, -28.8] as const,
    },
  ];
  const roomLabelMats: THREE.MeshBasicMaterial[] = [];
  const roomLabelBackGeo = track(new THREE.BoxGeometry(2.68, 0.58, 0.08));
  const roomLabelFaceGeo = track(new THREE.PlaneGeometry(2.58, 0.52));

  roomLabelSpecs.forEach((spec) => {
    const lblMat = track(
      new THREE.MeshBasicMaterial({
        map: track(
          createSmallRoomLabelTexture(
            spec.title,
            spec.subtitle,
            initialTheme.uiAccent,
            initialTheme.dark,
            maxAnisotropy
          )
        ),
      })
    );
    roomLabelMats.push(lblMat);

    const plaqueGroup = new THREE.Group();
    plaqueGroup.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    const backing = new THREE.Mesh(roomLabelBackGeo, brushedMetalMat);
    const faceFront = new THREE.Mesh(roomLabelFaceGeo, lblMat);
    faceFront.position.z = 0.045;
    const faceBack = new THREE.Mesh(roomLabelFaceGeo, lblMat);
    faceBack.position.z = -0.045;
    faceBack.rotation.y = Math.PI;
    plaqueGroup.add(backing, faceFront, faceBack);
    hqGroup.add(plaqueGroup);
  });

  // E) ACRYLIC BOARDS (replacing wooden partitions — Reception Desk shield near Author without blocking Card Info, + More Room flank boards)
  const acrylicBoardSpecs: Array<{
    x: number;
    z: number;
    len: number;
    height: number;
    rotY: number;
  }> = [
    // Low architectural Acrylic Reception Desk Counter Shield in front of main-staff (height 1.56m keeps MORE portal & card info 100% clear)
    { x: -5.2, z: -2.42, len: 2.95, height: 1.56, rotY: 0 },
    { x: -3.72, z: -3.12, len: 1.42, height: 1.56, rotY: Math.PI / 2 },
  ];

  const acrylicFrameParts: THREE.BufferGeometry[] = [];
  const acrylicPanelParts: THREE.BufferGeometry[] = [];
  const acrylicAccentParts: THREE.BufferGeometry[] = [];
  const acRailGeo = new THREE.BoxGeometry(1, 0.08, 0.1);
  const acPostGeo = new THREE.BoxGeometry(0.08, 1, 0.1);
  const acPaneGeo = new THREE.BoxGeometry(1, 1, 0.035);
  const acEdgeGeo = new THREE.BoxGeometry(1, 0.04, 0.08);

  acrylicBoardSpecs.forEach((ab) => {
    _mEuler.set(0, ab.rotY, 0);
    _mQuat.setFromEuler(_mEuler);

    _mPos.set(ab.x, ROOM_FLOOR_TOP + ab.height * 0.5, ab.z);
    _mScale.set(ab.len - 0.12, ab.height - 0.12, 1);
    acrylicPanelParts.push(toMergeable(acPaneGeo, tmpM.compose(_mPos, _mQuat, _mScale).clone()));

    _mPos.set(ab.x, ROOM_FLOOR_TOP + 0.04, ab.z);
    _mScale.set(ab.len, 1, 1);
    acrylicFrameParts.push(toMergeable(acRailGeo, tmpM.compose(_mPos, _mQuat, _mScale).clone()));

    _mPos.set(ab.x, ROOM_FLOOR_TOP + ab.height, ab.z);
    acrylicFrameParts.push(toMergeable(acRailGeo, tmpM.compose(_mPos, _mQuat, _mScale).clone()));

    _mPos.set(ab.x, ROOM_FLOOR_TOP + ab.height + 0.05, ab.z);
    _mScale.set(ab.len - 0.08, 1, 1);
    acrylicAccentParts.push(toMergeable(acEdgeGeo, tmpM.compose(_mPos, _mQuat, _mScale).clone()));

    const dx = Math.cos(ab.rotY) * (ab.len * 0.5);
    const dz = -Math.sin(ab.rotY) * (ab.len * 0.5);
    _mScale.set(1, ab.height, 1);
    _mPos.set(ab.x - dx, ROOM_FLOOR_TOP + ab.height * 0.5, ab.z - dz);
    acrylicFrameParts.push(toMergeable(acPostGeo, tmpM.compose(_mPos, _mQuat, _mScale).clone()));
    _mPos.set(ab.x + dx, ROOM_FLOOR_TOP + ab.height * 0.5, ab.z + dz);
    acrylicFrameParts.push(toMergeable(acPostGeo, tmpM.compose(_mPos, _mQuat, _mScale).clone()));
  });
  acRailGeo.dispose();
  acPostGeo.dispose();
  acPaneGeo.dispose();
  acEdgeGeo.dispose();

  const mergedAcrylicPanels = new THREE.Mesh(
    mergeTracked(acrylicPanelParts),
    acrylicBoardMat
  );
  mergedAcrylicPanels.renderOrder = 2;

  hqGroup.add(
    new THREE.Mesh(mergeTracked(acrylicFrameParts), brushedMetalMat),
    mergedAcrylicPanels,
    new THREE.Mesh(mergeTracked(acrylicAccentParts), accentEmissiveMat)
  );

  // =========================================================================
  // F) MEZZANINE LEVEL (LANTAI 2 MEZANINE ALL ROOMS) & SYMMETRICAL CORNER DIAGONAL L-STAIRS WITH STAIRWELL HOLES
  // =========================================================================
  const MEZZ_REL_Y = MEZZANINE_FLOOR_Y - ROOM_FLOOR_TOP;
  const MEZZANINE_SLAB_THICKNESS = 0.32;
  const mezzanineSlabParts: THREE.BufferGeometry[] = [];
  const mezzanineRailingGlassParts: THREE.BufferGeometry[] = [];
  const mezzanineRailingMetalParts: THREE.BufferGeometry[] = [];
  const stairStepParts: THREE.BufferGeometry[] = [];
  const stairMetalParts: THREE.BufferGeometry[] = [];
  const stairGlassParts: THREE.BufferGeometry[] = [];

  const worldOffset = (
    sx: number,
    sz: number,
    rotY: number,
    lx: number,
    ly: number,
    lz: number,
    extraRotY = 0
  ) => {
    const c = Math.cos(rotY);
    const s = Math.sin(rotY);
    const wx = sx + lx * c + lz * s;
    const wz = sz - lx * s + lz * c;
    _mPos.set(wx, 0.24 + ly, wz);
    _mEuler.set(0, rotY + extraRotY, 0);
    _mQuat.setFromEuler(_mEuler);
    _mScale.set(1, 1, 1);
    return tmpM.compose(_mPos, _mQuat, _mScale).clone();
  };

  interface MezzSlabStrip {
    ix1: number;
    iz1: number;
    ix2: number;
    iz2: number;
  }
  const mezzanineRoomStrips: Record<'gudang' | 'more' | 'cloud', MezzSlabStrip[]> = {
    gudang: [],
    more: [],
    cloud: [],
  };

  // Helper: Registers mezzanine slab bounds per room and extrudes ONE seamless L-cutout slab per room
  // (zero internal seam lines across Floor 2 More, Gudang & Cloud while preserving wall insets & world-space UVs)
  function addMezzanineSlabRect(x1: number, z1: number, x2: number, z2: number) {
    const ix1 = x1 === -33.25 ? -33.21 : x1 === -11.40 || x1 === 11.40 ? x1 + 0.04 : x1;
    const ix2 = x2 === 33.25 ? 33.21 : x2 === -11.40 || x2 === 11.40 ? x2 - 0.04 : x2;
    const iz1 = z1 === -42.25 ? -42.21 : z1;
    const iz2 =
      z2 === -27.20 || z2 === -22.50 || (x1 >= 11.0 && z2 === -29.00) ? z2 - 0.04 : z2;
    const roomKey: 'gudang' | 'more' | 'cloud' =
      ix2 <= -11.0 ? 'gudang' : ix1 >= 11.0 ? 'cloud' : 'more';
    mezzanineRoomStrips[roomKey].push({ ix1, iz1, ix2, iz2 });
  }

  function flushSeamlessMezzanineSlabs() {
    (['gudang', 'more', 'cloud'] as const).forEach((roomKey) => {
      const strips = [...mezzanineRoomStrips[roomKey]].sort((a, b) => a.iz1 - b.iz1);
      if (strips.length === 0) return;

      const rawPts: Array<[number, number]> = [];
      const pushPt = (px: number, py: number) => {
        const last = rawPts[rawPts.length - 1];
        if (last && Math.abs(last[0] - px) < 1e-4 && Math.abs(last[1] - py) < 1e-4) return;
        rawPts.push([px, py]);
      };

      pushPt(strips[0].ix2, -strips[0].iz1);
      for (const st of strips) {
        pushPt(st.ix1, -st.iz1);
        pushPt(st.ix1, -st.iz2);
      }
      for (let i = strips.length - 1; i >= 0; i--) {
        const st = strips[i];
        pushPt(st.ix2, -st.iz2);
        pushPt(st.ix2, -st.iz1);
      }
      if (
        rawPts.length > 1 &&
        Math.abs(rawPts[0][0] - rawPts[rawPts.length - 1][0]) < 1e-4 &&
        Math.abs(rawPts[0][1] - rawPts[rawPts.length - 1][1]) < 1e-4
      ) {
        rawPts.pop();
      }

      const shape = new THREE.Shape();
      shape.moveTo(rawPts[0][0], rawPts[0][1]);
      for (let i = 1; i < rawPts.length; i++) {
        shape.lineTo(rawPts[i][0], rawPts[i][1]);
      }
      shape.closePath();

      const slabGeo = new THREE.ExtrudeGeometry(shape, {
        depth: MEZZANINE_SLAB_THICKNESS,
        bevelEnabled: false,
        steps: 1,
      });
      slabGeo.rotateX(-Math.PI / 2);
      slabGeo.translate(0, MEZZANINE_FLOOR_Y - MEZZANINE_SLAB_THICKNESS, 0);

      const posAttr = slabGeo.getAttribute('position') as THREE.BufferAttribute;
      const normAttr = slabGeo.getAttribute('normal') as THREE.BufferAttribute;
      const uvAttr = slabGeo.getAttribute('uv') as THREE.BufferAttribute;
      const UV_SCALE = 0.15;
      for (let i = 0; i < posAttr.count; i++) {
        const wx = posAttr.getX(i);
        const wy = posAttr.getY(i);
        const wz = posAttr.getZ(i);
        const nx = Math.abs(normAttr.getX(i));
        const ny = Math.abs(normAttr.getY(i));
        if (ny > 0.5) {
          uvAttr.setXY(i, wx * UV_SCALE, wz * UV_SCALE);
        } else if (nx > 0.5) {
          uvAttr.setXY(i, wz * UV_SCALE, wy * UV_SCALE);
        } else {
          uvAttr.setXY(i, wx * UV_SCALE, wy * UV_SCALE);
        }
      }
      uvAttr.needsUpdate = true;

      mezzanineSlabParts.push(toMergeable(slabGeo));
      slabGeo.dispose();
    });
  }

  // Helper: Safety Glass Balustrade with brushed metal top rail (relFloorY is relative to ROOM_FLOOR_TOP)
  function addSafetyRailing(
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    relFloorY: number,
    height = 1.15
  ) {
    const cx = (x1 + x2) * 0.5;
    const cz = (z1 + z2) * 0.5;
    const len = Math.hypot(x2 - x1, z2 - z1);
    const rotY = Math.atan2(-(z2 - z1), x2 - x1);

    const railGeo = new THREE.BoxGeometry(len, 0.08, 0.08);
    const glassGeo = new THREE.BoxGeometry(Math.max(0.1, len - 0.04), height - 0.14, 0.03);
    const railPostGeo = new THREE.BoxGeometry(0.06, height, 0.06);

    mezzanineRailingMetalParts.push(toMergeable(railGeo, worldOffset(cx, cz, rotY, 0, relFloorY + height, 0)));
    mezzanineRailingGlassParts.push(toMergeable(glassGeo, worldOffset(cx, cz, rotY, 0, relFloorY + (height - 0.14) * 0.5 + 0.06, 0)));

    [-len * 0.5, len * 0.5].forEach((px) => {
      mezzanineRailingMetalParts.push(toMergeable(railPostGeo, worldOffset(cx, cz, rotY, px, relFloorY + height * 0.5, 0)));
    });

    railGeo.dispose();
    glassGeo.dispose();
    railPostGeo.dispose();
  }

  // Helper: Symmetrical Corner Diagonal L-Shaped Staircase (2 sloped flights + corner mid-landing + inner glass railing)
  function addDiagonalLStaircase(cfg: {
    cornerX: number;
    cornerZ: number;
    flight1StartX: number;
    flight1StartZ: number;
    flight1EndX: number;
    flight1EndZ: number;
    flight2StartX: number;
    flight2StartZ: number;
    flight2EndX: number;
    flight2EndZ: number;
    yBottom: number;
    yTop: number;
    width?: number;
    railInnerSide1: 1 | -1;
    railInnerSide2: 1 | -1;
  }) {
    const width = cfg.width ?? 1.40;
    const landingSize = 1.50;
    const yMid = (cfg.yBottom + cfg.yTop) * 0.5;
    const STEPS_PER_FLIGHT = 14;

    // 1) Corner Mid-Landing Platform + Support Steel Column
    const landGeo = new THREE.BoxGeometry(landingSize, 0.22, landingSize);
    stairStepParts.push(
      toMergeable(landGeo, tmpM.makeTranslation(cfg.cornerX, yMid - 0.11, cfg.cornerZ))
    );
    landGeo.dispose();

    const colH = yMid - 0.22 - cfg.yBottom;
    const colGeo = new THREE.BoxGeometry(0.18, colH, 0.18);
    stairMetalParts.push(
      toMergeable(colGeo, tmpM.makeTranslation(cfg.cornerX, cfg.yBottom + colH * 0.5, cfg.cornerZ))
    );
    colGeo.dispose();

    const buildFlight = (
      x0: number,
      y0: number,
      z0: number,
      x1: number,
      y1: number,
      z1: number,
      railSide: 1 | -1
    ) => {
      const dx = x1 - x0;
      const dz = z1 - z0;
      const dy = y1 - y0;
      const run = Math.hypot(dx, dz);
      const diagLen = Math.hypot(run, dy);
      const rotY = Math.atan2(-dz, dx);
      const slopeAngle = Math.atan2(dy, run);
      const mx = (x0 + x1) * 0.5;
      const mz = (z0 + z1) * 0.5;
      const my = (y0 + y1) * 0.5;

      const treadDepth = run / STEPS_PER_FLIGHT + 0.04;
      const stepThick = 0.12;
      const stepRise = dy / STEPS_PER_FLIGHT;
      const stepGeo = new THREE.BoxGeometry(treadDepth, stepThick, width);

      for (let s = 0; s < STEPS_PER_FLIGHT; s++) {
        const lx = -run * 0.5 + (s + 0.5) * (run / STEPS_PER_FLIGHT);
        const topY = y0 + (s + 1) * stepRise;
        stairStepParts.push(
          toMergeable(stepGeo, worldOffset(mx, mz, rotY, lx, topY - stepThick * 0.5 - ROOM_FLOOR_TOP, 0))
        );
      }
      stepGeo.dispose();

      // Diagonal Steel Double-Stringers beneath steps
      const stringerGeo = new THREE.BoxGeometry(diagLen, 0.20, 0.08);
      const railBarGeo = new THREE.BoxGeometry(diagLen, 0.07, 0.07);
      const glassSlopeGeo = new THREE.BoxGeometry(diagLen - 0.12, 0.88, 0.03);
      const stairPostGeo = new THREE.BoxGeometry(0.06, 1.08, 0.06);

      const composeFlightRotated = (lx: number, ly: number, lz: number, tiltZ: number) => {
        const yawM = new THREE.Matrix4().makeRotationY(rotY);
        const posM = new THREE.Matrix4().makeTranslation(mx, 0, mz);
        const localM = new THREE.Matrix4().makeTranslation(lx, ly, lz);
        const tiltM = new THREE.Matrix4().makeRotationZ(tiltZ);
        return posM.multiply(yawM).multiply(localM).multiply(tiltM);
      };

      [-width * 0.5 + 0.08, width * 0.5 - 0.08].forEach((sz) => {
        stairMetalParts.push(
          toMergeable(stringerGeo, composeFlightRotated(0, my - 0.16, sz, slopeAngle))
        );
      });

      // Inner Safety Glass + Metal Handrail
      const rz = railSide * (width * 0.5 + 0.04);
      stairMetalParts.push(
        toMergeable(railBarGeo, composeFlightRotated(0, my + 1.05, rz, slopeAngle))
      );
      stairGlassParts.push(
        toMergeable(glassSlopeGeo, composeFlightRotated(0, my + 0.56, rz, slopeAngle))
      );
      [-run * 0.48, 0, run * 0.48].forEach((px, idx) => {
        const py = y0 + (idx * 0.48 + 0.02) * dy + 0.54;
        stairMetalParts.push(
          toMergeable(stairPostGeo, worldOffset(mx, mz, rotY, px, py - ROOM_FLOOR_TOP, rz))
        );
      });

      stringerGeo.dispose();
      railBarGeo.dispose();
      glassSlopeGeo.dispose();
      stairPostGeo.dispose();
    };

    buildFlight(
      cfg.flight1StartX,
      cfg.yBottom,
      cfg.flight1StartZ,
      cfg.flight1EndX,
      yMid,
      cfg.flight1EndZ,
      cfg.railInnerSide1
    );
    buildFlight(
      cfg.flight2StartX,
      yMid,
      cfg.flight2StartZ,
      cfg.flight2EndX,
      cfg.yTop,
      cfg.flight2EndZ,
      cfg.railInnerSide2
    );
  }

  // 1. MEZZANINE SLABS WITH CLEAN L-SHAPED STAIRWELL HOLES ("lubang untuk up/down pada tangga"):
  // A) ToolDev Room Mezzanine (Floor 2 Gudang — SW L-shaped stairwell hole x:-33.25..-27.00, z:-33.45..-27.20)
  addMezzanineSlabRect(-33.25, -42.25, -11.40, -33.45);
  addMezzanineSlabRect(-31.50, -33.45, -11.40, -29.00);
  addMezzanineSlabRect(-27.00, -29.00, -11.40, -27.20);

  // B) More Room Mezzanine (Floor 2 Meeting Area — SW L-shaped stairwell hole x:-11.40..-5.15, z:-28.75..-22.50)
  addMezzanineSlabRect(-11.40, -42.25, 11.40, -28.75);
  addMezzanineSlabRect(-9.65, -28.75, 11.40, -24.25);
  addMezzanineSlabRect(-5.15, -24.25, 11.40, -22.50);

  // C) Cloud Room Mezzanine (Floor 2 Servers — SE mirror L-shaped stairwell hole x:27.00..33.25, z:-35.25..-29.00)
  addMezzanineSlabRect(11.40, -42.25, 33.25, -35.25);
  addMezzanineSlabRect(11.40, -35.25, 31.50, -30.80);
  addMezzanineSlabRect(11.40, -30.80, 27.00, -29.00);

  // 2. SYMMETRICAL CORNER DIAGONAL L-SHAPED STAIRCASES + STAIRWELL HOLE BALUSTRADES:
  // A) ToolDev SW Corner L-Staircase
  addDiagonalLStaircase({
    cornerX: -32.40,
    cornerZ: -28.05,
    flight1StartX: -27.05,
    flight1StartZ: -28.05,
    flight1EndX: -31.65,
    flight1EndZ: -28.05,
    flight2StartX: -32.40,
    flight2StartZ: -28.80,
    flight2EndX: -32.40,
    flight2EndZ: -33.40,
    yBottom: ROOM_FLOOR_TOP,
    yTop: MEZZANINE_FLOOR_Y,
    railInnerSide1: 1,
    railInnerSide2: 1,
  });
  addSafetyRailing(-31.50, -33.45, -31.50, -29.00, MEZZ_REL_Y);
  addSafetyRailing(-31.50, -29.00, -27.00, -29.00, MEZZ_REL_Y);
  addSafetyRailing(-27.00, -29.00, -27.00, -27.20, MEZZ_REL_Y);

  // B) More SW Corner L-Staircase
  addDiagonalLStaircase({
    cornerX: -10.55,
    cornerZ: -23.35,
    flight1StartX: -5.20,
    flight1StartZ: -23.35,
    flight1EndX: -9.80,
    flight1EndZ: -23.35,
    flight2StartX: -10.55,
    flight2StartZ: -24.10,
    flight2EndX: -10.55,
    flight2EndZ: -28.70,
    yBottom: ROOM_FLOOR_TOP,
    yTop: MEZZANINE_FLOOR_Y,
    railInnerSide1: 1,
    railInnerSide2: 1,
  });
  addSafetyRailing(-9.65, -28.75, -9.65, -24.25, MEZZ_REL_Y);
  addSafetyRailing(-9.65, -24.25, -5.15, -24.25, MEZZ_REL_Y);
  addSafetyRailing(-5.15, -24.25, -5.15, -22.50, MEZZ_REL_Y);

  // C) Cloud SE Corner L-Staircase (Mirror Symmetric with ToolDev)
  addDiagonalLStaircase({
    cornerX: 32.40,
    cornerZ: -29.85,
    flight1StartX: 27.05,
    flight1StartZ: -29.85,
    flight1EndX: 31.65,
    flight1EndZ: -29.85,
    flight2StartX: 32.40,
    flight2StartZ: -30.60,
    flight2EndX: 32.40,
    flight2EndZ: -35.20,
    yBottom: ROOM_FLOOR_TOP,
    yTop: MEZZANINE_FLOOR_Y,
    railInnerSide1: -1,
    railInnerSide2: -1,
  });
  addSafetyRailing(31.50, -35.25, 31.50, -30.80, MEZZ_REL_Y);
  addSafetyRailing(31.50, -30.80, 27.00, -30.80, MEZZ_REL_Y);
  addSafetyRailing(27.00, -30.80, 27.00, -29.00, MEZZ_REL_Y);

  // 3. CONNECTING ACCESS DOOR BETWEEN FLOOR 2 MORE & FLOOR 2 TOOLDEV GUDANG:
  //    Door in partition wall at x = -11.4, z = -34.0 at MEZZANINE_FLOOR_Y + flush steel threshold bridge
  buildAutoRoomSlidingDoor('more-gudang-m2', -11.4, -34.0, 3.2, 'z', MEZZANINE_FLOOR_Y, 3.6);
  const doorSillGeo = new THREE.BoxGeometry(0.24, 0.08, 3.2);
  mezzanineRailingMetalParts.push(
    toMergeable(doorSillGeo, tmpM.makeTranslation(-11.4, MEZZANINE_FLOOR_Y - 0.035, -34.0))
  );
  doorSillGeo.dispose();

  // 4. CLOUD ROOM MEZZANINE: 8 SYMMETRICAL FRONT-TO-FRONT SERVERS (4 North + 4 South horizontal side-by-side)
  //    + 1-to-1 OVERHEAD HANGING DROP PIPES ("sambungan pipa gantung atas ke sever 1/1") clear of SE L-staircase
  const cloudM2ServerFrameParts: THREE.BufferGeometry[] = [];
  const cloudM2ServerFaceParts: THREE.BufferGeometry[] = [];
  const cloudM2RearTrimParts: THREE.BufferGeometry[] = [];
  const cloudM2ConduitParts: THREE.BufferGeometry[] = [];
  const cloudM2PipeParts: THREE.BufferGeometry[] = [];
  const cloudM2PipeClampParts: THREE.BufferGeometry[] = [];

  const m2ServerCabinetGeo = new THREE.BoxGeometry(1.58, 4.15, 1.38);
  const m2ServerFaceGeo = new THREE.PlaneGeometry(1.44, 3.85);
  const m2RearLouverGeo = new THREE.BoxGeometry(1.36, 3.65, 0.05);
  const m2RearRibGeo = new THREE.BoxGeometry(0.06, 3.82, 0.06);
  const m2RowBaseGeo = new THREE.BoxGeometry(6.6, 0.18, 1.54);
  const m2RowHeaderGeo = new THREE.BoxGeometry(6.6, 0.22, 1.48);
  const m2RowConduitGeo = new THREE.BoxGeometry(6.48, 0.14, 0.04);

  const m2PipeDropGeo = new THREE.CylinderGeometry(0.085, 0.085, 3.62, 12);
  const m2PipeCollarBaseGeo = new THREE.CylinderGeometry(0.16, 0.19, 0.14, 12);
  const m2PipeClampRingGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.1, 12);
  const m2PipeTeeGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.22, 12);
  const m2OverheadTrunkGeo = new THREE.CylinderGeometry(0.11, 0.11, 6.8, 12);
  m2OverheadTrunkGeo.rotateZ(Math.PI / 2);
  const m2CrossTieGeo = new THREE.CylinderGeometry(0.095, 0.095, 4.6, 12);
  m2CrossTieGeo.rotateX(Math.PI / 2);
  const m2CeilingHangerGeo = new THREE.CylinderGeometry(0.095, 0.095, 4.45, 10);
  const m2CeilingFlangeGeo = new THREE.CylinderGeometry(0.18, 0.16, 0.1, 12);

  const m2RowXSlots = [17.2, 18.8, 20.4, 22.0] as const;
  const m2RowCenterX = 19.6;
  const m2NorthZ = -39.0;
  const m2SouthZ = -34.4;
  const m2TrunkY = 19.35;

  const m2ServerSpecs = [
    // North Row (4 horizontal side-by-side units facing South +Z across central aisle)
    ...m2RowXSlots.map((x) => ({ x, z: m2NorthZ, rotY: 0 })),
    // South Row (4 horizontal side-by-side units facing North -Z front-to-front, completely clear of SE stairs)
    ...m2RowXSlots.map((x) => ({ x, z: m2SouthZ, rotY: Math.PI })),
  ];

  // Unified grounded plinths, top busbar headers, UV conduits & ceiling overhead manifold trunks per row
  [
    { z: m2NorthZ, rotY: 0 },
    { z: m2SouthZ, rotY: Math.PI },
  ].forEach((row) => {
    cloudM2ServerFrameParts.push(
      toMergeable(m2RowBaseGeo, worldOffset(m2RowCenterX, row.z, row.rotY, 0, MEZZ_REL_Y + 0.09, 0)),
      toMergeable(m2RowHeaderGeo, worldOffset(m2RowCenterX, row.z, row.rotY, 0, MEZZ_REL_Y + 4.44, 0))
    );
    cloudM2ConduitParts.push(
      toMergeable(m2RowConduitGeo, worldOffset(m2RowCenterX, row.z, row.rotY, 0, MEZZ_REL_Y + 4.44, 0.75))
    );
    cloudM2PipeParts.push(
      toMergeable(m2OverheadTrunkGeo, tmpM.makeTranslation(m2RowCenterX, m2TrunkY, row.z))
    );
  });

  // Symmetrical transverse overhead bridges & ceiling suspension hangers anchored flush to concrete Cloud ceiling (y = 23.80)
  [17.2, 22.0].forEach((hx) => {
    cloudM2PipeParts.push(
      toMergeable(m2CrossTieGeo, tmpM.makeTranslation(hx, m2TrunkY, (m2NorthZ + m2SouthZ) * 0.5))
    );
    [m2NorthZ, m2SouthZ].forEach((hz) => {
      cloudM2PipeParts.push(
        toMergeable(m2CeilingHangerGeo, tmpM.makeTranslation(hx, 21.575, hz))
      );
      cloudM2PipeClampParts.push(
        toMergeable(m2CeilingFlangeGeo, tmpM.makeTranslation(hx, 23.75, hz))
      );
    });
  });

  const cloudM2LedCyanInst = new THREE.InstancedMesh(serverLedCyanGeo, serverLedCyanMat, m2ServerSpecs.length);
  const cloudM2LedGreenInst = new THREE.InstancedMesh(serverLedGreenGeo, serverLedGreenMat, m2ServerSpecs.length);

  m2ServerSpecs.forEach((srv, idx) => {
    cloudM2ServerFrameParts.push(
      toMergeable(m2ServerCabinetGeo, worldOffset(srv.x, srv.z, srv.rotY, 0, MEZZ_REL_Y + 2.255, 0))
    );
    cloudM2ServerFaceParts.push(
      toMergeable(m2ServerFaceGeo, worldOffset(srv.x, srv.z, srv.rotY, 0, MEZZ_REL_Y + 2.255, 0.705))
    );
    // Crisp rear vent louver & vertical frame detail so looking from bottom Cloud door looks realistic
    cloudM2RearTrimParts.push(
      toMergeable(m2RearLouverGeo, worldOffset(srv.x, srv.z, srv.rotY, 0, MEZZ_REL_Y + 2.255, -0.695)),
      toMergeable(m2RearRibGeo, worldOffset(srv.x, srv.z, srv.rotY, -0.71, MEZZ_REL_Y + 2.255, -0.705)),
      toMergeable(m2RearRibGeo, worldOffset(srv.x, srv.z, srv.rotY, 0.71, MEZZ_REL_Y + 2.255, -0.705))
    );

    // Status LED indicators on front-facing top rail of each server
    const ledFrontZ = srv.rotY === 0 ? srv.z + 0.71 : srv.z - 0.71;
    const ledRightOffsetX = srv.rotY === 0 ? 0.56 : -0.56;
    _mEuler.set(0, srv.rotY, 0);
    _mQuat.setFromEuler(_mEuler);

    _mPos.set(srv.x, MEZZANINE_FLOOR_Y + 4.21, ledFrontZ);
    tmpM.compose(_mPos, _mQuat, _mScale);
    cloudM2LedCyanInst.setMatrixAt(idx, tmpM);

    _mPos.set(srv.x + ledRightOffsetX, MEZZANINE_FLOOR_Y + 3.98, ledFrontZ);
    tmpM.compose(_mPos, _mQuat, _mScale);
    cloudM2LedGreenInst.setMatrixAt(idx, tmpM);

    // Dedicated 1/1 overhead hanging drop pipe from ceiling manifold trunk (y = 19.35) flush into server header (y = 15.73)
    cloudM2PipeParts.push(
      toMergeable(m2PipeDropGeo, tmpM.makeTranslation(srv.x, 17.54, srv.z))
    );
    cloudM2PipeClampParts.push(
      toMergeable(m2PipeTeeGeo, tmpM.makeTranslation(srv.x, m2TrunkY, srv.z)),
      toMergeable(m2PipeClampRingGeo, tmpM.makeTranslation(srv.x, 17.55, srv.z)),
      toMergeable(m2PipeCollarBaseGeo, tmpM.makeTranslation(srv.x, MEZZANINE_FLOOR_Y + 4.58, srv.z))
    );
  });
  cloudM2LedCyanInst.instanceMatrix.needsUpdate = true;
  cloudM2LedGreenInst.instanceMatrix.needsUpdate = true;

  [
    m2ServerCabinetGeo,
    m2ServerFaceGeo,
    m2RearLouverGeo,
    m2RearRibGeo,
    m2RowBaseGeo,
    m2RowHeaderGeo,
    m2RowConduitGeo,
    m2PipeDropGeo,
    m2PipeCollarBaseGeo,
    m2PipeClampRingGeo,
    m2PipeTeeGeo,
    m2OverheadTrunkGeo,
    m2CrossTieGeo,
    m2CeilingHangerGeo,
    m2CeilingFlangeGeo,
  ].forEach((g) => g.dispose());

  // 5. TOOLDEV ROOM MEZZANINE: GUDANG WAREHOUSE (Racks, media/kaset, kardus, kulkas, bar mini, dispenser galon, TV, PS3/PS5, tas, unit HP/tablet)
  const gudangWoodParts: THREE.BufferGeometry[] = [];
  const gudangMetalParts: THREE.BufferGeometry[] = [];
  const gudangApplianceParts: THREE.BufferGeometry[] = [];
  const gudangCardboardParts: THREE.BufferGeometry[] = [];
  const gudangDeviceParts: THREE.BufferGeometry[] = [];

  // A) Lined-Up Heavy Storage Racks (Rack storage berjejer):
  //    West wall row [x = -31.6] + Center Back-to-Back Rack Row [z = -35.8] + South Wall Rack Row [z = -28.2]
  const rackUprightGeo = new THREE.BoxGeometry(0.08, 4.2, 0.08);
  const rackShelfWoodGeo = new THREE.BoxGeometry(1.18, 0.06, 2.2);
  const rackWideShelfGeo = new THREE.BoxGeometry(2.2, 0.06, 1.18);
  const bookRowGeo = new THREE.BoxGeometry(0.28, 0.38, 2.0);
  const cassetteRowGeo = new THREE.BoxGeometry(0.18, 0.22, 2.0);
  const rackCrateGeo = new THREE.BoxGeometry(0.68, 0.46, 0.64);

  // West Wall lined racks (2 bays along Z — clear South of NW corner concrete pilaster & clear North of SW L-staircase upper landing z=-33.40)
  for (let rk = 0; rk < 2; rk++) {
    const rz = -39.5 + rk * 2.4;
    [-1.06, 1.06].forEach((uz) => {
      [-0.55, 0.55].forEach((ux) => {
        gudangMetalParts.push(
          toMergeable(rackUprightGeo, tmpM.makeTranslation(-31.45 + ux, MEZZANINE_FLOOR_Y + 2.1, rz + uz))
        );
      });
    });
    for (let lvl = 1; lvl <= 4; lvl++) {
      const sy = MEZZANINE_FLOOR_Y + lvl * 0.95;
      gudangWoodParts.push(toMergeable(rackShelfWoodGeo, tmpM.makeTranslation(-31.45, sy, rz)));
      if (lvl === 1 || lvl === 2) {
        gudangWoodParts.push(toMergeable(bookRowGeo, tmpM.makeTranslation(-31.45, sy + 0.22, rz)));
      } else if (lvl === 3) {
        gudangWoodParts.push(toMergeable(cassetteRowGeo, tmpM.makeTranslation(-31.45, sy + 0.14, rz)));
      }
    }
  }

  // Center Gudang lined-up rack row (3 bays berjejer along X, clear landing corridor West of -24.7)
  [-23.6, -21.0, -18.4].forEach((rx) => {
    const rz = -35.8;
    [-1.06, 1.06].forEach((ux) => {
      [-0.55, 0.55].forEach((uz) => {
        gudangMetalParts.push(
          toMergeable(rackUprightGeo, tmpM.makeTranslation(rx + ux, MEZZANINE_FLOOR_Y + 2.1, rz + uz))
        );
      });
    });
    for (let lvl = 1; lvl <= 4; lvl++) {
      const sy = MEZZANINE_FLOOR_Y + lvl * 0.95;
      gudangWoodParts.push(toMergeable(rackWideShelfGeo, tmpM.makeTranslation(rx, sy, rz)));
      if (lvl <= 3) {
        gudangCardboardParts.push(
          toMergeable(rackCrateGeo, tmpM.makeTranslation(rx - 0.52, sy + 0.26, rz)),
          toMergeable(rackCrateGeo, tmpM.makeTranslation(rx + 0.52, sy + 0.26, rz))
        );
      }
    }
  });

  // South Wall lined-up rack row (4 bays berjejer cleanly East of SW stairwell hole x=-27.0)
  [-23.2, -20.6, -18.0, -15.4].forEach((rx) => {
    const rz = -28.2;
    [-1.06, 1.06].forEach((ux) => {
      [-0.55, 0.55].forEach((uz) => {
        gudangMetalParts.push(
          toMergeable(rackUprightGeo, tmpM.makeTranslation(rx + ux, MEZZANINE_FLOOR_Y + 2.1, rz + uz))
        );
      });
    });
    for (let lvl = 1; lvl <= 4; lvl++) {
      const sy = MEZZANINE_FLOOR_Y + lvl * 0.95;
      gudangWoodParts.push(toMergeable(rackWideShelfGeo, tmpM.makeTranslation(rx, sy, rz)));
      if (lvl === 1 || lvl === 2) {
        gudangCardboardParts.push(
          toMergeable(rackCrateGeo, tmpM.makeTranslation(rx - 0.48, sy + 0.26, rz)),
          toMergeable(rackCrateGeo, tmpM.makeTranslation(rx + 0.48, sy + 0.26, rz))
        );
      } else if (lvl === 3) {
        gudangDeviceParts.push(toMergeable(rackCrateGeo, tmpM.makeTranslation(rx, sy + 0.26, rz)));
      }
    }
  });

  // Large Gudang Furniture: Heavy Industrial Workbench + Tall Double-Door Steel Cabinets + Cargo Pallet
  const workbenchTopGeo = new THREE.BoxGeometry(3.4, 0.14, 1.45);
  const workbenchLegGeo = new THREE.BoxGeometry(0.14, 1.05, 1.32);
  gudangWoodParts.push(toMergeable(workbenchTopGeo, tmpM.makeTranslation(-15.2, MEZZANINE_FLOOR_Y + 1.12, -31.0)));
  [-1.5, 1.5].forEach((lx) => {
    gudangMetalParts.push(toMergeable(workbenchLegGeo, tmpM.makeTranslation(-15.2 + lx, MEZZANINE_FLOOR_Y + 0.525, -31.0)));
  });

  const steelCabBodyGeo = new THREE.BoxGeometry(1.42, 3.6, 0.92);
  const steelCabDoorGeo = new THREE.BoxGeometry(0.66, 3.35, 0.06);
  [-14.6, -13.0].forEach((cx) => {
    gudangMetalParts.push(toMergeable(steelCabBodyGeo, tmpM.makeTranslation(cx, MEZZANINE_FLOOR_Y + 1.8, -41.5)));
    gudangApplianceParts.push(
      toMergeable(steelCabDoorGeo, tmpM.makeTranslation(cx - 0.34, MEZZANINE_FLOOR_Y + 1.8, -41.02)),
      toMergeable(steelCabDoorGeo, tmpM.makeTranslation(cx + 0.34, MEZZANINE_FLOOR_Y + 1.8, -41.02))
    );
  });

  const palletBaseGeo = new THREE.BoxGeometry(2.1, 0.18, 1.65);
  const cargoBigGeo = new THREE.BoxGeometry(0.92, 0.88, 0.84);
  gudangWoodParts.push(toMergeable(palletBaseGeo, tmpM.makeTranslation(-27.8, MEZZANINE_FLOOR_Y + 0.09, -37.8)));
  gudangCardboardParts.push(
    toMergeable(cargoBigGeo, tmpM.makeTranslation(-28.28, MEZZANINE_FLOOR_Y + 0.62, -37.8)),
    toMergeable(cargoBigGeo, tmpM.makeTranslation(-27.30, MEZZANINE_FLOOR_Y + 0.62, -37.8)),
    toMergeable(cargoBigGeo, tmpM.makeTranslation(-27.8, MEZZANINE_FLOOR_Y + 1.5, -37.8))
  );

  rackUprightGeo.dispose();
  rackShelfWoodGeo.dispose();
  rackWideShelfGeo.dispose();
  bookRowGeo.dispose();
  cassetteRowGeo.dispose();
  rackCrateGeo.dispose();
  workbenchTopGeo.dispose();
  workbenchLegGeo.dispose();
  steelCabBodyGeo.dispose();
  steelCabDoorGeo.dispose();
  palletBaseGeo.dispose();
  cargoBigGeo.dispose();

  // B) Stacked Cardboard Storage Boxes (Kardus)
  const boxLargeGeo = new THREE.BoxGeometry(0.88, 0.72, 0.78);
  const boxMedGeo = new THREE.BoxGeometry(0.68, 0.54, 0.62);
  const boxSmallGeo = new THREE.BoxGeometry(0.52, 0.42, 0.48);
  const tapeGeo = new THREE.BoxGeometry(0.08, 0.02, 0.8);

  const kardusStacks = [
    { x: -28.2, z: -40.5, y: MEZZANINE_FLOOR_Y + 0.36, geo: boxLargeGeo },
    { x: -28.2, z: -40.5, y: MEZZANINE_FLOOR_Y + 0.72 + 0.27, geo: boxMedGeo },
    { x: -26.9, z: -40.5, y: MEZZANINE_FLOOR_Y + 0.36, geo: boxLargeGeo },
    { x: -26.9, z: -40.5, y: MEZZANINE_FLOOR_Y + 0.72 + 0.21, geo: boxSmallGeo },
    { x: -25.6, z: -40.5, y: MEZZANINE_FLOOR_Y + 0.27, geo: boxMedGeo },
  ];
  kardusStacks.forEach((ks) => {
    gudangCardboardParts.push(toMergeable(ks.geo, tmpM.makeTranslation(ks.x, ks.y, ks.z)));
  });
  boxLargeGeo.dispose();
  boxMedGeo.dispose();
  boxSmallGeo.dispose();
  tapeGeo.dispose();

  // C) Refrigerator 2-Door (Kulkas)
  const fridgeBodyGeo = new THREE.BoxGeometry(1.05, 2.25, 0.95);
  const fridgeDoorUpperGeo = new THREE.BoxGeometry(1.02, 0.82, 0.08);
  const fridgeDoorLowerGeo = new THREE.BoxGeometry(1.02, 1.34, 0.08);
  const fridgeHandleGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.38, 8);
  const fx = -17.5;
  const fz = -40.5;
  gudangApplianceParts.push(toMergeable(fridgeBodyGeo, tmpM.makeTranslation(fx, MEZZANINE_FLOOR_Y + 1.125, fz)));
  gudangApplianceParts.push(toMergeable(fridgeDoorUpperGeo, tmpM.makeTranslation(fx, MEZZANINE_FLOOR_Y + 1.80, fz + 0.51)));
  gudangApplianceParts.push(toMergeable(fridgeDoorLowerGeo, tmpM.makeTranslation(fx, MEZZANINE_FLOOR_Y + 0.69, fz + 0.51)));
  gudangMetalParts.push(toMergeable(fridgeHandleGeo, tmpM.makeTranslation(fx + 0.44, MEZZANINE_FLOOR_Y + 1.60, fz + 0.58)));
  gudangMetalParts.push(toMergeable(fridgeHandleGeo, tmpM.makeTranslation(fx + 0.44, MEZZANINE_FLOOR_Y + 0.93, fz + 0.58)));
  fridgeBodyGeo.dispose();
  fridgeDoorUpperGeo.dispose();
  fridgeDoorLowerGeo.dispose();
  fridgeHandleGeo.dispose();

  // D) Mini Bar Counter + Water Dispenser (Dispenser Galon)
  const barMiniBaseGeo = new THREE.BoxGeometry(2.8, 1.05, 0.9);
  const barMiniTopGeo = new THREE.BoxGeometry(2.96, 0.1, 1.05);
  gudangWoodParts.push(toMergeable(barMiniBaseGeo, tmpM.makeTranslation(-21.8, MEZZANINE_FLOOR_Y + 0.525, -40.5)));
  gudangApplianceParts.push(toMergeable(barMiniTopGeo, tmpM.makeTranslation(-21.8, MEZZANINE_FLOOR_Y + 1.10, -40.5)));

  // Dispenser body & translucent blue water gallon (galon)
  const dispBaseGeo = new THREE.BoxGeometry(0.48, 1.02, 0.48);
  const dispGallonGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.54, 12);
  const dispTapGeo = new THREE.BoxGeometry(0.04, 0.06, 0.06);
  gudangApplianceParts.push(toMergeable(dispBaseGeo, tmpM.makeTranslation(-20.8, MEZZANINE_FLOOR_Y + 1.15 + 0.51, -40.5)));
  gudangApplianceParts.push(toMergeable(dispGallonGeo, tmpM.makeTranslation(-20.8, MEZZANINE_FLOOR_Y + 1.15 + 1.02 + 0.27, -40.5)));
  gudangMetalParts.push(toMergeable(dispTapGeo, tmpM.makeTranslation(-20.84, MEZZANINE_FLOOR_Y + 1.15 + 0.65, -40.2)));
  gudangMetalParts.push(toMergeable(dispTapGeo, tmpM.makeTranslation(-20.76, MEZZANINE_FLOOR_Y + 1.15 + 0.65, -40.2)));
  dispBaseGeo.dispose();
  dispGallonGeo.dispose();
  dispTapGeo.dispose();
  barMiniBaseGeo.dispose();
  barMiniTopGeo.dispose();

  // E) TV Wall Mount, PS3, PS5, Tas (Backpacks), and Unit HP / Tablets
  const gudangScreenParts: THREE.BufferGeometry[] = [];
  const tvFrameGeo = new THREE.BoxGeometry(2.4, 1.45, 0.08);
  const tvScreenGeo = new THREE.PlaneGeometry(2.32, 1.37);
  gudangMetalParts.push(toMergeable(tvFrameGeo, tmpM.makeTranslation(-22.0, MEZZANINE_FLOOR_Y + 3.2, -42.15)));
  gudangScreenParts.push(toMergeable(tvScreenGeo, tmpM.makeTranslation(-22.0, MEZZANINE_FLOOR_Y + 3.2, -42.10)));

  // PS3 & PS5
  const ps3Geo = new THREE.BoxGeometry(0.38, 0.11, 0.32);
  const ps5Geo = new THREE.BoxGeometry(0.44, 0.12, 0.34);
  const ps5WingGeo = new THREE.BoxGeometry(0.46, 0.14, 0.04);
  gudangDeviceParts.push(toMergeable(ps3Geo, tmpM.makeTranslation(-22.8, MEZZANINE_FLOOR_Y + 1.20, -40.4)));
  gudangApplianceParts.push(toMergeable(ps5Geo, tmpM.makeTranslation(-22.2, MEZZANINE_FLOOR_Y + 1.21, -40.4)));
  gudangApplianceParts.push(toMergeable(ps5WingGeo, tmpM.makeTranslation(-22.2, MEZZANINE_FLOOR_Y + 1.21, -40.21)));
  gudangApplianceParts.push(toMergeable(ps5WingGeo, tmpM.makeTranslation(-22.2, MEZZANINE_FLOOR_Y + 1.21, -40.59)));

  // Unit HP (Smartphones) & Tablets on mini bar
  const hpPhoneGeo = new THREE.BoxGeometry(0.09, 0.012, 0.18);
  const hpTabletGeo = new THREE.BoxGeometry(0.24, 0.014, 0.34);
  gudangDeviceParts.push(toMergeable(hpPhoneGeo, tmpM.makeTranslation(-21.2, MEZZANINE_FLOOR_Y + 1.16, -40.35)));
  gudangDeviceParts.push(toMergeable(hpTabletGeo, tmpM.makeTranslation(-21.4, MEZZANINE_FLOOR_Y + 1.16, -40.55)));

  // Backpacks / Tas (2 units)
  const tasBodyGeo = new THREE.BoxGeometry(0.42, 0.58, 0.28);
  const tasPocketGeo = new THREE.BoxGeometry(0.34, 0.28, 0.12);
  gudangCardboardParts.push(toMergeable(tasBodyGeo, tmpM.makeTranslation(-24.5, MEZZANINE_FLOOR_Y + 0.29, -40.5)));
  gudangCardboardParts.push(toMergeable(tasPocketGeo, tmpM.makeTranslation(-24.5, MEZZANINE_FLOOR_Y + 0.21, -40.32)));
  gudangCardboardParts.push(toMergeable(tasBodyGeo, tmpM.makeTranslation(-25.2, MEZZANINE_FLOOR_Y + 0.29, -40.5)));
  tasBodyGeo.dispose();
  tasPocketGeo.dispose();
  tvFrameGeo.dispose();
  tvScreenGeo.dispose();
  ps3Geo.dispose();
  ps5Geo.dispose();
  ps5WingGeo.dispose();
  hpPhoneGeo.dispose();
  hpTabletGeo.dispose();

  // 6. MORE ROOM MEZZANINE: FULL MEETING AREA (Meja besar + 10 kursi + 10 laptop + unit HP + proyektor besar + papan tulis putih + bar mini + sofa)
  const whiteboardMat = track(
    new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      roughness: 0.24,
      metalness: 0.04,
    })
  );
  const moreBarCounterMat = track(
    new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.26,
      metalness: 0.08,
    })
  );
  const meetingWoodParts: THREE.BufferGeometry[] = [];
  const meetingMetalParts: THREE.BufferGeometry[] = [];
  const meetingScreenParts: THREE.BufferGeometry[] = [];
  const meetingSeatParts: THREE.BufferGeometry[] = [];
  const meetingWhiteboardParts: THREE.BufferGeometry[] = [];
  const meetingCounterTopParts: THREE.BufferGeometry[] = [];

  // A) Large Conference Table (7.2m x 2.2m, NPC knee-height clearance top at 1.34m above Mezzanine)
  const confTableTopGeo = new THREE.BoxGeometry(7.2, 0.12, 2.2);
  const confTablePillarGeo = new THREE.CylinderGeometry(0.22, 0.26, 1.24, 12);
  const confTableBaseGeo = new THREE.BoxGeometry(1.6, 0.08, 1.2);
  meetingWoodParts.push(toMergeable(confTableTopGeo, tmpM.makeTranslation(0, MEZZANINE_FLOOR_Y + 1.34, -32.4)));
  [-2.2, 2.2].forEach((px) => {
    meetingMetalParts.push(toMergeable(confTablePillarGeo, tmpM.makeTranslation(px, MEZZANINE_FLOOR_Y + 0.66, -32.4)));
    meetingMetalParts.push(toMergeable(confTableBaseGeo, tmpM.makeTranslation(px, MEZZANINE_FLOOR_Y + 0.04, -32.4)));
  });
  confTableTopGeo.dispose();
  confTablePillarGeo.dispose();
  confTableBaseGeo.dispose();

  // B) 10 Conference Chairs + 10 Open Laptops + Unit HP (5 North side facing South, 5 South side facing North)
  const confChairSeatGeo = new THREE.BoxGeometry(0.92, 0.14, 0.84);
  const confChairBackGeo = new THREE.BoxGeometry(0.92, 0.94, 0.12);
  const confChairStemGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.72, 8);
  const confChairBaseGeo = new THREE.CylinderGeometry(0.36, 0.38, 0.06, 10);
  const laptopBaseGeo = new THREE.BoxGeometry(0.52, 0.025, 0.36);
  const laptopScreenGeo = new THREE.BoxGeometry(0.52, 0.34, 0.024);
  const laptopDisplayPlaneGeo = new THREE.PlaneGeometry(0.48, 0.30);
  const confHpGeo = new THREE.BoxGeometry(0.11, 0.016, 0.22);

  const confChairSpots: Array<{ x: number; z: number; rotY: number }> = [
    // 5 North side chairs (backrest North at -Z, facing South toward table)
    { x: -2.8, z: -33.9, rotY: 0 },
    { x: -1.4, z: -33.9, rotY: 0 },
    { x: 0, z: -33.9, rotY: 0 },
    { x: 1.4, z: -33.9, rotY: 0 },
    { x: 2.8, z: -33.9, rotY: 0 },
    // 5 South side chairs (backrest South at +Z, facing North toward table)
    { x: -2.8, z: -30.9, rotY: Math.PI },
    { x: -1.4, z: -30.9, rotY: Math.PI },
    { x: 0, z: -30.9, rotY: Math.PI },
    { x: 1.4, z: -30.9, rotY: Math.PI },
    { x: 2.8, z: -30.9, rotY: Math.PI },
  ];

  confChairSpots.forEach((ch, idx) => {
    // Chair grounded cleanly on MEZZANINE_FLOOR_Y (seat top at MEZZANINE_FLOOR_Y + 0.85, matching NPC seated thigh bottom)
    meetingSeatParts.push(toMergeable(confChairSeatGeo, worldOffset(ch.x, ch.z, ch.rotY, 0, MEZZ_REL_Y + 0.78, 0)));
    meetingSeatParts.push(toMergeable(confChairBackGeo, worldOffset(ch.x, ch.z, ch.rotY, 0, MEZZ_REL_Y + 1.28, -0.38)));
    meetingMetalParts.push(toMergeable(confChairStemGeo, worldOffset(ch.x, ch.z, ch.rotY, 0, MEZZ_REL_Y + 0.38, 0)));
    meetingMetalParts.push(toMergeable(confChairBaseGeo, worldOffset(ch.x, ch.z, ch.rotY, 0, MEZZ_REL_Y + 0.03, 0)));

    // Laptop on table directly facing this chair
    const lapZ = ch.rotY === 0 ? -33.05 : -31.75;
    const lapRotY = ch.rotY === 0 ? Math.PI : 0;
    meetingMetalParts.push(toMergeable(laptopBaseGeo, worldOffset(ch.x, lapZ, lapRotY, 0, MEZZ_REL_Y + 1.41, 0)));
    meetingMetalParts.push(toMergeable(laptopScreenGeo, worldOffset(ch.x, lapZ, lapRotY, 0, MEZZ_REL_Y + 1.58, -0.17)));
    meetingScreenParts.push(toMergeable(laptopDisplayPlaneGeo, worldOffset(ch.x, lapZ, lapRotY, 0, MEZZ_REL_Y + 1.58, -0.155)));

    // Unit HP (Smartphone) beside laptop
    if (idx % 2 === 0) {
      meetingMetalParts.push(toMergeable(confHpGeo, worldOffset(ch.x + 0.38, lapZ, lapRotY, 0, MEZZ_REL_Y + 1.41, 0)));
    }
  });
  confChairSeatGeo.dispose();
  confChairBackGeo.dispose();
  confChairStemGeo.dispose();
  confChairBaseGeo.dispose();
  laptopBaseGeo.dispose();
  laptopScreenGeo.dispose();
  laptopDisplayPlaneGeo.dispose();
  confHpGeo.dispose();

  // C) Giant Projector Screen / Monitor on North wall [z = -42.15]
  const projScreenGeo = new THREE.PlaneGeometry(6.4, 3.2);
  const projFrameGeo = new THREE.BoxGeometry(6.6, 3.4, 0.1);
  meetingMetalParts.push(toMergeable(projFrameGeo, tmpM.makeTranslation(0, MEZZANINE_FLOOR_Y + 3.8, -42.15)));
  meetingScreenParts.push(toMergeable(projScreenGeo, tmpM.makeTranslation(0, MEZZANINE_FLOOR_Y + 3.8, -42.08)));
  projScreenGeo.dispose();
  projFrameGeo.dispose();

  // D) Extended Whiteboard (Papan Tulis Putih) along platbesi East wall [x = 11.22, z = -42.05..-29.15, reaching NE corner]
  const wbBoardGeo = new THREE.PlaneGeometry(12.9, 2.1);
  const wbFrameGeo = new THREE.BoxGeometry(13.05, 2.25, 0.08);
  const wbTrayGeo = new THREE.BoxGeometry(12.9, 0.04, 0.14);
  meetingMetalParts.push(toMergeable(wbFrameGeo, worldOffset(11.22, -35.6, -Math.PI / 2, 0, MEZZ_REL_Y + 2.8, 0)));
  meetingWhiteboardParts.push(toMergeable(wbBoardGeo, worldOffset(11.22, -35.6, -Math.PI / 2, 0, MEZZ_REL_Y + 2.8, 0.045)));
  meetingMetalParts.push(toMergeable(wbTrayGeo, worldOffset(11.22, -35.6, -Math.PI / 2, 0, MEZZ_REL_Y + 1.72, 0.07)));
  wbBoardGeo.dispose();
  wbFrameGeo.dispose();
  wbTrayGeo.dispose();

  // E) Mini Bar Counter in More Mezzanine [x = 7.5, z = -25.2] with stone countertop, 2 stools & coffee equipment
  const moreBarBaseGeo = new THREE.BoxGeometry(3.2, 1.05, 0.9);
  const moreBarTopGeo = new THREE.BoxGeometry(3.35, 0.1, 1.05);
  const moreBarStoolStemGeo = new THREE.CylinderGeometry(0.04, 0.045, 0.78, 8);
  const moreBarStoolBaseGeo = new THREE.CylinderGeometry(0.26, 0.28, 0.05, 10);
  const moreBarStoolSeatGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12);
  const moreBrewerGeo = new THREE.BoxGeometry(0.46, 0.52, 0.38);
  const moreMugGeo = new THREE.CylinderGeometry(0.065, 0.055, 0.14, 10);

  meetingWoodParts.push(toMergeable(moreBarBaseGeo, tmpM.makeTranslation(7.5, MEZZANINE_FLOOR_Y + 0.525, -25.2)));
  meetingCounterTopParts.push(toMergeable(moreBarTopGeo, tmpM.makeTranslation(7.5, MEZZANINE_FLOOR_Y + 1.10, -25.2)));
  meetingMetalParts.push(toMergeable(moreBrewerGeo, tmpM.makeTranslation(8.45, MEZZANINE_FLOOR_Y + 1.41, -25.2)));
  [6.6, 7.1].forEach((mx) => {
    meetingWhiteboardParts.push(toMergeable(moreMugGeo, tmpM.makeTranslation(mx, MEZZANINE_FLOOR_Y + 1.22, -25.35)));
  });
  [6.8, 8.2].forEach((sx) => {
    meetingMetalParts.push(
      toMergeable(moreBarStoolBaseGeo, tmpM.makeTranslation(sx, MEZZANINE_FLOOR_Y + 0.025, -26.25)),
      toMergeable(moreBarStoolStemGeo, tmpM.makeTranslation(sx, MEZZANINE_FLOOR_Y + 0.42, -26.25))
    );
    meetingSeatParts.push(
      toMergeable(moreBarStoolSeatGeo, tmpM.makeTranslation(sx, MEZZANINE_FLOOR_Y + 0.84, -26.25))
    );
  });
  moreBarBaseGeo.dispose();
  moreBarTopGeo.dispose();
  moreBarStoolStemGeo.dispose();
  moreBarStoolBaseGeo.dispose();
  moreBarStoolSeatGeo.dispose();
  moreBrewerGeo.dispose();
  moreMugGeo.dispose();

  // F) Meeting Breakout Lounge Sofa + Low Coffee Table in More Mezzanine [x = -1.8, z = -25.2, clear of SW stairwell & z=-29.3 walkway]
  const meetSofaBaseGeo = new THREE.BoxGeometry(3.6, 0.44, 1.35);
  const meetSofaBackGeo = new THREE.BoxGeometry(3.6, 0.95, 0.28);
  const meetSofaArmGeo = new THREE.BoxGeometry(0.28, 0.72, 1.35);
  const meetSofaLegGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.18, 8);
  const meetTableTopGeo = new THREE.BoxGeometry(2.1, 0.09, 0.88);
  const meetTableLegGeo = new THREE.BoxGeometry(0.08, 0.52, 0.08);
  meetingSeatParts.push(
    toMergeable(meetSofaBaseGeo, tmpM.makeTranslation(-1.8, MEZZANINE_FLOOR_Y + 0.34, -25.2)),
    toMergeable(meetSofaBackGeo, tmpM.makeTranslation(-1.8, MEZZANINE_FLOOR_Y + 0.92, -24.65)),
    toMergeable(meetSofaArmGeo, tmpM.makeTranslation(-3.46, MEZZANINE_FLOOR_Y + 0.52, -25.2)),
    toMergeable(meetSofaArmGeo, tmpM.makeTranslation(-0.14, MEZZANINE_FLOOR_Y + 0.52, -25.2))
  );
  [-3.42, -0.18].forEach((lx) => {
    [-25.72, -24.68].forEach((lz) => {
      meetingMetalParts.push(toMergeable(meetSofaLegGeo, tmpM.makeTranslation(lx, MEZZANINE_FLOOR_Y + 0.09, lz)));
    });
  });
  meetingWoodParts.push(toMergeable(meetTableTopGeo, tmpM.makeTranslation(-1.8, MEZZANINE_FLOOR_Y + 0.56, -26.85)));
  [-2.68, -0.92].forEach((tx) => {
    [-27.18, -26.52].forEach((tz) => {
      meetingMetalParts.push(toMergeable(meetTableLegGeo, tmpM.makeTranslation(tx, MEZZANINE_FLOOR_Y + 0.26, tz)));
    });
  });
  meetSofaBaseGeo.dispose();
  meetSofaBackGeo.dispose();
  meetSofaArmGeo.dispose();
  meetSofaLegGeo.dispose();
  meetTableTopGeo.dispose();
  meetTableLegGeo.dispose();

  // Add all Mezzanine structural, diagonal L-staircases & furniture meshes to hqGroup
  flushSeamlessMezzanineSlabs();
  const mergedStairGlass = new THREE.Mesh(mergeTracked(stairGlassParts), liftGlassMat);
  mergedStairGlass.renderOrder = 2;
  const mergedMezzanineRailingGlass = new THREE.Mesh(
    mergeTracked(mezzanineRailingGlassParts),
    liftGlassMat
  );
  mergedMezzanineRailingGlass.renderOrder = 2;
  hqGroup.add(
    new THREE.Mesh(mergeTracked(mezzanineSlabParts), mezzanineFloorMat),
    new THREE.Mesh(mergeTracked(mezzanineRailingMetalParts), brushedMetalMat),
    mergedMezzanineRailingGlass,
    new THREE.Mesh(mergeTracked(stairStepParts), infraWoodMat),
    new THREE.Mesh(mergeTracked(stairMetalParts), brushedMetalMat),
    mergedStairGlass,
    new THREE.Mesh(mergeTracked(cloudM2ServerFrameParts), infraCabinetMat),
    new THREE.Mesh(mergeTracked(cloudM2ServerFaceParts), serverFaceMat),
    new THREE.Mesh(mergeTracked(cloudM2RearTrimParts), infraElectricBodyMat),
    new THREE.Mesh(mergeTracked(cloudM2ConduitParts), dataConduitMat),
    new THREE.Mesh(mergeTracked(cloudM2PipeParts), infraDarkFrameMat),
    new THREE.Mesh(mergeTracked(cloudM2PipeClampParts), brushedMetalMat),
    cloudM2LedCyanInst,
    cloudM2LedGreenInst,
    new THREE.Mesh(mergeTracked(gudangWoodParts), infraWoodMat),
    new THREE.Mesh(mergeTracked(gudangMetalParts), brushedMetalMat),
    new THREE.Mesh(mergeTracked(gudangApplianceParts), infraElectricBodyMat),
    new THREE.Mesh(mergeTracked(gudangCardboardParts), infraWoodMat),
    new THREE.Mesh(mergeTracked(gudangDeviceParts), infraDarkFrameMat),
    new THREE.Mesh(mergeTracked(gudangScreenParts), pcScreenMat),
    new THREE.Mesh(mergeTracked(meetingWoodParts), infraWoodMat),
    new THREE.Mesh(mergeTracked(meetingMetalParts), brushedMetalMat),
    new THREE.Mesh(mergeTracked(meetingScreenParts), pcScreenMat),
    new THREE.Mesh(mergeTracked(meetingSeatParts), infraSofaFabricMat),
    new THREE.Mesh(mergeTracked(meetingWhiteboardParts), whiteboardMat),
    new THREE.Mesh(mergeTracked(meetingCounterTopParts), moreBarCounterMat),
    new THREE.Mesh(mergeTracked(gypsumDetailParts), gypsumMat),
    new THREE.Mesh(mergeTracked(themeTrimParts), themeTrimMat),
    new THREE.Mesh(mergeTracked(themeTrimSecParts), themeTrimSecMat),
    new THREE.Mesh(mergeTracked(skylightCoveLampParts), lampEmissiveMat)
  );

  // 4) 16 NPC-PROPORTIONED PC WORKSTATIONS + DESKS + 15 ANIMATED SWIVEL CHAIRS (Receptionist has no PC chair):
  //    Cloud (2 near Rack & Panel, clear of door & SE L-stair) + More (4) + ToolDev (6) + Gallery (1) + Support (1 relocated to AI Wing beside Lead Engineer) + Reception (1, noChair) + AI Wing (1) = 16
  const workstationSpots: Array<{ x: number; z: number; rotY: number; noChair?: boolean }> = [
    // Cloud / Rack & Panel Room (2 corner desks tucked against opposite side plate & wall, clear of SE L-stair & door)
    { x: 12.35, z: -31.4, rotY: Math.PI / 2 },
    { x: 32.15, z: -37.6, rotY: -Math.PI / 2 },
    // More Room (4 stations: 2 West + 2 East, column-free open vista)
    { x: -6.8, z: -37.4, rotY: 0 },
    { x: -6.8, z: -32.4, rotY: 0 },
    { x: 6.8, z: -37.4, rotY: 0 },
    { x: 6.8, z: -32.4, rotY: 0 },
    // ToolDev Room (6 stations: 3 North row + 3 Mid row, clear of NW corner sofa)
    { x: -14.8, z: -39.4, rotY: 0 },
    { x: -19.2, z: -39.4, rotY: 0 },
    { x: -23.6, z: -39.4, rotY: 0 },
    { x: -14.8, z: -33.8, rotY: 0 },
    { x: -19.2, z: -33.8, rotY: 0 },
    { x: -23.6, z: -33.8, rotY: 0 },
    // Gallery SW Desk (1) & Support Desk (1 relocated to NE AI Wing corner parallel beside Lead Engineer facing East wall)
    { x: -22.2, z: -0.8, rotY: Math.PI / 2 },
    { x: 32.15, z: -23.4, rotY: -Math.PI / 2 },
    // Receptionist Desk (1) at main-staff [-5.2, -4.4] — standing reception counter (no PC chair)
    { x: -5.2, z: -3.18, rotY: Math.PI, noChair: true },
    // AI Wing Corner Desk (1) parallel facing East concrete wall (Lead Engineer 22s PC station)
    { x: 32.15, z: -26.8, rotY: -Math.PI / 2 },
  ];

  const getChairSpot = (ws: { x: number; z: number; rotY: number }): readonly [number, number] => [
    ws.x + 1.22 * Math.sin(ws.rotY),
    ws.z + 1.22 * Math.cos(ws.rotY),
  ];

  const deskWoodParts: THREE.BufferGeometry[] = [];
  const deskMetalParts: THREE.BufferGeometry[] = [];
  const pcChassisParts: THREE.BufferGeometry[] = [];
  const pcScreenParts: THREE.BufferGeometry[] = [];
  const pcCyanParts: THREE.BufferGeometry[] = [];

  // Desk & PC dimensions calibrated to 2.94m Roblox NPCs (under-desk knee clearance >= 1.28m, monitor at eye line ~2.0m)
  const deskTopGeo = new THREE.BoxGeometry(2.75, 0.11, 1.32);
  const deskLegGeo = new THREE.BoxGeometry(0.11, 1.29, 1.2);
  const monStandGeo = new THREE.BoxGeometry(0.2, 0.38, 0.12);
  const monBaseGeo = new THREE.BoxGeometry(0.56, 0.045, 0.34);
  const monBezelGeo = new THREE.BoxGeometry(1.48, 0.88, 0.07);
  const monScreenGeo = new THREE.PlaneGeometry(1.38, 0.78);
  const towerGeo = new THREE.BoxGeometry(0.38, 0.8, 0.72);
  const towerStripGeo = new THREE.BoxGeometry(0.045, 0.66, 0.045);
  const kbGeo = new THREE.BoxGeometry(0.74, 0.04, 0.26);
  const mouseGeo = new THREE.BoxGeometry(0.14, 0.04, 0.2);

  // Shared tracked swivel chair geometries (animated per workstation following active NPC)
  const seatPadGeo = track(new THREE.BoxGeometry(1.18, 0.14, 1.02));
  const backPadGeo = track(new THREE.BoxGeometry(1.14, 1.12, 0.14));
  const armRestGeo = track(new THREE.BoxGeometry(0.12, 0.08, 0.64));
  const stemGeo = track(new THREE.CylinderGeometry(0.065, 0.075, 0.56, 8));
  const starArmGeo = track(new THREE.BoxGeometry(1.06, 0.06, 0.1));
  const casterWheelGeo = track(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 8));
  casterWheelGeo.rotateZ(Math.PI / 2);

  interface PcChairHandle {
    group: THREE.Group;
    seatPivot: THREE.Group;
    baseX: number;
    baseZ: number;
    baseRotY: number;
    pullOffset: number;
    swivelY: number;
  }
  const pcChairs: PcChairHandle[] = [];

  workstationSpots.forEach((ws) => {
    // Desk (Meja)
    deskWoodParts.push(toMergeable(deskTopGeo, worldOffset(ws.x, ws.z, ws.rotY, 0, 1.34, 0)));
    deskMetalParts.push(toMergeable(deskLegGeo, worldOffset(ws.x, ws.z, ws.rotY, -1.28, 0.645, 0)));
    deskMetalParts.push(toMergeable(deskLegGeo, worldOffset(ws.x, ws.z, ws.rotY, 1.28, 0.645, 0)));

    // PC Unit: Wide Monitor + Tower + Keyboard + Mouse scaled for NPC
    pcChassisParts.push(toMergeable(monBaseGeo, worldOffset(ws.x, ws.z, ws.rotY, -0.12, 1.415, -0.34)));
    pcChassisParts.push(toMergeable(monStandGeo, worldOffset(ws.x, ws.z, ws.rotY, -0.12, 1.6, -0.37)));
    pcChassisParts.push(toMergeable(monBezelGeo, worldOffset(ws.x, ws.z, ws.rotY, -0.12, 1.98, -0.34)));
    pcScreenParts.push(toMergeable(monScreenGeo, worldOffset(ws.x, ws.z, ws.rotY, -0.12, 1.98, -0.295)));
    pcChassisParts.push(toMergeable(towerGeo, worldOffset(ws.x, ws.z, ws.rotY, 1.02, 1.795, -0.16)));
    pcCyanParts.push(toMergeable(towerStripGeo, worldOffset(ws.x, ws.z, ws.rotY, 1.02, 1.795, 0.21)));
    pcChassisParts.push(toMergeable(kbGeo, worldOffset(ws.x, ws.z, ws.rotY, -0.18, 1.415, 0.28)));
    pcChassisParts.push(toMergeable(mouseGeo, worldOffset(ws.x, ws.z, ws.rotY, 0.42, 1.415, 0.28)));

    if (ws.noChair) return;

    // Dynamic Swivel Office Chair (Kursi Roda Animasi Follow NPC)
    const [chairX, chairZ] = getChairSpot(ws);
    const chairGroup = new THREE.Group();
    chairGroup.position.set(chairX, 0.24, chairZ);
    chairGroup.rotation.y = ws.rotY;

    const stem = new THREE.Mesh(stemGeo, brushedMetalMat);
    stem.position.set(0, 0.43, 0);
    const starA = new THREE.Mesh(starArmGeo, brushedMetalMat);
    starA.position.set(0, 0.15, 0);
    starA.rotation.y = 0.2;
    const starB = new THREE.Mesh(starArmGeo, brushedMetalMat);
    starB.position.set(0, 0.15, 0);
    starB.rotation.y = Math.PI / 2 + 0.2;
    chairGroup.add(stem, starA, starB);

    const wheelOffsets: Array<[number, number]> = [
      [-0.44, -0.08],
      [0.44, 0.08],
      [-0.08, 0.44],
      [0.08, -0.44],
    ];
    wheelOffsets.forEach(([wx, wz]) => {
      const wMesh = new THREE.Mesh(casterWheelGeo, infraDarkFrameMat);
      wMesh.position.set(wx, 0.07, wz);
      chairGroup.add(wMesh);
    });

    const seatPivot = new THREE.Group();
    const seatMesh = new THREE.Mesh(seatPadGeo, infraChairPadMat);
    seatMesh.position.set(0, 0.78, 0);
    const backMesh = new THREE.Mesh(backPadGeo, infraChairPadMat);
    backMesh.position.set(0, 1.38, 0.46);
    const armLMesh = new THREE.Mesh(armRestGeo, infraDarkFrameMat);
    armLMesh.position.set(-0.62, 1.1, 0);
    const armRMesh = new THREE.Mesh(armRestGeo, infraDarkFrameMat);
    armRMesh.position.set(0.62, 1.1, 0);
    seatPivot.add(seatMesh, backMesh, armLMesh, armRMesh);

    chairGroup.add(seatPivot);
    hqGroup.add(chairGroup);

    pcChairs.push({
      group: chairGroup,
      seatPivot,
      baseX: chairX,
      baseZ: chairZ,
      baseRotY: ws.rotY,
      pullOffset: 0,
      swivelY: 0,
    });
  });

  deskTopGeo.dispose();
  deskLegGeo.dispose();
  monStandGeo.dispose();
  monBaseGeo.dispose();
  monBezelGeo.dispose();
  monScreenGeo.dispose();
  towerGeo.dispose();
  towerStripGeo.dispose();
  kbGeo.dispose();
  mouseGeo.dispose();

  hqGroup.add(
    new THREE.Mesh(mergeTracked(deskWoodParts), infraWoodMat),
    new THREE.Mesh(mergeTracked(deskMetalParts), infraDarkFrameMat),
    new THREE.Mesh(mergeTracked(pcChassisParts), infraCabinetMat),
    new THREE.Mesh(mergeTracked(pcScreenParts), pcScreenMat),
    new THREE.Mesh(mergeTracked(pcCyanParts), serverLedCyanMat)
  );

  // 5) 4 NPC-PROPORTIONED MODERN LOUNGE SOFAS + COFFEE TABLES (ToolDev Sofa placed cleanly in NW corner)
  const sofaSpecs: Array<{ x: number; z: number; rotY: number }> = [
    { x: -17.8, z: 4.6, rotY: 0 }, // South-West Lounge
    { x: 20.8, z: 7.8, rotY: Math.PI }, // South-East Lounge (shifted to wall, facing main lobby area)
    { x: -29.0, z: -39.8, rotY: 0 }, // North-West Corner DevTool Studio Lounge
    { x: 30.2, z: -2.5, rotY: -Math.PI / 2 }, // East Break Lounge
  ];

  const sofaFabricParts: THREE.BufferGeometry[] = [];
  const sofaPillowParts: THREE.BufferGeometry[] = [];
  const sofaLegParts: THREE.BufferGeometry[] = [];
  const sofaTableWoodParts: THREE.BufferGeometry[] = [];

  // Generous 4.36m sofa span so two 1.72m-wide Roblox NPCs sit side-by-side without clipping
  const sofaBaseGeo = new THREE.BoxGeometry(4.36, 0.46, 1.52);
  const sofaBackGeo = new THREE.BoxGeometry(4.36, 1.08, 0.3);
  const sofaArmGeo = new THREE.BoxGeometry(0.32, 0.84, 1.52);
  const sofaCushionGeo = new THREE.BoxGeometry(1.18, 0.2, 1.24);
  const sofaPillowGeo = new THREE.BoxGeometry(0.56, 0.5, 0.22);
  const sofaLegGeo = new THREE.CylinderGeometry(0.065, 0.05, 0.22, 6);
  const coffeeTopGeo = new THREE.BoxGeometry(2.4, 0.1, 1.12);
  const coffeeLegGeo = new THREE.BoxGeometry(0.1, 0.72, 0.96);

  sofaSpecs.forEach((sf) => {
    sofaFabricParts.push(toMergeable(sofaBaseGeo, worldOffset(sf.x, sf.z, sf.rotY, 0, 0.45, 0)));
    sofaFabricParts.push(toMergeable(sofaBackGeo, worldOffset(sf.x, sf.z, sf.rotY, 0, 1.06, -0.61)));
    sofaFabricParts.push(toMergeable(sofaArmGeo, worldOffset(sf.x, sf.z, sf.rotY, -2.02, 0.78, 0)));
    sofaFabricParts.push(toMergeable(sofaArmGeo, worldOffset(sf.x, sf.z, sf.rotY, 2.02, 0.78, 0)));

    [-1.2, 0, 1.2].forEach((cx) => {
      sofaFabricParts.push(toMergeable(sofaCushionGeo, worldOffset(sf.x, sf.z, sf.rotY, cx, 0.76, 0.08)));
    });
    sofaPillowParts.push(toMergeable(sofaPillowGeo, worldOffset(sf.x, sf.z, sf.rotY, -1.48, 1.12, -0.32, 0.25)));
    sofaPillowParts.push(toMergeable(sofaPillowGeo, worldOffset(sf.x, sf.z, sf.rotY, 1.48, 1.12, -0.32, -0.25)));

    [
      [-1.92, -0.6],
      [1.92, -0.6],
      [-1.92, 0.6],
      [1.92, 0.6],
    ].forEach(([lx, lz]) => {
      sofaLegParts.push(toMergeable(sofaLegGeo, worldOffset(sf.x, sf.z, sf.rotY, lx, 0.11, lz)));
    });

    // Paired NPC-scaled walnut & dark steel coffee table
    sofaTableWoodParts.push(toMergeable(coffeeTopGeo, worldOffset(sf.x, sf.z, sf.rotY, 0, 0.76, 2.25)));
    sofaLegParts.push(toMergeable(coffeeLegGeo, worldOffset(sf.x, sf.z, sf.rotY, -1.02, 0.36, 2.25)));
    sofaLegParts.push(toMergeable(coffeeLegGeo, worldOffset(sf.x, sf.z, sf.rotY, 1.02, 0.36, 2.25)));
  });

  sofaBaseGeo.dispose();
  sofaBackGeo.dispose();
  sofaArmGeo.dispose();
  sofaCushionGeo.dispose();
  sofaPillowGeo.dispose();
  sofaLegGeo.dispose();
  coffeeTopGeo.dispose();
  coffeeLegGeo.dispose();

  hqGroup.add(
    new THREE.Mesh(mergeTracked(sofaFabricParts), infraSofaFabricMat),
    new THREE.Mesh(mergeTracked(sofaPillowParts), infraPillowMat),
    new THREE.Mesh(mergeTracked(sofaLegParts), brushedMetalMat),
    new THREE.Mesh(mergeTracked(sofaTableWoodParts), infraWoodMat)
  );

  // 6) LARGE GUEST COFFEE BAR & DETAILED LOUNGE DECORATIONS (SE Guest Corner: x = 24.1..33.1, z = 2.1..8.9)
  const coffeeCounterTopMat = track(
    new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.2, metalness: 0.08 })
  );
  const coffeeChromeMat = track(
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.16, metalness: 0.88 })
  );
  const coffeeLeatherMat = track(
    new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.68, metalness: 0.05 })
  );
  const coffeeCeramicMat = track(
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25, metalness: 0.05 })
  );
  const coffeeBrassMat = track(
    new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.24, metalness: 0.82 })
  );
  const coffeePastryMat = track(
    new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.62, metalness: 0.04 })
  );
  const coffeeFoliageMat = track(
    new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.56, metalness: 0.04 })
  );
  const coffeeWarmGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: '#fde68a',
      emissive: '#f59e0b',
      emissiveIntensity: 1.25,
      roughness: 0.22,
    })
  );
  const coffeeMenuMat = track(
    new THREE.MeshBasicMaterial({
      map: track(createCoffeeBarMenuTexture(initialTheme.uiAccent, initialTheme.dark, maxAnisotropy)),
    })
  );

  const barWoodParts: THREE.BufferGeometry[] = [];
  const barTopParts: THREE.BufferGeometry[] = [];
  const barDarkMetalParts: THREE.BufferGeometry[] = [];
  const barChromeParts: THREE.BufferGeometry[] = [];
  const barLeatherParts: THREE.BufferGeometry[] = [];
  const barCeramicParts: THREE.BufferGeometry[] = [];
  const barBrassParts: THREE.BufferGeometry[] = [];
  const barPastryParts: THREE.BufferGeometry[] = [];
  const barFoliageParts: THREE.BufferGeometry[] = [];
  const barGlowParts: THREE.BufferGeometry[] = [];
  const barGlassParts: THREE.BufferGeometry[] = [];

  // L-shaped Main Guest Coffee Counter (x=25.8, z=5.8) + South Return (x=27.9, z=8.0) + Backbar Credenza (x=32.15, z=5.8)
  const mainKickGeo = new THREE.BoxGeometry(1.12, 0.16, 5.28);
  const mainBodyGeo = new THREE.BoxGeometry(1.2, 1.22, 5.4);
  const mainTopGeo = new THREE.BoxGeometry(1.48, 0.12, 5.62);
  const mainLedGeo = new THREE.BoxGeometry(0.06, 0.05, 5.36);
  const slatGeo = new THREE.BoxGeometry(0.05, 1.14, 0.12);

  barDarkMetalParts.push(toMergeable(mainKickGeo, worldOffset(25.8, 5.8, 0, 0, 0.08, 0)));
  barWoodParts.push(toMergeable(mainBodyGeo, worldOffset(25.8, 5.8, 0, 0, 0.77, 0)));
  barTopParts.push(toMergeable(mainTopGeo, worldOffset(25.8, 5.8, 0, -0.06, 1.44, 0)));
  barGlowParts.push(toMergeable(mainLedGeo, worldOffset(25.8, 5.8, 0, -0.66, 1.35, 0)));
  for (let sz = -2.52; sz <= 2.52; sz += 0.24) {
    barWoodParts.push(toMergeable(slatGeo, worldOffset(25.8, 5.8, 0, -0.62, 0.77, sz)));
  }

  // South L-Return Wing (clean non-overlapping edge-to-edge join with main counter)
  const retKickGeo = new THREE.BoxGeometry(3.0, 0.16, 1.04);
  const retBodyGeo = new THREE.BoxGeometry(3.1, 1.22, 1.12);
  const retTopGeo = new THREE.BoxGeometry(3.12, 0.12, 1.34);
  barDarkMetalParts.push(toMergeable(retKickGeo, worldOffset(27.9, 8.0, 0, 0, 0.08, 0)));
  barWoodParts.push(toMergeable(retBodyGeo, worldOffset(27.95, 8.0, 0, 0, 0.77, 0)));
  barTopParts.push(toMergeable(retTopGeo, worldOffset(28.04, 8.0, 0, 0, 1.44, -0.04)));

  // Backbar Credenza anchored flush against East Wall (x = 33.25 inner wall)
  const backBodyGeo = new THREE.BoxGeometry(1.12, 1.28, 5.4);
  const backTopGeo = new THREE.BoxGeometry(1.22, 0.1, 5.5);
  barWoodParts.push(toMergeable(backBodyGeo, worldOffset(32.69, 5.8, 0, 0, 0.64, 0)));
  barTopParts.push(toMergeable(backTopGeo, worldOffset(32.64, 5.8, 0, 0, 1.33, 0)));

  // 4 High Bar Stools along West Customer Side of Bar (x = 24.15; seat top 1.17m world, backrest clear behind NPC)
  const stoolBaseGeo = new THREE.CylinderGeometry(0.32, 0.34, 0.05, 14);
  const stoolStemGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.76, 10);
  const stoolFootRingGeo = new THREE.TorusGeometry(0.25, 0.025, 8, 18);
  stoolFootRingGeo.rotateX(Math.PI / 2);
  const stoolSeatGeo = new THREE.CylinderGeometry(0.34, 0.32, 0.14, 14);
  const stoolBackGeo = new THREE.BoxGeometry(0.1, 0.34, 0.56);

  [3.7, 5.05, 6.4, 7.75].forEach((sz) => {
    barChromeParts.push(toMergeable(stoolBaseGeo, worldOffset(24.15, sz, 0, 0, 0.025, 0)));
    barChromeParts.push(toMergeable(stoolStemGeo, worldOffset(24.15, sz, 0, 0, 0.43, 0)));
    barChromeParts.push(toMergeable(stoolFootRingGeo, worldOffset(24.15, sz, 0, 0, 0.3, 0)));
    barLeatherParts.push(toMergeable(stoolSeatGeo, worldOffset(24.15, sz, 0, 0, 0.86, 0)));
    barLeatherParts.push(toMergeable(stoolBackGeo, worldOffset(24.15, sz, 0, -0.34, 1.07, 0)));
  });

  // Commercial 2-Group Espresso Machine + Flush Cup Stack (counter surface ly = 1.50, machine top = 2.14)
  const espBaseGeo = new THREE.BoxGeometry(0.68, 0.12, 0.96);
  const espBodyGeo = new THREE.BoxGeometry(0.56, 0.52, 0.9);
  const espGroupGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.16, 10);
  const espHandleGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.28, 8);
  espHandleGeo.rotateZ(Math.PI / 2);
  const cupGeo = new THREE.CylinderGeometry(0.065, 0.05, 0.13, 10);

  barDarkMetalParts.push(toMergeable(espBaseGeo, worldOffset(25.85, 4.45, 0, 0, 1.56, 0)));
  barChromeParts.push(toMergeable(espBodyGeo, worldOffset(25.85, 4.45, 0, 0.05, 1.88, 0)));
  [-0.22, 0.22].forEach((gz) => {
    barChromeParts.push(toMergeable(espGroupGeo, worldOffset(25.85, 4.45, 0, -0.24, 1.88, gz)));
    barDarkMetalParts.push(toMergeable(espHandleGeo, worldOffset(25.85, 4.45, 0, -0.34, 1.78, gz)));
  });
  [-0.26, -0.08, 0.1, 0.28].forEach((cz) => {
    barCeramicParts.push(toMergeable(cupGeo, worldOffset(25.85, 4.45, 0, 0.06, 2.205, cz)));
  });

  // Burr Coffee Grinder + Smoked Bean Hopper
  const grindBaseGeo = new THREE.BoxGeometry(0.32, 0.42, 0.34);
  const hopperGeo = new THREE.CylinderGeometry(0.18, 0.08, 0.32, 12);
  barDarkMetalParts.push(toMergeable(grindBaseGeo, worldOffset(25.85, 3.55, 0, 0, 1.71, 0)));
  barGlassParts.push(toMergeable(hopperGeo, worldOffset(25.85, 3.55, 0, 0, 2.08, 0)));

  // Illuminated Glass Pastry & Cake Display Case (x = 25.75, z = 6.95)
  const caseBaseGeo = new THREE.BoxGeometry(0.76, 0.14, 1.38);
  const caseGlassGeo = new THREE.BoxGeometry(0.74, 0.64, 1.34);
  const caseShelfGeo = new THREE.BoxGeometry(0.64, 0.03, 1.24);
  const pastryTorusGeo = new THREE.TorusGeometry(0.08, 0.035, 8, 14);
  pastryTorusGeo.rotateX(Math.PI / 2);
  const cakeGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.12, 12);

  barChromeParts.push(toMergeable(caseBaseGeo, worldOffset(25.75, 6.95, 0, 0, 1.57, 0)));
  barChromeParts.push(toMergeable(caseShelfGeo, worldOffset(25.75, 6.95, 0, 0, 1.9, 0)));
  barGlowParts.push(toMergeable(new THREE.BoxGeometry(0.06, 0.03, 1.22), worldOffset(25.75, 6.95, 0, 0, 2.24, 0)));
  barGlassParts.push(toMergeable(caseGlassGeo, worldOffset(25.75, 6.95, 0, 0, 1.96, 0)));
  [-0.36, 0, 0.36].forEach((pz) => {
    barPastryParts.push(toMergeable(pastryTorusGeo, worldOffset(25.75, 6.95, 0, -0.08, 1.68, pz)));
    barPastryParts.push(toMergeable(cakeGeo, worldOffset(25.75, 6.95, 0, 0.06, 1.98, pz)));
  });

  // POS Register Tablet + Brass Pour-Over Kettle + Syrup Bottles + Serving Mugs
  const posStandGeo = new THREE.BoxGeometry(0.16, 0.24, 0.16);
  const posScreenGeo = new THREE.BoxGeometry(0.05, 0.28, 0.42);
  const bottleGeo = new THREE.CylinderGeometry(0.06, 0.065, 0.28, 10);
  const kettleGeo = new THREE.CylinderGeometry(0.09, 0.13, 0.24, 12);
  barDarkMetalParts.push(toMergeable(posStandGeo, worldOffset(25.75, 5.55, 0, 0, 1.62, 0)));
  barChromeParts.push(toMergeable(posScreenGeo, worldOffset(25.75, 5.55, 0, -0.05, 1.82, 0)));
  [-0.16, 0, 0.16].forEach((bz) => {
    barBrassParts.push(toMergeable(bottleGeo, worldOffset(32.45, 4.1 + bz, 0, 0, 1.52, 0)));
  });
  barBrassParts.push(toMergeable(kettleGeo, worldOffset(25.75, 8.05, 0, 0, 1.62, 0)));
  barCeramicParts.push(toMergeable(cupGeo, worldOffset(25.35, 5.15, 0, 0, 1.565, 0)));
  barCeramicParts.push(toMergeable(cupGeo, worldOffset(25.35, 5.95, 0, 0, 1.565, 0)));

  // Backbar Wall Shelves anchored flush into East Wall (x = 33.25) with Dark-Metal L-Brackets + Flush Canisters/Mugs + Flush Menu Board
  const shelfGeo = new THREE.BoxGeometry(0.44, 0.08, 1.65);
  const shelfBracketGeo = new THREE.BoxGeometry(0.36, 0.18, 0.06);
  const canisterGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.3, 12);
  [3.45, 4.28].forEach((sy) => {
    [3.85, 7.75].forEach((sz) => {
      barWoodParts.push(toMergeable(shelfGeo, worldOffset(33.03, sz, 0, 0, sy, 0)));
      barDarkMetalParts.push(toMergeable(shelfBracketGeo, worldOffset(33.07, sz - 0.56, 0, 0, sy - 0.13, 0)));
      barDarkMetalParts.push(toMergeable(shelfBracketGeo, worldOffset(33.07, sz + 0.56, 0, 0, sy - 0.13, 0)));
      barCeramicParts.push(toMergeable(canisterGeo, worldOffset(33.01, sz - 0.35, 0, 0, sy + 0.19, 0)));
      barBrassParts.push(toMergeable(canisterGeo, worldOffset(33.01, sz + 0.3, 0, 0, sy + 0.19, 0)));
    });
  });

  const menuFrameMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.1, 1.68, 3.24)),
    infraDarkFrameMat
  );
  menuFrameMesh.position.set(33.2, 0.24 + 3.85, 5.8);
  const menuBoardFace = new THREE.Mesh(
    track(new THREE.PlaneGeometry(3.08, 1.52)),
    coffeeMenuMat
  );
  menuBoardFace.position.set(33.145, 0.24 + 3.85, 5.8);
  menuBoardFace.rotation.y = -Math.PI / 2;
  hqGroup.add(menuFrameMesh, menuBoardFace);

  // Overhead Timber & Matte-Black Canopy Beam anchored to Ceiling + 3 Warm Pendant Lamps above Bar
  const canopyBeamGeo = new THREE.BoxGeometry(1.08, 0.14, 5.4);
  const rodGeo = new THREE.CylinderGeometry(0.035, 0.035, 19.04, 8);
  const cordGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.92, 6);
  const shadeGeo = new THREE.ConeGeometry(0.32, 0.28, 14, 1, true);
  const bulbGeo = new THREE.SphereGeometry(0.09, 10, 10);

  barWoodParts.push(toMergeable(canopyBeamGeo, worldOffset(25.8, 5.8, 0, 0, 4.45, 0)));
  [
    [-0.36, -2.2],
    [0.36, -2.2],
    [-0.36, 2.2],
    [0.36, 2.2],
  ].forEach(([rx, rz]) => {
    barDarkMetalParts.push(toMergeable(rodGeo, worldOffset(25.8, 5.8, 0, rx, 14.04, rz)));
  });
  [4.1, 5.8, 7.5].forEach((pz) => {
    barDarkMetalParts.push(toMergeable(cordGeo, worldOffset(25.8, pz, 0, -0.05, 3.95, 0)));
    barDarkMetalParts.push(toMergeable(shadeGeo, worldOffset(25.8, pz, 0, -0.05, 3.45, 0)));
    barGlowParts.push(toMergeable(bulbGeo, worldOffset(25.8, pz, 0, -0.05, 3.34, 0)));
  });

  // Corner Potted Monstera Plant at North Entrance of Coffee Bar (x = 25.8, z = 2.35)
  const potGeo = new THREE.CylinderGeometry(0.38, 0.28, 0.64, 14);
  const stemPlantGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.72, 6);
  const leafGeo = new THREE.BoxGeometry(0.46, 0.03, 0.34);
  barCeramicParts.push(toMergeable(potGeo, worldOffset(25.8, 2.35, 0, 0, 0.32, 0)));
  barFoliageParts.push(toMergeable(stemPlantGeo, worldOffset(25.8, 2.35, 0, 0, 0.88, 0)));
  for (let l = 0; l < 6; l++) {
    const a = (l * Math.PI) / 3;
    barFoliageParts.push(
      toMergeable(
        leafGeo,
        worldOffset(25.8, 2.35, a, 0.24, 1.18 + (l % 2) * 0.18, 0, 0.22)
      )
    );
  }

  [
    mainKickGeo,
    mainBodyGeo,
    mainTopGeo,
    mainLedGeo,
    slatGeo,
    retKickGeo,
    retBodyGeo,
    retTopGeo,
    backBodyGeo,
    backTopGeo,
    stoolBaseGeo,
    stoolStemGeo,
    stoolFootRingGeo,
    stoolSeatGeo,
    stoolBackGeo,
    espBaseGeo,
    espBodyGeo,
    espGroupGeo,
    espHandleGeo,
    cupGeo,
    grindBaseGeo,
    hopperGeo,
    caseBaseGeo,
    caseGlassGeo,
    caseShelfGeo,
    pastryTorusGeo,
    cakeGeo,
    posStandGeo,
    posScreenGeo,
    bottleGeo,
    kettleGeo,
    shelfGeo,
    shelfBracketGeo,
    canisterGeo,
    canopyBeamGeo,
    rodGeo,
    cordGeo,
    shadeGeo,
    bulbGeo,
    potGeo,
    stemPlantGeo,
    leafGeo,
  ].forEach((g) => g.dispose());

  const mergedBarGlass = new THREE.Mesh(mergeTracked(barGlassParts), partitionGlassMat);
  mergedBarGlass.renderOrder = 2;

  hqGroup.add(
    new THREE.Mesh(mergeTracked(barWoodParts), infraWoodMat),
    new THREE.Mesh(mergeTracked(barTopParts), coffeeCounterTopMat),
    new THREE.Mesh(mergeTracked(barDarkMetalParts), infraDarkFrameMat),
    new THREE.Mesh(mergeTracked(barChromeParts), coffeeChromeMat),
    new THREE.Mesh(mergeTracked(barLeatherParts), coffeeLeatherMat),
    new THREE.Mesh(mergeTracked(barCeramicParts), coffeeCeramicMat),
    new THREE.Mesh(mergeTracked(barBrassParts), coffeeBrassMat),
    new THREE.Mesh(mergeTracked(barPastryParts), coffeePastryMat),
    new THREE.Mesh(mergeTracked(barFoliageParts), coffeeFoliageMat),
    new THREE.Mesh(mergeTracked(barGlowParts), coffeeWarmGlowMat),
    mergedBarGlass
  );

  root.add(hqGroup);

  // =========================================================================
  // 7. THEME-AWARE ATMOSPHERIC PARTICLE FIELD (dynamic draw range by quality)
  // =========================================================================
  const P_COUNT = 1200;
  let activeParticleCount = P_COUNT;
  const pPos = new Float32Array(P_COUNT * 3);
  const pVel = new Float32Array(P_COUNT);
  const pCol = new Float32Array(P_COUNT * 3);
  const pGeo = track(new THREE.BufferGeometry());
  const pTex = track(createParticleTexture());

  for (let i = 0; i < P_COUNT; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 140;
    pPos[i * 3 + 1] = 0.5 + Math.random() * 44;
    let pz = -45 + Math.random() * 175;
    // Keep doorway glass plane clear so additive particles never alpha-flicker across sliding doors
    if (pz > 9.4 && pz < 14.2) pz += 5.2;
    pPos[i * 3 + 2] = pz;
    pVel[i] = 0.35 + Math.random() * 0.9;
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  pGeo.setDrawRange(0, activeParticleCount);

  const pMat = track(
    new THREE.PointsMaterial({
      size: 1.15,
      map: pTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: initialTheme.dark ? THREE.AdditiveBlending : THREE.NormalBlending,
    })
  );
  const particles = new THREE.Points(pGeo, pMat);
  particles.frustumCulled = false;
  particles.renderOrder = 0;
  root.add(particles);

  function colorizeParticles(c1Hex: string, c2Hex: string) {
    const c1 = new THREE.Color(c1Hex);
    const c2 = new THREE.Color(c2Hex);
    const tmp = new THREE.Color();
    for (let i = 0; i < P_COUNT; i++) {
      tmp.copy(c1).lerp(c2, Math.random());
      const v = 0.65 + Math.random() * 0.35;
      pCol[i * 3] = tmp.r * v;
      pCol[i * 3 + 1] = tmp.g * v;
      pCol[i * 3 + 2] = tmp.b * v;
    }
    pGeo.attributes.color.needsUpdate = true;
  }

  colorizeParticles(initialTheme.particle1, initialTheme.particle2);

  // =========================================================================
  // QUALITY TIER & THEME APPLICATION
  // =========================================================================
  let currentTheme = initialTheme;
  let themeBatchHandle = 0;
  let themeBatchToken = 0;
  let disposedFlag = false;

  function applyPointLightBudget(theme: ThemeConfig) {
    const isLow = activeQuality === 'low';
    const isMed = activeQuality === 'medium';

    rimLight.visible = !isLow;
    hemiLight.intensity = theme.hemiIntensity * (isLow ? 1.28 : isMed ? 1.12 : 1.0);
    keyLight.intensity = theme.keyIntensity * (isLow ? 1.18 : 1.0);
    lobbyLight.intensity = theme.interiorLightIntensity * (isLow ? 1.25 : 1.0);

    toolsWingLight.visible = !isLow;
    toolsWingLight.intensity = theme.interiorLightIntensity * 0.85;
    projectsWingLight.visible = !isLow;
    projectsWingLight.intensity = theme.interiorLightIntensity * 0.85;
    const roomScale = theme.dark ? 1.15 : 0.95;
    toolDevRoomLight.visible = !isLow;
    toolDevRoomLight.intensity = theme.interiorLightIntensity * 0.9 * roomScale;
    moreRoomLight.visible = !isLow;
    moreRoomLight.intensity = theme.interiorLightIntensity * 0.9 * roomScale;
    cloudRoomLight.visible = true;
    cloudRoomLight.intensity = theme.interiorLightIntensity * 0.95 * roomScale;

    streetLampLights.forEach((sl, idx) => {
      if (isLow) {
        sl.visible = idx % 2 === 0;
      } else {
        sl.visible = true;
      }
      sl.intensity = theme.lampLightIntensity;
    });
  }

  function setQualityTier(quality: GraphicsQuality) {
    activeQuality = quality;
    activeParticleCount =
      quality === 'low'
        ? 300
        : quality === 'medium'
        ? 450
        : quality === 'high'
        ? 750
        : P_COUNT;
    pGeo.setDrawRange(0, activeParticleCount);

    const castShadows = quality !== 'low' && !isSoftwareGl;
    frontWingL.castShadow = castShadows;
    frontWingR.castShadow = castShadows;
    upperBridge.castShadow = castShadows;
    mergedCityBodies.castShadow = quality === 'ultra' && !isSoftwareGl;
    mergedStreetHardware.castShadow = quality === 'ultra' && !isSoftwareGl;
    signPosts.forEach((p) => {
      p.castShadow = castShadows;
    });
    carBodyInstancedMeshes.forEach((inst) => {
      inst.castShadow = castShadows;
    });
    npcTorsoMeshes.forEach((m) => {
      m.castShadow = castShadows;
    });

    applyPointLightBudget(currentTheme);
  }

  function themeApply(theme: ThemeConfig, maxAniso: number) {
    currentTheme = theme;
    hemiLight.color.set(theme.hemiSky);
    hemiLight.groundColor.set(theme.hemiGround);
    hemiLight.intensity = theme.hemiIntensity;

    keyLight.color.set(theme.keyColor);
    keyLight.intensity = theme.keyIntensity;
    rimLight.color.set(theme.rimColor);
    rimLight.intensity = theme.rimIntensity;

    entranceLight.color.set(theme.lampLightColor);
    lobbyLight.color.set(theme.interiorLightColor);
    toolsWingLight.color.set(theme.interiorLightColor);
    projectsWingLight.color.set(theme.interiorLightColor);
    toolDevRoomLight.color.set(theme.interiorLightColor);
    moreRoomLight.color.set(theme.interiorLightColor);
    cloudRoomLight.color.set(theme.interiorLightColor);

    streetLampLights.forEach((sl) => {
      sl.color.set(theme.lampLightColor);
    });
    applyPointLightBudget(theme);

    lampEmissiveMat.color.set('#fffcf5');
    lampEmissiveMat.emissive.set(theme.lampBulbEmissive);
    lampEmissiveMat.emissiveIntensity = theme.lampBulbIntensity;

    lampPoolMat.color.set(theme.lampLightColor);
    lampPoolMat.opacity = theme.lampPoolOpacity;

    headlightMat.emissiveIntensity = theme.dark ? 1.2 : theme.id === 'sakura' ? 0.85 : 0.45;
    taillightMat.emissiveIntensity = theme.dark ? 0.95 : theme.id === 'sakura' ? 0.72 : 0.4;

    terrainMat.color.set(theme.dark ? '#111827' : '#9fb4cc');
    roadMat.color.set(theme.roadTint);
    parkingAsphaltMat.color.set(theme.dark ? '#1c2433' : '#3a4454');
    sidewalkMat.color.set(theme.dark ? '#38465c' : '#cbd5e1');
    plazaMat.color.set(theme.dark ? '#233047' : '#b8c7db');
    facadeConcreteMat.color.set(theme.buildingTint);
    glassCurtainMat.color.set(theme.buildingGlass);
    roofGlassMat.color.set(theme.buildingGlass);
    liftGlassMat.color.set(theme.buildingGlass);
    partitionGlassMat.color.set(theme.buildingGlass);
    perforatedMetalMat.color.set(theme.dark ? '#94a3b8' : '#64748b');
    acrylicBoardMat.color.set(theme.dark ? '#cbd5e1' : '#ffffff');
    const oldAcrylicMap = acrylicBoardMat.map;
    const nextAcrylicMap = track(createAcrylicBoardTexture(theme.uiAccent, theme.dark, maxAniso));
    if (oldAcrylicMap && oldAcrylicMap !== nextAcrylicMap) {
      disposables.delete(oldAcrylicMap);
      oldAcrylicMap.dispose();
    }
    acrylicBoardMat.map = nextAcrylicMap;
    acrylicBoardMat.needsUpdate = true;

    acLedMat.color.set(theme.uiAccent);
    acLedMat.emissive.set(theme.uiAccent);
    lobbyFloorMat.color.set(theme.lobbyFloor);
    mezzanineFloorMat.color.set(theme.lobbyFloor);

    accentEmissiveMat.color.set(theme.emissiveAccent);
    accentEmissiveMat.emissive.set('#000000');
    accentEmissiveMat.emissiveIntensity = 0;
    secondaryEmissiveMat.color.set(theme.emissiveSecondary);
    secondaryEmissiveMat.emissive.set('#000000');
    secondaryEmissiveMat.emissiveIntensity = 0;

    gypsumMat.color.set(theme.dark ? '#e8eef6' : '#ffffff');
    themeTrimMat.color.set(theme.uiAccent);
    themeTrimMat.emissive.set(theme.uiAccent);
    themeTrimMat.emissiveIntensity = theme.dark ? 0.34 : 0.16;
    themeTrimSecMat.color.set(theme.uiAccent2);
    themeTrimSecMat.emissive.set(theme.uiAccent2);
    themeTrimSecMat.emissiveIntensity = theme.dark ? 0.28 : 0.14;

    cityTowerMat.color.set(theme.dark ? '#1e293b' : '#9aa8bc');
    cityTowerMat.emissive.set(theme.dark ? '#475569' : '#334155');
    cityTowerMat.emissiveIntensity = theme.dark ? 0.16 : 0.04;

    swapMap(
      parkingSignMatL,
      createParkingSignTexture(theme.uiAccent, 'LEFT ZONE · P1–P10', maxAniso)
    );
    swapMap(
      parkingSignMatR,
      createParkingSignTexture(theme.uiAccent, 'RIGHT ZONE · P1–P10', maxAniso)
    );

    swapMap(
      signMat,
      createSignageTexture(
        'BAGASY1AHDEV',
        '',
        theme.uiAccent,
        theme.dark ? '#090d16' : '#0f172a',
        '#ffffff',
        maxAniso
      )
    );

    swapMap(
      interiorWallMat,
      createInteriorWallTextTexture(
        'LABAGASY1AHDEV',
        'Laboratory Winter Technology',
        theme.uiAccent,
        theme.uiAccent2,
        theme.dark ? '#0a0f1c' : '#11192b',
        '#ffffff',
        maxAniso
      )
    );

    swapMap(
      projSlabMat,
      createPortalLabelTexture('AsyaAI', 'asyaai.pages.dev', theme.uiAccent2, maxAniso)
    );

    portalSpecs.forEach((spec, i) => {
      swapMap(
        portalLabelMats[i],
        createPortalLabelTexture(spec.label, spec.caption, theme.uiAccent, maxAniso)
      );
    });

    roomLabelSpecs.forEach((spec, i) => {
      swapMap(
        roomLabelMats[i],
        createSmallRoomLabelTexture(spec.title, spec.subtitle, theme.uiAccent, theme.dark, maxAniso)
      );
    });

    swapMap(
      coffeeMenuMat,
      createCoffeeBarMenuTexture(theme.uiAccent, theme.dark, maxAniso)
    );

    dataConduitTex = createDataConduitTexture(theme.uiAccent, theme.uiAccent2, maxAniso);
    swapMap(dataConduitMat, dataConduitTex);
    portalEnergyTex = createPortalEnergyTexture(theme.uiAccent, theme.uiAccent2, maxAniso);
    swapMap(portalEnergyMat, portalEnergyTex);

    // Batch 25 tool card texture updates (5 per frame) so theme switching stays 60fps on mobile
    cancelAnimationFrame(themeBatchHandle);
    const token = ++themeBatchToken;
    let cardCursor = 0;
    const refreshNextBatch = () => {
      if (disposedFlag || token !== themeBatchToken) return;
      const limit = Math.min(cardCursor + 5, toolCardMats.length);
      for (; cardCursor < limit; cardCursor++) {
        const { mat, tool, index } = toolCardMats[cardCursor];
        swapMap(
          mat,
          createToolCardTexture(tool, theme.uiAccent, theme.uiAccent2, maxAniso, index)
        );
      }
      if (cardCursor < toolCardMats.length) {
        themeBatchHandle = requestAnimationFrame(refreshNextBatch);
      }
    };
    refreshNextBatch();

    pMat.blending = theme.dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    pMat.opacity = theme.dark ? 0.82 : 0.72;
    pMat.needsUpdate = true;
    colorizeParticles(theme.particle1, theme.particle2);
  }

  let hoveredInteractiveMesh: THREE.Object3D | null = null;
  function setHoveredInteractive(mesh: THREE.Object3D | null) {
    hoveredInteractiveMesh = mesh;
  }

  function setActiveToolId(toolId: string | null) {
    activeToolId = toolId;
  }

  function setFollowedNpcId(npcId: string | null) {
    followedNpcId = npcId;
  }

  let asyaPulse = 0;
  function triggerAsyaPulse() {
    asyaPulse = 1.0;
  }

  function triggerNpcPulse(npcId: string) {
    const npc = npcHandles.find((n) => n.id === npcId);
    if (npc) {
      npc.pulse = 1.0;
    }
  }

  // Pre-allocated math helpers for zero-GC per-frame update
  const _proximityTmp = new THREE.Vector3();
  const _worldPos = new THREE.Vector3();
  const _targetColor = new THREE.Color();
  const _targetEdgeColor = new THREE.Color();
  const _lookDummy = new THREE.Object3D();
  const _forwardDir = new THREE.Vector3();
  const _targetCardPos = new THREE.Vector3();
  const seatedPcNpcSet = new Set<string>();

  let doorRawProgress = 0;
  let doorLatchedOpen = false;

  // Helper: advance an NPC smoothly through waypoints (supports 2D [x, z] and 3D [x, z, y] for ladders & mezzanine); returns true on arrival at final point
  function stepAlongWaypoints(
    npc: NpcHandle,
    waypoints: ReadonlyArray<readonly [number, number] | readonly [number, number, number]>,
    wpIndex: number,
    speed: number,
    dt: number
  ): { wpIndex: number; arrived: boolean; yaw: number | null } {
    if (!waypoints || waypoints.length === 0) {
      return { wpIndex, arrived: true, yaw: null };
    }
    const safeIndex = Math.min(Math.max(0, wpIndex), waypoints.length - 1);
    const pt = waypoints[safeIndex];
    if (!pt) {
      return { wpIndex: safeIndex, arrived: true, yaw: null };
    }
    const tx = pt[0];
    const tz = pt[1];
    const ty = pt.length > 2 ? (pt[2] as number) : ROOM_FLOOR_TOP;
    const dx = tx - npc.group.position.x;
    const dy = ty - npc.group.position.y;
    const dz = tz - npc.group.position.z;
    const dist2d = Math.hypot(dx, dz);
    const dist3d = Math.hypot(dx, dy, dz);
    const step = speed * dt;
    const yaw = dist2d > 0.001 ? Math.atan2(dx, dz) : null;
    if (dist3d <= step) {
      npc.group.position.x = tx;
      npc.group.position.y = ty;
      npc.group.position.z = tz;
      if (wpIndex < waypoints.length - 1) {
        return { wpIndex: wpIndex + 1, arrived: false, yaw };
      }
      return { wpIndex, arrived: true, yaw };
    }
    const moveDist = dist3d > 0.0001 ? dist3d : step;
    npc.group.position.x += (dx / moveDist) * step;
    npc.group.position.y += (dy / moveDist) * step;
    npc.group.position.z += (dz / moveDist) * step;
    return { wpIndex, arrived: false, yaw };
  }

  // Shared anti-collision mutexes so Reception & Support interactions never overlap (max 2 NPCs)
  let receptionBusyBy: null | 'tools' | 'guest-left' | 'guest-right' = 'tools';
  let supportBusyBy: null | 'author' | 'guest-right' = null;

  // 1) Staff Galeri (tools-staff) Choreography:
  //    Resepsionis (5s) -> CardTool Monitor checks (5x sideways, 5s each) -> Sit at SW PC Desk (18s) -> repeat
  const RECEPTION_INTERACT_SEC = 5;
  const CARD_CHECK_SEC = 5;
  const TOOLS_PC_SIT_SEC = 18;
  const PC_SIT_SEC = 12;

  const receptionSpot: readonly [number, number] = [-5.2, -4.4];
  const receptionMeetPos: readonly [number, number] = [-7.2, -4.5];
  const swChairSpot: readonly [number, number] = [-20.98, -0.8];
  const swMonitorLookYaw = -Math.PI / 2;

  const cardInspectSpots: ReadonlyArray<{
    stand: readonly [number, number];
    lookAt: readonly [number, number];
  }> = [0, 1, 2, 3, 4].map((k) => {
    const a = (k - 2) * 0.22;
    return {
      stand: [-11.8 - Math.cos(a) * 12.6, -12.0 + Math.sin(a) * 12.6] as const,
      lookAt: [-11.8 - Math.cos(a) * 16.0, -12.0 + Math.sin(a) * 16.0] as const,
    };
  });

  const toolsToReceptionPath: ReadonlyArray<readonly [number, number]> = [
    [-20.98, -2.85], // Side step clear of NPC-scaled SW desk & chair backrest
    [-18.6, -3.2],
    [-13.5, -4.5],
    [-9.2, -4.5],    // Standby point before claiming Reception mutex
    receptionMeetPos,
  ];
  const receptionToFirstCardPath: ReadonlyArray<readonly [number, number]> = [
    [-12.2, -7.2],
    [-18.6, -14.2],
    cardInspectSpots[0].stand,
  ];
  const card5ToSwPcPath: ReadonlyArray<readonly [number, number]> = [
    [-20.6, -3.6],
    [-20.98, -2.85], // Side approach clear of SW desk & chair backrest
    swChairSpot,
  ];

  const toolsPatrol = {
    phase: 'to_reception' as 'to_reception' | 'wait_reception' | 'at_reception' | 'to_card' | 'check_card' | 'to_pc' | 'sit_pc',
    wpIndex: 2, // Initial spawn at [-14.6, -4.6] walks cleanly via [-13.5, -4.5] -> receptionMeetPos
    cardIdx: 0,
    timer: 0,
    walkPhase: 0,
    isWalking: true,
    isSeated: false,
    moveYaw: Math.PI / 2,
  };

  // 2) Author (more-author) & Female DevTool Operator (operator-f1) Choreography:
  //    Work on Floor 2 More laptops (22s) -> Walk down SW Diagonal L-Staircase -> Coffee Bar ("ngopi bareng" 14s)
  //    -> East Break Lounge Sofa beside Barista ("ngobrol di sofa sebelah barista" 22s)
  //    -> Move flexibly to own Floor 1 work desks (Author -> Floor 1 More PC, Female DevTool -> Floor 1 ToolDev PC, 14s)
  //    -> Walk back & climb More SW Diagonal L-Staircase -> Work on Floor 2 laptops (22s) -> Loop forever cleanly!
  const PATROL_PAUSE_SEC = 12;
  const SOFA_HANGOUT_SEC = 30;
  const AUTHOR_PC_SIT_SEC = 30;
  const F1_PC_WORK_SEC = 30;
  const AUTHOR_SUPPORT_CHAT_SEC = 10;
  const AUTHOR_BAR_SEC = 30;
  const PATROL_SPEED = 3.1;
  const authorSpotPos: readonly [number, number] = [-5.8, -27.2];
  const authorPcSpot: readonly [number, number] = [-2.8, -30.9];
  const authorMonitorLookYaw = Math.PI;
  const authorBarStoolSeat: readonly [number, number] = [24.15, 5.05];
  const authorBarLookYaw = Math.PI / 2;
  const nwChairSpot: readonly [number, number] = [2.8, -30.9];
  const nwMonitorLookYaw = Math.PI;
  // Facing West (-X) on East Break Lounge Sofa beside Barista, slightly angled toward each other
  const barSofaAuthorYaw = -Math.PI / 2 - 0.16;
  const barSofaFemYaw = -Math.PI / 2 + 0.16;

  const femToCoffeePath: ReadonlyArray<readonly [number, number] | readonly [number, number, number]> = [
    [2.8, -30.9, MEZZANINE_FLOOR_Y],     // Floor 2 More South Conference Chair #5
    [4.0, -30.9, MEZZANINE_FLOOR_Y],     // Step East clear of conference chair backrests
    [4.0, -29.3, MEZZANINE_FLOOR_Y],     // Clear corridor between chairs & stairwell railing
    [-9.2, -29.3, MEZZANINE_FLOOR_Y],    // Approach More SW L-Staircase upper landing
    [-10.55, -28.70, MEZZANINE_FLOOR_Y], // Top step of More SW L-Staircase
    [-10.55, -24.10, 5.72],              // End of upper sloped flight
    [-10.55, -23.35, 5.72],              // Turn on corner mid-landing
    [-9.80, -23.35, 5.72],               // Start of lower sloped flight
    [-5.20, -23.35, ROOM_FLOOR_TOP],     // Ground foot of More SW L-Staircase
    [0, -23.35, ROOM_FLOOR_TOP],         // Center aisle inside More Room
    [0, -22.5, ROOM_FLOOR_TOP],          // Exit More center auto sliding glass door
    [0, -20.2, ROOM_FLOOR_TOP],
    [6.2, -14.8, ROOM_FLOOR_TOP],
    [15.6, -2.5, ROOM_FLOOR_TOP],        // Wide open lobby West of AsyaAI stage & Coffee Bar
    [22.8, 3.2, ROOM_FLOOR_TOP],         // Clear West side of Coffee Bar & Monstera pot
    [22.8, 7.05, ROOM_FLOOR_TOP],        // Side gap between Bar Stools 3 & 4
    [24.15, 6.4, ROOM_FLOOR_TOP],        // Seated on Bar Stool #3
  ];

  const authorToCoffeePath: ReadonlyArray<readonly [number, number] | readonly [number, number, number]> = [
    [-2.8, -30.9, MEZZANINE_FLOOR_Y],    // Floor 2 More South Conference Chair #1
    [-4.0, -30.9, MEZZANINE_FLOOR_Y],    // Step West clear of conference chair backrests
    [-4.0, -29.3, MEZZANINE_FLOOR_Y],    // Clear corridor South of chairs
    [-9.2, -29.3, MEZZANINE_FLOOR_Y],    // Approach More SW L-Staircase upper landing
    [-10.55, -28.70, MEZZANINE_FLOOR_Y], // Top step of More SW L-Staircase
    [-10.55, -24.10, 5.72],              // End of upper sloped flight
    [-10.55, -23.35, 5.72],              // Turn on corner mid-landing
    [-9.80, -23.35, 5.72],               // Start of lower sloped flight
    [-5.20, -23.35, ROOM_FLOOR_TOP],     // Ground foot of More SW L-Staircase
    [0, -23.35, ROOM_FLOOR_TOP],         // Center aisle inside More Room
    [0, -22.5, ROOM_FLOOR_TOP],          // Exit More center auto sliding glass door
    [0, -20.2, ROOM_FLOOR_TOP],
    [6.2, -14.8, ROOM_FLOOR_TOP],
    [15.6, -2.5, ROOM_FLOOR_TOP],
    [22.8, 3.2, ROOM_FLOOR_TOP],         // Clear West side of Coffee Bar & Monstera pot
    [23.2, 4.35, ROOM_FLOOR_TOP],        // Side gap between Bar Stools 1 & 2
    [24.15, 5.05, ROOM_FLOOR_TOP],       // Seated on Bar Stool #2
  ];

  // East Break Lounge Sofa right next to Barista (sofaSpecs[3] at x=30.2, z=-2.5)
  const femToSeSofaPath: ReadonlyArray<readonly [number, number]> = [
    [22.8, 7.05],
    [22.6, 1.2],
    [26.8, 0.8],
    [29.0, 0.4],                         // Clear aisle East of coffee table & West of sofa
    [29.0, -3.55],
    [29.90, -3.55],                      // North cushion on East Break Lounge Sofa beside Barista
  ];
  const authorToSeSofaPath: ReadonlyArray<readonly [number, number]> = [
    [23.2, 4.35],
    [22.6, 1.2],
    [26.8, 0.8],
    [29.0, 0.4],                         // Clear aisle East of coffee table & West of sofa
    [29.0, -1.45],
    [29.90, -1.45],                      // South cushion on East Break Lounge Sofa beside Barista
  ];

  // Flexible Post-Coffee Floor 1 Work Paths:
  // Female DevTool -> own Floor 1 ToolDev Desk (workstationSpots[9]: [-14.8, -32.58])
  const femSeSofaToF1Path: ReadonlyArray<readonly [number, number] | readonly [number, number, number]> = [
    [29.0, -3.55, ROOM_FLOOR_TOP],       // Step West off sofa into clear aisle
    [29.0, -4.9, ROOM_FLOOR_TOP],        // Clear North end of coffee table & sofa
    [22.0, -4.9, ROOM_FLOOR_TOP],        // Clear corridor South of AsyaAI stage
    [15.6, -2.5, ROOM_FLOOR_TOP],
    [0, -20.2, ROOM_FLOOR_TOP],
    [-14.0, -20.2, ROOM_FLOOR_TOP],      // Lobby corridor to ToolDev Room
    [-22.0, -24.5, ROOM_FLOOR_TOP],
    [-22.0, -27.2, ROOM_FLOOR_TOP],      // Enter ToolDev auto sliding door
    [-22.0, -29.2, ROOM_FLOOR_TOP],
    [-13.2, -29.2, ROOM_FLOOR_TOP],      // Clear East aisle inside ToolDev Room
    [-13.2, -32.58, ROOM_FLOOR_TOP],
    [-14.8, -32.58, ROOM_FLOOR_TOP],     // Floor 1 ToolDev Desk chair
  ];
  // Author -> own Floor 1 More Desk (workstationSpots[3]: [-6.8, -31.18])
  const authorSeSofaToF1Path: ReadonlyArray<readonly [number, number] | readonly [number, number, number]> = [
    [29.0, -1.45, ROOM_FLOOR_TOP],
    [29.0, -4.9, ROOM_FLOOR_TOP],
    [22.0, -4.9, ROOM_FLOOR_TOP],
    [15.6, -2.5, ROOM_FLOOR_TOP],
    [6.2, -14.8, ROOM_FLOOR_TOP],
    [0, -20.2, ROOM_FLOOR_TOP],
    [0, -22.5, ROOM_FLOOR_TOP],          // Enter More center auto sliding door
    [0, -25.5, ROOM_FLOOR_TOP],
    [-4.8, -29.8, ROOM_FLOOR_TOP],       // Clear corridor East of SW More PC
    [-4.8, -31.18, ROOM_FLOOR_TOP],
    [-6.8, -31.18, ROOM_FLOOR_TOP],      // Floor 1 More Desk chair
  ];

  // Return from Floor 1 Work Desks -> Climb More SW Diagonal L-Staircase -> Floor 2 More Laptops
  const femSeSofaToPcPath: ReadonlyArray<readonly [number, number] | readonly [number, number, number]> = [
    [-13.2, -32.58, ROOM_FLOOR_TOP],
    [-13.2, -29.2, ROOM_FLOOR_TOP],
    [-22.0, -29.2, ROOM_FLOOR_TOP],
    [-22.0, -27.2, ROOM_FLOOR_TOP],      // Exit ToolDev auto sliding door
    [-22.0, -24.5, ROOM_FLOOR_TOP],
    [-14.0, -20.2, ROOM_FLOOR_TOP],
    [0, -20.2, ROOM_FLOOR_TOP],
    [0, -22.5, ROOM_FLOOR_TOP],          // Enter More center auto sliding door
    [0, -23.35, ROOM_FLOOR_TOP],
    [-5.20, -23.35, ROOM_FLOOR_TOP],     // Ground foot of More SW L-Staircase
    [-9.80, -23.35, 5.72],               // Lower sloped flight
    [-10.55, -23.35, 5.72],              // Corner mid-landing
    [-10.55, -24.10, 5.72],              // Upper sloped flight
    [-10.55, -28.70, MEZZANINE_FLOOR_Y], // Arrive Floor 2 More Mezzanine
    [-9.2, -29.3, MEZZANINE_FLOOR_Y],
    [4.0, -29.3, MEZZANINE_FLOOR_Y],     // Corridor clear of conference chairs
    [4.0, -30.9, MEZZANINE_FLOOR_Y],
    [2.8, -30.9, MEZZANINE_FLOOR_Y],     // Resume laptop work on Floor 2 More
  ];
  const authorSeSofaToPcPath: ReadonlyArray<readonly [number, number] | readonly [number, number, number]> = [
    [-4.8, -31.18, ROOM_FLOOR_TOP],
    [-4.8, -29.5, ROOM_FLOOR_TOP],
    [0, -25.2, ROOM_FLOOR_TOP],
    [-5.20, -23.35, ROOM_FLOOR_TOP],     // Ground foot of More SW L-Staircase
    [-9.80, -23.35, 5.72],               // Lower sloped flight
    [-10.55, -23.35, 5.72],              // Corner mid-landing
    [-10.55, -24.10, 5.72],              // Upper sloped flight
    [-10.55, -28.70, MEZZANINE_FLOOR_Y], // Arrive Floor 2 More Mezzanine
    [-9.2, -29.3, MEZZANINE_FLOOR_Y],
    [-4.0, -29.3, MEZZANINE_FLOOR_Y],    // Corridor clear of conference chairs
    [-4.0, -30.9, MEZZANINE_FLOOR_Y],
    [-2.8, -30.9, MEZZANINE_FLOOR_Y],    // Resume laptop work on Floor 2 More
  ];

  const femPatrol = {
    phase: 'sit_pc' as
      | 'sit_pc'
      | 'to_coffee'
      | 'at_coffee'
      | 'to_se_sofa'
      | 'at_se_sofa'
      | 'to_f1_pc'
      | 'at_f1_pc'
      | 'to_pc',
    pauseTimer: 0,
    wpIndex: 0,
    walkPhase: 0,
    isWalking: false,
    isSeated: true,
    onSofa: false,
    onBarStool: false,
    moveYaw: Math.PI,
  };

  const authorPatrol = {
    phase: 'home_pc' as
      | 'home_pc'
      | 'to_coffee'
      | 'at_coffee'
      | 'to_se_sofa'
      | 'at_se_sofa'
      | 'to_f1_pc'
      | 'at_f1_pc'
      | 'to_pc',
    timer: 0,
    wpIndex: 0,
    walkPhase: 0,
    isWalking: false,
    isSeated: true,
    onSofa: false,
    onBarStool: false,
    moveYaw: authorMonitorLookYaw,
  };

  // 2B) Coffee Bar Staff Barista (coffee-barista): actively works espresso machine/POS/pastry case/backbar
  //     and serves/chats with Author whenever Author sits at the bar stool!
  const baristaStations: ReadonlyArray<readonly [number, number]> = [
    [27.2, 4.45], // Espresso machine
    [27.2, 5.55], // POS / counter front
    [27.2, 6.95], // Pastry case
    [30.8, 5.6],  // Backbar credenza
  ];
  const baristaServeSpot: readonly [number, number] = [27.2, 5.05];
  const baristaPatrol = {
    phase: 'work' as 'work' | 'move' | 'to_author' | 'at_author',
    stationIdx: 1,
    timer: 0,
    walkPhase: 0,
    isWalking: false,
    moveYaw: -Math.PI / 2,
  };

  // 3) Female Support Operator (operator-f2): PC relocated to NE AI Wing corner parallel beside Lead Engineer;
  //    walks West off chair, cleanly clears AsyaAI stage & SE coffee table to sit beside Pink Guest on SE Sofa (22s), then returns!
  const supportDeskWs = workstationSpots[13];
  const seChairSpot: readonly [number, number] = getChairSpot(supportDeskWs); // [30.93, -23.4]
  const seMonitorLookYaw = supportDeskWs.rotY + Math.PI; // Math.PI / 2 facing East wall (+X)
  const seStandSpot: readonly [number, number] = [19.75, 7.48]; // West cushion on SE Guest Sofa beside Pink Guest
  const seToStandPath: ReadonlyArray<readonly [number, number]> = [
    [29.0, -23.4], // Step West off NE corner chair clear of Support desk
    [25.5, -20.5], // Clear North corridor away from AsyaAI stage
    [15.8, -17.5], // Wide corridor North-West of East Wing
    [15.8, -10.0], // Wide lobby lane completely West of AsyaAI stage (x >= 17.4)
    [15.8, 0.0],
    [17.6, 6.58],  // Clear West edge of SE Coffee Table (x: 19.6..22.0, z: 4.99..6.11)
    [19.75, 6.58], // Aisle between SE Coffee Table (6.11) and SE Sofa (7.04)
    seStandSpot,
  ];
  const seToPcPath: ReadonlyArray<readonly [number, number]> = [
    [19.75, 6.58],
    [17.6, 6.58],
    [15.8, 0.0],
    [15.8, -10.0],
    [15.8, -17.5],
    [25.5, -20.5],
    [29.0, -23.4],
    seChairSpot,
  ];
  const blueFrontPatrol = {
    phase: 'sit_pc' as 'stand' | 'to_pc' | 'sit_pc' | 'to_stand',
    timer: 0,
    wpIndex: 0,
    walkPhase: 0,
    isWalking: false,
    isSeated: true,
    onSofa: false,
    moveYaw: seMonitorLookYaw,
  };

  // 4) Two Interactive Lobby Guests (Red Left & Pink Right, NOT Security):
  //    Wait seated on SEPARATE sofas (SW Sofa vs SE Sofa — shifted to wall, facing main lobby), move to interact
  //    strictly 1-on-1 (max 2 NPCs) without clipping coffee tables or desks!
  const GUEST_CHAT_SEC = 10;
  const GUEST_SW_SOFA_SEC = 30;
  const GUEST_SE_SOFA_SEC = 30;
  const GUEST_SPEED = 3.05;

  const swGuestSofaSeat: readonly [number, number] = [-17.8, 4.75];
  const seGuestSofaSeat: readonly [number, number] = [21.6, 7.48];

  const guestLeftToReceptionPath: ReadonlyArray<readonly [number, number]> = [
    [-17.8, 5.82], // Clear aisle between SW sofa (5.36) and SW coffee table (6.29)
    [-14.6, 5.82], // Clear east side of SW sofa & coffee table
    [-14.6, 0.2],
    [-6.8, -1.2],
    [-3.4, -1.7], // 1-on-1 front-right spot with Receptionist
  ];
  const guestLeftRecToSofaPath: ReadonlyArray<readonly [number, number]> = [
    [-6.8, -1.2],
    [-14.6, 0.2],
    [-14.6, 5.82],
    [-17.8, 5.82],
    swGuestSofaSeat,
  ];

  const guestRightToFemOpPath: ReadonlyArray<readonly [number, number]> = [
    [21.6, 6.58], // Clear aisle between SE sofa (7.04) and SE coffee table (6.11)
    [17.6, 6.58], // Clear West edge of SE coffee table
    [15.8, 1.2],
    [17.4, 1.2],
  ];
  const guestRightFemOpToRecPath: ReadonlyArray<readonly [number, number]> = [
    [21.6, 6.58], // Aisle front of SE Sofa
    [17.6, 6.58], // Around West side of SE coffee table
    [15.6, 0.2],  // Wide lobby lane West of AsyaAI stage
    [6.8, -0.8],
    [-2.8, -1.7], // 1-on-1 greeting spot with Receptionist
  ];
  const guestRightFemOpToSofaPath: ReadonlyArray<readonly [number, number]> = [
    [15.8, 1.2],
    [17.6, 6.58],
    [21.6, 6.58],
    seGuestSofaSeat,
  ];
  const guestRightRecToSofaPath: ReadonlyArray<readonly [number, number]> = [
    [6.8, -0.8],
    [15.6, 0.2],
    [17.6, 6.58],
    [21.6, 6.58],
    seGuestSofaSeat,
  ];

  const guestLeftPatrol = {
    phase: 'sofa_wait' as 'sofa_wait' | 'to_reception' | 'at_reception' | 'to_sofa',
    timer: 0,
    wpIndex: 0,
    walkPhase: 0,
    isWalking: false,
    isSeated: true,
    onSofa: true,
    moveYaw: 0,
  };

  const guestRightPatrol = {
    phase: 'sofa_wait' as
      | 'sofa_wait'
      | 'to_fem_op'
      | 'at_fem_op'
      | 'to_reception'
      | 'at_reception'
      | 'to_sofa',
    timer: 0,
    wpIndex: 0,
    walkPhase: 0,
    isWalking: false,
    isSeated: true,
    onSofa: true,
    moveYaw: Math.PI,
  };

  // 5) Server Ops (operator-m1), Electrical Ops (operator-m2) & Lead Engineer (project-engineer · White Helmet):
  //    Lead sits at AI Wing PC (22s) <-> walks cleanly around desks through Cloud Single Door & up symmetrical SE L-Staircase to maintain 4 Floor 2 front2front servers!
  const INFRA_TASK_SEC = 30;
  const ENG_CHAT_SEC = 10;
  const ENG_PC_SIT_SEC = 30;
  const INFRA_SPEED = 2.95;

  let infraEngTarget: null | 'operator-m1' | 'operator-m2' = null;
  let infraEngNext: 'operator-m1' | 'operator-m2' = 'operator-m1';

  const m1PcSeat: readonly [number, number] = [13.57, -31.4];
  const m1UnitSpot: readonly [number, number] = [16.6, -38.5];
  const m1MeetSpot: readonly [number, number] = [18.4, -37.8];
  const m1UnitToPcPath: ReadonlyArray<readonly [number, number]> = [
    [16.6, -35.8],
    [16.0, -31.4],
    m1PcSeat,
  ];
  const m1PcToUnitPath: ReadonlyArray<readonly [number, number]> = [
    [16.0, -31.4],
    [16.6, -35.8],
    m1UnitSpot,
  ];
  const m1PcToEngPath: ReadonlyArray<readonly [number, number]> = [
    [16.0, -31.4],
    [17.8, -35.4],
    m1MeetSpot,
  ];
  const m1UnitToEngPath: ReadonlyArray<readonly [number, number]> = [
    [16.6, -37.8],
    m1MeetSpot,
  ];
  const m1EngToPcPath: ReadonlyArray<readonly [number, number]> = [
    [17.8, -35.4],
    [16.0, -31.4],
    m1PcSeat,
  ];

  // Cloud East PC relocated clear North of SE L-Staircase at { x: 32.15, z: -37.6 }
  const m2PcSeat: readonly [number, number] = [30.93, -37.6];
  const m2UnitSpot: readonly [number, number] = [26.0, -38.5];
  const m2MeetSpot: readonly [number, number] = [24.0, -37.8];
  const m2UnitToPcPath: ReadonlyArray<readonly [number, number]> = [
    [26.0, -37.6],
    [28.4, -37.6],
    m2PcSeat,
  ];
  const m2PcToUnitPath: ReadonlyArray<readonly [number, number]> = [
    [28.4, -37.6],
    [26.0, -38.5],
  ];
  const m2PcToEngPath: ReadonlyArray<readonly [number, number]> = [
    [28.4, -37.6],
    [25.2, -37.6],
    m2MeetSpot,
  ];
  const m2UnitToEngPath: ReadonlyArray<readonly [number, number]> = [
    [26.0, -37.8],
    m2MeetSpot,
  ];
  const m2EngToPcPath: ReadonlyArray<readonly [number, number]> = [
    [25.2, -37.6],
    [28.4, -37.6],
    m2PcSeat,
  ];

  const aiDeskWs = workstationSpots[15];
  const engPcSeat: readonly [number, number] = getChairSpot(aiDeskWs); // [30.93, -26.8]
  const engMonitorLookYaw = aiDeskWs.rotY + Math.PI; // Math.PI / 2 facing East wall (+X)
  const engPcApproach: readonly [number, number] = [29.0, -26.8]; // Clear West of NE corner desk & North of Support desk
  const engM1Spot: readonly [number, number] = [19.8, -37.8];
  const engM2Spot: readonly [number, number] = [22.6, -37.8];

  // Direct route from NE AI Wing corner PC through Cloud Door & along central aisle to meet operator-m1 at [19.8, -37.8] on Floor 1
  const engToM1Path: ReadonlyArray<readonly [number, number] | readonly [number, number, number]> = [
    [engPcApproach[0], engPcApproach[1], ROOM_FLOOR_TOP],
    [23.5, -26.8, ROOM_FLOOR_TOP],
    [21.1, -26.8, ROOM_FLOOR_TOP],        // Outside Cloud Room single sliding door
    [21.1, -29.85, ROOM_FLOOR_TOP],       // Inside Cloud Room sliding door
    [21.1, -34.0, ROOM_FLOOR_TOP],        // Central aisle between server racks
    [19.8, -35.2, ROOM_FLOOR_TOP],        // Turn into West rack corridor
    [engM1Spot[0], engM1Spot[1], ROOM_FLOOR_TOP], // Face operator-m1 at [19.8, -37.8]
  ];
  const engM1ToPcPath: ReadonlyArray<readonly [number, number] | readonly [number, number, number]> = [
    [19.8, -35.2, ROOM_FLOOR_TOP],
    [21.1, -34.0, ROOM_FLOOR_TOP],
    [21.1, -29.85, ROOM_FLOOR_TOP],
    [21.1, -26.8, ROOM_FLOOR_TOP],
    [23.5, -26.8, ROOM_FLOOR_TOP],
    [engPcApproach[0], engPcApproach[1], ROOM_FLOOR_TOP],
    [engPcSeat[0], engPcSeat[1], ROOM_FLOOR_TOP], // Return to AI Wing PC seat to continue job
  ];

  // Alternating route from NE AI Wing corner PC through Cloud Door & along central aisle to meet operator-m2 at [22.6, -37.8] on Floor 1
  const engToM2Path: ReadonlyArray<readonly [number, number] | readonly [number, number, number]> = [
    [engPcApproach[0], engPcApproach[1], ROOM_FLOOR_TOP],
    [23.5, -26.8, ROOM_FLOOR_TOP],
    [21.1, -26.8, ROOM_FLOOR_TOP],        // Outside Cloud Room single sliding door
    [21.1, -29.85, ROOM_FLOOR_TOP],       // Inside Cloud Room sliding door
    [21.1, -34.0, ROOM_FLOOR_TOP],        // Central aisle between server racks
    [22.6, -35.2, ROOM_FLOOR_TOP],        // Turn into East panel corridor
    [engM2Spot[0], engM2Spot[1], ROOM_FLOOR_TOP], // Face operator-m2 at [22.6, -37.8]
  ];
  const engM2ToPcPath: ReadonlyArray<readonly [number, number] | readonly [number, number, number]> = [
    [22.6, -35.2, ROOM_FLOOR_TOP],
    [21.1, -34.0, ROOM_FLOOR_TOP],
    [21.1, -29.85, ROOM_FLOOR_TOP],
    [21.1, -26.8, ROOM_FLOOR_TOP],
    [23.5, -26.8, ROOM_FLOOR_TOP],
    [engPcApproach[0], engPcApproach[1], ROOM_FLOOR_TOP],
    [engPcSeat[0], engPcSeat[1], ROOM_FLOOR_TOP], // Return to AI Wing PC seat to continue job
  ];

  const engToFloor2Path: ReadonlyArray<readonly [number, number] | readonly [number, number, number]> = [
    [22.6, -35.2, ROOM_FLOOR_TOP],
    [27.05, -29.85, ROOM_FLOOR_TOP],      // Base of SE Cloud L-staircase
    [31.65, -29.85, 5.72],               // Climb lower flight
    [32.40, -32.50, MEZZANINE_FLOOR_Y],  // Climb upper flight to Floor 2 landing
    [29.5, -37.6, MEZZANINE_FLOOR_Y],    // Floor 2 server check spot (30sec inspection)
  ];

  const engFloor2ToM1Path: ReadonlyArray<readonly [number, number] | readonly [number, number, number]> = [
    [29.5, -37.6, MEZZANINE_FLOOR_Y],
    [32.40, -32.50, MEZZANINE_FLOOR_Y],
    [31.65, -29.85, 5.72],
    [27.05, -29.85, ROOM_FLOOR_TOP],      // Descend SE staircase to Floor 1
    [19.8, -35.2, ROOM_FLOOR_TOP],
    [engM1Spot[0], engM1Spot[1], ROOM_FLOOR_TOP], // Round 2 chat with operator-m1
  ];

  const m1Patrol = {
    phase: 'to_unit' as 'to_unit' | 'stand_unit' | 'to_pc' | 'sit_pc' | 'to_eng' | 'at_eng',
    timer: 0,
    wpIndex: 0,
    walkPhase: 0,
    isWalking: true,
    isSeated: false,
    moveYaw: Math.PI,
  };

  const m2Patrol = {
    phase: 'to_pc' as 'to_unit' | 'stand_unit' | 'to_pc' | 'sit_pc' | 'to_eng' | 'at_eng',
    timer: 0,
    wpIndex: 0,
    walkPhase: 0,
    isWalking: true,
    isSeated: false,
    moveYaw: 0,
  };

  const engPatrol = {
    phase: 'sit_pc' as
      | 'sit_pc'
      | 'to_op_1'
      | 'wait_op_1'
      | 'at_op_1'
      | 'to_op_2'
      | 'wait_op_2'
      | 'at_op_2'
      | 'to_floor2'
      | 'inspect_server'
      | 'to_op_round2_1'
      | 'wait_op_round2_1'
      | 'at_op_round2_1'
      | 'to_op_round2_2'
      | 'wait_op_round2_2'
      | 'at_op_round2_2'
      | 'to_pc',
    target: 'operator-m1' as 'operator-m1' | 'operator-m2',
    timer: 14.0, // Starts cleanly seated at AI Wing PC before heading straight to Cloud Room
    wpIndex: 0,
    walkPhase: 0,
    isWalking: false,
    isSeated: true,
    moveYaw: engMonitorLookYaw,
  };

  function setDoorOpenProgress(open01: number) {
    const t = THREE.MathUtils.clamp(open01, 0, 1);
    doorRawProgress = t;
    const e = THREE.MathUtils.smoothstep(t, 0, 1);

    leftOuterDoor.position.x = -2.78 - 1.9 * e;
    leftInnerDoor.position.x = -0.945 - 3.735 * e;
    rightOuterDoor.position.x = 2.78 + 1.9 * e;
    rightInnerDoor.position.x = 0.945 + 3.735 * e;

    lintelSliderL.position.x = -0.92 - 1.95 * e;
    lintelSliderR.position.x = 0.92 + 1.95 * e;
  }

  function update(
    elapsed: number,
    delta: number,
    cameraPos: THREE.Vector3,
    theme: ThemeConfig,
    phase: JourneyPhase,
    reducedMotion: boolean
  ) {
    const dt = Math.min(delta, 0.05);

    // UV Texture Scrolling for Infrastructure Data Conduits & Interactive Wayfinding Portals (zero extra draw calls)
    if (!reducedMotion) {
      dataConduitTex.offset.x = (elapsed * 0.45) % 1;
      portalEnergyTex.offset.y = -(elapsed * 0.62) % 1;
    }

    // Smoothly damped entrance canopy lighting (eliminates abrupt intensity jumps on sliding glass)
    const distToDoor = Math.hypot(cameraPos.x, cameraPos.z - 14);
    const proximityBoost = THREE.MathUtils.clamp(1 - distToDoor / 48, 0, 1);
    const canopyScale = theme.dark ? 1.0 : theme.id === 'sakura' ? 0.52 : 0.24;
    const targetEntranceIntensity = canopyScale * (6.2 + proximityBoost * 8.2);
    entranceLight.intensity = THREE.MathUtils.lerp(
      entranceLight.intensity,
      targetEntranceIntensity,
      1 - Math.exp(-6 * dt)
    );

    // Deterministic lift door state machine with spatial hysteresis (never chatters near threshold)
    const nearDoorX = Math.abs(cameraPos.x) < (doorLatchedOpen ? 9.5 : 8.2);
    if (phase === 'approaching') {
      doorLatchedOpen = cameraPos.z < 40 && cameraPos.z > 4.6 && nearDoorX;
    } else if (phase === 'exiting') {
      doorLatchedOpen = cameraPos.z < 20.5;
    } else if (phase === 'arrival') {
      doorLatchedOpen = doorLatchedOpen
        ? cameraPos.z < 25.5 && cameraPos.z > 5.2 && nearDoorX
        : cameraPos.z < 23.0 && cameraPos.z > 6.5 && nearDoorX;
    } else if (phase === 'lobby') {
      doorLatchedOpen = doorLatchedOpen
        ? cameraPos.z > 6.4 && cameraPos.z < 23.0 && nearDoorX
        : cameraPos.z > 7.4 && cameraPos.z < 21.5 && nearDoorX;
    } else {
      doorLatchedOpen = false;
    }
    const doorTarget = doorLatchedOpen ? 1 : 0;

    if (reducedMotion) {
      if (doorRawProgress !== doorTarget) {
        setDoorOpenProgress(doorTarget);
      }
    } else if (doorRawProgress !== doorTarget) {
      const rate = doorTarget > doorRawProgress ? 1.45 : 1.25;
      const diff = doorTarget - doorRawProgress;
      const step = rate * dt;
      const next =
        Math.abs(diff) <= step
          ? doorTarget
          : doorRawProgress + Math.sign(diff) * step;
      setDoorOpenProgress(next);
    }

    // Smoothly animate all Automatic Room Sliding Glass Doors (floor-matched 3D proximity for F1 & F2)
    const DOOR_TRIGGER_RADIUS = 6.4;
    for (let d = 0; d < autoRoomDoors.length; d++) {
      const door = autoRoomDoors[d];
      let shouldOpen =
        Math.abs(cameraPos.y - (door.baseFloorY + 2.2)) < 4.5 &&
        Math.hypot(cameraPos.x - door.cx, cameraPos.z - door.cz) < DOOR_TRIGGER_RADIUS;
      if (!shouldOpen) {
        for (let n = 0; n < npcHandles.length; n++) {
          const np = npcHandles[n].group.position;
          if (
            Math.abs(np.y - door.baseFloorY) < 2.2 &&
            Math.hypot(np.x - door.cx, np.z - door.cz) < DOOR_TRIGGER_RADIUS
          ) {
            shouldOpen = true;
            break;
          }
        }
      }
      const target = shouldOpen ? 1 : 0;
      door.progress = reducedMotion
        ? target
        : THREE.MathUtils.damp(door.progress, target, 6.8, dt);
      const slide = THREE.MathUtils.smoothstep(door.progress, 0, 1) * door.slideSpan;
      door.leftLeaf.position.x = -door.baseOffset - slide;
      door.rightLeaf.position.x = door.baseOffset + slide;
    }

    // Smooth, flicker-free lift status header & door edge indicator color/intensity
    const isMovingDoor = doorRawProgress > 0.02 && doorRawProgress < 0.98;
    const isOpenDoor = doorRawProgress >= 0.98;
    const activeGlowColor = isOpenDoor
      ? '#10b981'
      : isMovingDoor
      ? '#22d3ee'
      : theme.emissiveSecondary;
    const colorBlend = 1 - Math.exp(-8 * dt);
    _targetColor.set(activeGlowColor);
    liftStatusMat.color.lerp(_targetColor, colorBlend);
    liftStatusMat.emissive.lerp(_targetColor, colorBlend);
    const statusIntensity = isMovingDoor ? 1.35 : isOpenDoor ? 1.25 : 0.95;
    liftStatusMat.emissiveIntensity = THREE.MathUtils.lerp(
      liftStatusMat.emissiveIntensity,
      statusIntensity,
      colorBlend
    );

    _targetEdgeColor.set(isOpenDoor ? '#10b981' : theme.emissiveAccent);
    doorEdgeMat.color.lerp(_targetEdgeColor, colorBlend);
    doorEdgeMat.emissive.lerp(_targetEdgeColor, colorBlend);
    const edgeIntensity = isMovingDoor ? 1.22 : isOpenDoor ? 1.15 : 0.95;
    doorEdgeMat.emissiveIntensity = THREE.MathUtils.lerp(
      doorEdgeMat.emissiveIntensity,
      edgeIntensity,
      colorBlend
    );

    // Central Kinetic Installation rotation
    gyroOuter.rotation.y = elapsed * 0.42;
    gyroOuter.rotation.x = Math.sin(elapsed * 0.35) * 0.35;
    gyroInner.rotation.z = -elapsed * 0.65;
    gyroInner.rotation.y = Math.cos(elapsed * 0.4) * 0.5;
    coreCrystal.rotation.y = elapsed * 0.9;
    coreCrystal.position.y = 4.2 + Math.sin(elapsed * 1.8) * 0.22;

    // AsyaAI 3D sculpture: smoothly turns to face camera when interacting in Projects/Lobby
    if (asyaPulse > 0) {
      asyaPulse = Math.max(0, asyaPulse - dt * 2.6);
    }
    const pulseWave = Math.sin(asyaPulse * Math.PI);
    const isAsyaHovered = hoveredInteractiveMesh === asyaHitbox;
    asyaGroup.position.y =
      0.8 + Math.sin(elapsed * 1.6) * 0.16 + (isAsyaHovered ? 0.22 : 0) + pulseWave * 0.18;

    asyaGroup.getWorldPosition(_worldPos);
    const engageAsya =
      isAsyaHovered ||
      asyaPulse > 0 ||
      (phase === 'lobby' && cameraPos.x > 4 && cameraPos.z < 4);
    const asyaTargetYaw = engageAsya
      ? Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z)
      : -Math.PI / 3 + Math.sin(elapsed * 0.6) * 0.14;
    asyaGroup.rotation.y = dampAngleY(asyaGroup.rotation.y, asyaTargetYaw, 6.5, dt);
    chestCore.scale.setScalar(1 + pulseWave * 0.28);
    antBulb.scale.setScalar(1 + pulseWave * 0.32);

    // Project Showcase Slab: smoothly faces camera when inspecting East Wing / hovering
    const isProjHovered = hoveredInteractiveMesh === projSlab;
    projSlab.getWorldPosition(_worldPos);
    const engageProj = isProjHovered || (phase === 'lobby' && cameraPos.x > 4);
    const projTargetYaw = engageProj
      ? Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z)
      : -Math.PI / 5;
    projSlab.rotation.y = dampAngleY(projSlab.rotation.y, projTargetYaw, 5.5, dt);

    // --- NPC CHOREOGRAPHY UPDATES ---
    const mainStaffNpc = npcHandles.find((n) => n.id === 'main-staff');
    const toolsNpc = npcHandles.find((n) => n.id === 'tools-staff');
    const engNpc = npcHandles.find((n) => n.id === 'project-engineer');
    const femOperator = npcHandles.find((n) => n.id === 'operator-f1');
    const authorNpc = npcHandles.find((n) => n.id === 'more-author');
    const blueFrontNpc = npcHandles.find((n) => n.id === 'operator-f2');
    const m1Npc = npcHandles.find((n) => n.id === 'operator-m1');
    const m2Npc = npcHandles.find((n) => n.id === 'operator-m2');
    const guestLeftNpc = npcHandles.find((n) => n.id === 'guest-left');
    const guestRightNpc = npcHandles.find((n) => n.id === 'guest-right');
    const baristaNpc = npcHandles.find((n) => n.id === 'coffee-barista');

    // A. Staff Galeri (tools-staff): Reception (5s) -> CardTool Monitors (5x sideways, 5s) -> SW PC Sit (18s) -> Loop
    if (toolsNpc) {
      if (reducedMotion) {
        toolsPatrol.isWalking = false;
      } else if (toolsPatrol.phase === 'to_reception') {
        toolsPatrol.isWalking = true;
        toolsPatrol.isSeated = false;
        const targetEnd = toolsToReceptionPath.length - 1;
        const res = stepAlongWaypoints(toolsNpc, toolsToReceptionPath, toolsPatrol.wpIndex, 3.2, dt);
        if (res.yaw !== null) toolsPatrol.moveYaw = res.yaw;
        toolsPatrol.wpIndex = res.wpIndex;
        toolsPatrol.walkPhase += dt * 7.8;
        // Before entering final reception slot, check reception mutex so never collides with Guests
        if (toolsPatrol.wpIndex === targetEnd && receptionBusyBy !== null && receptionBusyBy !== 'tools') {
          toolsPatrol.phase = 'wait_reception';
          toolsPatrol.isWalking = false;
        } else if (res.arrived) {
          receptionBusyBy = 'tools';
          toolsPatrol.phase = 'at_reception';
          toolsPatrol.isWalking = false;
          toolsPatrol.timer = 0;
        }
      } else if (toolsPatrol.phase === 'wait_reception') {
        toolsPatrol.isWalking = false;
        if (receptionBusyBy === null) {
          receptionBusyBy = 'tools';
          toolsPatrol.phase = 'to_reception';
          toolsPatrol.wpIndex = toolsToReceptionPath.length - 1;
          toolsPatrol.isWalking = true;
        }
      } else if (toolsPatrol.phase === 'at_reception') {
        toolsPatrol.isWalking = false;
        toolsPatrol.isSeated = false;
        toolsPatrol.timer += dt;
        if (toolsPatrol.timer >= RECEPTION_INTERACT_SEC) {
          if (receptionBusyBy === 'tools') receptionBusyBy = null;
          toolsPatrol.phase = 'to_card';
          toolsPatrol.cardIdx = 0;
          toolsPatrol.wpIndex = 0;
          toolsPatrol.isWalking = true;
          toolsPatrol.timer = 0;
        }
      } else if (toolsPatrol.phase === 'to_card') {
        toolsPatrol.isWalking = true;
        toolsPatrol.isSeated = false;
        const path =
          toolsPatrol.cardIdx === 0
            ? receptionToFirstCardPath
            : [cardInspectSpots[toolsPatrol.cardIdx].stand];
        const res = stepAlongWaypoints(toolsNpc, path, toolsPatrol.wpIndex, 3.0, dt);
        if (res.yaw !== null) toolsPatrol.moveYaw = res.yaw;
        toolsPatrol.wpIndex = res.wpIndex;
        toolsPatrol.walkPhase += dt * 7.6;
        if (res.arrived) {
          toolsPatrol.phase = 'check_card';
          toolsPatrol.isWalking = false;
          toolsPatrol.timer = 0;
        }
      } else if (toolsPatrol.phase === 'check_card') {
        toolsPatrol.isWalking = false;
        toolsPatrol.isSeated = false;
        toolsPatrol.timer += dt;
        if (toolsPatrol.timer >= CARD_CHECK_SEC) {
          if (toolsPatrol.cardIdx < cardInspectSpots.length - 1) {
            toolsPatrol.cardIdx += 1;
            toolsPatrol.phase = 'to_card';
            toolsPatrol.wpIndex = 0;
            toolsPatrol.isWalking = true;
          } else {
            toolsPatrol.phase = 'to_pc';
            toolsPatrol.wpIndex = 0;
            toolsPatrol.isWalking = true;
          }
          toolsPatrol.timer = 0;
        }
      } else if (toolsPatrol.phase === 'to_pc') {
        toolsPatrol.isWalking = true;
        toolsPatrol.isSeated = false;
        const res = stepAlongWaypoints(toolsNpc, card5ToSwPcPath, toolsPatrol.wpIndex, 3.1, dt);
        if (res.yaw !== null) toolsPatrol.moveYaw = res.yaw;
        toolsPatrol.wpIndex = res.wpIndex;
        toolsPatrol.walkPhase += dt * 7.6;
        if (res.arrived) {
          toolsPatrol.phase = 'sit_pc';
          toolsPatrol.isWalking = false;
          toolsPatrol.isSeated = true;
          toolsPatrol.timer = 0;
        }
      } else {
        toolsPatrol.isWalking = false;
        toolsPatrol.isSeated = true;
        toolsPatrol.timer += dt;
        // Stay productive at PC until Reception is free so no NPC ever waits standing idle
        if (toolsPatrol.timer >= TOOLS_PC_SIT_SEC && receptionBusyBy === null) {
          receptionBusyBy = 'tools';
          toolsPatrol.phase = 'to_reception';
          toolsPatrol.wpIndex = 0;
          toolsPatrol.isSeated = false;
          toolsPatrol.isWalking = true;
          toolsPatrol.timer = 0;
        }
      }
    }

    // B. Author (more-author) & Female DevTool Operator (operator-f1) Joint Choreography:
    //    Floor 2 Conference Laptops (22s) -> Coffee Bar Stools (14s) -> East Break Lounge Sofa beside Barista (22s)
    //    -> Own Floor 1 Work Desks (More PC / ToolDev PC, 14s) -> Climb More SW L-Staircase -> Loop continuously!
    if (femOperator && authorNpc) {
      if (reducedMotion) {
        femPatrol.isWalking = false;
        authorPatrol.isWalking = false;
      } else {
        // Author Patrol
        if (authorPatrol.phase === 'home_pc') {
          authorPatrol.isWalking = false;
          authorPatrol.isSeated = true;
          authorPatrol.onSofa = false;
          authorPatrol.onBarStool = false;
          authorPatrol.timer += dt;
          if (authorPatrol.timer >= AUTHOR_PC_SIT_SEC) {
            authorPatrol.phase = 'to_coffee';
            authorPatrol.wpIndex = 0;
            authorPatrol.isSeated = false;
            authorPatrol.isWalking = true;
            authorPatrol.timer = 0;

            femPatrol.phase = 'to_coffee';
            femPatrol.wpIndex = 0;
            femPatrol.isSeated = false;
            femPatrol.isWalking = true;
            femPatrol.pauseTimer = 0;
          }
        } else if (authorPatrol.phase === 'to_coffee') {
          authorPatrol.isWalking = true;
          authorPatrol.isSeated = false;
          authorPatrol.onSofa = false;
          authorPatrol.onBarStool = false;
          const res = stepAlongWaypoints(authorNpc, authorToCoffeePath, authorPatrol.wpIndex, PATROL_SPEED, dt);
          if (res.yaw !== null) authorPatrol.moveYaw = res.yaw;
          authorPatrol.wpIndex = res.wpIndex;
          authorPatrol.walkPhase += dt * 7.8;
          if (res.arrived) {
            authorPatrol.phase = 'at_coffee';
            authorPatrol.isWalking = false;
            authorPatrol.isSeated = true;
            authorPatrol.onBarStool = true;
            authorPatrol.timer = 0;
          }
        } else if (authorPatrol.phase === 'at_coffee') {
          authorPatrol.isWalking = false;
          authorPatrol.isSeated = true;
          authorPatrol.onSofa = false;
          authorPatrol.onBarStool = true;
          authorPatrol.timer += dt;
          if (authorPatrol.timer >= AUTHOR_BAR_SEC && femPatrol.phase === 'at_coffee') {
            authorPatrol.phase = 'to_se_sofa';
            authorPatrol.wpIndex = 0;
            authorPatrol.isSeated = false;
            authorPatrol.onBarStool = false;
            authorPatrol.isWalking = true;
            authorPatrol.timer = 0;

            femPatrol.phase = 'to_se_sofa';
            femPatrol.wpIndex = 0;
            femPatrol.isSeated = false;
            femPatrol.onBarStool = false;
            femPatrol.isWalking = true;
            femPatrol.pauseTimer = 0;
          }
        } else if (authorPatrol.phase === 'to_se_sofa') {
          authorPatrol.isWalking = true;
          authorPatrol.isSeated = false;
          authorPatrol.onSofa = false;
          authorPatrol.onBarStool = false;
          const res = stepAlongWaypoints(authorNpc, authorToSeSofaPath, authorPatrol.wpIndex, PATROL_SPEED * 1.12, dt);
          if (res.yaw !== null) authorPatrol.moveYaw = res.yaw;
          authorPatrol.wpIndex = res.wpIndex;
          authorPatrol.walkPhase += dt * 7.8;
          if (res.arrived) {
            authorPatrol.phase = 'at_se_sofa';
            authorPatrol.isWalking = false;
            authorPatrol.isSeated = true;
            authorPatrol.onSofa = true;
            authorPatrol.timer = 0;
          }
        } else if (authorPatrol.phase === 'at_se_sofa') {
          authorPatrol.isWalking = false;
          authorPatrol.isSeated = true;
          authorPatrol.onSofa = true;
          if (femPatrol.phase === 'at_se_sofa') {
            authorPatrol.timer += dt;
            if (authorPatrol.timer >= SOFA_HANGOUT_SEC) {
              authorPatrol.phase = 'to_f1_pc';
              authorPatrol.wpIndex = 0;
              authorPatrol.isSeated = false;
              authorPatrol.onSofa = false;
              authorPatrol.isWalking = true;
              authorPatrol.timer = 0;

              femPatrol.phase = 'to_f1_pc';
              femPatrol.wpIndex = 0;
              femPatrol.isSeated = false;
              femPatrol.onSofa = false;
              femPatrol.isWalking = true;
              femPatrol.pauseTimer = 0;
            }
          }
        } else if (authorPatrol.phase === 'to_f1_pc') {
          authorPatrol.isWalking = true;
          authorPatrol.isSeated = false;
          authorPatrol.onSofa = false;
          authorPatrol.onBarStool = false;
          const res = stepAlongWaypoints(authorNpc, authorSeSofaToF1Path, authorPatrol.wpIndex, PATROL_SPEED * 1.1, dt);
          if (res.yaw !== null) authorPatrol.moveYaw = res.yaw;
          authorPatrol.wpIndex = res.wpIndex;
          authorPatrol.walkPhase += dt * 7.8;
          if (res.arrived) {
            authorPatrol.phase = 'at_f1_pc';
            authorPatrol.isWalking = false;
            authorPatrol.isSeated = true;
            authorPatrol.onSofa = false;
            authorPatrol.onBarStool = false;
            authorPatrol.timer = 0;
          }
        } else if (authorPatrol.phase === 'at_f1_pc') {
          authorPatrol.isWalking = false;
          authorPatrol.isSeated = true;
          authorPatrol.onSofa = false;
          authorPatrol.onBarStool = false;
          authorPatrol.timer += dt;
          if (authorPatrol.timer >= F1_PC_WORK_SEC && femPatrol.phase === 'at_f1_pc') {
            authorPatrol.phase = 'to_pc';
            authorPatrol.wpIndex = 0;
            authorPatrol.isSeated = false;
            authorPatrol.isWalking = true;
            authorPatrol.timer = 0;

            femPatrol.phase = 'to_pc';
            femPatrol.wpIndex = 0;
            femPatrol.isSeated = false;
            femPatrol.isWalking = true;
            femPatrol.pauseTimer = 0;
          }
        } else {
          authorPatrol.isWalking = true;
          authorPatrol.isSeated = false;
          authorPatrol.onSofa = false;
          authorPatrol.onBarStool = false;
          const res = stepAlongWaypoints(authorNpc, authorSeSofaToPcPath, authorPatrol.wpIndex, PATROL_SPEED * 1.12, dt);
          if (res.yaw !== null) authorPatrol.moveYaw = res.yaw;
          authorPatrol.wpIndex = res.wpIndex;
          authorPatrol.walkPhase += dt * 7.8;
          if (res.arrived) {
            authorPatrol.phase = 'home_pc';
            authorPatrol.isWalking = false;
            authorPatrol.isSeated = true;
            authorPatrol.onSofa = false;
            authorPatrol.onBarStool = false;
            authorPatrol.timer = 0;
          }
        }

        // Female DevTool Patrol
        if (femPatrol.phase === 'sit_pc') {
          femPatrol.isWalking = false;
          femPatrol.isSeated = true;
          femPatrol.onSofa = false;
          femPatrol.onBarStool = false;
          femPatrol.pauseTimer += dt;
          if (femPatrol.pauseTimer >= PC_SIT_SEC && authorPatrol.phase === 'home_pc') {
            femPatrol.phase = 'to_coffee';
            femPatrol.wpIndex = 0;
            femPatrol.isSeated = false;
            femPatrol.isWalking = true;
            femPatrol.pauseTimer = 0;

            authorPatrol.phase = 'to_coffee';
            authorPatrol.wpIndex = 0;
            authorPatrol.isSeated = false;
            authorPatrol.isWalking = true;
            authorPatrol.timer = 0;
          }
        } else if (femPatrol.phase === 'to_coffee') {
          femPatrol.isWalking = true;
          femPatrol.isSeated = false;
          femPatrol.onSofa = false;
          femPatrol.onBarStool = false;
          const res = stepAlongWaypoints(femOperator, femToCoffeePath, femPatrol.wpIndex, PATROL_SPEED, dt);
          if (res.yaw !== null) femPatrol.moveYaw = res.yaw;
          femPatrol.wpIndex = res.wpIndex;
          femPatrol.walkPhase += dt * 7.8;
          if (res.arrived) {
            femPatrol.phase = 'at_coffee';
            femPatrol.isWalking = false;
            femPatrol.isSeated = true;
            femPatrol.onBarStool = true;
            femPatrol.pauseTimer = 0;
          }
        } else if (femPatrol.phase === 'at_coffee') {
          femPatrol.isWalking = false;
          femPatrol.isSeated = true;
          femPatrol.onSofa = false;
          femPatrol.onBarStool = true;
          femPatrol.pauseTimer += dt;
          if (femPatrol.pauseTimer >= AUTHOR_BAR_SEC && authorPatrol.phase === 'at_coffee') {
            femPatrol.phase = 'to_se_sofa';
            femPatrol.wpIndex = 0;
            femPatrol.isSeated = false;
            femPatrol.onBarStool = false;
            femPatrol.isWalking = true;
            femPatrol.pauseTimer = 0;

            authorPatrol.phase = 'to_se_sofa';
            authorPatrol.wpIndex = 0;
            authorPatrol.isSeated = false;
            authorPatrol.onBarStool = false;
            authorPatrol.isWalking = true;
            authorPatrol.timer = 0;
          }
        } else if (femPatrol.phase === 'to_se_sofa') {
          femPatrol.isWalking = true;
          femPatrol.isSeated = false;
          femPatrol.onSofa = false;
          femPatrol.onBarStool = false;
          const res = stepAlongWaypoints(femOperator, femToSeSofaPath, femPatrol.wpIndex, PATROL_SPEED, dt);
          if (res.yaw !== null) femPatrol.moveYaw = res.yaw;
          femPatrol.wpIndex = res.wpIndex;
          femPatrol.walkPhase += dt * 7.8;
          if (res.arrived) {
            femPatrol.phase = 'at_se_sofa';
            femPatrol.isWalking = false;
            femPatrol.isSeated = true;
            femPatrol.onSofa = true;
            femPatrol.pauseTimer = 0;
          }
        } else if (femPatrol.phase === 'at_se_sofa') {
          femPatrol.isWalking = false;
          femPatrol.isSeated = true;
          femPatrol.onSofa = true;
          if (authorPatrol.phase === 'at_se_sofa') {
            femPatrol.pauseTimer += dt;
            if (femPatrol.pauseTimer >= SOFA_HANGOUT_SEC) {
              femPatrol.phase = 'to_f1_pc';
              femPatrol.wpIndex = 0;
              femPatrol.isSeated = false;
              femPatrol.onSofa = false;
              femPatrol.isWalking = true;
              femPatrol.pauseTimer = 0;

              authorPatrol.phase = 'to_f1_pc';
              authorPatrol.wpIndex = 0;
              authorPatrol.isSeated = false;
              authorPatrol.onSofa = false;
              authorPatrol.isWalking = true;
              authorPatrol.timer = 0;
            }
          }
        } else if (femPatrol.phase === 'to_f1_pc') {
          femPatrol.isWalking = true;
          femPatrol.isSeated = false;
          femPatrol.onSofa = false;
          femPatrol.onBarStool = false;
          const res = stepAlongWaypoints(femOperator, femSeSofaToF1Path, femPatrol.wpIndex, PATROL_SPEED * 1.1, dt);
          if (res.yaw !== null) femPatrol.moveYaw = res.yaw;
          femPatrol.wpIndex = res.wpIndex;
          femPatrol.walkPhase += dt * 7.8;
          if (res.arrived) {
            femPatrol.phase = 'at_f1_pc';
            femPatrol.isWalking = false;
            femPatrol.isSeated = true;
            femPatrol.onSofa = false;
            femPatrol.onBarStool = false;
            femPatrol.pauseTimer = 0;
          }
        } else if (femPatrol.phase === 'at_f1_pc') {
          femPatrol.isWalking = false;
          femPatrol.isSeated = true;
          femPatrol.onSofa = false;
          femPatrol.onBarStool = false;
          femPatrol.pauseTimer += dt;
          if (femPatrol.pauseTimer >= F1_PC_WORK_SEC && authorPatrol.phase === 'at_f1_pc') {
            femPatrol.phase = 'to_pc';
            femPatrol.wpIndex = 0;
            femPatrol.isSeated = false;
            femPatrol.isWalking = true;
            femPatrol.pauseTimer = 0;

            authorPatrol.phase = 'to_pc';
            authorPatrol.wpIndex = 0;
            authorPatrol.isSeated = false;
            authorPatrol.isWalking = true;
            authorPatrol.timer = 0;
          }
        } else {
          femPatrol.isWalking = true;
          femPatrol.isSeated = false;
          femPatrol.onSofa = false;
          femPatrol.onBarStool = false;
          const res = stepAlongWaypoints(femOperator, femSeSofaToPcPath, femPatrol.wpIndex, PATROL_SPEED, dt);
          if (res.yaw !== null) femPatrol.moveYaw = res.yaw;
          femPatrol.wpIndex = res.wpIndex;
          femPatrol.walkPhase += dt * 7.8;
          if (res.arrived) {
            femPatrol.phase = 'sit_pc';
            femPatrol.isWalking = false;
            femPatrol.isSeated = true;
            femPatrol.onSofa = false;
            femPatrol.onBarStool = false;
            femPatrol.pauseTimer = 0;
          }
        }
      }
    }

    // C. Female Support Operator (operator-f2): PC beside Lead Engineer in AI Wing;
    //    walks cleanly around stage & table to SE Sofa, sits down beside Pink Guest & discusses for 22s, then returns to PC!
    const rightGuestNeedsOp2 =
      supportBusyBy === 'guest-right' ||
      blueFrontPatrol.phase === 'to_stand' ||
      blueFrontPatrol.phase === 'stand' ||
      guestRightPatrol.phase === 'to_fem_op' ||
      guestRightPatrol.phase === 'at_fem_op';
    const supportNeedsOp2 =
      supportBusyBy !== null ||
      rightGuestNeedsOp2;

    const SUPPORT_SOFA_DISCUSS_SEC = 30;
    if (blueFrontNpc) {
      if (reducedMotion) {
        blueFrontPatrol.isWalking = false;
      } else if (blueFrontPatrol.phase === 'stand') {
        // Seated on SE Sofa beside Pink Guest discussing for 22s
        blueFrontPatrol.isWalking = false;
        blueFrontPatrol.isSeated = true;
        blueFrontPatrol.onSofa = true;
        blueFrontPatrol.timer += dt;
        if (blueFrontPatrol.timer >= SUPPORT_SOFA_DISCUSS_SEC) {
          if (supportBusyBy === 'guest-right') supportBusyBy = null;
          blueFrontPatrol.phase = 'to_pc';
          blueFrontPatrol.wpIndex = 0;
          blueFrontPatrol.isSeated = false;
          blueFrontPatrol.onSofa = false;
          blueFrontPatrol.isWalking = true;
          blueFrontPatrol.timer = 0;
        }
      } else if (blueFrontPatrol.phase === 'to_pc') {
        blueFrontPatrol.isWalking = true;
        blueFrontPatrol.isSeated = false;
        blueFrontPatrol.onSofa = false;
        const res = stepAlongWaypoints(blueFrontNpc, seToPcPath, blueFrontPatrol.wpIndex, 2.9, dt);
        if (res.yaw !== null) blueFrontPatrol.moveYaw = res.yaw;
        blueFrontPatrol.wpIndex = res.wpIndex;
        blueFrontPatrol.walkPhase += dt * 7.4;
        if (res.arrived) {
          blueFrontPatrol.phase = 'sit_pc';
          blueFrontPatrol.isWalking = false;
          blueFrontPatrol.isSeated = true;
          blueFrontPatrol.onSofa = false;
          blueFrontPatrol.timer = 0;
        }
      } else if (blueFrontPatrol.phase === 'sit_pc') {
        blueFrontPatrol.isWalking = false;
        blueFrontPatrol.isSeated = true;
        blueFrontPatrol.onSofa = false;
        blueFrontPatrol.timer += dt;
        if (
          blueFrontPatrol.timer >= 16.0 &&
          guestRightPatrol.phase === 'sofa_wait' &&
          supportBusyBy === null
        ) {
          supportBusyBy = 'guest-right';
          blueFrontPatrol.phase = 'to_stand';
          blueFrontPatrol.wpIndex = 0;
          blueFrontPatrol.isSeated = false;
          blueFrontPatrol.onSofa = false;
          blueFrontPatrol.isWalking = true;
          blueFrontPatrol.timer = 0;
        }
      } else {
        // to_stand: walks from AI Wing PC around stage & table to SE Pink Guest Sofa
        blueFrontPatrol.isWalking = true;
        blueFrontPatrol.isSeated = false;
        blueFrontPatrol.onSofa = false;
        const res = stepAlongWaypoints(blueFrontNpc, seToStandPath, blueFrontPatrol.wpIndex, 2.9, dt);
        if (res.yaw !== null) blueFrontPatrol.moveYaw = res.yaw;
        blueFrontPatrol.wpIndex = res.wpIndex;
        blueFrontPatrol.walkPhase += dt * 7.4;
        if (res.arrived) {
          blueFrontPatrol.phase = 'stand';
          blueFrontPatrol.isWalking = false;
          blueFrontPatrol.isSeated = true;
          blueFrontPatrol.onSofa = true;
          blueFrontPatrol.timer = 0;
        }
      }
    }

    // D. Two Guests (Red Left & Pink Right): Wait seated on SEPARATE sofas (SW vs SE),
    //    never stand daydreaming, interact strictly 1-on-1 (max 2 NPCs) with Receptionist / Support without conflict
    if (guestLeftNpc && guestRightNpc) {
      if (reducedMotion) {
        guestLeftPatrol.isWalking = false;
        guestRightPatrol.isWalking = false;
      } else {
        // Left Guest (Red Shirt · SW Sofa <-> Receptionist)
        if (guestLeftPatrol.phase === 'sofa_wait') {
          guestLeftPatrol.isWalking = false;
          guestLeftPatrol.isSeated = true;
          guestLeftPatrol.onSofa = true;
          guestLeftPatrol.timer += dt;
          if (guestLeftPatrol.timer >= GUEST_SW_SOFA_SEC && receptionBusyBy === null) {
            receptionBusyBy = 'guest-left';
            guestLeftPatrol.phase = 'to_reception';
            guestLeftPatrol.wpIndex = 0;
            guestLeftPatrol.isSeated = false;
            guestLeftPatrol.onSofa = false;
            guestLeftPatrol.isWalking = true;
            guestLeftPatrol.timer = 0;
          }
        } else if (guestLeftPatrol.phase === 'to_reception') {
          guestLeftPatrol.isWalking = true;
          const res = stepAlongWaypoints(guestLeftNpc, guestLeftToReceptionPath, guestLeftPatrol.wpIndex, GUEST_SPEED, dt);
          if (res.yaw !== null) guestLeftPatrol.moveYaw = res.yaw;
          guestLeftPatrol.wpIndex = res.wpIndex;
          guestLeftPatrol.walkPhase += dt * 7.6;
          if (res.arrived) {
            guestLeftPatrol.phase = 'at_reception';
            guestLeftPatrol.isWalking = false;
            guestLeftPatrol.timer = 0;
          }
        } else if (guestLeftPatrol.phase === 'at_reception') {
          guestLeftPatrol.isWalking = false;
          guestLeftPatrol.timer += dt;
          if (guestLeftPatrol.timer >= GUEST_CHAT_SEC) {
            if (receptionBusyBy === 'guest-left') receptionBusyBy = null;
            guestLeftPatrol.phase = 'to_sofa';
            guestLeftPatrol.wpIndex = 0;
            guestLeftPatrol.isWalking = true;
            guestLeftPatrol.timer = 0;
          }
        } else {
          guestLeftPatrol.isWalking = true;
          const res = stepAlongWaypoints(guestLeftNpc, guestLeftRecToSofaPath, guestLeftPatrol.wpIndex, GUEST_SPEED, dt);
          if (res.yaw !== null) guestLeftPatrol.moveYaw = res.yaw;
          guestLeftPatrol.wpIndex = res.wpIndex;
          guestLeftPatrol.walkPhase += dt * 7.6;
          if (res.arrived) {
            guestLeftPatrol.phase = 'sofa_wait';
            guestLeftPatrol.isWalking = false;
            guestLeftPatrol.isSeated = true;
            guestLeftPatrol.onSofa = true;
            guestLeftPatrol.timer = 0;
          }
        }

        // Right Guest (Pink Shirt · SE Sofa: 22s discussion with Support Staff, optional Receptionist visit when Support is back at PC)
        const supportEngaged =
          supportBusyBy === 'guest-right' ||
          blueFrontPatrol.phase === 'to_stand' ||
          blueFrontPatrol.phase === 'stand';
        if (guestRightPatrol.phase === 'sofa_wait') {
          guestRightPatrol.isWalking = false;
          guestRightPatrol.isSeated = true;
          guestRightPatrol.onSofa = true;
          guestRightPatrol.timer += dt;
          if (
            guestRightPatrol.timer >= GUEST_SE_SOFA_SEC &&
            !supportEngaged &&
            receptionBusyBy === null &&
            blueFrontPatrol.phase === 'sit_pc' &&
            blueFrontPatrol.timer < 12.0
          ) {
            receptionBusyBy = 'guest-right';
            guestRightPatrol.phase = 'to_reception';
            guestRightPatrol.wpIndex = 0;
            guestRightPatrol.isSeated = false;
            guestRightPatrol.onSofa = false;
            guestRightPatrol.isWalking = true;
            guestRightPatrol.timer = 0;
          }
        } else if (guestRightPatrol.phase === 'to_fem_op') {
          guestRightPatrol.isWalking = true;
          const res = stepAlongWaypoints(guestRightNpc, guestRightToFemOpPath, guestRightPatrol.wpIndex, GUEST_SPEED, dt);
          if (res.yaw !== null) guestRightPatrol.moveYaw = res.yaw;
          guestRightPatrol.wpIndex = res.wpIndex;
          guestRightPatrol.walkPhase += dt * 7.6;
          if (res.arrived) {
            guestRightPatrol.isWalking = false;
            guestRightPatrol.phase = 'at_fem_op';
            guestRightPatrol.timer = 0;
          }
        } else if (guestRightPatrol.phase === 'at_fem_op') {
          guestRightPatrol.isWalking = false;
          guestRightPatrol.timer += dt;
          if (guestRightPatrol.timer >= GUEST_CHAT_SEC) {
            guestRightPatrol.phase = 'to_sofa';
            guestRightPatrol.wpIndex = 0;
            guestRightPatrol.isWalking = true;
            guestRightPatrol.timer = 0;
          }
        } else if (guestRightPatrol.phase === 'to_reception') {
          guestRightPatrol.isWalking = true;
          const res = stepAlongWaypoints(guestRightNpc, guestRightFemOpToRecPath, guestRightPatrol.wpIndex, GUEST_SPEED, dt);
          if (res.yaw !== null) guestRightPatrol.moveYaw = res.yaw;
          guestRightPatrol.wpIndex = res.wpIndex;
          guestRightPatrol.walkPhase += dt * 7.6;
          if (res.arrived) {
            guestRightPatrol.phase = 'at_reception';
            guestRightPatrol.isWalking = false;
            guestRightPatrol.timer = 0;
          }
        } else if (guestRightPatrol.phase === 'at_reception') {
          guestRightPatrol.isWalking = false;
          guestRightPatrol.timer += dt;
          if (guestRightPatrol.timer >= GUEST_CHAT_SEC) {
            if (receptionBusyBy === 'guest-right') receptionBusyBy = null;
            guestRightPatrol.phase = 'to_sofa';
            guestRightPatrol.wpIndex = 0;
            guestRightPatrol.isWalking = true;
            guestRightPatrol.timer = 0;
          }
        } else {
          guestRightPatrol.isWalking = true;
          const fromRec = guestRightNpc.group.position.x < 10;
          const pathToUse = fromRec ? guestRightRecToSofaPath : guestRightFemOpToSofaPath;
          const res = stepAlongWaypoints(guestRightNpc, pathToUse, guestRightPatrol.wpIndex, GUEST_SPEED, dt);
          if (res.yaw !== null) guestRightPatrol.moveYaw = res.yaw;
          guestRightPatrol.wpIndex = res.wpIndex;
          guestRightPatrol.walkPhase += dt * 7.6;
          if (res.arrived) {
            guestRightPatrol.phase = 'sofa_wait';
            guestRightPatrol.isWalking = false;
            guestRightPatrol.isSeated = true;
            guestRightPatrol.onSofa = true;
            guestRightPatrol.timer = 0;
          }
        }
      }
    }

    // D2. Coffee Bar Staff Barista (coffee-barista): tends espresso machine / POS / pastry / backbar & serves Author at Bar
    if (baristaNpc) {
      const authorWantsBar =
        authorPatrol.phase === 'at_coffee' ||
        (authorPatrol.phase === 'to_coffee' && authorPatrol.wpIndex >= authorToCoffeePath.length - 2);
      if (reducedMotion) {
        baristaPatrol.isWalking = false;
      } else if (authorWantsBar) {
        if (baristaPatrol.phase !== 'at_author') {
          baristaPatrol.phase = 'to_author';
          const res = stepAlongWaypoints(baristaNpc, [baristaServeSpot], 0, 2.4, dt);
          if (res.yaw !== null) baristaPatrol.moveYaw = res.yaw;
          baristaPatrol.walkPhase += dt * 7.0;
          if (res.arrived) {
            baristaPatrol.phase = 'at_author';
            baristaPatrol.isWalking = false;
            baristaPatrol.timer = 0;
          } else {
            baristaPatrol.isWalking = true;
          }
        } else {
          baristaPatrol.isWalking = false;
        }
      } else if (baristaPatrol.phase === 'at_author' || baristaPatrol.phase === 'to_author') {
        baristaPatrol.phase = 'work';
        baristaPatrol.isWalking = false;
        baristaPatrol.timer = 0;
      } else if (baristaPatrol.phase === 'work') {
        baristaPatrol.isWalking = false;
        baristaPatrol.timer += dt;
        if (baristaPatrol.timer >= 3.8) {
          baristaPatrol.stationIdx = (baristaPatrol.stationIdx + 1) % baristaStations.length;
          baristaPatrol.phase = 'move';
          baristaPatrol.isWalking = true;
          baristaPatrol.timer = 0;
        }
      } else {
        baristaPatrol.isWalking = true;
        const targetSt = baristaStations[baristaPatrol.stationIdx];
        const res = stepAlongWaypoints(baristaNpc, [targetSt], 0, 2.1, dt);
        if (res.yaw !== null) baristaPatrol.moveYaw = res.yaw;
        baristaPatrol.walkPhase += dt * 6.8;
        if (res.arrived) {
          baristaPatrol.phase = 'work';
          baristaPatrol.isWalking = false;
          baristaPatrol.timer = 0;
        }
      }
    }

    // E. Server Ops (operator-m1), Electrical Ops (operator-m2) & Lead Engineer (White Helmet):
    //    Lead sits at AI Wing PC (22s) <-> Cloud Room alternating 1-on-1 Briefings via Cloud Single Door
    if (engNpc && m1Npc && m2Npc) {
      if (reducedMotion) {
        engPatrol.isWalking = false;
        m1Patrol.isWalking = false;
        m2Patrol.isWalking = false;
      } else {
        // 1) Lead Engineer 22s AI PC sit -> Chat M1 -> Chat M2 -> Floor 2 (inspect servers 30s) -> Chat M1 & M2 -> Return to PC
        if (engPatrol.phase === 'sit_pc') {
          engPatrol.isWalking = false;
          engPatrol.isSeated = true;
          engPatrol.timer += dt;
          if (engPatrol.timer >= ENG_PC_SIT_SEC) {
            engPatrol.target = 'operator-m1';
            infraEngTarget = 'operator-m1';
            engPatrol.phase = 'to_op_1';
            engPatrol.wpIndex = 0;
            engPatrol.isSeated = false;
            engPatrol.isWalking = true;
            engPatrol.timer = 0;
          }
        } else if (engPatrol.phase === 'to_op_1') {
          engPatrol.isWalking = true;
          engPatrol.isSeated = false;
          const res = stepAlongWaypoints(engNpc, engToM1Path, engPatrol.wpIndex, INFRA_SPEED, dt);
          if (res.yaw !== null) engPatrol.moveYaw = res.yaw;
          engPatrol.wpIndex = res.wpIndex;
          engPatrol.walkPhase += dt * 7.6;
          if (res.arrived) {
            engPatrol.phase = 'wait_op_1';
            engPatrol.isWalking = false;
            engPatrol.timer = 0;
          }
        } else if (engPatrol.phase === 'wait_op_1') {
          engPatrol.isWalking = false;
          engPatrol.isSeated = false;
          if (m1Patrol.phase === 'at_eng') {
            engPatrol.phase = 'at_op_1';
            engPatrol.timer = 0;
          }
        } else if (engPatrol.phase === 'at_op_1') {
          engPatrol.isWalking = false;
          engPatrol.isSeated = false;
          engPatrol.timer += dt;
          if (engPatrol.timer >= ENG_CHAT_SEC) {
            infraEngTarget = 'operator-m2';
            engPatrol.target = 'operator-m2';
            engPatrol.phase = 'to_op_2';
            engPatrol.wpIndex = 0;
            engPatrol.isWalking = true;
            engPatrol.timer = 0;
          }
        } else if (engPatrol.phase === 'to_op_2') {
          engPatrol.isWalking = true;
          engPatrol.isSeated = false;
          const res = stepAlongWaypoints(engNpc, engToM2Path, engPatrol.wpIndex, INFRA_SPEED, dt);
          if (res.yaw !== null) engPatrol.moveYaw = res.yaw;
          engPatrol.wpIndex = res.wpIndex;
          engPatrol.walkPhase += dt * 7.6;
          if (res.arrived) {
            engPatrol.phase = 'wait_op_2';
            engPatrol.isWalking = false;
            engPatrol.timer = 0;
          }
        } else if (engPatrol.phase === 'wait_op_2') {
          engPatrol.isWalking = false;
          engPatrol.isSeated = false;
          if (m2Patrol.phase === 'at_eng') {
            engPatrol.phase = 'at_op_2';
            engPatrol.timer = 0;
          }
        } else if (engPatrol.phase === 'at_op_2') {
          engPatrol.isWalking = false;
          engPatrol.isSeated = false;
          engPatrol.timer += dt;
          if (engPatrol.timer >= ENG_CHAT_SEC) {
            infraEngTarget = null;
            engPatrol.phase = 'to_floor2';
            engPatrol.wpIndex = 0;
            engPatrol.isWalking = true;
            engPatrol.timer = 0;
          }
        } else if (engPatrol.phase === 'to_floor2') {
          engPatrol.isWalking = true;
          engPatrol.isSeated = false;
          const res = stepAlongWaypoints(engNpc, engToFloor2Path, engPatrol.wpIndex, INFRA_SPEED, dt);
          if (res.yaw !== null) engPatrol.moveYaw = res.yaw;
          engPatrol.wpIndex = res.wpIndex;
          engPatrol.walkPhase += dt * 7.6;
          if (res.arrived) {
            engPatrol.phase = 'inspect_server';
            engPatrol.isWalking = false;
            engPatrol.timer = 0;
          }
        } else if (engPatrol.phase === 'inspect_server') {
          engPatrol.isWalking = false;
          engPatrol.isSeated = false;
          engPatrol.timer += dt;
          if (engPatrol.timer >= 30) { // 30 seconds Floor 2 server check
            infraEngTarget = 'operator-m1';
            engPatrol.target = 'operator-m1';
            engPatrol.phase = 'to_op_round2_1';
            engPatrol.wpIndex = 0;
            engPatrol.isWalking = true;
            engPatrol.timer = 0;
          }
        } else if (engPatrol.phase === 'to_op_round2_1') {
          engPatrol.isWalking = true;
          engPatrol.isSeated = false;
          const res = stepAlongWaypoints(engNpc, engFloor2ToM1Path, engPatrol.wpIndex, INFRA_SPEED, dt);
          if (res.yaw !== null) engPatrol.moveYaw = res.yaw;
          engPatrol.wpIndex = res.wpIndex;
          engPatrol.walkPhase += dt * 7.6;
          if (res.arrived) {
            engPatrol.phase = 'wait_op_round2_1';
            engPatrol.isWalking = false;
            engPatrol.timer = 0;
          }
        } else if (engPatrol.phase === 'wait_op_round2_1') {
          engPatrol.isWalking = false;
          engPatrol.isSeated = false;
          if (m1Patrol.phase === 'at_eng') {
            engPatrol.phase = 'at_op_round2_1';
            engPatrol.timer = 0;
          }
        } else if (engPatrol.phase === 'at_op_round2_1') {
          engPatrol.isWalking = false;
          engPatrol.isSeated = false;
          engPatrol.timer += dt;
          if (engPatrol.timer >= ENG_CHAT_SEC) {
            infraEngTarget = 'operator-m2';
            engPatrol.target = 'operator-m2';
            engPatrol.phase = 'to_op_round2_2';
            engPatrol.wpIndex = 0;
            engPatrol.isWalking = true;
            engPatrol.timer = 0;
          }
        } else if (engPatrol.phase === 'to_op_round2_2') {
          engPatrol.isWalking = true;
          engPatrol.isSeated = false;
          const res = stepAlongWaypoints(engNpc, engToM2Path, engPatrol.wpIndex, INFRA_SPEED, dt);
          if (res.yaw !== null) engPatrol.moveYaw = res.yaw;
          engPatrol.wpIndex = res.wpIndex;
          engPatrol.walkPhase += dt * 7.6;
          if (res.arrived) {
            engPatrol.phase = 'wait_op_round2_2';
            engPatrol.isWalking = false;
            engPatrol.timer = 0;
          }
        } else if (engPatrol.phase === 'wait_op_round2_2') {
          engPatrol.isWalking = false;
          engPatrol.isSeated = false;
          if (m2Patrol.phase === 'at_eng') {
            engPatrol.phase = 'at_op_round2_2';
            engPatrol.timer = 0;
          }
        } else if (engPatrol.phase === 'at_op_round2_2') {
          engPatrol.isWalking = false;
          engPatrol.isSeated = false;
          engPatrol.timer += dt;
          if (engPatrol.timer >= ENG_CHAT_SEC) {
            infraEngTarget = null;
            engPatrol.phase = 'to_pc';
            engPatrol.wpIndex = 0;
            engPatrol.isWalking = true;
            engPatrol.timer = 0;
          }
        } else {
          engPatrol.isWalking = true;
          engPatrol.isSeated = false;
          const res = stepAlongWaypoints(engNpc, engM2ToPcPath, engPatrol.wpIndex, INFRA_SPEED, dt);
          if (res.yaw !== null) engPatrol.moveYaw = res.yaw;
          engPatrol.wpIndex = res.wpIndex;
          engPatrol.walkPhase += dt * 7.6;
          if (res.arrived) {
            engPatrol.phase = 'sit_pc';
            engPatrol.isWalking = false;
            engPatrol.isSeated = true;
            engPatrol.timer = 0;
          }
        }

        // 2) Server Operator (operator-m1): 5s Rack Stand <-> 5s PC Sit + 1-on-1 Lead Engineer Briefing
        const engWantsM1 =
          infraEngTarget === 'operator-m1' &&
          (engPatrol.phase.startsWith('to_op') || engPatrol.phase.startsWith('wait_op') || engPatrol.phase.startsWith('at_op'));
        if (m1Patrol.phase === 'to_unit') {
          m1Patrol.isWalking = true;
          m1Patrol.isSeated = false;
          const res = stepAlongWaypoints(m1Npc, m1PcToUnitPath, m1Patrol.wpIndex, INFRA_SPEED, dt);
          if (res.yaw !== null) m1Patrol.moveYaw = res.yaw;
          m1Patrol.wpIndex = res.wpIndex;
          m1Patrol.walkPhase += dt * 7.6;
          if (res.arrived) {
            m1Patrol.phase = engWantsM1 ? 'to_eng' : 'stand_unit';
            m1Patrol.wpIndex = 0;
            m1Patrol.isWalking = engWantsM1;
            m1Patrol.timer = 0;
          }
        } else if (m1Patrol.phase === 'stand_unit') {
          m1Patrol.isWalking = false;
          m1Patrol.isSeated = false;
          m1Patrol.timer += dt;
          if (engWantsM1) {
            m1Patrol.phase = 'to_eng';
            m1Patrol.wpIndex = 0;
            m1Patrol.isWalking = true;
            m1Patrol.timer = 0;
          } else if (m1Patrol.timer >= INFRA_TASK_SEC) {
            m1Patrol.phase = 'to_pc';
            m1Patrol.wpIndex = 0;
            m1Patrol.isWalking = true;
            m1Patrol.timer = 0;
          }
        } else if (m1Patrol.phase === 'to_pc') {
          m1Patrol.isWalking = true;
          m1Patrol.isSeated = false;
          const res = stepAlongWaypoints(m1Npc, m1UnitToPcPath, m1Patrol.wpIndex, INFRA_SPEED, dt);
          if (res.yaw !== null) m1Patrol.moveYaw = res.yaw;
          m1Patrol.wpIndex = res.wpIndex;
          m1Patrol.walkPhase += dt * 7.6;
          if (res.arrived) {
            m1Patrol.phase = 'sit_pc';
            m1Patrol.isWalking = false;
            m1Patrol.isSeated = true;
            m1Patrol.timer = 0;
          }
        } else if (m1Patrol.phase === 'sit_pc') {
          m1Patrol.isWalking = false;
          m1Patrol.isSeated = true;
          m1Patrol.timer += dt;
          if (engWantsM1 || m1Patrol.timer >= INFRA_TASK_SEC) {
            if (engWantsM1) {
              m1Patrol.phase = 'to_eng';
              m1Patrol.wpIndex = 0;
            } else {
              m1Patrol.phase = 'to_unit';
              m1Patrol.wpIndex = 0;
            }
            m1Patrol.isSeated = false;
            m1Patrol.isWalking = true;
            m1Patrol.timer = 0;
          }
        } else if (m1Patrol.phase === 'to_eng') {
          m1Patrol.isWalking = true;
          m1Patrol.isSeated = false;
          const pathToEng = m1Npc.group.position.z < -36.5 ? m1UnitToEngPath : m1PcToEngPath;
          const res = stepAlongWaypoints(m1Npc, pathToEng, m1Patrol.wpIndex, INFRA_SPEED, dt);
          if (res.yaw !== null) m1Patrol.moveYaw = res.yaw;
          m1Patrol.wpIndex = res.wpIndex;
          m1Patrol.walkPhase += dt * 7.6;
          if (res.arrived) {
            m1Patrol.phase = 'at_eng';
            m1Patrol.isWalking = false;
            m1Patrol.timer = 0;
          }
        } else {
          m1Patrol.isWalking = false;
          m1Patrol.isSeated = false;
          if (!engWantsM1) {
            m1Patrol.phase = 'to_pc';
            m1Patrol.wpIndex = 0;
            m1Patrol.isWalking = true;
            m1Patrol.timer = 0;
          }
        }

        // 3) Electrical / Power Operator (operator-m2): 5s PC Sit <-> 5s Rack Stand + 1-on-1 Lead Engineer Briefing
        const engWantsM2 =
          infraEngTarget === 'operator-m2' &&
          (engPatrol.phase.startsWith('to_op') || engPatrol.phase.startsWith('wait_op') || engPatrol.phase.startsWith('at_op'));
        if (m2Patrol.phase === 'to_pc') {
          m2Patrol.isWalking = true;
          m2Patrol.isSeated = false;
          const res = stepAlongWaypoints(m2Npc, m2UnitToPcPath, m2Patrol.wpIndex, INFRA_SPEED, dt);
          if (res.yaw !== null) m2Patrol.moveYaw = res.yaw;
          m2Patrol.wpIndex = res.wpIndex;
          m2Patrol.walkPhase += dt * 7.6;
          if (res.arrived) {
            m2Patrol.phase = 'sit_pc';
            m2Patrol.isWalking = false;
            m2Patrol.isSeated = true;
            m2Patrol.timer = 0;
          }
        } else if (m2Patrol.phase === 'sit_pc') {
          m2Patrol.isWalking = false;
          m2Patrol.isSeated = true;
          m2Patrol.timer += dt;
          if (engWantsM2 || m2Patrol.timer >= INFRA_TASK_SEC) {
            if (engWantsM2) {
              m2Patrol.phase = 'to_eng';
              m2Patrol.wpIndex = 0;
            } else {
              m2Patrol.phase = 'to_unit';
              m2Patrol.wpIndex = 0;
            }
            m2Patrol.isSeated = false;
            m2Patrol.isWalking = true;
            m2Patrol.timer = 0;
          }
        } else if (m2Patrol.phase === 'to_unit') {
          m2Patrol.isWalking = true;
          m2Patrol.isSeated = false;
          const res = stepAlongWaypoints(m2Npc, m2PcToUnitPath, m2Patrol.wpIndex, INFRA_SPEED, dt);
          if (res.yaw !== null) m2Patrol.moveYaw = res.yaw;
          m2Patrol.wpIndex = res.wpIndex;
          m2Patrol.walkPhase += dt * 7.6;
          if (res.arrived) {
            m2Patrol.phase = engWantsM2 ? 'to_eng' : 'stand_unit';
            m2Patrol.wpIndex = 0;
            m2Patrol.isWalking = engWantsM2;
            m2Patrol.timer = 0;
          }
        } else if (m2Patrol.phase === 'stand_unit') {
          m2Patrol.isWalking = false;
          m2Patrol.isSeated = false;
          m2Patrol.timer += dt;
          if (engWantsM2) {
            m2Patrol.phase = 'to_eng';
            m2Patrol.wpIndex = 0;
            m2Patrol.isWalking = true;
            m2Patrol.timer = 0;
          } else if (m2Patrol.timer >= INFRA_TASK_SEC) {
            m2Patrol.phase = 'to_pc';
            m2Patrol.wpIndex = 0;
            m2Patrol.isWalking = true;
            m2Patrol.timer = 0;
          }
        } else if (m2Patrol.phase === 'to_eng') {
          m2Patrol.isWalking = true;
          m2Patrol.isSeated = false;
          const pathToEng = m2Npc.group.position.z < -36.5 ? m2UnitToEngPath : m2PcToEngPath;
          const res = stepAlongWaypoints(m2Npc, pathToEng, m2Patrol.wpIndex, INFRA_SPEED, dt);
          if (res.yaw !== null) m2Patrol.moveYaw = res.yaw;
          m2Patrol.wpIndex = res.wpIndex;
          m2Patrol.walkPhase += dt * 7.6;
          if (res.arrived) {
            m2Patrol.phase = 'at_eng';
            m2Patrol.isWalking = false;
            m2Patrol.timer = 0;
          }
        } else {
          m2Patrol.isWalking = false;
          m2Patrol.isSeated = false;
          if (!engWantsM2) {
            m2Patrol.phase = 'to_pc';
            m2Patrol.wpIndex = 0;
            m2Patrol.isWalking = true;
            m2Patrol.timer = 0;
          }
        }
      }
    }

    // F. Apply Smooth Poses, Facing, NPC2NPC Interactions & Spatial Ambient Footsteps Across All NPCs
    const MAX_FOOTSTEP_DIST = 14;
    seatedPcNpcSet.clear();
    for (let i = 0; i < npcHandles.length; i++) {
      const npc = npcHandles[i];
      if (npc.pulse > 0) {
        npc.pulse = Math.max(0, npc.pulse - dt * 2.2);
      }
      const waveAmp = Math.sin(npc.pulse * Math.PI);
      const isNpcHovered = hoveredInteractiveMesh === npc.hitbox;
      npc.group.getWorldPosition(_worldPos);

      const inNpcZone =
        (npc.zoneTrigger === 'outdoor' && (phase === 'arrival' || cameraPos.z > 6)) ||
        (npc.zoneTrigger === 'home' && phase === 'lobby' && Math.abs(cameraPos.x) < 10 && cameraPos.z > -20) ||
        (npc.zoneTrigger === 'tools' && phase === 'lobby' && cameraPos.x < -8) ||
        (npc.zoneTrigger === 'projects' && phase === 'lobby' && cameraPos.x > 8) ||
        (npc.zoneTrigger === 'more' && phase === 'lobby' && cameraPos.z < -20) ||
        (npc.zoneTrigger === 'infra' && phase === 'lobby' && _worldPos.distanceTo(cameraPos) < 18);

      let isMoving = false;
      let isSeated = false;
      let isOnSofa = false;
      let isOnBarStool = false;
      let walkPhase = 0;
      let isChatting = false;
      let isInspecting = false;
      let targetYaw = npc.baseRotY;

      if (npc.id === 'main-staff') {
        const greetingTools = receptionBusyBy === 'tools' && toolsPatrol.phase === 'at_reception';
        const greetingGuestL = receptionBusyBy === 'guest-left' && guestLeftPatrol.phase === 'at_reception';
        const greetingGuestR = receptionBusyBy === 'guest-right' && guestRightPatrol.phase === 'at_reception';
        isChatting = greetingTools || greetingGuestL || greetingGuestR;
        isSeated = false; // Standing behind Reception counter (no PC chair)
        if (greetingTools && toolsNpc) {
          targetYaw = Math.atan2(toolsNpc.group.position.x - _worldPos.x, toolsNpc.group.position.z - _worldPos.z);
        } else if (greetingGuestL && guestLeftNpc) {
          targetYaw = Math.atan2(guestLeftNpc.group.position.x - _worldPos.x, guestLeftNpc.group.position.z - _worldPos.z);
        } else if (greetingGuestR && guestRightNpc) {
          targetYaw = Math.atan2(guestRightNpc.group.position.x - _worldPos.x, guestRightNpc.group.position.z - _worldPos.z);
        } else if (isNpcHovered || npc.pulse > 0 || inNpcZone) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        } else {
          targetYaw = 0.25;
        }
      } else if (npc.id === 'tools-staff') {
        isMoving = toolsPatrol.isWalking;
        isSeated = toolsPatrol.isSeated;
        walkPhase = toolsPatrol.walkPhase;
        isChatting = toolsPatrol.phase === 'at_reception';
        isInspecting = toolsPatrol.phase === 'check_card';
        if (isSeated) {
          targetYaw = swMonitorLookYaw;
        } else if (isNpcHovered || npc.pulse > 0) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        } else if (isMoving) {
          targetYaw = toolsPatrol.moveYaw;
        } else if (isChatting || toolsPatrol.phase === 'wait_reception') {
          targetYaw = Math.atan2(receptionSpot[0] - _worldPos.x, receptionSpot[1] - _worldPos.z);
        } else if (isInspecting) {
          const cardLook = cardInspectSpots[toolsPatrol.cardIdx].lookAt;
          targetYaw = Math.atan2(cardLook[0] - _worldPos.x, cardLook[1] - _worldPos.z);
        } else if (inNpcZone) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        }
      } else if (npc.id === 'operator-f1') {
        isMoving = femPatrol.isWalking;
        isSeated = femPatrol.isSeated;
        isOnSofa = femPatrol.onSofa;
        isOnBarStool = femPatrol.onBarStool;
        walkPhase = femPatrol.walkPhase;
        isChatting = femPatrol.phase === 'at_coffee' || femPatrol.phase === 'at_se_sofa';
        if (isSeated) {
          targetYaw = isOnSofa ? barSofaFemYaw : isOnBarStool ? authorBarLookYaw : nwMonitorLookYaw;
        } else if (isNpcHovered || npc.pulse > 0) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        } else if (isMoving) {
          targetYaw = femPatrol.moveYaw;
        } else if (femPatrol.phase === 'at_coffee' && authorNpc) {
          targetYaw = Math.atan2(
            authorNpc.group.position.x - _worldPos.x,
            authorNpc.group.position.z - _worldPos.z
          );
        } else if (inNpcZone) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        }
      } else if (npc.id === 'operator-f2') {
        const greetingAuthor = false;
        const greetingGuestR = blueFrontPatrol.phase === 'stand';
        isMoving = blueFrontPatrol.isWalking;
        isSeated = blueFrontPatrol.isSeated;
        isOnSofa = blueFrontPatrol.onSofa;
        walkPhase = blueFrontPatrol.walkPhase;
        isChatting = greetingAuthor || greetingGuestR;
        if (isSeated) {
          // On SE Sofa beside Pink Guest facing North & slightly turned toward Guest; at AI Wing PC facing monitor
          targetYaw = isOnSofa ? Math.PI - 0.16 : seMonitorLookYaw;
        } else if (isNpcHovered || npc.pulse > 0) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        } else if (isMoving) {
          targetYaw = blueFrontPatrol.moveYaw;
        } else if (greetingAuthor && authorNpc) {
          targetYaw = Math.atan2(
            authorNpc.group.position.x - _worldPos.x,
            authorNpc.group.position.z - _worldPos.z
          );
        } else if (greetingGuestR && guestRightNpc) {
          targetYaw = Math.atan2(
            guestRightNpc.group.position.x - _worldPos.x,
            guestRightNpc.group.position.z - _worldPos.z
          );
        } else if (inNpcZone) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        }
      } else if (npc.id === 'more-author') {
        const atCoffeeBar = authorPatrol.phase === 'at_coffee';
        const atSeSofa = authorPatrol.phase === 'at_se_sofa';
        isMoving = authorPatrol.isWalking;
        isSeated = authorPatrol.isSeated;
        isOnSofa = authorPatrol.onSofa;
        isOnBarStool = authorPatrol.onBarStool;
        walkPhase = authorPatrol.walkPhase;
        isChatting =
          atCoffeeBar ||
          atSeSofa ||
          (atSeSofa && femPatrol.phase === 'at_se_sofa');
        if (isSeated) {
          targetYaw = isOnBarStool
            ? authorBarLookYaw
            : isOnSofa
              ? barSofaAuthorYaw
              : authorMonitorLookYaw;
        } else if (isNpcHovered || npc.pulse > 0) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        } else if (isMoving) {
          targetYaw = authorPatrol.moveYaw;
        } else if (atCoffeeBar && femOperator) {
          targetYaw = Math.atan2(
            femOperator.group.position.x - _worldPos.x,
            femOperator.group.position.z - _worldPos.z
          );
        } else if (inNpcZone) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        }
      } else if (npc.id === 'coffee-barista') {
        const servingAuthor = baristaPatrol.phase === 'at_author' && authorPatrol.phase === 'at_coffee';
        isMoving = baristaPatrol.isWalking;
        isSeated = false;
        walkPhase = baristaPatrol.walkPhase;
        isChatting = servingAuthor;
        isInspecting = baristaPatrol.phase === 'work' && !servingAuthor;
        if (isNpcHovered || npc.pulse > 0) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        } else if (isMoving) {
          targetYaw = baristaPatrol.moveYaw;
        } else if (servingAuthor && authorNpc) {
          targetYaw = Math.atan2(
            authorNpc.group.position.x - _worldPos.x,
            authorNpc.group.position.z - _worldPos.z
          );
        } else if (baristaPatrol.stationIdx === 3) {
          targetYaw = Math.PI / 2; // Facing Backbar Credenza (+X)
        } else {
          targetYaw = -Math.PI / 2; // Facing Espresso Machine / POS / Pastry Case (-X)
        }
      } else if (npc.id === 'project-engineer') {
        isMoving = engPatrol.isWalking;
        isSeated = engPatrol.isSeated;
        walkPhase = engPatrol.walkPhase;
        isChatting = engPatrol.phase.startsWith('at_op');
        isInspecting = engPatrol.phase.startsWith('wait_op') || engPatrol.phase === 'inspect_server';
        if (isSeated) {
          targetYaw = engMonitorLookYaw;
        } else if (isNpcHovered || npc.pulse > 0) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        } else if (isMoving) {
          targetYaw = engPatrol.moveYaw;
        } else if (isChatting || isInspecting) {
          const partner = engPatrol.target === 'operator-m1' ? m1Npc : m2Npc;
          if (partner) {
            targetYaw = Math.atan2(
              partner.group.position.x - _worldPos.x,
              partner.group.position.z - _worldPos.z
            );
          }
        } else if (inNpcZone) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        }
      } else if (
        npc.id === 'staff-dev-1' ||
        npc.id === 'staff-dev-2' ||
        npc.id === 'staff-dev-3' ||
        npc.id === 'staff-dev-4' ||
        npc.id === 'staff-dev-5' ||
        npc.id === 'staff-more-1' ||
        npc.id === 'staff-more-2' ||
        npc.id === 'staff-more-3'
      ) {
        isSeated = true;
        targetYaw = npc.baseRotY;
      } else if (npc.id === 'operator-m1') {
        isMoving = m1Patrol.isWalking;
        isSeated = m1Patrol.isSeated;
        walkPhase = m1Patrol.walkPhase;
        isChatting = m1Patrol.phase === 'at_eng' && engPatrol.phase.startsWith('at_op');
        isInspecting = m1Patrol.phase === 'stand_unit';
        if (isSeated) {
          targetYaw = -Math.PI / 2; // Seated at Cloud SW Corner PC facing West perforated plate monitor (-X)
        } else if (isNpcHovered || npc.pulse > 0) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        } else if (isMoving) {
          targetYaw = m1Patrol.moveYaw;
        } else if (m1Patrol.phase === 'at_eng' && engNpc) {
          targetYaw = Math.atan2(
            engNpc.group.position.x - _worldPos.x,
            engNpc.group.position.z - _worldPos.z
          );
        } else if (isInspecting) {
          targetYaw = Math.PI; // Standing facing 4-unit Server Rack (-Z)
        } else if (inNpcZone) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        }
      } else if (npc.id === 'operator-m2') {
        isMoving = m2Patrol.isWalking;
        isSeated = m2Patrol.isSeated;
        walkPhase = m2Patrol.walkPhase;
        isChatting = m2Patrol.phase === 'at_eng' && engPatrol.phase.startsWith('at_op');
        isInspecting = m2Patrol.phase === 'stand_unit';
        if (isSeated) {
          targetYaw = Math.PI / 2; // Seated at Cloud SE Corner PC facing East wall monitor (+X)
        } else if (isNpcHovered || npc.pulse > 0) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        } else if (isMoving) {
          targetYaw = m2Patrol.moveYaw;
        } else if (m2Patrol.phase === 'at_eng' && engNpc) {
          targetYaw = Math.atan2(
            engNpc.group.position.x - _worldPos.x,
            engNpc.group.position.z - _worldPos.z
          );
        } else if (isInspecting) {
          targetYaw = Math.PI; // Standing facing 4-unit Electric Panel Rack (-Z)
        } else if (inNpcZone) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        }
      } else if (npc.id === 'guest-left') {
        isMoving = guestLeftPatrol.isWalking;
        isSeated = guestLeftPatrol.isSeated;
        isOnSofa = guestLeftPatrol.onSofa;
        walkPhase = guestLeftPatrol.walkPhase;
        isChatting = guestLeftPatrol.phase === 'at_reception';
        if (isSeated) {
          targetYaw = isNpcHovered || npc.pulse > 0 || inNpcZone
            ? Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z) * 0.25
            : 0; // Seated relaxed on SW Sofa facing +Z
        } else if (isNpcHovered || npc.pulse > 0) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        } else if (isMoving) {
          targetYaw = guestLeftPatrol.moveYaw;
        } else if (guestLeftPatrol.phase === 'at_reception' && mainStaffNpc) {
          targetYaw = Math.atan2(
            mainStaffNpc.group.position.x - _worldPos.x,
            mainStaffNpc.group.position.z - _worldPos.z
          );
        } else if (inNpcZone) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        }
      } else if (npc.id === 'guest-right') {
        isMoving = guestRightPatrol.isWalking;
        isSeated = guestRightPatrol.isSeated;
        isOnSofa = guestRightPatrol.onSofa;
        walkPhase = guestRightPatrol.walkPhase;
        const discussingWithSupport = blueFrontPatrol.phase === 'stand' && isSeated;
        isChatting =
          discussingWithSupport ||
          guestRightPatrol.phase === 'at_fem_op' ||
          guestRightPatrol.phase === 'at_reception';
        if (isSeated) {
          targetYaw = discussingWithSupport
            ? Math.PI + 0.16
            : isNpcHovered || npc.pulse > 0 || inNpcZone
              ? Math.PI + Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z) * 0.25
              : Math.PI; // Seated relaxed on SE Sofa facing North into main central area
        } else if (isNpcHovered || npc.pulse > 0) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        } else if (isMoving) {
          targetYaw = guestRightPatrol.moveYaw;
        } else if (guestRightPatrol.phase === 'to_fem_op' || guestRightPatrol.phase === 'at_fem_op') {
          if (blueFrontNpc) {
            targetYaw = Math.atan2(
              blueFrontNpc.group.position.x - _worldPos.x,
              blueFrontNpc.group.position.z - _worldPos.z
            );
          }
        } else if (guestRightPatrol.phase === 'at_reception' && mainStaffNpc) {
          targetYaw = Math.atan2(
            mainStaffNpc.group.position.x - _worldPos.x,
            mainStaffNpc.group.position.z - _worldPos.z
          );
        } else if (inNpcZone) {
          targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
        }
      } else if (isNpcHovered || npc.pulse > 0 || inNpcZone) {
        targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
      }

      if (isSeated && !isOnSofa && !isOnBarStool) {
        seatedPcNpcSet.add(npc.id);
      } else if (followedNpcId === npc.id && !isMoving && !isSeated) {
        targetYaw = Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z);
      }

      npc.group.rotation.y = dampAngleY(npc.group.rotation.y, targetYaw, isMoving ? 8.5 : 6.4, dt);

      const limbBlend = 1 - Math.exp(-12 * dt);
      const isOnStairs =
        isMoving &&
        npc.group.position.y > ROOM_FLOOR_TOP + 0.06 &&
        npc.group.position.y < MEZZANINE_FLOOR_Y - 0.06;
      const curFloorBaseY = npc.group.position.y > 5.0 ? MEZZANINE_FLOOR_Y : ROOM_FLOOR_TOP;

      if (isSeated) {
        // Seated flush on PC chair (1.09m), lounge sofa (1.09m), or Coffee Bar high stool (1.17m)
        const targetSeatY = isOnBarStool ? curFloorBaseY + 0.06 : curFloorBaseY - 0.02;
        npc.group.position.y = THREE.MathUtils.lerp(npc.group.position.y, targetSeatY, limbBlend);
        npc.legL.rotation.x = THREE.MathUtils.lerp(npc.legL.rotation.x, -1.46, limbBlend);
        npc.legR.rotation.x = THREE.MathUtils.lerp(npc.legR.rotation.x, -1.46, limbBlend);
        if (isOnSofa || isOnBarStool) {
          const chatWave = reducedMotion ? 0 : Math.max(0, Math.sin(elapsed * 2.2 + i)) * 0.28;
          const restL = reducedMotion ? 0 : Math.sin(elapsed * 1.4 + i) * 0.06;
          npc.armL.rotation.x = THREE.MathUtils.lerp(npc.armL.rotation.x, -0.58 + restL, limbBlend);
          npc.armR.rotation.x = THREE.MathUtils.lerp(
            npc.armR.rotation.x,
            -0.58 - chatWave - waveAmp * 1.1,
            limbBlend
          );
          npc.armL.rotation.z = THREE.MathUtils.lerp(npc.armL.rotation.z, 0.12, limbBlend);
          npc.armR.rotation.z = THREE.MathUtils.lerp(npc.armR.rotation.z, -0.12 + chatWave * 0.25 + waveAmp * 0.3, limbBlend);
          npc.headGroup.rotation.y = reducedMotion
            ? 0
            : Math.sin(elapsed * 1.6 + i * 1.3) * 0.14;
        } else {
          const typeL = reducedMotion ? 0 : Math.sin(elapsed * 8.2 + i) * 0.08;
          const typeR = reducedMotion ? 0 : Math.cos(elapsed * 8.6 + i) * 0.08;
          npc.armL.rotation.x = THREE.MathUtils.lerp(npc.armL.rotation.x, -0.95 + typeL, limbBlend);
          npc.armR.rotation.x = THREE.MathUtils.lerp(
            npc.armR.rotation.x,
            -0.95 + typeR - waveAmp * 1.0,
            limbBlend
          );
          npc.armL.rotation.z = THREE.MathUtils.lerp(npc.armL.rotation.z, 0.14, limbBlend);
          npc.armR.rotation.z = THREE.MathUtils.lerp(npc.armR.rotation.z, -0.14 + waveAmp * 0.3, limbBlend);
          npc.headGroup.rotation.y = reducedMotion
            ? 0
            : Math.sin(elapsed * 1.5 + i * 1.0) * 0.07;
        }
      } else if (isMoving && !reducedMotion) {
        const stride = Math.sin(walkPhase);
        const bob = Math.abs(stride) * 0.08;
        if (isOnStairs) {
          // Natural diagonal stair-climbing gait while stepAlongWaypoints smoothly interpolates 3D elevation
          npc.legL.rotation.x = THREE.MathUtils.lerp(npc.legL.rotation.x, stride * 0.62, limbBlend);
          npc.legR.rotation.x = THREE.MathUtils.lerp(npc.legR.rotation.x, -stride * 0.62, limbBlend);
          npc.armL.rotation.x = THREE.MathUtils.lerp(npc.armL.rotation.x, -stride * 0.45, limbBlend);
          npc.armR.rotation.x = THREE.MathUtils.lerp(npc.armR.rotation.x, stride * 0.45 - waveAmp * 1.4, limbBlend);
          npc.armL.rotation.z = THREE.MathUtils.lerp(npc.armL.rotation.z, 0.06, limbBlend);
          npc.armR.rotation.z = THREE.MathUtils.lerp(npc.armR.rotation.z, -0.06 + waveAmp * 0.35, limbBlend);
          npc.headGroup.rotation.y = THREE.MathUtils.lerp(npc.headGroup.rotation.y, 0, limbBlend);
        } else {
          npc.group.position.y = THREE.MathUtils.lerp(npc.group.position.y, curFloorBaseY + bob + waveAmp * 0.24, limbBlend);
          npc.legL.rotation.x = THREE.MathUtils.lerp(npc.legL.rotation.x, stride * 0.65, limbBlend);
          npc.legR.rotation.x = THREE.MathUtils.lerp(npc.legR.rotation.x, -stride * 0.65, limbBlend);
          npc.armL.rotation.x = THREE.MathUtils.lerp(npc.armL.rotation.x, -stride * 0.55, limbBlend);
          npc.armR.rotation.x = THREE.MathUtils.lerp(npc.armR.rotation.x, stride * 0.55 - waveAmp * 1.65, limbBlend);
          npc.armL.rotation.z = THREE.MathUtils.lerp(npc.armL.rotation.z, 0, limbBlend);
          npc.armR.rotation.z = THREE.MathUtils.lerp(npc.armR.rotation.z, waveAmp * 0.38, limbBlend);
          npc.headGroup.rotation.y = THREE.MathUtils.lerp(npc.headGroup.rotation.y, Math.sin(walkPhase * 0.5) * 0.06, limbBlend);
        }

        // Ambient spatial NPC footsteps (fades smoothly to 0 when distant or behind closed wall)
        const halfCycle = Math.floor(walkPhase / Math.PI);
        if (halfCycle !== npc.lastStepHalfCycle) {
          npc.lastStepHalfCycle = halfCycle;
          const dist = cameraPos.distanceTo(_worldPos);
          const blockedByMainWall =
            cameraPos.z > 13.5 && _worldPos.z < 10.5 && doorRawProgress < 0.5;
          if (!blockedByMainWall && dist < MAX_FOOTSTEP_DIST) {
            const atten = Math.pow(1 - dist / MAX_FOOTSTEP_DIST, 1.25);
            const pan = THREE.MathUtils.clamp((_worldPos.x - cameraPos.x) / 14, -0.85, 0.85);
            soundEngine.playFootstep(atten, pan, halfCycle % 2 === 0 ? 1.04 : 0.96);
          }
        }
      } else {
        npc.group.position.y = THREE.MathUtils.lerp(npc.group.position.y, curFloorBaseY + waveAmp * 0.24, limbBlend);
        npc.legL.rotation.x = THREE.MathUtils.lerp(npc.legL.rotation.x, 0, limbBlend);
        npc.legR.rotation.x = THREE.MathUtils.lerp(npc.legR.rotation.x, 0, limbBlend);
        npc.armL.rotation.z = THREE.MathUtils.lerp(npc.armL.rotation.z, 0, limbBlend);

        if (!reducedMotion) {
          const chatWave = isChatting ? Math.max(0, Math.sin(elapsed * 2.3 + i)) * 0.34 : 0;
          const inspectLift = isInspecting ? 0.65 + Math.sin(elapsed * 3.0) * 0.1 : 0;
          const idleSwing = Math.sin(elapsed * 1.9 + i * 1.4) * 0.08;
          npc.armL.rotation.x = THREE.MathUtils.lerp(npc.armL.rotation.x, idleSwing, limbBlend);
          npc.armR.rotation.x = THREE.MathUtils.lerp(
            npc.armR.rotation.x,
            -idleSwing - waveAmp * 1.85 - chatWave - inspectLift,
            limbBlend
          );
          npc.armR.rotation.z = THREE.MathUtils.lerp(npc.armR.rotation.z, waveAmp * 0.38 + chatWave * 0.32, limbBlend);
          npc.headGroup.rotation.y = THREE.MathUtils.lerp(
            npc.headGroup.rotation.y,
            isInspecting
              ? Math.sin(elapsed * 1.8) * 0.16
              : Math.sin(elapsed * 1.1 + i * 2.1) * 0.08,
            limbBlend
          );
        } else {
          npc.armL.rotation.x = 0;
          npc.armR.rotation.x = 0;
          npc.armR.rotation.z = 0;
          npc.headGroup.rotation.y = 0;
        }
      }
    }

    // Animated Swivel PC Chairs Follow NPC Seating & Posture across the entire building (no distance culling)
    const chairLerp = 1 - Math.exp(-8.5 * dt);
    for (let cIdx = 0; cIdx < pcChairs.length; cIdx++) {
      const ch = pcChairs[cIdx];
      let occupant: NpcHandle | null = null;
      for (let nIdx = 0; nIdx < npcHandles.length; nIdx++) {
        const n = npcHandles[nIdx];
        if (
          seatedPcNpcSet.has(n.id) &&
          Math.abs(n.group.position.y - ROOM_FLOOR_TOP) < 1.0 &&
          Math.hypot(n.group.position.x - ch.baseX, n.group.position.z - ch.baseZ) < 0.72
        ) {
          occupant = n;
          break;
        }
      }
      const targetPull = occupant ? -0.03 : 0.16;
      ch.pullOffset = THREE.MathUtils.lerp(ch.pullOffset, targetPull, chairLerp);
      ch.group.position.x = ch.baseX + Math.sin(ch.baseRotY) * ch.pullOffset;
      ch.group.position.z = ch.baseZ + Math.cos(ch.baseRotY) * ch.pullOffset;

      let targetSwivel = 0;
      if (occupant) {
        const relDiff = Math.atan2(
          Math.sin(occupant.group.rotation.y - (ch.baseRotY + Math.PI)),
          Math.cos(occupant.group.rotation.y - (ch.baseRotY + Math.PI))
        );
        if (Math.abs(relDiff) < 0.75) {
          const microSway = reducedMotion ? 0 : Math.sin(elapsed * 1.3 + cIdx * 1.7) * 0.045;
          targetSwivel = THREE.MathUtils.clamp(relDiff * 0.45, -0.2, 0.2) + microSway;
        }
      }
      ch.swivelY = dampAngleY(ch.swivelY, targetSwivel, 7.5, dt);
      ch.seatPivot.rotation.y = ch.swivelY;
    }

    // Telemetry activity pulse on Server Rack LEDs + 100% spatial Cloud Server (F1 & F2) & Coffee Bar background SFX
    serverLedCyanMat.emissiveIntensity = 1.1 + 0.35 * Math.sin(elapsed * 2.4);
    serverLedGreenMat.emissiveIntensity = 1.05 + 0.3 * Math.cos(elapsed * 3.1);
    if (phase === 'lobby') {
      const distF1 = Math.hypot(cameraPos.x - 20.5, cameraPos.y - 2.4, cameraPos.z + 40.3);
      const distF2 = Math.hypot(cameraPos.x - 19.6, cameraPos.y - 13.5, cameraPos.z + 36.7);
      const nearestCloudDist = Math.min(distF1, distF2);
      const inCloudFootprint = cameraPos.x >= 11.2 && cameraPos.z <= -28.5;
      const MAX_CLOUD_DIST = 11.0;
      const cloudAtten =
        inCloudFootprint && nearestCloudDist < MAX_CLOUD_DIST
          ? Math.pow(1 - nearestCloudDist / MAX_CLOUD_DIST, 2.0)
          : 0;
      soundEngine.playCloudHum(cloudAtten);

      const barDist = Math.hypot(cameraPos.x - 26.2, cameraPos.y - 2.8, cameraPos.z - 5.5);
      const MAX_BAR_DIST = 8.5;
      const inBarFootprint = cameraPos.x >= 15.0 && cameraPos.z >= -9.0;
      if (inBarFootprint && barDist < MAX_BAR_DIST) {
        const barAtten = Math.pow(1 - barDist / MAX_BAR_DIST, 2.0);
        soundEngine.playCoffeeBarAmbient(barAtten);
      }
    } else {
      soundEngine.playCloudHum(0);
    }

    // Lobby Wayfinding Portals: smoothly face camera when inside lobby or hovered (header MORE portal tilts subtly)
    const inMainLobby = phase === 'lobby' && Math.abs(cameraPos.x) < 16 && cameraPos.z > -32;
    for (let i = 0; i < portalMeta.length; i++) {
      const pmMeta = portalMeta[i];
      const hovered = hoveredInteractiveMesh === pmMeta.mesh;
      pmMeta.group.getWorldPosition(_worldPos);
      let targetYaw =
        hovered || inMainLobby
          ? Math.atan2(cameraPos.x - _worldPos.x, cameraPos.z - _worldPos.z)
          : pmMeta.baseRotY;
      if (pmMeta.elevated) {
        const diff = Math.atan2(Math.sin(targetYaw), Math.cos(targetYaw));
        targetYaw = THREE.MathUtils.clamp(diff, -0.24, 0.24);
      }
      pmMeta.group.rotation.y = dampAngleY(pmMeta.group.rotation.y, targetYaw, 5.0, dt);
    }

    // 25 Tool Cards: smooth hover/active focus faces camera cleanly & settles back into arc
    const cardLerp = 1 - Math.exp(-8 * dt);
    for (let i = 0; i < toolCardEntries.length; i++) {
      const entry = toolCardEntries[i];
      const isCardFocused =
        hoveredInteractiveMesh === entry.face || activeToolId === entry.id;
      const wave = Math.sin(elapsed * 1.3 + i * 0.55) * 0.06;

      if (isCardFocused) {
        _lookDummy.position.copy(entry.basePos);
        _lookDummy.lookAt(cameraPos.x, cameraPos.y, cameraPos.z);
        entry.group.quaternion.slerp(_lookDummy.quaternion, cardLerp);

        _forwardDir
          .set(cameraPos.x - entry.basePos.x, 0, cameraPos.z - entry.basePos.z)
          .normalize();
        _targetCardPos
          .copy(entry.basePos)
          .addScaledVector(_forwardDir, 0.42);
        _targetCardPos.y = entry.basePos.y + wave + 0.14;
        entry.group.position.lerp(_targetCardPos, cardLerp);
      } else {
        entry.group.quaternion.slerp(entry.baseQuat, cardLerp);
        _targetCardPos.set(entry.basePos.x, entry.basePos.y + wave, entry.basePos.z);
        entry.group.position.lerp(_targetCardPos, cardLerp);
      }
    }

    // Smooth 3D hover scale across all interactive targets
    const hoverLerp = 1 - Math.exp(-12 * dt);
    for (let i = 0; i < interactives.length; i++) {
      const item = interactives[i];
      const isHovered =
        hoveredInteractiveMesh === item.mesh ||
        (item.type === 'tool' && activeToolId === item.id);
      const targetScale = isHovered ? 1.09 : 1.0;
      const nextScale = THREE.MathUtils.lerp(
        item.hoverGroup.scale.x,
        targetScale,
        hoverLerp
      );
      item.hoverGroup.scale.setScalar(nextScale);
      if (item.type === 'project') {
        item.hoverGroup.position.y = item.baseY + (isHovered ? 0.18 : 0);
      }
    }

    // Camera proximity auto-fade on project boards & wayfinding portals so zooming never obscures view
    projSlab.getWorldPosition(_proximityTmp);
    const projDist = cameraPos.distanceTo(_proximityTmp);
    const projAlpha = THREE.MathUtils.clamp((projDist - 3.2) / 3.2, 0, 1);
    projSlabMat.opacity = projAlpha;
    projSlabMat.depthWrite = projAlpha > 0.85;
    projSlab.visible = projAlpha > 0.05;
    if (projAlpha > 0.2) projSlab.layers.enable(1);
    else projSlab.layers.disable(1);

    for (let i = 0; i < portalMeshes.length; i++) {
      const pm = portalMeshes[i];
      const pMatCard = portalLabelMats[i];
      pm.getWorldPosition(_proximityTmp);
      const pDist = cameraPos.distanceTo(_proximityTmp);
      const pAlpha = THREE.MathUtils.clamp((pDist - 2.8) / 2.8, 0, 1);
      pMatCard.opacity = pAlpha;
      pMatCard.depthWrite = pAlpha > 0.85;
      pm.visible = pAlpha > 0.05;
      if (pAlpha > 0.2) pm.layers.enable(1);
      else pm.layers.disable(1);
    }

    // Atmospheric particle animation (only iterate active particle slice for current quality tier)
    const posArr = pGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < activeParticleCount; i++) {
      const k = i * 3;
      switch (theme.mode) {
        case 'sun':
          posArr[k + 1] += pVel[i] * dt * 1.2;
          posArr[k] += Math.sin(elapsed * 0.5 + i) * dt * 0.35;
          if (posArr[k + 1] > 44) posArr[k + 1] = 0.5;
          break;
        case 'rain':
          posArr[k + 1] -= pVel[i] * dt * 14;
          if (posArr[k + 1] < 0.5) posArr[k + 1] = 44;
          break;
        case 'petals':
          posArr[k + 1] -= pVel[i] * dt * 2.2;
          posArr[k] += Math.sin(elapsed * 0.9 + i) * dt * 1.1;
          if (posArr[k + 1] < 0.5) posArr[k + 1] = 44;
          break;
        case 'rush':
          posArr[k + 2] += pVel[i] * dt * 24;
          if (posArr[k + 2] > 128) posArr[k + 2] = -42;
          break;
        default:
          posArr[k + 1] += Math.sin(elapsed * 0.45 + i * 1.1) * dt * 0.35;
          posArr[k] += Math.cos(elapsed * 0.35 + i * 0.7) * dt * 0.25;
          break;
      }
    }
    pGeo.attributes.position.needsUpdate = true;
  }

  function setShadowEnabled(enabled: boolean) {
    keyLight.castShadow = enabled && !isSoftwareGl;
  }

  function dispose() {
    disposedFlag = true;
    soundEngine.playCloudHum(0);
    cancelAnimationFrame(themeBatchHandle);
    disposables.forEach((d) => d.dispose());
    disposables.clear();
  }

  function getNpcPose(npcId: string, outPos: THREE.Vector3): number | null {
    const npc = npcHandles.find((n) => n.id === npcId);
    if (!npc) return null;
    outPos.copy(npc.group.position);
    return npc.group.rotation.y;
  }

  return {
    root,
    themeApply,
    setHoveredInteractive,
    setActiveToolId,
    setFollowedNpcId,
    triggerAsyaPulse,
    triggerNpcPulse,
    update,
    setDoorOpenProgress,
    isDoorOpen: () => doorRawProgress >= 0.72,
    setShadowEnabled,
    setQualityTier,
    getNpcPose,
    interactives,
    dispose,
  };
}
