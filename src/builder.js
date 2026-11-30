import * as THREE from 'three';
import { MAT } from './materials.js';
import { SHELL, H, WALL_H, SLAB, LEVELS, STAIR, CORRIDOR, FLOOR_WALLS } from './data.js';

/* ---------------- 基础构件 ---------------- */
export function addBox(group, w, h, d, mat, x, y, z, { cast = true, receive = true } = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  group.add(mesh);
  return mesh;
}

export function addCyl(group, rTop, rBot, h, mat, x, y, z, seg = 20) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

export function addCollider(colliders, x0, x1, z0, z1, y0, y1, baseY = 0) {
  if (x1 - x0 < 0.01 || z1 - z0 < 0.01) return;
  colliders.push({
    x0: Math.min(x0, x1), x1: Math.max(x0, x1),
    z0: Math.min(z0, z1), z1: Math.max(z0, z1),
    y0: y0 + baseY, y1: y1 + baseY,
  });
}

/* ---------------- 墙体 ---------------- */
function wallBox(group, w, x0, x1, y0, y1, mat, baseY, colliders) {
  const { dir, at, t } = w;
  const len = x1 - x0;
  const h = y1 - y0;
  if (len <= 0.005 || h <= 0.005) return;
  if (dir === 'x') {
    addBox(group, len, h, t, mat, (x0 + x1) / 2, y0 + h / 2, at);
    addCollider(colliders, x0, x1, at - t / 2, at + t / 2, y0, y1, baseY);
  } else {
    addBox(group, t, h, len, mat, at, y0 + h / 2, (x0 + x1) / 2);
    addCollider(colliders, at - t / 2, at + t / 2, x0, x1, y0, y1, baseY);
  }
}

function openingFrame(group, w, op) {
  const { dir, at, t } = w;
  const fw = 0.055;           // 框料宽
  const depth = t + 0.03;
  const y0 = op.bottom;
  const y1 = op.top;
  const len = op.to - op.from;
  const mat = op.kind === 'door' ? MAT.woodDark : MAT.frame;

  const bar = (a0, a1, b0, b1, m = mat) => {
    const l = a1 - a0;
    const h = b1 - b0;
    if (l <= 0 || h <= 0) return;
    if (dir === 'x') addBox(group, l, h, depth, m, (a0 + a1) / 2, (b0 + b1) / 2, at);
    else addBox(group, depth, h, l, m, at, (b0 + b1) / 2, (a0 + a1) / 2);
  };

  // 四边框
  bar(op.from, op.from + fw, y0, y1);
  bar(op.to - fw, op.to, y0, y1);
  bar(op.from, op.to, y1 - fw, y1);
  if (op.kind === 'window' || op.kind === 'glassdoor') bar(op.from, op.to, y0, y0 + fw);

  if (op.kind === 'window' || op.kind === 'glassdoor') {
    const gm = MAT.glass;
    if (dir === 'x') {
      addBox(group, len - fw * 2, y1 - y0 - fw * 2, 0.02, gm, (op.from + op.to) / 2, (y0 + y1) / 2, at, { cast: false });
    } else {
      addBox(group, 0.02, y1 - y0 - fw * 2, len - fw * 2, gm, at, (y0 + y1) / 2, (op.from + op.to) / 2, { cast: false });
    }
    if (len > 1.7) {
      const mid = (op.from + op.to) / 2;
      if (dir === 'x') addBox(group, 0.035, y1 - y0, depth, MAT.frame, mid, (y0 + y1) / 2, at);
      else addBox(group, depth, y1 - y0, 0.035, MAT.frame, at, (y0 + y1) / 2, mid);
    }
    if (op.kind === 'window') {
      // 窗台板
      if (dir === 'x') addBox(group, len + 0.12, 0.04, t + 0.14, MAT.wallTrim, (op.from + op.to) / 2, y0 - 0.02, at);
      else addBox(group, t + 0.14, 0.04, len + 0.12, MAT.wallTrim, at, y0 - 0.02, (op.from + op.to) / 2);
    }
  }

  if (op.kind === 'door') {
    const leafW = len - 0.1;
    const leafH = y1 - y0 - 0.06;
    const pivot = new THREE.Group();
    const hingeAtFrom = op.hinge !== 'to';
    if (dir === 'x') {
      pivot.position.set(hingeAtFrom ? op.from + 0.05 : op.to - 0.05, y0 + 0.02, at);
      pivot.rotation.y = (hingeAtFrom ? -1 : 1) * (op.swing ?? 1) * 1.08;
      group.add(pivot);
      addBox(pivot, leafW, leafH, 0.042, MAT.oak, (hingeAtFrom ? 1 : -1) * leafW / 2, leafH / 2, 0);
      addCyl(pivot, 0.022, 0.022, 0.1, MAT.brass, (hingeAtFrom ? 1 : -1) * (leafW - 0.08), 1.0, 0.035, 10).rotation.z = Math.PI / 2;
    } else {
      pivot.position.set(at, y0 + 0.02, hingeAtFrom ? op.from + 0.05 : op.to - 0.05);
      pivot.rotation.y = (hingeAtFrom ? 1 : -1) * (op.swing ?? 1) * 1.08;
      group.add(pivot);
      addBox(pivot, 0.042, leafH, leafW, MAT.oak, 0, leafH / 2, (hingeAtFrom ? 1 : -1) * leafW / 2);
      addCyl(pivot, 0.022, 0.022, 0.1, MAT.brass, 0.035, 1.0, (hingeAtFrom ? 1 : -1) * (leafW - 0.08), 10).rotation.z = Math.PI / 2;
    }
  }
}

