import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import { MAT } from './materials.js';
import { addBox, addCollider } from './builder.js';

const D = (d) => (d * Math.PI) / 180;
const fabCache = new Map();
function fab(color) {
  if (!fabCache.has(color)) fabCache.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.96 }));
  return fabCache.get(color);
}
const lampMat = new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#ffd79a', emissiveIntensity: 1.7, roughness: 0.4 });
const shadeMat = new THREE.MeshStandardMaterial({ color: '#efe6d2', roughness: 0.8, side: THREE.DoubleSide });
const bookCols = ['#9b5f45', '#5f7358', '#c3a982', '#43536b', '#8c7b62', '#b9b2a2'];

function rbox(g, w, h, d, m, x, y, z, r = 0.04) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}
function cyl(g, r, h, m, x, y, z, seg = 16) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}
function furnCollider(colliders, item, w, d, worldBase, h = 1.3) {
  if (item.collide === false) return;
  const rot = ((item.rot || 0) % 360 + 360) % 360;
  const swap = rot === 90 || rot === 270;
  const hw = (swap ? d : w) / 2, hd = (swap ? w : d) / 2;
  addCollider(colliders, item.x - hw, item.x + hw, item.z - hd, item.z + hd, 0, h, worldBase);
}
function base(g, item) {
  const grp = new THREE.Group();
  grp.position.set(item.x, 0, item.z);
  grp.rotation.y = D(item.rot || 0);
  g.add(grp);
  return grp;
}
function legs(g, w, d, h = 0.1, m = MAT.woodDark) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    addBox(g, 0.05, h, 0.05, m, sx * (w / 2 - 0.06), h / 2, sz * (d / 2 - 0.06));
  }
}

/* ---------------- 客厅 / 卧室 ---------------- */
function sofa(g, item, colliders, wb, chair = false) {
  const grp = base(g, item);
  const w = item.w || (chair ? 0.95 : 2.1);
  const d = chair ? 0.92 : 0.9;
  const uph = fab(item.color || '#7f8f78');
  rbox(grp, w, 0.3, d, uph, 0, 0.31, 0, 0.05);
  addBox(grp, w - 0.5, 0.12, d - 0.35, MAT.woodDark, 0, 0.16, 0.02);
  const n = chair ? 1 : Math.max(2, Math.round(w / 0.82));
  const cw = (w - 0.34) / n;
  for (let i = 0; i < n; i++) {
    rbox(grp, cw - 0.035, 0.16, d - 0.3, uph, -w / 2 + 0.17 + cw * (i + 0.5), 0.52, 0.07, 0.05);
  }
  rbox(grp, w, 0.64, 0.19, uph, 0, 0.64, -d / 2 + 0.105, 0.05);
  for (const s of [-1, 1]) rbox(grp, 0.17, 0.52, d, uph, s * (w / 2 - 0.085), 0.47, 0, 0.05);
  legs(grp, w, d, 0.12, MAT.metal);
  // 抱枕
  const pm = fab('#e8e0cf');
  const p1 = rbox(grp, 0.4, 0.36, 0.13, pm, -w / 2 + 0.36, 0.71, -0.16, 0.06);
  p1.rotation.z = 0.12;
  if (!chair) {
    const p2 = rbox(grp, 0.36, 0.32, 0.12, fab('#b08968'), w / 2 - 0.42, 0.69, -0.16, 0.06);
    p2.rotation.z = -0.1;
  }
  furnCollider(colliders, item, w, d, wb, 0.95);
}

function coffeeTable(g, item) {
  const grp = base(g, item);
  const w = item.w || 1.2, d = item.d || 0.62;
  const h = item.low ? 0.33 : 0.4;
  rbox(grp, w, 0.055, d, MAT.wood, 0, h, 0, 0.015);
  addBox(grp, w - 0.16, 0.03, d - 0.14, MAT.woodDark, 0, 0.18, 0);
  legs(grp, w - 0.1, d - 0.1, h - 0.03, MAT.metal);
  addBox(grp, 0.28, 0.03, 0.2, MAT.white, 0.2, h + 0.04, 0.02);
  cyl(grp, 0.055, 0.16, MAT.terracotta, -0.22, h + 0.08, -0.1);
}

