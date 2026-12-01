export type ToolPreviewKind =
  | 'build'
  | 'tree'
  | 'design'
  | 'scan'
  | 'hex'
  | 'checklist'
  | 'chart'
  | 'sheet'
  | 'chat'
  | 'whois'
  | 'cards'
  | 'prompt'
  | 'calc'
  | 'cad'
  | 'code'
  | 'asm'
  | 'timeline'
  | 'flow'
  | 'net'
  | 'iot'
  | 'cloud'
  | 'ai'
  | 'game'
  | 'others';

export interface ToolItem {
  id: string;
  name: string;
  cat: string;
  kind: ToolPreviewKind;
  plat: string;
  st: string;
  d: string;
  f: string[];
  u: string[];
  n: string;
}

export interface ContactItem {
  k: string;
  v: string;
  b: string;
  d: string;
}

export interface TestimonialItem {
  n: string;
  t: string;
  at?: number;
}

export interface UsageStep {
  title: string;
  desc: string;
}

export interface RuleItem {
  title: string;
  desc: string;
}

export interface DevMilestone {
  title: string;
  status: string;
  tone: 'ok' | 'go' | 'plan';
  desc: string;
}

export const HERO_IDENTITY = {
  brand: 'BSDblog',
  legacyBrand: 'BAGASY1AHblog',
  path: 'C:\\BSD\\home> (C) BSD',
  lead: 'Katalog 25 tools untuk software dan APK, desain, keamanan siber, analisis, OSINT, engineering, reverse, editing, automasi, dan jaringan. Setiap tool punya penjelasan, aturan pakai, dan satu gambar preview.',
};

export const ROTATING_TOPICS = [
  'Analisis',
  'Reverse',
  'OSINT',
  'Automation',
  'Network',
  'Engineering',
  'Editing',
  'Programming',
  'Design',
  'CyberSecurity',
];

export const CATS: string[] = [
  'Software/APK',
  'Design',
  'CyberSecurity',
  'Analys',
  'BOT OSINT',
  'Technology',
  'Engineer',
  'Programming',
  'Reverse',
  'Editing',
  'Automation',
  'Network Sys',
  'IoT & Hardware',
  'Cloud & Server',
  'AI & Data',
  'Game Mod',
  'Other',
];

const LEGAL = 'Gunakan hanya pada aset milik sendiri atau dengan izin tertulis pemiliknya.';

