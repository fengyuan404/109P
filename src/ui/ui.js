import { CONFIG } from '../config.js';

const CSS = /* css */ `
  :root{
    --glass: rgba(18, 28, 50, 0.55);
    --glass-border: rgba(140, 180, 255, 0.22);
    --accent: #8ec5ff;
    --accent2: #ffc878;
  }
  .panel{
    position: fixed;
    color: #eaf2ff;
    background: var(--glass);
    border: 1px solid var(--glass-border);
    border-radius: 14px;
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    box-shadow: 0 8px 30px rgba(0,0,0,0.35);
    z-index: 20;
    user-select: none;
  }
  #hud-top{
    top: calc(14px + env(safe-area-inset-top));
    left: calc(16px + env(safe-area-inset-left));
    padding: 12px 16px;
    max-width: min(360px, 86vw);
  }
  #hud-top h1{ font-size: 15px; letter-spacing: 1px; margin-bottom: 6px; color: #fff; }
  #hud-top .sub{ font-size: 11px; color: #9fb4dc; line-height: 1.5; }
  #hud-top .status{ font-size: 12px; margin-top: 6px; color: #cfe0ff; }
  #hud-top .status b{ color: var(--accent2); font-weight: 600; }

  #hud-bottom-right{
    right: calc(16px + env(safe-area-inset-right));
    bottom: calc(16px + env(safe-area-inset-bottom));
    padding: 8px 12px;
    font-size: 11px;
    color: #9fb4dc;
    text-align: right;
    line-height: 1.6;
  }
  #hud-bottom-right .v{ color: #eaf2ff; }

  #dock{
    left: 50%;
    bottom: calc(18px + env(safe-area-inset-bottom));
    transform: translateX(-50%);
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
    justify-content: center;
    padding: 10px 14px;
    max-width: min(920px, 94vw);
  }
  .btn{
    border: 1px solid var(--glass-border);
    background: rgba(30, 46, 82, 0.5);
    color: #eaf2ff;
    padding: 7px 12px;
    border-radius: 10px;
    font-size: 12px;
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.18s ease;
  }
  .btn:hover{ background: rgba(70, 100, 160, 0.5); }
  .btn.active{ background: rgba(90, 140, 220, 0.65); border-color: var(--accent); color: #fff; }
  .btn.icon{ font-size: 14px; padding: 7px 11px; }
  #dock .group{
    display: flex;
    gap: 6px;
    align-items: center;
    background: rgba(12, 20, 38, 0.35);
    border-radius: 10px;
    padding: 4px;
  }
  #dock .label{ font-size: 11px; color: #9fb4dc; margin-right: 2px; }
  #calendar-wrap{ display: flex; flex-direction: column; gap: 4px; min-width: 190px; }
  #calendar{ width: 100%; accent-color: var(--accent); }
  #calendar-date{ font-size: 11px; color: #cfe0ff; text-align: center; }

  #guide{
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    padding: 18px 22px;
    max-width: min(420px, 90vw);
    font-size: 13px;
    line-height: 1.7;
    text-align: center;
    opacity: var(--guide-opacity, 0.9);
    transition: opacity 0.5s ease;
    z-index: 40;
  }
  #guide.hidden, #info.hidden{ opacity: 0; pointer-events: none; }
  #guide .t{ font-size: 15px; color: #fff; margin-bottom: 8px; }

  #info{
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    padding: 20px 22px;
    max-width: min(440px, 92vw);
    font-size: 13px;
    line-height: 1.7;
    z-index: 50;
    transition: opacity 0.35s ease;
  }
  #info h2{ font-size: 16px; color: #fff; margin-bottom: 10px; }
  #info ul{ list-style: none; }
  #info li{ margin-bottom: 6px; color: #cfe0ff; }
  #info li b{ color: var(--accent2); }
  #info .close{
    margin-top: 14px;
    width: 100%;
    text-align: center;
  }
  #subtitle{
    left: 50%;
    bottom: calc(78px + env(safe-area-inset-bottom));
    transform: translateX(-50%);
    padding: 10px 18px;
    max-width: min(760px, 90vw);
    font-size: 15px;
    line-height: 1.6;
    text-align: center;
    color: #fff;
    z-index: 30;
    transition: opacity 0.4s ease;
  }
  #subtitle.hidden{ opacity: 0; pointer-events: none; }

  #radiant-label{
    position: fixed;
    left: 0;
    top: 0;
    transform: translate(-50%, -50%);
    padding: 6px 13px;
    font-size: 14px;
    font-weight: 600;
    letter-spacing: 1px;
    color: #eaf4ff;
    background: rgba(12, 22, 42, 0.78);
    border: 1px solid rgba(150, 190, 255, 0.5);
    border-radius: 16px;
    text-shadow: 0 0 8px rgba(130, 185, 255, 0.75);
    white-space: nowrap;
    pointer-events: none;
    z-index: 35;
    transition: opacity 0.25s ease;
  }
  #radiant-label.hidden{ opacity: 0; }
  @media (max-width: 620px){
    #dock{ gap: 6px; padding: 8px; }
    #calendar-wrap{ min-width: 130px; }
    .btn{ padding: 6px 9px; font-size: 11px; }
  }
`;

