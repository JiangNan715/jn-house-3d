/* 平面与构件数据：单位米，x 向东，z 向南（+z 为房屋正面），y 向上 */
export const SHELL = { w: 13.0, d: 10.8, ext: 0.24, int: 0.12 };
export const H = 3.15;          // 层高（地面到地面）
export const WALL_H = 2.91;     // 墙净高
export const SLAB = 0.24;       // 楼板厚
export const LEVELS = [0, 3.15, 6.3, 9.45];
export const STAIR = {
  x0: -1.74, x1: 0.54,
  zStart: -0.9, zLanding: -2.98, zEnd: -5.16,
  laneW: 1.04, gap: 0.2,
  risers: 18, tread: 0.26,
};
export const CORRIDOR = { x0: 0.66, x1: 1.74, z0: -5.16, z1: -0.9 };

const E = SHELL.ext;
const I = SHELL.int;

/** 轴对齐墙：dir='x' 沿 x 走向（at 为 z 坐标），dir='z' 沿 z 走向（at 为 x 坐标） */
export function wall(dir, at, from, to, t = I, openings = [], h = WALL_H) {
  return { dir, at, from, to, t, openings, h };
}
/** 洞口：from/to 为沿墙方向的绝对坐标 */
export function op(from, to, bottom, top, kind = 'door', extra = {}) {
  return { from, to, bottom, top, kind, ...extra };
}
export const win = (from, to, bottom = 0.9, top = 2.45) => op(from, to, bottom, top, 'window');
export const door = (from, to, top = 2.1, extra = {}) => op(from, to, 0, top, 'door', extra);
export const arch = (from, to, top = 2.4) => op(from, to, 0, top, 'opening');
export const glassDoor = (from, to, top = 2.45) => op(from, to, 0, top, 'glassdoor');

/* ============================== 一层 ============================== */
const W1 = [
  // 外墙
  wall('x', -5.28, -6.5, 6.5, E, [
    win(-5.5, -4.6, 1.15, 2.35),   // 客卫
    win(-1.45, -0.25, 1.0, 2.5),   // 楼梯
    win(3.0, 4.6, 1.0, 2.5),       // 厨房
  ]),
  wall('x', 5.28, -6.5, 6.5, E, [
    door(-0.9, 0.9, 2.55, { hinge: 'from', swing: 1, entry: true, double: true }),
    op(-5.3, -3.5, 0.75, 2.55, 'archwindow', { spring: 2.2 }), // 客厅拱窗
    op(3.5, 5.3, 0.75, 2.55, 'archwindow', { spring: 2.2 }),   // 餐厅拱窗
  ]),
  wall('z', -6.38, -5.28, 5.28, E, [
    win(-4.6, -3.9, 1.4, 2.3),     // 客卫
    win(-2.8, -1.4, 0.85, 2.4),    // 客卧
    win(1.4, 2.8, 0.55, 2.5),      // 客厅
    win(3.4, 4.7, 0.55, 2.5),      // 客厅
  ]),
  wall('z', 6.38, -5.28, 5.28, E, [
    win(-4.4, -3.0, 1.0, 2.5),     // 厨房
    win(-2.2, -0.8, 1.0, 2.5),     // 厨房
    win(2.2, 3.8, 0.55, 2.5),      // 餐厅
  ]),
  // 内墙
  wall('z', -1.8, -5.16, 5.16, I, [
    arch(1.2, 3.6, 2.4),           // 客厅开口
    door(-0.5, 0.4),               // 客卧门
  ]),
  wall('z', 1.8, -5.16, 5.16, I, [
    arch(2.0, 4.2, 2.4),           // 餐厅开口
    door(-2.6, -1.7),              // 厨房门
  ]),
  wall('x', 0.6, -6.26, -1.86, I), // 客卧 / 客厅隔墙
  wall('x', 0.9, 1.86, 6.26, I, [arch(2.2, 4.2, 2.4)]), // 厨房 / 餐厅
  wall('x', -3.0, -6.26, -1.86, I, [door(-4.2, -3.3)]), // 客卫
  // 楼梯旁公卫
  wall('z', 0.6, -5.16, -3.4, I),
  wall('x', -3.4, 0.66, 1.74, I, [door(0.85, 1.7)]),
  wall('z', 0.6, -3.4, -0.9, I),
];