function tvUnit(g, item, colliders, wb) {
  const grp = base(g, item);
  const w = item.w || 1.6;
  rbox(grp, w, 0.42, 0.4, item.slim ? MAT.woodDark : MAT.wood, 0, 0.32, 0.03, 0.02);
  addBox(grp, w - 0.08, 0.02, 0.34, MAT.woodDark, 0, 0.12, 0.03);
  legs(grp, w, 0.35, 0.1, MAT.metal);
  for (let i = 0; i < 2; i++) addBox(grp, w / 2 - 0.06, 0.3, 0.015, MAT.woodDark, (i - 0.5) * (w / 2), 0.32, 0.235);
  const tw = Math.min(1.5, w * 0.85);
  addBox(grp, tw, tw * 0.55, 0.035, MAT.screen, 0, 0.53 + tw * 0.3, -0.02);
  addBox(grp, 0.3, 0.06, 0.18, MAT.black, 0, 0.55 + tw * 0.02, -0.02);
  furnCollider(colliders, item, w, 0.45, wb, 1.2);
}

function art(g, item) {
  const grp = base(g, item);
  const w = item.w || 0.9, h = item.h || 0.6;
  addBox(grp, w, h, 0.035, MAT.woodDark, 0, 1.62, 0.025);
  const canvasMat = new THREE.MeshStandardMaterial({ color: ['#c4b39a', '#8c9b83', '#b07152', '#a9b4b0'][Math.floor(Math.random() * 4)], roughness: 0.9 });
  addBox(grp, w - 0.07, h - 0.07, 0.01, canvasMat, 0, 1.62, 0.045);
}

function armchair(g, item, colliders, wb) {
  sofa(g, item, colliders, wb, true);
}

function bed(g, item, colliders, wb) {
  const grp = base(g, item);
  const w = item.w || 1.5, l = item.l || 2.0;
  const frame = item.premium ? MAT.woodDark : MAT.wood;
  rbox(grp, w + 0.08, 0.26, l, frame, 0, 0.17, 0, 0.02);
  for (const s of [-1, 1]) addBox(grp, 0.06, 0.14, 0.06, MAT.metal, s * (w / 2 - 0.1), 0.07, -l / 2 + 0.12);
  rbox(grp, w, 0.96, 0.09, frame, 0, 0.62, -l / 2 - 0.02, 0.03);
  rbox(grp, w - 0.02, 0.2, l - 0.06, MAT.linen, 0, 0.38, 0.02, 0.06);
  const duvetMat = fab(item.duvet || '#e6dfd2');
  rbox(grp, w + 0.04, 0.13, l * 0.62, duvetMat, 0, 0.5, l * 0.15, 0.06);
  rbox(grp, w + 0.04, 0.22, 0.26, duvetMat, 0, 0.45, l / 2 - 0.15, 0.05);
  for (const s of [-1, 1]) {
    const p = rbox(grp, w * 0.4, 0.12, 0.42, MAT.white, s * w * 0.23, 0.53, -l / 2 + 0.34, 0.06);
    p.rotation.x = 0.08;
  }
  if (item.premium) rbox(grp, w * 0.9, 0.06, 0.5, fab('#9b8f7c'), 0, 0.58, l / 2 - 0.55, 0.03);
  furnCollider(colliders, item, w + 0.15, l, wb, 0.8);
}

function nightstand(g, item) {
  const grp = base(g, item);
  rbox(grp, 0.46, 0.42, 0.4, MAT.wood, 0, 0.28, 0, 0.02);
  addBox(grp, 0.38, 0.12, 0.02, MAT.woodDark, 0, 0.36, 0.21);
  legs(grp, 0.42, 0.36, 0.14, MAT.metal);
  cyl(grp, 0.055, 0.05, MAT.brass, 0, 0.51, 0);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.16, 14, 1, true), shadeMat);
  sh.position.set(0, 0.62, 0); grp.add(sh);
  cyl(grp, 0.055, 0.03, lampMat, 0, 0.6, 0);
}

function wardrobe(g, item, colliders, wb) {
  const grp = base(g, item);
  const w = item.w || 1.6, h = item.h || 2.35;
  rbox(grp, w, h, 0.6, MAT.wood, 0, h / 2 + 0.02, 0, 0.015);
  addBox(grp, w - 0.06, 0.05, 0.58, MAT.woodDark, 0, h + 0.05, 0);
  addBox(grp, 0.012, h - 0.1, 0.02, MAT.woodDark, 0, h / 2, 0.3);
  for (const s of [-1, 1]) {
    addBox(grp, 0.02, 0.42, 0.025, MAT.brass, s * 0.06, 1.15, 0.315);
  }
  furnCollider(colliders, item, w, 0.65, wb, 2.4);
}

