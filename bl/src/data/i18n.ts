import {
  ASYA_TIPS,
  CONTACTS,
  DEV_TIMELINE,
  HERO_IDENTITY,
  RULES,
  SECURITY_CHECKLIST,
  TOOLS,
  USAGE_STEPS,
  type ContactItem,
  type DevMilestone,
  type RuleItem,
  type ToolItem,
  type UsageStep,
} from './bsdContent';

export type AppLang = 'id' | 'en' | 'zh';
export type LangPreference = 'auto' | AppLang;

export type NpcRoleId =
  | 'outdoor-security'
  | 'main-staff'
  | 'tools-staff'
  | 'project-engineer'
  | 'more-author'
  | 'operator-f1'
  | 'operator-m1'
  | 'operator-f2'
  | 'operator-m2'
  | 'guest-left'
  | 'guest-right'
  | 'staff-dev-1'
  | 'staff-dev-2'
  | 'staff-dev-3'
  | 'staff-dev-4'
  | 'staff-dev-5'
  | 'staff-more-1'
  | 'staff-more-2'
  | 'staff-more-3'
  | 'coffee-barista';

export interface NpcSpecCopy {
  jobLabel: string;
  zoneTag: string;
  personaTag: string;
  greeting: string;
  actionLabel: string;
}

export function detectBrowserLang(): AppLang {
  if (typeof navigator === 'undefined') return 'id';
  const candidates =
    Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language || ''];
  for (const raw of candidates) {
    const code = String(raw || '').toLowerCase();
    if (code.startsWith('zh')) return 'zh';
    if (code.startsWith('id') || code.startsWith('ms')) return 'id';
    if (code.startsWith('en')) return 'en';
  }
  return 'en';
}

export function resolveAppLang(pref: LangPreference): AppLang {
  return pref === 'auto' ? detectBrowserLang() : pref;
}

export interface UiCopy {
  langShort: string;
  langName: string;
  autoLabel: string;
  nav: {
    main: string;
    tools: string;
    projects: string;
    more: string;
    exit: string;
    backAria: string;
    mobileNavAria: string;
    exitBuilding: string;
    language: string;
  };
  topBar: {
    resetCamera: string;
    showPanel: string;
    hideCard: string;
    inspect3d: string;
    soundOn: string;
    soundOff: string;
    perf: string;
    perfMonitor: string;
    theme: string;
    soundOnToast: string;
    soundOffToast: string;
  };
  app: {
    sceneLoading: string;
    restoreArrival: string;
    restoreZonePrefix: string;
    ramSafeGuardActive: string;
  };
  arrival: {
    stats: string;
    hide: string;
    welcome: string;
    loading3d: string;
    enterJourney: string;
    controlsHint: string;
  };
  pinGate: {
    badge: string;
    title: string;
    closeAria: string;
    securityInfoTitle: string;
    securityInfoDesc: string;
    askSecurityBtn: string;
    errMsg: string;
    okMsg: string;
    idleMsg: string;
    clear: string;
    backspaceAria: string;
  };
  perfHud: {
    title: string;
    moveUp: string;
    moveDown: string;
    compactMode: string;
    expandMode: string;
    closeAria: string;
    frameUnit: string;
    drawCalls: string;
    triangles: string;
    renderer: string;
    resolutionLabel: string;
    ramGuardNote: string;
    syncLabel: string;
    signalFast: string;
    signalModerate: string;
    signalConstrained: string;
    fovLabel: string;
    modalThrottled: string;
    presets: Record<'low' | 'medium' | 'high' | 'ultra', { label: string; hint: string; toast: string }>;
  };
  themeDrawer: {
    title: string;
    subtitle: string;
    closeAria: string;
    randomize: string;
    themeToast: string;
  };
  toolsZone: {
    wingTag: string;
    heading: string;
    subheading: string;
    searchPlaceholder: string;
    searchAria: string;
    clearSearchAria: string;
    allCategory: string;
    showingPrefix: string;
    ofWord: string;
    toolUnit: string;
    emptyMsg: string;
    resetFilter: string;
    replacePhoto: string;
    ownPhoto: string;
    resetPhotoAria: string;
    specificFeatures: string;
    detailBtn: string;
    followNpcBtn: string;
    followSelectLabel: string;
    followingLabel: string;
    followCloseAria: string;
    followToast: string;
  };
  toolDetail: {
    share: string;
    closeAria: string;
    replacePhoto: string;
    uploadPhoto: string;
    reset: string;
    openAsArticle: string;
    toolIndexOf: string;
    specificFeatures: string;
    howToUse: string;
    securityNote: string;
    prev: string;
    next: string;
    copiedLink: string;
  };
  projectsZone: {
    wingTag: string;
    heading: string;
    subheading: string;
    featuredBadge: string;
    featuredDesc: string;
    openAsya: string;
    mascotGuide: string;
    nextTip: string;
    timelineHeading: string;
    view25Tools: string;
  };
  moreZone: {
    wingTag: string;
    heading: string;
    tabs: {
      overview: string;
      blog: string;
      docs: string;
      rules: string;
      security: string;
      contact: string;
      testimonials: string;
    };
    overviewCards: Array<{
      id: 'blog' | 'docs' | 'rules' | 'security' | 'contact' | 'testimonials';
      title: string;
      desc: string;
    }>;
    backToArticles: string;
    copyUrl: string;
    slugPrefix: string;
    catalogTitle: string;
    catalogDesc: string;
    searchPlaceholder: string;
    readArticle: string;
    shareAria: string;
    docsHeading: string;
    docsSubheading: string;
    installGuideTitle: string;
    installGuideSub: string;
    osRuntimeLabel: string;
    allInOneLabel: string;
    copyAllBtn: string;
    copyCmdBtn: string;
    copiedCmdBtn: string;
    searchDocsPlaceholder: string;
    reverseLegalNote: string;
    aboutPrefix: string;
    rulesHeading: string;
    rulesSubheading: string;
    habitScore: string;
    ofWord: string;
    secDone: string;
    secZero: string;
    secRemainingPrefix: string;
    secRemainingSuffix: string;
    secHeading: string;
    secSubheading: string;
    contactHeading: string;
    contactSubheading: string;
    copyLink: string;
    copiedToast: string;
    testiHeading: string;
    testiSubheading: string;
    play: string;
    pause: string;
    writeImpression: string;
    namePlaceholder: string;
    msgPlaceholder: string;
    send: string;
    localNotice: string;
    deleteMine: string;
  };
  swipe: {
    ariaLabel: string;
    prevAria: string;
    nextAria: string;
    swipeLabel: string;
  };
  asya: {
    enterMsg: string;
    enterAction: string;
    otherCmd: string;
    closeNotifAria: string;
    hideMascotAria: string;
    mascotAria: string;
    commands: Array<{
      command: string;
      message: string;
      actionLabel: string;
      actionType: 'tools' | 'theme' | 'security' | 'blog' | 'asyaai' | 'projects';
    }>;
  };
  toasts: {
    photoAdded: string;
    photoReset: string;
    storageFull: string;
    writeMsgFirst: string;
    testiSaved: string;
    noMsgYet: string;
    testiCleared: string;
    loadImgFailed: string;
  };
  npcs: Record<NpcRoleId, NpcSpecCopy>;
  floorPlan: {
    buttonLabel: string;
    title: string;
    floor1: string;
    floor2: string;
    onStairs: string;
    outdoor: string;
    youLabel: string;
    stairsLabel: string;
    stairHoleLabel: string;
    nearestStairPrefix: string;
    tapHint: string;
    closeAria: string;
    syncAutoLabel: string;
  };
  tour: {
    startBtn: string;
    activeTag: string;
    pauseBtn: string;
    resumeBtn: string;
    prevBtn: string;
    nextBtn: string;
    stopBtn: string;
    stepOf: string;
    startedToast: string;
    stoppedToast: string;
  };
  followModes: {
    autoScene: string;
    manualScene: string;
    nextNpcShort: string;
    resetViewShort: string;
    movePadAria: string;
    moveToggleBtn: string;
    moveUp: string;
    moveDown: string;
    moveLeft: string;
    moveRight: string;
    climbUp: string;
    climbDown: string;
  };
}

