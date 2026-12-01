import type { ToolItem } from '../data/bsdContent';

const A = 'var(--accent)';
const B = 'var(--accent2)';
const F = 'var(--fg)';
const M = 'var(--muted)';
const LN = 'var(--line)';
const SF = 'var(--surface-solid)';
const SC = 'var(--screen)';
const BAR = 'rgba(128,140,165,0.14)';
const TX = '#c9d6e8';
const TG = '#5be49b';
const TC = '#6fd3ff';
const TY = '#ffd36a';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function R(
  x: number,
  y: number,
  w: number,
  h: number,
  f: string,
  rx = 0,
  op = 1
): string {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" style="fill:${f};opacity:${op}"/>`;
}

function RS(
  x: number,
  y: number,
  w: number,
  h: number,
  s: string,
  rx = 0,
  sw = 1.5,
  f = 'none'
): string {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" style="fill:${f};stroke:${s};stroke-width:${sw}"/>`;
}

function L(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  s = LN,
  w = 1,
  op = 1
): string {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" style="stroke:${s};stroke-width:${w};opacity:${op};stroke-linecap:round"/>`;
}

function C(x: number, y: number, r: number, f: string, op = 1): string {
  return `<circle cx="${x}" cy="${y}" r="${r}" style="fill:${f};opacity:${op}"/>`;
}

function T(
  x: number,
  y: number,
  s: number,
  f: string,
  txt: string,
  a = 'start',
  w = 500
): string {
  return `<text x="${x}" y="${y}" text-anchor="${a}" style="font:${w} ${s}px 'JetBrains Mono',ui-monospace,monospace;fill:${f}">${esc(txt)}</text>`;
}

function PA(d: string, s: string, w = 2, f = 'none', op = 1): string {
  return `<path d="${d}" style="fill:${f};stroke:${s};stroke-width:${w};opacity:${op};stroke-linecap:round;stroke-linejoin:round"/>`;
}

