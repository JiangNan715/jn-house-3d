import * as THREE from 'three';

/* ---------- 程序化贴图 ---------- */
function makeTexture(size, draw, repeat = [1, 1]) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  draw(ctx, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function woodTexture() {
  return makeTexture(512, (ctx, s) => {
    ctx.fillStyle = '#c8a67c';
    ctx.fillRect(0, 0, s, s);
    const plank = 64;
    for (let x = 0; x < s; x += plank) {
      const shade = 190 + Math.random() * 30;
      ctx.fillStyle = `rgb(${shade},${Math.round(shade * 0.82)},${Math.round(shade * 0.63)})`;
      ctx.fillRect(x, 0, plank - 2, s);
      ctx.fillStyle = 'rgba(94, 68, 44, 0.18)';
      ctx.fillRect(x + plank - 2, 0, 2, s);
      for (let i = 0; i < 9; i++) {
        ctx.strokeStyle = `rgba(110, 80, 52, ${0.04 + Math.random() * 0.07})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        const gx = x + 5 + Math.random() * (plank - 12);
        ctx.moveTo(gx, 0);
        ctx.bezierCurveTo(gx + 5, s * 0.3, gx - 5, s * 0.6, gx + 2, s);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(90, 64, 40, 0.22)';
      ctx.fillRect(x, Math.random() * s, plank - 2, 1.5);
    }
  }, [5, 6]);
}

function tileTexture() {
  return makeTexture(512, (ctx, s) => {
    ctx.fillStyle = '#e9e4da';
    ctx.fillRect(0, 0, s, s);
    const n = 4;
    const step = s / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const v = 226 + Math.random() * 12;
        ctx.fillStyle = `rgb(${v},${v - 2},${v - 8})`;
        ctx.fillRect(i * step + 2, j * step + 2, step - 4, step - 4);
        for (let k = 0; k < 14; k++) {
          ctx.fillStyle = `rgba(150, 145, 135, ${Math.random() * 0.035})`;
          ctx.beginPath();
          ctx.arc(i * step + Math.random() * step, j * step + Math.random() * step, Math.random() * 8, 0, 7);
          ctx.fill();
        }
      }
    }
    ctx.strokeStyle = 'rgba(150, 144, 132, 0.45)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= n; i++) {
      ctx.beginPath(); ctx.moveTo(i * step, 0); ctx.lineTo(i * step, s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * step); ctx.lineTo(s, i * step); ctx.stroke();
    }
  }, [4, 4]);
}

function stoneTexture() {
  return makeTexture(512, (ctx, s) => {
    ctx.fillStyle = '#d7d1c5';
    ctx.fillRect(0, 0, s, s);
    const n = 3;
    const step = s / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const v = 205 + Math.random() * 18;
        ctx.fillStyle = `rgb(${v},${v - 4},${v - 12})`;
        ctx.fillRect(i * step + 3, j * step + 3, step - 6, step - 6);
        for (let k = 0; k < 22; k++) {
          ctx.fillStyle = `rgba(120, 115, 105, ${Math.random() * 0.05})`;
          ctx.beginPath();
          ctx.arc(i * step + Math.random() * step, j * step + Math.random() * step, Math.random() * 10, 0, 7);
          ctx.fill();
        }
      }
    }
    ctx.strokeStyle = 'rgba(130, 124, 113, 0.35)';
    ctx.lineWidth = 4;
    for (let i = 0; i <= n; i++) {
      ctx.beginPath(); ctx.moveTo(i * step, 0); ctx.lineTo(i * step, s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * step); ctx.lineTo(s, i * step); ctx.stroke();
    }
  }, [3, 3]);
}

function grassTexture() {
  return makeTexture(256, (ctx, s) => {
    ctx.fillStyle = '#7f9166';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      const g = 96 + Math.random() * 45;
      ctx.fillStyle = `rgba(${g * 0.85},${g},${g * 0.62},${0.25 + Math.random() * 0.3})`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 1.4, 2.4 + Math.random() * 2);
    }
  }, [8, 8]);
}

function plasterTexture() {
  return makeTexture(256, (ctx, s) => {
    ctx.fillStyle = '#f2ede2';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = `rgba(160, 150, 135, ${Math.random() * 0.035})`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 1.2, 1.2);
    }
  }, [3, 3]);
}

/* 米色石材幕墙：大块错缝 + 细缝 */
function facadeTexture() {
  return makeTexture(512, (ctx, s) => {
    ctx.fillStyle = '#d9cbb2';
    ctx.fillRect(0, 0, s, s);
    const rows = 4, cols = 4;
    const bh = s / rows, bw = s / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * bw * 0.5;
      for (let c = -1; c < cols + 1; c++) {
        const x = c * bw + off;
        const y = r * bh;
        const v = 226 + Math.random() * 14;
        ctx.fillStyle = `rgb(${v},${v - 6},${v - 22})`;
        ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        // 石材云纹
        for (let k = 0; k < 9; k++) {
          ctx.fillStyle = `rgba(160, 145, 120, ${Math.random() * 0.06})`;
          ctx.beginPath();
          ctx.ellipse(x + Math.random() * bw, y + Math.random() * bh, Math.random() * 20 + 5, Math.random() * 7 + 2, Math.random() * 3, 0, 7);
          ctx.fill();
        }
        // 上缘高光、下缘阴影
        ctx.fillStyle = 'rgba(255, 252, 240, 0.28)';
        ctx.fillRect(x + 2, y + 2, bw - 4, 2);
        ctx.fillStyle = 'rgba(120, 105, 84, 0.18)';
        ctx.fillRect(x + 2, y + bh - 3, bw - 4, 2);
      }
    }
  }, [3, 2]);
}

/* 蓝色琉璃瓦 */
function roofTileTexture() {
  return makeTexture(512, (ctx, s) => {
    ctx.fillStyle = '#2b5686';
    ctx.fillRect(0, 0, s, s);
    const tw = 64, th = 40;
    for (let y = 0; y < s; y += th) {
      const off = ((y / th) % 2) * tw * 0.5;
      for (let x = -tw; x < s + tw; x += tw) {
        const px = x + off;
        const g = ctx.createLinearGradient(px, 0, px + tw, 0);
        g.addColorStop(0, '#1d436e');
        g.addColorStop(0.18, '#4278ab');
        g.addColorStop(0.5, '#5d93c4');
        g.addColorStop(0.82, '#376b9c');
        g.addColorStop(1, '#183b62');
        ctx.fillStyle = g;
        ctx.fillRect(px + 1, y + 1, tw - 2, th - 2);
        // 瓦垄高光
        ctx.fillStyle = 'rgba(190, 220, 245, 0.30)';
        ctx.fillRect(px + tw * 0.44, y + 3, 2.4, th - 6);
        ctx.fillStyle = 'rgba(10, 30, 55, 0.30)';
        ctx.fillRect(px + 1, y + th - 4, tw - 2, 3);
      }
    }
  }, [1, 1]);
}

/* ---------- 材质 ---------- */
const std = (color, roughness = 0.85, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

export const MAT = {
  wall: std('#f4f0e6', 0.92),
  wallOuter: std('#e7dfd0', 0.9),
  exterior: new THREE.MeshStandardMaterial({ map: facadeTexture(), color: '#f3e9d7', roughness: 0.92 }),
  band: std('#d8cdbb', 0.88),
  wallTrim: std('#fbf8f1', 0.75),
  stoneTrim: std('#eadfc9', 0.78),
  stoneBase: std('#c8b79c', 0.9),
  baluster: std('#f1e9d8', 0.72),
  roofTile: new THREE.MeshStandardMaterial({ map: roofTileTexture(), color: '#eef4fb', roughness: 0.34, metalness: 0.08, side: THREE.DoubleSide }),
  roofRidge: std('#234a73', 0.42, 0.15),
  dormerWhite: std('#f7f1e4', 0.8),
  ceiling: std('#f7f4ed', 0.95),
  slabEdge: std('#d9d1c2', 0.9),
  woodFloor: new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.72 }),
  tileFloor: new THREE.MeshStandardMaterial({ map: tileTexture(), roughness: 0.55 }),
  stone: new THREE.MeshStandardMaterial({ map: stoneTexture(), roughness: 0.9 }),
  grass: new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 1 }),
  plaster: new THREE.MeshStandardMaterial({ map: plasterTexture(), roughness: 0.95 }),
  path: std('#c9c2b4', 0.95),
  glass: new THREE.MeshPhysicalMaterial({
    color: '#cfe2e2', transparent: true, opacity: 0.26,
    roughness: 0.08, metalness: 0.05, transmission: 0.55,
    side: THREE.DoubleSide, depthWrite: false,
  }),
  glassRail: new THREE.MeshPhysicalMaterial({
    color: '#dfeaea', transparent: true, opacity: 0.3,
    roughness: 0.05, metalness: 0.05, side: THREE.DoubleSide, depthWrite: false,
  }),
  pergolaGlass: new THREE.MeshPhysicalMaterial({
    color: '#b7cfd2', transparent: true, opacity: 0.22,
    roughness: 0.06, metalness: 0.08, side: THREE.DoubleSide, depthWrite: false,
  }),
  frame: std('#4a4d46', 0.5, 0.35),
  metal: std('#3f423c', 0.42, 0.6),
  brass: std('#a8875a', 0.35, 0.7),
  wood: std('#8a6547', 0.62),
  woodDark: std('#5a4433', 0.6),
  oak: std('#b58f68', 0.6),
  fabric: std('#7f8f78', 0.95),
  fabricLight: std('#d9d3c6', 0.95),
  linen: std('#efe9dc', 0.95),
  white: std('#f6f4ee', 0.6),
  ceramic: std('#f7f6f1', 0.25),
  black: std('#20221f', 0.4, 0.25),
  screen: new THREE.MeshStandardMaterial({ color: '#0b0f10', roughness: 0.25, metalness: 0.1 }),
  green: std('#5b7355', 0.9),
  greenDark: std('#465b43', 0.9),
  terracotta: std('#b07152', 0.9),
  concrete: std('#b9b5aa', 0.92),
  water: new THREE.MeshPhysicalMaterial({
    color: '#a9cfd2', roughness: 0.12, metalness: 0.1,
    transparent: true, opacity: 0.7,
  }),
};

export const WOOD_TONES = ['#a98467', '#8a6547', '#c1a179', '#6f5a48'];
export const FABRIC_TONES = ['#7f8f78', '#a98467', '#8c8478', '#5f6d5c', '#b08968'];

export function fabric(color) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.96 });
}