const ID_COPY: UiCopy = {
  langShort: 'ID',
  langName: 'Indonesia',
  autoLabel: 'Auto',
  nav: {
    main: 'MAIN',
    tools: 'TOOLS',
    projects: 'PROJECTS',
    more: 'MORE',
    exit: 'EXIT',
    backAria: 'Kembali ke lingkungan sebelumnya',
    mobileNavAria: 'Menu Navigasi Mobile',
    exitBuilding: 'Keluar Gedung',
    language: 'Bahasa',
  },
  topBar: {
    resetCamera: 'Reset Kamera',
    showPanel: 'Show Panel',
    hideCard: 'Hide Card',
    inspect3d: 'Inspect 3D',
    soundOn: 'Suara Aktif',
    soundOff: 'Senyap',
    perf: 'Perf',
    perfMonitor: 'Monitor FPS',
    theme: 'Tema',
    soundOnToast: 'Efek suara aktif',
    soundOffToast: 'Efek suara dimatikan',
  },
  app: {
    sceneLoading: 'Menyiapkan arsitektur 3D BSDblog...',
    restoreArrival: 'Tampilkan Panel Jalanan',
    restoreZonePrefix: 'Tampilkan Panel',
    ramSafeGuardActive: 'Mode aman RAM 3/4 GB aktif',
  },
  arrival: {
    stats: '25 Tools · 17 Kategori · 7 Tema',
    hide: 'Hide',
    welcome:
      'Selamat datang di kawasan digital BAGASY1AHblog. Susuri jalan menuju gedung utama untuk menjelajahi 25 tools, proyek, artikel, dan panduan keamanan.',
    loading3d: 'Memuat lingkungan 3D',
    enterJourney: 'ENTER JOURNEY',
    controlsHint: 'Geser 360°, gulir/cubit zoom, atau tombol WASD',
  },
  pinGate: {
    badge: 'ACCESS CONTROL',
    title: 'PIN Masuk Gedung',
    closeAria: 'Tutup panel PIN',
    securityInfoTitle: 'Info PIN di Petugas Security',
    securityInfoDesc: 'PIN tidak ditampilkan di panel ini. Tanyakan ke NPC Security di samping pintu masuk utama.',
    askSecurityBtn: 'Tanya Security',
    errMsg: 'PIN salah. Silakan tanya petugas Security di depan pintu.',
    okMsg: 'PIN benar — membuka pintu lobi...',
    idleMsg: 'Masukkan 4 digit PIN melalui tombol di bawah atau keyboard.',
    clear: 'Clear',
    backspaceAria: 'Hapus digit terakhir',
  },
  perfHud: {
    title: 'PERF HUD',
    moveUp: 'Pindahkan ke kanan atas',
    moveDown: 'Pindahkan ke kiri bawah',
    compactMode: 'Mode ringkas',
    expandMode: 'Perluas Performance HUD',
    closeAria: 'Tutup Performance HUD',
    frameUnit: 'ms/frame',
    drawCalls: 'Draw Calls',
    triangles: 'Triangles',
    renderer: 'Renderer',
    resolutionLabel: 'Resolusi & Grafis',
    ramGuardNote: 'RAM <= 4 GB terdeteksi: pixel buffer dibatasi aman agar bebas lag & crash.',
    syncLabel: 'Sync Device & Sinyal',
    signalFast: 'Lancar',
    signalModerate: 'Sedang',
    signalConstrained: 'Hemat/Lambat',
    fovLabel: 'Kamera FOV',
    modalThrottled: 'Hemat Daya · Modal aktif (20 FPS)',
    presets: {
      low: { label: 'Low', hint: '0.75x DPR · Hemat daya · Tanpa bayangan', toast: 'Low (Performa)' },
      medium: { label: 'Med', hint: '1.0x DPR · Bayangan statis · Target 60 FPS', toast: 'Medium (Seimbang)' },
      high: { label: 'High', hint: 'Native DPR (maks 2x) · Efek penuh', toast: 'High (Tajam)' },
      ultra: { label: 'Max Ultra', hint: 'Supersampling 2x–3x DPR · Kualitas maksimal', toast: 'Max Ultra (Maksimal)' },
    },
  },
  themeDrawer: {
    title: 'Pilih tema',
    subtitle: 'Tujuh tema, satu aktif pada satu waktu. Mengubah pencahayaan 3D, gedung, lobi, dan UI.',
    closeAria: 'Tutup panel tema',
    randomize: 'Acak tema',
    themeToast: 'Tema',
  },
  toolsZone: {
    wingTag: 'WEST WING · GALERI 3D',
    heading: '25 tools, 17 kategori',
    subheading:
      'Pilih kategori atau ketik nama/fitur tool. Tekan Detail untuk melihat preview, semua fitur spesifik, cara pakai, dan catatan keamanan.',
    searchPlaceholder: 'Cari tool atau fitur spesifik...',
    searchAria: 'Cari tool',
    clearSearchAria: 'Hapus pencarian',
    allCategory: 'Semua',
    showingPrefix: 'Menampilkan',
    ofWord: 'dari',
    toolUnit: 'tool',
    emptyMsg: 'Tidak ada tool yang cocok. Coba kata kunci lain atau pilih Semua.',
    resetFilter: 'Reset filter',
    replacePhoto: 'Ganti Foto',
    ownPhoto: 'Foto Sendiri',
    resetPhotoAria: 'Kembalikan ke preview default',
    specificFeatures: 'Fitur Spesifik',
    detailBtn: 'Detail Lengkap & Cara Pakai',
    followNpcBtn: '+ Follow NPC',
    followSelectLabel: 'AutoScene · Ikuti Gerak NPC',
    followingLabel: 'Mengikuti',
    followCloseAria: 'Tutup Follow NPC',
    followToast: 'Mode AutoScene Follow NPC aktif',
  },
  toolDetail: {
    share: 'Bagikan',
    closeAria: 'Tutup detail',
    replacePhoto: 'Ganti Foto Sendiri',
    uploadPhoto: 'Upload Foto Sendiri',
    reset: 'Reset',
    openAsArticle: 'Buka sebagai Artikel di Blog',
    toolIndexOf: 'dari',
    specificFeatures: 'Fitur Spesifik',
    howToUse: 'Cara Pakai Spesifik',
    securityNote: 'Catatan Keamanan:',
    prev: 'Sebelumnya',
    next: 'Berikutnya',
    copiedLink: 'Tautan disalin',
  },
  projectsZone: {
    wingTag: 'EAST WING · PAVILION PROYEK',
    heading: 'Proyek & Pengembangan',
    subheading: 'Status pekerjaan di blog ini, proyek AsyaAI, dan rencana berikutnya.',
    featuredBadge: 'Proyek Utama',
    featuredDesc: 'Proyek AsyaAI tersedia di situs resminya. Buka untuk berinteraksi langsung dengan AI.',
    openAsya: 'Buka AsyaAI',
    mascotGuide: 'AsyaAI Maskot Guide',
    nextTip: 'Tips berikutnya',
    timelineHeading: 'Linimasa Pengembangan',
    view25Tools: 'Lihat 25 Tools',
  },
  moreZone: {
    wingTag: 'NORTH ROTUNDA · KNOWLEDGE ATRIUM',
    heading: 'Eksplorasi BSDblog',
    tabs: {
      overview: 'Overview',
      blog: 'Blog',
      docs: 'Documentation',
      rules: 'About & Rules',
      security: 'Security',
      contact: 'Contact',
      testimonials: 'Testimonials',
    },
    overviewCards: [
      {
        id: 'blog',
        title: 'Blog & Artikel',
        desc: 'Jelajahi seluruh 25 artikel dokumentasi tools lengkap dengan slug, kategori, preview, dan tautan berbagi.',
      },
      {
        id: 'docs',
        title: 'Documentation (Penggunaan)',
        desc: 'Empat langkah cara memakai semua tools, dari memilih hingga mengekspor hasil.',
      },
      {
        id: 'rules',
        title: 'About & Rules (Peraturan)',
        desc: 'Identitas BAGASY1AHblog, lisensi (C) BSD, serta enam aturan etika dan privasi.',
      },
      {
        id: 'security',
        title: 'Security (Keamanan)',
        desc: 'Checklist interaktif 6 kebiasaan keamanan akun, bot, dan lingkungan uji.',
      },
      {
        id: 'contact',
        title: 'Contact (Kontak)',
        desc: 'Tautan resmi ke halaman Author (sy1ah.pages.dev) dan Proyek AsyaAI.',
      },
      {
        id: 'testimonials',
        title: 'Testimonials (Testimoni)',
        desc: 'Teks berjalan berisi 10 contoh komentar dan formulir pesan lokal browser.',
      },
    ],
    backToArticles: 'Kembali ke Daftar Artikel',
    copyUrl: 'Salin URL Artikel',
    slugPrefix: 'Slug:',
    catalogTitle: 'Katalog Artikel & Panduan Tools',
    catalogDesc:
      'Setiap entri menjaga judul, deskripsi, fitur spesifik, slug, kategori, preview SVG, dan catatan asli dari BAGASY1AHblog.',
    searchPlaceholder: 'Cari artikel atau slug...',
    readArticle: 'Baca Artikel',
    shareAria: 'Bagikan tautan',
    docsHeading: 'Cara memakai tools',
    docsSubheading: 'Empat langkah yang sama untuk semua tool, dari memilih sampai menyimpan hasil.',
    installGuideTitle: 'Panduan Instalasi Cepat All-in-One (Copy / Paste)',
    installGuideSub:
      'Toolchain Build & Integrasi, Database, Server, Git/SSH/HTTPS, Library, PY/JS/PHP/C/.NET/C++/Java, Reverse APK/EXE, dan TUI untuk semua OS Runtime.',
    osRuntimeLabel: 'Pilih OS Runtime',
    allInOneLabel: 'Skrip Bootstrap All-in-One',
    copyAllBtn: 'Salin Semua Skrip OS',
    copyCmdBtn: 'Salin',
    copiedCmdBtn: 'Tersalin',
    searchDocsPlaceholder: 'Cari stack (mis. apk, docker, dotnet, ssh, tmux, python)...',
    reverseLegalNote:
      'Catatan Lab Resmi: Gunakan utilitas reverse engineering & inspeksi APK/EXE hanya pada biner milik sendiri, open-source, atau program bug bounty berizin.',
    aboutPrefix: 'TENTANG',
    rulesHeading: 'Peraturan penggunaan',
    rulesSubheading:
      'Semua tool dibuat untuk belajar, bekerja, dan melindungi sistem. Aturan ini berlaku untuk setiap pengguna.',
    habitScore: 'Skor kebiasaan',
    ofWord: 'dari',
    secDone: 'Semua kebiasaan keamanan sudah diterapkan. Lakukan pengecekan secara berkala.',
    secZero: 'Centang daftar untuk memantau progresmu. Pilihan tersimpan lokal di browser ini.',
    secRemainingPrefix: 'Tersisa',
    secRemainingSuffix: 'kebiasaan keamanan lagi untuk dilengkapi.',
    secHeading: 'Checklist Keamanan',
    secSubheading: 'Daftar kebiasaan yang menjaga akunmu, botmu, dan komputermu. Centang yang sudah kamu terapkan.',
    contactHeading: 'Kontak',
    contactSubheading:
      'Untuk laporan bug, saran tool baru, atau pertanyaan penggunaan. Tombol di bawah membuka halaman author di tab baru.',
    copyLink: 'Salin link',
    copiedToast: 'Disalin',
    testiHeading: 'Testimoni',
    testiSubheading:
      'Teks testimoni berjalan. Sepuluh komentar awal adalah contoh tampilan, bukan ulasan pengguna nyata.',
    play: 'Putar',
    pause: 'Jeda',
    writeImpression: 'Tulis kesanmu',
    namePlaceholder: 'Nama',
    msgPlaceholder: 'Tulis kesanmu, tampil di teks berjalan',
    send: 'Kirim',
    localNotice:
      'Bukan live: pesanmu hanya tampil di browser ini dan tidak dikirim ke server atau ke pengunjung lain.',
    deleteMine: 'Hapus pesanku',
  },
  swipe: {
    ariaLabel: 'Navigasi geser antar tampilan Main, Tools, dan Projects',
    prevAria: 'Geser ke tampilan sebelumnya',
    nextAria: 'Geser ke tampilan berikutnya',
    swipeLabel: 'Swipe',
  },
  asya: {
    enterMsg: 'Aku AsyaAI! Tekan Enter Journey untuk masuk ke gedung utama BSDblog.',
    enterAction: 'Masuk Gedung',
    otherCmd: 'Perintah lain',
    closeNotifAria: 'Tutup notifikasi AsyaAI',
    hideMascotAria: 'Sembunyikan maskot AsyaAI',
    mascotAria: 'Maskot AsyaAI. Ketuk untuk tips cepat, atau seret untuk memindahkan posisi.',
    commands: [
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
    ],
  },
  toasts: {
    photoAdded: 'Foto tool berhasil ditambahkan',
    photoReset: 'Foto kembali ke preview default',
    storageFull: 'Penyimpanan browser penuh. Hapus foto tool lain terlebih dahulu.',
    writeMsgFirst: 'Tulis pesanmu dulu ya',
    testiSaved: 'Tampil di teks berjalan (tersimpan lokal di browser ini).',
    noMsgYet: 'Belum ada pesanmu',
    testiCleared: 'Pesanmu dihapus',
    loadImgFailed: 'Gagal memuat foto.',
  },
  npcs: {
    'outdoor-security': {
      jobLabel: 'Security',
      zoneTag: 'OUTDOOR · GERBANG UTAMA',
      personaTag: 'Petugas Keamanan',
      greeting: 'Selamat datang di BSDblog HQ! Siapkan PIN 8888 di panel Enter Journey untuk masuk lewat pintu kaca otomatis.',
      actionLabel: 'Masukkan PIN (8888)',
    },
    'main-staff': {
      jobLabel: 'Staff',
      zoneTag: 'MAIN LOBBY · RESEPSIONIS',
      personaTag: 'Female Staff',
      greeting: 'Hai! Saya Staff resepsionis Main Lobby. Dari sini kamu bisa mengunjungi 25 Tools, Projects AsyaAI, atau Knowledge Atrium.',
      actionLabel: 'Jelajahi 25 Tools',
    },
    'tools-staff': {
      jobLabel: 'Staff',
      zoneTag: 'TOOLS WING · GALERI 3D',
      personaTag: 'Teknisi Galeri Tools',
      greeting: 'Halo! Semua 25 kartu tool 3D menghadap ke arahmu saat diklik. Kamu juga bisa unggah foto sendiri di setiap kartu.',
      actionLabel: 'Lihat Katalog Tools',
    },
    'project-engineer': {
      jobLabel: 'Engineer',
      zoneTag: 'PROJECTS WING · EAST LAB',
      personaTag: 'Lead Engineer (White Helmet)',
      greeting: 'Salam teknik! Saya Lead Engineer bertopi putih yang mengawal arsitektur 3D, AsyaAI, serta rutin briefing bergantian 1-on-1 dengan Operator Server & Elektrikal.',
      actionLabel: 'Buka Proyek',
    },
    'more-author': {
      jobLabel: 'Author',
      zoneTag: 'MORE · NORTH ROTUNDA',
      personaTag: 'Author (BAGASY1AH · All-Black Suit)',
      greeting: 'Terima kasih sudah berkunjung! Saya Author BAGASY1AHblog. Cek dokumentasi, aturan penggunaan, dan checklist keamanan di Rotunda ini.',
      actionLabel: 'Buka Artikel & Docs',
    },
    'operator-m1': {
      jobLabel: 'Operator',
      zoneTag: 'INFRA BAY · 4-UNIT SERVER RACK',
      personaTag: 'Male Operator 1 (Server Ops)',
      greeting: 'Halo! Saya Operator Server kluster 4 unit menyatu. Setiap 5 detik saya bergantian duduk memantau PC lalu berdiri mengecek unit Rack Server serta briefing dengan Lead Engineer.',
      actionLabel: 'Cek Keamanan Lab',
    },
    'operator-m2': {
      jobLabel: 'Operator',
      zoneTag: 'INFRA BAY · 4-UNIT ELECTRIC RACK',
      personaTag: 'Male Operator 2 (Electrical Ops)',
      greeting: 'Salam! Saya Operator Panel Listrik 4 unit menyatu. Saya bergantian 5 detik bekerja di PC, mengecek unit panel, dan diskusi bergiliran dengan Lead Engineer.',
      actionLabel: 'Buka Proyek Lab',
    },
    'operator-f1': {
      jobLabel: 'Operator',
      zoneTag: 'NORTH-WEST · TOOL DEV WORKSPACE',
      personaTag: 'Female Operator (Tool Developer)',
      greeting: 'Hai! Saya Operator area kerja riset & pengembangan tools. 8 unit PC, meja kerja, dan kursi roda ergonomis di sini siap dipakai eksplorasi.',
      actionLabel: 'Lihat 25 Tools',
    },
    'operator-f2': {
      jobLabel: 'Operator',
      zoneTag: 'SOUTH-EAST · LOUNGE & OPS DESK',
      personaTag: 'Female Operator (Lounge & Support)',
      greeting: 'Selamat datang di area santai dan meja kerja partisi kayu! Silakan berkeliling lobi dan nikmati suasana 3D BSDblog.',
      actionLabel: 'Ke Lobi Utama',
    },
    'guest-left': {
      jobLabel: 'Guest',
      zoneTag: 'SOFA BARAT DAYA · TAMU MERAH',
      personaTag: 'Tamu Kiri (Baju Merah · Sofa SW)',
      greeting: 'Halo! Saya tamu berbaju merah yang menunggu duduk di Sofa Barat Daya lalu berjalan berinteraksi 1-on-1 dengan Resepsionis.',
      actionLabel: 'Lihat Area Tools',
    },
    'guest-right': {
      jobLabel: 'Guest',
      zoneTag: 'SOFA TENGGARA · TAMU PINK',
      personaTag: 'Tamu Kanan (Baju Pink · Sofa SE)',
      greeting: 'Hai! Saya tamu berbaju pink di Sofa Tenggara. Saat giliran kosong, saya berinteraksi bergantian dengan Female Operator maupun Resepsionis.',
      actionLabel: 'Ke Lobi Utama',
    },
    'staff-dev-1': {
      jobLabel: 'Staff',
      zoneTag: 'TOOLDEV ROOM · PC #1',
      personaTag: 'Staff ToolDev (PC #1)',
      greeting: 'Halo! Saya Staff riset di ruang ToolDev yang fokus memelihara build tool & modul utilitas di PC ini.',
      actionLabel: 'Lihat 25 Tools',
    },
    'staff-dev-2': {
      jobLabel: 'Staff',
      zoneTag: 'TOOLDEV ROOM · PC #2',
      personaTag: 'Staff ToolDev (PC #2)',
      greeting: 'Hai! Saya sedang memantau pengujian performa tool dan otomasi skrip dari meja ToolDev.',
      actionLabel: 'Lihat 25 Tools',
    },
    'staff-dev-3': {
      jobLabel: 'Staff',
      zoneTag: 'TOOLDEV ROOM · PC #3',
      personaTag: 'Staff ToolDev (PC #3)',
      greeting: 'Salam! Saya mengelola dokumentasi teknis dan pipeline rilis di stasiun PC ToolDev.',
      actionLabel: 'Lihat 25 Tools',
    },
    'staff-dev-4': {
      jobLabel: 'Staff',
      zoneTag: 'TOOLDEV ROOM · PC #5',
      personaTag: 'Staff ToolDev (PC #5)',
      greeting: 'Halo! Saya bertugas meninjau kualitas UI dan responsivitas modul ToolDev di stasiun ini.',
      actionLabel: 'Lihat 25 Tools',
    },
    'staff-dev-5': {
      jobLabel: 'Staff',
      zoneTag: 'TOOLDEV ROOM · PC #6',
      personaTag: 'Staff ToolDev (PC #6)',
      greeting: 'Hai! Saya menangani audit keamanan utilitas lokal dari meja kerja ToolDev.',
      actionLabel: 'Lihat 25 Tools',
    },
    'staff-more-1': {
      jobLabel: 'Staff',
      zoneTag: 'MORE ROOM · PC #1',
      personaTag: 'Staff Editorial (More #1)',
      greeting: 'Halo! Saya Staff editorial ruang More yang merapikan arsip artikel dan blog dokumentasi.',
      actionLabel: 'Buka Artikel & Docs',
    },
    'staff-more-2': {
      jobLabel: 'Staff',
      zoneTag: 'MORE ROOM · PC #3',
      personaTag: 'Staff Keamanan (More #3)',
      greeting: 'Salam! Saya Staff ruang More yang memverifikasi checklist keamanan dan panduan pengguna.',
      actionLabel: 'Cek Keamanan Lab',
    },
    'staff-more-3': {
      jobLabel: 'Staff',
      zoneTag: 'MORE ROOM · PC #4',
      personaTag: 'Staff Publikasi (More #4)',
      greeting: 'Hai! Saya membantu Author menyusun publikasi, catatan rilis, dan halaman kontak di ruang More.',
      actionLabel: 'Buka Artikel & Docs',
    },
    'coffee-barista': {
      jobLabel: 'Staff',
      zoneTag: 'GUEST COFFEE BAR · SE LOUNGE',
      personaTag: 'Staff Barista',
      greeting: 'Selamat datang di Coffee Bar BSDblog! Mau pesan espresso, latte, atau ngobrol santai bareng Author?',
      actionLabel: 'Kembali ke Lobi Utama',
    },
  },
  floorPlan: {
    buttonLabel: 'Denah',
    title: 'Denah Lantai & Lokasi 3D',
    floor1: 'Lantai 1',
    floor2: 'Lantai 2',
    onStairs: 'Di Tangga L',
    outdoor: 'Area Luar',
    youLabel: 'Lokasi & Arah Pandang',
    stairsLabel: 'Tangga L',
    stairHoleLabel: 'Lubang Tangga L',
    nearestStairPrefix: 'Tangga terdekat',
    tapHint: 'Klik zona atau ruangan pada denah untuk pindah kamera 3D',
    closeAria: 'Tutup denah lantai',
    syncAutoLabel: 'Ikut Lantai',
  },
  tour: {
    startBtn: 'Tur Gedung',
    activeTag: 'GUIDED TOUR',
    pauseBtn: 'Jeda',
    resumeBtn: 'Lanjut',
    prevBtn: 'Sebelumnya',
    nextBtn: 'Berikutnya',
    stopBtn: 'Tutup Tur',
    stepOf: 'dari',
    startedToast: 'Guided Auto-Tour gedung dimulai',
    stoppedToast: 'Guided Auto-Tour selesai',
  },
  followModes: {
    autoScene: 'AutoScene',
    manualScene: 'Manual',
    nextNpcShort: 'NPC',
    resetViewShort: 'Reset',
    movePadAria: 'Kontrol Gerak Halus 3D',
    moveToggleBtn: 'Gerak',
    moveUp: 'Maju',
    moveDown: 'Mundur',
    moveLeft: 'Geser Kiri',
    moveRight: 'Geser Kanan',
    climbUp: 'Naik',
    climbDown: 'Turun',
  },
};