const INFO = {
  sun: {
    title: '太阳',
    lines: [
      ['类型', '黄矮星 (G2V)'],
      ['直径', '约 139.2 万 km'],
      ['作用', '驱动地球昼夜与季节，也是日冕辉光与画面的主要光源'],
      ['流星雨关系', '无关——流星来自彗星尘埃，不是太阳的"碎片"'],
    ],
  },
  earth: {
    title: '地球',
    lines: [
      ['公转', '1 AU，周期约 365.25 天'],
      ['直径', '约 12,742 km'],
      ['与流星雨', '每年 8 月 12 日前后，地球公转轨道"串过"彗星尘埃带'],
    ],
  },
  comet: {
    title: '斯威夫特-塔特尔彗星 (109P)',
    lines: [
      ['轨道周期', '约 133 年'],
      ['近日点', '约 0.96 AU'],
      ['远日点', '约 51 AU'],
      ['轨道', '倾角 113°、逆行——与地球迎面相撞，相对速度约 59 km/s'],
      ['尘埃来源', '彗星靠近太阳时喷发尘埃，沿轨道形成尘埃带'],
    ],
  },
  mercury: {
    title: '水星',
    lines: [
      ['类型', '类地行星，距太阳最近，几乎无大气'],
      ['轨道周期', '约 88 天'],
      ['直径', '约 4,879 km'],
      ['近日点 / 远日点', '约 0.31 AU / 0.47 AU'],
    ],
  },
  venus: {
    title: '金星',
    lines: [
      ['类型', '类地行星，厚二氧化碳大气，温室效应最强'],
      ['轨道周期', '约 225 天'],
      ['直径', '约 12,104 km'],
      ['自转', '逆向自转（自西向东同地球相反）'],
    ],
  },
  mars: {
    title: '火星',
    lines: [
      ['类型', '类地行星，红色荒漠地貌'],
      ['轨道周期', '约 687 天（近 2 年）'],
      ['直径', '约 6,779 km'],
      ['近日点 / 远日点', '约 1.38 AU / 1.67 AU'],
    ],
  },
  jupiter: {
    title: '木星',
    lines: [
      ['类型', '气态巨行星，太阳系最大'],
      ['轨道周期', '约 11.9 年'],
      ['直径', '约 139,820 km'],
      ['标志', '云带条纹 + 大红斑'],
    ],
  },
  saturn: {
    title: '土星',
    lines: [
      ['类型', '气态巨行星，以显著行星环闻名'],
      ['轨道周期', '约 29.5 年'],
      ['直径', '约 116,460 km'],
      ['行星环', '大量冰粒与岩屑组成'],
    ],
  },
  uranus: {
    title: '天王星',
    lines: [
      ['类型', '气态巨行星，自转轴"侧躺"（倾角约 98°）'],
      ['轨道周期', '约 84 年'],
      ['直径', '约 50,724 km'],
      ['行星环', '暗弱、垂直排列的环'],
    ],
  },
  neptune: {
    title: '海王星',
    lines: [
      ['类型', '气态巨行星，距太阳最远'],
      ['轨道周期', '约 165 年'],
      ['直径', '约 49,244 km'],
      ['特征', '太阳系中风速最高的行星'],
    ],
  },
  shower: {
    title: '英仙座流星雨',
    lines: [
      ['成因链条', '彗星抛撒尘埃 → 地球串过尘埃带 → 尘埃以约 59 km/s 冲入大气 → 80–120 km 高空烧蚀发光'],
      ['名字由来', '所有流星反向延长线汇聚于英仙座方向的"辐射点"'],
      ['极大期', '每年 8 月 12 日前后'],
    ],
  },
};

