import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { buildArchitecture, makeLabel } from './builder.js';
import { addFurniture } from './furniture.js';
import { MAT } from './materials.js';
import {
  SHELL, LEVELS, STAIR, ROOMS, ROOF_ROOMS, FURNITURE, H,
} from './data.js';

/* ---------------- 基础 ---------------- */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#e2e8e0', 38, 110);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.05, 300);
camera.position.set(8, 12.2, 21);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 4.3, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 6;
controls.maxDistance = 48;
controls.maxPolarAngle = Math.PI * 0.495;
controls.minPolarAngle = 0.18;
controls.screenSpacePanning = false;
controls.update();

/* ---------------- 天空 ---------------- */
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    top: { value: new THREE.Color('#9fc0cb') },
    mid: { value: new THREE.Color('#dfe9e4') },
    bottom: { value: new THREE.Color('#f3f1e6') },
  },
  vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    varying vec3 vP; uniform vec3 top; uniform vec3 mid; uniform vec3 bottom;
    void main(){
      float h = normalize(vP).y * 0.5 + 0.5;
      vec3 c = mix(bottom, mid, smoothstep(0.35, 0.58, h));
      c = mix(c, top, smoothstep(0.55, 0.95, h));
      gl_FragColor = vec4(c, 1.0);
    }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(160, 40, 24), skyMat);
scene.add(sky);

/* ---------------- 光照 ---------------- */
const hemi = new THREE.HemisphereLight('#e2edf0', '#6e6555', 1.05);
scene.add(hemi);

const sun = new THREE.DirectionalLight('#fff0d2', 2.6);
sun.position.set(17, 26, 13);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -22;
sun.shadow.camera.right = 22;
sun.shadow.camera.top = 24;
sun.shadow.camera.bottom = -16;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 80;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.035;
scene.add(sun);
scene.add(sun.target);
sun.target.position.set(0, 0, 0);

const fill = new THREE.DirectionalLight('#cfe0e8', 0.5);
fill.position.set(-16, 10, -12);
scene.add(fill);

const ambient = new THREE.AmbientLight('#ffffff', 0.22);
scene.add(ambient);

const interiorLights = [];
function addInteriorLights() {
  const spots = [
    [0, -3.2, 2.6, 2.9], [0, 3.0, 2.6, 2.2], [0, 2.5, 2.5, -2.4],
    [1, -3.2, 5.75, 2.4], [1, 3.1, 5.75, 2.0], [1, 0.2, 5.75, 3.4],
    [2, -3.2, 8.9, 2.5], [2, 3.1, 8.9, 2.2], [2, 0.2, 8.9, 3.4],
  ];
  for (const [fl, x, y, z] of spots) {
    const l = new THREE.PointLight('#ffe4bd', 7, 6.5, 2);
    l.position.set(x, y, z);
    scene.add(l);
    interiorLights.push(l);
  }
}
addInteriorLights();

/* ---------------- 建筑与家具 ---------------- */
const architecture = buildArchitecture(scene);
const { floors, roof, site, colliders } = architecture;

const furnitureGroups = [];
for (let i = 0; i < 3; i++) {
  const fg = new THREE.Group();
  fg.name = `furniture-${i}`;
  floors[i].group.add(fg);
  addFurniture(fg, FURNITURE[i], colliders, LEVELS[i]);
  furnitureGroups.push(fg);
}
const roofFurniture = new THREE.Group();
roof.add(roofFurniture);
addFurniture(roofFurniture, FURNITURE[3], colliders, LEVELS[3]);
furnitureGroups.push(roofFurniture);