const EN_COPY: UiCopy = {
  langShort: 'EN',
  langName: 'English',
  autoLabel: 'Auto',
  nav: {
    main: 'MAIN',
    tools: 'TOOLS',
    projects: 'PROJECTS',
    more: 'MORE',
    exit: 'EXIT',
    backAria: 'Go back to previous view',
    mobileNavAria: 'Mobile Navigation Menu',
    exitBuilding: 'Exit Building',
    language: 'Language',
  },
  topBar: {
    resetCamera: 'Reset Camera',
    showPanel: 'Show Panel',
    hideCard: 'Hide Card',
    inspect3d: 'Inspect 3D',
    soundOn: 'Sound On',
    soundOff: 'Muted',
    perf: 'Perf',
    perfMonitor: 'FPS Monitor',
    theme: 'Theme',
    soundOnToast: 'Sound effects enabled',
    soundOffToast: 'Sound effects muted',
  },
  app: {
    sceneLoading: 'Preparing BSDblog 3D architecture...',
    restoreArrival: 'Show Street Panel',
    restoreZonePrefix: 'Show Panel',
    ramSafeGuardActive: '3/4 GB RAM Safe Guard active',
  },
  arrival: {
    stats: '25 Tools · 17 Categories · 7 Themes',
    hide: 'Hide',
    welcome:
      'Welcome to the BAGASY1AHblog digital district. Follow the boulevard into the main building to explore 25 tools, projects, articles, and security guides.',
    loading3d: 'Loading 3D environment',
    enterJourney: 'ENTER JOURNEY',
    controlsHint: 'Drag 360°, scroll/pinch to zoom, or press WASD',
  },
  pinGate: {
    badge: 'ACCESS CONTROL',
    title: 'Building Entry PIN',
    closeAria: 'Close PIN modal',
    securityInfoTitle: 'Get PIN from Security Officer',
    securityInfoDesc: 'For security, the entry PIN is hidden here. Ask the Security NPC beside the front entrance door.',
    askSecurityBtn: 'Ask Security',
    errMsg: 'Incorrect PIN. Please ask the Security NPC outside the entrance.',
    okMsg: 'Valid PIN — opening main lobby doors...',
    idleMsg: 'Enter the 4-digit PIN using the keypad or keyboard.',
    clear: 'Clear',
    backspaceAria: 'Delete last digit',
  },
  perfHud: {
    title: 'PERF HUD',
    moveUp: 'Move to top-right',
    moveDown: 'Move to bottom-left',
    compactMode: 'Compact mode',
    expandMode: 'Expand Performance HUD',
    closeAria: 'Close Performance HUD',
    frameUnit: 'ms/frame',
    drawCalls: 'Draw Calls',
    triangles: 'Triangles',
    renderer: 'Renderer',
    resolutionLabel: 'Graphics & Resolution',
    ramGuardNote: 'RAM <= 4 GB detected: pixel buffer is safely capped to prevent lag & crashes.',
    syncLabel: 'Device & Signal Sync',
    signalFast: 'Fast',
    signalModerate: 'Moderate',
    signalConstrained: 'Save/Slow',
    fovLabel: 'Camera FOV',
    modalThrottled: 'Eco Throttle · Modal open (20 FPS)',
    presets: {
      low: { label: 'Low', hint: '0.75x DPR · Power saver · No shadows', toast: 'Low (Performance)' },
      medium: { label: 'Med', hint: '1.0x DPR · Static shadows · Target 60 FPS', toast: 'Medium (Balanced)' },
      high: { label: 'High', hint: 'Native DPR (max 2x) · Full effects', toast: 'High (Sharp)' },
      ultra: { label: 'Max Ultra', hint: 'Supersampling 2x–3x DPR · Maximum quality', toast: 'Max Ultra (Maximum)' },
    },
  },
  themeDrawer: {
    title: 'Choose theme',
    subtitle: 'Seven themes, one active at a time. Updates 3D lighting, building, lobby, and UI.',
    closeAria: 'Close theme panel',
    randomize: 'Random theme',
    themeToast: 'Theme',
  },
  toolsZone: {
    wingTag: 'WEST WING · 3D GALLERY',
    heading: '25 tools, 17 categories',
    subheading:
      'Pick a category or search by tool name/feature. Tap Details to view previews, all features, how-to steps, and security notes.',
    searchPlaceholder: 'Search tools or specific features...',
    searchAria: 'Search tools',
    clearSearchAria: 'Clear search',
    allCategory: 'All',
    showingPrefix: 'Showing',
    ofWord: 'of',
    toolUnit: 'tools',
    emptyMsg: 'No matching tools found. Try another keyword or choose All.',
    resetFilter: 'Reset filters',
    replacePhoto: 'Replace Photo',
    ownPhoto: 'Own Photo',
    resetPhotoAria: 'Restore default preview',
    specificFeatures: 'Specific Features',
    detailBtn: 'Full Details & Usage',
    followNpcBtn: '+ Follow NPC',
    followSelectLabel: 'AutoScene · Follow NPC',
    followingLabel: 'Following',
    followCloseAria: 'Close Follow NPC',
    followToast: 'AutoScene Follow NPC enabled',
  },
  toolDetail: {
    share: 'Share',
    closeAria: 'Close details',
    replacePhoto: 'Replace Custom Photo',
    uploadPhoto: 'Upload Custom Photo',
    reset: 'Reset',
    openAsArticle: 'Open as Blog Article',
    toolIndexOf: 'of',
    specificFeatures: 'Specific Features',
    howToUse: 'How to Use',
    securityNote: 'Security Note:',
    prev: 'Previous',
    next: 'Next',
    copiedLink: 'Link copied',
  },
  projectsZone: {
    wingTag: 'EAST WING · PROJECT PAVILION',
    heading: 'Projects & Development',
    subheading: 'Current roadmap for BSDblog, the AsyaAI project, and upcoming milestones.',
    featuredBadge: 'Featured Project',
    featuredDesc: 'AsyaAI is live on its official site. Open it to chat directly with the AI.',
    openAsya: 'Open AsyaAI',
    mascotGuide: 'AsyaAI Mascot Guide',
    nextTip: 'Next tip',
    timelineHeading: 'Development Timeline',
    view25Tools: 'View 25 Tools',
  },
  moreZone: {
    wingTag: 'NORTH ROTUNDA · KNOWLEDGE ATRIUM',
    heading: 'Explore BSDblog',
    tabs: {
      overview: 'Overview',
      blog: 'Blog',
      docs: 'Documentation',
      rules: 'About & Rules',
      security: 'Security',
      contact: 'Contact',
      testimonials: 'Testimonials',
    },
    overviewCards: [
      {
        id: 'blog',
        title: 'Blog & Articles',
        desc: 'Browse all 25 tool documentation articles complete with slugs, categories, previews, and share links.',
      },
      {
        id: 'docs',
        title: 'Documentation (Usage)',
        desc: 'Four consistent steps for using every tool, from selecting to exporting results.',
      },
      {
        id: 'rules',
        title: 'About & Rules',
        desc: 'BAGASY1AHblog identity, (C) BSD license, and six ethical & privacy guidelines.',
      },
      {
        id: 'security',
        title: 'Security Checklist',
        desc: 'Interactive checklist of 6 security habits for accounts, bots, and isolated testing.',
      },
      {
        id: 'contact',
        title: 'Contact',
        desc: 'Official links to the Author page (sy1ah.pages.dev) and the AsyaAI project.',
      },
      {
        id: 'testimonials',
        title: 'Testimonials',
        desc: 'Scrolling marquee of 10 sample comments plus a browser-local guestbook form.',
      },
    ],
    backToArticles: 'Back to Articles',
    copyUrl: 'Copy Article URL',
    slugPrefix: 'Slug:',
    catalogTitle: 'Article & Tool Guide Catalog',
    catalogDesc:
      'Every entry preserves the original title, description, specific features, slug, category, SVG preview, and notes from BAGASY1AHblog.',
    searchPlaceholder: 'Search article or slug...',
    readArticle: 'Read Article',
    shareAria: 'Share article link',
    docsHeading: 'How to use tools',
    docsSubheading: 'Four unified steps across all tools, from selection to saving reports.',
    installGuideTitle: 'All-in-One Quick Install Guide (Copy / Paste)',
    installGuideSub:
      'Build Toolchains & Integration, Databases, Servers, Git/SSH/HTTPS, Libraries, PY/JS/PHP/C/.NET/C++/Java, Reverse APK/EXE, and TUI across all OS Runtimes.',
    osRuntimeLabel: 'Choose OS Runtime',
    allInOneLabel: 'All-in-One Bootstrap Script',
    copyAllBtn: 'Copy Full OS Script',
    copyCmdBtn: 'Copy',
    copiedCmdBtn: 'Copied',
    searchDocsPlaceholder: 'Filter stacks (e.g. apk, docker, dotnet, ssh, tmux, python)...',
    reverseLegalNote:
      'Authorized Lab Note: Use APK/EXE reverse-engineering and inspection utilities strictly on binaries you own, open-source builds, or authorized security audits.',
    aboutPrefix: 'ABOUT',
    rulesHeading: 'Usage rules',
    rulesSubheading:
      'All tools are built for learning, engineering, and defending systems. These rules apply to every visitor.',
    habitScore: 'Habit score',
    ofWord: 'of',
    secDone: 'All security habits applied. Perform periodic audits regularly.',
    secZero: 'Check off items to track progress. Saved locally in your browser.',
    secRemainingPrefix: 'Remaining',
    secRemainingSuffix: 'security habits left to complete.',
    secHeading: 'Security Checklist',
    secSubheading: 'Habits that protect your accounts, bots, and workstation. Check what you already practice.',
    contactHeading: 'Contact',
    contactSubheading:
      'For bug reports, tool suggestions, or usage questions. Buttons below open official pages in a new tab.',
    copyLink: 'Copy link',
    copiedToast: 'Copied',
    testiHeading: 'Testimonials',
    testiSubheading:
      'Scrolling marquee strip. The initial ten notes are display samples rather than live server reviews.',
    play: 'Play',
    pause: 'Pause',
    writeImpression: 'Leave a note',
    namePlaceholder: 'Name',
    msgPlaceholder: 'Write your impression for the scrolling marquee',
    send: 'Send',
    localNotice: 'Local only: your message displays only in this browser and is not sent to any server.',
    deleteMine: 'Delete mine',
  },
  swipe: {
    ariaLabel: 'Swipe navigation across Main, Tools, and Projects',
    prevAria: 'Swipe to previous view',
    nextAria: 'Swipe to next view',
    swipeLabel: 'Swipe',
  },
  asya: {
    enterMsg: "I'm AsyaAI! Press Enter Journey to step inside the BSDblog headquarters.",
    enterAction: 'Enter Building',
    otherCmd: 'Next command',
    closeNotifAria: 'Close AsyaAI notification',
    hideMascotAria: 'Hide AsyaAI mascot',
    mascotAria: 'AsyaAI Mascot. Tap for quick tips, or drag to reposition.',
    commands: [
      {
        command: 'CMD://OPEN_TOOLS',
        message: 'Catalog of 25 tools across 17 categories is ready in the West Wing.',
        actionLabel: 'Open Tools',
        actionType: 'tools',
      },
      {
        command: 'CMD://SWITCH_THEME',
        message: 'Switch city atmosphere, building lighting, and lobby across 7 themes instantly.',
        actionLabel: 'Random Theme',
        actionType: 'theme',
      },
      {
        command: 'CMD://SECURITY_AUDIT',
        message: 'Make sure all 6 account & isolated VM security checklist items are checked.',
        actionLabel: 'Check Security',
        actionType: 'security',
      },
      {
        command: 'CMD://READ_BLOG',
        message: 'Read complete guides and documentation for every tool with shareable links.',
        actionLabel: 'Open Blog',
        actionType: 'blog',
      },
      {
        command: 'CMD://VISIT_ASYAAI',
        message: 'Want to chat directly with AI? Visit the official AsyaAI project site.',
        actionLabel: 'Open asyaai.pages.dev',
        actionType: 'asyaai',
      },
      {
        command: 'CMD://PROJECTS_HUB',
        message: 'Inspect the BSDblog development timeline and 3D AsyaAI sculpture in East Wing.',
        actionLabel: 'Go to Projects',
        actionType: 'projects',
      },
    ],
  },
  toasts: {
    photoAdded: 'Custom tool photo saved',
    photoReset: 'Restored default preview',
    storageFull: 'Browser storage full. Remove another tool photo first.',
    writeMsgFirst: 'Please write a short message first',
    testiSaved: 'Added to marquee (saved locally in this browser).',
    noMsgYet: 'No custom messages yet',
    testiCleared: 'Your messages cleared',
    loadImgFailed: 'Failed to load image.',
  },
  npcs: {
    'outdoor-security': {
      jobLabel: 'Security',
      zoneTag: 'OUTDOOR · MAIN GATE',
      personaTag: 'Security Officer',
      greeting: 'Welcome to BSDblog HQ! Enter PIN 8888 via Enter Journey to unlock the automatic sliding glass doors.',
      actionLabel: 'Enter PIN (8888)',
    },
    'main-staff': {
      jobLabel: 'Staff',
      zoneTag: 'MAIN LOBBY · RECEPTION',
      personaTag: 'Female Staff',
      greeting: 'Hi there! I am the Main Lobby Staff. Head to 25 Tools, AsyaAI Projects, or the Knowledge Atrium anytime.',
      actionLabel: 'Explore 25 Tools',
    },
    'tools-staff': {
      jobLabel: 'Staff',
      zoneTag: 'TOOLS WING · 3D GALLERY',
      personaTag: 'Tools Specialist Staff',
      greeting: 'Hey! All 25 3D tool cards turn to face you when selected. You can even upload your own photo on every tool card!',
      actionLabel: 'Open Tools Catalog',
    },
    'project-engineer': {
      jobLabel: 'Engineer',
      zoneTag: 'PROJECTS WING · EAST LAB',
      personaTag: 'Lead Engineer (White Helmet)',
      greeting: 'Greetings! Wearing my white hard hat, I oversee the 3D lab & AsyaAI while briefing Server and Electrical Operators one-on-one in turn.',
      actionLabel: 'View Projects',
    },
    'more-author': {
      jobLabel: 'Author',
      zoneTag: 'MORE · NORTH ROTUNDA',
      personaTag: 'Author (BAGASY1AH · All-Black Suit)',
      greeting: 'Glad you made it! I am the Author of BAGASY1AHblog. Browse docs, usage ethics, articles, and the security checklist here.',
      actionLabel: 'Read Docs & Blog',
    },
    'operator-m1': {
      jobLabel: 'Operator',
      zoneTag: 'INFRA BAY · 4-UNIT SERVER RACK',
      personaTag: 'Male Operator 1 (Server Ops)',
      greeting: 'Hi! I alternate every 5 seconds between sitting at my PC and standing before the 4-unit Server Rack, taking turns briefing with the Lead Engineer.',
      actionLabel: 'Check Lab Security',
    },
    'operator-m2': {
      jobLabel: 'Operator',
      zoneTag: 'INFRA BAY · 4-UNIT ELECTRIC RACK',
      personaTag: 'Male Operator 2 (Electrical Ops)',
      greeting: 'Hello! I alternate every 5 seconds between monitoring my PC and inspecting the 4-unit Electric Panel Rack, never colliding with Server Ops.',
      actionLabel: 'View Lab Projects',
    },
    'operator-f1': {
      jobLabel: 'Operator',
      zoneTag: 'NORTH-WEST · TOOL DEV WORKSPACE',
      personaTag: 'Female Operator (Tool Developer)',
      greeting: 'Hey! I manage this tool research & development workspace. The 8 PC stations, desks, and ergonomic chairs are all set for you.',
      actionLabel: 'Explore 25 Tools',
    },
    'operator-f2': {
      jobLabel: 'Operator',
      zoneTag: 'SOUTH-EAST · LOUNGE & OPS DESK',
      personaTag: 'Female Operator (Lounge & Support)',
      greeting: 'Welcome to the wood-partitioned lounge sofas and support desks! Feel free to inspect the whole interior in 3D.',
      actionLabel: 'Back to Main Lobby',
    },
    'guest-left': {
      jobLabel: 'Guest',
      zoneTag: 'SOUTH-WEST SOFA · RED GUEST',
      personaTag: 'Left Guest (Red Shirt · SW Sofa)',
      greeting: 'Hello! I wait seated on the South-West sofa in red and walk up for a 1-on-1 check-in with the Receptionist whenever the desk is free.',
      actionLabel: 'Explore Tools Area',
    },
    'guest-right': {
      jobLabel: 'Guest',
      zoneTag: 'SOUTH-EAST SOFA · PINK GUEST',
      personaTag: 'Right Guest (Pink Shirt · SE Sofa)',
      greeting: 'Hi there! I wait seated on the South-East sofa in pink and take turns chatting 1-on-1 with the Support Operator and Receptionist.',
      actionLabel: 'Back to Main Lobby',
    },
    'staff-dev-1': {
      jobLabel: 'Staff',
      zoneTag: 'TOOLDEV ROOM · PC #1',
      personaTag: 'ToolDev Staff (PC #1)',
      greeting: 'Hi! I am a ToolDev workstation specialist maintaining builds and utility modules at this PC.',
      actionLabel: 'Explore 25 Tools',
    },
    'staff-dev-2': {
      jobLabel: 'Staff',
      zoneTag: 'TOOLDEV ROOM · PC #2',
      personaTag: 'ToolDev Staff (PC #2)',
      greeting: 'Hello! I monitor automated test runs and scripting pipelines from this ToolDev desk.',
      actionLabel: 'Explore 25 Tools',
    },
    'staff-dev-3': {
      jobLabel: 'Staff',
      zoneTag: 'TOOLDEV ROOM · PC #3',
      personaTag: 'ToolDev Staff (PC #3)',
      greeting: 'Hey! I maintain technical docs and release artifacts right here in the ToolDev room.',
      actionLabel: 'Explore 25 Tools',
    },
    'staff-dev-4': {
      jobLabel: 'Staff',
      zoneTag: 'TOOLDEV ROOM · PC #5',
      personaTag: 'ToolDev Staff (PC #5)',
      greeting: 'Welcome! I review UI responsiveness and WebGL tool compatibility at this station.',
      actionLabel: 'Explore 25 Tools',
    },
    'staff-dev-5': {
      jobLabel: 'Staff',
      zoneTag: 'TOOLDEV ROOM · PC #6',
      personaTag: 'ToolDev Staff (PC #6)',
      greeting: 'Hi there! I handle local privacy checks and utility validation at this ToolDev PC.',
      actionLabel: 'Explore 25 Tools',
    },
    'staff-more-1': {
      jobLabel: 'Staff',
      zoneTag: 'MORE ROOM · PC #1',
      personaTag: 'Editorial Staff (More #1)',
      greeting: 'Hello! I curate blog articles and structured documentation inside the More room.',
      actionLabel: 'Open Articles & Docs',
    },
    'staff-more-2': {
      jobLabel: 'Staff',
      zoneTag: 'MORE ROOM · PC #3',
      personaTag: 'Security Staff (More #3)',
      greeting: 'Hi! I verify security checklists and lab rules at this More room workstation.',
      actionLabel: 'Check Lab Security',
    },
    'staff-more-3': {
      jobLabel: 'Staff',
      zoneTag: 'MORE ROOM · PC #4',
      personaTag: 'Publishing Staff (More #4)',
      greeting: 'Welcome! I assist the Author with release notes and visitor highlights in the More room.',
      actionLabel: 'Open Articles & Docs',
    },
    'coffee-barista': {
      jobLabel: 'Staff',
      zoneTag: 'GUEST COFFEE BAR · SE LOUNGE',
      personaTag: 'Barista Staff',
      greeting: 'Welcome to the BSDblog Coffee Bar! Care for an espresso, latte, or a quick chat at the counter?',
      actionLabel: 'Back to Main Lobby',
    },
  },
  floorPlan: {
    buttonLabel: 'Floor Plan',
    title: '3D Spatial Floor Plan',
    floor1: 'Floor 1',
    floor2: 'Floor 2',
    onStairs: 'On L-Stairs',
    outdoor: 'Outdoor',
    youLabel: 'Live Camera & View',
    stairsLabel: 'L-Stairs',
    stairHoleLabel: 'L-Stairwell Hole',
    nearestStairPrefix: 'Nearest stairs',
    tapHint: 'Click any zone or room to glide the 3D camera there',
    closeAria: 'Close floor plan',
    syncAutoLabel: 'Auto Floor',
  },
  tour: {
    startBtn: 'Auto Tour',
    activeTag: 'GUIDED TOUR',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    prevBtn: 'Previous',
    nextBtn: 'Next',
    stopBtn: 'End Tour',
    stepOf: 'of',
    startedToast: 'Guided building Auto-Tour started',
    stoppedToast: 'Guided Auto-Tour ended',
  },
  followModes: {
    autoScene: 'AutoScene',
    manualScene: 'Manual',
    nextNpcShort: 'NPC',
    resetViewShort: 'Reset',
    movePadAria: 'Smooth 3D Move Controls',
    moveToggleBtn: 'Move',
    moveUp: 'Forward',
    moveDown: 'Backward',
    moveLeft: 'Strafe Left',
    moveRight: 'Strafe Right',
    climbUp: 'Up',
    climbDown: 'Down',
  },
};