function dresser(g, item, colliders, wb) {
  const grp = base(g, item);
  const w = item.w || 0.9, d = item.d || 0.5;
  rbox(grp, w, 0.82, d, MAT.wood, 0, 0.48, 0, 0.02);
  for (let i = 0; i < 3; i++) addBox(grp, w - 0.08, 0.2, 0.015, MAT.woodDark, 0, 0.23 + i * 0.24, d / 2);
  addBox(grp, w - 0.01, 0.03, d + 0.03, MAT.white, 0, 0.9, 0);
  legs(grp, w, d, 0.14, MAT.metal);
  furnCollider(colliders, item, w, d, wb, 1);
}

function bench(g, item) {
  const grp = base(g, item);
  const w = item.w || 1.2;
  rbox(grp, w, 0.14, 0.42, fab('#d8d0bf'), 0, 0.45, 0, 0.05);
  legs(grp, w, 0.38, 0.38, MAT.metal);
}

function plant(g, item) {
  const grp = base(g, item);
  const s = item.s || 1;
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.17 * s, 0.13 * s, 0.32 * s, 16), MAT.terracotta);
  pot.position.y = 0.16 * s; pot.castShadow = true; grp.add(pot);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * s, 0.025 * s, 0.75 * s, 6), MAT.woodDark);
  stem.position.y = 0.62 * s; grp.add(stem);
  const greens = [MAT.green, MAT.greenDark, new THREE.MeshStandardMaterial({ color: '#789068', roughness: 0.95 })];
  for (let i = 0; i < 5; i++) {
    const r = (0.2 + Math.random() * 0.16) * s;
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), greens[i % 3]);
    ball.position.set((Math.random() - 0.5) * 0.5 * s, (0.95 + Math.random() * 0.55) * s, (Math.random() - 0.5) * 0.5 * s);
    ball.castShadow = true;
    grp.add(ball);
  }
}

function floorLamp(g, item) {
  const grp = base(g, item);
  cyl(grp, 0.16, 0.03, MAT.black, 0, 0.02, 0);
  cyl(grp, 0.015, 1.45, MAT.brass, 0, 0.75, 0, 8);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.24, 20, 1, true), shadeMat);
  sh.position.y = 1.5; grp.add(sh);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), lampMat);
  b.position.y = 1.48; grp.add(b);
}

function pendant(g, item) {
  const grp = base(g, item);
  const y = item.y || 2.4;
  const r = item.r || 0.5;
  cyl(grp, 0.008, 2.91 - y, MAT.metal, 0, (2.91 + y) / 2, 0, 6);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(r, 0.16, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#2f332c', roughness: 0.6, side: THREE.DoubleSide }));
  shade.position.y = y; shade.rotation.x = Math.PI; grp.add(shade);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(r * 0.82, 20), lampMat);
  glow.rotation.x = Math.PI / 2; glow.position.y = y - 0.075; grp.add(glow);
}

function ceilLamp(g, item) {
  const grp = base(g, item);
  const y = item.y || 2.8;
  cyl(grp, 0.035, 0.16, MAT.metal, 0, y + 0.06, 0, 8);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.06, 24), lampMat);
  disc.position.y = y; grp.add(disc);
}

/* ---------------- 餐厅 ---------------- */
function diningTable(g, item, colliders, wb) {
  const grp = base(g, item);
  const w = item.w || 0.95, l = item.l || 1.7;
  rbox(grp, w, 0.06, l, MAT.oak, 0, 0.74, 0, 0.015);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    addBox(grp, 0.06, 0.72, 0.06, MAT.woodDark, sx * (w / 2 - 0.1), 0.36, sz * (l / 2 - 0.12));
  }
  cyl(grp, 0.12, 0.06, MAT.ceramic, 0, 0.8, 0);
  furnCollider(colliders, item, w, l, wb, 0.8);
}

function chair(g, item) {
  const grp = base(g, item);
  const m = fab(item.color || '#a98467');
  rbox(grp, 0.44, 0.06, 0.44, m, 0, 0.45, 0, 0.03);
  const back = rbox(grp, 0.44, 0.46, 0.06, m, 0, 0.7, -0.19, 0.02);
  back.rotation.x = -0.06;
  legs(grp, 0.4, 0.4, 0.44, MAT.woodDark);
}