/* ---------------- 房间标签 ---------------- */
const floorLabels = [[], [], []];
const lampDiscMat = new THREE.MeshStandardMaterial({
  color: '#fff8e6', emissive: '#ffe2ae', emissiveIntensity: 1.25, roughness: 0.5,
});
for (const room of ROOMS) {
  const lv = LEVELS[room.floor];
  const isOutdoor = room.outdoor;
  const label = makeLabel(room.name, { small: room.small, outdoor: isOutdoor });
  label.position.set(room.label[0], lv + (isOutdoor ? 1.5 : 2.12), room.label[1]);
  floors[room.floor].group.add(label);
  floorLabels[room.floor].push(label);

  if (!isOutdoor && !room.small) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.03, 24), lampDiscMat);
    disc.position.set(room.label[0], lv + 2.87, room.label[1]);
    floors[room.floor].group.add(disc);
  }
}
const roofLabel = makeLabel(ROOF_ROOMS[0].name, { outdoor: true });
roofLabel.position.set(2.6, 2.0, 2.4);
roof.add(roofLabel);
const stairLabels = [];
for (let i = 0; i < 3; i++) {
  const l = makeLabel('楼梯', { small: true });
  l.position.set(-0.6, LEVELS[i] + 2.0, -3.2);
  floors[i].group.add(l);
  stairLabels.push(l);
  floorLabels[i].push(l);
}

/* ---------------- 状态 ---------------- */
let mode = 'orbit';
let selectedFloor = 'all';
let labelsOn = true;
let roofOn = true;
let shadowsOn = true;
let timeOfDay = 'day';
let tween = null;
const clock = new THREE.Clock();

const orbitState = {
  pos: camera.position.clone(),
  target: controls.target.clone(),
};

/* ---------------- 楼层可见性 ---------------- */
function labelsVisible() {
  if (mode !== 'orbit' || !labelsOn) return false;
  if (selectedFloor === 'all') return !roof.visible;
  return true;
}
function updateLabels() {
  const visible = labelsVisible();
  for (const arr of floorLabels) for (const l of arr) l.visible = visible;
  roofLabel.visible = visible && (selectedFloor === '3' || selectedFloor === 'all');
}
function applyVisibility() {
  if (mode === 'walk') {
    for (const f of floors) f.group.visible = true;
    roof.visible = true;
    site.visible = true;
  } else if (selectedFloor === 'all') {
    for (const f of floors) f.group.visible = true;
    roof.visible = roofOn;
    site.visible = true;
  } else if (selectedFloor === '3') {
    for (const f of floors) f.group.visible = false;
    roof.visible = true;
    site.visible = true;
  } else {
    const i = Number(selectedFloor);
    for (let k = 0; k < 3; k++) floors[k].group.visible = k === i;
    roof.visible = false;
    site.visible = true;
  }
  for (const fg of furnitureGroups) fg.visible = document.getElementById('toggleFurniture').checked;
  updateLabels();
}

/* ---------------- 视角动画 ---------------- */
function flyTo(pos, target, duration = 0.9) {
  tween = {
    p0: camera.position.clone(), p1: pos.clone(),
    t0: controls.target.clone(), t1: target.clone(),
    t: 0, duration,
  };
  controls.enabled = false;
}
function updateTween(dt) {
  if (!tween) return;
  tween.t += dt;
  const k = Math.min(1, tween.t / tween.duration);
  const e = 1 - Math.pow(1 - k, 3);
  camera.position.lerpVectors(tween.p0, tween.p1, e);
  controls.target.lerpVectors(tween.t0, tween.t1, e);
  if (k >= 1) {
    tween = null;
    controls.enabled = true;
  }
}
function focusFloor(sel) {
  if (mode !== 'orbit') return;
  let target, pos;
  if (sel === 'all') {
    target = new THREE.Vector3(0, 4.3, 0);
    pos = new THREE.Vector3(8, 12.2, 21);
  } else if (sel === '3') {
    target = new THREE.Vector3(0, LEVELS[3] + 1.0, 0);
    pos = new THREE.Vector3(11.5, LEVELS[3] + 9.5, 13);
  } else {
    const i = Number(sel);
    target = new THREE.Vector3(0, LEVELS[i] + 1.1, 0);
    pos = new THREE.Vector3(11.5, LEVELS[i] + 8.6, 13);
  }
  flyTo(pos, target);
}

/* ---------------- 第一人称 ---------------- */
const player = { x: 0.3, z: 3.9, y: 0, yaw: 0, pitch: 0, vy: 0 };
const keys = new Set();
const EYE = 1.63;
const RADIUS = 0.25;