const ZH_COPY: UiCopy = {
  langShort: '中文',
  langName: '中文',
  autoLabel: '自动',
  nav: {
    main: 'MAIN',
    tools: 'TOOLS',
    projects: 'PROJECTS',
    more: 'MORE',
    exit: 'EXIT',
    backAria: '返回上一视图',
    mobileNavAria: '移动端导航菜单',
    exitBuilding: '离开大楼',
    language: '语言',
  },
  topBar: {
    resetCamera: '重置视角',
    showPanel: '显示面板',
    hideCard: '隐藏卡片',
    inspect3d: '3D 浏览',
    soundOn: '音效开',
    soundOff: '静音',
    perf: '性能',
    perfMonitor: 'FPS 监控',
    theme: '主题',
    soundOnToast: '已开启音效',
    soundOffToast: '已静音',
  },
  app: {
    sceneLoading: '正在准备 BSDblog 3D 建筑场景...',
    restoreArrival: '显示街道面板',
    restoreZonePrefix: '显示面板',
    ramSafeGuardActive: '已启用 3/4 GB 内存保护模式',
  },
  arrival: {
    stats: '25 款工具 · 17 个分类 · 7 套主题',
    hide: '隐藏',
    welcome: '欢迎来到 BAGASY1AHblog 数字园区。沿着大道进入主楼，探索 25 款工具、项目、技术文章与安全指南。',
    loading3d: '正在加载 3D 场景',
    enterJourney: 'ENTER JOURNEY',
    controlsHint: '360° 拖拽旋转、滚轮/双指缩放或按 WASD 移动',
  },
  pinGate: {
    badge: '门禁验证',
    title: '大楼入口 PIN 码',
    closeAria: '关闭 PIN 面板',
    securityInfoTitle: '向门口保安获取 PIN 码',
    securityInfoDesc: '出于安全考虑，此面板不显示密码。请询问大门旁的 Security 保安 NPC。',
    askSecurityBtn: '询问保安',
    errMsg: 'PIN 码错误，请先询问门外的保安 NPC 获取密码。',
    okMsg: 'PIN 正确 — 正在开启大厅玻璃门...',
    idleMsg: '请通过屏幕按钮或键盘输入 4 位 PIN 码。',
    clear: '清除',
    backspaceAria: '删除最后一位',
  },
  perfHud: {
    title: 'PERF HUD',
    moveUp: '移至右上角',
    moveDown: '移至左下角',
    compactMode: '精简模式',
    expandMode: '展开性能面板',
    closeAria: '关闭性能监控',
    frameUnit: 'ms/帧',
    drawCalls: 'Draw Calls',
    triangles: '三角形数',
    renderer: '渲染器',
    resolutionLabel: '画质与分辨率',
    ramGuardNote: '检测到 <= 4 GB 内存：已自动限制像素缓冲上限，防止卡顿和崩溃。',
    syncLabel: '设备与网络同步',
    signalFast: '极速',
    signalModerate: '稳定',
    signalConstrained: '省流/弱网',
    fovLabel: '相机视场角',
    modalThrottled: '弹窗省电限帧 (20 FPS)',
    presets: {
      low: { label: 'Low', hint: '0.75x DPR · 省电 · 无阴影', toast: 'Low (性能优先)' },
      medium: { label: 'Med', hint: '1.0x DPR · 静态阴影 · 目标 60 FPS', toast: 'Medium (均衡)' },
      high: { label: 'High', hint: '原生 DPR (最高 2x) · 完整特效', toast: 'High (清晰)' },
      ultra: { label: 'Max Ultra', hint: '2x–3x 超采样 · 极致画质', toast: 'Max Ultra (极致)' },
    },
  },
  themeDrawer: {
    title: '选择主题',
    subtitle: '提供 7 套实时主题，一键切换 3D 光照、建筑外观、大厅氛围与界面配色。',
    closeAria: '关闭主题面板',
    randomize: '随机主题',
    themeToast: '主题',
  },
  toolsZone: {
    wingTag: '西翼 · 3D 工具画廊',
    heading: '25 款工具，17 个分类',
    subheading: '选择分类或搜索工具名称/功能。点击“详情”查看预览、专属功能、步骤指南与安全提示。',
    searchPlaceholder: '搜索工具或具体功能...',
    searchAria: '搜索工具',
    clearSearchAria: '清除搜索',
    allCategory: '全部',
    showingPrefix: '显示',
    ofWord: '/',
    toolUnit: '款工具',
    emptyMsg: '没有找到匹配的工具，请尝试其他关键词或选择“全部”。',
    resetFilter: '重置筛选',
    replacePhoto: '更换照片',
    ownPhoto: '上传照片',
    resetPhotoAria: '恢复默认预览图',
    specificFeatures: '核心功能',
    detailBtn: '完整详情与用法',
    followNpcBtn: '+ Follow NPC',
    followSelectLabel: '自动视角 · 跟随 NPC',
    followingLabel: '正在跟随',
    followCloseAria: '关闭跟随 NPC',
    followToast: '已开启自动跟随 NPC 视角',
  },
  toolDetail: {
    share: '分享',
    closeAria: '关闭详情',
    replacePhoto: '更换自定义照片',
    uploadPhoto: '上传自定义照片',
    reset: '重置',
    openAsArticle: '以博客文章打开',
    toolIndexOf: '/',
    specificFeatures: '核心功能',
    howToUse: '使用步骤',
    securityNote: '安全提醒：',
    prev: '上一个',
    next: '下一个',
    copiedLink: '已复制链接',
  },
  projectsZone: {
    wingTag: '东翼 · 项目展馆',
    heading: '项目与开发路线',
    subheading: '当前博客进度、AsyaAI 项目与后续开发计划。',
    featuredBadge: '核心项目',
    featuredDesc: 'AsyaAI 已在其官网上线，点击即可直接与 AI 对话体验。',
    openAsya: '打开 AsyaAI',
    mascotGuide: 'AsyaAI 助手向导',
    nextTip: '下一条提示',
    timelineHeading: '开发时间线',
    view25Tools: '查看 25 款工具',
  },
  moreZone: {
    wingTag: '北大厅 · 知识中庭',
    heading: '探索 BSDblog',
    tabs: {
      overview: '概览',
      blog: '博客',
      docs: '使用文档',
      rules: '关于与规则',
      security: '安全清单',
      contact: '联系方式',
      testimonials: '访客评价',
    },
    overviewCards: [
      {
        id: 'blog',
        title: '博客与文章',
        desc: '浏览全部 25 篇工具指南文章，含别名、分类、预览图与分享链接。',
      },
      {
        id: 'docs',
        title: '使用文档',
        desc: '所有工具通用的四步操作流程，从筛选到安全导出报告。',
      },
      {
        id: 'rules',
        title: '关于与规则',
        desc: 'BAGASY1AHblog 介绍、(C) BSD 许可协议与六条道德隐私规范。',
      },
      {
        id: 'security',
        title: '安全清单',
        desc: '6 项账号、机器人与隔离环境安全习惯交互检查表。',
      },
      {
        id: 'contact',
        title: '联系方式',
        desc: '作者主页 (sy1ah.pages.dev) 与 AsyaAI 项目的官方链接。',
      },
      {
        id: 'testimonials',
        title: '访客评价',
        desc: '包含 10 条示例评论的滚动弹幕及本地留言表单。',
      },
    ],
    backToArticles: '返回文章列表',
    copyUrl: '复制文章链接',
    slugPrefix: '路径:',
    catalogTitle: '文章与工具指南目录',
    catalogDesc: '每篇均保留 BAGASY1AHblog 的原始标题、核心特性、SVG 预览及安全备注。',
    searchPlaceholder: '搜索文章或路径...',
    readArticle: '阅读文章',
    shareAria: '分享文章链接',
    docsHeading: '工具使用流程',
    docsSubheading: '从挑选工具到安全导出报告，全站统一四步完成。',
    installGuideTitle: 'All-in-One 快速安装指南（一键复制粘贴）',
    installGuideSub:
      '涵盖构建工具链与集成、数据库、服务器、Git/SSH/HTTPS、核心库、PY/JS/PHP/C/.NET/C++/Java、APK/EXE 逆向及 TUI 套件，支持全 OS 运行环境。',
    osRuntimeLabel: '选择 OS 运行环境',
    allInOneLabel: 'All-in-One 一键引导脚本',
    copyAllBtn: '复制完整 OS 脚本',
    copyCmdBtn: '复制',
    copiedCmdBtn: '已复制',
    searchDocsPlaceholder: '搜索技术栈（如 apk、docker、dotnet、ssh、tmux、python）...',
    reverseLegalNote:
      '合规实验提示：APK/EXE 逆向与分析工具仅限用于自有程序、开源审计或已获明确授权的安全测试。',
    aboutPrefix: '关于',
    rulesHeading: '使用规范',
    rulesSubheading: '所有工具均用于学习、研发与系统防御，每位访客需共同遵守。',
    habitScore: '安全习惯得分',
    ofWord: '/',
    secDone: '已落实全部安全习惯，请保持定期安全自检。',
    secZero: '勾选已完成的检查项即可追踪进度，数据仅保存在当前浏览器。',
    secRemainingPrefix: '还剩',
    secRemainingSuffix: '项安全习惯待完成。',
    secHeading: '安全检查清单',
    secSubheading: '保护账号、机器人与电脑环境的核心习惯，勾选你已执行的内容。',
    contactHeading: '联系我们',
    contactSubheading: '欢迎反馈 Bug、工具建议或使用问题。点击下方按钮将在新标签页打开官方页面。',
    copyLink: '复制链接',
    copiedToast: '已复制',
    testiHeading: '访客留言墙',
    testiSubheading: '滚动展示区。前十条为界面展示示例，非真实服务器评价。',
    play: '播放',
    pause: '暂停',
    writeImpression: '写下你的评价',
    namePlaceholder: '昵称',
    msgPlaceholder: '写下你的体验，将显示在滚动墙上',
    send: '发送',
    localNotice: '仅本地保存：你的留言只在当前浏览器显示，不会上传至服务器。',
    deleteMine: '清空我的留言',
  },
  swipe: {
    ariaLabel: '在 Main、Tools 和 Projects 之间滑动切换',
    prevAria: '切换到上一视图',
    nextAria: '切换到下一视图',
    swipeLabel: '滑动',
  },
  asya: {
    enterMsg: '我是 AsyaAI！点击 Enter Journey 即可进入 BSDblog 主大楼。',
    enterAction: '进入大楼',
    otherCmd: '换一条指令',
    closeNotifAria: '关闭 AsyaAI 通知',
    hideMascotAria: '隐藏 AsyaAI 助手',
    mascotAria: 'AsyaAI 助手。点击查看快捷提示，或拖动调整位置。',
    commands: [
      {
        command: 'CMD://OPEN_TOOLS',
        message: '西翼已准备好涵盖 17 个分类的 25 款工具。',
        actionLabel: '打开工具',
        actionType: 'tools',
      },
      {
        command: 'CMD://SWITCH_THEME',
        message: '7 套主题随时一键切换城市夜色、建筑灯光与大厅氛围。',
        actionLabel: '随机主题',
        actionType: 'theme',
      },
      {
        command: 'CMD://SECURITY_AUDIT',
        message: '记得在“安全清单”中确认已勾选全部 6 项防御习惯。',
        actionLabel: '检查安全',
        actionType: 'security',
      },
      {
        command: 'CMD://READ_BLOG',
        message: '查看每款工具的完整使用文档并一键复制分享链接。',
        actionLabel: '打开博客',
        actionType: 'blog',
      },
      {
        command: 'CMD://VISIT_ASYAAI',
        message: '想直接体验 AI 对话吗？欢迎访问 AsyaAI 官方项目网站。',
        actionLabel: '打开 asyaai.pages.dev',
        actionType: 'asyaai',
      },
      {
        command: 'CMD://PROJECTS_HUB',
        message: '前往东翼查看 BSDblog 开发路线和 3D AsyaAI 雕塑。',
        actionLabel: '前往项目区',
        actionType: 'projects',
      },
    ],
  },
  toasts: {
    photoAdded: '已保存工具自定义照片',
    photoReset: '已恢复默认预览图',
    storageFull: '浏览器存储空间已满，请先删除其他工具照片。',
    writeMsgFirst: '请先输入留言内容',
    testiSaved: '已添加到滚动墙（仅保存在本地浏览器）。',
    noMsgYet: '暂无你的留言',
    testiCleared: '已清空你的留言',
    loadImgFailed: '加载图片失败。',
  },
  npcs: {
    'outdoor-security': {
      jobLabel: 'Security',
      zoneTag: '户外 · 主门保安',
      personaTag: '安保人员',
      greeting: '欢迎来到 BSDblog 总部！点击 Enter Journey 输入 PIN 8888 即可开启自动感应玻璃门。',
      actionLabel: '输入 PIN (8888)',
    },
    'main-staff': {
      jobLabel: 'Staff',
      zoneTag: '主大厅 · 接待员',
      personaTag: '女接待员',
      greeting: '你好！我是主大厅女接待员。你可以从这里直达 25 款工具、AsyaAI 项目馆或知识中庭。',
      actionLabel: '探索 25 款工具',
    },
    'tools-staff': {
      jobLabel: 'Staff',
      zoneTag: '西翼 · 工具画廊',
      personaTag: '工具技术专员',
      greeting: '欢迎！点击任意 3D 工具卡片都会自动朝向你，还可以给每张工具卡上传你自己的照片。',
      actionLabel: '浏览工具目录',
    },
    'project-engineer': {
      jobLabel: 'Engineer',
      zoneTag: '东翼 · 工程实验室',
      personaTag: '首席工程师（白色安全帽）',
      greeting: '你好！我戴着白色安全帽负责 3D 实验室与 AsyaAI，并与服务器和电气操作员轮流一对一汇报。',
      actionLabel: '查看项目进展',
    },
    'more-author': {
      jobLabel: 'Author',
      zoneTag: '北中庭 · 知识殿堂',
      personaTag: '作者 (BAGASY1AH · 全黑正装)',
      greeting: '感谢来访！我是 BAGASY1AHblog 的作者。欢迎在这里查阅文档、规范与安全清单。',
      actionLabel: '查看文章与文档',
    },
    'operator-m1': {
      jobLabel: 'Operator',
      zoneTag: '基础设施区 · 四联服务器机柜',
      personaTag: '男操作员 1 (Server Ops)',
      greeting: '你好！我每 5 秒轮换巡检四联服务器机柜与坐姿操作 PC，并与首席工程师错峰一对一沟通。',
      actionLabel: '查看安全清单',
    },
    'operator-m2': {
      jobLabel: 'Operator',
      zoneTag: '基础设施区 · 四联配电柜',
      personaTag: '男操作员 2 (Electrical Ops)',
      greeting: '你好！我每 5 秒轮换检查四联配电柜与在 PC 席位监控负载，与服务器操作员和工程师互不冲突。',
      actionLabel: '查看项目区',
    },
    'operator-f1': {
      jobLabel: 'Operator',
      zoneTag: '西北区 · 工具研发工位',
      personaTag: '女操作员 (Tool Developer)',
      greeting: '欢迎！我是工具研发区的操作员。木质格栅内的 8 台 PC、办公桌与人体工学转椅均已就绪。',
      actionLabel: '浏览 25 款工具',
    },
    'operator-f2': {
      jobLabel: 'Operator',
      zoneTag: '东南区 · 休闲沙发与值班台',
      personaTag: '女操作员 (Lounge & Support)',
      greeting: '欢迎来到木隔断休闲沙发和值班工位！欢迎使用 3D 视角参观整个实验室。',
      actionLabel: '返回主大厅',
    },
    'guest-left': {
      jobLabel: 'Guest',
      zoneTag: '西南沙发 · 红衣访客',
      personaTag: '左侧红衣访客 (SW 沙发)',
      greeting: '你好！我是穿红色衣服坐在西南沙发的访客，空闲时会主动走向前台与接待员一对一交流。',
      actionLabel: '查看工具区',
    },
    'guest-right': {
      jobLabel: 'Guest',
      zoneTag: '东南沙发 · 粉衣访客',
      personaTag: '右侧粉衣访客 (SE 沙发)',
      greeting: '你好！我是穿粉色衣服坐在东南沙发的访客，会错峰前往与女操作员和前台接待一对一交谈。',
      actionLabel: '返回主大厅',
    },
    'staff-dev-1': {
      jobLabel: 'Staff',
      zoneTag: '工具研发室 · PC #1',
      personaTag: '研发专员 (PC #1)',
      greeting: '你好！我在工具研发室负责维护构建管线与本地工具模块。',
      actionLabel: '浏览 25 款工具',
    },
    'staff-dev-2': {
      jobLabel: 'Staff',
      zoneTag: '工具研发室 · PC #2',
      personaTag: '研发专员 (PC #2)',
      greeting: '嗨！我正在工位实时监控自动化脚本与测试表现。',
      actionLabel: '浏览 25 款工具',
    },
    'staff-dev-3': {
      jobLabel: 'Staff',
      zoneTag: '工具研发室 · PC #3',
      personaTag: '研发专员 (PC #3)',
      greeting: '欢迎！我负责整理工具文档和版本发布校验。',
      actionLabel: '浏览 25 款工具',
    },
    'staff-dev-4': {
      jobLabel: 'Staff',
      zoneTag: '工具研发室 · PC #5',
      personaTag: '研发专员 (PC #5)',
      greeting: '你好！我在这里测试各终端界面适配与交互流畅度。',
      actionLabel: '浏览 25 款工具',
    },
    'staff-dev-5': {
      jobLabel: 'Staff',
      zoneTag: '工具研发室 · PC #6',
      personaTag: '研发专员 (PC #6)',
      greeting: '嗨！我负责在工具研发室审核隐私安全与本地运行合规性。',
      actionLabel: '浏览 25 款工具',
    },
    'staff-more-1': {
      jobLabel: 'Staff',
      zoneTag: 'More 室 · PC #1',
      personaTag: '编辑专员 (More #1)',
      greeting: '你好！我在 More 室负责维护博客文章与使用文档。',
      actionLabel: '打开文章与文档',
    },
    'staff-more-2': {
      jobLabel: 'Staff',
      zoneTag: 'More 室 · PC #3',
      personaTag: '安全专员 (More #3)',
      greeting: '你好！我在 More 室工位核验实验室安全检查清单。',
      actionLabel: '查看安全清单',
    },
    'staff-more-3': {
      jobLabel: 'Staff',
      zoneTag: 'More 室 · PC #4',
      personaTag: '发布专员 (More #4)',
      greeting: '欢迎！我在 More 室协助作者整理更新日志与访客留言展示。',
      actionLabel: '打开文章与文档',
    },
    'coffee-barista': {
      jobLabel: 'Staff',
      zoneTag: '访客咖啡吧 · 东南角',
      personaTag: '咖啡师专员',
      greeting: '欢迎来到 BSDblog 咖啡吧！想来杯意式浓缩或拿铁，还是和作者坐下来聊聊？',
      actionLabel: '返回主大厅',
    },
  },
  floorPlan: {
    buttonLabel: '平面图',
    title: '3D 空间楼层平面图',
    floor1: '1 层大厅',
    floor2: '2 层夹层',
    onStairs: 'L型楼梯中',
    outdoor: '室外大道',
    youLabel: '当前位置与朝向',
    stairsLabel: 'L型楼梯',
    stairHoleLabel: 'L型楼梯洞口',
    nearestStairPrefix: '最近楼梯',
    tapHint: '点击平面图上的任意区域或房间即可平滑飞跃视角',
    closeAria: '关闭楼层平面图',
    syncAutoLabel: '自动楼层',
  },
  tour: {
    startBtn: '自动导览',
    activeTag: 'GUIDED TOUR',
    pauseBtn: '暂停',
    resumeBtn: '继续',
    prevBtn: '上一站',
    nextBtn: '下一站',
    stopBtn: '结束导览',
    stepOf: '/',
    startedToast: '已开启大楼自动导览模式',
    stoppedToast: '大楼自动导览已结束',
  },
  followModes: {
    autoScene: '自动运镜',
    manualScene: '手动控制',
    nextNpcShort: '切换NPC',
    resetViewShort: '重置视角',
    movePadAria: '平滑移动控制器',
    moveToggleBtn: '移动',
    moveUp: '前进',
    moveDown: '后退',
    moveLeft: '左移',
    moveRight: '右移',
    climbUp: '上楼',
    climbDown: '下楼',
  },
};

