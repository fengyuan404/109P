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
    planets: {
      mercury: { name: '水星', a: 0.387, e: 0.2056, iDeg: 7.0, OmegaDeg: 0, omegaDeg: 0, M0: 0.8, periodDays: 87.97, visualRadius: 0.14, type: 'rocky', color: 0x9a9187 },
      venus: { name: '金星', a: 0.723, e: 0.0068, iDeg: 3.39, OmegaDeg: 0, omegaDeg: 0, M0: 2.2, periodDays: 224.7, visualRadius: 0.30, type: 'rocky', color: 0xe6c88a, atmosphere: true, atmoColor: 0xffe6b0 },
      mars: { name: '火星', a: 1.524, e: 0.0934, iDeg: 1.85, OmegaDeg: 0, omegaDeg: 0, M0: 4.1, periodDays: 686.98, visualRadius: 0.20, type: 'rocky', color: 0xd06a3a },
      jupiter: { name: '木星', a: 5.203, e: 0.0489, iDeg: 1.3, OmegaDeg: 0, omegaDeg: 0, M0: 1.5, periodDays: 4332.6, visualRadius: 0.95, type: 'gas', color: 0xd9b58c, bandCount: 8, spot: true },
      saturn: { name: '土星', a: 9.537, e: 0.0565, iDeg: 2.49, OmegaDeg: 0, omegaDeg: 0, M0: 3.3, periodDays: 10759, visualRadius: 0.8, type: 'gas', color: 0xe4cf9a, bandCount: 6, ring: true, ringColor: 0xcbb37a },
      uranus: { name: '天王星', a: 19.19, e: 0.0472, iDeg: 0.77, OmegaDeg: 0, omegaDeg: 0, M0: 5.0, periodDays: 30688, visualRadius: 0.52, type: 'gas', color: 0x9fd6de, bandCount: 3, axialTilt: 98, ring: true, ringColor: 0x8fc0cc },
      neptune: { name: '海王星', a: 30.07, e: 0.0086, iDeg: 1.77, OmegaDeg: 0, omegaDeg: 0, M0: 0.3, periodDays: 60182, visualRadius: 0.5, type: 'gas', color: 0x4068cc, bandCount: 5 },
    },
  },

  // ---- 尘埃带 ----
  dust: {
    count: 26000,
    scatter: 0.05, // 垂直于轨道的散布（AU）
    size: 0.06,
    color: 0xd8b26a, // 淡金色
  },

  // ---- 流星雨（地球大气表面模型）----
  meteor: {
    poolSize: 5000,
    atmosShell: 0.1, // 流星所在大气壳层厚度（地球可见半径的百分比，置于大气辉光之上）
    capAngle: 1.4, // 子辐射点在大气上的覆盖角半径（弧度）：越大流星越铺开成"天区里的流星雨"，避免聚成一点
    atmosAngSpeed: 0.9, // 流星沿地球表面扫过的角速度（弧度/秒）
    atmosTrail: 0.35, // 流星尾迹角长（弧度）：缩短成短弧，不再拉出贯穿辐射点的长"射线"
    atmosAux: 0.45, // 辐射点辅助线角长（弧度，保持在球面外不裁切）
    peakRate: 30, // 最大流星生成速率（颗/秒），满强度约 20 条同屏
    headAlpha: 0.75, // 流星头亮度（降 alpha 抑制 Bloom 白胖光带）
    auxAlpha: 0.3, // 辐射点辅助线亮度（调淡避免叠加成星芒）
    sigmaAU: 0.16, // 触发高斯半宽（AU）：≈±5 天接近"爆发"
  },

  // ---- 辐射点 ----
  radiant: {
    zTilt: 0.42, // 相对轨道面的仰角分量（向北天抬高）
  },

  // ---- 英仙座（辐射点所在星座：真实星表轮廓连线）----
  constellation: {
    // 英仙座流星雨辐射点真实位置（J2000 初略值），用于相对摆放英仙座亮星
    radiantRA: 3.07, // 时（03h04m ≈ +46°）
    radiantDec: 58.0, // 度（+58°，位于英仙座 "Segment" 上方，流星反向延长线汇聚处）
    label: '英仙座辐射点',
    // 亮星：字段 = [拜耳名, RA(时), Dec(度), 视星等]（J2000，含真实天球坐标）
    stars: [
      ['α', 3.405, 49.86, 1.79], // Mirfak（最亮，星座主体中枢）
      ['γ', 3.075, 53.50, 2.91],
      ['η', 2.845, 55.90, 3.77], // Miram
      ['ι', 3.151, 49.61, 4.05],
      ['κ', 3.158, 44.85, 3.79], // Misam
      ['ν', 3.083, 42.54, 3.77],
      ['β', 3.136, 40.96, 2.09], // Algol（大陵五，食变星"恶魔之星"）
      ['ρ', 3.086, 38.84, 3.32], // Gorgonea Tertia
      ['π', 2.978, 39.77, 4.68], // Gorgonea Secunda
      ['δ', 3.715, 47.79, 3.01],
      ['ε', 3.951, 40.01, 2.90],
      ['ζ', 3.902, 31.88, 2.86],
      ['ο', 3.739, 32.29, 3.83], // Atik
      ['ξ', 3.983, 35.24, 3.98], // Menkib
    ],
    // 连线（star 下标对）：组成英仙座"英雄持剑、手提美杜莎头颅"的真实轮廓
    edges: [
      [1, 2], [0, 1], // 头顶 Segment（η–γ–α）
      [0, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], // 手臂 → 大陵五 → 美杜莎头
      [0, 9], [9, 10], [10, 11], [11, 12], [12, 13], // 身体 / 剑
    ],
    lineColor: 0x7fb4ff,
    lineOpacity: 0.55,
    // 亮星亮度映射（视星等越小越亮）：core=亮核尺寸、halo=光晕尺寸（世界单位）
    starCoreBase: 5,
    starCoreMax: 15,
    starHaloBase: 16,
    starHaloMax: 34,
    starCoreAlpha: 0.95,
    starHaloAlpha: 0.5,
  },

  // ---- 星空 ----
  starfield: {
    starCount: 16000,
    radius: 2600,
  },

  // ---- 轨道线 ----
  orbit: {
    opacity: 0.5,
    cometOpacity: 0.2, // 彗星轨道线更淡：极度扁长轨道近近日点像"从太阳射出的线"，调淡避免误作流星射线
  },

  // ---- UI 弹窗 ----
  ui: {
    guideOpacity: 0.8,     // "真实比例模式"提示整体透明度（越低越淡）
    guideDurationMs: 1000, // 提示显示时长（ms）
    dblclickMs: 400,       // 单击延迟执行的窗口（ms）：双击时由原生 dblclick 取消，避免双击被单击动作误触发
  },

  // ---- UI 文案 ----
  copy: {
    realScaleNotice:
      '真实比例下行星小到几乎不可见——这正是太空的辽阔',
  },
};