/* ============================== 二层 ============================== */
const W2 = [
  wall('x', -5.28, -6.5, 6.5, E, [
    win(-5.7, -4.8, 1.5, 2.35),    // 主卫
    win(0.8, 1.6, 1.0, 2.5),       // 过道
    win(3.8, 5.2, 1.15, 2.35),     // 公卫
  ]),
  wall('x', 5.28, -6.5, 6.5, E, [
    glassDoor(-5.2, -3.8),         // 主卧阳台门
    glassDoor(-0.9, 0.9),          // 过厅阳台门
    win(3.4, 5.2, 0.55, 2.5),      // 次卧
  ]),
  wall('z', -6.38, -5.28, 5.28, E, [
    win(2.2, 3.8, 0.55, 2.5),      // 主卧
    win(-4.2, -3.5, 1.5, 2.3),     // 主卫
  ]),
  wall('z', 6.38, -5.28, 5.28, E, [
    win(2.4, 3.8, 0.55, 2.5),      // 次卧
    win(-4.4, -3.5, 1.3, 2.3),     // 公卫
  ]),
  wall('z', -1.8, -5.16, 5.16, I, [door(2.4, 3.3)]),  // 主卧门
  wall('z', 1.8, -5.16, 5.16, I, [
    door(3.0, 3.9),                // 次卧门
    door(0.45, 1.35),              // 儿童房门
    door(-2.5, -1.6),              // 公卫门
  ]),
  wall('x', 0.3, -6.26, -1.86, I, [door(-3.4, -2.5)]), // 主卧 / 衣帽间
  wall('x', -2.7, -6.26, -1.86, I, [door(-4.25, -3.35)]), // 衣帽间 / 主卫
  wall('x', 1.5, 1.86, 6.26, I),   // 次卧 / 儿童房
  wall('x', -1.5, 1.86, 6.26, I),  // 儿童房 / 公卫
];

/* ============================== 三层 ============================== */
/* 西侧与中部后退 2.96m，形成大露台；东侧卧室体量保留为塔楼 */
const W3 = [
  // 北侧外墙
  wall('x', -5.28, -6.5, 6.5, E, [
    win(-5.4, -4.4, 0.9, 2.45),    // 家庭厅 / 茶室
    win(0.8, 1.6, 1.0, 2.5),       // 过道
    win(3.8, 5.2, 1.3, 2.35),      // 卫生间
  ]),
  // 东侧塔楼南墙
  wall('x', 5.28, 1.86, 6.5, E, [
    win(3.4, 5.2, 0.55, 2.5),      // 卧室
  ]),
  // 退台后的南墙：家庭厅
  wall('x', 2.2, -6.5, -1.86, E, [
    glassDoor(-5.4, -3.55, 2.45),  // 家庭厅通露台
    win(-2.9, -2.15, 0.55, 2.5),   // 家庭厅侧窗
  ]),
  // 退台后的南墙：过厅
  wall('x', 2.2, -1.86, 1.86, E, [
    glassDoor(-1.0, 1.0, 2.45),    // 过厅通露台
  ]),
  // 西侧外墙（露台段改为护栏，不再有墙体）
  wall('z', -6.38, -5.28, 2.2, E, [
    win(-4.5, -3.2, 0.55, 2.5),    // 家庭厅 / 茶室
    win(0.2, 1.5, 0.55, 2.5),      // 家庭厅
  ]),
  // 东侧外墙
  wall('z', 6.38, -5.28, 5.28, E, [
    win(2.4, 3.8, 0.55, 2.5),      // 卧室
    win(-0.9, 0.4, 0.85, 2.4),     // 客房
  ]),
  // 家庭厅 / 过厅：扩大为通高拱形开口
  wall('z', -1.8, -5.16, 2.2, I, [
    arch(0.25, 1.7, 2.4),
  ]),
  // 东侧过厅隔墙
  wall('z', 1.8, -5.16, 5.16, I, [
    door(1.15, 2.05),              // 卧室门
    door(-0.6, 0.3),               // 客房门
    door(-2.4, -1.55),             // 卫生间门
    door(-4.5, -3.65),             // 洗衣房门
  ]),
  wall('x', 0.9, 1.86, 6.26, I),
  wall('x', -1.5, 1.86, 6.26, I),
  wall('x', -3.6, 1.86, 6.26, I),
];