function inShell(x, z) {
  return x > -4.56 && x < 4.56 && z > -5.16 && z < 5.16;
}
function inStairHole(x, z) {
  return x > -1.8 && x < 0.6 && z > -5.16 && z < -0.9;
}
function stairSurface(x, z) {
  const out = [];
  const rise = H / 18;
  const tread = STAIR.tread;
  const half = rise * 9;
  if (!(x > STAIR.x0 && x < STAIR.x1 && z > STAIR.zEnd && z < STAIR.zStart)) return out;
  const west = x < -0.7;
  const east = x > -0.5;
  const inFlight = z >= STAIR.zLanding && z <= STAIR.zStart;
  for (const base of [0, LEVELS[1], LEVELS[2]]) {
    if (z < STAIR.zLanding && z > STAIR.zEnd) {
      out.push(base + half);
    } else if (inFlight && west) {
      const n = Math.min(8, Math.floor((STAIR.zStart - z) / tread) + 1);
      out.push(base + n * rise);
    } else if (inFlight && east) {
      const n = Math.min(8, Math.floor((z - STAIR.zLanding) / tread) + 1);
      out.push(base + half + n * rise);
    }
  }
  return out;
}
function groundAt(x, z, py) {
  const cands = [-0.46];
  if (inShell(x, z)) {
    cands.push(0);
    if (!inStairHole(x, z)) cands.push(LEVELS[1], LEVELS[2], LEVELS[3]);
    else if (x > -1.74 && z > -5.16) cands.push(0);
  }
  if (x > -1.9 && x < 1.9 && z > 5.16 && z < 7.0) cands.push(LEVELS[1]);
  if (x > -1.8 && x < 2.0 && z > 5.16 && z < 6.9) cands.push(0);
  cands.push(...stairSurface(x, z));
  const limit = py + 0.46;
  let best = -0.46;
  for (const c of cands) if (c <= limit && c > best) best = c;
  return best;
}
function collides(x, z, y) {
  const y0 = y + 0.14, y1 = y + 1.55;
  for (const c of colliders) {
    if (c.y1 < y0 || c.y0 > y1) continue;
    if (x > c.x0 - RADIUS && x < c.x1 + RADIUS && z > c.z0 - RADIUS && z < c.z1 + RADIUS) return true;
  }
  return false;
}
function spawnAt(floor) {
  if (floor === 3) {
    player.x = 2.7; player.z = 3.3; player.y = LEVELS[3]; player.yaw = -0.5;
  } else {
    player.x = 0.35; player.z = 3.9; player.y = LEVELS[floor]; player.yaw = 0;
  }
  player.pitch = 0;
  player.vy = 0;
  camera.position.set(player.x, player.y + EYE, player.z);
  camera.rotation.set(0, player.yaw, 0, 'YXZ');
}
function setMode(next) {
  if (mode === next) return;
  if (next === 'walk') {
    orbitState.pos.copy(camera.position);
    orbitState.target.copy(controls.target);
    mode = 'walk';
    controls.enabled = false;
    canvas.classList.add('walk-mode');
    let fl = selectedFloor === 'all' ? 0 : Number(selectedFloor);
    if (fl > 3) fl = 0;
    selectedFloor = String(fl);
    spawnAt(fl);
    applyVisibility();
    updateFloorButtons();
    hintEl.innerHTML = '<span class="key">W A S D</span> 移动 <span class="dot"></span> <span class="key">拖动</span> 环视 <span class="dot"></span> <span class="key">Shift</span> 加速 <span class="dot"></span> <span class="key">Esc</span> 退出';
  } else {
    mode = 'orbit';
    controls.enabled = true;
    canvas.classList.remove('walk-mode');
    controls.target.copy(orbitState.target);
    camera.position.copy(orbitState.pos);
    camera.rotation.set(0, 0, 0);
    controls.update();
    selectedFloor = 'all';
    applyVisibility();
    updateFloorButtons();
    hintEl.innerHTML = '<span class="key">拖动</span> 旋转视角 <span class="dot"></span> <span class="key">滚轮</span> 缩放 <span class="dot"></span> <span class="key">点击楼层</span> 查看户型';
    roomPill.classList.remove('show');
  }
  document.querySelectorAll('#modeSwitch button').forEach((b) => b.classList.toggle('active', b.dataset.mode === next));
}
function updateFloorButtons() {
  document.querySelectorAll('#floorList button').forEach((b) => b.classList.toggle('active', b.dataset.floor === String(selectedFloor)));
}