function sideboard(g, item, colliders, wb) {
  const grp = base(g, item);
  const w = item.w || 1.2;
  rbox(grp, w, 0.66, 0.42, MAT.wood, 0, 0.52, 0, 0.02);
  addBox(grp, w + 0.04, 0.04, 0.46, MAT.woodDark, 0, 0.87, 0);
  for (let i = -1; i <= 1; i++) addBox(grp, w / 3 - 0.06, 0.5, 0.012, MAT.woodDark, i * w / 3, 0.52, 0.215);
  legs(grp, w, 0.38, 0.2, MAT.metal);
  cyl(grp, 0.09, 0.24, MAT.ceramic, -w / 2 + 0.22, 1.0, 0);
  furnCollider(colliders, item, w, 0.45, wb, 0.9);
}

function consoleTable(g, item, colliders, wb) {
  const grp = base(g, item);
  const w = item.w || 1.0;
  rbox(grp, w, 0.05, 0.35, MAT.woodDark, 0, 0.82, 0, 0.01);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    addBox(grp, 0.035, 0.8, 0.035, MAT.metal, sx * (w / 2 - 0.05), 0.41, sz * 0.13);
  }
  cyl(grp, 0.07, 0.22, MAT.ceramic, -w / 3, 0.95, 0);
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.3, 12), MAT.terracotta);
  vase.position.set(w / 3, 1.0, 0); grp.add(vase);
  for (let i = 0; i < 3; i++) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.35, 4), MAT.greenDark);
    stem.position.set(w / 3 + (i - 1) * 0.03, 1.3, 0);
    stem.rotation.z = (i - 1) * 0.18;
    grp.add(stem);
  }
  furnCollider(colliders, item, w, 0.35, wb, 0.9);
}

function shoeCabinet(g, item, colliders, wb) {
  const grp = base(g, item);
  const w = item.w || 1.0;
  rbox(grp, w, 0.95, 0.35, MAT.wood, 0, 0.48, 0, 0.02);
  addBox(grp, w + 0.03, 0.03, 0.38, MAT.white, 0, 0.97, 0);
  for (let i = 0; i < 3; i++) addBox(grp, 0.012, 0.86, 0.015, MAT.woodDark, (i - 1) * w / 3, 0.5, 0.18);
  furnCollider(colliders, item, w, 0.4, wb, 1);
}

function rug(g, item) {
  const grp = base(g, item);
  addBox(grp, item.w + 0.12, 0.015, item.d + 0.12, fab('#a99e8b'), 0, 0.008, 0, { cast: false });
  addBox(grp, item.w, 0.02, item.d, fab(item.color || '#c9bfae'), 0, 0.018, 0, { cast: false });
}