export function createUI(handlers) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const root = document.createElement('div');
  document.body.appendChild(root);
  root.innerHTML = `
    <div id="hud-top" class="panel">
      <h1>太阳系 · 英仙座流星雨成因沙盘</h1>
      <div class="sub">不是"星星掉下来"，而是地球串过彗星 109P 抛撒的尘埃带</div>
      <div class="status" id="status">日期：—　|　尘埃带：—　|　流星强度：—</div>
    </div>

    <div id="hud-bottom-right" class="panel">
      <div>时间流速：<span class="v" id="hud-speed">—</span></div>
      <div>模拟日期：<span class="v" id="hud-date">—</span></div>
      <div>FPS：<span class="v" id="hud-fps">—</span></div>
    </div>

    <div id="dock" class="panel">
      <button class="btn icon" id="btn-play" title="播放/暂停">⏸</button>
      <div class="group" id="speed-group"></div>
      <div id="calendar-wrap">
        <input type="range" id="calendar" min="0" max="1000" value="0" />
        <div id="calendar-date">2000-01-01</div>
      </div>
      <button class="btn" id="btn-scale" title="尺度模式">教学模式</button>
      <button class="btn active" id="btn-orbit" title="轨道线">轨道线</button>
      <button class="btn active" id="btn-aux" title="辐射点辅助线">辐射点辅助线</button>
      <button class="btn active" id="btn-sub" title="解说字幕">字幕</button>
      <button class="btn" id="btn-cinema" title="播放成因解说">播放成因解说</button>
    </div>

    <div id="subtitle" class="panel hidden"></div>
    <div id="radiant-label">${CONFIG.constellation.label}</div>

    <div id="guide" class="panel hidden">
      <div class="t">提示</div>
      <div id="guide-text"></div>
    </div>

    <div id="info" class="panel hidden">
      <h2 id="info-title"></h2>
      <ul id="info-list"></ul>
      <button class="btn close" id="info-close">关闭</button>
    </div>
  `;

  const $ = (sel) => root.querySelector(sel);
  const btnPlay = $('#btn-play');
  const calendar = $('#calendar');
  const scaleBtn = $('#btn-scale');
  const orbitBtn = $('#btn-orbit');
  const auxBtn = $('#btn-aux');
  const guide = $('#guide');
  guide.style.setProperty('--guide-opacity', CONFIG.ui.guideOpacity);
  const info = $('#info');
  const statusEl = $('#status');
  let dragging = false;
  let subtitleOn = true;
  let lastSubtitle = '';

  // 速度档位
  const speedGroup = $('#speed-group');
  const speedBtns = CONFIG.time.speedLabels.map((label, i) => {
    const b = document.createElement('button');
    b.className = 'btn';
    b.textContent = label;
    b.addEventListener('click', () => {
      handlers.onSpeedChange(i);
      setSpeed(i);
    });
    speedGroup.appendChild(b);
    return b;
  });

  btnPlay.addEventListener('click', () => handlers.onTogglePlay());
  calendar.addEventListener('input', () => {
    const f = calendar.value / 1000;
    handlers.onCalendarChange(f);
  });
  calendar.addEventListener('pointerdown', () => (dragging = true));
  calendar.addEventListener('pointerup', () => (dragging = false));
  calendar.addEventListener('change', () => (dragging = false));
  scaleBtn.addEventListener('click', () => handlers.onScaleToggle());
  orbitBtn.addEventListener('click', () => {
    const on = orbitBtn.classList.toggle('active');
    handlers.onOrbitToggle(on);
  });
  auxBtn.addEventListener('click', () => {
    const on = auxBtn.classList.toggle('active');
    handlers.onAuxToggle(on);
  });
  $('#btn-sub').addEventListener('click', () => {
    const on = $('#btn-sub').classList.toggle('active');
    handlers.onSubtitleToggle(on);
  });
  $('#btn-cinema').addEventListener('click', () => handlers.onCinema());
  $('#info-close').addEventListener('click', () => hideInfo());

  function setPaused(paused) {
    btnPlay.textContent = paused ? '▶' : '⏸';
    btnPlay.classList.toggle('active', !paused);
  }
  function setSpeed(i) {
    speedBtns.forEach((b, j) => b.classList.toggle('active', j === i));
    $('#hud-speed').textContent = CONFIG.time.speedLabels[i];
  }
  function setScale(label) {
    scaleBtn.textContent = label;
  }
  function setDate(dateStr, fraction) {
    $('#hud-date').textContent = dateStr;
    $('#calendar-date').textContent = dateStr;
    // 滑杆位置由 setCalendarFraction 控制（拖拽时不覆盖）
  }
  function setStatus(text) {
    statusEl.textContent = text;
  }
  function setFPS(fps) {
    $('#hud-fps').textContent = fps;
  }
  function setCalendarFraction(f) {
    if (!dragging) calendar.value = Math.round(f * 1000);
  }
  function setSubtitle(text) {
    lastSubtitle = text;
    $('#subtitle').textContent = subtitleOn ? text : '';
  }
  function showSubtitle(show) {
    $('#subtitle').classList.toggle('hidden', !(show && subtitleOn));
  }
  function setSubtitleOn(on) {
    subtitleOn = on;
    if (on) {
      $('#subtitle').textContent = lastSubtitle;
    } else {
      $('#subtitle').textContent = '';
      $('#subtitle').classList.add('hidden');
    }
  }
  function setCinemaPlaying(playing) {
    const b = $('#btn-cinema');
    b.textContent = playing ? '停止解说' : '播放成因解说';
    b.classList.toggle('active', playing);
  }
  function setRadiantLabel(x, y, visible) {
    const el = $('#radiant-label');
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.classList.toggle('hidden', !visible);
  }
  let guideTimer;
  function showGuide(text, title = '提示') {
    guide.querySelector('.t').textContent = title;
    $('#guide-text').textContent = text;
    guide.classList.remove('hidden');
    clearTimeout(guideTimer);
    guideTimer = setTimeout(() => guide.classList.add('hidden'), CONFIG.ui.guideDurationMs);
  }
  function hideLoader() {
    const l = document.getElementById('loader');
    if (l) l.classList.add('hidden');
  }
  function showInfo(key) {
    const d = INFO[key];
    if (!d) return;
    $('#info-title').textContent = d.title;
    $('#info-list').innerHTML = d.lines
      .map(([k, v]) => `<li><b>${k}</b>：${v}</li>`)
      .join('');
    info.classList.remove('hidden');
  }
  function hideInfo() {
    info.classList.add('hidden');
  }

  return {
    setPaused,
    setSpeed,
    setScale,
    setDate,
    setStatus,
    setFPS,
    setCalendarFraction,
    setSubtitle,
    showSubtitle,
    setSubtitleOn,
    setCinemaPlaying,
    setRadiantLabel,
    showGuide,
    hideLoader,
    showInfo,
    hideInfo,
  };
}
