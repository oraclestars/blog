import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Compass, Layers, Navigation, X } from 'lucide-react';
import { getUiCopy } from '../data/i18n';
import { useJourneyStore } from '../store/useJourneyStore';

type FloorLayer = 'floor1' | 'floor2';

interface FloorHotspot {
  id: string;
  label: string;
  x: number;
  z: number;
  floor: FloorLayer;
  camPos: [number, number, number];
  camLook: [number, number, number];
  fov?: number;
}

const STAIR_LANDMARKS = [
  { id: 'tooldev-sw', label: 'ToolDev SW', cx: -29.7, cz: -28.1 },
  { id: 'more-sw', label: 'More SW', cx: -7.9, cz: -26.0 },
  { id: 'cloud-se', label: 'Cloud SE', cx: 29.7, cz: -32.5 },
] as const;

const ZONE_LANDMARKS = [
  { id: 'lobby', label: 'Lobby', cx: 0, cz: -2.0 },
  { id: 'reception', label: 'Resepsionis', cx: -5.2, cz: -3.2 },
  { id: 'coffee', label: 'Coffee Bar', cx: 26.8, cz: 4.5 },
  { id: 'ai-ne', label: 'Lead & Supp NE', cx: 31.2, cz: -25.1 },
  { id: 'tooldev', label: 'ToolDev', cx: -22.2, cz: -34.5 },
  { id: 'more', label: 'More', cx: 0, cz: -34.5 },
  { id: 'cloud', label: 'Cloud', cx: 22.2, cz: -35.5 },
] as const;

const FLOOR_HOTSPOTS: readonly FloorHotspot[] = [
  // Floor 1
  {
    id: 'f1-lobby',
    label: 'Lobby & Asya',
    x: 0,
    z: -1.5,
    floor: 'floor1',
    camPos: [0, 3.8, 7.2],
    camLook: [0, 2.5, -10],
    fov: 58,
  },
  {
    id: 'f1-coffee',
    label: 'Coffee & Sofa',
    x: 26.8,
    z: 2.2,
    floor: 'floor1',
    camPos: [19.5, 3.5, 2.8],
    camLook: [28.6, 2.1, -1.2],
    fov: 58,
  },
  {
    id: 'f1-ne-desks',
    label: 'Lead & Supp NE',
    x: 31.0,
    z: -25.1,
    floor: 'floor1',
    camPos: [23.8, 3.5, -24.8],
    camLook: [32.0, 2.1, -25.1],
    fov: 56,
  },
  {
    id: 'f1-tooldev',
    label: 'ToolDev F1',
    x: -21.5,
    z: -35.5,
    floor: 'floor1',
    camPos: [-19.5, 3.6, -24.2],
    camLook: [-19.5, 2.2, -36.5],
    fov: 60,
  },
  {
    id: 'f1-more',
    label: 'More F1',
    x: 0,
    z: -34.5,
    floor: 'floor1',
    camPos: [0, 3.6, -24.0],
    camLook: [0, 2.2, -35.5],
    fov: 60,
  },
  {
    id: 'f1-cloud',
    label: 'Cloud F1',
    x: 21.5,
    z: -35.5,
    floor: 'floor1',
    camPos: [21.1, 3.6, -24.8],
    camLook: [21.1, 2.2, -37.0],
    fov: 60,
  },
  {
    id: 'f1-stair-more',
    label: 'Tangga L More',
    x: -7.8,
    z: -24.5,
    floor: 'floor1',
    camPos: [-3.8, 3.5, -23.35],
    camLook: [-10.55, 7.0, -26.5],
    fov: 58,
  },
  // Floor 2
  {
    id: 'f2-gudang',
    label: 'Gudang F2',
    x: -22.2,
    z: -34.8,
    floor: 'floor2',
    camPos: [-14.2, 14.8, -32.6],
    camLook: [-24.8, 12.8, -37.8],
    fov: 60,
  },
  {
    id: 'f2-more',
    label: 'Meeting More F2',
    x: 0,
    z: -32.4,
    floor: 'floor2',
    camPos: [1.8, 14.8, -26.2],
    camLook: [-0.4, 12.9, -34.0],
    fov: 60,
  },
  {
    id: 'f2-cloud',
    label: 'Server & AC F2',
    x: 19.6,
    z: -36.7,
    floor: 'floor2',
    camPos: [27.4, 14.6, -36.7],
    camLook: [18.4, 14.3, -36.7],
    fov: 62,
  },
  {
    id: 'f2-stair-tooldev',
    label: 'L-Stair ToolDev',
    x: -31.0,
    z: -30.0,
    floor: 'floor2',
    camPos: [-26.5, 14.4, -34.5],
    camLook: [-32.4, 9.2, -28.8],
    fov: 58,
  },
  {
    id: 'f2-stair-cloud',
    label: 'L-Stair Cloud',
    x: 31.0,
    z: -32.5,
    floor: 'floor2',
    camPos: [27.5, 14.4, -35.8],
    camLook: [32.4, 9.2, -30.5],
    fov: 58,
  },
];