export function buildWalls(group, walls, baseY, colliders, mat = MAT.wall) {
  for (const w of walls) {
    const wm = w.t >= 0.2 ? MAT.exterior : mat;
    const ops = [...w.openings].sort((a, b) => a.from - b.from);
    let cursor = w.from;
    for (const op of ops) {
      wallBox(group, w, cursor, op.from, 0, w.h, wm, baseY, colliders);
      if (op.bottom > 0) wallBox(group, w, op.from, op.to, 0, op.bottom, wm, baseY, colliders);
      if (op.top < w.h) wallBox(group, w, op.from, op.to, op.top, w.h, wm, baseY, colliders);
      openingFrame(group, w, op);
      cursor = op.to;
    }
    wallBox(group, w, cursor, w.to, 0, w.h, wm, baseY, colliders);
  }
}

/* 立面横向线条与木格栅 */
function facadeTrim(group, levelLocalY) {
  const y = levelLocalY - 0.12;
  addBox(group, SHELL.w + 0.22, 0.16, 0.12, MAT.band, 0, y, SHELL.d / 2 + 0.01, { cast: false });
  addBox(group, SHELL.w + 0.22, 0.16, 0.12, MAT.band, 0, y, -SHELL.d / 2 - 0.01, { cast: false });
  addBox(group, 0.12, 0.16, SHELL.d + 0.02, MAT.band, SHELL.w / 2 + 0.01, y, 0, { cast: false });
  addBox(group, 0.12, 0.16, SHELL.d + 0.02, MAT.band, -SHELL.w / 2 - 0.01, y, 0, { cast: false });
}

function slatScreen(group, x0, x1, y0, y1, z, inset = 0) {
  const w = x1 - x0;
  const top = y1 - y0;
  addBox(group, w, 0.06, 0.08, MAT.woodDark, (x0 + x1) / 2, y1, z);
  addBox(group, w, 0.06, 0.08, MAT.woodDark, (x0 + x1) / 2, y0 + 0.06, z);
  const n = Math.floor(w / 0.16);
  for (let i = 0; i <= n; i++) {
    addBox(group, 0.05, top, 0.06, MAT.woodDark, x0 + (w * i) / n, y0 + top / 2, z + inset);
  }
}

/* ---------------- 楼板 / 地面 ---------------- */
export function addSlab(group, x0, z0, x1, z1, topMat, yTop = 0, thickness = SLAB, edgeMat = MAT.slabEdge) {
  const mats = [edgeMat, edgeMat, topMat, MAT.ceiling, edgeMat, edgeMat];
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, thickness, z1 - z0), mats);
  mesh.position.set((x0 + x1) / 2, yTop - thickness / 2, (z0 + z1) / 2);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  group.add(mesh);
  return mesh;
}