export const FLOOR_WALLS = [W1, W2, W3];

/* ============================== 房间 ============================== */
export const ROOMS = [
  // 1F
  { floor: 0, name: '客厅', x0: -6.26, x1: -1.86, z0: 0.6, z1: 5.16, label: [-4.2, 2.8] },
  { floor: 0, name: '餐厅', x0: 1.86, x1: 6.26, z0: 0.9, z1: 5.16, label: [4.2, 2.8] },
  { floor: 0, name: '厨房', x0: 1.86, x1: 6.26, z0: -5.16, z1: 0.9, label: [4.1, -2.4] },
  { floor: 0, name: '长辈房', x0: -6.26, x1: -1.86, z0: -3.0, z1: 0.6, label: [-4.2, -1.2] },
  { floor: 0, name: '客卫', x0: -6.26, x1: -1.86, z0: -5.16, z1: -3.0, label: [-4.2, -4.1], small: true },
  { floor: 0, name: '门厅', x0: -1.8, x1: 1.8, z0: -0.9, z1: 5.16, label: [0, 3.9], small: true },
  { floor: 0, name: '公卫', x0: 0.6, x1: 1.8, z0: -5.16, z1: -3.4, label: [1.2, -4.3], small: true },
  // 2F
  { floor: 1, name: '主卧', x0: -6.26, x1: -1.86, z0: 0.3, z1: 5.16, label: [-4.2, 2.6] },
  { floor: 1, name: '衣帽间', x0: -6.26, x1: -1.86, z0: -2.7, z1: 0.3, label: [-4.2, -1.2], small: true },
  { floor: 1, name: '主卫', x0: -6.26, x1: -1.86, z0: -5.16, z1: -2.7, label: [-4.2, -4.1], small: true },
  { floor: 1, name: '次卧', x0: 1.86, x1: 6.26, z0: 1.5, z1: 5.16, label: [4.2, 4.3] },
  { floor: 1, name: '儿童房', x0: 1.86, x1: 6.26, z0: -1.5, z1: 1.5, label: [4.2, 0.1] },
  { floor: 1, name: '卫生间', x0: 1.86, x1: 6.26, z0: -5.16, z1: -1.5, label: [4.2, -3.2], small: true },
  { floor: 1, name: '过厅', x0: -1.8, x1: 1.8, z0: -0.9, z1: 5.16, label: [1.2, 2.9], small: true },
  { floor: 1, name: '阳台', x0: -5.6, x1: -2.95, z0: 5.16, z1: 6.55, label: [-4.2, 6.0], small: true, outdoor: true },
  { floor: 1, name: '阳台', x0: -2.2, x1: 2.2, z0: 5.16, z1: 7.0, label: [0, 6.35], small: true, outdoor: true },
  // 3F
  { floor: 2, name: '家庭厅 / 茶室', x0: -6.26, x1: -1.86, z0: -5.16, z1: 2.08, label: [-4.2, -0.9] },
  { floor: 2, name: '卧室', x0: 1.86, x1: 6.26, z0: 0.9, z1: 5.16, label: [4.2, 3.6] },
  { floor: 2, name: '客房', x0: 1.86, x1: 6.26, z0: -1.5, z1: 0.9, label: [4.2, -0.4] },
  { floor: 2, name: '卫生间', x0: 1.86, x1: 6.26, z0: -3.6, z1: -1.5, label: [4.2, -2.8], small: true },
  { floor: 2, name: '洗衣房', x0: 1.86, x1: 6.26, z0: -5.16, z1: -3.6, label: [4.2, -4.5], small: true },
  { floor: 2, name: '过厅', x0: -1.8, x1: 1.8, z0: -0.9, z1: 2.08, label: [1.2, 1.2], small: true },
  { floor: 2, name: '露台', x0: -6.26, x1: 1.74, z0: 2.32, z1: 5.16, label: [-1.6, 3.7], small: true, outdoor: true },
];