export function getUiCopy(lang: AppLang): UiCopy {
  if (lang === 'en') return EN_COPY;
  if (lang === 'zh') return ZH_COPY;
  return ID_COPY;
}

const TOOL_STATUS_MAP: Record<string, { en: string; zh: string }> = {
  Aktif: { en: 'Active', zh: '运行中' },
  Beta: { en: 'Beta', zh: '测试版' },
  Baru: { en: 'New', zh: '新增' },
};

const TOOL_TEXT_MAP: Record<
  string,
  {
    en: { d: string; f: string[]; u: string[]; n: string };
    zh: { d: string; f: string[]; u: string[]; n: string };
  }
> = {
  'software-builder': {
    en: {
      d: 'Build pipeline for desktop apps and Android APKs. Dependencies, compilation, signing, and packaging in one workflow.',
      f: ['Android & desktop templates', 'Sign with your own keystore', 'Saveable build logs'],
      u: ['Pick project template', 'Fill package name & version', 'Run build and export APK'],
      n: 'Use only for applications you created yourself.',
    },
    zh: {
      d: '桌面应用与 Android APK 构建流程框架，集依赖管理、编译、签名与打包于一体。',
      f: ['Android 与桌面模板', '自有密钥库签名', '可保存构建日志'],
      u: ['选择项目模板', '填写包名与版本号', '执行构建并导出 APK'],
      n: '仅限用于你本人开发的应用。',
    },
  },
  'apk-inspector': {
    en: {
      d: 'Inspects APK manifest, permissions, SDK versions, and signatures statically without executing the app.',
      f: ['Permissions & component list', 'SHA-256 file hash', 'Diff two APK versions'],
      u: ['Upload your own APK', 'Review permission summary', 'Compare with prior version'],
      n: 'Inspect only APKs you own or have permission to audit.',
    },
    zh: {
      d: '无需运行即可静态读取 APK 的 Manifest、权限、SDK 版本和签名信息。',
      f: ['权限与组件清单', 'SHA-256 文件哈希', '双版本 APK 对比'],
      u: ['上传自己的 APK', '查看权限摘要', '与旧版本对比差异'],
      n: '仅检查自己拥有或获得授权分析的 APK。',
    },
  },
  'design-builder': {
    en: {
      d: 'Palette, typography, and layout composer for posters, banners, and web interfaces.',
      f: ['Auto palette from one base color', 'Curated font pairings', 'Export PNG and SVG'],
      u: ['Pick a primary color', 'Tune typography', 'Export design assets'],
      n: 'Ensure all fonts and imagery you use are properly licensed.',
    },
    zh: {
      d: '适用于海报、横幅与网页的配色、排版和字体搭配生成器。',
      f: ['单色自动生成配色板', '精选字体组合', '导出 PNG 与 SVG'],
      u: ['选择主色调', '调整字体排版', '导出成果'],
      n: '请确保所用图片与字体拥有合法授权。',
    },
  },
  'poster-studio': {
    en: {
      d: 'Visual poster studio with ready-to-use canvas presets for social feeds and print.',
      f: ['A4, A3 & 1080px presets', 'Text & geometric layers', 'PNG export'],
      u: ['Select canvas size', 'Arrange text and shapes', 'Download final poster'],
      n: 'Ensure all fonts and imagery you use are properly licensed.',
    },
    zh: {
      d: '内置社交媒体与印刷尺寸模板的海报及视觉内容创作工具。',
      f: ['A4、A3 与 1080px 画布', '文字与图形图层', '导出 PNG'],
      u: ['选择画布尺寸', '排布文字与图形', '下载成品'],
      n: '请确保所用图片与字体拥有合法授权。',
    },
  },
  staticscan: {
    en: {
      d: 'Static analyzer for single HTML files: URLs, APIs, phishing cues, loggers, risky calls, storage, and hashes without running code.',
      f: ['Detects URLs, APIs & storage', 'Phishing & logger pattern checks', 'Export JSON, TXT, RAW & Preview'],
      u: ['Select HTML file', 'Inspect findings list', 'Export security report'],
      n: 'Runs statically. Always inspect suspicious samples inside an isolated VM.',
    },
    zh: {
      d: '无需执行代码即可静态检测单文件 HTML：URL、API、钓鱼特征、日志脚本、敏感存储及哈希校验。',
      f: ['识别 URL、API 与本地存储', '钓鱼与记录器特征检测', '导出 JSON、TXT、RAW 与预览'],
      u: ['选择 HTML 文件', '查看检测结果列表', '导出分析报告'],
      n: '虽为静态分析，可疑样本仍建议在隔离虚拟机中打开。',
    },
  },
  'malware-analyzer': {
    en: {
      d: 'Defensive inspection for suspicious binaries: strings, hashes, and ransomware indicators on authorized samples.',
      f: ['MD5, SHA-1 & SHA-256 hashes', 'String & URL extraction', 'Indicator of Compromise (IOC) notes'],
      u: ['Prepare isolated VM', 'Load sample', 'Copy IOCs to report'],
      n: 'Never execute untrusted samples on your primary workstation.',
    },
    zh: {
      d: '面向授权样本的防御性检测工具：提取字符串、哈希与勒索特征指标。',
      f: ['MD5、SHA-1 与 SHA-256 哈希', '字符串与 URL 提取', '威胁指标 (IOC) 记录'],
      u: ['准备隔离虚拟机', '载入样本', '将 IOC 复制到报告'],
      n: '严禁在主力电脑上直接运行可疑样本。',
    },
  },
  'hardening-checklist': {
    en: {
      d: 'Security hardening checklist for servers, sites, and bots: headers, tokens, file permissions, and updates.',
      f: ['Categorized audit items', 'Compliance score', 'Remediation notes'],
      u: ['Pick your target system', 'Check verified protections', 'Address remaining items'],
      n: 'Use only on systems you own or have written authorization for.',
    },
    zh: {
      d: '针对服务器、网站与机器人的系统加固清单：请求头、令牌、文件权限及更新检查。',
      f: ['分类检查项', '合规评分统计', '修复建议备注'],
      u: ['选择自有目标系统', '勾选已加固项目', '逐一修复剩余项'],
      n: '仅在自有或书面授权的系统上使用。',
    },
  },
  'log-analyzer': {
    en: {
      d: 'Parses server & app logs to uncover error spikes, recurring IPs, and traffic patterns over time.',
      f: ['Hourly error rate chart', 'Top IPs & endpoints ranking', 'Time window filter'],
      u: ['Paste or upload log file', 'Choose time window', 'Review charts & rankings'],
      n: 'Redact personal/sensitive records before sharing logs.',
    },
    zh: {
      d: '解析服务器与应用日志，快速定位错误峰值、高频 IP 及时间规律。',
      f: ['每小时错误趋势图', 'IP 与路径排行', '时间范围过滤'],
      u: ['粘贴或上传日志', '选择时间区间', '查看图表与排行'],
      n: '对外分享日志前请先脱敏个人隐私信息。',
    },
  },
  'excel-powerbi-kit': {
    en: {
      d: 'Curated formulas, spreadsheet templates, and Power BI dashboards for operational reporting.',
      f: ['Budget & work report templates', 'Copy-ready formulas', 'Sample BI dashboards'],
      u: ['Choose a template', 'Replace sample cells with real data', 'Save & share report'],
      n: 'Verify formulas against live numbers before making business decisions.',
    },
    zh: {
      d: '汇聚 Excel 与 Power BI 常用公式、预算模板和可视化仪表盘套件。',
      f: ['预算与工作报告模板', '即复制公式库', '示例数据看板'],
      u: ['选择模板', '替换为实际业务数据', '保存并分享报告'],
      n: '用于正式决策前请核对真实数据与公式准确性。',
    },
  },
  'bot-telegram-osint': {
    en: {
      d: 'Telegram bot for lawful public-data lookups: domain, WHOIS, and SSL status in a clean two-column menu.',
      f: ['Domain, WHOIS & SSL commands', 'Two-column inline menu', 'Diamond balance & QRIS flow'],
      u: ['Open bot in Telegram', 'Pick lookup command', 'Send domain to inspect'],
      n: 'Public records only. Strictly prohibited for stalking or tracking individuals.',
    },
    zh: {
      d: '支持合法公开信息查询的 Telegram 机器人，双列菜单支持域名、WHOIS 与 SSL 查询。',
      f: ['域名、WHOIS 与 SSL 指令', '双列交互菜单', '积分与 QRIS 流程'],
      u: ['在 Telegram 中打开机器人', '选择查询菜单', '发送待查域名'],
      n: '仅限公开数据查询，严禁用于跟踪或骚扰个人。',
    },
  },
  'domain-ssl-inspector': {
    en: {
      d: 'Checks SSL certificate expiry dates, DNS records (A, MX, TXT), and domain registration history.',
      f: ['SSL expiration check', 'DNS A, MX & TXT lookup', 'Renewal tracking log'],
      u: ['Enter domain name', 'Inspect DNS & SSL results', 'Set renewal reminders'],
      n: 'Public metadata only. Never use to track private individuals.',
    },
    zh: {
      d: '检查 SSL 证书有效期、DNS 记录（A、MX、TXT）及域名注册状态。',
      f: ['SSL 到期时间检查', 'DNS A/MX/TXT 解析', '续期记录日志'],
      u: ['输入域名', '查看证书与解析结果', '设置续期提醒'],
      n: '仅查公开配置信息，不得用于追踪个人。',
    },
  },
  'practical-tech': {
    en: {
      d: 'Practical developer handbook featuring programming cheatsheets and daily engineering utilities.',
      f: ['Concise cheatsheets', 'Dynamic color themes', 'Direct tutorial links'],
      u: ['Search topic', 'Open cheatsheet card', 'Copy needed commands'],
      n: 'Test unfamiliar commands in staging before running on production servers.',
    },
    zh: {
      d: '实用技术手册，提供常用编程语言速查表与日常开发命令卡片。',
      f: ['精简速查表', '动态主题配色', '精选教程链接'],
      u: ['搜索主题', '打开速查卡片', '复制所需命令'],
      n: '生产环境执行命令前请先在测试环境验证。',
    },
  },
  'ai-prompt-lab': {
    en: {
      d: 'Curated AI prompts and workflows for writing, coding, and analysis with concrete sample outputs.',
      f: ['Task-indexed prompt library', 'Variable-ready templates', 'Edge-case caveats'],
      u: ['Pick a workflow task', 'Fill template variables', 'Copy prompt into your AI chat'],
      n: 'Always verify AI-generated output before relying on critical decisions.',
    },
    zh: {
      d: '面向写作、编程与分析场景的精选 AI 提示词库与工作流模板，附带输出示例。',
      f: ['按任务分类的提示词库', '可替换变量模板', '适用边界说明'],
      u: ['选择任务场景', '填入模板变量', '复制到 AI 助手中使用'],
      n: '重要结论与代码请务必人工复核 AI 输出结果。',
    },
  },
  'engineer-tools': {
    en: {
      d: 'Multi-tab engineering calculators & references for electrical, electronics, mechanical, and civil work.',
      f: ['Electrical: amps, motors, HVAC', 'Electronics: ESP32, Arduino, Raspberry Pi', 'Mechanical & civil: speed, fuel, BOQ'],
      u: ['Select engineering tab', 'Enter known measurements', 'Read & save calculation'],
      n: 'Estimates only. Cross-check with engineering standards and licensed field engineers.',
    },
    zh: {
      d: '集成电气、电子、机械与土木工程计算器与参考资料的多标签工具台。',
      f: ['电气：电流、电机、暖通制冷', '电子：ESP32、Arduino、树莓派、电池', '机械与土木：速度、油耗、工程清单'],
      u: ['切换专业标签', '输入已知参数', '查看并保存结果'],
      n: '计算结果仅供参考，正式施工请以规范及现场工程师为准。',
    },
  },
  'autocad-helper': {
    en: {
      d: 'Command aliases, reusable blocks, and SCR script templates to accelerate technical drafting.',
      f: ['Command & alias reference', 'Sample SCR scripts', 'Standard layer presets'],
      u: ['Pick drafting topic', 'Copy command or script', 'Paste into AutoCAD console'],
      n: 'Test scripts on a backup copy of your drawing before applying to master CAD files.',
    },
    zh: {
      d: '汇集 AutoCAD 常用命令别名、图块与 SCR 自动化脚本模板，提升制图效率。',
      f: ['命令与别名速查', 'SCR 脚本示例', '标准图层模板'],
      u: ['选择制图主题', '复制命令或脚本', '粘贴到 AutoCAD'],
      n: '请在图纸副本上测试脚本，确认无误后再用于正式施工图。',
    },
  },
  'snippet-hub': {
    en: {
      d: 'Tested code snippet library for Python, JavaScript, and Bash complete with inline explanations.',
      f: ['Python, JavaScript & Bash', 'Instant search', 'One-click copy'],
      u: ['Find snippet', 'Read explanation', 'Copy into your project'],
      n: 'Review every snippet thoroughly before running it in production.',
    },
    zh: {
      d: '经过验证的 Python、JavaScript 与 Bash 常用代码片段库，附带详细说明。',
      f: ['覆盖 Python、JS 与 Bash', '快速搜索', '一键复制'],
      u: ['检索代码片段', '阅读原理说明', '复制到项目中使用'],
      n: '运行外部片段前请先阅读代码逻辑。',
    },
  },
  'reverse-workbench': {
    en: {
      d: 'Workspace for inspecting disassembly, strings, and binary layout on your own binaries or CTF challenges.',
      f: ['Disassembly view', 'Function & string list', 'Address annotations'],
      u: ['Load authorized binary', 'Explore functions', 'Document findings'],
      n: 'Reverse engineering is strictly for your own binaries, lawful research, or CTFs—never piracy.',
    },
    zh: {
      d: '用于分析自有二进制程序或 CTF 赛题的反汇编、字符串与结构工作台。',
      f: ['反汇编视图', '函数与字符串列表', '地址注释记录'],
      u: ['加载合法二进制文件', '追踪核心函数', '记录分析结果'],
      n: '逆向分析仅限自有程序、合规研究或 CTF，禁止用于盗版破解。',
    },
  },
  'video-editing-kit': {
    en: {
      d: 'Presets and guides for beat-sync, cinematic grading, and dynamic transition video editing.',
      f: ['Transition presets', 'Cinematic look presets', 'Beat-sync rhythm templates'],
      u: ['Choose style', 'Apply preset to timeline', 'Sync cuts with audio beats'],
      n: 'Use only music and footage for which you hold rights.',
    },
    zh: {
      d: '适用于卡点节奏、电影感调色与转场设计的视频剪辑预设与指南。',
      f: ['转场预设', '电影风格调色', '节拍卡点模板'],
      u: ['选择风格', '应用预设到时间线', '按音乐节拍对齐'],
      n: '请仅使用拥有版权的音频与视频素材。',
    },
  },
  'automation-scan': {
    en: {
      d: 'Automated workflow builder for scheduled scans, structured reports, and Telegram alerts.',
      f: ['Cron-style triggers', 'Automated reporting', 'Telegram alerts'],
      u: ['Set schedule trigger', 'Pick scan job', 'Configure alert destination'],
      n: 'Run only on assets you own or hold written permission to inspect.',
    },
    zh: {
      d: '自动化扫描任务编排器，支持定时触发、自动报告与通知推送。',
      f: ['定时触发任务', '自动生成报告', 'Telegram 消息通知'],
      u: ['设定触发周期', '选择扫描任务', '配置通知接收端'],
      n: '仅在自有或书面授权的资产上运行。',
    },
  },
  networkscan: {
    en: {
      d: 'Inspects your own local network: active hosts, open ports, and running service signatures.',
      f: ['Active device & IP map', 'Open port scanner', 'Service summary notes'],
      u: ['Enter your own IP range', 'Run network scan', 'Close unnecessary open ports'],
      n: 'Scan only networks you own or have written authorization for.',
    },
    zh: {
      d: '检测自有局域网中的在线设备、开放端口与运行服务特征。',
      f: ['在线设备与 IP 列表', '开放端口探测', '服务说明备注'],
      u: ['输入自有网段范围', '运行扫描', '关闭不必要的开放端口'],
      n: '仅可扫描本人拥有或获得书面授权的网络。',
    },
  },
  'iot-hardware': {
    en: {
      d: 'IoT components reference: board pinouts, resistor/capacitor calculators, sensors, and MQTT telemetry.',
      f: ['ESP32, Arduino & RPi pinouts', 'Resistor, LED & battery calcs', 'Sensor-to-MQTT blueprint'],
      u: ['Select board or part', 'Check pinout & voltage limits', 'Prototype on breadboard safely'],
      n: 'Verify operating voltage before wiring. Mains AC (220V) must only be handled by licensed technicians.',
    },
    zh: {
      d: '物联网硬件参考：开发板引脚图、阻容计算、传感器及 MQTT 数据上报示例。',
      f: ['ESP32、Arduino 与树莓派引脚图', '电阻、LED 与电池计算器', '传感器 MQTT 上报示例'],
      u: ['选择开发板或元件', '核对引脚与耐压范围', '在面包板上安全测试'],
      n: '接线前务必核对工作电压，220V 强电仅由持证电工操作。',
    },
  },
  'cloud-server': {
    en: {
      d: 'Copy-ready Linux commands and configs for VPS setup, Docker, Nginx, SSL, and automated backups.',
      f: ['Linux & Docker commands', 'Nginx & SSL recipes', 'Server hardening & backup checklist'],
      u: ['Pick server topic', 'Run commands on your VPS', 'Test & document configuration'],
      n: 'Execute only on your own server and back up data before changing critical configs.',
    },
    zh: {
      d: '提供 VPS、Linux、Docker、Nginx、SSL 与服务器备份所需的即用型命令与配置模板。',
      f: ['Linux 与 Docker 常用命令', 'Nginx 与 SSL 配置', '服务器加固与备份清单'],
      u: ['选择服务器主题', '在自有服务器执行命令', '验证并归档配置'],
      n: '仅在自有服务器上执行，修改配置前请先做好快照备份。',
    },
  },
  'ai-data': {
    en: {
      d: 'Compact workspace for AI & data tasks: clean CSV datasets, compute summary stats, and compare models.',
      f: ['CSV dataset cleaning', 'Summary stats & charts', 'Model evaluation notes'],
      u: ['Prepare authorized dataset', 'Clean & normalize rows', 'Compare metrics and save report'],
      n: 'Never feed confidential personal data. Double-check AI insights before production use.',
    },
    zh: {
      d: '面向 AI 与数据处理的精简工作台：清洗 CSV 数据集、汇总统计图表并对比模型指标。',
      f: ['CSV 数据清洗', '统计摘要与图表', '模型评估笔记'],
      u: ['准备合法数据集', '清洗并规范字段', '对比指标并保存报告'],
      n: '切勿输入个人隐私或机密数据，使用前请复核分析结果。',
    },
  },
  'game-mod': {
    en: {
      d: 'Safe modding handbook for PC, PlayStation, and mobile: load orders, official mods, and save backups.',
      f: ['PC mod install & load order', 'Official PlayStation mod support', 'Mobile config & save backup'],
      u: ['Back up game saves', 'Install mods from trusted/official sources', 'Test & keep rollback path'],
      n: 'For owned offline games only. No online cheats, anti-cheat bypasses, or pirated APKs/games.',
    },
    zh: {
      d: '涵盖 PC、PlayStation 与手机的合规游戏 Mod 指南：加载顺序、官方模组与存档备份。',
      f: ['PC Mod 安装与加载顺序', 'PlayStation 官方模组与自定义', '手机端配置与存档备份'],
      u: ['先备份游戏存档', '从官方或可信源获取 Mod', '测试并保留回滚方案'],
      n: '仅限已购单机离线游戏，严禁联机作弊、绕过反作弊或使用盗版游戏。',
    },
  },
  'other-tools': {
    en: {
      d: 'Growing utility drawer outside the core 20 tools: calculators, converters, generators, and micro-helpers.',
      f: ['Handy micro-utilities in one hub', 'Fast utility filter', 'Continuously expanded list'],
      u: ['Open Other Tools card', 'Pick needed helper', 'Run and copy output'],
      n: 'New utilities are added incrementally. Read each tool’s notice before use.',
    },
    zh: {
      d: '除核心 20 款工具外的扩展实用百宝箱：计算器、转换器、生成器与各类小工具持续增加中。',
      f: ['一站式轻量小工具集合', '快捷搜索筛选', '持续更新扩展'],
      u: ['打开扩展工具卡片', '挑选需要的小工具', '运行并复制结果'],
      n: '工具持续迭代增加，使用前请查看对应说明。',
    },
  },
};

