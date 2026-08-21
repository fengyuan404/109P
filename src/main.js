import * as THREE from 'three';
import { CONFIG } from './config.js';
import { createScene } from './core/scene.js';
import { TimeEngine } from './core/timeEngine.js';
import { CameraRig } from './core/cameraRig.js';
import { prepEl, orbitPosition, makeOrbitLine } from './core/kepler.js';
import { createSun } from './bodies/sun.js';
import { createEarth } from './bodies/earth.js';
import { createComet } from './bodies/comet.js';
import { createStarfield } from './effects/starfield.js';
import { createDustBand } from './effects/dustBand.js';
import { createMeteors } from './effects/meteors.js';
import { createUI } from './ui/ui.js';

// ---------- 基础 ----------
const container = document.getElementById('app');
const { scene, camera, renderer, composer } = createScene(container);

const earthEl = prepEl(CONFIG.bodies.earth);
const cometEl = prepEl(CONFIG.bodies.comet);

// 轨道交点（AU）：8 月 12 日地球所在位置 = 地球串过尘埃带的穿越点
const crossAU = orbitPosition(earthEl, CONFIG.time.showerDayOfYear * 86400, 1);
// 辐射点方向：穿越点背离太阳一侧 + 北天抬高（英仙座方向）
const radiantDir = crossAU.clone().normalize();
radiantDir.z += CONFIG.radiant.zTilt;
radiantDir.normalize();

const time = new TimeEngine();
time.simDays = 0; // 2000-01-01

// 尺度状态（教学默认）
let scaleMode = CONFIG.defaultScale;
let posScale = CONFIG.scaleModes[scaleMode].posScale;
let bodyScale = CONFIG.scaleModes[scaleMode].bodyScale;
const scaleTarget = { bodyScale };

// ---------- 天体与特效 ----------
const sun = createSun();
const earth = createEarth();
const comet = createComet();
scene.add(sun.group, earth.group, comet.group);

const starfield = createStarfield(radiantDir);
scene.add(starfield.group);

const dustBand = createDustBand(cometEl);
scene.add(dustBand.points);

const meteors = createMeteors();
scene.add(meteors.meteors, meteors.aux);

// ---------- 轨道线 ----------
const orbitLines = {};
function buildOrbitLines() {
  for (const l of [orbitLines.earth, orbitLines.comet]) {
    if (l) {
      scene.remove(l);
      l.geometry.dispose();
      l.material.dispose();
    }
  }
  orbitLines.earth = makeOrbitLine(earthEl, posScale, 512, CONFIG.orbit.opacity);
  orbitLines.earth.material.color.set(0x55aaff);
  orbitLines.comet = makeOrbitLine(cometEl, posScale, 2048, CONFIG.orbit.opacity);
  orbitLines.comet.material.color.set(0xffb06a);
  scene.add(orbitLines.earth, orbitLines.comet);
}
buildOrbitLines();

// 交汇点高亮标记
function makeGlowSprite(color, scale) {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const spr = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(canvas),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  spr.scale.setScalar(scale);
  return spr;
}
const crossMarker = makeGlowSprite('rgba(255,224,160,0.9)', 3);
scene.add(crossMarker);

// ---------- 相机 ----------
const rig = new CameraRig(camera, renderer.domElement);

// 点击天体跟踪、双击回上帝视角
const pickMeshes = [...sun.group.children, ...earth.pickMeshes, comet.nucleus];
const pickMap = new Map();
sun.group.children.forEach((o) => pickMap.set(o, sun.group));
earth.pickMeshes.forEach((o) => pickMap.set(o, earth.group));
pickMap.set(comet.nucleus, comet.group);
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downX = 0, downY = 0;
renderer.domElement.addEventListener('pointerdown', (e) => {
  downX = e.clientX;
  downY = e.clientY;
});
renderer.domElement.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return; // 拖拽不算点击
  pointer.x = (e.clientX / innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(pickMeshes, false);
  if (hits.length) {
    const g = pickMap.get(hits[0].object);
    if (g) rig.follow(g);
  }
});
renderer.domElement.addEventListener('dblclick', () => rig.goGodView());