/* ---------------- 厨房 ---------------- */
function kitchen(g, item, colliders, wb) {
  const c = MAT.woodDark;
  const cab = new THREE.MeshStandardMaterial({ color: '#6a7661', roughness: 0.8 });
  const stone = new THREE.MeshStandardMaterial({ color: '#ded8cc', roughness: 0.4 });
  const steel = new THREE.MeshStandardMaterial({ color: '#b9bcb6', roughness: 0.3, metalness: 0.75 });

  // 东侧柜体（z -4.6 .. -0.5），贴新建 13m 外墙
  addBox(g, 0.6, 0.82, 4.1, cab, 5.96, 0.41, -2.55);
  addBox(g, 0.66, 0.06, 4.18, stone, 5.96, 0.85, -2.55);
  addBox(g, 0.58, 0.12, 4.05, c, 5.94, 0.06, -2.55);
  addBox(g, 0.02, 0.5, 4.0, MAT.wallTrim, 6.255, 1.15, -2.55);
  for (let i = 0; i < 4; i++) {
    const z = -4.3 + i * 1.0;
    addBox(g, 0.015, 0.68, 0.9, cab, 5.655, 0.45, z);
    addBox(g, 0.02, 0.16, 0.02, MAT.brass, 5.645, 0.72, z + 0.3);
  }
  // 水槽
  addBox(g, 0.46, 0.02, 0.56, steel, 5.96, 0.875, -3.45, { cast: false });
  addBox(g, 0.36, 0.12, 0.44, new THREE.MeshStandardMaterial({ color: '#6f726c', roughness: 0.35, metalness: 0.6 }), 5.96, 0.81, -3.45);
  cyl(g, 0.022, 0.36, steel, 6.18, 1.0, -3.45, 8);
  addBox(g, 0.03, 0.03, 0.28, steel, 6.1, 1.17, -3.45);
  // 北侧柜体（加宽至 3m）
  addBox(g, 3.0, 0.82, 0.6, cab, 3.65, 0.41, -4.85);
  addBox(g, 3.08, 0.06, 0.66, stone, 3.65, 0.85, -4.85);
  addBox(g, 3.0, 0.12, 0.55, c, 3.65, 0.06, -4.85);
  for (let i = 0; i < 4; i++) {
    addBox(g, 0.6, 0.68, 0.015, cab, 2.45 + i * 0.7, 0.45, -4.55);
    addBox(g, 0.02, 0.16, 0.02, MAT.brass, 2.7 + i * 0.7, 0.72, -4.54);
  }
  // 灶台
  addBox(g, 0.62, 0.018, 0.46, MAT.black, 3.65, 0.885, -4.85, { cast: false });
  for (const [dx, dz] of [[-0.15, -0.1], [0.15, -0.1], [-0.15, 0.1], [0.15, 0.1]]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.008, 20), MAT.metal);
    b.position.set(3.65 + dx, 0.895, -4.85 + dz); g.add(b);
  }
  // 上柜
  addBox(g, 0.34, 0.72, 1.6, cab, 6.1, 1.98, -1.55);
  addBox(g, 0.34, 0.72, 1.2, cab, 2.45, 1.98, -5.0);
  // 冰箱
  addBox(g, 0.72, 1.88, 0.68, steel, 5.9, 0.94, -0.15);
  addBox(g, 0.68, 0.015, 0.66, MAT.black, 5.9, 0.95, -0.15);
  addBox(g, 0.02, 0.5, 0.04, MAT.metal, 5.53, 1.2, 0.13);

  addCollider(colliders, 5.64, 6.27, -4.6, -0.5, 0, 0.9, wb);
  addCollider(colliders, 2.1, 5.2, -5.15, -4.55, 0, 0.9, wb);
  addCollider(colliders, 5.52, 6.26, -0.5, 0.19, 0, 1.9, wb);
}

function island(g, item, colliders, wb) {
  const grp = base(g, item);
  const w = item.w || 1.5, d = item.d || 0.8;
  const cab = new THREE.MeshStandardMaterial({ color: '#5f6b58', roughness: 0.8 });
  addBox(grp, w, 0.85, d, cab, 0, 0.43, 0);
  addBox(grp, w + 0.12, 0.06, d + 0.1, new THREE.MeshStandardMaterial({ color: '#e4ddd0', roughness: 0.4 }), 0, 0.88, 0);
  for (let i = 0; i < 2; i++) addBox(grp, 0.012, 0.78, 0.02, MAT.woodDark, (i - 0.5) * w * 0.5, 0.45, d / 2);
  furnCollider(colliders, item, w + 0.12, d + 0.1, wb, 0.95);
}

function stool(g, item) {
  const grp = base(g, item);
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 18), fab('#b08968'));
  seat.position.y = 0.66; seat.castShadow = true; grp.add(seat);
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const leg = addBox(grp, 0.025, 0.64, 0.025, MAT.metal, s * 0.13, 0.33, t * 0.13);
    leg.rotation.x = t * 0.06; leg.rotation.z = s * 0.06;
  }
}

/* ---------------- 卫浴 ---------------- */
function toilet(g, item) {
  const grp = base(g, item);
  rbox(grp, 0.44, 0.46, 0.2, MAT.ceramic, 0, 0.31, -0.22, 0.03);
  addBox(grp, 0.4, 0.52, 0.18, MAT.ceramic, 0, 0.55, -0.24);
  addBox(grp, 0.42, 0.04, 0.2, MAT.ceramic, 0, 0.82, -0.24);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.35, 20), MAT.ceramic);
  bowl.position.set(0, 0.24, 0.05); bowl.scale.z = 1.25; bowl.castShadow = true; grp.add(bowl);
  const seat = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.035, 8, 24), MAT.ceramic);
  seat.rotation.x = Math.PI / 2; seat.position.set(0, 0.43, 0.06); seat.scale.z = 1.2; grp.add(seat);
}