export const TOOLS: ToolItem[] = [
  {
    id: 'software-builder',
    name: 'Software Builder',
    cat: 'Software/APK',
    kind: 'build',
    plat: 'Windows, Android',
    st: 'Aktif',
    d: 'Kerangka build untuk aplikasi desktop dan APK. Dependensi, kompilasi, tanda tangan, dan paket akhir berjalan dalam satu alur.',
    f: [
      'Template proyek Android dan desktop',
      'Penandanganan dengan keystore milik sendiri',
      'Log build yang bisa disimpan',
    ],
    u: [
      'Pilih template proyek',
      'Isi nama paket dan versi',
      'Jalankan build lalu ambil file APK',
    ],
    n: 'Gunakan hanya untuk aplikasi buatan sendiri.',
  },
  {
    id: 'apk-inspector',
    name: 'APK Inspector',
    cat: 'Software/APK',
    kind: 'tree',
    plat: 'Web, Python',
    st: 'Beta',
    d: 'Membaca manifest, izin, versi SDK, dan tanda tangan sebuah APK tanpa menjalankannya.',
    f: [
      'Daftar izin dan komponen',
      'Hash SHA-256 file',
      'Perbandingan dua versi APK',
    ],
    u: [
      'Unggah APK milik sendiri',
      'Baca ringkasan izin',
      'Bandingkan dengan versi sebelumnya',
    ],
    n: 'Periksa APK milik sendiri atau yang memang boleh kamu analisis.',
  },
  {
    id: 'design-builder',
    name: 'Design Builder',
    cat: 'Design',
    kind: 'design',
    plat: 'Web',
    st: 'Aktif',
    d: 'Penyusun palet warna, tipografi, dan tata letak untuk poster, banner, dan halaman web.',
    f: [
      'Palet otomatis dari satu warna',
      'Pasangan font siap pakai',
      'Ekspor PNG dan SVG',
    ],
    u: ['Pilih satu warna dasar', 'Atur tipografi', 'Ekspor hasil'],
    n: 'Pastikan gambar dan font yang kamu pakai berlisensi.',
  },
  {
    id: 'poster-studio',
    name: 'Poster Studio',
    cat: 'Design',
    kind: 'design',
    plat: 'Web',
    st: 'Beta',
    d: 'Pembuat poster dan konten visual dengan ukuran siap pakai untuk media sosial dan cetak.',
    f: [
      'Ukuran A4, A3, dan 1080 px',
      'Lapisan teks dan bentuk',
      'Ekspor PNG',
    ],
    u: ['Pilih ukuran kanvas', 'Susun teks dan gambar', 'Unduh hasilnya'],
    n: 'Pastikan gambar dan font yang kamu pakai berlisensi.',
  },
  {
    id: 'staticscan',
    name: 'StaticScan',
    cat: 'CyberSecurity',
    kind: 'scan',
    plat: 'Web',
    st: 'Aktif',
    d: 'Analisis statis satu file HTML: URL dan API, tanda phishing, logger, perintah berbahaya, penyimpanan, dan hash. File tidak dijalankan.',
    f: [
      'Temuan URL, API, dan storage',
      'Deteksi pola phishing dan logger',
      'Ekspor JSON, TXT, RAW, dan Preview',
    ],
    u: ['Pilih file HTML', 'Baca daftar temuan', 'Ekspor laporan'],
    n: 'Analisis berjalan statis. Tetap buka sampel mencurigakan hanya di mesin virtual.',
  },
  {
    id: 'malware-analyzer',
    name: 'Malware Analyzer',
    cat: 'CyberSecurity',
    kind: 'hex',
    plat: 'Windows, Linux',
    st: 'Aktif',
    d: 'Pemeriksaan defensif untuk file mencurigakan: string, hash, dan indikator ransomware pada sampel yang kamu berhak analisis.',
    f: [
      'Hash MD5, SHA-1, dan SHA-256',
      'Ekstraksi string dan URL',
      'Catatan indikator (IOC)',
    ],
    u: [
      'Siapkan mesin virtual terisolasi',
      'Muat sampel',
      'Salin IOC ke laporan',
    ],
    n: 'Jangan menjalankan sampel di komputer utama.',
  },
  {
    id: 'hardening-checklist',
    name: 'Hardening Checklist',
    cat: 'CyberSecurity',
    kind: 'checklist',
    plat: 'Web',
    st: 'Beta',
    d: 'Daftar periksa pengerasan untuk server, situs, dan bot: header, token, izin file, dan pembaruan.',
    f: ['Checklist per kategori', 'Skor kepatuhan', 'Catatan perbaikan'],
    u: [
      'Pilih target milik sendiri',
      'Centang item yang sudah aman',
      'Kerjakan item yang tersisa',
    ],
    n: LEGAL,
  },
  {
    id: 'log-analyzer',
    name: 'Log Analyzer',
    cat: 'Analys',
    kind: 'chart',
    plat: 'Web, Python',
    st: 'Beta',
    d: 'Membaca log server dan aplikasi untuk menemukan lonjakan error, IP berulang, dan pola waktu.',
    f: [
      'Grafik error per jam',
      'Peringkat IP dan path',
      'Filter rentang waktu',
    ],
    u: [
      'Tempel atau unggah log',
      'Pilih rentang waktu',
      'Lihat grafik dan peringkat',
    ],
    n: 'Hapus data pribadi dari log sebelum dibagikan.',
  },
  {
    id: 'excel-powerbi-kit',
    name: 'Excel & PowerBI Kit',
    cat: 'Analys',
    kind: 'sheet',
    plat: 'Excel, Power BI',
    st: 'Aktif',
    d: 'Kumpulan rumus, template, dan dashboard untuk laporan kerja di Excel dan Power BI.',
    f: ['Template RAB dan laporan', 'Rumus siap salin', 'Dashboard contoh'],
    u: [
      'Pilih template',
      'Ganti data contoh dengan datamu',
      'Simpan dan bagikan',
    ],
    n: 'Cek kembali rumus dengan data nyata sebelum dipakai untuk keputusan.',
  },
  {
    id: 'bot-telegram-osint',
    name: 'Bot Telegram OSINT',
    cat: 'BOT OSINT',
    kind: 'chat',
    plat: 'Telegram, Python',
    st: 'Aktif',
    d: 'Bot Telegram untuk pencarian informasi publik yang legal: domain, WHOIS, dan SSL, dengan menu dua kolom.',
    f: [
      'Perintah domain, WHOIS, dan SSL',
      'Menu dua kolom',
      'Sistem Diamond dan pembayaran QRIS',
    ],
    u: [
      'Buka bot di Telegram',
      'Pilih menu pencarian',
      'Kirim domain yang ingin dicek',
    ],
    n: 'Hanya data publik. Dilarang untuk menguntit atau melacak orang pribadi.',
  },
  {
    id: 'domain-ssl-inspector',
    name: 'Domain & SSL Inspector',
    cat: 'BOT OSINT',
    kind: 'whois',
    plat: 'Web, CLI',
    st: 'Beta',
    d: 'Mengecek masa berlaku sertifikat SSL, rekaman DNS, dan data registrasi domain.',
    f: ['Masa berlaku SSL', 'DNS A, MX, dan TXT', 'Riwayat pembaruan'],
    u: ['Masukkan domain', 'Baca hasilnya', 'Atur pengingat perpanjangan'],
    n: 'Hanya data publik. Tidak untuk melacak orang pribadi.',
  },
  {
    id: 'practical-tech',
    name: 'Practical Tech',
    cat: 'Technology',
    kind: 'cards',
    plat: 'Web',
    st: 'Aktif',
    d: 'Panduan praktis teknologi dengan cheatsheet bahasa pemrograman dan tools harian.',
    f: ['Cheatsheet ringkas', 'Tema warna dinamis', 'Tautan ke tutorial'],
    u: [
      'Cari topik',
      'Buka cheatsheet',
      'Salin perintah yang dibutuhkan',
    ],
    n: 'Periksa perintah di lingkungan uji sebelum dipakai di server nyata.',
  },
  {
    id: 'ai-prompt-lab',
    name: 'AI Prompt Lab',
    cat: 'Technology',
    kind: 'prompt',
    plat: 'Web',
    st: 'Beta',
    d: 'Kumpulan prompt dan pola kerja AI untuk menulis, koding, dan analisis, lengkap dengan contoh hasil.',
    f: [
      'Pustaka prompt per tugas',
      'Template dengan variabel',
      'Catatan kapan tidak cocok dipakai',
    ],
    u: [
      'Pilih tugas',
      'Isi variabel di template',
      'Salin prompt ke asisten AI',
    ],
    n: 'Periksa kembali jawaban AI sebelum dipakai untuk hal penting.',
  },
  {
    id: 'engineer-tools',
    name: 'Engineer Tools',
    cat: 'Engineer',
    kind: 'calc',
    plat: 'Web',
    st: 'Aktif',
    d: 'Kalkulator dan referensi teknik untuk listrik, elektronik, mekanik, dan sipil dalam satu halaman bertab.',
    f: [
      'Elektrikal: ampere, motor, HVAC, freon',
      'Elektronik: ESP32, Arduino, Raspberry Pi, baterai',
      'Mekanikal dan sipil: kecepatan, bensin, RAB',
    ],
    u: [
      'Pilih tab bidang',
      'Isi nilai yang diketahui',
      'Baca hasil dan simpan',
    ],
    n: 'Hasil hitung adalah perkiraan. Verifikasi dengan standar dan ahli di lapangan.',
  },
  {
    id: 'autocad-helper',
    name: 'AutoCAD Helper',
    cat: 'Engineer',
    kind: 'cad',
    plat: 'AutoCAD',
    st: 'Beta',
    d: 'Pintasan perintah, blok, dan skrip untuk mempercepat gambar teknik.',
    f: [
      'Daftar perintah dan alias',
      'Contoh skrip SCR',
      'Template layer standar',
    ],
    u: [
      'Pilih topik gambar',
      'Salin perintah atau skrip',
      'Tempel ke AutoCAD',
    ],
    n: 'Uji skrip pada salinan gambar sebelum dipakai di gambar kerja.',
  },
  {
    id: 'snippet-hub',
    name: 'Snippet Hub',
    cat: 'Programming',
    kind: 'code',
    plat: 'Web',
    st: 'Beta',
    d: 'Pustaka potongan kode Python, JavaScript, dan Bash yang sudah diuji, lengkap dengan penjelasan.',
    f: ['Python, JavaScript, dan Bash', 'Pencarian cepat', 'Tombol salin'],
    u: ['Cari snippet', 'Baca penjelasannya', 'Salin ke proyekmu'],
    n: 'Baca kode sebelum menjalankannya di proyek nyata.',
  },
  {
    id: 'reverse-workbench',
    name: 'Reverse Workbench',
    cat: 'Reverse',
    kind: 'asm',
    plat: 'Windows, Linux',
    st: 'Beta',
    d: 'Ruang kerja untuk membaca disassembly, string, dan struktur biner milik sendiri atau soal CTF.',
    f: [
      'Tampilan disassembly',
      'Daftar fungsi dan string',
      'Catatan per alamat',
    ],
    u: ['Muat biner yang sah', 'Telusuri fungsi', 'Catat temuan'],
    n: 'Reverse engineering hanya untuk biner milik sendiri, riset yang sah, atau CTF. Tidak untuk pembajakan.',
  },
  {
    id: 'video-editing-kit',
    name: 'Video Editing Kit',
    cat: 'Editing',
    kind: 'timeline',
    plat: 'Windows, Android',
    st: 'Aktif',
    d: 'Preset dan panduan editing video bergaya jedag-jedug, sinematik, dan transisi.',
    f: ['Preset transisi', 'Gaya sinematik', 'Template ritme beat'],
    u: [
      'Pilih gaya',
      'Terapkan preset ke timeline',
      'Sesuaikan ritme dengan musik',
    ],
    n: 'Pakai musik dan klip yang kamu punya haknya.',
  },
  {
    id: 'automation-scan',
    name: 'Automation Scan',
    cat: 'Automation',
    kind: 'flow',
    plat: 'Python, Linux',
    st: 'Aktif',
    d: 'Perangkai tugas otomatis: jadwal pemindaian, laporan, dan notifikasi.',
    f: ['Pemicu terjadwal', 'Laporan otomatis', 'Notifikasi ke Telegram'],
    u: [
      'Tentukan pemicu',
      'Pilih tugas pemindaian',
      'Atur tujuan notifikasi',
    ],
    n: LEGAL,
  },
  {
    id: 'networkscan',
    name: 'NetworkScan',
    cat: 'Network Sys',
    kind: 'net',
    plat: 'Windows, Linux',
    st: 'Aktif',
    d: 'Pemindaian jaringan milik sendiri: perangkat aktif, port terbuka, dan layanan yang berjalan.',
    f: ['Daftar perangkat dan IP', 'Port terbuka', 'Catatan layanan'],
    u: [
      'Masukkan rentang IP milikmu',
      'Jalankan pemindaian',
      'Tutup port yang tidak perlu',
    ],
    n: 'Pindai hanya jaringan milik sendiri atau dengan izin tertulis.',
  },
  {
    id: 'iot-hardware',
    name: 'IoT & Hardware',
    cat: 'IoT & Hardware',
    kind: 'iot',
    plat: 'ESP32, Arduino, Raspberry Pi',
    st: 'Baru',
    d: 'Referensi komponen dan perangkat IoT: pinout board, nilai resistor dan kapasitor, sensor, serta alur data MQTT dari perangkat ke dasbor.',
    f: [
      'Pinout ESP32, Arduino, dan Raspberry Pi',
      'Kalkulator resistor, LED, dan baterai',
      'Contoh alur sensor dan MQTT',
    ],
    u: [
      'Pilih board atau komponen',
      'Baca pinout dan batas tegangan',
      'Rangkai di breadboard lalu uji',
    ],
    n: 'Cek tegangan kerja komponen sebelum menyambung. Listrik PLN 220 V hanya dikerjakan teknisi berwenang.',
  },
  {
    id: 'cloud-server',
    name: 'Cloud & Server',
    cat: 'Cloud & Server',
    kind: 'cloud',
    plat: 'Linux, Docker, VPS',
    st: 'Baru',
    d: 'Panduan dan perintah siap salin untuk menyiapkan server: VPS, Linux, Docker, Nginx, SSL, dan pencadangan.',
    f: [
      'Perintah Linux dan Docker siap salin',
      'Konfigurasi Nginx dan SSL',
      'Checklist pengerasan dan cadangan server',
    ],
    u: [
      'Pilih topik server',
      'Salin perintah ke server milikmu',
      'Uji lalu catat konfigurasinya',
    ],
    n: 'Jalankan perintah hanya di server milik sendiri, dan buat cadangan sebelum mengubah konfigurasi.',
  },
  {
    id: 'ai-data',
    name: 'AI & Data',
    cat: 'AI & Data',
    kind: 'ai',
    plat: 'Web, Python',
    st: 'Baru',
    d: 'Ruang kerja ringkas untuk AI dan data: merapikan dataset, membuat ringkasan statistik, dan membandingkan hasil model.',
    f: [
      'Pembersihan data CSV',
      'Ringkasan statistik dan grafik',
      'Catatan evaluasi model',
    ],
    u: [
      'Siapkan dataset yang boleh kamu pakai',
      'Bersihkan dan ringkas datanya',
      'Bandingkan hasil lalu simpan laporan',
    ],
    n: 'Jangan memakai data pribadi atau rahasia. Periksa kembali hasil AI sebelum dipakai.',
  },
  {
    id: 'game-mod',
    name: 'Game Mod',
    cat: 'Game Mod',
    kind: 'game',
    plat: 'PC, PlayStation, Ponsel',
    st: 'Baru',
    d: 'Panduan modding game PC, PlayStation, dan ponsel: memasang mod, mengatur urutan muat, dan mencadangkan save, khusus untuk game milik sendiri.',
    f: [
      'Pemasangan mod dan urutan muat di PC',
      'Mod resmi dan kustomisasi bawaan di PlayStation',
      'Pengaturan dan cadangan save di ponsel',
    ],
    u: [
      'Cadangkan save game',
      'Pasang mod dari sumber resmi atau tepercaya',
      'Uji, dan siapkan cara kembali ke versi asli',
    ],
    n: 'Hanya untuk game offline milik sendiri. Dilarang cheat di game online, bypass anti-cheat, atau memakai APK dan game bajakan.',
  },
  {
    id: 'other-tools',
    name: 'Other Tools',
    cat: 'Other',
    kind: 'others',
    plat: 'Web',
    st: 'Baru',
    d: 'Koleksi tool tambahan di luar 20 tool utama: kalkulator, konverter, generator, dan utilitas kecil lain yang terus bertambah.',
    f: [
      'Utilitas kecil dalam satu tempat',
      'Pencarian cepat antar tool',
      'Daftar bertambah secara berkala',
    ],
    u: [
      'Buka kartu Other Tools',
      'Pilih utilitas yang dibutuhkan',
      'Jalankan lalu salin hasilnya',
    ],
    n: 'Tool baru ditambahkan bertahap. Baca catatan tiap tool sebelum dipakai.',
  },
];

