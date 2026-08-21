import * as THREE from 'three';
import { CONFIG } from '../config.js';

const lineVertex = /* glsl */ `
  attribute float aAlpha;
  varying float vA;
  void main(){
    vA = aAlpha;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const lineFragment = /* glsl */ `
  uniform vec3 uColor;
  varying float vA;
  void main(){ gl_FragColor = vec4(uColor, vA); }
`;

function makeLineMesh(pool, color) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pool * 2 * 3), 3));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(pool * 2), 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color(color) } },
    vertexShader: lineVertex,
    fragmentShader: lineFragment,
  });
  const mesh = new THREE.LineSegments(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, geo };
}

// 流星雨系统（地球大气表面模型）：
// 地球串过尘埃带时，流星出现在地球大气壳层上，从"子辐射点"（英仙座方向在地表的投影）
// 沿表面切向向外呈弧状扫过——反向延长线自然汇聚于辐射点，不再有指向太阳的长"射线"。
export function createMeteors() {
  const pool = CONFIG.meteor.poolSize;
  const meteors = makeLineMesh(pool, 0xcfe0ff);
  const aux = makeLineMesh(pool, 0xffe8a0);
  let auxVisible = true;

  // 每颗流星状态：dir = 地球表面单位方向（用于在球面上定位/推进）
  const dir = new Float32Array(pool * 3);
  const life = new Float32Array(pool);
  const maxLife = new Float32Array(pool);
  const angSpeed = new Float32Array(pool);
  const active = new Uint8Array(pool);

  let intensity = 0;
  let spawnAcc = 0;
  const earthPos = new THREE.Vector3();
  const m = new THREE.Vector3(0, 0, 1); // 子辐射点方向（单位，指向英仙座）
  const b1 = new THREE.Vector3();
  const b2 = new THREE.Vector3();
  const t = new THREE.Vector3(); // 切向（背离子辐射点）
  const v = new THREE.Vector3();

  const capAngle = CONFIG.meteor.capAngle;
  const angSpeedBase = CONFIG.meteor.atmosAngSpeed;
  const trailAngular = CONFIG.meteor.atmosTrail;
  const auxAngular = CONFIG.meteor.atmosAux;
  const headAlpha = CONFIG.meteor.headAlpha;
  const auxAlpha = CONFIG.meteor.auxAlpha;
  const peakRate = CONFIG.meteor.peakRate;
  const atmosShell = CONFIG.meteor.atmosShell;

  function setIntensity(v) {
    intensity = Math.max(0, Math.min(1, v));
  }
  // 子辐射点方向 m + 两个垂直基向量（b1/b2，用于在 cap 内取点）
  function setRadiant(v) {
    m.copy(v).normalize();
    if (Math.abs(m.y) < 0.9) b1.crossVectors(m, new THREE.Vector3(0, 1, 0)).normalize();
    else b1.crossVectors(m, new THREE.Vector3(1, 0, 0)).normalize();
    b2.crossVectors(m, b1).normalize();
  }

  function spawn() {
    let idx = -1;
    for (let i = 0; i < pool; i++) if (!active[i]) { idx = i; break; }
    if (idx < 0) return;
    // 在子辐射点周围 cap 内均匀取一个地表方向：seedDir = m*cosφ + (b1*cosθ+b2*sinθ)*sinφ
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(1 - Math.random() * (1 - Math.cos(capAngle)));
    const sp = Math.sin(phi);
    const cp = Math.cos(phi);
    const ux = b1.x * Math.cos(theta) + b2.x * Math.sin(theta);
    const uy = b1.y * Math.cos(theta) + b2.y * Math.sin(theta);
    const uz = b1.z * Math.cos(theta) + b2.z * Math.sin(theta);
    let x = m.x * cp + ux * sp;
    let y = m.y * cp + uy * sp;
    let z = m.z * cp + uz * sp;
    const len = Math.hypot(x, y, z);
    x /= len; y /= len; z /= len;
    dir[idx * 3] = x;
    dir[idx * 3 + 1] = y;
    dir[idx * 3 + 2] = z;
    life[idx] = 0;
    maxLife[idx] = 0.35 + Math.random() * 0.45;
    angSpeed[idx] = angSpeedBase * (0.8 + Math.random() * 0.5);
    active[idx] = 1;
  }

  // 沿地球表面推进：从子辐射点背离方向，沿大圆扫过（再投影回球面）
  function update(dt, ePos, radiantDir, earthRadius) {
    earthPos.copy(ePos);
    setRadiant(radiantDir);
    const R = Math.max(0.02, earthRadius * (1 + atmosShell));

    // 推进存活流星
    for (let i = 0; i < pool; i++) {
      if (!active[i]) continue;
      t.set(dir[i * 3], dir[i * 3 + 1], dir[i * 3 + 2]);
      // 切向 = sd - (sd·m) m，背离子辐射点
      const dot = t.x * m.x + t.y * m.y + t.z * m.z;
      t.x -= dot * m.x; t.y -= dot * m.y; t.z -= dot * m.z;
      const tl = Math.hypot(t.x, t.y, t.z);
      if (tl > 1e-6) { t.x /= tl; t.y /= tl; t.z /= tl; }
      else { t.copy(b1); }
      // 沿切向扫过角速度 angSpeed，再归一化回球面
      const s = angSpeed[i] * dt * R;
      dir[i * 3] += t.x * s;
      dir[i * 3 + 1] += t.y * s;
      dir[i * 3 + 2] += t.z * s;
      const dl = Math.hypot(dir[i * 3], dir[i * 3 + 1], dir[i * 3 + 2]);
      if (dl > 1e-6) {
        dir[i * 3] /= dl; dir[i * 3 + 1] /= dl; dir[i * 3 + 2] /= dl;
      }
      life[i] += dt;
      if (life[i] >= maxLife[i]) active[i] = 0;
    }

    // 写几何体（尾迹 + 辅助线），均为球面上的短弧，头部->尾部指向子辐射点一侧
    const mPos = meteors.geo.attributes.position.array;
    const mAlphaArr = meteors.geo.attributes.aAlpha.array;
    const aPos = aux.geo.attributes.position.array;
    const aAlphaArr = aux.geo.attributes.aAlpha.array;
    for (let i = 0; i < pool; i++) {
      // LineSegments 每段 2 个顶点：段 i 占据顶点 (2i, 2i+1)，浮点偏移为 (6i) 与 (6i+3)
      const o = i * 6;
      if (active[i]) {
        const dx = dir[i * 3], dy = dir[i * 3 + 1], dz = dir[i * 3 + 2];
        // 当前切向
        const dot = dx * m.x + dy * m.y + dz * m.z;
        t.set(dx - dot * m.x, dy - dot * m.y, dz - dot * m.z);
        const tl = Math.hypot(t.x, t.y, t.z);
        if (tl > 1e-6) { t.x /= tl; t.y /= tl; t.z /= tl; } else { t.copy(b1); }
        // 头部在地表
        mPos[o] = earthPos.x + dx * R;
        mPos[o + 1] = earthPos.y + dy * R;
        mPos[o + 2] = earthPos.z + dz * R;
        // 尾部：沿大圆向子辐射点回退 trailAngular 弧度
        v.set(dx - t.x * trailAngular, dy - t.y * trailAngular, dz - t.z * trailAngular).normalize();
        mPos[o + 3] = earthPos.x + v.x * R;
        mPos[o + 4] = earthPos.y + v.y * R;
        mPos[o + 5] = earthPos.z + v.z * R;
        // 辅助线：进一步回退 auxAngular，指向辐射点
        v.set(dx - t.x * auxAngular, dy - t.y * auxAngular, dz - t.z * auxAngular).normalize();
        aPos[o] = earthPos.x + dx * R;
        aPos[o + 1] = earthPos.y + dy * R;
        aPos[o + 2] = earthPos.z + dz * R;
        aPos[o + 3] = earthPos.x + v.x * R;
        aPos[o + 4] = earthPos.y + v.y * R;
        aPos[o + 5] = earthPos.z + v.z * R;
        const fade = 1 - life[i] / maxLife[i];
        const headA = fade * headAlpha;
        const auxA = fade * auxAlpha;
        mAlphaArr[i * 2] = headA;
        mAlphaArr[i * 2 + 1] = headA * 0.1;
        aAlphaArr[i * 2] = auxA;
        aAlphaArr[i * 2 + 1] = auxA;
      } else {
        mPos[o + 3] = mPos[o] = 0; mPos[o + 4] = mPos[o + 1] = 0; mPos[o + 5] = mPos[o + 2] = 0;
        aPos[o + 3] = aPos[o] = 0; aPos[o + 4] = aPos[o + 1] = 0; aPos[o + 5] = aPos[o + 2] = 0;
        mAlphaArr[i * 2] = mAlphaArr[i * 2 + 1] = 0;
        aAlphaArr[i * 2] = aAlphaArr[i * 2 + 1] = 0;
      }
    }
    // 生成新流星
    const rate = intensity * peakRate;
    spawnAcc += rate * dt;
    while (spawnAcc >= 1) { spawnAcc -= 1; spawn(); }

    meteors.geo.attributes.position.needsUpdate = true;
    meteors.geo.attributes.aAlpha.needsUpdate = true;
    aux.geo.attributes.position.needsUpdate = true;
    aux.geo.attributes.aAlpha.needsUpdate = true;
    aux.mesh.visible = auxVisible;
  }

  return {
    meteors: meteors.mesh,
    aux: aux.mesh,
    setIntensity,
    update,
    get auxVisible() {
      return auxVisible;
    },
    setAuxVisible(v) {
      auxVisible = v;
      aux.mesh.visible = v;
    },
  };
}
