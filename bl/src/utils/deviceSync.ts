export type DeviceClass = 'mobile' | 'tablet' | 'desktop';
export type SignalTier = 'fast' | 'moderate' | 'constrained';

export interface DeviceNetworkProfile {
  deviceClass: DeviceClass;
  isTouch: boolean;
  lowRam: boolean;
  cpuCores: number;
  signalTier: SignalTier;
  effectiveType: string;
  saveData: boolean;
  online: boolean;
  recommendedDprCap: number;
}

interface NavigatorConnectionLike {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

function getNetworkConnection(): NavigatorConnectionLike | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as Navigator & {
    connection?: NavigatorConnectionLike;
    mozConnection?: NavigatorConnectionLike;
    webkitConnection?: NavigatorConnectionLike;
  };
  return nav.connection ?? nav.mozConnection ?? nav.webkitConnection ?? null;
}

export function isConstrainedRamDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const devMem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return typeof devMem === 'number' && devMem <= 4;
}

export function detectDeviceAndNetworkProfile(
  vw = typeof window !== 'undefined' ? window.innerWidth : 1280,
  vh = typeof window !== 'undefined' ? window.innerHeight : 720,
  isSoftwareGl = false
): DeviceNetworkProfile {
  const shortSide = Math.min(vw, vh);
  const longSide = Math.max(vw, vh);
  const isTouch =
    typeof window !== 'undefined' &&
    (Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0));

  let deviceClass: DeviceClass = 'desktop';
  if (shortSide <= 600 || (isTouch && longSide <= 920)) {
    deviceClass = 'mobile';
  } else if (isTouch || vw <= 1080) {
    deviceClass = 'tablet';
  }

  const lowRam = isConstrainedRamDevice();
  const cpuCores =
    typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number'
      ? navigator.hardwareConcurrency
      : 4;

  const conn = getNetworkConnection();
  const online = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
  const saveData = Boolean(conn?.saveData);
  const effectiveType = String(conn?.effectiveType || (online ? '4g' : 'offline'));
  const rtt = typeof conn?.rtt === 'number' ? conn.rtt : 50;
  const downlink = typeof conn?.downlink === 'number' ? conn.downlink : 10;

  let signalTier: SignalTier = 'fast';
  if (
    !online ||
    saveData ||
    effectiveType === 'slow-2g' ||
    effectiveType === '2g' ||
    effectiveType === '3g' ||
    rtt >= 350 ||
    downlink < 1.5
  ) {
    signalTier = 'constrained';
  } else if (rtt >= 160 || downlink < 5) {
    signalTier = 'moderate';
  }

  const nativeDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  let recommendedDprCap = 2.25;
  if (isSoftwareGl) {
    recommendedDprCap = signalTier === 'constrained' ? 0.85 : 1.0;
  } else if (deviceClass === 'mobile') {
    recommendedDprCap =
      signalTier === 'constrained' || lowRam
        ? 1.15
        : Math.min(nativeDpr, 1.65);
  } else if (deviceClass === 'tablet') {
    recommendedDprCap =
      signalTier === 'constrained' || lowRam
        ? 1.25
        : Math.min(nativeDpr, 1.85);
  } else {
    recommendedDprCap =
      signalTier === 'constrained'
        ? Math.min(nativeDpr, 1.35)
        : Math.min(Math.max(nativeDpr, 1.5), 2.25);
  }

  if (!isSoftwareGl && cpuCores <= 4 && deviceClass === 'desktop') {
    recommendedDprCap = Math.min(recommendedDprCap, 1.65);
  }

  return {
    deviceClass,
    isTouch,
    lowRam,
    cpuCores,
    signalTier,
    effectiveType,
    saveData,
    online,
    recommendedDprCap,
  };
}

export function subscribeDeviceNetworkChanges(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const conn = getNetworkConnection();
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  conn?.addEventListener?.('change', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
    conn?.removeEventListener?.('change', onChange);
  };
}