export function FloorPlanHud() {
  const floorPlanOpen = useJourneyStore((s) => s.floorPlanOpen);
  const setFloorPlanOpen = useJourneyStore((s) => s.setFloorPlanOpen);
  const jumpToFloorSpot = useJourneyStore((s) => s.jumpToFloorSpot);
  const userSpatialPose = useJourneyStore((s) => s.userSpatialPose);
  const phase = useJourneyStore((s) => s.phase);
  const pinPromptOpen = useJourneyStore((s) => s.pinPromptOpen);
  const lang = useJourneyStore((s) => s.lang);
  const copy = getUiCopy(lang);

  const [manualLayer, setManualLayer] = useState<FloorLayer | 'auto'>('auto');

  const detectedFloorState = useMemo(() => {
    const { x, y, z } = userSpatialPose;
    if (z > 12.2 || phase === 'arrival') {
      return 'outdoor' as const;
    }
    const nearStair = STAIR_LANDMARKS.some(
      (st) => Math.hypot(x - st.cx, z - st.cz) < 5.2
    );
    if (y >= 2.2 && y < 10.6 && nearStair) {
      return 'onStairs' as const;
    }
    if (y >= 10.6) {
      return 'floor2' as const;
    }
    return 'floor1' as const;
  }, [userSpatialPose, phase]);

  const activeLayer: FloorLayer =
    manualLayer === 'auto'
      ? detectedFloorState === 'floor2'
        ? 'floor2'
        : 'floor1'
      : manualLayer;

  const nearestStair = useMemo(() => {
    let best: (typeof STAIR_LANDMARKS)[number] = STAIR_LANDMARKS[0];
    let bestDist = Infinity;
    for (const st of STAIR_LANDMARKS) {
      const d = Math.hypot(userSpatialPose.x - st.cx, userSpatialPose.z - st.cz);
      if (d < bestDist) {
        bestDist = d;
        best = st;
      }
    }
    return { label: best.label, dist: Math.round(bestDist * 10) / 10 };
  }, [userSpatialPose.x, userSpatialPose.z]);

  const nearestZone = useMemo(() => {
    if (detectedFloorState === 'outdoor') {
      return { label: copy.floorPlan.outdoor, dist: Math.max(0, Math.round((userSpatialPose.z - 12.2) * 10) / 10) };
    }
    let best: (typeof ZONE_LANDMARKS)[number] = ZONE_LANDMARKS[0];
    let bestDist = Infinity;
    for (const zn of ZONE_LANDMARKS) {
      const d = Math.hypot(userSpatialPose.x - zn.cx, userSpatialPose.z - zn.cz);
      if (d < bestDist) {
        bestDist = d;
        best = zn;
      }
    }
    return { label: best.label, dist: Math.round(bestDist * 10) / 10 };
  }, [userSpatialPose.x, userSpatialPose.z, detectedFloorState, copy.floorPlan.outdoor]);

  // Clamp marker inside SVG viewBox (-35..35 x, -44..26 z) so outdoor views stay gracefully framed
  const clampedX = Math.max(-34, Math.min(34, userSpatialPose.x));
  const clampedZ = Math.max(-43, Math.min(25, userSpatialPose.z));

  // Build SVG FOV direction cone from 3D camera yaw (dx=sin(yaw), dz=cos(yaw))
  const fovHalf = 0.44;
  const coneLen = 7.4;
  const leftAngle = userSpatialPose.yaw - fovHalf;
  const rightAngle = userSpatialPose.yaw + fovHalf;
  const conePath = `M ${clampedX} ${clampedZ} L ${(clampedX + Math.sin(leftAngle) * coneLen).toFixed(2)} ${(clampedZ + Math.cos(leftAngle) * coneLen).toFixed(2)} A ${coneLen} ${coneLen} 0 0 0 ${(clampedX + Math.sin(rightAngle) * coneLen).toFixed(2)} ${(clampedZ + Math.cos(rightAngle) * coneLen).toFixed(2)} Z`;

  // Forward arrow tip
  const tipX = clampedX + Math.sin(userSpatialPose.yaw) * 2.7;
  const tipZ = clampedZ + Math.cos(userSpatialPose.yaw) * 2.7;

  const floorStatusText =
    detectedFloorState === 'outdoor'
      ? copy.floorPlan.outdoor
      : detectedFloorState === 'onStairs'
      ? copy.floorPlan.onStairs
      : detectedFloorState === 'floor2'
      ? copy.floorPlan.floor2
      : copy.floorPlan.floor1;

  // Auto close floor plan if PIN prompt opens on mobile so screen remains clean
  useEffect(() => {
    if (pinPromptOpen && floorPlanOpen) {
      setFloorPlanOpen(false);
    }
  }, [pinPromptOpen, floorPlanOpen, setFloorPlanOpen]);

  const hotspots = FLOOR_HOTSPOTS.filter((h) => h.floor === activeLayer);

  return (
    <div className="pointer-events-none fixed left-2.5 top-[calc(env(safe-area-inset-top)+4.1rem)] z-30 sm:left-5 lg:left-6">
      <AnimatePresence>
        {floorPlanOpen && (
          <motion.aside
            key="floorplan-panel"
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            aria-label={copy.floorPlan.title}
            className="bsd-scroll pointer-events-auto max-h-[calc(100dvh-8.5rem)] w-[min(23.5rem,calc(100vw-20px))] overflow-y-auto rounded-2xl border-2 border-[var(--line)] bg-[var(--surface-solid)]/96 p-3 text-[var(--fg)] shadow-2xl backdrop-blur-md sm:max-h-[calc(100dvh-5.6rem)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] pb-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <Compass className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span className="truncate font-mono-tech text-xs font-bold tracking-wider text-[var(--fg)]">
                  {copy.floorPlan.title}
                </span>
                <span className="font-mono-tech hidden rounded border border-[var(--line)] bg-[var(--panel)] px-1 py-0.5 text-[9px] font-bold text-[var(--muted)] sm:inline">
                  M
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFloorPlanOpen(false)}
                aria-label={copy.floorPlan.closeAria}
                className="glass-chip glass-touch flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Live Spatial Readout */}
            <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px]">
              <div className="rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 py-1.5">
                <p className="font-mono-tech font-bold uppercase text-[var(--muted)]">
                  {floorStatusText}
                </p>
                <p className="font-mono-tech mt-0.5 truncate text-[11px] font-bold tabular-nums text-[var(--accent)]">
                  {nearestZone.label} · {nearestZone.dist}m
                </p>
              </div>
              <div className="rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 py-1.5">
                <p className="font-mono-tech font-bold uppercase text-[var(--muted)]">
                  {copy.floorPlan.nearestStairPrefix}
                </p>
                <p className="font-mono-tech mt-0.5 truncate text-[11px] font-bold tabular-nums text-[var(--fg)]">
                  {nearestStair.label} · {nearestStair.dist}m
                </p>
              </div>
            </div>

            {/* Floor Layer Switcher */}
            <div className="mt-2 flex items-center gap-1" role="group" aria-label={copy.floorPlan.title}>
              <button
                type="button"
                onClick={() => setManualLayer('auto')}
                className={`flex h-8 flex-1 items-center justify-center gap-1 rounded-lg px-2 text-[11px] font-bold transition-all ${
                  manualLayer === 'auto'
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'glass-chip glass-touch border border-[var(--line)] text-[var(--fg)]'
                }`}
              >
                <Navigation className="h-3 w-3" />
                <span>{copy.floorPlan.syncAutoLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => setManualLayer('floor1')}
                className={`flex h-8 flex-1 items-center justify-center gap-1 rounded-lg px-2 text-[11px] font-bold transition-all ${
                  manualLayer === 'floor1'
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'glass-chip glass-touch border border-[var(--line)] text-[var(--fg)]'
                }`}
              >
                <Layers className="h-3 w-3" />
                <span>{copy.floorPlan.floor1}</span>
              </button>
              <button
                type="button"
                onClick={() => setManualLayer('floor2')}
                className={`flex h-8 flex-1 items-center justify-center gap-1 rounded-lg px-2 text-[11px] font-bold transition-all ${
                  manualLayer === 'floor2'
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'glass-chip glass-touch border border-[var(--line)] text-[var(--fg)]'
                }`}
              >
                <Layers className="h-3 w-3" />
                <span>{copy.floorPlan.floor2}</span>
              </button>
            </div>

            {/* Interactive 2D Architectural SVG Blueprint */}
            <div className="mt-2 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--panel)] p-1.5">
              <svg
                viewBox="-35 -44 70 70"
                className="aspect-square w-full select-none"
                role="img"
                aria-label={`${copy.floorPlan.title} — ${
                  activeLayer === 'floor2' ? copy.floorPlan.floor2 : copy.floorPlan.floor1
                }`}
              >
                <defs>
                  <pattern
                    id="fp-grid"
                    width="5"
                    height="5"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 5 0 L 0 0 0 5"
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.08"
                      strokeWidth="0.18"
                    />
                  </pattern>
                </defs>

                {/* Architectural Grid */}
                <rect x="-35" y="-44" width="70" height="70" fill="url(#fp-grid)" />

                {/* Outdoor Arrival Road & Portal Steps */}
                <rect
                  x="-11"
                  y="11.2"
                  width="22"
                  height="14.5"
                  rx="1"
                  fill="currentColor"
                  fillOpacity="0.04"
                  stroke="currentColor"
                  strokeOpacity="0.18"
                  strokeWidth="0.25"
                />
                <text
                  x="0"
                  y="21.5"
                  textAnchor="middle"
                  fontSize="2.1"
                  fill="currentColor"
                  fillOpacity="0.55"
                  fontWeight="700"
                >
                  BOULEVARD / GATE
                </text>

                {/* Main HQ Building Footprint */}
                <rect
                  x="-33.25"
                  y="-42.25"
                  width="66.5"
                  height="53.45"
                  rx="0.8"
                  fill="var(--surface-solid)"
                  fillOpacity="0.6"
                  stroke="var(--fg)"
                  strokeOpacity="0.55"
                  strokeWidth="0.5"
                />

                {/* Main Sliding Entrance Door */}
                <line
                  x1="-4.5"
                  y1="11.2"
                  x2="4.5"
                  y2="11.2"
                  stroke="var(--accent)"
                  strokeWidth="0.9"
                />

                {/* 3 Partition Rooms Footprints (ToolDev, More, Cloud) */}
                <rect
                  x="-33.25"
                  y="-42.25"
                  width="21.85"
                  height="15.05"
                  fill="var(--accent)"
                  fillOpacity="0.07"
                  stroke="var(--fg)"
                  strokeOpacity="0.45"
                  strokeWidth="0.35"
                />
                <rect
                  x="-11.4"
                  y="-42.25"
                  width="22.8"
                  height="19.75"
                  fill="var(--accent2)"
                  fillOpacity="0.07"
                  stroke="var(--fg)"
                  strokeOpacity="0.45"
                  strokeWidth="0.35"
                />
                <rect
                  x="11.4"
                  y="-42.25"
                  width="21.85"
                  height="13.25"
                  fill="var(--accent)"
                  fillOpacity="0.09"
                  stroke="var(--fg)"
                  strokeOpacity="0.45"
                  strokeWidth="0.35"
                />

                {activeLayer === 'floor1' ? (
                  <g>
                    {/* Floor 1 Key Zone Furniture */}
                    {/* Reception Desk */}
                    <rect x="-8.5" y="-4.6" width="6.6" height="1.8" rx="0.3" fill="var(--muted)" fillOpacity="0.45" />
                    <text x="-5.2" y="-5.6" textAnchor="middle" fontSize="1.9" fill="currentColor" fillOpacity="0.72" fontWeight="600">
                      RECEPTION
                    </text>

                    {/* Kinetic Gyro Plinth */}
                    <circle cx="0" cy="-10" r="3.4" fill="none" stroke="var(--accent)" strokeOpacity="0.55" strokeWidth="0.35" />

                    {/* AsyaAI Stage */}
                    <circle cx="22" cy="-12" r="4.6" fill="var(--accent2)" fillOpacity="0.16" stroke="var(--accent2)" strokeOpacity="0.65" strokeWidth="0.35" />
                    <text x="22" y="-11.4" textAnchor="middle" fontSize="2.0" fill="currentColor" fontWeight="700">
                      AsyaAI
                    </text>

                    {/* Coffee Bar & East Break Sofa */}
                    <rect x="25.2" y="3.0" width="7.5" height="6.8" rx="0.5" fill="var(--accent)" fillOpacity="0.22" stroke="var(--accent)" strokeWidth="0.35" />
                    <text x="28.9" y="6.8" textAnchor="middle" fontSize="1.85" fill="currentColor" fontWeight="700">
                      BAR
                    </text>
                    <rect x="29.4" y="-4.6" width="1.8" height="4.2" rx="0.3" fill="var(--accent2)" fillOpacity="0.4" />

                    {/* SW & SE Guest Sofas */}
                    <rect x="-21.4" y="4.1" width="4.4" height="1.5" rx="0.3" fill="var(--muted)" fillOpacity="0.5" />
                    <rect x="18.6" y="7.0" width="4.4" height="1.5" rx="0.3" fill="var(--muted)" fillOpacity="0.5" />

                    {/* Lead & Support Parallel NE Desks */}
                    <rect x="31.3" y="-28.1" width="1.6" height="2.6" rx="0.2" fill="var(--accent)" fillOpacity="0.75" />
                    <rect x="31.3" y="-24.7" width="1.6" height="2.6" rx="0.2" fill="var(--accent2)" fillOpacity="0.75" />

                    {/* ToolDev Cards West Wall */}
                    <rect x="-32.6" y="-21" width="1.1" height="18" rx="0.3" fill="var(--accent)" fillOpacity="0.3" />

                    {/* Floor 1 Room Labels */}
                    <text x="-22.3" y="-39.2" textAnchor="middle" fontSize="2.2" fill="currentColor" fontWeight="700">
                      TOOLDEV 1F
                    </text>
                    <text x="0" y="-39.2" textAnchor="middle" fontSize="2.2" fill="currentColor" fontWeight="700">
                      MORE 1F
                    </text>
                    <text x="22.3" y="-39.2" textAnchor="middle" fontSize="2.2" fill="currentColor" fontWeight="700">
                      CLOUD 1F
                    </text>
                  </g>
                ) : (
                  <g>
                    {/* Floor 2 Stairwell Cutout Holes */}
                    <path
                      d="M -33.25 -33.45 H -27.0 V -27.2 H -33.25 Z"
                      fill="var(--bg)"
                      fillOpacity="0.88"
                      stroke="#f59e0b"
                      strokeDasharray="0.9 0.5"
                      strokeWidth="0.35"
                    />
                    <path
                      d="M -11.4 -29.0 H -5.15 V -22.5 H -11.4 Z"
                      fill="var(--bg)"
                      fillOpacity="0.88"
                      stroke="#f59e0b"
                      strokeDasharray="0.9 0.5"
                      strokeWidth="0.35"
                    />
                    <path
                      d="M 27.0 -35.25 H 33.25 V -29.0 H 27.0 Z"
                      fill="var(--bg)"
                      fillOpacity="0.88"
                      stroke="#f59e0b"
                      strokeDasharray="0.9 0.5"
                      strokeWidth="0.35"
                    />

                    {/* Gudang Lined Storage Racks (clear of SW Diagonal L-Staircase landing & NW Pilaster) */}
                    <rect x="-32.0" y="-40.6" width="1.2" height="4.6" rx="0.2" fill="var(--accent)" fillOpacity="0.55" />
                    <rect x="-24.7" y="-36.4" width="7.4" height="1.2" rx="0.2" fill="var(--accent)" fillOpacity="0.55" />
                    <rect x="-24.3" y="-28.8" width="10.0" height="1.2" rx="0.2" fill="var(--accent)" fillOpacity="0.55" />
                    <rect x="-16.9" y="-31.7" width="3.4" height="1.4" rx="0.2" fill="var(--accent2)" fillOpacity="0.55" />

                    {/* More Mezzanine Conference Table + Extended East Whiteboard */}
                    <rect x="-3.6" y="-33.5" width="7.2" height="2.2" rx="0.3" fill="var(--accent2)" fillOpacity="0.45" stroke="var(--accent2)" strokeWidth="0.25" />
                    <line x1="11.15" y1="-42.05" x2="11.15" y2="-29.15" stroke="var(--fg)" strokeWidth="0.55" />

                    {/* Cloud 8 Front2Front Horizontal Servers (4 North + 4 South) + Concrete Wall ACs */}
                    <rect x="16.4" y="-39.7" width="6.4" height="1.4" rx="0.2" fill="var(--accent)" fillOpacity="0.72" />
                    <rect x="16.4" y="-35.1" width="6.4" height="1.4" rx="0.2" fill="var(--accent)" fillOpacity="0.72" />
                    <rect x="15.0" y="-42.1" width="3.2" height="0.7" fill="#38bdf8" />
                    <rect x="24.6" y="-42.1" width="3.2" height="0.7" fill="#38bdf8" />
                    <rect x="32.45" y="-40.2" width="0.7" height="3.2" fill="#38bdf8" />
                    <rect x="32.45" y="-35.6" width="0.7" height="3.2" fill="#38bdf8" />

                    {/* Floor 2 Connecting Door More <-> Gudang */}
                    <line x1="-11.4" y1="-35.6" x2="-11.4" y2="-32.4" stroke="#10b981" strokeWidth="0.85" />

                    {/* Floor 2 Labels */}
                    <text x="-22.3" y="-39.2" textAnchor="middle" fontSize="2.2" fill="currentColor" fontWeight="700">
                      GUDANG 2F
                    </text>
                    <text x="0" y="-39.2" textAnchor="middle" fontSize="2.2" fill="currentColor" fontWeight="700">
                      MEETING 2F
                    </text>
                    <text x="22.3" y="-39.2" textAnchor="middle" fontSize="2.2" fill="currentColor" fontWeight="700">
                      CLOUD 2F
                    </text>
                  </g>
                )}

                {/* 3 Symmetrical Corner Diagonal L-Staircases (highlighted on both Floor 1 & Floor 2) */}
                <g stroke="#f59e0b" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" fill="none">
                  <polyline points="-27.05,-28.1 -32.4,-28.1 -32.4,-33.45" />
                  <polyline points="-5.2,-23.35 -10.55,-23.35 -10.55,-28.7" />
                  <polyline points="27.05,-29.85 32.4,-29.85 32.4,-35.2" />
                </g>

                {/* Interactive Jump Hotspots */}
                {hotspots.map((spot) => (
                  <g
                    key={spot.id}
                    role="button"
                    tabIndex={0}
                    aria-label={spot.label}
                    onClick={() => jumpToFloorSpot(spot.camPos, spot.camLook, spot.fov)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        jumpToFloorSpot(spot.camPos, spot.camLook, spot.fov);
                      }
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={spot.x}
                      cy={spot.z}
                      r="1.9"
                      fill="var(--accent)"
                      fillOpacity="0.18"
                      stroke="var(--accent)"
                      strokeWidth="0.35"
                    />
                    <circle cx={spot.x} cy={spot.z} r="0.72" fill="var(--accent)" />
                  </g>
                ))}

                {/* Live 3D Camera FOV Cone & User Position Marker */}
                <path d={conePath} fill="var(--accent)" fillOpacity="0.28" />
                <line
                  x1={clampedX}
                  y1={clampedZ}
                  x2={tipX}
                  y2={tipZ}
                  stroke="var(--accent)"
                  strokeWidth="0.6"
                  strokeLinecap="round"
                />
                <circle
                  cx={clampedX}
                  cy={clampedZ}
                  r="1.45"
                  fill="var(--accent)"
                  stroke="#ffffff"
                  strokeWidth="0.48"
                />
              </svg>
            </div>

            {/* Compact Legend & Quick Coordinates */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[var(--muted)]">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="flex items-center gap-1 font-semibold text-[var(--fg)]">
                  <span className="inline-block h-2.5 w-2.5 rounded-full border border-white bg-[var(--accent)]" />
                  {copy.floorPlan.youLabel}
                </span>
                <span className="flex items-center gap-1 font-semibold text-[var(--fg)]">
                  <span className="inline-block h-1.5 w-3 rounded-sm bg-amber-500" />
                  {copy.floorPlan.stairsLabel}
                </span>
                {activeLayer === 'floor2' && (
                  <span className="flex items-center gap-1 font-semibold text-[var(--fg)]">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm border border-dashed border-amber-500" />
                    {copy.floorPlan.stairHoleLabel}
                  </span>
                )}
              </div>
              <span className="font-mono-tech tabular-nums">
                X {userSpatialPose.x.toFixed(1)} · Y {userSpatialPose.y.toFixed(1)} · Z{' '}
                {userSpatialPose.z.toFixed(1)}
              </span>
            </div>

            {/* Touch-Friendly Quick Zone Jump Buttons */}
            <div className="mt-2">
              <p className="mb-1 text-[10px] font-medium text-[var(--muted)]">
                {copy.floorPlan.tapHint}
              </p>
              <div className="flex flex-wrap gap-1">
                {hotspots.map((spot) => (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => jumpToFloorSpot(spot.camPos, spot.camLook, spot.fov)}
                    className="glass-chip glass-touch h-7 rounded-lg border border-[var(--line)] px-2 text-[10px] font-semibold text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {spot.label}
                  </button>
                ))}
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
