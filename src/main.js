import * as THREE from 'three';
import { CONFIG } from './config.js';
import { createScene } from './core/scene.js';
import { TimeEngine } from './core/timeEngine.js';
import { CameraRig } from './core/cameraRig.js';
import { createCinema } from './core/cinema.js';
import { prepEl, orbitPosition, makeOrbitLine } from './core/kepler.js';
import { createSun } from './bodies/sun.js';
import { createEarth } from './bodies/earth.js';
import { createComet } from './bodies/comet.js';
import { createPlanet } from './bodies/planet.js';
import { createStarfield } from './effects/starfield.js';
import { createDustBand } from './effects/dustBand.js';
import { createMeteors } from './effects/meteors.js';
import { createUI } from './ui/ui.js';

// ---------- 基础 ----------
const container = document.getElementById('app');
const { scene, camera, renderer, composer } = createScene(container);

const earthEl = prepEl(CONFIG.bodies.earth);
const cometEl = prepEl(CONFIG.bodies.comet);
const planetEls = {};
for (const key in CONFIG.bodies.planets) planetEls[key] = prepEl(CONFIG.bodies.planets[key]);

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
let orbitVisible = true;

// ---------- 天体与特效 ----------
const sun = createSun();
const earth = createEarth();
const comet = createComet();
scene.add(sun.group, earth.group, comet.group);

// 八大行星中的七大行星（除地球）
const planets = {};
const bodyByKey = { sun: sun.group, earth: earth.group, comet: comet.group };
for (const key in CONFIG.bodies.planets) {
  const p = createPlanet(CONFIG.bodies.planets[key], key);
  planets[key] = p;
  bodyByKey[key] = p.group;
  scene.add(p.group);
}

const starfield = createStarfield(radiantDir);
scene.add(starfield.group);

const dustBand = createDustBand(cometEl);
scene.add(dustBand.points);

const meteors = createMeteors();
scene.add(meteors.meteors, meteors.aux);

// ---------- 轨道线 ----------
const orbitLines = {};
function buildOrbitLines() {
  const old = [orbitLines.earth, orbitLines.comet, ...Object.values(orbitLines.planets || {})];
  for (const l of old) {
    if (l) {
      scene.remove(l);
      l.geometry.dispose();
      l.material.dispose();
    }
  }
  orbitLines.planets = {};
  orbitLines.earth = makeOrbitLine(earthEl, posScale, 512, CONFIG.orbit.opacity);
  orbitLines.earth.material.color.set(0x55aaff);
  orbitLines.comet = makeOrbitLine(cometEl, posScale, 2048, CONFIG.orbit.cometOpacity);
  orbitLines.comet.material.color.set(0xffb06a);
  scene.add(orbitLines.earth, orbitLines.comet);
  for (const key in planetEls) {
    const line = makeOrbitLine(planetEls[key], posScale, 512, 0.28);
    line.material.color.set(0x7fa0b8);
    line.visible = orbitVisible;
    orbitLines.planets[key] = line;
    scene.add(line);
  }
}
function setOrbitVisibility(on) {
  for (const l of [orbitLines.earth, orbitLines.comet, ...Object.values(orbitLines.planets || {})]) {
    if (l) l.visible = on;
  }
  // 轨道线隐藏时，也隐藏英仙座星座轮廓连线（保留亮星与辐射点标记/标签）
  starfield.constLines.visible = on;
}
buildOrbitLines();

// 交汇点高亮标记（仅辉光点，减弱 70%）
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
crossMarker.material.opacity = 0.15; // 辉光=原值30%再减半：微弱提示交汇点
scene.add(crossMarker);

// ---------- 相机 ----------
const rig = new CameraRig(camera, renderer.domElement);

// 点击天体跟踪 + 弹信息面板、双击回上帝视角
const pickMeshes = [...sun.group.children, ...earth.pickMeshes, ...comet.pickMeshes];
const pickMap = new Map();
sun.group.children.forEach((o) => pickMap.set(o, 'sun'));
earth.pickMeshes.forEach((o) => pickMap.set(o, 'earth'));
comet.pickMeshes.forEach((o) => pickMap.set(o, 'comet'));
for (const key in planets) {
  const p = planets[key];
  pickMeshes.push(...p.pickMeshes);
  p.pickMeshes.forEach((o) => pickMap.set(o, key));
}
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downX = 0, downY = 0;
const DBL_MS = CONFIG.ui.dblclickMs;
let singleTimer = null; // 待执行的"单击"定时器

