import * as THREE from 'three';

// 解开普勒方程：M = E - e·sinE，牛顿迭代求偏近点角 E
export function solveKepler(M, e) {
  let m = M % (Math.PI * 2);
  if (m < 0) m += Math.PI * 2;
  let E = e < 0.8 ? m : Math.PI;
  for (let i = 0; i < 60; i++) {
    const d = (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-9) break;
  }
  return E;
}

// 预计算角度
export function prepEl(el) {
  return {
    ...el,
    iRad: THREE.MathUtils.degToRad(el.iDeg),
    OmegaRad: THREE.MathUtils.degToRad(el.OmegaDeg),
    omegaRad: THREE.MathUtils.degToRad(el.omegaDeg),
  };
}

// 由轨道根数求某时刻（秒，自 epoch 起）的位置，返回场景坐标（乘 posScale）
export function orbitPosition(el, tSec, posScale) {
  const n = (2 * Math.PI) / (el.periodDays * 86400); // 平均角速度 rad/s
  const M = el.M0 + n * tSec;
  const E = solveKepler(M, el.e);
  const nu =
    2 * Math.atan2(
      Math.sqrt(1 + el.e) * Math.sin(E / 2),
      Math.sqrt(1 - el.e) * Math.cos(E / 2)
    );
  const r = el.a * (1 - el.e * Math.cos(E)); // AU

  const xp = r * Math.cos(nu);
  const yp = r * Math.sin(nu);

  const cosO = Math.cos(el.OmegaRad), sinO = Math.sin(el.OmegaRad);
  const cosW = Math.cos(el.omegaRad), sinW = Math.sin(el.omegaRad);
  const cosI = Math.cos(el.iRad), sinI = Math.sin(el.iRad);

  const x = (cosO * cosW - sinO * sinW * cosI) * xp + (-cosO * sinW - sinO * cosW * cosI) * yp;
  const y = (sinO * cosW + cosO * sinW * cosI) * xp + (-sinO * sinW + cosO * cosW * cosI) * yp;
  const z = (sinW * sinI) * xp + (cosW * sinI) * yp;

  return new THREE.Vector3(x, y, z).multiplyScalar(posScale);
}

// 采样整条轨道线，返回 Vector3 数组（场景坐标）
export function sampleOrbit(el, posScale, segments = 512) {
  const pts = [];
  const T = el.periodDays * 86400;
  for (let i = 0; i <= segments; i++) {
    pts.push(orbitPosition(el, (i / segments) * T, posScale));
  }
  return pts;
}

// 用线段绘制一条轨道
export function makeOrbitLine(el, posScale, segments = 512, opacity = 0.5) {
  const pts = sampleOrbit(el, posScale, segments);
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color: 0x88aaff,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  return new THREE.Line(geo, mat);
}
