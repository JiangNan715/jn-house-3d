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
// 石材贴图按墙体实际尺寸缩放，避免窄墙段纹理被压成条状
const WALL_UV_W = 13.0;
const WALL_UV_H = 2.91;
function scaleBoxUV(geo, w, h, d) {
  const uv = geo.attributes.uv;
  const su = w / WALL_UV_W, sv = h / WALL_UV_H, sd = d / WALL_UV_W;
  const scales = [
    [sd, sv], [sd, sv],   // ±x：u=z, v=y
    [su, sd], [su, sd],   // ±y：u=x, v=z
    [su, sv], [su, sv],   // ±z：u=x, v=y
  ];
  for (let f = 0; f < 6; f++) {
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, uv.getX(k) * scales[f][0], uv.getY(k) * scales[f][1]);
    }
  }
  uv.needsUpdate = true;
}
function wallBox(group, w, x0, x1, y0, y1, mat, baseY, colliders) {
  const { dir, at, t } = w;
  const len = x1 - x0;
  const h = y1 - y0;
  if (len <= 0.005 || h <= 0.005) return;
  const bw = dir === 'x' ? len : t;
  const bd = dir === 'x' ? t : len;
  const geo = new THREE.BoxGeometry(bw, h, bd);
  scaleBoxUV(geo, bw, h, bd);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (dir === 'x') {
    mesh.position.set((x0 + x1) / 2, y0 + h / 2, at);
    addCollider(colliders, x0, x1, at - t / 2, at + t / 2, y0, y1, baseY);
  } else {
    mesh.position.set(at, y0 + h / 2, (x0 + x1) / 2);
    addCollider(colliders, at - t / 2, at + t / 2, x0, x1, y0, y1, baseY);
  }
  group.add(mesh);
}

function addArchTop(group, w, op) {
  if (w.dir !== 'x') return;
  const len = op.to - op.from;
  const spring = op.spring ?? (op.top - 0.35);
  const rise = op.top - spring;
  if (len < 0.3 || rise < 0.08) return;
  const outward = w.at > 0 ? 1 : -1;
  const z = w.at + outward * (w.t / 2 + 0.01);

  // 矩形上角填充：挖出椭圆拱洞
  const rx = len / 2 - 0.02;
  const ry = rise - 0.01;
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.01);
  shape.lineTo(len, -0.01);
  shape.lineTo(len, rise + 0.04);
  shape.lineTo(0, rise + 0.04);
  shape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(len / 2 - rx, 0.02);
  hole.absellipse(len / 2, 0.02, rx, ry, Math.PI, 0, true);
  hole.lineTo(len / 2 - rx, 0.02);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false, curveSegments: 28 });
  const panel = new THREE.Mesh(geo, MAT.stoneTrim);
  panel.position.set(op.from, spring, z);
  panel.castShadow = true;
  group.add(panel);

  // 拱形线条
  const curve = new THREE.EllipseCurve(0, 0, rx, ry, Math.PI, 0, true, 0);
  const pts = curve.getPoints(30).map((p) => new THREE.Vector3(p.x, p.y, 0));
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.032, 6, false),
    MAT.wallTrim
  );
  tube.position.set(op.from + len / 2, spring + 0.02, z + outward * 0.08);
  tube.castShadow = true;
  group.add(tube);

  // 拱心石
  addBox(group, 0.16, 0.3, 0.1, MAT.stoneTrim,
    op.from + len / 2, spring + rise * 0.55, z + outward * 0.08);
}

function addFacadeSurround(group, w, op) {
  const { dir, at, t } = w;
  const outward = at > 0 ? 1 : -1;
  const off = t / 2 + 0.03;
  const face = at + outward * off;
  const trimW = 0.11, trimD = 0.1;
  const spring = op.spring ?? (op.top - 0.35);
  const isArch = op.kind === 'archwindow';
  const isDoor = op.kind === 'door';

  const put = (along0, along1, y0, y1, depth = trimD) => {
    if (along1 - along0 <= 0.001 || y1 - y0 <= 0.001) return;
    if (dir === 'x') addBox(group, along1 - along0, y1 - y0, depth, MAT.stoneTrim, (along0 + along1) / 2, (y0 + y1) / 2, face);
    else addBox(group, depth, y1 - y0, along1 - along0, MAT.stoneTrim, face, (y0 + y1) / 2, (along0 + along1) / 2);
  };

  if (isDoor) {
    if (!op.entry) {
      put(op.from - trimW, op.from, op.bottom, op.top);
      put(op.to, op.to + trimW, op.bottom, op.top);
    }
    return;
  }

  // 左右石材边框
  const sideTop = isArch ? spring : op.top;
  put(op.from - trimW, op.from, op.bottom - 0.08, sideTop);
  put(op.to, op.to + trimW, op.bottom - 0.08, sideTop);
  // 窗台
  put(op.from - trimW - 0.06, op.to + trimW + 0.06, op.bottom - 0.14, op.bottom - 0.06, trimD + 0.08);
  if (!isArch) {
    // 过梁 + 拱心石
    put(op.from - trimW - 0.06, op.to + trimW + 0.06, op.top, op.top + 0.16, trimD + 0.04);
    const mid = (op.from + op.to) / 2;
    if (dir === 'x') addBox(group, 0.2, 0.28, trimD + 0.08, MAT.stoneTrim, mid, op.top + 0.1, face);
    else addBox(group, trimD + 0.08, 0.28, 0.2, MAT.stoneTrim, face, op.top + 0.1, mid);
  }
}

