import * as THREE from 'three';
import type { ToolItem } from '../data/bsdContent';

function safeAniso(maxAnisotropy: number): number {
  return Math.min(Math.max(1, maxAnisotropy || 1), 8);
}

export function createParticleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 48;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.65)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 48, 48);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;

  // Neutral asphalt base so theme roadTint multiplies accurately without black-crush
  g.fillStyle = '#737c8c';
  g.fillRect(0, 0, 256, 256);

  // Subtle asphalt aggregate noise
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 96 + Math.floor(Math.random() * 44);
    g.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
    g.fillRect(x, y, 2, 2);
  }

  // Outer solid lane edges
  g.fillStyle = '#e2e8f0';
  g.fillRect(11, 0, 3, 256);
  g.fillRect(242, 0, 3, 256);

  // Dashed center divider
  g.fillStyle = '#f1f5f9';
  for (let y = 8; y < 256; y += 48) {
    g.fillRect(126, y, 4, 26);
  }

  // Subtle side lane dashed guides
  g.fillStyle = 'rgba(241, 245, 249, 0.55)';
  for (let y = 16; y < 256; y += 64) {
    g.fillRect(69, y, 2, 22);
    g.fillRect(185, y, 2, 22);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = safeAniso(maxAnisotropy);
  return tex;
}

export function createLobbyFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.scale(2, 2);

  // Neutral stone marble base so theme lobbyFloor tint renders cleanly in both dark and light themes
  g.fillStyle = '#c2ccd8';
  g.fillRect(0, 0, 256, 256);

  // Subtle monolithic stone sheen variation (zero harsh grid/moire lines at shallow angles)
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const shade = 194 + ((x + y) % 2) * 8;
      g.fillStyle = `rgb(${shade}, ${shade + 5}, ${shade + 11})`;
      g.fillRect(x * 64, y * 64, 64, 64);
    }
  }

  // Ultra-subtle architectural tile hairline
  g.strokeStyle = 'rgba(255,255,255,0.08)';
  g.lineWidth = 1;
  for (let i = 0; i <= 256; i += 64) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, 256);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i);
    g.lineTo(256, i);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = safeAniso(maxAnisotropy);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