export const ROOF_ROOMS = [];

/* ============================== 家具 ============================== */
const F1 = [
  { type: 'rug', x: -4.05, z: 2.9, w: 2.1, d: 2.9, color: '#c9bfae' },
  { type: 'sofa', x: -4.05, z: 4.35, rot: 180, w: 2.1, color: '#7f8f78' },
  { type: 'coffeeTable', x: -4.05, z: 2.9 },
  { type: 'tvUnit', x: -4.05, z: 0.82, w: 1.75 },
  { type: 'art', x: -3.4, z: 0.675, rot: 0, w: 1.0, h: 0.7 },
  { type: 'armchair', x: -4.95, z: 1.75, rot: 90, color: '#b08968' },
  { type: 'sideTable', x: -5.0, z: 3.0 },
  { type: 'plant', x: -5.0, z: 4.7, s: 1.0 },
  { type: 'plant', x: -3.0, z: 4.6, s: 0.75 },

  { type: 'bed', x: -5.15, z: -1.55, rot: 90, w: 1.5, l: 2.0 },
  { type: 'nightstand', x: -6.0, z: -0.5 },
  { type: 'nightstand', x: -6.0, z: -2.6 },
  { type: 'wardrobe', x: -4.15, z: 0.3, rot: 180, w: 1.7 },
  { type: 'toilet', x: -2.6, z: -4.72, rot: 0 },
  { type: 'vanity', x: -5.98, z: -3.7, rot: 90, w: 1.0 },
  { type: 'shower', x: -4.9, z: -4.55, s: 0.95 },

  { type: 'diningTable', x: 4.05, z: 2.8, rot: 90, w: 0.95, l: 1.7 },
  { type: 'chair', x: 3.15, z: 2.4, rot: 90, color: '#a98467' },
  { type: 'chair', x: 3.15, z: 3.2, rot: 90, color: '#a98467' },
  { type: 'chair', x: 4.95, z: 2.4, rot: -90, color: '#a98467' },
  { type: 'chair', x: 4.95, z: 3.2, rot: -90, color: '#a98467' },
  { type: 'chair', x: 4.05, z: 1.65, rot: 0, color: '#a98467' },
  { type: 'chair', x: 4.05, z: 3.95, rot: 180, color: '#a98467' },
  { type: 'pendant', x: 4.05, z: 2.8, y: 2.35, r: 0.5 },
  { type: 'sideboard', x: 5.96, z: 1.55, rot: -90, w: 1.2 },
  { type: 'plant', x: 5.9, z: 4.75, s: 0.9 },

  { type: 'kitchen', variant: 'L' },
  { type: 'island', x: 3.8, z: -1.45, w: 1.55, d: 0.8 },
  { type: 'stool', x: 3.1, z: -1.75 },
  { type: 'stool', x: 3.1, z: -1.15 },

  { type: 'console', x: -1.56, z: 4.15, rot: 90, w: 1.0 },
  { type: 'art', x: -1.78, z: 4.15, rot: 90, w: 0.85, h: 0.6 },
  { type: 'shoeCabinet', x: 1.6, z: 4.5, rot: -90, w: 1.0 },
  { type: 'rugRunner', x: 0.35, z: 4.35, w: 1.3, d: 1.9, color: '#b9b09f' },
  { type: 'ceilLamp', x: 0.3, z: 3.0, y: 2.72 },
  { type: 'toilet', x: 1.3, z: -4.85, rot: 0 },
  { type: 'vanity', x: 0.87, z: -3.75, rot: 90, w: 0.65 },
];