// 拾取：命中天体返回 key，未命中返回 null
function pickKey(e) {
  pointer.x = (e.clientX / innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(pickMeshes, false);
  return hits.length ? pickMap.get(hits[0].object) : null;
}

// 单击：跟踪天体 + 弹信息面板（保留现逻辑）
function handleSingleClick(key) {
  if (!key) return;
  rig.follow(bodyByKey[key]);
  ui.showInfo(key);
}

// 双击：未跟踪该天体 → 跟踪其运动；已跟踪 → 回默认视角；空白 → 回默认视角
function handleDoubleClick(key) {
  if (cinema.isPlaying) return;
  if (key && rig.followTarget === bodyByKey[key]) {
    rig.goGodView();
    ui.hideInfo();
  } else if (key) {
    rig.follow(bodyByKey[key]);
    ui.showInfo(key);
  } else {
    rig.goGodView();
    ui.hideInfo();
  }
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  downX = e.clientX;
  downY = e.clientY;
});
renderer.domElement.addEventListener('pointerup', (e) => {
  if (cinema.isPlaying) return; // 演出中禁止拾取交互
  if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return; // 拖拽不算点击
  // 单击延迟执行：给原生 dblclick 留出判定窗口；若随后触发双击，dblclick 会取消它
  const key = pickKey(e);
  if (singleTimer) clearTimeout(singleTimer);
  singleTimer = setTimeout(() => {
    singleTimer = null;
    handleSingleClick(key);
  }, DBL_MS);
});
// 双击切换：用浏览器原生 dblclick（按系统双击速度判定，窗口更大更稳），命中天体则切换跟踪/回默认视角
renderer.domElement.addEventListener('dblclick', (e) => {
  if (cinema.isPlaying) return;
  if (singleTimer) {
    clearTimeout(singleTimer);
    singleTimer = null;
  }
  handleDoubleClick(pickKey(e));
});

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
    orbitVisible = on;
    setOrbitVisibility(on);
  },
  onAuxToggle(on) {
    meteors.setAuxVisible(on);
  },
  onCinema() {
    if (cinema.isPlaying) cinema.stop();
    else cinema.play();
  },
  onSubtitleToggle(on) {
    ui.setSubtitleOn(on);
    if (cinema.isPlaying) ui.showSubtitle(on);
  },
});

// "播放成因解说"：解说运镜 + 字幕
function getPose() {
  return {
    sunPos: sun.group.position,
    cometPos: comet.group.position,
    earthPos: earth.group.position,
    radiantDir,
    posScale,
  };
}
const cinema = createCinema({ time, rig, meteors, ui, getPose });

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

// 辐射点 DOM 标签：复用向量（把辐射点投影到屏幕，字号固定、任意缩放清晰）
const _radWorld = new THREE.Vector3();
const _radView = new THREE.Vector3();
function updateRadiantLabel() {
  _radWorld.copy(radiantDir).multiplyScalar(CONFIG.starfield.radius * 0.96);
  _radView.copy(_radWorld).applyMatrix4(camera.matrixWorldInverse);
  const behind = _radView.z > 0; // 相机空间：镜头朝 -z，z>0 即在身后
  _radWorld.project(camera);
  const onScreen = !behind && Math.abs(_radWorld.x) < 1.1 && Math.abs(_radWorld.y) < 1.1;
  ui.setRadiantLabel((_radWorld.x * 0.5 + 0.5) * innerWidth, (-_radWorld.y * 0.5 + 0.5) * innerHeight - 42, onScreen);
}

// ---------- 主循环 ----------
const clock = new THREE.Clock();
let fpsFrames = 0, fpsTime = 0, hudTimer = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (cinema.isPlaying) cinema.update(dt);
  else time.update(dt);
  const tSec = time.simDays * 86400;

  // 天体位置（AU -> 场景）
  const earthAU = orbitPosition(earthEl, tSec, 1);
  earth.group.position.copy(earthAU).multiplyScalar(posScale);
  const cometAU = orbitPosition(cometEl, tSec, 1);
  comet.group.position.copy(cometAU).multiplyScalar(posScale);
  for (const key in planets) {
    const p = planets[key];
    p.group.position.copy(orbitPosition(planetEls[key], tSec, 1)).multiplyScalar(posScale);
  }

  // 尺度平滑
  bodyScale += (scaleTarget.bodyScale - bodyScale) * (1 - Math.exp(-dt * 4));
  sun.setScale(bodyScale);
  earth.setScale(bodyScale);
  comet.setScale(bodyScale);
  for (const key in planets) planets[key].setScale(bodyScale);

  // 天体自转 / 彗尾 / 行星自转
  sun.update(dt);
  earth.update(dt, sun.group.position);
  comet.update(dt, sun.group.position);
  for (const key in planets) planets[key].update(dt, sun.group.position);

  // 流星触发（地球距交点越近越强，高斯窗口收紧至 σ=配置值）
  const distAU = earthAU.distanceTo(crossAU);
  const sigmaAU = CONFIG.meteor.sigmaAU;
  const proximity = Math.exp(-(distAU * distAU) / (2 * sigmaAU * sigmaAU));
  meteors.setIntensity(proximity);
  // 流星锚在地球大气壳层（可见半径 = bodyScale * visualRadius）
  const earthRadius = bodyScale * CONFIG.bodies.earth.visualRadius;
  meteors.update(dt, earth.group.position, radiantDir, earthRadius);

  // 交汇点标记（仅辉光点）
  crossMarker.position.copy(crossAU).multiplyScalar(posScale);

  // 相机（解说演出时由 cinema 驱动）
  if (!cinema.isPlaying) rig.update(dt);

  // 渲染
  composer.render();

  // 辐射点 DOM 标签投影定位
  updateRadiantLabel();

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