function vanity(g, item, colliders, wb) {
  const grp = base(g, item);
  const w = item.w || 1.0;
  addBox(grp, w, 0.78, 0.5, MAT.wood, 0, 0.44, 0);
  addBox(grp, w + 0.05, 0.06, 0.54, MAT.ceramic, 0, 0.86, 0);
  addBox(grp, w - 0.04, 0.6, 0.03, new THREE.MeshStandardMaterial({ color: '#c9d2ce', roughness: 0.1, metalness: 0.4 }), 0, 1.55, -0.24);
  const n = item.double ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const px = n === 1 ? 0 : (i - 0.5) * w * 0.45;
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.11, 20), MAT.ceramic);
    basin.position.set(px, 0.93, 0.02); grp.add(basin);
    cyl(grp, 0.018, 0.22, MAT.metal, px, 1.03, -0.15, 8);
    addBox(grp, 0.025, 0.025, 0.16, MAT.metal, px, 1.13, -0.09);
  }
  furnCollider(colliders, item, w, 0.55, wb, 1);
}

function shower(g, item, colliders, wb) {
  const grp = base(g, item);
  const s = item.s || 0.95;
  addBox(grp, s, 0.07, s, new THREE.MeshStandardMaterial({ color: '#d9d6cd', roughness: 0.5 }), 0, 0.035, 0);
  addBox(grp, s, 0.02, s, MAT.water, 0, 0.075, 0, { cast: false });
  // 玻璃隔断
  addBox(grp, s, 1.95, 0.02, MAT.glassRail, 0, 1.0, s / 2, { cast: false });
  addBox(grp, 0.02, 1.95, s, MAT.glassRail, s / 2, 1.0, 0, { cast: false });
  addBox(grp, s, 0.04, 0.04, MAT.metal, 0, 1.98, s / 2);
  addBox(grp, 0.04, 0.04, s, MAT.metal, s / 2, 1.98, 0);
  cyl(grp, 0.02, 1.1, MAT.metal, -s / 2 + 0.08, 1.4, -s / 2 + 0.08, 8);
  addBox(grp, 0.2, 0.03, 0.2, MAT.metal, -s / 2 + 0.18, 1.95, -s / 2 + 0.18);
  furnCollider(colliders, item, s, s, wb, 1.9);
}

function bathtub(g, item, colliders, wb) {
  const grp = base(g, item);
  const w = item.w || 1.55;
  rbox(grp, w, 0.58, 0.8, MAT.ceramic, 0, 0.32, 0, 0.12);
  const inner = rbox(grp, w - 0.22, 0.1, 0.58, MAT.water, 0, 0.56, 0, 0.09);
  inner.receiveShadow = false;
  addBox(grp, 0.04, 0.5, 0.04, MAT.brass, w / 2 - 0.25, 0.6, -0.38);
  for (const s of [-1, 1]) addBox(grp, 0.08, 0.12, 0.08, MAT.brass, s * (w / 2 - 0.18), 0.06, -0.28);
  furnCollider(colliders, item, w, 0.82, wb, 0.7);
}

/* ---------------- 书房 / 洗衣 ---------------- */
function desk(g, item, colliders, wb) {
  const grp = base(g, item);
  const w = item.w || 1.2;
  rbox(grp, w, 0.05, 0.6, MAT.oak, 0, 0.74, 0, 0.01);
  for (const s of [-1, 1]) addBox(grp, 0.045, 0.72, 0.5, MAT.metal, s * (w / 2 - 0.06), 0.37, 0);
  addBox(grp, 0.5, 0.03, 0.02, MAT.metal, 0, 0.45, -0.28);
  addBox(grp, 0.3, 0.02, 0.22, MAT.screen, -w / 2 + 0.35, 0.78, 0, { cast: false });
  addBox(grp, 0.28, 0.18, 0.015, MAT.metal, -w / 2 + 0.35, 0.89, -0.1);
  addBox(grp, 0.12, 0.02, 0.3, MAT.white, 0.15, 0.77, 0.08);
  cyl(grp, 0.04, 0.1, MAT.terracotta, w / 2 - 0.25, 0.82, 0.1);
  furnCollider(colliders, item, w, 0.65, wb, 0.85);
}

