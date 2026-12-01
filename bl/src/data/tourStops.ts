import type { AppLang } from './i18n';

export interface GuidedTourStop {
  id: string;
  pos: [number, number, number];
  look: [number, number, number];
  viaPos?: [number, number, number];
  fov: number;
  durationSec: number;
  dwellSec: number;
  floorLabel: Record<AppLang, string>;
  title: Record<AppLang, string>;
  caption: Record<AppLang, string>;
}

export const GUIDED_TOUR_STOPS: readonly GuidedTourStop[] = [
  {
    id: 'tour-aula',
    pos: [0, 4.3, 6.2],
    look: [0, 4.7, -12.0],
    fov: 58,
    durationSec: 1.85,
    dwellSec: 4.5,
    floorLabel: {
      id: 'Lantai 1 · Aula',
      en: 'Floor 1 · Hall',
      zh: '1楼 · 主大厅',
    },
    title: {
      id: 'Aula Utama & Atrium Lobi',
      en: 'Main Hall & Lobby Atrium',
      zh: '主大厅与中庭核心',
    },
    caption: {
      id: 'Pusat lobi BSDblog dengan instalasi kristal kinetik, portal navigasi interaktif, dan papan LABAGASY1AHDEV.',
      en: 'Central BSDblog atrium featuring the kinetic crystal core, interactive zone portals, and LABAGASY1AHDEV signage.',
      zh: 'BSDblog 核心大厅，设有动态晶体装置、交互式分区传送门与实验室主墙标识。',
    },
  },
  {
    id: 'tour-rseepsion',
    pos: [-2.0, 3.3, 2.4],
    look: [-5.3, 2.5, -3.5],
    fov: 54,
    durationSec: 1.65,
    dwellSec: 4.2,
    floorLabel: {
      id: 'Lantai 1 · Resepsionis',
      en: 'Floor 1 · Reception',
      zh: '1楼 · 前台接待区',
    },
    title: {
      id: 'Meja Resepsionis & Layanan Tamu',
      en: 'Reception Desk & Guest Concierge',
      zh: '前台接待与访客服务台',
    },
    caption: {
      id: 'Meja layanan resepsionis akrilik di lobi depan yang menyambut staf dan pengunjung setiap saat.',
      en: 'Illuminated acrylic concierge counter welcoming arriving guests and coordinating lobby visits.',
      zh: '采用发光亚克力护栏的前台接待区，全天候迎接到访宾客与工作人员。',
    },
  },
  {
    id: 'tour-pc-galeri-tamu',
    pos: [-11.5, 3.7, 7.6],
    look: [-20.0, 2.3, 1.4],
    fov: 60,
    durationSec: 1.85,
    dwellSec: 4.5,
    floorLabel: {
      id: 'Lantai 1 · Galeri & Tamu',
      en: 'Floor 1 · Gallery & Lounge',
      zh: '1楼 · 西区办公与客座',
    },
    title: {
      id: 'PC Galeri Barat & Sofa Tamu',
      en: 'West Gallery PC & Guest Sofa Lounge',
      zh: '西侧画廊电脑工位与访客沙发区',
    },
    caption: {
      id: 'Area workstation PC galeri barat lengkap dengan sofa santai pengunjung dan meja kopi.',
      en: 'West wing gallery PC workstation paired with plush visitor lounge sofas and walnut coffee table.',
      zh: '西翼画廊工作站与舒适访客沙发休息区，营造轻松优雅的交流空间。',
    },
  },
  {
    id: 'tour-toolcard',
    pos: [-11.6, 4.55, -12.0],
    look: [-27.8, 4.55, -12.0],
    fov: 62,
    durationSec: 1.8,
    dwellSec: 4.8,
    floorLabel: {
      id: 'Lantai 1 · Sayap Barat',
      en: 'Floor 1 · West Wing',
      zh: '1楼 · 西翼工具展区',
    },
    title: {
      id: 'Amphitheater 25 Tool Cards',
      en: '25 Tool Cards Amphitheater',
      zh: '25款工具环形展示厅',
    },
    caption: {
      id: 'Susunan 25 kartu tools melengkung dalam 17 kategori yang menghadap langsung secara interaktif.',
      en: 'Curved showcase wall displaying all 25 BSDblog tools across 17 specialized categories.',
      zh: '弧形陈列墙展示跨越17个专业分类的25张交互式工具卡片。',
    },
  },
  {
    id: 'tour-bar',
    pos: [17.8, 3.6, 4.2],
    look: [27.5, 2.2, 4.4],
    viaPos: [4.5, 3.8, 2.8],
    fov: 58,
    durationSec: 2.1,
    dwellSec: 4.6,
    floorLabel: {
      id: 'Lantai 1 · Coffee Bar',
      en: 'Floor 1 · Coffee Bar',
      zh: '1楼 · 咖啡吧休闲区',
    },
    title: {
      id: 'Coffee Bar & Area Santai Timur',
      en: 'Guest Coffee Bar & East Lounge',
      zh: '访客咖啡吧与东侧休息室',
    },
    caption: {
      id: 'Konter kopi L-shape lengkap dengan mesin espresso, menu LED, kursi bar, dan staf barista.',
      en: 'Full L-shaped espresso counter with glowing menu board, high stools, and resident barista.',
      zh: '配备意式浓缩机、发光菜单牌与高脚吧凳的L型咖啡吧台，由专属咖啡师服务。',
    },
  },
  {
    id: 'tour-robot',
    pos: [12.4, 4.0, -7.8],
    look: [22.4, 3.2, -12.2],
    fov: 56,
    durationSec: 1.75,
    dwellSec: 4.6,
    floorLabel: {
      id: 'Lantai 1 · Sayap Timur',
      en: 'Floor 1 · East Wing',
      zh: '1楼 · 东翼机器人展台',
    },
    title: {
      id: 'Pavilion Robot AsyaAI 3D',
      en: 'AsyaAI 3D Robot Pavilion',
      zh: 'AsyaAI 3D机器人展区',
    },
    caption: {
      id: 'Maskot patung robot AsyaAI beranimasi di atas panggung bundar lengkap dengan panel proyek interaktif.',
      en: 'Animated 3D AsyaAI sculpture on its illuminated stage beside the interactive project portal slab.',
      zh: '环形发光舞台上的动态 AsyaAI 3D机器人雕塑与交互式项目展示牌。',
    },
  },
  {
    id: 'tour-pc-lead-sup',
    pos: [23.8, 3.5, -24.8],
    look: [32.0, 2.2, -25.1],
    fov: 56,
    durationSec: 1.75,
    dwellSec: 4.4,
    floorLabel: {
      id: 'Lantai 1 · Timur Laut',
      en: 'Floor 1 · NE Operations',
      zh: '1楼 · 东北运维办公区',
    },
    title: {
      id: 'Meja PC Lead Engineer & Support',
      en: 'Lead Engineer & Support Workstations',
      zh: '首席工程师与技术支持工位',
    },
    caption: {
      id: 'Stasiun komputer sejajar di sudut timur laut tempat Lead Engineer dan Support Ops berkolaborasi.',
      en: 'Parallel dual workstations in the northeast wing where Lead Engineering and Support Ops operate.',
      zh: '位于东北角的双联并行电脑工位，首席工程师与运维支持在此协同工作。',
    },
  },
  {
    id: 'tour-devtool',
    pos: [-21.8, 3.5, -30.2],
    look: [-20.5, 2.3, -38.8],
    viaPos: [-12.0, 3.6, -20.5],
    fov: 62,
    durationSec: 2.2,
    dwellSec: 4.6,
    floorLabel: {
      id: 'Lantai 1 · Ruang DevTool',
      en: 'Floor 1 · DevTool Room',
      zh: '1楼 · DevTool 研发室',
    },
    title: {
      id: 'Ruang DevTool & 6 Workstation PC',
      en: 'DevTool Lab & 6 PC Stations',
      zh: 'DevTool 研发实验室与6组工位',
    },
    caption: {
      id: 'Laboratorium pengembangan dengan 6 unit meja komputer, sofa sudut barat laut, dan pintu kaca otomatis.',
      en: 'Glass-walled developer laboratory equipped with 6 workstations, corner sofa, and L-stair access.',
      zh: '透明玻璃研发室，内设6组高性能电脑工位、转角沙发与通往二层仓库的楼梯。',
    },
  },
  {
    id: 'tour-more',
    pos: [0, 3.5, -26.8],
    look: [0, 2.4, -36.5],
    viaPos: [-10.0, 3.6, -20.2],
    fov: 60,
    durationSec: 2.1,
    dwellSec: 4.6,
    floorLabel: {
      id: 'Lantai 1 · Ruang More',
      en: 'Floor 1 · More Room',
      zh: '1楼 · More 创作室',
    },
    title: {
      id: 'Ruang More & Studio Author',
      en: 'More Studio & Author Operations',
      zh: 'More 创作空间与作者工作室',
    },
    caption: {
      id: 'Ruang tengah lantai 1 bebas kolom dengan 4 stasiun PC, tim keamanan siber, dan akses ke lantai 2.',
      en: 'Column-free central room with 4 PC desks, security analyst station, and glass stairway to Floor 2.',
      zh: '无柱式中央创作室，设有4组电脑工位、安全分析席及通往二层会议区的楼梯。',
    },
  },
  {
    id: 'tour-cloud1',
    pos: [21.5, 3.5, -31.2],
    look: [21.5, 2.5, -40.2],
    viaPos: [11.5, 3.6, -24.2],
    fov: 62,
    durationSec: 2.15,
    dwellSec: 4.8,
    floorLabel: {
      id: 'Lantai 1 · Cloud Lantai 1',
      en: 'Floor 1 · Cloud Room F1',
      zh: '1楼 · 云计算核心机房',
    },
    title: {
      id: 'Ruang Cloud 1 & Rack Server 4-Unit',
      en: 'Cloud Bay F1 & 4-Unit Server Rack',
      zh: '1楼云机房与四联服务器机柜',
    },
    caption: {
      id: 'Pusat rak server 4-unit terpadu, panel listrik tegangan tinggi, dan jalur data UV di balik dinding plat besi.',
      en: 'Integrated 4-unit server bay, high-voltage electrical cabinet, and animated UV data conduits.',
      zh: '集成四联服务器机柜、高压配电箱与动态UV数据通道的工业穿孔钢板机房。',
    },
  },
  {
    id: 'tour-cloud2',
    pos: [27.4, 14.6, -36.7],
    look: [18.4, 14.3, -36.7],
    viaPos: [29.8, 10.6, -31.8],
    fov: 62,
    durationSec: 2.25,
    dwellSec: 4.8,
    floorLabel: {
      id: 'Lantai 2 · Cloud Lantai 2',
      en: 'Floor 2 · Cloud Bay F2',
      zh: '2楼 · 云机房二层',
    },
    title: {
      id: 'Cloud Lantai 2 & 8 Klaster Server Front2Front',
      en: 'Floor 2 Cloud & 8 Front2Front Server Cluster',
      zh: '2楼云机房与8组面对面服务器阵列',
    },
    caption: {
      id: 'Naik tangga L sudut tenggara menuju 8 rak server simetris berhadapan horizontal lengkap dengan sambungan pipa gantung 1/1 ke plafon.',
      en: 'Ascending the SE L-staircase to 8 symmetrical horizontal front-to-front racks with dedicated 1-to-1 overhead hanging ceiling pipes.',
      zh: '沿东南角L型楼梯登上二层，观览8组水平并排面对面部署的服务器及一对一顶棚吊管连接。',
    },
  },
  {
    id: 'tour-mejalaptop',
    pos: [2.4, 14.6, -26.6],
    look: [-0.4, 12.8, -33.2],
    fov: 60,
    durationSec: 2.0,
    dwellSec: 5.0,
    floorLabel: {
      id: 'Lantai 2 · Studio More',
      en: 'Floor 2 · More Meeting',
      zh: '2楼 · More 会议工作室',
    },
    title: {
      id: 'Meja Laptop Konferensi & Papan Tulis',
      en: 'Conference Laptop Table & Whiteboard',
      zh: '2楼会议笔记本长桌与白板区',
    },
    caption: {
      id: 'Meja rapat besar dengan 10 unit laptop terbuka, unit HP, proyektor lebar, papan tulis putih, dan mini bar.',
      en: 'Expansive conference table with 10 open laptops, smartphones, giant projector, whiteboard, and mini bar.',
      zh: '配备10台笔记本电脑、手机终端、巨幕投影、全景白板与迷你咖啡吧的二层协作空间。',
    },
  },
  {
    id: 'tour-gudang',
    pos: [-14.2, 14.6, -32.6],
    look: [-24.6, 12.8, -37.8],
    viaPos: [-11.4, 13.8, -34.0],
    fov: 60,
    durationSec: 2.0,
    dwellSec: 5.0,
    floorLabel: {
      id: 'Lantai 2 · Ruang Gudang',
      en: 'Floor 2 · Warehouse',
      zh: '2楼 · 仓储与物流夹层',
    },
    title: {
      id: 'Ruang Gudang & Rak Logistik Lantai 2',
      en: 'Floor 2 Warehouse & Storage Racks',
      zh: '2楼工业货架仓储与设备区',
    },
    caption: {
      id: 'Melewati pintu kaca lantai 2 menuju jajaran rak industri, palet kardus, kulkas, dispenser, TV & konsol.',
      en: 'Entering through the Floor 2 connecting door into lined warehouse racks, cargo pallets, fridge, and lounge gear.',
      zh: '穿过二层连通玻璃门抵达仓储区，涵盖重型货架、托盘纸箱、双门冰箱、饮水机及娱乐设备。',
    },
  },
];