export function addFloorPatch(group, x0, z0, x1, z1, mat) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
  const mesh = new THREE.Mesh(g, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set((x0 + x1) / 2, 0.012, (z0 + z1) / 2);
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

/* ---------------- 玻璃栏杆 ---------------- */
export function addRailing(group, x0, z0, x1, z1, baseY, colliders, h = 1.06, color = MAT.metal, worldBase = 0) {
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const len = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
  if (len < 0.1) return;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  // 玻璃
  if (alongX) {
    addBox(group, len - 0.06, h - 0.12, 0.018, MAT.glassRail, cx, baseY + h / 2, cz, { cast: false });
    addBox(group, len, 0.045, 0.055, color, cx, baseY + h, cz);
  } else {
    addBox(group, 0.018, h - 0.12, len - 0.06, MAT.glassRail, cx, baseY + h / 2, cz, { cast: false });
    addBox(group, 0.055, 0.045, len, color, cx, baseY + h, cz);
  }
  // 立柱
  const posts = Math.max(2, Math.round(len / 1.35) + 1);
  for (let i = 0; i < posts; i++) {
    const t = posts === 1 ? 0.5 : i / (posts - 1);
    const px = alongX ? x0 + (x1 - x0) * t : x0;
    const pz = alongX ? z0 : z0 + (z1 - z0) * t;
    addBox(group, 0.05, h, 0.05, color, px, baseY + h / 2, pz);
  }
  addCollider(colliders,
    Math.min(x0, x1) - 0.03, Math.max(x0, x1) + 0.03,
    Math.min(z0, z1) - 0.03, Math.max(z0, z1) + 0.03,
    baseY, baseY + h, worldBase);
}

/* ---------------- 楼梯 ---------------- */
function inclinedRail(group, x, z0, z1, y0, y1) {
  const dz = z1 - z0, dy = y1 - y0;
  const len = Math.hypot(dz, dy);
  const mesh = addBox(group, 0.05, 0.05, len, MAT.metal, x, (y0 + y1) / 2, (z0 + z1) / 2);
  mesh.rotation.x = Math.atan2(dy, dz);
  return mesh;
}

export function buildStair(group, baseY, colliders) {
  const { x0, x1, zStart, zLanding, laneW, gap } = STAIR;
  const rise = H / 18;      // 0.175
  const tread = STAIR.tread; // 0.26
  const halfRise = rise * 9;
  const westX = x0 + laneW / 2;
  const eastX = x1 - laneW / 2;

  // 休息平台
  addBox(group, x1 - x0, 0.18, zLanding - STAIR.zEnd, MAT.concrete,
    (x0 + x1) / 2, halfRise - 0.09, (zLanding + STAIR.zEnd) / 2);

  // 两跑踏步
  const step = (x, z, w, top) => {
    const mats = [MAT.wallTrim, MAT.wallTrim, MAT.oak, MAT.wallTrim, MAT.wallTrim, MAT.wallTrim];
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.17, tread - 0.005), mats);
    m.position.set(x, top - 0.085, z);
    m.castShadow = true; m.receiveShadow = true;
    group.add(m);
  };
  for (let i = 0; i < 8; i++) {
    step(westX, zStart - tread * (i + 0.5), laneW, rise * (i + 1));
    step(eastX, zLanding + tread * (i + 0.5), laneW, halfRise + rise * (i + 1));
  }
  // 梯梁
  const beamA = addBox(group, 0.16, 0.24, Math.hypot(2.08, halfRise), MAT.metal,
    (westX + eastX) / 2, halfRise / 2 - 0.08, zStart - 1.04);
  beamA.rotation.x = Math.atan2(halfRise, 2.08);
  const beamB = addBox(group, 0.16, 0.24, Math.hypot(2.08, halfRise), MAT.metal,
    (westX + eastX) / 2, halfRise + halfRise / 2 - 0.08, zLanding + 1.04);
  beamB.rotation.x = -Math.atan2(halfRise, 2.08);

  // 墙面扶手（下跑）
  inclinedRail(group, x0 + 0.1, zStart, zLanding + 0.02, 1.0, 1.0 + halfRise - 0.18);
}