function deskChair(g, item) {
  const grp = base(g, item);
  const m = fab('#565c52');
  rbox(grp, 0.46, 0.07, 0.46, m, 0, 0.46, 0, 0.03);
  const back = rbox(grp, 0.44, 0.5, 0.07, m, 0, 0.75, -0.19, 0.03);
  back.rotation.x = -0.08;
  cyl(grp, 0.03, 0.4, MAT.metal, 0, 0.24, 0, 8);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leg = addBox(grp, 0.05, 0.04, 0.3, MAT.metal, Math.sin(a) * 0.16, 0.04, Math.cos(a) * 0.16);
    leg.rotation.y = a;
  }
}

function bookshelf(g, item, colliders, wb) {
  const grp = base(g, item);
  const w = item.w || 1.8;
  addBox(grp, w, 2.15, 0.34, MAT.woodDark, 0, 1.08, 0);
  for (let i = 0; i < 4; i++) addBox(grp, w - 0.06, 0.03, 0.32, MAT.wood, 0, 0.35 + i * 0.52, 0);
  for (let i = 0; i < 4; i++) {
    let x = -w / 2 + 0.12;
    const rowW = w - 0.24;
    while (x < w / 2 - 0.15) {
      const bw = 0.035 + Math.random() * 0.05;
      const bh = 0.22 + Math.random() * 0.16;
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.22), new THREE.MeshStandardMaterial({ color: bookCols[Math.floor(Math.random() * bookCols.length)], roughness: 0.9 }));
      b.position.set(x + bw / 2, 0.37 + i * 0.52 + bh / 2, 0.03);
      b.castShadow = true; grp.add(b);
      x += bw + 0.008;
      if (x > -w / 2 + 0.12 + rowW) break;
    }
  }
  furnCollider(colliders, item, w, 0.36, wb, 2.2);
}

function washer(g, item) {
  const grp = base(g, item);
  addBox(grp, 0.62, 0.86, 0.62, new THREE.MeshStandardMaterial({ color: '#e9e7e0', roughness: 0.35, metalness: 0.15 }), 0, 0.45, 0);
  const door = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 24), new THREE.MeshStandardMaterial({ color: '#33383a', roughness: 0.2, metalness: 0.4 }));
  door.rotation.x = Math.PI / 2; door.position.set(0, 0.42, 0.315); grp.add(door);
  addBox(grp, 0.5, 0.08, 0.02, MAT.black, 0, 0.83, 0.315);
  for (let i = 0; i < 3; i++) addBox(grp, 0.04, 0.02, 0.01, i === 0 ? lampMat : MAT.metal, -0.12 + i * 0.08, 0.83, 0.33);
}

function laundryCabinet(g, item, colliders, wb) {
  const grp = base(g, item);
  const w = item.w || 0.9;
  addBox(grp, w, 0.9, 0.45, MAT.wood, 0, 0.45, 0);
  addBox(grp, w + 0.04, 0.05, 0.48, MAT.ceramic, 0, 0.92, 0);
  addBox(grp, w * 0.6, 0.12, 0.34, MAT.metal, 0, 0.86, 0);
  addBox(grp, 0.02, 0.8, 0.02, MAT.woodDark, 0, 0.45, 0.23);
  furnCollider(colliders, item, w, 0.5, wb, 0.95);
}

/* ---------------- 屋顶 ---------------- */
function pergola(g, item, colliders, wb) {
  const grp = base(g, item);
  const w = item.w || 3.0, d = item.d || 3.6, h = 2.45;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    addBox(grp, 0.12, h, 0.12, MAT.woodDark, sx * (w / 2 - 0.06), h / 2, sz * (d / 2 - 0.06));
    addCollider(colliders, item.x + sx * (w / 2 - 0.06) - 0.1, item.x + sx * (w / 2 - 0.06) + 0.1,
      item.z + sz * (d / 2 - 0.06) - 0.1, item.z + sz * (d / 2 - 0.06) + 0.1, 0, h, wb);
  }
  addBox(grp, w, 0.14, 0.12, MAT.woodDark, 0, h + 0.07, -d / 2 + 0.06);
  addBox(grp, w, 0.14, 0.12, MAT.woodDark, 0, h + 0.07, d / 2 - 0.06);
  addBox(grp, 0.12, 0.12, d, MAT.woodDark, -w / 2 + 0.06, h + 0.2, 0);
  addBox(grp, 0.12, 0.12, d, MAT.woodDark, w / 2 - 0.06, h + 0.2, 0);
  const n = Math.round(d / 0.28);
  for (let i = 0; i < n; i++) {
    addBox(grp, w - 0.1, 0.05, 0.04, MAT.wood, 0, h + 0.28, -d / 2 + 0.2 + i * 0.28);
  }
}