const F2 = [
  { type: 'rug', x: -4.0, z: 2.6, w: 2.2, d: 3.0, color: '#c7c0b4' },
  { type: 'bed', x: -5.1, z: 2.55, rot: 90, w: 1.8, l: 2.05, premium: true },
  { type: 'nightstand', x: -5.98, z: 1.45 },
  { type: 'nightstand', x: -5.98, z: 3.65 },
  { type: 'bench', x: -3.85, z: 2.55, rot: 90, w: 1.5 },
  { type: 'tvUnit', x: -2.0, z: 4.05, rot: -90, w: 1.4, slim: true },
  { type: 'art', x: -6.23, z: 2.55, rot: 90, w: 1.2, h: 0.8 },
  { type: 'plant', x: -2.2, z: 0.75, s: 0.85 },

  { type: 'wardrobe', x: -5.98, z: -1.2, rot: 90, w: 2.5 },
  { type: 'wardrobe', x: -2.1, z: -1.2, rot: -90, w: 2.5 },
  { type: 'dresser', x: -4.0, z: -1.2, w: 0.8, d: 0.6 },
  { type: 'bench', x: -4.0, z: -0.05, w: 1.2 },

  { type: 'bathtub', x: -4.3, z: -4.63, rot: 0, w: 1.55 },
  { type: 'shower', x: -4.6, z: -3.25, s: 1.0 },
  { type: 'vanity', x: -2.1, z: -3.8, rot: -90, w: 1.4, double: true },
  { type: 'toilet', x: -2.25, z: -4.75, rot: -90 },

  { type: 'bed', x: 4.05, z: 2.8, rot: 0, w: 1.5, l: 2.0 },
  { type: 'nightstand', x: 3.05, z: 1.85 },
  { type: 'nightstand', x: 5.05, z: 1.85 },
  { type: 'desk', x: 5.95, z: 4.35, rot: -90, w: 1.2 },
  { type: 'deskChair', x: 5.5, z: 4.35, rot: 90 },
  { type: 'wardrobe', x: 5.95, z: 3.15, rot: -90, w: 1.0 },
  { type: 'plant', x: 2.35, z: 4.85, s: 0.75 },

  { type: 'bed', x: 5.2, z: 0.15, rot: -90, w: 1.2, l: 1.95 },
  { type: 'nightstand', x: 5.95, z: -0.7 },
  { type: 'desk', x: 2.7, z: -1.14, rot: 0, w: 1.0 },
  { type: 'deskChair', x: 2.7, z: -0.62, rot: 180 },
  { type: 'wardrobe', x: 3.4, z: 1.15, rot: 180, w: 1.1 },
  { type: 'rug', x: 4.6, z: 0.2, w: 1.4, d: 1.8, color: '#c9c2b0' },

  { type: 'shower', x: 2.5, z: -4.5, s: 1.0 },
  { type: 'toilet', x: 5.95, z: -4.55, rot: -90 },
  { type: 'vanity', x: 5.95, z: -3.2, rot: -90, w: 1.2 },
  { type: 'plant', x: 2.1, z: -3.9, s: 0.7 },

  { type: 'bench', x: 0.9, z: 5.0, rot: 0, w: 1.2 },
  { type: 'armchair', x: -1.35, z: 6.4, rot: 180, color: '#a7a08f' },
  { type: 'armchair', x: 1.35, z: 6.4, rot: 180, color: '#a7a08f' },
  { type: 'sideTable', x: 0, z: 6.45 },
  { type: 'plant', x: -1.7, z: 6.7, s: 0.8 },
  { type: 'plant', x: 1.7, z: 6.7, s: 0.8 },
];