function rng(seed: string): () => number {
  let s = 0;
  for (let i = 0; i < seed.length; i++) {
    s = (s * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const KINDS: Record<string, (r: () => number) => string> = {
  build: () => {
    let o = '';
    const st = ['resolve deps', 'compile', 'sign apk', 'package'];
    const w = [150, 150, 150, 96];
    st.forEach((s, i) => {
      const y = 46 + i * 28;
      o +=
        C(22, y + 6, 6, i < 3 ? A : B) +
        T(36, y + 9, 10, F, s) +
        R(156, y, 150, 12, LN, 6, 0.6) +
        R(156, y, w[i], 12, i < 3 ? A : B, 6);
    });
    return (
      o +
      R(108, 162, 104, 22, A, 11) +
      T(160, 177, 9, 'var(--accent-ink)', 'BUILD OK', 'middle', 700)
    );
  },
  tree: () => {
    const rows: [string, number][] = [
      ['app.apk', 0],
      ['AndroidManifest.xml', 1],
      ['classes.dex', 1],
      ['resources.arsc', 1],
      ['res/', 1],
      ['layout/', 2],
      ['META-INF/', 1],
      ['CERT.RSA', 2],
    ];
    let o = R(188, 42, 118, 142, LN, 8, 0.28);
    o +=
      T(200, 62, 8, A, 'MANIFEST', 'start', 700) +
      R(200, 72, 92, 6, M, 3, 0.45) +
      R(200, 84, 72, 6, M, 3, 0.35) +
      R(200, 104, 94, 44, SC, 6) +
      T(247, 130, 9, TG, 'VERIFIED', 'middle', 700) +
      T(247, 168, 8, M, '8 entries', 'middle');
    rows.forEach((p, i) => {
      const y = 52 + i * 17;
      const x = 14 + p[1] * 14;
      o +=
        R(x, y - 8, 8, 8, i === 0 ? A : p[0].slice(-1) === '/' ? B : LN, 2) +
        T(x + 14, y, 9, i === 0 ? A : F, p[0], 'start', i === 0 ? 700 : 500);
    });
    return o;
  },
  design: (r) => {
    let o = '';
    const cols = [A, B, F, M, LN];
    for (let i = 0; i < 5; i++) o += R(14 + i * 62, 42, 44, 34, cols[i], 7);
    o +=
      R(14, 90, 190, 92, LN, 8, 0.35) +
      R(26, 102, 60 + r() * 60, 10, A, 5) +
      R(26, 120, 150, 6, M, 3, 0.6) +
      R(26, 132, 110 + r() * 30, 6, M, 3, 0.6) +
      R(26, 152, 58, 18, B, 9) +
      R(216, 90, 90, 92, SC, 8) +
      T(261, 150, 38, '#ffffff', 'Aa', 'middle', 700) +
      R(226, 160, 70, 4, A, 2);
    return o;
  },
  scan: (r) => {
    let o = '';
    const lb = [
      'eval() terdeteksi',
      'URL eksternal x3',
      'localStorage dipakai',
      'SHA-256 dihitung',
    ];
    const pc = [A, B, LN, LN];
    const sv = ['HIGH', 'WARN', 'INFO', 'INFO'];
    for (let i = 0; i < 4; i++) {
      const y = 46 + i * 35;
      o +=
        RS(14, y, 48, 18, pc[i], 9, 1.5) +
        T(38, y + 13, 8, F, sv[i], 'middle', 700) +
        T(72, y + 13, 10, F, lb[i]) +
        R(72, y + 22, 60 + r() * 170, 4, LN, 2);
    }
    return o;
  },
  hex: (r) => {
    let o = '';
    const hx = '0123456789ABCDEF';
    const hi = [
      [2, 1],
      [3, 1],
      [4, 1],
      [1, 4],
      [2, 4],
      [5, 5],
    ];
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 8; x++) {
        const ishi = hi.some((h) => h[0] === x && h[1] === y);
        if (ishi) o += R(11 + x * 24, 44 + y * 20 - 9, 22, 14, A, 3, 0.3);
        o += T(
          14 + x * 24,
          44 + y * 20,
          9,
          ishi ? F : M,
          hx[(r() * 16) | 0] + hx[(r() * 16) | 0],
          'start',
          ishi ? 700 : 500
        );
      }
      o += T(
        214,
        44 + y * 20,
        9,
        M,
        `M Z .${String.fromCharCode(65 + ((r() * 26) | 0))}.${String.fromCharCode(97 + ((r() * 26) | 0))}x`
      );
    }
    return o;
  },
  checklist: () => {
    let o = '';
    const lb = [
      'Header keamanan',
      'Token di env',
      'Izin file 640',
      'Update paket',
      '2FA aktif',
    ];
    for (let i = 0; i < 5; i++) {
      const y = 44 + i * 26;
      o +=
        (i < 4
          ? R(14, y, 16, 16, A, 4) +
            PA(`M18 ${y + 8} l3 3 l6 -7`, 'var(--accent-ink)', 2)
          : RS(14, y, 16, 16, M, 4, 1.5)) + T(40, y + 12, 10, F, lb[i]);
    }
    return o + R(14, 178, 292, 6, LN, 3) + R(14, 178, 232, 6, B, 3);
  },
  chart: (r) => {
    let o = L(14, 176, 306, 176, M, 1) + L(14, 44, 14, 176, M, 1);
    const pts: string[] = [];
    for (let i = 0; i < 13; i++) {
      const h = 24 + r() * 92;
      o += R(22 + i * 22, 176 - h, 14, h, i > 9 ? B : A, 3, 0.85);
      pts.push(`${29 + i * 22},${176 - h - 12 - r() * 10}`);
    }
    return (
      o +
      `<polyline points="${pts.join(' ')}" style="fill:none;stroke:${F};stroke-width:1.8;opacity:.8;stroke-linejoin:round"/>` +
      T(20, 52, 8, M, 'error/jam')
    );
  },
  sheet: (r) => {
    let o = R(14, 36, 292, 14, LN, 3, 0.5) + T(20, 46, 8, M, '=SUM(B2:B6)');
    const col = 'ABCDEF';
    for (let c = 0; c < 6; c++) {
      o +=
        R(14 + c * 48.6, 54, 48, 18, A, 0, 0.9) +
        T(38 + c * 48.6, 66, 9, 'var(--accent-ink)', col[c], 'middle', 700);
    }
    for (let y = 0; y < 5; y++) {
      for (let c = 0; c < 6; c++) {
        o += RS(14 + c * 48.6, 72 + y * 20, 48, 20, LN, 0, 1);
        if (c > 0 && r() > 0.3)
          o += T(58 + c * 48.6, 86 + y * 20, 9, F, String((r() * 900 + 10) | 0), 'end');
      }
    }
    return o + R(14 + 2 * 48.6, 72 + 2 * 20, 48, 20, B, 0, 0.35);
  },
  chat: () => {
    let o = C(26, 48, 10, A) + T(44, 52, 9, F, 'OSINT Bot  online', 'start', 700);
    o +=
      R(150, 64, 156, 24, A, 10, 0.95) +
      T(228, 80, 9, 'var(--accent-ink)', '/whois example.com', 'middle', 600);
    o +=
      R(14, 98, 230, 84, LN, 10, 0.6) +
      T(24, 116, 9, F, 'Registrar : contoh') +
      T(24, 132, 9, F, 'Dibuat    : 2019-03-02') +
      T(24, 148, 9, A, 'SSL       : valid 62 hari', 'start', 700) +
      T(24, 164, 9, F, 'Status    : aktif');
    return o;
  },
  prompt: () => {
    return (
      R(14, 38, 292, 30, LN, 8, 0.55) +
      T(24, 57, 9, M, 'Tugas: ringkas laporan') +
      R(14, 78, 292, 104, SC, 8) +
      T(24, 98, 9, TC, 'Kamu adalah analis data.') +
      T(24, 114, 9, TX, 'Ringkas {dokumen} jadi 5 poin') +
      T(24, 130, 9, TX, 'dengan angka kunci.') +
      T(24, 150, 9, TY, 'Variabel: {dokumen}') +
      R(24, 160, 60, 14, A, 7) +
      T(54, 170, 8, 'var(--accent-ink)', 'SALIN', 'middle', 700)
    );
  },
  whois: () => {
    return (
      R(14, 36, 292, 150, SC, 8) +
      T(24, 56, 9, TG, '$ whois example.com') +
      T(24, 74, 9, TX, 'Domain Name : EXAMPLE.COM') +
      T(24, 90, 9, TX, 'Registrar   : contoh') +
      T(24, 106, 9, TX, 'Expires     : 2027-03-02') +
      T(24, 126, 9, TG, '$ ssl example.com') +
      T(24, 144, 9, TC, 'Issuer  : contoh CA') +
      T(24, 160, 9, TY, 'Sisa    : 62 hari') +
      T(24, 176, 9, TX, 'Status  : valid')
    );
  },
  cards: () => {
    let o = '';
    const nm = ['Python', 'Linux', 'Git', 'Excel'];
    for (let i = 0; i < 4; i++) {
      const x = 14 + (i % 2) * 152;
      const y = 42 + (i >> 1) * 74;
      o +=
        R(x, y, 140, 64, LN, 10, 0.45) +
        C(x + 22, y + 22, 10, i % 2 ? B : A) +
        T(x + 40, y + 26, 10, F, nm[i], 'start', 700) +
        R(x + 12, y + 42, 114, 5, M, 3, 0.5) +
        R(x + 12, y + 52, 74, 5, M, 3, 0.35);
    }
    return o;
  },
  iot: () => {
    let o =
      RS(14, 62, 118, 84, A, 8, 2.4) +
      R(47, 84, 52, 40, SC, 4) +
      T(73, 108, 9, TC, 'ESP32', 'middle', 700);
    for (let i = 0; i < 9; i++) {
      o += R(22 + i * 12, 54, 6, 9, M, 1) + R(22 + i * 12, 145, 6, 9, M, 1);
    }
    o +=
      L(132, 104, 196, 86, M, 2) +
      L(132, 112, 196, 134, M, 2) +
      C(212, 80, 16, B) +
      T(212, 84, 8, 'var(--accent-ink)', 'DHT', 'middle', 700) +
      T(164, 76, 8, M, 'MQTT') +
      R(196, 120, 110, 52, LN, 8, 0.55) +
      R(208, 148, 10, 16, A, 2) +
      R(226, 140, 10, 24, A, 2) +
      R(244, 152, 10, 12, B, 2) +
      R(262, 134, 10, 30, A, 2) +
      R(280, 144, 10, 20, B, 2) +
      T(14, 176, 8, M, '3V3  GPIO  GND');
    return o;
  },
  cloud: () => {
    let o = '';
    for (let i = 0; i < 3; i++) {
      const y = 78 + i * 34;
      o += R(24, y, 70, 26, SC, 5) + C(36, y + 13, 3.5, i === 1 ? B : A) + R(48, y + 10, 36, 4, M, 2, 0.6);
    }
    o +=
      PA(
        'M118 74 a16 16 0 0 1 30 -8 a20 20 0 0 1 38 10 a13 13 0 0 1 -4 26 h-58 a14 14 0 0 1 -6 -28 z',
        A,
        2.4
      ) +
      L(94, 104, 130, 96, M, 1.6) +
      L(94, 138, 150, 100, M, 1.6) +
      R(160, 118, 146, 58, SC, 8) +
      T(170, 136, 8, TG, '$ docker compose up') +
      T(170, 150, 8, TX, 'nginx : running') +
      T(170, 164, 8, TC, 'ssl   : valid 62 hari');
    return o;
  },
  ai: (r) => {
    let o = '';
    const xs = [34, 88, 142];
    const ns = [3, 4, 2];
    const P: [number, number][][] = [];
    for (let i = 0; i < 3; i++) {
      P[i] = [];
      for (let j = 0; j < ns[i]; j++) {
        P[i].push([xs[i], 112 + (j - (ns[i] - 1) / 2) * 34]);
      }
    }
    for (let i = 0; i < 2; i++) {
      P[i].forEach((a) => P[i + 1].forEach((b) => (o += L(a[0], a[1], b[0], b[1], M, 1, 0.35))));
    }
    P.forEach((l, li) => l.forEach((p) => (o += C(p[0], p[1], 9, li === 1 ? B : A))));
    o += R(176, 44, 130, 126, LN, 8, 0.4) + T(186, 62, 8, M, 'akurasi per epoch');
    for (let k = 0; k < 7; k++) {
      const h = 22 + k * 10 + r() * 10;
      o += R(186 + k * 17, 162 - h, 11, h, k > 4 ? A : B, 3, 0.85);
    }
    return (
      o +
      T(34, 182, 8, M, 'input', 'middle') +
      T(88, 182, 8, M, 'hidden', 'middle') +
      T(142, 182, 8, M, 'output', 'middle')
    );
  },
  game: () => {
    let o =
      R(28, 84, 128, 66, SC, 30) +
      R(52, 106, 28, 8, TX, 3) +
      R(62, 96, 8, 28, TX, 3) +
      C(120, 100, 6, A) +
      C(136, 112, 6, B) +
      C(104, 112, 6, TY) +
      C(120, 124, 6, TG);
    const nm = ['hd_textures', 'new_map', 'ui_dark', 'beta_patch'];
    o +=
      T(92, 172, 8, M, 'PC · PS · Ponsel', 'middle') +
      R(176, 40, 130, 134, LN, 8, 0.45) +
      T(186, 58, 8, M, 'mod list');
    for (let i = 0; i < 4; i++) {
      const y = 66 + i * 26;
      o +=
        (i < 3
          ? R(186, y, 14, 14, A, 4) +
            PA(`M189 ${y + 7} l3 3 l5 -6`, 'var(--accent-ink)', 2)
          : RS(186, y, 14, 14, M, 4, 1.5)) + T(208, y + 11, 9, F, nm[i]);
    }
    return o;
  },
  others: () => {
    let o = '';
    const nm = ['Kalkulator', 'Konverter', 'Generator', 'Cheatsheet', 'Template', 'Utilitas'];
    for (let i = 0; i < 6; i++) {
      const x = 14 + (i % 3) * 100;
      const y = 40 + ((i / 3) | 0) * 66;
      o +=
        R(x, y, 92, 58, LN, 10, 0.45) +
        C(x + 17, y + 19, 8, i % 2 ? B : A) +
        T(x + 30, y + 23, 8, F, nm[i], 'start', 700) +
        R(x + 10, y + 36, 72, 5, M, 3, 0.5) +
        R(x + 10, y + 45, 46, 5, M, 3, 0.35);
    }
    return o + T(160, 184, 9, M, '+ terus bertambah', 'middle');
  },
  calc: () => {
    let o =
      R(14, 38, 52, 16, A, 8) +
      T(40, 50, 8, 'var(--accent-ink)', 'Listrik', 'middle', 700) +
      R(72, 38, 58, 16, LN, 8, 0.7) +
      T(101, 50, 8, F, 'Elektronik', 'middle') +
      R(136, 38, 52, 16, LN, 8, 0.7) +
      T(162, 50, 8, F, 'Sipil', 'middle');
    o +=
      PA('M54 160 A58 58 0 0 1 170 160', LN, 12) +
      PA('M54 160 A58 58 0 0 1 150 112', A, 12) +
      L(112, 160, 150, 118, F, 3) +
      C(112, 160, 6, F) +
      T(112, 182, 14, F, '12.4 A', 'middle', 700);
    const lb = ['Tegangan', 'Daya', 'Faktor'];
    const w = [70, 52, 60];
    for (let i = 0; i < 3; i++) {
      const y = 78 + i * 34;
      o +=
        T(204, y, 8, M, lb[i]) +
        R(204, y + 6, 98, 6, LN, 3) +
        R(204, y + 6, w[i], 6, A, 3) +
        C(204 + w[i], y + 9, 6, B);
    }
    return o;
  },
  cad: () => {
    let o = '';
    for (let i = 0; i < 15; i++) o += L(14 + i * 20, 36, 14 + i * 20, 190, M, 1, 0.12);
    for (let i = 0; i < 9; i++) o += L(14, 40 + i * 17, 306, 40 + i * 17, M, 1, 0.12);
    o +=
      RS(64, 76, 150, 92, A, 2, 2.4) +
      RS(150, 98, 48, 48, B, 24, 2) +
      `<circle cx="106" cy="122" r="16" style="fill:none;stroke:${B};stroke-width:2"/>` +
      L(64, 62, 214, 62, M, 1.2) +
      L(64, 56, 64, 68, M, 1.2) +
      L(214, 56, 214, 68, M, 1.2) +
      T(139, 58, 9, F, '1200', 'middle') +
      L(230, 76, 230, 168, M, 1.2) +
      L(224, 76, 236, 76, M, 1.2) +
      L(224, 168, 236, 168, M, 1.2) +
      T(248, 126, 9, F, '750', 'middle');
    return o;
  },
  code: (r) => {
    let o = '';
    const cols = [A, B, F, M];
    for (let i = 0; i < 10; i++) {
      const y = 46 + i * 14;
      o += T(18, y + 7, 8, M, String(i + 1), 'end');
      let x = 28 + ((r() * 3) | 0) * 14;
      const n = 2 + ((r() * 3) | 0);
      for (let k = 0; k < n; k++) {
        const w = 14 + r() * 46;
        o += R(x, y, w, 7, cols[(r() * 4) | 0], 3, 0.85);
        x += w + 6;
      }
    }
    return o;
  },
  asm: () => {
    let o = R(14, 36, 292, 150, SC, 8);
    const ins = [
      'push ebp',
      'mov ebp, esp',
      'sub esp, 0x20',
      'call sub_4010A0',
      'test eax, eax',
      'jz 0x40102E',
      'mov [ebp-4], eax',
      'leave',
      'ret',
    ];
    for (let i = 0; i < 9; i++) {
      const y = 54 + i * 15;
      if (i === 4) o += R(18, y - 10, 284, 14, A, 3, 0.3);
      o +=
        T(24, y, 9, TC, `0x4010${(i * 3).toString(16).toUpperCase().padStart(2, '0')}`) +
        T(96, y, 9, i === 3 ? TY : TX, ins[i]);
    }
    return o;
  },
  timeline: (r) => {
    let o =
      R(14, 38, 122, 62, SC, 6) +
      PA('M66 58 L88 69 L66 80 Z', '#ffffff', 1, '#ffffff') +
      L(150, 50, 306, 50, LN, 6) +
      L(150, 50, 232, 50, A, 6) +
      L(150, 68, 306, 68, LN, 4) +
      L(150, 68, 274, 68, M, 4, 0.6) +
      L(150, 86, 306, 86, LN, 4);
    for (let i = 0; i < 20; i++) {
      o += L(14 + i * 15.3, 112, 14 + i * 15.3, i % 5 ? 118 : 122, M, 1, 0.7);
    }
    const tr: [number, string][] = [
      [120, A],
      [140, B],
      [160, M],
    ];
    tr.forEach((q, j) => {
      let x = 14;
      while (x < 250) {
        const w = 26 + r() * 46;
        o += R(x, q[0], w, 16, q[1], 4, j === 2 ? 0.45 : 0.85);
        x += w + 6;
      }
    });
    return (
      o +
      L(176, 104, 176, 186, '#ff4d6d', 2) +
      PA('M170 102 L182 102 L176 110 Z', '#ff4d6d', 1, '#ff4d6d')
    );
  },
  flow: () => {
    const nd = (x: number, y: number, w: number, tx: string, hot: boolean) =>
      R(x, y, w, 34, hot ? A : LN, 9, hot ? 0.95 : 0.6) +
      T(x + w / 2, y + 21, 10, hot ? 'var(--accent-ink)' : F, tx, 'middle', 700);
    return (
      nd(14, 60, 86, 'Jadwal', false) +
      nd(118, 60, 84, 'Scan', true) +
      nd(220, 60, 86, 'Laporan', false) +
      nd(118, 128, 84, 'Notif', false) +
      L(100, 77, 118, 77, M, 2) +
      L(202, 77, 220, 77, M, 2) +
      L(160, 94, 160, 128, M, 2) +
      PA('M114 73 L119 77 L114 81', M, 2) +
      PA('M216 73 L221 77 L216 81', M, 2) +
      PA('M156 122 L160 128 L164 122', M, 2) +
      C(24, 160, 5, B) +
      T(36, 164, 9, M, 'tiap 06:00')
    );
  },
  net: () => {
    let o = '';
    const cx = 160;
    const cy = 112;
    const lb = ['.12', '.20', '.31', '.44', '.57', '.63'];
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const x = cx + Math.cos(a) * 100;
      const y = cy + Math.sin(a) * 58;
      o += L(cx, cy, x, y, LN, 1.6);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const x = cx + Math.cos(a) * 100;
      const y = cy + Math.sin(a) * 58;
      o +=
        C(x, y, 10, i % 3 ? LN : B) +
        T(x, y + 22, 8, M, lb[i], 'middle');
    }
    return (
      o +
      C(cx, cy, 17, A) +
      T(cx, cy + 3, 8, 'var(--accent-ink)', 'GW', 'middle', 700) +
      T(14, 52, 9, M, '192.168.1.0/24')
    );
  },
};

const svgPreviewCache = new Map<string, string>();

export function renderToolPreviewSvg(tool: ToolItem): string {
  const cached = svgPreviewCache.get(tool.id);
  if (cached) return cached;
  const r = rng(tool.id);
  const body = (KINDS[tool.kind] || KINDS.cards)(r);
  const svg =
    `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Preview ${esc(tool.name)}" xmlns="http://www.w3.org/2000/svg">` +
    R(0, 0, 320, 200, SF, 0) +
    R(0, 0, 320, 26, BAR, 0) +
    L(0, 26.5, 320, 26.5, LN, 1, 0.7) +
    C(16, 13, 3.5, A) +
    C(28, 13, 3.5, B) +
    C(40, 13, 3.5, LN) +
    T(52, 16, 9, M, tool.id) +
    T(306, 16, 8, A, tool.cat.toUpperCase(), 'end', 700) +
    body +
    `</svg>`;
  svgPreviewCache.set(tool.id, svg);
  return svg;
}