export const USAGE_STEPS: UsageStep[] = [
  {
    title: 'Pilih tool',
    desc: 'Gunakan filter kategori atau kolom cari, lalu buka Detail untuk membaca fungsinya.',
  },
  {
    title: 'Cek preview dan catatan',
    desc: 'Lihat gambar preview, fitur, dan catatan legal. Pastikan kebutuhanmu sesuai.',
  },
  {
    title: 'Jalankan di lingkungan aman',
    desc: 'Gunakan mesin virtual atau laboratorium sendiri, terutama untuk file yang belum dikenal.',
  },
  {
    title: 'Simpan hasil',
    desc: 'Ekspor laporan ke JSON atau TXT, catat temuan, lalu perbaiki bagian yang rentan.',
  },
];

export const RULES: RuleItem[] = [
  {
    title: 'Izin dulu',
    desc: 'Gunakan tool hanya pada aset milik sendiri atau dengan izin tertulis dari pemiliknya.',
  },
  {
    title: 'Tanpa penyalahgunaan',
    desc: 'Dilarang untuk spam, penipuan, phishing, pembajakan, atau serangan ke pihak lain.',
  },
  {
    title: 'Hormati privasi',
    desc: 'Pencarian OSINT hanya untuk data publik dan tujuan yang sah. Tidak untuk menguntit orang pribadi.',
  },
  {
    title: 'Lisensi (C) BSD',
    desc: 'Kode boleh dipakai dan diubah selama hak cipta dicantumkan. Tidak ada garansi dalam bentuk apa pun.',
  },
  {
    title: 'Tanggung jawab pengguna',
    desc: 'Hasil pemakaian menjadi tanggung jawab pengguna. Buat cadangan sebelum mengubah data penting.',
  },
  {
    title: 'Laporkan masalah',
    desc: 'Menemukan bug atau penyalahgunaan? Kirim laporan lewat kontak di bagian bawah halaman.',
  },
];