function outdoorSofa(g, item, colliders, wb) {
  const grp = base(g, item);
  const w = item.w || 2.2;
  addBox(grp, w, 0.28, 0.85, MAT.woodDark, 0, 0.28, 0);
  for (let i = 0; i < 3; i++) rbox(grp, w / 3 - 0.06, 0.16, 0.7, fab('#d8d2c2'), 0 + (i - 1) * w / 3, 0.48, 0.03, 0.04);
  rbox(grp, w, 0.5, 0.14, fab('#c7c0ae'), 0, 0.6, -0.34, 0.04);
  for (const s of [-1, 1]) addBox(grp, 0.12, 0.5, 0.85, MAT.woodDark, s * (w / 2 - 0.06), 0.45, 0);
  furnCollider(colliders, item, w, 0.9, wb, 0.9);
}

function outdoorTable(g, item) {
  const grp = base(g, item);
  const s = item.small ? 0.6 : 0.9;
  addBox(grp, s, 0.06, s, MAT.wood, 0, 0.42, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) addBox(grp, 0.05, 0.4, 0.05, MAT.woodDark, sx * (s / 2 - 0.08), 0.2, sz * (s / 2 - 0.08));
}

function outdoorChair(g, item) {
  const grp = base(g, item);
  addBox(grp, 0.5, 0.06, 0.5, MAT.wood, 0, 0.4, 0);
  const back = addBox(grp, 0.5, 0.5, 0.06, MAT.wood, 0, 0.65, -0.23);
  back.rotation.x = -0.12;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) addBox(grp, 0.04, 0.4, 0.04, MAT.woodDark, sx * 0.21, 0.2, sz * 0.21);
}

function lounge(g, item) {
  const grp = base(g, item);
  addBox(grp, 0.72, 0.1, 1.7, MAT.woodDark, 0, 0.26, 0);
  addBox(grp, 0.62, 0.09, 1.25, fab('#e0dacb'), 0, 0.34, 0.1);
  const back = addBox(grp, 0.62, 0.08, 0.6, fab('#e0dacb'), 0, 0.55, -0.66);
  back.rotation.x = -0.6;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) addBox(grp, 0.05, 0.22, 0.05, MAT.woodDark, sx * 0.3, 0.11, sz * 0.72);
}

function planter(g, item) {
  const grp = base(g, item);
  const s = item.s || 1;
  addBox(grp, 0.5 * s, 0.45 * s, 0.5 * s, MAT.concrete, 0, 0.22 * s, 0);
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry((0.18 + Math.random() * 0.12) * s, 1), i % 2 ? MAT.green : MAT.greenDark);
    b.position.set((Math.random() - 0.5) * 0.3 * s, (0.5 + Math.random() * 0.35) * s, (Math.random() - 0.5) * 0.3 * s);
    b.castShadow = true; grp.add(b);
  }
}

function outdoorLamp(g, item) {
  const grp = base(g, item);
  cyl(grp, 0.03, 1.2, MAT.metal, 0, 0.6, 0, 8);
  addBox(grp, 0.18, 0.28, 0.18, MAT.metal, 0, 1.25, 0);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.12), lampMat);
  glow.position.y = 1.24; grp.add(glow);
}

/* ---------------- 分发 ---------------- */
const builders = {
  sofa, armchair, coffeeTable, tvUnit, art, bed, nightstand, wardrobe, dresser, bench,
  plant, floorLamp, pendant, ceilLamp, diningTable, chair, sideboard, console: consoleTable,
  shoeCabinet, rug, rugRunner: rug, kitchen, island, stool, toilet, vanity, shower, bathtub,
  desk, deskChair, bookshelf, washer, laundryCabinet, pergola, outdoorSofa, outdoorTable,
  outdoorChair, lounge, planter, outdoorLamp,
};

export function addFurniture(group, items, colliders, worldBase) {
  for (const item of items) {
    const fn = builders[item.type];
    if (fn) fn(group, item, colliders, worldBase);
  }
}