function openingFrame(group, w, op) {
  const { dir, at, t } = w;
  const fw = 0.055;           // 框料宽
  const depth = t + 0.03;
  const y0 = op.bottom;
  const y1 = op.top;
  const len = op.to - op.from;
  const isArch = op.kind === 'archwindow';
  const spring = op.spring ?? (y1 - 0.35);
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
  if (!isArch) bar(op.from, op.to, y1 - fw, y1);
  else bar(op.from, op.to, spring - fw / 2, spring + fw / 2);
  if (op.kind === 'window' || op.kind === 'archwindow' || op.kind === 'glassdoor') bar(op.from, op.to, y0, y0 + fw);

  if (op.kind === 'window' || op.kind === 'archwindow' || op.kind === 'glassdoor') {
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
    if (op.kind === 'window' || op.kind === 'archwindow') {
      // 窗台板
      if (dir === 'x') addBox(group, len + 0.12, 0.04, t + 0.14, MAT.wallTrim, (op.from + op.to) / 2, y0 - 0.02, at);
      else addBox(group, t + 0.14, 0.04, len + 0.12, MAT.wallTrim, at, y0 - 0.02, (op.from + op.to) / 2);
    }
    if (isArch) addArchTop(group, w, op);
  }

  if (op.kind === 'door') {
    const leafH = y1 - y0 - 0.06;
    if (op.double) {
      const leafW = (len - 0.14) / 2;
      for (const side of [-1, 1]) {
        const pivot = new THREE.Group();
        if (dir === 'x') {
          const from = side < 0;
          pivot.position.set(from ? op.from + 0.05 : op.to - 0.05, y0 + 0.02, at);
          pivot.rotation.y = (from ? 1 : -1) * (op.swing ?? 1) * 0.52;
          group.add(pivot);
          addBox(pivot, leafW, leafH, 0.05, MAT.woodDark, (from ? 1 : -1) * leafW / 2, leafH / 2, 0);
          // 门芯板
          addBox(pivot, leafW * 0.62, leafH * 0.34, 0.012, MAT.oak, (from ? 1 : -1) * leafW / 2, leafH * 0.3, 0.032);
          addBox(pivot, leafW * 0.62, leafH * 0.38, 0.012, MAT.oak, (from ? 1 : -1) * leafW / 2, leafH * 0.7, 0.032);
          addCyl(pivot, 0.02, 0.02, 0.16, MAT.brass, (from ? 1 : -1) * (leafW - 0.1), 1.05, 0.045, 10).rotation.z = Math.PI / 2;
        } else {
          const from = side < 0;
          pivot.position.set(at, y0 + 0.02, from ? op.from + 0.05 : op.to - 0.05);
          pivot.rotation.y = (from ? 1 : -1) * (op.swing ?? 1) * 0.52;
          group.add(pivot);
          addBox(pivot, 0.05, leafH, leafW, MAT.woodDark, 0, leafH / 2, (from ? 1 : -1) * leafW / 2);
        }
      }
    } else {
      const leafW = len - 0.1;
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

  // 外立面石材门套/窗套
  if (t >= 0.2) addFacadeSurround(group, w, op);
}

/* 外墙：外侧为石材，内侧为室内乳胶漆 */
function wallMaterials(w) {
  const mats = new Array(6).fill(MAT.exterior);
  const inner = w.dir === 'x'
    ? (w.at > 0 ? 5 : 4)
    : (w.at > 0 ? 1 : 0);
  mats[inner] = MAT.wall;
  return mats;
}

export function buildWalls(group, walls, baseY, colliders, mat = MAT.wall) {
  for (const w of walls) {
    const wm = w.t >= 0.2 ? wallMaterials(w) : mat;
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

/* 立面横向线条与石材细节 */
function facadeTrim(group, levelLocalY, crown = false) {
  const y = levelLocalY - (crown ? 0.16 : 0.13);
  const h = crown ? 0.32 : 0.2;
  const depth = crown ? 0.3 : 0.2;
  addBox(group, SHELL.w + 0.26, h, depth, MAT.stoneTrim, 0, y, SHELL.d / 2 + 0.03);
  addBox(group, SHELL.w + 0.26, h, depth, MAT.stoneTrim, 0, y, -SHELL.d / 2 - 0.03);
  addBox(group, depth, h, SHELL.d + 0.06, MAT.stoneTrim, SHELL.w / 2 + 0.03, y, 0);
  addBox(group, depth, h, SHELL.d + 0.06, MAT.stoneTrim, -SHELL.w / 2 - 0.03, y, 0);
  // 顶部压条
  addBox(group, SHELL.w + 0.34, 0.07, depth + 0.06, MAT.baluster, 0, y + h / 2 + 0.035, SHELL.d / 2 + 0.03);
  addBox(group, SHELL.w + 0.34, 0.07, depth + 0.06, MAT.baluster, 0, y + h / 2 + 0.035, -SHELL.d / 2 - 0.03);
  addBox(group, depth + 0.06, 0.07, SHELL.d + 0.12, MAT.baluster, SHELL.w / 2 + 0.03, y + h / 2 + 0.035, 0);
  addBox(group, depth + 0.06, 0.07, SHELL.d + 0.12, MAT.baluster, -SHELL.w / 2 - 0.03, y + h / 2 + 0.035, 0);
  // 齿饰
  const step = crown ? 0.3 : 0.36;
  for (let x = -SHELL.w / 2 + 0.25; x <= SHELL.w / 2 - 0.2; x += step) {
    addBox(group, 0.08, 0.11, 0.11, MAT.stoneTrim, x, y - h / 2 - 0.055, SHELL.d / 2 + 0.07, { cast: false });
    addBox(group, 0.08, 0.11, 0.11, MAT.stoneTrim, x, y - h / 2 - 0.055, -SHELL.d / 2 - 0.07, { cast: false });
  }
  for (let z = -SHELL.d / 2 + 0.25; z <= SHELL.d / 2 - 0.2; z += step) {
    addBox(group, 0.11, 0.11, 0.08, MAT.stoneTrim, SHELL.w / 2 + 0.07, y - h / 2 - 0.055, z, { cast: false });
    addBox(group, 0.11, 0.11, 0.08, MAT.stoneTrim, -SHELL.w / 2 - 0.07, y - h / 2 - 0.055, z, { cast: false });
  }
}

function addFacadeDetails(group, i) {
  // 四角隅石（三层西南角为露台，不再做隅石）
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      if (i === 2 && sx === -1 && sz === 1) continue;
      for (let k = 0; k < 6; k++) {
        const y = 0.24 + k * 0.46;
        const w = k % 2 === 0 ? 0.44 : 0.3;
        addBox(group, w, 0.4, 0.34, MAT.stoneTrim, sx * (SHELL.w / 2 - w / 2 + 0.02), y, sz * (SHELL.d / 2 - 0.15));
        addBox(group, 0.34, 0.4, w, MAT.stoneTrim, sx * (SHELL.w / 2 - 0.15), y, sz * (SHELL.d / 2 - w / 2 + 0.02));
      }
    }
  }
  if (i < 2) {
    // 中央门廊两侧壁柱
    for (const x of [-2.25, 2.25]) {
      addBox(group, 0.3, 2.72, 0.12, MAT.stoneTrim, x, 1.36, SHELL.d / 2 + 0.07);
      addBox(group, 0.4, 0.14, 0.2, MAT.stoneTrim, x, 2.76, SHELL.d / 2 + 0.08);
      addBox(group, 0.4, 0.12, 0.2, MAT.stoneTrim, x, 0.06, SHELL.d / 2 + 0.08);
      addBox(group, 0.2, 2.3, 0.03, MAT.band, x, 1.42, SHELL.d / 2 + 0.14, { cast: false });
    }
  } else {
    // 塔楼西南角壁柱
    addBox(group, 0.22, WALL_H, 0.14, MAT.stoneTrim, 2.0, WALL_H / 2, SHELL.d / 2 + 0.07);
    addBox(group, 0.32, 0.1, 0.2, MAT.stoneTrim, 2.0, WALL_H - 0.05, SHELL.d / 2 + 0.08);
    addBox(group, 0.32, 0.1, 0.2, MAT.stoneTrim, 2.0, 0.06, SHELL.d / 2 + 0.08);
  }
  // 一层勒脚
  if (i === 0) {
    const y = 0.16;
    addBox(group, SHELL.w - 2.2, 0.32, 0.14, MAT.stoneBase, 0, y, SHELL.d / 2 + 0.08);
    addBox(group, SHELL.w, 0.32, 0.14, MAT.stoneBase, 0, y, -SHELL.d / 2 - 0.08);
    addBox(group, 0.14, 0.32, SHELL.d, MAT.stoneBase, SHELL.w / 2 + 0.08, y, 0);
    addBox(group, 0.14, 0.32, SHELL.d, MAT.stoneBase, -SHELL.w / 2 - 0.08, y, 0);
    addBox(group, SHELL.w - 2.2, 0.05, 0.2, MAT.stoneTrim, 0, 0.33, SHELL.d / 2 + 0.09);
  }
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

/* ---------------- 欧式宝瓶栏杆 / 阳台 ---------------- */
let balusterGeo = null;
function getBalusterGeo() {
  if (!balusterGeo) {
    const profile = [
      [0.055, 0.0], [0.085, 0.035], [0.07, 0.1], [0.042, 0.2], [0.04, 0.32],
      [0.062, 0.42], [0.085, 0.54], [0.07, 0.64], [0.046, 0.74], [0.046, 0.8],
      [0.068, 0.85], [0.068, 0.9],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    balusterGeo = new THREE.LatheGeometry(profile, 8);
  }
  return balusterGeo;
}

export function addBalustrade(group, x0, z0, x1, z1, baseY, colliders, h = 1.0, worldBase = 0) {
  const alongX = Math.abs(x1 - x0) >= Math.abs(z1 - z0);
  const len = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
  if (len < 0.1) return;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  // 底座与扶手
  if (alongX) {
    addBox(group, len, 0.13, 0.22, MAT.stoneTrim, cx, baseY + 0.065, cz);
    addBox(group, len + 0.06, 0.075, 0.23, MAT.baluster, cx, baseY + h - 0.037, cz);
  } else {
    addBox(group, 0.22, 0.13, len, MAT.stoneTrim, cx, baseY + 0.065, cz);
    addBox(group, 0.23, 0.075, len + 0.06, MAT.baluster, cx, baseY + h - 0.037, cz);
  }
  // 端柱
  const post = (px, pz) => addBox(group, 0.18, h, 0.18, MAT.baluster, px, baseY + h / 2, pz);
  post(x0, z0); post(x1, z1);
  // 宝瓶
  const geo = getBalusterGeo();
  const inner = Math.max(0.2, len - 0.34);
  const n = Math.max(2, Math.round(inner / 0.17));
  for (let i = 0; i <= n; i++) {
    const t = 0.17 / len + (i / n) * (1 - 0.34 / len);
    const px = x0 + (x1 - x0) * t;
    const pz = z0 + (z1 - z0) * t;
    const b = new THREE.Mesh(geo, MAT.baluster);
    b.scale.y = (h - 0.23) / 0.9;
    b.position.set(px, baseY + 0.1, pz);
    b.castShadow = true;
    b.receiveShadow = true;
    group.add(b);
  }
  addCollider(colliders,
    Math.min(x0, x1) - 0.1, Math.max(x0, x1) + 0.1,
    Math.min(z0, z1) - 0.1, Math.max(z0, z1) + 0.1,
    baseY, baseY + h, worldBase);
}

function balconyBracket(group, x, z) {
  addBox(group, 0.2, 0.38, 0.28, MAT.stoneTrim, x, -0.42, z);
  addBox(group, 0.3, 0.12, 0.42, MAT.stoneTrim, x, -0.2, z + 0.04);
}

function balconyFascia(group, x0, x1, z) {
  addBox(group, x1 - x0, 0.2, 0.14, MAT.stoneTrim, (x0 + x1) / 2, -0.11, z);
  addBox(group, x1 - x0 + 0.1, 0.05, 0.2, MAT.stoneTrim, (x0 + x1) / 2, -0.23, z);
}

function addBalconies(g, i, colliders) {
  if (i !== 1) return; // 三层改为大露台
  const wb = LEVELS[i];

  // 二层左侧阳台
  const L = { x0: -5.6, x1: -2.95, z0: 5.16, z1: 6.55 };
  addSlab(g, L.x0, L.z0, L.x1, L.z1, MAT.stone, 0, 0.22);
  balconyFascia(g, L.x0, L.x1, L.z1);
  addBox(g, 0.14, 0.2, L.z1 - L.z0, MAT.stoneTrim, L.x0, -0.11, (L.z0 + L.z1) / 2);
  addBox(g, 0.14, 0.2, L.z1 - L.z0, MAT.stoneTrim, L.x1, -0.11, (L.z0 + L.z1) / 2);
  addBalustrade(g, L.x0, L.z1, L.x1, L.z1, 0, colliders, 1.02, wb);
  addBalustrade(g, L.x0, L.z0, L.x0, L.z1, 0, colliders, 1.02, wb);
  addBalustrade(g, L.x1, L.z0, L.x1, L.z1, 0, colliders, 1.02, wb);
  balconyBracket(g, -5.15, 5.34);
  balconyBracket(g, -3.4, 5.34);

  // 二层中央大阳台（门廊上方）
  const C = { x0: -2.2, x1: 2.2, z0: 5.16, z1: 7.0 };
  addSlab(g, C.x0, C.z0, C.x1, C.z1, MAT.stone, 0, 0.24);
  balconyFascia(g, C.x0, C.x1, C.z1);
  addBox(g, 0.14, 0.22, C.z1 - C.z0, MAT.stoneTrim, C.x0, -0.12, (C.z0 + C.z1) / 2);
  addBox(g, 0.14, 0.22, C.z1 - C.z0, MAT.stoneTrim, C.x1, -0.12, (C.z0 + C.z1) / 2);
  addBalustrade(g, C.x0, C.z1, C.x1, C.z1, 0, colliders, 1.04, wb);
  addBalustrade(g, C.x0, C.z0, C.x0, C.z1, 0, colliders, 1.04, wb);
  addBalustrade(g, C.x1, C.z0, C.x1, C.z1, 0, colliders, 1.04, wb);
  // 阳台底部横梁
  addBox(g, 4.5, 0.26, 0.3, MAT.stoneTrim, 0, -0.4, 6.82);
  addBox(g, 4.7, 0.08, 0.4, MAT.stoneTrim, 0, -0.55, 6.82);
}

/* ---------------- 三层大露台 ---------------- */
function buildRoofTerrace(g, colliders) {
  const wb = LEVELS[2];

  // 宝瓶石栏杆：前缘与西侧
  addBalustrade(g, -6.28, 5.12, 1.7, 5.12, 0, colliders, 1.05, wb);
  addBalustrade(g, -6.28, 2.34, -6.28, 5.12, 0, colliders, 1.05, wb);

  // 西南角白色方柱，托起黑色廊架
  const px = -6.05, pz = 4.95;
  addBox(g, 0.56, 0.22, 0.56, MAT.stoneTrim, px, 0.11, pz);
  addBox(g, 0.36, 3.3, 0.36, MAT.baluster, px, 1.87, pz);
  addBox(g, 0.5, 0.14, 0.5, MAT.stoneTrim, px, 3.58, pz);
  addBox(g, 0.46, 0.07, 0.46, MAT.baluster, px, 3.67, pz);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.31, 0.3, 4), MAT.roofTile);
  cap.rotation.y = Math.PI / 4;
  cap.position.set(px, 3.85, pz);
  cap.castShadow = true;
  g.add(cap);
  addCollider(colliders, px - 0.3, px + 0.3, pz - 0.3, pz + 0.3, 0, 3.8, wb);

  // 黑色钢构玻璃廊架
  const bx0 = -6.05, bx1 = 1.62, bz0 = 2.4, bz1 = 4.95, h = 2.55;
  const dark = MAT.metal;
  for (const [x, z] of [[-4.15, bz1], [bx1, bz1]]) {
    addBox(g, 0.1, h, 0.1, dark, x, h / 2, z);
    addBox(g, 0.18, 0.1, 0.18, dark, x, 0.05, z);
    addCollider(colliders, x - 0.1, x + 0.1, z - 0.1, z + 0.1, 0, h, wb);
  }
  // 主梁
  addBox(g, bx1 - bx0 + 0.12, 0.16, 0.12, dark, (bx0 + bx1) / 2, h + 0.08, bz1);
  addBox(g, bx1 - bx0 + 0.12, 0.14, 0.12, dark, (bx0 + bx1) / 2, h + 0.07, bz0);
  addBox(g, 0.12, 0.16, bz1 - bz0, dark, bx0, h + 0.08, (bz0 + bz1) / 2);
  addBox(g, 0.12, 0.16, bz1 - bz0, dark, bx1, h + 0.08, (bz0 + bz1) / 2);
  // 檩条
  for (const z of [3.0, 3.55, 4.1, 4.65]) {
    addBox(g, bx1 - bx0, 0.06, 0.08, dark, (bx0 + bx1) / 2, h + 0.19, z);
  }
  // 椽条
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const x = bx0 + ((bx1 - bx0) * i) / n;
    addBox(g, 0.05, 0.08, bz1 - bz0, dark, x, h + 0.25, (bz0 + bz1) / 2);
  }
  // 玻璃顶
  const panels = 4;
  for (let i = 0; i < panels; i++) {
    const x0 = bx0 + ((bx1 - bx0) * i) / panels;
    const x1 = bx0 + ((bx1 - bx0) * (i + 1)) / panels;
    addBox(g, x1 - x0 - 0.08, 0.02, bz1 - bz0 - 0.1, MAT.pergolaGlass,
      (x0 + x1) / 2, h + 0.3, (bz0 + bz1) / 2, { cast: false, receive: false });
  }
  // 靠墙收边
  addBox(g, bx1 - bx0, 0.08, 0.1, dark, (bx0 + bx1) / 2, h + 0.32, bz0 + 0.04);

  // 新南墙西南角壁柱
  addBox(g, 0.3, WALL_H, 0.3, MAT.stoneTrim, -6.32, WALL_H / 2, 2.3);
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
  const beamA = addBox(group, 0.16, 0.24, Math.hypot(2.08, halfRise), MAT.wallTrim,
    (westX + eastX) / 2, halfRise / 2 - 0.08, zStart - 1.04);
  beamA.rotation.x = Math.atan2(halfRise, 2.08);
  const beamB = addBox(group, 0.16, 0.24, Math.hypot(2.08, halfRise), MAT.wallTrim,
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

/* ---------------- 蓝色四坡屋顶 / 平屋面 ---------------- */
function buildHipRoofGeometry(w, d, rise, ridgeHalf) {
  const hw = w / 2;
  const hd = d / 2;
  const ridgeY = rise;
  const rx = Math.min(ridgeHalf, hw * 0.82);
  const pos = [], uv = [];
  const quad = (a, b, c, d, ua, ub, uc, ud) => {
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    uv.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud);
  };
  const tri = (a, b, c, ua, ub, uc) => {
    pos.push(...a, ...b, ...c);
    uv.push(...ua, ...ub, ...uc);
  };
  const U = (x) => (x + hw) / 0.55;
  const V = (z) => (hd - Math.abs(z)) / 0.42;
  // 前后坡
  quad([-hw, 0, hd], [hw, 0, hd], [rx, ridgeY, 0], [-rx, ridgeY, 0],
    [U(-hw), 0], [U(hw), 0], [U(rx), V(0)], [U(-rx), V(0)]);
  quad([hw, 0, -hd], [-hw, 0, -hd], [-rx, ridgeY, 0], [rx, ridgeY, 0],
    [U(hw), 0], [U(-hw), 0], [U(-rx), V(0)], [U(rx), V(0)]);
  // 东西两侧坡
  const slopeV = (hw - rx) / 0.42;
  tri([-hw, 0, -hd], [-hw, 0, hd], [-rx, ridgeY, 0],
    [0, 0], [2 * hd / 0.55, 0], [hd / 0.55, slopeV]);
  tri([hw, 0, hd], [hw, 0, -hd], [rx, ridgeY, 0],
    [2 * hd / 0.55, 0], [0, 0], [hd / 0.55, slopeV]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return { geo, hw, hd, ridgeY, rx };
}

function beamBetween(group, a, b, r, mat) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 0.01) return;
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.15, len, 8), mat);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  group.add(mesh);
}