const F3 = [
  // 家庭厅 / 茶室（退台后的室内）
  { type: 'rug', x: -4.6, z: -0.8, w: 2.2, d: 2.5, color: '#c4b9a5' },
  { type: 'sofa', x: -5.8, z: -0.8, rot: 90, w: 2.15, color: '#8c8478' },
  { type: 'coffeeTable', x: -4.55, z: -0.8, rot: 90, low: true },
  { type: 'tvUnit', x: -2.15, z: -0.9, rot: 270, w: 1.6 },
  { type: 'armchair', x: -3.9, z: -2.2, rot: 0, color: '#a9745a' },
  { type: 'floorLamp', x: -5.8, z: 0.4 },
  { type: 'plant', x: -5.8, z: 1.75, s: 0.8 },

  { type: 'desk', x: -5.9, z: -3.0, rot: 90, w: 1.5 },
  { type: 'deskChair', x: -5.35, z: -3.0, rot: -90 },
  { type: 'bookshelf', x: -2.05, z: -3.4, rot: -90, w: 1.8 },

  // 三层大露台
  { type: 'lounge', x: -3.3, z: 4.15, rot: 0 },
  { type: 'lounge', x: -2.15, z: 4.15, rot: 0 },
  { type: 'outdoorTable', x: -2.72, z: 3.3, small: true },
  { type: 'planter', x: -5.9, z: 4.85, s: 1.0 },
  { type: 'planter', x: 0.85, z: 4.85, s: 0.9 },
  { type: 'outdoorLamp', x: 1.4, z: 2.75 },

  { type: 'bed', x: 4.05, z: 2.8, rot: 0, w: 1.5, l: 2.0 },
  { type: 'nightstand', x: 3.05, z: 1.85 },
  { type: 'nightstand', x: 5.05, z: 1.85 },
  { type: 'desk', x: 5.95, z: 4.35, rot: -90, w: 1.2 },
  { type: 'deskChair', x: 5.5, z: 4.35, rot: 90 },
  { type: 'wardrobe', x: 5.95, z: 3.15, rot: -90, w: 1.0 },
  { type: 'plant', x: 2.35, z: 4.85, s: 0.75 },

  { type: 'bed', x: 5.2, z: 0.15, rot: -90, w: 1.5, l: 2.0 },
  { type: 'nightstand', x: 5.95, z: -0.8 },
  { type: 'desk', x: 2.7, z: -1.14, rot: 0, w: 1.0 },
  { type: 'deskChair', x: 2.7, z: -0.62, rot: 180 },
  { type: 'wardrobe', x: 3.4, z: 0.5, rot: 180, w: 1.0 },
  { type: 'rug', x: 4.6, z: 0.05, w: 1.5, d: 1.6, color: '#c9c2b0' },

  { type: 'shower', x: 2.4, z: -3.15, s: 0.9 },
  { type: 'toilet', x: 5.95, z: -3.15, rot: -90 },
  { type: 'vanity', x: 4.05, z: -3.26, rot: 180, w: 1.1 },

  { type: 'washer', x: 3.3, z: -4.82 },
  { type: 'washer', x: 4.1, z: -4.82, dryer: true },
  { type: 'laundryCabinet', x: 5.95, z: -4.45, rot: -90, w: 0.9 },
];

const RF = [
  { type: 'pergola', x: 2.7, z: 2.4, w: 3.0, d: 3.6 },
  { type: 'outdoorSofa', x: 2.7, z: 1.1, rot: 0, w: 2.2 },
  { type: 'outdoorTable', x: 2.7, z: 2.75, rot: 0 },
  { type: 'outdoorChair', x: 1.35, z: 2.75, rot: 90 },
  { type: 'outdoorChair', x: 4.05, z: 2.75, rot: -90 },
  { type: 'lounge', x: -3.4, z: 4.1, rot: 0 },
  { type: 'lounge', x: -2.25, z: 4.1, rot: 0 },
  { type: 'outdoorTable', x: -2.85, z: 3.25, rot: 0, small: true },
  { type: 'planter', x: -4.35, z: 4.9, s: 1.0 },
  { type: 'planter', x: -4.35, z: -0.2, s: 1.0 },
  { type: 'planter', x: 4.35, z: 4.9, s: 0.9 },
  { type: 'planter', x: 4.35, z: -4.7, s: 1.0 },
  { type: 'planter', x: -4.35, z: -4.7, s: 0.9 },
  { type: 'outdoorLamp', x: 2.7, z: 4.4 },
];

export const FURNITURE = [F1, F2, F3, RF];