export const SECURITY_CHECKLIST: string[] = [
  'Analisis file mencurigakan di mesin virtual terisolasi',
  'Cek hash SHA-256 sebelum membuka file unduhan',
  'Simpan token bot di environment variable, bukan di kode',
  'Verifikasi signature webhook pembayaran',
  'Aktifkan 2FA di akun Telegram, email, dan hosting',
  'Buat cadangan data dan uji pemulihannya',
];

export const DEV_TIMELINE: DevMilestone[] = [
  {
    title: 'Blog v1',
    status: 'Rilis',
    tone: 'ok',
    desc: 'Tujuh tema, latar THREE.js, kucing animasi, dan maskot AsyaAI yang bisa digeser.',
  },
  {
    title: 'Blog v1.1',
    status: 'Rilis',
    tone: 'ok',
    desc: 'Navbar disinkronkan, scroll antar bagian terkendali, kontak dan proyek mengarah ke situs sendiri, testimoni dan suara sentuhan ditambahkan.',
  },
  {
    title: 'Detail dan preview 25 tools',
    status: 'Berjalan',
    tone: 'go',
    desc: 'Setiap tool mendapat gambar preview, fitur, cara pakai, dan catatan keamanan.',
  },
  {
    title: 'Tutorial kode per tool',
    status: 'Rencana',
    tone: 'plan',
    desc: 'Panduan langkah demi langkah dengan potongan kode yang bisa disalin.',
  },
  {
    title: 'Koleksi Other Tools',
    status: 'Rilis',
    tone: 'ok',
    desc: 'Kartu Other Tools menampung tool tambahan di luar 20 tool utama.',
  },
  {
    title: 'Versi CLI untuk otomasi',
    status: 'Rencana',
    tone: 'plan',
    desc: 'Jalankan pemindaian dan laporan dari terminal untuk dipasang di jadwal otomatis.',
  },
];