function buildTowerRoof(g) {
  const cx = 4.12;
  const { geo, hw, hd, ridgeY, rx } = buildHipRoofGeometry(5.46, 11.26, 1.5, 0.95);
  const roofMesh = new THREE.Mesh(geo, MAT.roofTile);
  roofMesh.position.x = cx;
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  g.add(roofMesh);

  // 檐口、封檐板、檐底
  const fy = -0.14;
  addBox(g, hw * 2 + 0.08, 0.28, 0.18, MAT.dormerWhite, cx, fy, hd);
  addBox(g, hw * 2 + 0.08, 0.28, 0.18, MAT.dormerWhite, cx, fy, -hd);
  addBox(g, 0.18, 0.28, hd * 2 + 0.08, MAT.dormerWhite, cx + hw, fy, 0);
  addBox(g, 0.18, 0.28, hd * 2 + 0.08, MAT.dormerWhite, cx - hw, fy, 0);
  addBox(g, hw * 2, 0.06, 0.6, MAT.stoneTrim, cx, -0.03, hd - 0.3, { cast: false });
  addBox(g, hw * 2, 0.06, 0.6, MAT.stoneTrim, cx, -0.03, -hd + 0.3, { cast: false });
  addBox(g, 0.6, 0.06, hd * 2, MAT.stoneTrim, cx + hw - 0.3, -0.03, 0, { cast: false });
  addBox(g, 0.6, 0.06, hd * 2, MAT.stoneTrim, cx - hw + 0.3, -0.03, 0, { cast: false });

  // 檐下齿饰
  for (let x = cx - hw + 0.3; x <= cx + hw - 0.2; x += 0.36) {
    addBox(g, 0.09, 0.12, 0.1, MAT.dormerWhite, x, -0.33, hd + 0.02, { cast: false });
    addBox(g, 0.09, 0.12, 0.1, MAT.dormerWhite, x, -0.33, -hd - 0.02, { cast: false });
  }

  // 屋脊与戗脊
  beamBetween(g, new THREE.Vector3(cx - rx, ridgeY, 0), new THREE.Vector3(cx + rx, ridgeY, 0), 0.1, MAT.roofRidge);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    beamBetween(g,
      new THREE.Vector3(cx + sx * hw, 0.02, sz * hd),
      new THREE.Vector3(cx + sx * rx, ridgeY, 0), 0.08, MAT.roofRidge);
  }
}