// ---------- UI ----------
const ui = createUI({
  onTogglePlay() {
    time.toggle();
    ui.setPaused(time.paused);
  },
  onSpeedChange(i) {
    time.setSpeed(i);
    ui.setSpeed(i);
  },
  onCalendarChange(f) {
    time.setYearFraction(f);
  },
  onScaleToggle() {
    toggleScale();
  },
  onOrbitToggle(on) {
    orbitLines.earth.visible = on;
    orbitLines.comet.visible = on;
  },
  onAuxToggle(on) {
    meteors.setAuxVisible(on);
  },
});

function toggleScale() {
  scaleMode = scaleMode === 'teaching' ? 'real' : 'teaching';
  const m = CONFIG.scaleModes[scaleMode];
  posScale = m.posScale;
  scaleTarget.bodyScale = m.bodyScale;
  ui.setScale(m.label);
  buildOrbitLines();
  dustBand.rebuild(posScale);
  if (scaleMode === 'real') {
    ui.showGuide(CONFIG.copy.realScaleNotice, '真实比例模式');
  }
}

// 初始 UI 状态
ui.setPaused(false);
ui.setSpeed(CONFIG.time.defaultSpeedIndex);
ui.setScale(CONFIG.scaleModes[scaleMode].label);
ui.showGuide(CONFIG.copy.guide, '欢迎来到太阳系沙盘');

// ---------- 工具 ----------
function fmtDate(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
}
function intensityLevel(p) {
  if (p < 0.02) return '无';
  if (p < 0.3) return '弱';
  if (p < 0.6) return '中';
  if (p < 0.9) return '强';
  return '爆发';
}

// ---------- 主循环 ----------
const clock = new THREE.Clock();
let fpsFrames = 0, fpsTime = 0, hudTimer = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  time.update(dt);
  const tSec = time.simDays * 86400;

  // 天体位置（AU -> 场景）
  const earthAU = orbitPosition(earthEl, tSec, 1);
  earth.group.position.copy(earthAU).multiplyScalar(posScale);
  const cometAU = orbitPosition(cometEl, tSec, 1);
  comet.group.position.copy(cometAU).multiplyScalar(posScale);

  // 尺度平滑
  bodyScale += (scaleTarget.bodyScale - bodyScale) * (1 - Math.exp(-dt * 4));
  sun.setScale(bodyScale);
  earth.setScale(bodyScale);
  comet.setScale(bodyScale);

  // 天体自转 / 彗尾
  sun.update(dt);
  earth.update(dt, sun.group.position);
  comet.update(dt, sun.group.position);

  // 流星触发（地球距交点越近越强）
  const distAU = earthAU.distanceTo(crossAU);
  const proximity = Math.exp(-(distAU * distAU) / (2 * 0.2 * 0.2));
  meteors.setIntensity(proximity);
  meteors.update(dt, earth.group.position, radiantDir);

  // 交汇点标记
  crossMarker.position.copy(crossAU).multiplyScalar(posScale);

  // 相机
  rig.update(dt);

  // 渲染
  composer.render();

  // HUD / 状态（约 4 次/秒）
  fpsFrames++;
  fpsTime += dt;
  hudTimer += dt;
  if (hudTimer >= 0.25) {
    const dateStr = fmtDate(time.date);
    const inDust = proximity > 0.05 ? '是' : '否';
    ui.setDate(dateStr, time.yearFraction);
    ui.setStatus(`日期：${dateStr}　|　尘埃带：${inDust}　|　流星强度：${intensityLevel(proximity)}`);
    ui.setCalendarFraction(time.yearFraction);
    ui.setFPS(Math.round(fpsFrames / fpsTime));
    fpsFrames = 0;
    fpsTime = 0;
    hudTimer = 0;
  }
}

ui.hideLoader();
animate();