export function createCurtainWallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;

  g.fillStyle = '#131926';
  g.fillRect(0, 0, 256, 256);

  const cols = 8;
  const rows = 12;
  const cw = 256 / cols;
  const rh = 256 / rows;

  for (let r = 0; r < rows; r++) {
    for (let cl = 0; cl < cols; cl++) {
      const lit = Math.sin(r * 13.7 + cl * 7.3) > 0.28;
      if (lit) {
        const warm = (r + cl) % 3 === 0;
        g.fillStyle = warm ? 'rgba(255, 226, 178, 0.72)' : 'rgba(170, 212, 255, 0.65)';
      } else {
        g.fillStyle = 'rgba(30, 44, 68, 0.85)';
      }
      g.fillRect(cl * cw + 2.5, r * rh + 2, cw - 5, rh - 4);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = safeAniso(maxAnisotropy);
  return tex;
}

export function createSignageTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  bgHex: string,
  textHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 192;
  const g = c.getContext('2d')!;

  g.fillStyle = bgHex;
  g.fillRect(0, 0, 768, 192);

  // Symmetric architectural double border
  g.strokeStyle = accentHex;
  g.lineWidth = 4.5;
  g.strokeRect(10.5, 10.5, 747, 171);

  // Symmetric left & right accent pillars
  g.fillStyle = accentHex;
  g.fillRect(30, 40, 8, 112);
  g.fillRect(730, 40, 8, 112);

  g.textAlign = 'center';
  g.textBaseline = 'middle';

  if (subtitle) {
    g.fillStyle = textHex;
    g.font = '700 64px Outfit, sans-serif';
    g.fillText(title, 384, 80);

    g.fillStyle = accentHex;
    g.font = '600 22px "JetBrains Mono", monospace';
    g.fillText(subtitle, 384, 134);
  } else {
    g.fillStyle = textHex;
    g.font = '700 72px Outfit, sans-serif';
    g.fillText(title, 384, 96);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = safeAniso(maxAnisotropy);
  return tex;
}

export function createInteriorWallTextTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  accent2Hex: string,
  bgHex: string,
  textHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const g = c.getContext('2d')!;

  g.fillStyle = bgHex;
  g.fillRect(0, 0, 1024, 256);

  // Subtle architectural grid ribs
  g.strokeStyle = 'rgba(255,255,255,0.04)';
  g.lineWidth = 1.5;
  for (let x = 64; x < 1024; x += 64) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 256);
    g.stroke();
  }

  // Symmetric top/bottom technical accent lines
  g.fillStyle = accentHex;
  g.fillRect(96, 22, 832, 3);
  g.fillStyle = accent2Hex;
  g.fillRect(186, 230, 652, 3);

  // Symmetric crystalline diamond markers flanking the title
  const drawDiamond = (cx: number, cy: number, r: number, color: string) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(cx, cy - r);
    g.lineTo(cx + r, cy);
    g.lineTo(cx, cy + r);
    g.lineTo(cx - r, cy);
    g.closePath();
    g.fill();
  };
  drawDiamond(74, 128, 10, accentHex);
  drawDiamond(950, 128, 10, accentHex);

  g.textAlign = 'center';
  g.textBaseline = 'middle';

  // Primary Title: LABAGASY1AHDEV
  g.fillStyle = textHex;
  g.font = '700 64px Outfit, sans-serif';
  g.fillText(title, 512, 102);

  // Subtitle: Laboratory Winter Technology
  g.fillStyle = accent2Hex;
  g.font = '600 27px "Plus Jakarta Sans", sans-serif';
  g.fillText(subtitle, 512, 170);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = safeAniso(maxAnisotropy);
  return tex;
}

export function createPortalLabelTexture(
  label: string,
  caption: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 192;
  const g = c.getContext('2d')!;

  g.fillStyle = '#0c1220';
  g.fillRect(0, 0, 384, 192);

  g.strokeStyle = accentHex;
  g.lineWidth = 4;
  g.strokeRect(8, 8, 368, 176);

  g.fillStyle = '#ffffff';
  g.font = '700 46px Outfit, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 192, 79);

  g.fillStyle = accentHex;
  g.font = '600 18px "JetBrains Mono", monospace';
  g.fillText(caption, 192, 132);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = safeAniso(maxAnisotropy);
  return tex;
}

function wrapCanvasText(
  g: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (g.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines) {
    let last = lines[maxLines - 1];
    const joinedWords = lines.join(' ');
    if (joinedWords.length < text.trim().length) {
      while (last.length > 3 && g.measureText(`${last}...`).width > maxWidth) {
        last = last.slice(0, -1);
      }
      lines[maxLines - 1] = `${last}...`;
    }
  }
  return lines;
}