/* ---------------- 交互 ---------------- */
const hintEl = document.getElementById('hint');
const roomPill = document.getElementById('roomPill');
const panel = document.getElementById('panel');

document.querySelectorAll('#modeSwitch button').forEach((b) => {
  b.addEventListener('click', () => setMode(b.dataset.mode));
});

function selectFloor(val) {
  if (mode === 'walk') {
    if (val === 'all') {
      setMode('orbit');
      selectedFloor = 'all';
      applyVisibility();
      updateFloorButtons();
      focusFloor('all');
      return;
    }
    selectedFloor = val;
    spawnAt(Number(val));
    applyVisibility();
    updateFloorButtons();
    return;
  }
  selectedFloor = val;
  applyVisibility();
  updateFloorButtons();
  focusFloor(val);
}

document.querySelectorAll('#floorList button').forEach((b) => {
  b.addEventListener('click', () => selectFloor(b.dataset.floor));
});

document.getElementById('toggleRoof').addEventListener('change', (e) => {
  roofOn = e.target.checked;
  if (mode === 'orbit' && (selectedFloor === 'all')) {
    roof.visible = roofOn;
    updateLabels();
  }
});
document.getElementById('toggleFurniture').addEventListener('change', (e) => {
  for (const fg of furnitureGroups) fg.visible = e.target.checked;
});
document.getElementById('toggleLabels').addEventListener('change', (e) => {
  labelsOn = e.target.checked;
  updateLabels();
});
document.getElementById('toggleShadow').addEventListener('change', (e) => {
  shadowsOn = e.target.checked;
  renderer.shadowMap.enabled = shadowsOn;
  sun.castShadow = shadowsOn;
  scene.traverse((o) => {
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) m.needsUpdate = true;
    }
  });
});

document.querySelectorAll('#timeSwitch button').forEach((b) => {
  b.addEventListener('click', () => {
    timeOfDay = b.dataset.time;
    document.querySelectorAll('#timeSwitch button').forEach((x) => x.classList.toggle('active', x === b));
    applyTime();
  });
});

function applyTime() {
  if (timeOfDay === 'day') {
    sun.color.set('#fff0d2'); sun.intensity = 2.6;
    sun.position.set(17, 26, 13);
    hemi.color.set('#e2edf0'); hemi.groundColor.set('#6e6555'); hemi.intensity = 1.05;
    ambient.intensity = 0.22;
    fill.intensity = 0.5; fill.color.set('#cfe0e8');
    skyMat.uniforms.top.value.set('#9fc0cb');
    skyMat.uniforms.mid.value.set('#dfe9e4');
    skyMat.uniforms.bottom.value.set('#f3f1e6');
    scene.fog.color.set('#e2e8e0');
    renderer.toneMappingExposure = 1.02;
    for (const l of interiorLights) l.intensity = 7;
  } else {
    sun.color.set('#ffb27d'); sun.intensity = 2.0;
    sun.position.set(19, 9, 15);
    hemi.color.set('#ecc9b0'); hemi.groundColor.set('#4c4237'); hemi.intensity = 0.78;
    ambient.intensity = 0.18;
    fill.intensity = 0.25; fill.color.set('#9a8fa8');
    skyMat.uniforms.top.value.set('#7e97a6');
    skyMat.uniforms.mid.value.set('#e0b79d');
    skyMat.uniforms.bottom.value.set('#f5e3c8');
    scene.fog.color.set('#e3c6ae');
    renderer.toneMappingExposure = 1.08;
    for (const l of interiorLights) l.intensity = 14;
  }
}

document.getElementById('resetBtn').addEventListener('click', () => {
  setMode('orbit');
  selectedFloor = 'all';
  applyVisibility();
  updateFloorButtons();
  controls.enabled = true;
  tween = null;
  flyTo(new THREE.Vector3(8, 12.2, 21), new THREE.Vector3(0, 4.3, 0));
});