export const CONTACTS: ContactItem[] = [
  {
    k: 'Author',
    v: 'https://sy1ah.pages.dev',
    b: 'Hubungi author',
    d: 'Halaman author untuk laporan bug, saran tool baru, dan pertanyaan penggunaan.',
  },
  {
    k: 'Proyek AsyaAI',
    v: 'https://asyaai.pages.dev',
    b: 'Buka AsyaAI',
    d: 'Buka proyek AsyaAI dan berinteraksi langsung di situsnya.',
  },
];

export const TESTIMONIALS: TestimonialItem[] = [
  { n: 'Raka', t: 'Preview tiap tool jelas, jadi tidak perlu membuka satu per satu.' },
  { n: 'Dinda', t: 'Tema Sakura Dusk paling nyaman dipakai malam hari.' },
  { n: 'Fikri', t: 'Checklist keamanannya simpel dan langsung bisa dipraktikkan.' },
  { n: 'Salsa', t: 'Kucing di pojok bikin halamannya terasa hidup.' },
  { n: 'Bima', t: 'APK Inspector cocok untuk cek izin aplikasi sebelum dipasang.' },
  { n: 'Nadia', t: 'Robot AsyaAI lucu, bisa digeser ke mana saja.' },
  { n: 'Yoga', t: 'Aturan pakainya tegas soal izin dan aset milik sendiri. Bagus.' },
  { n: 'Lestari', t: 'Filter kategorinya cepat, tool-nya mudah dicari.' },
  { n: 'Andi', t: 'Tema Emerald Terminal pas untuk suasana analisis log.' },
  { n: 'Putri', t: 'Halamannya ringan dan tetap lancar dibuka di HP.' },
];

export const ASYA_TIPS: string[] = [
  'Halo, aku AsyaAI. Selamat datang di dunia arsitektur BSDblog.',
  'Pilih 7 tema di panel Tema untuk mengubah atmosfer kota, gedung, dan lobi secara langsung.',
  'Klik kartu tool di galeri 3D atau daftar Tools untuk melihat preview dan panduan pakainya.',
  'Analisis file mencurigakan hanya di mesin virtual terisolasi.',
  'Pakai tool hanya pada aset milik sendiri atau dengan izin tertulis.',
  'Terdapat 25 tools dalam 17 kategori yang siap dieksplorasi.',
  'Centang daftar keamanan di zona More > Security untuk melihat skor kebiasaanmu.',
  'Mau ngobrol langsung denganku? Kunjungi asyaai.pages.dev di zona Projects.',
];