export function localizeTool(tool: ToolItem, lang: AppLang): ToolItem {
  if (lang === 'id') return tool;
  const tr = TOOL_TEXT_MAP[tool.id]?.[lang];
  const st = TOOL_STATUS_MAP[tool.st]?.[lang] ?? tool.st;
  const plat =
    lang === 'zh'
      ? tool.plat.replace('Ponsel', '手机')
      : tool.plat.replace('Ponsel', 'Mobile');
  if (!tr) {
    return { ...tool, st, plat };
  }
  return {
    ...tool,
    st,
    plat,
    d: tr.d,
    f: tr.f,
    u: tr.u,
    n: tr.n,
  };
}

export function getLocalizedTools(lang: AppLang): ToolItem[] {
  return TOOLS.map((t) => localizeTool(t, lang));
}

export function getLocalizedLead(lang: AppLang): string {
  if (lang === 'en') {
    return 'A catalog of 25 tools for software & APK, design, cybersecurity, analysis, OSINT, engineering, reverse engineering, editing, automation, and networking. Each tool includes clear notes, usage rules, and a custom preview.';
  }
  if (lang === 'zh') {
    return '收录涵盖软件与 APK、设计、网络安全、分析、OSINT、工程、逆向、剪辑、自动化与网络系统等领域的 25 款工具，每款均附详细说明、使用规范与预览图。';
  }
  return HERO_IDENTITY.lead;
}

