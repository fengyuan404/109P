// ============================================================
// 全局集中配置 —— 所有可调参数都放这里
// 单位约定：轨道根数用 AU / 度 / 天；场景单位 = AU * posScale
// ============================================================

const AU_KM = 149597870; // 1 AU 公里数

export const CONFIG = {
  // ---- 尺度模式 ----
  // teaching：压缩距离 + 夸大天体尺寸；real：接近真实比例（行星小到几乎不可见）
  scaleModes: {
    teaching: { label: '教学模式', posScale: 6, bodyScale: 1 },
    real: { label: '真实比例', posScale: 20, bodyScale: 0.02 },
  },
  defaultScale: 'teaching',

  // ---- 时间控制 ----
  time: {
    epochMs: Date.UTC(2000, 0, 1, 0, 0, 0), // 模拟起点 2000-01-01
    speeds: [0.1, 1, 30, 365], // 天/秒：1x(慢速) / 1天/s / 1月/s / 1年/s
    speedLabels: ['1x', '1天/s', '1月/s', '1年/s'],
    defaultSpeedIndex: 1,
    showerDayOfYear: 224, // 8 月 12 日（极大期）
  },

  // ---- 相机 ----
  camera: {
    fov: 55,
    near: 0.5,
    far: 8000,
    godView: { pos: [0, 260, 520], target: [0, 0, 0] },
    followOffset: [0, 1.2, 4.2],
  },

  // ---- 渲染 ----
  renderer: { maxPixelRatio: 2, exposure: 1.0 },

  // ---- 后处理 ----
  post: { bloomStrength: 0.9, bloomRadius: 0.7, bloomThreshold: 0.75, vignette: 1.1 },

  // ---- 天体 ----
  bodies: {
    sun: {
      radiusAU: 696340 / AU_KM,
      visualRadius: 1.2,
      color: 0xffc878,
    },
    earth: {
      name: '地球',
      a: 1.0,
      e: 0.0167,
      iDeg: 0,
      OmegaDeg: 0,
      omegaDeg: 0,
      M0: 0, // 1月1日≈近日点
      periodDays: 365.25,
      radiusAU: 6371 / AU_KM,
      visualRadius: 0.5,
    },
    comet: {
      name: '斯威夫特-塔特尔彗星 (109P)',
      a: 26.09,
      e: 0.9635,
      iDeg: 113.4, // >90° 即逆行
      OmegaDeg: 220.8, // 升交点黄经 = 8月12日地球所在黄经 → 轨道交点对齐
      omegaDeg: -25.5, // 使彗星在交点处距太阳 ≈ 1 AU
      M0: 0.00227, // 使 t=0 时接近近日点（真近点角≈25.5°）
      periodDays: 133.3 * 365.25,
      radiusAU: 8.5 / AU_KM,
      visualRadius: 0.4,
    },
  },

  // ---- 尘埃带 ----
  dust: {
    count: 26000,
    scatter: 0.05, // 垂直于轨道的散布（AU）
    size: 0.06,
    color: 0xd8b26a, // 淡金色
  },

  // ---- 流星雨 ----
  meteor: {
    poolSize: 5000,
    speedScale: 8, // 场景单位/秒（视觉速度）
    trailLength: 1.6,
    coneAngle: 0.22, // 辐射点扩散锥角（弧度）
    triggerRadius: 2.2, // 地球距交点此范围内触发（场景单位）
  },

  // ---- 辐射点 ----
  radiant: {
    zTilt: 0.42, // 相对轨道面的仰角分量（向北天抬高）
    label: '英仙座辐射点',
  },

  // ---- 星空 ----
  starfield: {
    starCount: 16000,
    radius: 2600,
  },

  // ---- 轨道线 ----
  orbit: { opacity: 0.5 },

  // ---- UI 文案 ----
  copy: {
    realScaleNotice:
      '真实比例下行星小到几乎不可见——这正是太空的辽阔',
    guide:
      '点击天体可跟踪；滚轮缩放，右键平移。把日历滑杆拖到 8 月 12 日，看地球冲进尘埃带，英仙座流星雨爆发。',
  },
};
