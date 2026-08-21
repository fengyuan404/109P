import * as THREE from 'three';
import { CONFIG } from '../config.js';

const BASE_SCALE = CONFIG.scaleModes.teaching.posScale;

// 解说剧本：5 个镜头，走完"彗星抛撒尘埃 → 尘埃带成形 → 地球串过尘埃带 → 爆发 → 辐射点汇聚"链条
const SHOTS = [
  {
    focus: 'comet',
    duration: 6,
    offset: [0, 1.6, 5.2],
    timeFrom: 0,
    timeTo: 0,
    auxOn: false,
    subtitle: '这颗就是斯威夫特-塔特尔彗星，绕太阳一圈约 133 年。',
  },
  {
    focus: 'orbit',
    duration: 6,
    offset: [-40, 110, 170],
    timeFrom: 0,
    timeTo: 0,
    auxOn: false,
    subtitle: '它靠近太阳时喷出尘埃与碎屑，沿轨道留下一圈尘埃带。',
  },
  {
    focus: 'earth',
    duration: 7,
    offset: [0, 1.2, 4.6],
    timeFrom: 0,
    timeTo: 218,
    auxOn: false,
    subtitle: '每年 8 月，地球公转轨道恰好串过这条尘埃带。',
  },
  {
    focus: 'earth',
    duration: 7,
    offset: [0, 1.0, 5.6],
    timeFrom: 218,
    timeTo: 224,
    auxOn: true,
    subtitle: '尘埃以约 59 km/s 冲入大气，在 80–120 公里高空烧蚀发光。',
  },
  {
    focus: 'radiant',
    duration: 7,
    offset: [0, 34, 96],
    timeFrom: 224,
    timeTo: 224,
    auxOn: true,
    subtitle: '所有流星的反向延长线汇聚于英仙座——这就是"英仙座流星雨"名字的由来。',
  },
];

// 镜头内的缓动
function ease(x) {
  return x * x * (3 - 2 * x);
}
function clamp01(x) {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

// "播放成因解说"：自动运镜 + 时间驱动 + 同步字幕
export function createCinema({ time, rig, meteors, ui, getPose }) {
  const cum = [];
  {
    let acc = 0;
    for (const s of SHOTS) {
      acc += s.duration;
      cum.push(acc);
    }
  }

  let playing = false;
  let t = 0;
  let savedAux = true;
  const camPos = new THREE.Vector3();
  const target = new THREE.Vector3();
  let targetSet = false;
  const desired = new THREE.Vector3();

  function focusPos(key, pose) {
    if (key === 'earth') return pose.earthPos;
    if (key === 'comet') return pose.cometPos;
    if (key === 'radiant') return pose.earthPos; // 以地球为中心看辐射点
    return pose.sunPos; // 'orbit' 以太阳为中心俯视
  }

  function play() {
    if (playing) return;
    playing = true;
    t = 0;
    targetSet = false;
    savedAux = meteors.auxVisible;
    time.simDays = SHOTS[0].timeFrom;
    rig.controls.enabled = false;
    ui.showSubtitle(true);
    ui.setCinemaPlaying(true);
  }

  function stop() {
    if (!playing) return;
    playing = false;
    rig.controls.enabled = true;
    rig.goGodView();
    meteors.setAuxVisible(savedAux);
    ui.setSubtitle('');
    ui.showSubtitle(false);
    ui.setCinemaPlaying(false);
  }

  function update(dt) {
    if (!playing) return;
    t += dt;

    // 找到当前镜头
    let idx = 0;
    for (let i = 0; i < cum.length; i++) {
      if (t < cum[i]) {
        idx = i;
        break;
      }
      idx = i;
    }
    const shot = SHOTS[idx];
    const local = t - (idx > 0 ? cum[idx - 1] : 0);
    const k = ease(clamp01(local / shot.duration));

    // 时间驱动（各镜头 timeFrom→timeTo 连续，无跳变）
    time.simDays = shot.timeFrom + (shot.timeTo - shot.timeFrom) * k;

    // 相机缓动跟踪（指数平滑，无生硬跳切）
    const pose = getPose();
    const f = focusPos(shot.focus, pose);
    desired.copy(f).add(new THREE.Vector3(...shot.offset).multiplyScalar(pose.posScale / BASE_SCALE));
    if (!targetSet) {
      camPos.copy(desired);
      target.copy(f);
      targetSet = true;
    }
    const s = 1 - Math.exp(-dt * 2.2);
    camPos.lerp(desired, s);
    target.lerp(f, s);
    rig.camera.position.copy(camPos);
    rig.controls.target.copy(target);

    // 辅助线（爆发/结论镜头打开）
    if (shot.auxOn) meteors.setAuxVisible(true);

    // 字幕
    ui.setSubtitle(shot.subtitle);

    // 结束
    if (t >= cum[cum.length - 1]) stop();
  }

  return {
    get isPlaying() {
      return playing;
    },
    play,
    stop,
    update,
  };
}