export function getLocalizedUsageSteps(lang: AppLang): UsageStep[] {
  if (lang === 'en') {
    return [
      { title: 'Pick a tool', desc: 'Use category filters or search, then open Details to read what it does.' },
      { title: 'Check preview & notes', desc: 'Inspect the preview graphic, specific features, and legal notice carefully.' },
      { title: 'Run in a safe environment', desc: 'Always use an isolated VM or personal lab, especially for unknown files.' },
      { title: 'Save results', desc: 'Export findings to JSON or TXT, record issues, and patch weak spots.' },
    ];
  }
  if (lang === 'zh') {
    return [
      { title: '挑选工具', desc: '通过分类筛选或搜索框查找工具，点击详情查看核心用途。' },
      { title: '查看预览与须知', desc: '确认预览图、功能清单与合规声明是否符合需求。' },
      { title: '在安全环境中运行', desc: '处理未知或可疑文件时，务必使用隔离虚拟机或自有实验环境。' },
      { title: '保存并修复问题', desc: '将结果导出为 JSON 或 TXT，整理隐患并及时加固。' },
    ];
  }
  return USAGE_STEPS;
}

export function getLocalizedRules(lang: AppLang): RuleItem[] {
  if (lang === 'en') {
    return [
      { title: 'Permission first', desc: 'Use tools strictly on assets you own or hold written authorization to inspect.' },
      { title: 'Zero abuse', desc: 'Prohibited for spam, fraud, phishing, piracy, or attacks against any third party.' },
      { title: 'Respect privacy', desc: 'OSINT queries are for lawful public data only—never for stalking private individuals.' },
      { title: '(C) BSD License', desc: 'Code may be used and modified with copyright notice intact, provided as-is without warranty.' },
      { title: 'User responsibility', desc: 'Usage outcomes remain your responsibility. Always back up critical files beforehand.' },
      { title: 'Report issues', desc: 'Found a bug or abuse concern? Reach out through the official Contact section.' },
    ];
  }
  if (lang === 'zh') {
    return [
      { title: '授权优先', desc: '所有工具仅可用于自有资产或已取得书面许可的系统。' },
      { title: '禁止滥用', desc: '严禁用于垃圾信息、欺诈、钓鱼、盗版或攻击他人系统。' },
      { title: '尊重隐私', desc: 'OSINT 仅用于查询合法公开信息，禁止用于跟踪或骚扰个人。' },
      { title: '(C) BSD 许可', desc: '保留版权声明即可使用与修改代码，项目按原样提供，不附带任何担保。' },
      { title: '责任自负', desc: '使用结果由用户自行承担，操作关键数据前请务必做好备份。' },
      { title: '问题反馈', desc: '发现 Bug 或不当使用情况，请通过页面底部的官方联系方式反馈。' },
    ];
  }
  return RULES;
}