export function createToolCardTexture(
  tool: ToolItem,
  accentHex: string,
  accent2Hex: string,
  maxAnisotropy: number,
  cardIndex?: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const g = c.getContext('2d')!;

  // High-contrast deep background for crisp readable white typography
  const bg = g.createLinearGradient(0, 0, 512, 320);
  bg.addColorStop(0, '#040914');
  bg.addColorStop(1, '#081326');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 320);

  // Crisp high-contrast border
  g.strokeStyle = accentHex;
  g.globalAlpha = 0.82;
  g.lineWidth = 3;
  g.strokeRect(5.5, 5.5, 501, 309);
  g.globalAlpha = 1;

  // Header strip
  g.fillStyle = 'rgba(255,255,255,0.09)';
  g.fillRect(7, 7, 498, 45);

  // Window dots
  g.fillStyle = accentHex;
  g.beginPath();
  g.arc(25, 29, 5.5, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = accent2Hex;
  g.beginPath();
  g.arc(43, 29, 5.5, 0, Math.PI * 2);
  g.fill();

  // Category label
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.fillStyle = '#ffffff';
  g.font = '700 15px "JetBrains Mono", monospace';
  g.fillText(tool.cat.toUpperCase(), 62, 29, 346);

  // Card index badge
  if (typeof cardIndex === 'number') {
    g.textAlign = 'right';
    g.fillStyle = accent2Hex;
    g.font = '700 15px "JetBrains Mono", monospace';
    g.fillText(`#${String(cardIndex + 1).padStart(2, '0')}`, 488, 29);
  }

  // Tool Name (pure white high contrast)
  g.textAlign = 'left';
  g.fillStyle = '#ffffff';
  let titleSize = 31;
  g.font = `700 ${titleSize}px Outfit, sans-serif`;
  while (titleSize > 20 && g.measureText(tool.name).width > 464) {
    titleSize -= 1.5;
    g.font = `700 ${titleSize}px Outfit, sans-serif`;
  }
  g.fillText(tool.name, 24, 83, 464);

  // Accent divider rule
  g.fillStyle = accentHex;
  g.fillRect(24, 108, 108, 3.5);
  g.fillStyle = 'rgba(255,255,255,0.2)';
  g.fillRect(138, 109, 350, 1.5);

  // Specific description (2 lines crisp white)
  g.fillStyle = '#f8fafc';
  g.font = '500 16px "Plus Jakarta Sans", sans-serif';
  const descLines = wrapCanvasText(g, tool.d, 464, 2);
  descLines.forEach((line, idx) => {
    g.fillText(line, 24, 137 + idx * 23);
  });

  // Specific Feature callout box
  g.fillStyle = 'rgba(255,255,255,0.08)';
  g.fillRect(24, 184, 464, 65);
  g.fillStyle = accent2Hex;
  g.fillRect(24, 184, 4, 65);

  const f1 = tool.f[0] ? `• ${tool.f[0]}` : '';
  const f2 = tool.f[1] ? `• ${tool.f[1]}` : '';
  g.fillStyle = accent2Hex;
  g.font = '700 12px "JetBrains Mono", monospace';
  g.fillText('FITUR SPESIFIK:', 37, 200);

  g.fillStyle = '#ffffff';
  g.font = '600 13.5px "Plus Jakarta Sans", sans-serif';
  if (f1) g.fillText(f1, 37, 221, 440);
  if (f2) g.fillText(f2, 37, 239, 440);

  // Bottom metadata bar (symmetric 45px height matching top header strip)
  g.fillStyle = 'rgba(255,255,255,0.09)';
  g.fillRect(7, 268, 498, 45);

  g.fillStyle = accentHex;
  g.font = '700 14.5px "JetBrains Mono", monospace';
  g.fillText(`${tool.st.toUpperCase()} · ${tool.plat}`, 24, 291, 320);

  g.textAlign = 'right';
  g.fillStyle = '#ffffff';
  g.font = '700 14px "JetBrains Mono", monospace';
  g.fillText('DETAIL →', 488, 291);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = safeAniso(maxAnisotropy);
  return tex;
}

