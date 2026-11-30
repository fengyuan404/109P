# 太阳系 · 英仙座流星雨成因教育沙盘

**中文** | [English](README.en.md)

![版本](https://img.shields.io/badge/version-0.1.0-2f6feb?style=flat-square)
![three.js](https://img.shields.io/badge/three.js-0.185.1-000000?style=flat-square&logo=threedotjs&logoColor=white)
![vite](https://img.shields.io/badge/vite-8.2.2-646CFF?style=flat-square&logo=vite&logoColor=white)
![单文件构建](https://img.shields.io/badge/build-single%20HTML%20%C2%B7%20offline-2ea043?style=flat-square)
![零外部资源](https://img.shields.io/badge/external%20assets-0-0e7490?style=flat-square)
![用途](https://img.shields.io/badge/license-personal%20%C2%B7%20educational-8b949e?style=flat-square)

> 单文件 3D 网页教育应用，零外部资源，双击 `dist/index.html` 即可离线运行。

每年 8 月 12 日前后，地球夜空里的「英仙座流星雨」到底是怎么来的？这个项目用一段可交互的太阳系 3D 沙盘把成因讲清楚：它不是「星星掉下来」，而是地球在公转轨道上「串过」彗星抛撒的尘埃带。

------

## 为什么叫「英仙座流星雨」？

流星雨不是天上的星星自己掉下来了，而是一条完整的因果链：

1. **彗星 109P/Swift-Tuttle** 沿约 **133 年周期**的逆行轨道运行，靠近太阳时沿途抛撒尘埃，在其轨道附近留下一条环状**尘埃带**。
2. 地球每年 **8 月 12 日**前后公转轨道正好「串过」这条尘埃带。
3. 尘埃以约 **59 km/s** 的相对速度冲入大气层（彗星逆行与地球迎面相撞），在约 **80–120 km** 高空烧蚀发光。
4. 每颗流星轨迹的**反向延长线都汇聚于英仙座方向**的一个「辐射点」——这就是「英仙座」名字的由来。

这个沙盘把上述每一步都做成了可观察、可交互的 3D 场景。

------

## 功能特性

- **真实轨道引擎**：用半长轴、离心率、倾角、周期等真实轨道根数解 **Kepler 方程**求位置，彗星近日点加速、远日点减速——运动本身也是知识点，绝非线性匀速圆周。
- **太阳 + 八大行星 + 彗星**：全部程序化生成。木星条纹与大红斑、土星/天王星环、火星地貌、金星厚大气、天王星 98° 轴倾角；彗星带离子尾 + 尘埃尾（背离太阳，近日点才喷发）。
- **尘埃碎屑带**：沿彗星轨道散布、密度不均；地球串过最密处对应流星雨极大期。
- **流星雨系统**：从**子辐射点**沿地球大气表面切向呈弧状发散（真实「在地球高空大气划过」形态），反向延长线自然汇聚于辐射点；提供「辐射点辅助线」开关。
- **真实英仙座轮廓**：按 J2000 星表（RA/Dec + 视星等）重建 14 颗亮星与标准连线拓扑（Mirfak 为中枢、手臂下垂到 Algol、剑指向双星团），亮星按视星等加亮，辐射点用屏幕锚定 DOM 标签清晰标出。
- **时间控制**：播放/暂停、1x / 1天 / 1月 / 1年 每秒加速档位、日历滑杆拖到 **8 月 12 日**看爆发。
- **双尺度模式**：**教学**（默认，压缩距离 + 夸大尺寸）与**真实比例**（行星小到几乎不可见）一键切换——模式切换本身就是教学。
- **「播放成因解说」**：5 镜头自动运镜 + 时间驱动 + 同步字幕（彗星 → 尘埃带 → 地球 → 8/12 爆发 + 辅助线汇聚 → 结论），播完自动复位。
- **电影化表现**：EffectComposer + UnrealBloomPass 辉光 + 暗角 + ACES 色调映射；玻璃拟态 UI（Dock、状态栏、HUD、信息面板）。
- **点击任意天体**：平滑跟踪并弹出真实数据的知识卡片。

------

## 技术栈

- [Three.js](https://threejs.org/) `0.185.1`（精确固定）
- [Vite](https://vitejs.dev/) `8.2.2` + [vite-plugin-singlefile](https://github.com/richardtallent/vite-plugin-singlefile) `2.3.3`

**关键约束**：**零外部资源**——无任何模型 / 贴图 / 音频文件，天体与粒子全程序化生成；`npm run build` 产出**单个内联 HTML**（JS/CSS 全内联、无外部请求），双击即离线运行。

------

## 快速开始

> 依赖全部装在项目本地（`node_modules`），版本已精确锁定，勿全局安装。国内网络建议用镜像源。

```bash
# 1. 安装依赖（国内镜像，外网源慢）
npm install --registry=https://registry.npmmirror.com

# 2. 开发服务器
npm run dev

# 3. 生产构建 → 生成 dist/index.html（单个内联 HTML）
npm run build

# 4. 预览构建产物
npm run preview
```

构建产物 `dist/index.html` 可直接用浏览器打开，无需服务器即可离线运行。

------

## 交互操作

| 操作 | 效果 |
| --- | --- |
| 左键拖拽 | 旋转视角 |
| 右键拖拽 | 平移视角 |
| 滚轮 | 缩放 |
| 点击天体 | 平滑跟踪 + 弹出信息面板 |
| 双击天体 | 跟踪该天体运动；再次双击同一天体回到默认太阳系视角 |
| 双击空白 | 回到上帝视角 |
| 日历滑杆 | 拖到 **8 月 12 日** 看流星爆发 |
| Dock 按钮 | 时间控制 / 轨道线 / 辐射点辅助线 / 尺度模式 / 播放成因解说 |

------

## 项目结构

```
.
├─ index.html            # 入口（加载动画、基础样式）
├─ vite.config.js        # viteSingleFile() 单文件构建
├─ package.json
├─ dist/index.html       # 构建产物（双击离线可运行）
└─ src/
   ├─ main.js            # 装配 + 主循环 + 相机点击/双击 + HUD/状态更新
   ├─ config.js          # ★ 集中配置（轨道根数、尺度、粒子上限、文案）
   ├─ core/
   │  ├─ scene.js        # WebGLRenderer / scene / camera / 灯光 / 后处理
   │  ├─ kepler.js       # 开普勒轨道引擎（解 Kepler 方程、轨道线采样）
   │  ├─ timeEngine.js   # 模拟时间：档位/暂停/日历滑杆/日期
   │  ├─ cameraRig.js    # OrbitControls + 缓动跟踪 + 上帝视角
   │  └─ cinema.js       # 「播放成因解说」自动运镜/时间驱动/字幕剧本
   ├─ bodies/
   │  ├─ sun.js          # 太阳：发光球 + 噪声表面 + 日冕辉光
   │  ├─ earth.js        # 地球：昼夜半球 / 云层 / 大气边缘光
   │  ├─ comet.js        # 彗星：真实逆行轨道 + 近日点彗尾
   │  └─ planet.js       # 通用行星工厂（rocky/gas、环、大气、轴倾角）
   ├─ effects/
   │  ├─ starfield.js    # 程序化星空 + 银河渐变 + 英仙座辐射点/连线
   │  ├─ dustBand.js     # 尘埃带 Points + Shader（密度不均）
   │  └─ meteors.js      # 流星雨系统（辐射点 + 辅助线 + 对象池）
   ├─ shaders/noise.js   # 共享 GLSL value-noise / fbm
   └─ ui/ui.js           # 玻璃拟态 Dock / 状态 / HUD / 信息面板 / 引导
```

**模块化规则**：所有可调参数集中在 `src/config.js`，各模块从 `CONFIG` 读取，禁止跨模块硬编码。

------

## License

本项目为个人教育项目，作者：fengyuan404。