export function getLocalizedSecurityChecklist(lang: AppLang): string[] {
  if (lang === 'en') {
    return [
      'Inspect suspicious files inside an isolated virtual machine',
      'Verify SHA-256 hash before opening downloaded files',
      'Store bot tokens in environment variables, never in source code',
      'Verify payment webhook cryptographic signatures',
      'Enable 2FA on Telegram, email, and hosting panels',
      'Create regular backups and test restoration drills',
    ];
  }
  if (lang === 'zh') {
    return [
      '在完全隔离的虚拟机中检测可疑文件',
      '打开下载文件前校验 SHA-256 哈希值',
      '将机器人令牌保存在环境变量中，切勿硬编码进源码',
      '严格校验支付 Webhook 回调签名',
      '为 Telegram、邮箱与服务器面板开启两步验证 (2FA)',
      '定期备份重要数据并演练恢复流程',
    ];
  }
  return SECURITY_CHECKLIST;
}

export function getLocalizedTimeline(lang: AppLang): DevMilestone[] {
  if (lang === 'en') {
    return [
      { title: 'Blog v1', status: 'Released', tone: 'ok', desc: 'Seven themes, THREE.js backdrop, animated pet companion, and draggable AsyaAI mascot.' },
      { title: 'Blog v1.1', status: 'Released', tone: 'ok', desc: 'Synced navbar, smooth section scroll, official project links, marquee testimonials & tactile sound.' },
      { title: '25 tool previews & guides', status: 'Active', tone: 'go', desc: 'Every tool comes with custom SVG previews, specific features, steps, and safety notes.' },
      { title: 'Per-tool code tutorials', status: 'Planned', tone: 'plan', desc: 'Step-by-step walkthroughs with ready-to-copy implementation snippets.' },
      { title: 'Other Tools collection', status: 'Released', tone: 'ok', desc: 'Dedicated drawer card gathering extra utilities beyond the primary 20 tools.' },
      { title: 'CLI automation runner', status: 'Planned', tone: 'plan', desc: 'Run scans and generate reports directly from terminal pipelines.' },
    ];
  }
  if (lang === 'zh') {
    return [
      { title: 'Blog v1', status: '已发布', tone: 'ok', desc: '7 套主题、THREE.js 3D 场景以及可拖拽的 AsyaAI 互动助手。' },
      { title: 'Blog v1.1', status: '已发布', tone: 'ok', desc: '导航栏同步、丝滑视图切换、官方外链、评价弹幕墙与触控音效。' },
      { title: '25 款工具详情与预览', status: '进行中', tone: 'go', desc: '每款工具均配备专属预览图、核心功能列表、用法步骤与安全备注。' },
      { title: '逐工具代码实战教程', status: '规划中', tone: 'plan', desc: '提供手把手步骤讲解与可直接复制的脚本代码。' },
      { title: '扩展工具集合', status: '已发布', tone: 'ok', desc: '用独立百宝箱卡片收录除 20 款主力工具之外的实用辅助工具。' },
      { title: 'CLI 自动化版本', status: '规划中', tone: 'plan', desc: '支持在终端与定时任务中直接执行扫描与报告生成。' },
    ];
  }
  return DEV_TIMELINE;
}

export function getLocalizedContacts(lang: AppLang): ContactItem[] {
  if (lang === 'en') {
    return [
      {
        k: 'Author',
        v: 'https://sy1ah.pages.dev',
        b: 'Contact Author',
        d: 'Official author page for bug reports, tool suggestions, and usage inquiries.',
      },
      {
        k: 'AsyaAI Project',
        v: 'https://asyaai.pages.dev',
        b: 'Open AsyaAI',
        d: 'Launch the AsyaAI project site and interact directly with the AI.',
      },
    ];
  }
  if (lang === 'zh') {
    return [
      {
        k: '作者主页',
        v: 'https://sy1ah.pages.dev',
        b: '联系作者',
        d: '前往作者官方主页反馈 Bug、建议新工具或咨询使用问题。',
      },
      {
        k: 'AsyaAI 项目',
        v: 'https://asyaai.pages.dev',
        b: '打开 AsyaAI',
        d: '访问 AsyaAI 官方网站并直接与 AI 对话体验。',
      },
    ];
  }
  return CONTACTS;
}

export function getLocalizedAsyaTips(lang: AppLang): string[] {
  if (lang === 'en') {
    return [
      'Hi, I am AsyaAI. Welcome to the BSDblog 3D architectural world.',
      'Choose among 7 themes to transform city weather, building lighting, and lobby mood instantly.',
      'Click any tool card in the 3D gallery or Tools list to inspect previews and how-to steps.',
      'Always analyze suspicious files inside an isolated virtual machine.',
      'Only inspect systems you own or have written authorization to audit.',
      'All 25 tools across 17 categories are ready to explore.',
      'Check off the security habits under More > Security to view your score.',
      'Want to chat directly with me? Open asyaai.pages.dev inside the Projects zone.',
    ];
  }
  if (lang === 'zh') {
    return [
      '你好，我是 AsyaAI！欢迎来到 BSDblog 3D 建筑世界。',
      '切换 7 套主题可即时改变城市天气、大楼灯光与大厅氛围。',
      '点击 3D 画廊或工具列表中的卡片，即可查看详情与步骤指南。',
      '请务必在隔离虚拟机中检测未知或可疑文件。',
      '仅在自有系统或已获得书面授权的环境中运行安全工具。',
      '17 个分类共 25 款工具已全部就绪，等你探索。',
      '在 More > 安全清单中勾选习惯项即可查看安全评分。',
      '想直接和我聊天？前往 Projects 区域打开 asyaai.pages.dev。',
    ];
  }
  return ASYA_TIPS;
}