export function createParkingSignTexture(
  accentHex: string,
  sideLabel: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 480;
  const g = c.getContext('2d')!;

  // Highway / Architectural Parking Blue plate
  const bg = g.createLinearGradient(0, 0, 0, 480);
  bg.addColorStop(0, '#0c2d6b');
  bg.addColorStop(1, '#081e4a');
  g.fillStyle = bg;
  g.fillRect(0, 0, 384, 480);

  // Outer crisp reflective border
  g.strokeStyle = '#f8fafc';
  g.lineWidth = 10;
  g.strokeRect(15, 15, 354, 450);

  // Inner P emblem frame
  g.fillStyle = '#1554b5';
  g.fillRect(80, 42, 224, 202);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 6;
  g.strokeRect(80, 42, 224, 202);

  // Large iconic 'P'
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '800 164px Outfit, sans-serif';
  g.fillText('P', 192, 148);

  // PARKING headline
  g.fillStyle = '#ffffff';
  g.font = '800 56px Outfit, sans-serif';
  g.fillText('PARKING', 192, 304);

  // Accent divider
  g.fillStyle = accentHex;
  g.fillRect(66, 342, 252, 5);

  // Sub-label
  g.fillStyle = '#e2e8f0';
  g.font = '600 21px "JetBrains Mono", monospace';
  g.fillText(sideLabel, 192, 378);

  g.fillStyle = '#93c5fd';
  g.font = '600 18px "JetBrains Mono", monospace';
  g.fillText('10 BAY · VISITOR ZONE', 192, 418);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = safeAniso(maxAnisotropy);
  return tex;
}

