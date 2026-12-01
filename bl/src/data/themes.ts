export type ThemeId =
  | 'sunny'
  | 'ocean'
  | 'darkpartial'
  | 'stars'
  | 'neon'
  | 'matrix'
  | 'sakura';

export type ParticleMode = 'sun' | 'wave' | 'drift' | 'stars' | 'rush' | 'rain' | 'petals';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  dark: boolean;
  mode: ParticleMode;
  uiBg: string;
  uiSurface: string;
  uiAccent: string;
  uiAccent2: string;
  // 3D Scene palette & calibrated lamp/environment lighting
  skyColor: string;
  fogColor: string;
  fogDensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyColor: string;
  keyIntensity: number;
  rimColor: string;
  rimIntensity: number;
  envIntensity: number;
  exposure: number;
  lampLightColor: string;
  lampLightIntensity: number;
  lampBulbEmissive: string;
  lampBulbIntensity: number;
  lampPoolOpacity: number;
  interiorLightColor: string;
  interiorLightIntensity: number;
  buildingTint: string;
  buildingGlass: string;
  emissiveAccent: string;
  emissiveSecondary: string;
  lobbyFloor: string;
  roadTint: string;
  particle1: string;
  particle2: string;
}

export const THEMES: ThemeConfig[] = [
  {
    id: 'ocean',
    name: 'Blue Ocean',
    dark: true,
    mode: 'wave',
    uiBg: '#041a30',
    uiSurface: '#08355a',
    uiAccent: '#19c3ff',
    uiAccent2: '#2de2c0',
    skyColor: '#05203b',
    fogColor: '#07294a',
    fogDensity: 0.0105,
    hemiSky: '#5da6d9',
    hemiGround: '#0d2640',
    hemiIntensity: 0.92,
    keyColor: '#d4f0ff',
    keyIntensity: 1.75,
    rimColor: '#38e8cb',
    rimIntensity: 1.15,
    envIntensity: 0.62,
    exposure: 1.08,
    lampLightColor: '#e8f6ff',
    lampLightIntensity: 11.5,
    lampBulbEmissive: '#eaf7ff',
    lampBulbIntensity: 1.95,
    lampPoolOpacity: 0.42,
    interiorLightColor: '#eef8ff',
    interiorLightIntensity: 28,
    buildingTint: '#113457',
    buildingGlass: '#1b5d91',
    emissiveAccent: '#19c3ff',
    emissiveSecondary: '#2de2c0',
    lobbyFloor: '#143b61',
    roadTint: '#2b394a',
    particle1: '#19c3ff',
    particle2: '#2de2c0',
  },
  {
    id: 'sunny',
    name: 'Windows Light Sunny',
    dark: false,
    mode: 'sun',
    uiBg: '#f3f8ff',
    uiSurface: '#ffffff',
    uiAccent: '#0a64d6',
    uiAccent2: '#f5a400',
    skyColor: '#dceaff',
    fogColor: '#e7f1ff',
    fogDensity: 0.0082,
    hemiSky: '#ffffff',
    hemiGround: '#b8cadf',
    hemiIntensity: 1.0,
    keyColor: '#fff5e0',
    keyIntensity: 1.85,
    rimColor: '#a6ccff',
    rimIntensity: 0.85,
    envIntensity: 0.82,
    exposure: 0.96,
    lampLightColor: '#fff7e6',
    lampLightIntensity: 1.6,
    lampBulbEmissive: '#f8fafc',
    lampBulbIntensity: 0.4,
    lampPoolOpacity: 0.04,
    interiorLightColor: '#fffaf0',
    interiorLightIntensity: 22,
    buildingTint: '#d8e3f0',
    buildingGlass: '#7ab2e8',
    emissiveAccent: '#0a64d6',
    emissiveSecondary: '#f5a400',
    lobbyFloor: '#cbd8ea',
    roadTint: '#637185',
    particle1: '#f5a400',
    particle2: '#0a64d6',
  },
  {
    id: 'darkpartial',
    name: 'Dark Partial',
    dark: true,
    mode: 'drift',
    uiBg: '#0d1017',
    uiSurface: '#1b2132',
    uiAccent: '#8b9bff',
    uiAccent2: '#e8ecf5',
    skyColor: '#0c1019',
    fogColor: '#121826',
    fogDensity: 0.01,
    hemiSky: '#7d8cc4',
    hemiGround: '#141a29',
    hemiIntensity: 0.88,
    keyColor: '#eef2ff',
    keyIntensity: 1.68,
    rimColor: '#95a4ff',
    rimIntensity: 1.1,
    envIntensity: 0.58,
    exposure: 1.08,
    lampLightColor: '#f1f5ff',
    lampLightIntensity: 11.2,
    lampBulbEmissive: '#f4f7ff',
    lampBulbIntensity: 1.9,
    lampPoolOpacity: 0.4,
    interiorLightColor: '#f2f5ff',
    interiorLightIntensity: 28,
    buildingTint: '#1f2638',
    buildingGlass: '#2e3a54',
    emissiveAccent: '#8b9bff',
    emissiveSecondary: '#c9d1ee',
    lobbyFloor: '#242c42',
    roadTint: '#2e3545',
    particle1: '#8b9bff',
    particle2: '#c9d1ee',
  },
  {
    id: 'stars',
    name: 'Stars',
    dark: true,
    mode: 'stars',
    uiBg: '#06041a',
    uiSurface: '#171142',
    uiAccent: '#ffd36a',
    uiAccent2: '#a99bff',
    skyColor: '#080521',
    fogColor: '#0e0933',
    fogDensity: 0.0092,
    hemiSky: '#8c81db',
    hemiGround: '#140f3b',
    hemiIntensity: 0.85,
    keyColor: '#ffebc2',
    keyIntensity: 1.62,
    rimColor: '#b3a6ff',
    rimIntensity: 1.2,
    envIntensity: 0.52,
    exposure: 1.1,
    lampLightColor: '#fff0cc',
    lampLightIntensity: 12.0,
    lampBulbEmissive: '#fff4d6',
    lampBulbIntensity: 2.0,
    lampPoolOpacity: 0.44,
    interiorLightColor: '#fff5df',
    interiorLightIntensity: 30,
    buildingTint: '#1b1647',
    buildingGlass: '#2b246b',
    emissiveAccent: '#ffd36a',
    emissiveSecondary: '#a99bff',
    lobbyFloor: '#221c54',
    roadTint: '#2c2947',
    particle1: '#ffe9a8',
    particle2: '#a99bff',
  },
  {
    id: 'neon',
    name: 'Cyber Neon',
    dark: true,
    mode: 'rush',
    uiBg: '#0b0618',
    uiSurface: '#1d0c3c',
    uiAccent: '#ff3fd8',
    uiAccent2: '#2ef2ff',
    skyColor: '#100726',
    fogColor: '#180a36',
    fogDensity: 0.0105,
    hemiSky: '#9d5cd4',
    hemiGround: '#160b2e',
    hemiIntensity: 0.86,
    keyColor: '#ede0ff',
    keyIntensity: 1.58,
    rimColor: '#3ef2ff',
    rimIntensity: 1.25,
    envIntensity: 0.52,
    exposure: 1.08,
    lampLightColor: '#f4ebff',
    lampLightIntensity: 11.8,
    lampBulbEmissive: '#f7f0ff',
    lampBulbIntensity: 1.95,
    lampPoolOpacity: 0.42,
    interiorLightColor: '#f4ecff',
    interiorLightIntensity: 30,
    buildingTint: '#200f42',
    buildingGlass: '#321b63',
    emissiveAccent: '#ff3fd8',
    emissiveSecondary: '#2ef2ff',
    lobbyFloor: '#28174f',
    roadTint: '#2d2442',
    particle1: '#ff3fd8',
    particle2: '#2ef2ff',
  },
  {
    id: 'matrix',
    name: 'Emerald Terminal',
    dark: true,
    mode: 'rain',
    uiBg: '#03110a',
    uiSurface: '#082a1b',
    uiAccent: '#2dff8f',
    uiAccent2: '#c4ffe1',
    skyColor: '#04170e',
    fogColor: '#072215',
    fogDensity: 0.0105,
    hemiSky: '#46a874',
    hemiGround: '#071c12',
    hemiIntensity: 0.86,
    keyColor: '#e0ffef',
    keyIntensity: 1.6,
    rimColor: '#38ff98',
    rimIntensity: 1.18,
    envIntensity: 0.52,
    exposure: 1.08,
    lampLightColor: '#ebfff4',
    lampLightIntensity: 11.5,
    lampBulbEmissive: '#efffef',
    lampBulbIntensity: 1.95,
    lampPoolOpacity: 0.42,
    interiorLightColor: '#edfff5',
    interiorLightIntensity: 30,
    buildingTint: '#0d2e1e',
    buildingGlass: '#164d33',
    emissiveAccent: '#2dff8f',
    emissiveSecondary: '#8dffc4',
    lobbyFloor: '#103825',
    roadTint: '#203329',
    particle1: '#2dff8f',
    particle2: '#8dffc4',
  },
  {
    id: 'sakura',
    name: 'Sakura Dusk',
    dark: false,
    mode: 'petals',
    uiBg: '#fff1f5',
    uiSurface: '#ffffff',
    uiAccent: '#d6336c',
    uiAccent2: '#7b5cf5',
    skyColor: '#ffe3ec',
    fogColor: '#ffebf2',
    fogDensity: 0.0086,
    hemiSky: '#fff2f6',
    hemiGround: '#cfaab9',
    hemiIntensity: 0.98,
    keyColor: '#ffeedf',
    keyIntensity: 1.78,
    rimColor: '#e592b8',
    rimIntensity: 0.9,
    envIntensity: 0.78,
    exposure: 1.0,
    lampLightColor: '#ffe7d9',
    lampLightIntensity: 5.5,
    lampBulbEmissive: '#fff0e6',
    lampBulbIntensity: 1.25,
    lampPoolOpacity: 0.22,
    interiorLightColor: '#fff3ec',
    interiorLightIntensity: 24,
    buildingTint: '#f5e4eb',
    buildingGlass: '#c7a4c2',
    emissiveAccent: '#d6336c',
    emissiveSecondary: '#7b5cf5',
    lobbyFloor: '#dec8d4',
    roadTint: '#5c4c5b',
    particle1: '#ff7aa8',
    particle2: '#b69cff',
  },
];

export function getTheme(id: ThemeId): ThemeConfig {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