document.getElementById('panelCollapse').addEventListener('click', () => {
  panel.classList.add('hidden');
});
document.getElementById('panelOpen').addEventListener('click', () => {
  panel.classList.remove('hidden');
});
if (window.innerWidth < 860) panel.classList.add('hidden');

/* ---------------- 漫游输入 ---------------- */
window.addEventListener('keydown', (e) => {
  if (mode !== 'walk') return;
  if (e.key === 'Escape') { setMode('orbit'); return; }
  const k = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'arrawleft', 'arrowup', 'arrowdown', 'arrowright', 'shift', ' '].includes(k)) {
    if (k === ' ') e.preventDefault();
    keys.add(k);
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());

let dragging = false;
let lastX = 0, lastY = 0;
canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'walk') return;
  dragging = true;
  lastX = e.clientX; lastY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add('dragging');
});
canvas.addEventListener('pointermove', (e) => {
  if (mode !== 'walk' || !dragging) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY;
  player.yaw -= dx * 0.0026;
  player.pitch = THREE.MathUtils.clamp(player.pitch - dy * 0.0022, -1.15, 1.15);
});
canvas.addEventListener('pointerup', (e) => {
  dragging = false;
  canvas.classList.remove('dragging');
  try { canvas.releasePointerCapture(e.pointerId); } catch { /* noop */ }
});

/* ---------------- 漫游更新 ---------------- */
const forward = new THREE.Vector3();
const right = new THREE.Vector3();
function updateWalk(dt) {
  camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  forward.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  right.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw));

  let mx = 0, mz = 0;
  if (keys.has('w') || keys.has('arrowup')) { mx += forward.x; mz += forward.z; }
  if (keys.has('s') || keys.has('arrowdown')) { mx -= forward.x; mz -= forward.z; }
  if (keys.has('d') || keys.has('arrowright')) { mx += right.x; mz += right.z; }
  if (keys.has('a') || keys.has('arrowleft')) { mx -= right.x; mz -= right.z; }
  const len = Math.hypot(mx, mz);
  const speed = keys.has('shift') ? 4.6 : 2.5;
  if (len > 0.001) {
    mx = (mx / len) * speed * dt;
    mz = (mz / len) * speed * dt;
    if (!collides(player.x + mx, player.z, player.y)) player.x += mx;
    if (!collides(player.x, player.z + mz, player.y)) player.z += mz;
  }

  let ground = groundAt(player.x, player.z, player.y);
  if (ground > player.y + 0.46) ground = player.y;
  const k = 1 - Math.exp(-dt * 16);
  player.y += (ground - player.y) * k;

  camera.position.set(player.x, player.y + EYE, player.z);

  // 当前房间
  let floorNear = -1;
  for (let i = 0; i < LEVELS.length; i++) if (Math.abs(player.y - LEVELS[i]) < 0.9) floorNear = i;
  let name = '';
  if (player.y > 8.6) name = '屋顶花园';
  for (const r of ROOMS) {
    if (r.floor !== floorNear) continue;
    if (player.x > r.x0 && player.x < r.x1 && player.z > r.z0 && player.z < r.z1) { name = r.name; break; }
  }
  if (!name && player.x > -1.8 && player.x < 0.6 && player.z > -5.16 && player.z < -0.9) name = '楼梯间';
  if (name) {
    const fl = player.y > 8.6 ? 'RF' : `${floorNear + 1}F`;
    roomPill.textContent = `${fl} · ${name}`;
    roomPill.classList.add('show');
  } else {
    roomPill.classList.remove('show');
  }
}

/* ---------------- 渲染循环 ---------------- */
function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (mode === 'walk') updateWalk(dt);
  else {
    if (tween) updateTween(dt);
    controls.update();
  }
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ---------------- 初始化 ---------------- */
applyVisibility();
updateLabels();
applyTime();
document.getElementById('loading').classList.add('done');
setTimeout(() => document.getElementById('loading').remove(), 800);