export function createCarShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 192;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(48, 96, 8, 48, 96, 88);
  grad.addColorStop(0, 'rgba(0,0,0,0.72)');
  grad.addColorStop(0.65, 'rgba(0,0,0,0.34)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 96, 192);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLampPoolTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(48, 48, 2, 48, 48, 46);
  grad.addColorStop(0, 'rgba(255,250,235,0.42)');
  grad.addColorStop(0.45, 'rgba(235,245,255,0.16)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 96, 96);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createNpcFaceTexture(
  opts: {
    gender: 'male' | 'female';
    variant: 'security' | 'staff' | 'engineer' | 'author' | 'operator' | 'guest';
    skinHex: string;
  },
  maxAnisotropy = 8
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.scale(2, 2);

  // Clean skin background
  g.fillStyle = opts.skinHex;
  g.fillRect(0, 0, 128, 128);

  // Warm subtle cheek blush
  g.fillStyle = opts.gender === 'female' ? 'rgba(244, 114, 182, 0.28)' : 'rgba(248, 113, 113, 0.14)';
  g.beginPath();
  g.ellipse(30, 74, 10, 6, 0, 0, Math.PI * 2);
  g.ellipse(98, 74, 10, 6, 0, 0, Math.PI * 2);
  g.fill();

  // Eyebrows (expressive confident/friendly Roblox style)
  g.strokeStyle = '#1e1b18';
  g.lineWidth = opts.variant === 'author' ? 4.5 : 4;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(31, 41);
  g.quadraticCurveTo(41, opts.variant === 'author' ? 35 : 37, 51, 41);
  g.moveTo(77, 41);
  g.quadraticCurveTo(87, opts.variant === 'author' ? 35 : 37, 97, 41);
  g.stroke();

  // Crisp Roblox eyes + bright white specular highlights
  const drawEye = (cx: number, cy: number) => {
    g.fillStyle = '#0f172a';
    g.beginPath();
    g.ellipse(cx, cy, 6.2, opts.gender === 'female' ? 8.2 : 7.4, 0, 0, Math.PI * 2);
    g.fill();

    if (opts.gender === 'female') {
      g.strokeStyle = '#0f172a';
      g.lineWidth = 2.4;
      g.beginPath();
      const sign = cx < 64 ? -1 : 1;
      g.moveTo(cx + sign * 5, cy - 5);
      g.lineTo(cx + sign * 9, cy - 8);
      g.stroke();
    }

    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(cx - 2, cy - 2.6, 2.3, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(cx + 1.8, cy + 2.2, 1.1, 0, Math.PI * 2);
    g.fill();
  };
  drawEye(42, 56);
  drawEye(86, 56);

  // Subtle nose bridge line for handsome / sculpted look
  g.strokeStyle = 'rgba(120, 72, 48, 0.36)';
  g.lineWidth = 2.2;
  g.beginPath();
  g.moveTo(64, 58);
  g.lineTo(63, 70);
  g.stroke();

  // Confident smile
  g.strokeStyle = '#1e1b18';
  g.lineWidth = 3.5;
  g.beginPath();
  if (opts.variant === 'author') {
    g.moveTo(46, 86);
    g.quadraticCurveTo(64, 98, 84, 83);
  } else {
    g.moveTo(46, 84);
    g.quadraticCurveTo(64, 99, 82, 84);
  }
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = safeAniso(maxAnisotropy);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

export function createNpcShirtTexture(
  opts: {
    jobLabel: string;
    shirtHex: string;
    trimHex: string;
    badgeBgHex: string;
    subRole?: string;
  },
  maxAnisotropy = 8
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.scale(2, 2);

  // Base uniform shirt fill
  g.fillStyle = opts.shirtHex;
  g.fillRect(0, 0, 256, 256);

  // Subtle vertical lapel / uniform seams
  g.fillStyle = 'rgba(255,255,255,0.08)';
  g.fillRect(0, 0, 256, 18);
  g.fillStyle = 'rgba(0,0,0,0.12)';
  g.fillRect(126, 28, 4, 228);

  // Collar V-neck trim
  g.fillStyle = opts.trimHex;
  g.beginPath();
  g.moveTo(86, 0);
  g.lineTo(128, 42);
  g.lineTo(170, 0);
  g.closePath();
  g.fill();

  // High-contrast shirt chest job label nameplate ("Security", "Staff", "Engineer", "Author", "Operator")
  g.fillStyle = opts.badgeBgHex;
  g.fillRect(18, 72, 220, 92);
  g.strokeStyle = opts.trimHex;
  g.lineWidth = 4;
  g.strokeRect(18, 72, 220, 92);

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#ffffff';
  const label = opts.jobLabel;
  g.font = '800 40px Outfit, sans-serif';
  g.fillText(label, 128, opts.subRole ? 108 : 118, 200);

  if (opts.subRole) {
    g.fillStyle = opts.trimHex === '#3f3f46' ? '#a1a1aa' : opts.trimHex;
    g.font = '700 17px "JetBrains Mono", monospace';
    g.fillText(opts.subRole, 128, 144, 200);
  }

  // Uniform belt stripe at waist (keeps all-black belt for pure black outfits)
  g.fillStyle = opts.shirtHex === '#09090b' ? '#050507' : '#0f172a';
  g.fillRect(0, 224, 256, 32);
  g.fillStyle = opts.trimHex;
  g.fillRect(108, 226, 40, 26);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = safeAniso(maxAnisotropy);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

export function createServerRackTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d')!;

  g.fillStyle = '#090d16';
  g.fillRect(0, 0, 256, 512);

  g.strokeStyle = '#1e293b';
  g.lineWidth = 8;
  g.strokeRect(4, 4, 248, 504);

  // 12 stacked 2U server blades with perforated intake & crisp status LEDs
  for (let i = 0; i < 12; i++) {
    const y = 20 + i * 39;
    g.fillStyle = i % 3 === 0 ? '#111827' : '#0f172a';
    g.fillRect(16, y, 224, 32);
    g.strokeStyle = '#334155';
    g.lineWidth = 1.5;
    g.strokeRect(16, y, 224, 32);

    // Ventilation grill slots
    g.fillStyle = '#020617';
    for (let s = 0; s < 10; s++) {
      g.fillRect(26 + s * 14, y + 8, 9, 16);
    }

    // Activity LEDs
    g.fillStyle = i % 2 === 0 ? '#22d3ee' : '#10b981';
    g.beginPath();
    g.arc(192, y + 16, 3.6, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = i % 4 === 0 ? '#38bdf8' : '#34d399';
    g.beginPath();
    g.arc(208, y + 16, 3.2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#475569';
    g.fillRect(220, y + 11, 12, 10);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = safeAniso(maxAniso);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

export function createElectricPanelTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d')!;

  g.fillStyle = '#1e293b';
  g.fillRect(0, 0, 256, 512);

  g.strokeStyle = '#475569';
  g.lineWidth = 8;
  g.strokeRect(4, 4, 248, 504);

  // Header safety warning stripe
  g.fillStyle = '#f59e0b';
  g.fillRect(16, 16, 224, 24);
  g.fillStyle = '#0f172a';
  g.font = '800 13px "JetBrains Mono", monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('HIGH VOLTAGE · 3-PHASE', 128, 28);

  // Top analog/digital Volt & Amp meters
  const meters = ['380V', '42.8A', '50.0Hz'];
  meters.forEach((txt, idx) => {
    const mx = 22 + idx * 72;
    g.fillStyle = '#020617';
    g.fillRect(mx, 54, 66, 52);
    g.strokeStyle = '#38bdf8';
    g.lineWidth = 2;
    g.strokeRect(mx, 54, 66, 52);
    g.fillStyle = '#38bdf8';
    g.font = '700 15px "JetBrains Mono", monospace';
    g.fillText(txt, mx + 33, 80);
  });

  // 3 Indicator lamps (R / S / T phase)
  const phaseColors = ['#ef4444', '#f59e0b', '#10b981'];
  phaseColors.forEach((col, idx) => {
    g.fillStyle = col;
    g.beginPath();
    g.arc(58 + idx * 70, 128, 8, 0, Math.PI * 2);
    g.fill();
  });

  // Lower Switchgear Breaker Grid (2 columns x 5 rows)
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 2; col++) {
      const bx = 24 + col * 108;
      const by = 152 + row * 64;
      g.fillStyle = '#0f172a';
      g.fillRect(bx, by, 98, 52);
      g.strokeStyle = '#334155';
      g.lineWidth = 2;
      g.strokeRect(bx, by, 98, 52);
      // Breaker toggle switch
      g.fillStyle = row === 0 ? '#ef4444' : '#cbd5e1';
      g.fillRect(bx + 14, by + 16, 22, 20);
      g.fillStyle = '#10b981';
      g.fillRect(bx + 68, by + 20, 16, 12);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = safeAniso(maxAniso);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

export function createPcMonitorTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 144;
  const g = c.getContext('2d')!;

  g.fillStyle = '#060c1a';
  g.fillRect(0, 0, 256, 144);

  // Top bar
  g.fillStyle = '#0f172a';
  g.fillRect(0, 0, 256, 20);
  g.fillStyle = '#22d3ee';
  g.fillRect(10, 6, 48, 8);
  g.fillStyle = '#10b981';
  g.beginPath();
  g.arc(240, 10, 4, 0, Math.PI * 2);
  g.fill();

  // Left terminal block + right telemetry graph
  g.fillStyle = '#0b1324';
  g.fillRect(10, 28, 128, 104);
  g.fillRect(146, 28, 100, 104);

  const lineColors = ['#38bdf8', '#34d399', '#a78bfa', '#e2e8f0', '#22d3ee', '#34d399'];
  for (let i = 0; i < 6; i++) {
    g.fillStyle = lineColors[i];
    g.fillRect(18, 38 + i * 15, 36 + ((i * 29) % 72), 6);
  }

  // Telemetry waveform
  g.strokeStyle = '#22d3ee';
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(154, 96);
  g.lineTo(174, 72);
  g.lineTo(194, 88);
  g.lineTo(214, 52);
  g.lineTo(238, 68);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = safeAniso(maxAniso);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

export function createPerforatedMetalTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;

  // Seamless brushed industrial steel base (no rectangular border lines across wall tiles)
  g.fillStyle = '#7c8ba1';
  g.fillRect(0, 0, 256, 256);

  // Crisp 4x4 staggered circular perforations (anti-moire spacing tuned for world-space UVs)
  const stepX = 64;
  const stepY = 64;
  const radius = 15.5;

  g.save();
  g.globalCompositeOperation = 'destination-out';
  for (let row = -1; row <= 4; row++) {
    const py = 32 + row * stepY;
    const xOffset = (Math.abs(row) % 2) * (stepX * 0.5);
    for (let col = -1; col <= 4; col++) {
      const px = 32 + col * stepX + xOffset;
      g.beginPath();
      g.arc(px, py, radius, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();

  // Subtle metallic bevel ring around each perforation
  g.strokeStyle = 'rgba(226, 232, 240, 0.28)';
  g.lineWidth = 2;
  for (let row = -1; row <= 4; row++) {
    const py = 32 + row * stepY;
    const xOffset = (Math.abs(row) % 2) * (stepX * 0.5);
    for (let col = -1; col <= 4; col++) {
      const px = 32 + col * stepX + xOffset;
      g.beginPath();
      g.arc(px, py, radius + 1.2, 0, Math.PI * 2);
      g.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = safeAniso(maxAniso);
  return tex;
}

export function createAcrylicBoardTexture(
  accentHex: string,
  dark: boolean,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d')!;

  // Semi-translucent frosted architectural acrylic body
  const grad = g.createLinearGradient(0, 0, 512, 256);
  if (dark) {
    grad.addColorStop(0, 'rgba(226, 232, 240, 0.24)');
    grad.addColorStop(0.5, 'rgba(148, 163, 184, 0.14)');
    grad.addColorStop(1, 'rgba(226, 232, 240, 0.26)');
  } else {
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    grad.addColorStop(0.5, 'rgba(226, 232, 240, 0.24)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.45)');
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);

  // Subtle etched grid lines on frosted acrylic
  g.strokeStyle = dark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)';
  g.lineWidth = 1;
  for (let x = 32; x < 512; x += 64) {
    g.beginPath();
    g.moveTo(x, 12);
    g.lineTo(x, 244);
    g.stroke();
  }

  // Crisp theme-accent perimeter hairline & corner notches
  g.strokeStyle = accentHex;
  g.lineWidth = 3;
  g.strokeRect(10, 10, 492, 236);

  g.fillStyle = accentHex;
  g.fillRect(22, 22, 42, 4);
  g.fillRect(448, 22, 42, 4);
  g.fillRect(22, 230, 42, 4);
  g.fillRect(448, 230, 42, 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = safeAniso(maxAniso);
  return tex;
}

export function createSmallRoomLabelTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  dark: boolean,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const g = c.getContext('2d')!;

  g.fillStyle = dark ? '#0b1220' : '#0f172a';
  g.fillRect(0, 0, 512, 112);

  g.strokeStyle = accentHex;
  g.lineWidth = 3;
  g.strokeRect(4, 4, 504, 104);

  g.fillStyle = accentHex;
  g.fillRect(14, 16, 6, 80);
  g.fillRect(492, 16, 6, 80);

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#ffffff';
  g.font = '800 32px Outfit, sans-serif';
  g.fillText(title, 256, 40, 448);

  g.fillStyle = accentHex;
  g.font = '700 17px "JetBrains Mono", monospace';
  g.fillText(subtitle, 256, 78, 448);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = safeAniso(maxAniso);
  return tex;
}

export function createCoffeeBarMenuTexture(
  accentHex: string,
  dark: boolean,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 384;
  const g = c.getContext('2d')!;

  const bg = g.createLinearGradient(0, 0, 768, 384);
  bg.addColorStop(0, dark ? '#111827' : '#1c1917');
  bg.addColorStop(1, dark ? '#090d16' : '#292524');
  g.fillStyle = bg;
  g.fillRect(0, 0, 768, 384);

  g.strokeStyle = '#d97706';
  g.lineWidth = 5;
  g.strokeRect(10, 10, 748, 364);
  g.strokeStyle = accentHex;
  g.lineWidth = 2;
  g.strokeRect(20, 20, 728, 344);

  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillStyle = '#fef3c7';
  g.font = '800 34px Outfit, sans-serif';
  g.fillText('GUEST COFFEE BAR', 44, 62);

  g.fillStyle = accentHex;
  g.font = '700 18px "JetBrains Mono", monospace';
  g.fillText('ARTISAN ESPRESSO · PASTRY LOUNGE', 44, 96);

  g.fillStyle = 'rgba(251, 191, 36, 0.35)';
  g.fillRect(44, 120, 680, 2);

  const leftItems: Array<[string, string]> = [
    ['SIGNATURE ESPRESSO', 'DOUBLE SHOT'],
    ['CARAMEL CLOUD LATTE', 'HOT / ICED'],
    ['MATCHA OAT CREAM', 'CEREMONIAL'],
    ['COLD BREW TONIC', 'CITRUS PEEL'],
  ];
  const rightItems: Array<[string, string]> = [
    ['BUTTER CROISSANT', 'FRESH BAKED'],
    ['CHOCOLATE ECLAIR', 'DARK GANACHE'],
    ['BERRY CHEESECAKE', 'HOUSE SLICE'],
    ['AFFOGATO VANILLA', 'GELATO'],
  ];

  leftItems.forEach(([name, tag], idx) => {
    const y = 160 + idx * 50;
    g.fillStyle = '#f8fafc';
    g.font = '700 20px Outfit, sans-serif';
    g.fillText(name, 44, y);
    g.fillStyle = '#fbbf24';
    g.font = '600 14px "JetBrains Mono", monospace';
    g.fillText(tag, 44, y + 20);
  });

  rightItems.forEach(([name, tag], idx) => {
    const y = 160 + idx * 50;
    g.fillStyle = '#f8fafc';
    g.font = '700 20px Outfit, sans-serif';
    g.fillText(name, 412, y);
    g.fillStyle = accentHex;
    g.font = '600 14px "JetBrains Mono", monospace';
    g.fillText(tag, 412, y + 20);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = safeAniso(maxAniso);
  return tex;
}

export function createDataConduitTexture(
  accentHex: string,
  accent2Hex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const g = c.getContext('2d')!;

  g.fillStyle = '#070c17';
  g.fillRect(0, 0, 256, 64);

  // Subtle horizontal fiber tracks
  g.fillStyle = 'rgba(255,255,255,0.08)';
  g.fillRect(0, 14, 256, 4);
  g.fillRect(0, 30, 256, 4);
  g.fillRect(0, 46, 256, 4);

  // Glowing tileable directional data packets (wrap seamlessly across x=0..256)
  const drawPacket = (x: number, y: number, w: number, h: number, color: string) => {
    const grad = g.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.65, color);
    grad.addColorStop(1, '#ffffff');
    g.fillStyle = grad;
    g.fillRect(x, y, w, h);
  };

  drawPacket(12, 12, 58, 8, accentHex);
  drawPacket(140, 12, 74, 8, accent2Hex);
  drawPacket(72, 28, 84, 8, accent2Hex);
  drawPacket(200, 28, 46, 8, accentHex);
  drawPacket(26, 44, 66, 8, accentHex);
  drawPacket(152, 44, 72, 8, accent2Hex);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = safeAniso(maxAnisotropy);
  return tex;
}

export function createPortalEnergyTexture(
  accentHex: string,
  accent2Hex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d')!;

  g.clearRect(0, 0, 128, 256);

  // Repeating upward holographic chevron + energy scanlines
  for (let y = 0; y < 256; y += 32) {
    const band = g.createLinearGradient(0, y, 0, y + 28);
    band.addColorStop(0, 'rgba(255,255,255,0)');
    band.addColorStop(0.5, y % 64 === 0 ? accentHex : accent2Hex);
    band.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = band;
    g.fillRect(10, y + 6, 108, 12);

    g.strokeStyle = '#ffffff';
    g.globalAlpha = 0.55;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(22, y + 24);
    g.lineTo(64, y + 10);
    g.lineTo(106, y + 24);
    g.stroke();
    g.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = safeAniso(maxAnisotropy);
  return tex;
}