/* ---------------- 房间标签 ---------------- */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function makeLabel(text, { small = false, outdoor = false } = {}) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 180;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 180);
  const fs = 62;
  ctx.font = `600 ${fs}px "PingFang SC","Microsoft YaHei",sans-serif`;
  const tw = ctx.measureText(text).width;
  const pad = 46;
  const w = Math.min(492, tw + pad * 2 + 26);
  const x = (512 - w) / 2;
  ctx.fillStyle = outdoor ? 'rgba(44, 62, 42, 0.82)' : 'rgba(250, 248, 242, 0.93)';
  roundRect(ctx, x, 26, w, 128, 34);
  ctx.fill();
  if (!outdoor) {
    ctx.strokeStyle = 'rgba(79, 107, 74, 0.25)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.fillStyle = outdoor ? '#f3efe2' : '#4f6b4a';
  ctx.beginPath();
  ctx.arc(x + 34, 90, 7, 0, 7);
  ctx.fill();
  ctx.font = `600 ${fs}px "PingFang SC","Microsoft YaHei",sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = outdoor ? '#f7f3e8' : '#333b2e';
  ctx.fillText(text, x + 56, 92);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  const h = small ? 0.42 : 0.52;
  sp.scale.set(h * (512 / 180), h, 1);
  sp.renderOrder = 999;
  return sp;
}

/* ---------------- 屋顶 ---------------- */
function buildRoof(root, colliders) {
  const g = new THREE.Group();
  g.name = 'roof';
  g.position.y = LEVELS[3];
  root.add(g);
  const { x0, z0 } = { x0: -SHELL.w / 2, z0: -SHELL.d / 2 };
  const { x1, z1 } = { x1: SHELL.w / 2, z1: SHELL.d / 2 };

  // 屋面板（留楼梯洞口）
  addSlab(g, x0, z0, -1.8, z1, MAT.stone, 0, 0.2, MAT.wallOuter);
  addSlab(g, 0.6, z0, x1, z1, MAT.stone, 0, 0.2, MAT.wallOuter);
  addSlab(g, -1.8, -0.9, 0.6, z1, MAT.stone, 0, 0.2, MAT.wallOuter);

  // 女儿墙
  const p = 0.2, ph = 1.05;
  buildWalls(g, [
    { dir: 'x', at: z0 + p / 2, from: x0, to: x1, t: p, openings: [], h: ph },
    { dir: 'x', at: z1 - p / 2, from: x0, to: x1, t: p, openings: [], h: ph },
    { dir: 'z', at: x0 + p / 2, from: z0, to: z1, t: p, openings: [], h: ph },
    { dir: 'z', at: x1 - p / 2, from: z0, to: z1, t: p, openings: [], h: ph },
  ], LEVELS[3], colliders, MAT.wallOuter);

  // 楼梯洞玻璃护栏
  const hh = 1.05;
  addRailing(g, -1.8, -5.16, 0.6, -5.16, 0, colliders, hh, MAT.metal, LEVELS[3]);
  addRailing(g, -1.8, -5.16, -1.8, -0.9, 0, colliders, hh, MAT.metal, LEVELS[3]);
  addRailing(g, 0.6, -5.16, 0.6, -0.9, 0, colliders, hh, MAT.metal, LEVELS[3]);
  addRailing(g, -1.8, -0.9, -0.5, -0.9, 0, colliders, hh, MAT.metal, LEVELS[3]);
  addRailing(g, 0.54, -0.9, 0.6, -0.9, 0, colliders, hh, MAT.metal, LEVELS[3]);

  // 女儿墙压顶
  addBox(g, SHELL.w, 0.05, 0.26, MAT.wallTrim, 0, ph, -SHELL.d / 2 + p / 2);
  addBox(g, SHELL.w, 0.05, 0.26, MAT.wallTrim, 0, ph, SHELL.d / 2 - p / 2);
  addBox(g, 0.26, 0.05, SHELL.d, MAT.wallTrim, -SHELL.w / 2 + p / 2, ph, 0);
  addBox(g, 0.26, 0.05, SHELL.d, MAT.wallTrim, SHELL.w / 2 - p / 2, ph, 0);
  return g;
}

/* ---------------- 场地 ---------------- */
function tree(group, x, z, s = 1) {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * s, 0.12 * s, 1.6 * s, 8), MAT.woodDark);
  trunk.position.set(x, 0.8 * s - 0.45, z);
  trunk.castShadow = true;
  group.add(trunk);
  const tones = ['#6f8657', '#7d9163', '#5f7a4e', '#8a9c6c'];
  const blobs = [
    [0, 2.1, 0, 1.15], [0.55, 1.75, 0.2, 0.8], [-0.5, 1.85, -0.15, 0.85],
  ];
  blobs.forEach(([bx, by, bz, br], i) => {
    const geo = new THREE.IcosahedronGeometry(br * s, 1);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: tones[i % tones.length], roughness: 1, flatShading: true }));
    m.position.set(x + bx * s, by * s - 0.45, z + bz * s);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  });
}

function buildSite(root) {
  const g = new THREE.Group();
  g.name = 'site';
  root.add(g);

  // 草地
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), MAT.grass);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.46;
  ground.receiveShadow = true;
  g.add(ground);

  // 建筑基座
  addBox(g, SHELL.w + 0.3, 0.46, SHELL.d + 0.3, MAT.concrete, 0, -0.23, 0, { cast: false });
  // 入口门廊
  addBox(g, 3.6, 0.14, 1.7, MAT.stone, 0, -0.07, 6.05, { cast: false });
  addBox(g, 2.6, 0.14, 1.1, MAT.stone, 0.3, -0.21, 7.2, { cast: false });
  addBox(g, 2.6, 0.14, 1.1, MAT.stone, 0.3, -0.35, 8.15, { cast: false });
  // 门廊柱
  for (const x of [-1.68, 1.68]) {
    addBox(g, 0.26, 3.62, 0.26, MAT.wallOuter, x, 1.36, 6.85);
  }
  // 步道
  addBox(g, 2.6, 0.06, 7.6, MAT.path, 0.3, -0.43, 12.2, { cast: false });
  // 台阶侧壁
  for (const x of [-1.0, 1.6]) {
    addBox(g, 0.08, 0.18, 0.9, MAT.concrete, x, -0.29, 7.2, { cast: false });
  }

  // 树木
  tree(g, -8.2, 4.0, 1.15);
  tree(g, -7.4, -4.4, 0.95);
  tree(g, 8.6, -6.4, 1.05);
  tree(g, 9.4, 2.2, 0.85);
  tree(g, -6.6, 9.5, 0.9);
  tree(g, 7.8, 10.5, 1.1);
  tree(g, 10.5, -12.5, 1.25);

  // 灌木
  for (const [x, z, s] of [[-5.6, 3.4, 0.7], [-5.4, -2.2, 0.55], [5.7, 4.0, 0.6], [5.6, -1.8, 0.7], [-4.2, 7.4, 0.5], [4.9, 7.8, 0.55]]) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), new THREE.MeshStandardMaterial({ color: '#63794f', roughness: 1, flatShading: true }));
    m.position.set(x, -0.46 + s * 0.65, z);
    m.castShadow = true;
    g.add(m);
  }
  // 门廊壁灯
  for (const x of [-1.45, 1.45]) {
    addBox(g, 0.1, 0.22, 0.12, MAT.metal, x, 2.35, 5.36);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffe9bd', emissive: '#ffcf87', emissiveIntensity: 2 }));
    bulb.position.set(x, 2.35, 5.43);
    g.add(bulb);
  }
  return g;
}

/* ---------------- 总装 ---------------- */
export function buildArchitecture(root) {
  const colliders = [];
  const floors = [];

  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    g.name = `floor-${i}`;
    g.position.y = LEVELS[i];
    root.add(g);

    // 楼板（二层以上留楼梯洞）
    if (i === 0) {
      addSlab(g, -SHELL.w / 2, -SHELL.d / 2, SHELL.w / 2, SHELL.d / 2, MAT.woodFloor, 0);
    } else {
      addSlab(g, -SHELL.w / 2, -SHELL.d / 2, -1.8, SHELL.d / 2, MAT.woodFloor, 0);
      addSlab(g, 0.6, -SHELL.d / 2, SHELL.w / 2, SHELL.d / 2, MAT.woodFloor, 0);
      addSlab(g, -1.8, -0.9, 0.6, SHELL.d / 2, MAT.woodFloor, 0);
    }

    // 地面铺装
    if (i === 0) {
      addFloorPatch(g, 1.86, -5.16, 4.56, 0.9, MAT.tileFloor);
      addFloorPatch(g, -4.56, -5.16, -1.86, -3.0, MAT.tileFloor);
      addFloorPatch(g, 0.66, -5.16, 1.74, -3.4, MAT.tileFloor);
      addFloorPatch(g, -1.8, 3.85, 1.8, 5.16, MAT.stone);
    } else if (i === 1) {
      addFloorPatch(g, -4.56, -5.16, -1.86, -2.7, MAT.tileFloor);
      addFloorPatch(g, 1.86, -5.16, 4.56, -1.5, MAT.tileFloor);
      addFloorPatch(g, -1.9, 5.16, 1.9, 7.0, MAT.stone);
    } else {
      addFloorPatch(g, 1.86, -5.16, 4.56, -1.5, MAT.tileFloor);
    }

    const walls = FLOOR_WALLS[i];
    buildWalls(g, walls, LEVELS[i], colliders);
    buildStair(g, LEVELS[i], colliders);
    if (i > 0) facadeTrim(g, 0);
    if (i === 0) {
      slatScreen(g, -1.78, -0.58, 0.02, 2.72, 5.43);
      addBox(g, 0.34, 0.5, 0.06, MAT.woodDark, 1.35, 1.55, 5.44);
      addBox(g, 0.24, 0.12, 0.02, MAT.brass, 1.35, 1.55, 5.48);
    }
    if (i > 0) {
      addRailing(g, 0.6, -5.16, 0.6, -0.9, 0, colliders, 1.05, MAT.metal, LEVELS[i]);
    }
    floors.push({ group: g, level: LEVELS[i] });

    // 二层阳台
    if (i === 1) {
      addSlab(g, -1.9, 5.16, 1.9, 7.0, MAT.stone, 0, 0.22);
      addRailing(g, -1.9, 7.0, 1.9, 7.0, 0, colliders, 1.06, MAT.metal, LEVELS[1]);
      addRailing(g, -1.9, 5.16, -1.9, 7.0, 0, colliders, 1.06, MAT.metal, LEVELS[1]);
      addRailing(g, 1.9, 5.16, 1.9, 7.0, 0, colliders, 1.06, MAT.metal, LEVELS[1]);
      addBox(g, 3.9, 0.2, 0.1, MAT.band, 0, -0.13, 7.01);
      addBox(g, 0.1, 0.2, 1.85, MAT.band, -1.9, -0.13, 6.08);
      addBox(g, 0.1, 0.2, 1.85, MAT.band, 1.9, -0.13, 6.08);
      // 阳台木格栅屏风
      const sg = new THREE.Group();
      sg.position.set(0, 0, 0);
      g.add(sg);
      for (let k = 0; k < 12; k++) {
        addBox(sg, 0.05, 1.85, 0.07, MAT.woodDark, -1.86, 0.93, 5.55 + k * 0.1);
      }
      addBox(sg, 0.07, 0.06, 1.28, MAT.woodDark, -1.86, 1.86, 6.1);
      addBox(sg, 0.07, 0.06, 1.28, MAT.woodDark, -1.86, 0.08, 6.1);
    }
  }

  const roof = buildRoof(root, colliders);
  facadeTrim(roof, 0);
  const site = buildSite(root);
  return { floors, roof, site, colliders };
}