function buildRoof(root) {
  const g = new THREE.Group();
  g.name = 'roof';
  g.position.y = LEVELS[3];
  root.add(g);

  // 西/中段平屋面（三层退台后方）
  addSlab(g, -6.5, -5.4, 1.74, 2.32, MAT.concrete, 0, 0.24, MAT.stoneTrim);
  // 东侧塔楼顶板
  addSlab(g, 1.74, -5.4, 6.5, 5.4, MAT.ceiling, 0, 0.24, MAT.stoneTrim);

  // 女儿墙（西、北、南）
  const ph = 0.62;
  addBox(g, 8.24, ph, 0.24, MAT.wall, -2.38, ph / 2, -5.28);
  addBox(g, 0.24, ph, 7.6, MAT.wall, -6.38, ph / 2, -1.48);
  addBox(g, 8.24, ph, 0.24, MAT.wall, -2.38, ph / 2, 2.20);
  // 压顶
  addBox(g, 8.36, 0.07, 0.34, MAT.stoneTrim, -2.38, ph + 0.035, -5.28);
  addBox(g, 0.34, 0.07, 7.7, MAT.stoneTrim, -6.38, ph + 0.035, -1.48);
  addBox(g, 8.36, 0.07, 0.34, MAT.stoneTrim, -2.38, ph + 0.035, 2.20);
  // 女儿墙下沿线条
  addBox(g, 8.4, 0.16, 0.28, MAT.stoneTrim, -2.38, -0.1, -5.28);
  addBox(g, 0.28, 0.16, 7.7, MAT.stoneTrim, -6.38, -0.1, -1.48);
  addBox(g, 8.4, 0.16, 0.28, MAT.stoneTrim, -2.38, -0.1, 2.20);
  // 南侧女儿墙齿饰
  for (let x = -6.35; x <= 1.65; x += 0.34) {
    addBox(g, 0.08, 0.11, 0.1, MAT.stoneTrim, x, ph - 0.16, 2.36, { cast: false });
  }

  // 塔楼顶部白色檐带（抬高体量，让蓝顶更像参考图中的塔帽）
  addBox(g, 4.86, 0.3, 0.2, MAT.dormerWhite, 4.12, -0.15, 5.28);
  addBox(g, 4.86, 0.3, 0.2, MAT.dormerWhite, 4.12, -0.15, -5.28);
  addBox(g, 0.2, 0.3, 10.7, MAT.dormerWhite, 1.74, -0.15, 0);
  addBox(g, 0.2, 0.3, 10.7, MAT.dormerWhite, 6.5, -0.15, 0);

  const bandH = 0.62;
  addBox(g, 4.86, bandH, 0.22, MAT.wall, 4.12, bandH / 2, 5.28);
  addBox(g, 4.86, bandH, 0.22, MAT.wall, 4.12, bandH / 2, -5.28);
  addBox(g, 0.22, bandH, 10.56, MAT.wall, 1.74, bandH / 2, 0);
  addBox(g, 0.22, bandH, 10.56, MAT.wall, 6.5, bandH / 2, 0);
  // 南面装饰浮雕带
  addBox(g, 2.5, 0.32, 0.04, MAT.stoneTrim, 4.12, 0.31, 5.405, { cast: false });
  addBox(g, 2.2, 0.2, 0.05, MAT.baluster, 4.12, 0.31, 5.42, { cast: false });
  const bandMedal = new THREE.Mesh(new THREE.CircleGeometry(0.1, 18), MAT.stoneTrim);
  bandMedal.position.set(4.12, 0.31, 5.46);
  g.add(bandMedal);

  const tower = new THREE.Group();
  tower.position.y = bandH;
  g.add(tower);
  buildTowerRoof(tower);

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

function buildSite(root, colliders) {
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

  // 入口平台与台阶
  addBox(g, 4.7, 0.46, 1.9, MAT.stone, 0, -0.23, 6.1, { cast: false });
  addBox(g, 5.1, 0.31, 0.34, MAT.stone, 0, -0.305, 7.22, { cast: false });
  addBox(g, 5.5, 0.16, 0.34, MAT.stone, 0, -0.38, 7.56, { cast: false });
  addBox(g, 5.1, 0.05, 0.38, MAT.stoneTrim, 0, -0.17, 7.22, { cast: false });
  addBox(g, 5.5, 0.05, 0.38, MAT.stoneTrim, 0, -0.32, 7.56, { cast: false });
  // 平台两侧矮墙
  for (const x of [-2.3, 2.3]) {
    addBox(g, 0.16, 0.46, 1.9, MAT.stoneTrim, x, -0.23, 6.1);
    addBox(g, 0.24, 0.08, 1.96, MAT.baluster, x, 0.02, 6.1);
  }

  // 门廊柱（托起二层阳台）
  for (const x of [-1.85, 1.85]) {
    addBox(g, 0.48, 0.18, 0.48, MAT.stoneTrim, x, 0.09, 6.72);
    addBox(g, 0.36, 0.24, 0.36, MAT.stoneTrim, x, 0.3, 6.72);
    addBox(g, 0.28, 2.2, 0.28, MAT.baluster, x, 1.52, 6.72);
    for (let k = -1; k <= 1; k++) {
      addBox(g, 0.022, 2.0, 0.03, MAT.stoneTrim, x + k * 0.075, 1.5, 6.86, { cast: false });
    }
    addBox(g, 0.4, 0.16, 0.4, MAT.stoneTrim, x, 2.7, 6.72);
    addBox(g, 0.5, 0.1, 0.5, MAT.stoneTrim, x, 2.83, 6.72);
    addCollider(colliders, x - 0.27, x + 0.27, 6.45, 6.99, 0, 2.9, 0);
  }
  addBox(g, 4.2, 0.28, 0.34, MAT.stoneTrim, 0, 2.76, 6.72);
  addBox(g, 4.42, 0.07, 0.42, MAT.stoneTrim, 0, 2.92, 6.72);

  // 入户门套
  for (const x of [-1.08, 1.08]) {
    addBox(g, 0.22, 2.75, 0.18, MAT.stoneTrim, x, 1.375, 5.52);
    addBox(g, 0.31, 0.12, 0.24, MAT.stoneTrim, x, 2.8, 5.53);
    addBox(g, 0.12, 2.3, 0.03, MAT.band, x, 1.3, 5.62, { cast: false });
  }
  addBox(g, 2.46, 0.24, 0.2, MAT.stoneTrim, 0, 2.78, 5.52);
  addBox(g, 2.66, 0.08, 0.26, MAT.stoneTrim, 0, 2.93, 5.53);
  addBox(g, 0.52, 0.3, 0.12, MAT.stoneTrim, 0, 2.48, 5.54);
  addBox(g, 0.3, 0.15, 0.04, MAT.brass, 0, 2.48, 5.61, { cast: false });

  // 门廊壁灯
  for (const x of [-1.55, 1.55]) {
    addBox(g, 0.12, 0.26, 0.14, MAT.metal, x, 2.25, 5.5);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#ffe9bd', emissive: '#ffcf87', emissiveIntensity: 2 }));
    bulb.position.set(x, 2.25, 5.59);
    g.add(bulb);
  }

  // 门廊盆栽
  for (const x of [-2.75, 2.75]) {
    // 花盆落在草地上的石质基座上
    addBox(g, 0.68, 0.46, 0.68, MAT.stoneBase, x, -0.23, 6.25, { cast: false });
    addBox(g, 0.62, 0.05, 0.62, MAT.stoneTrim, x, 0.015, 6.25, { cast: false });
    addBox(g, 0.56, 0.5, 0.56, MAT.stoneBase, x, 0.26, 6.25);
    addBox(g, 0.62, 0.07, 0.62, MAT.stoneTrim, x, 0.52, 6.25);
    for (let k = 0; k < 5; k++) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16 + Math.random() * 0.1, 1), k % 2 ? MAT.green : MAT.greenDark);
      b.position.set(x + (Math.random() - 0.5) * 0.3, 0.75 + Math.random() * 0.35, 6.25 + (Math.random() - 0.5) * 0.3);
      b.castShadow = true;
      g.add(b);
    }
    addCollider(colliders, x - 0.3, x + 0.3, 5.95, 6.55, 0, 0.8, 0);
  }

  // 步道
  addBox(g, 2.8, 0.06, 7.2, MAT.path, 0, -0.43, 11.3, { cast: false });

  // 树木
  tree(g, -8.2, 4.0, 1.15);
  tree(g, -7.4, -4.4, 0.95);
  tree(g, 8.6, -6.4, 1.05);
  tree(g, 9.4, 2.2, 0.85);
  tree(g, -6.6, 9.5, 0.9);
  tree(g, 7.8, 10.5, 1.1);
  tree(g, 10.5, -12.5, 1.25);

  // 灌木
  for (const [x, z, s] of [[-7.2, 2.8, 0.7], [-7.4, -2.2, 0.55], [7.2, 4.2, 0.6], [7.1, -1.8, 0.7], [-4.2, 7.4, 0.5], [4.9, 7.8, 0.55]]) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), new THREE.MeshStandardMaterial({ color: '#63794f', roughness: 1, flatShading: true }));
    m.position.set(x, -0.46 + s * 0.65, z);
    m.castShadow = true;
    g.add(m);
  }
  // 门廊壁灯（已在上方设置）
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
      addFloorPatch(g, 1.86, -5.16, 6.26, 0.9, MAT.tileFloor);
      addFloorPatch(g, -6.26, -5.16, -1.86, -3.0, MAT.tileFloor);
      addFloorPatch(g, 0.66, -5.16, 1.74, -3.4, MAT.tileFloor);
      addFloorPatch(g, -1.8, 3.85, 1.8, 5.16, MAT.stone);
    } else if (i === 1) {
      addFloorPatch(g, -6.26, -5.16, -1.86, -2.7, MAT.tileFloor);
      addFloorPatch(g, 1.86, -5.16, 6.26, -1.5, MAT.tileFloor);
      addFloorPatch(g, -5.6, 5.16, -2.95, 6.55, MAT.stone);
      addFloorPatch(g, -2.2, 5.16, 2.2, 7.0, MAT.stone);
    } else {
      addFloorPatch(g, 1.86, -5.16, 6.26, -1.5, MAT.tileFloor);
      addFloorPatch(g, -6.26, 2.32, 1.74, 5.16, MAT.stone);
    }

    const walls = FLOOR_WALLS[i];
    buildWalls(g, walls, LEVELS[i], colliders);
    if (i < 2) buildStair(g, LEVELS[i], colliders);
    if (i > 0) facadeTrim(g, 0);
    if (i > 0) {
      addRailing(g, 0.6, -5.16, 0.6, -0.9, 0, colliders, 1.05, MAT.metal, LEVELS[i]);
    }
    // 三层楼梯洞口西半侧无上行梯段，补临边护栏
    if (i === 2) {
      addRailing(g, STAIR.x0, STAIR.zStart + 0.04, STAIR.x1 - STAIR.laneW, STAIR.zStart + 0.04,
        0, colliders, 1.05, MAT.metal, LEVELS[i]);
    }
    addBalconies(g, i, colliders);
    if (i === 2) buildRoofTerrace(g, colliders);
    addFacadeDetails(g, i);
    floors.push({ group: g, level: LEVELS[i] });
  }

  const roof = buildRoof(root);
  const site = buildSite(root, colliders);
  return { floors, roof, site, colliders };
}
