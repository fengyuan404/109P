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

// 流星雨系统：从英仙座辐射点发散射出；地球进入尘埃带时触发；对象池保证性能
export function createMeteors() {
  const pool = CONFIG.meteor.poolSize;
  const meteors = makeLineMesh(pool, 0xcfe0ff);
  const aux = makeLineMesh(pool, 0xffe8a0);
  let auxVisible = true;

  // 每颗流星状态
  const pos = new Float32Array(pool * 3);
  const dir = new Float32Array(pool * 3);
  const life = new Float32Array(pool);
  const maxLife = new Float32Array(pool);
  const speed = new Float32Array(pool);
  const active = new Uint8Array(pool);

  let intensity = 0;
  let spawnAcc = 0;
  const earthPos = new THREE.Vector3();
  const radiant = new THREE.Vector3(0, 0, 1);
  const b1 = new THREE.Vector3();
  const b2 = new THREE.Vector3();

  const spawnR = 2.2;
  const trailLen = CONFIG.meteor.trailLength;
  const auxLen = CONFIG.meteor.trailLength * 6;
  const cone = CONFIG.meteor.coneAngle;

  function setIntensity(v) {
    intensity = Math.max(0, Math.min(1, v));
  }
  function setRadiant(v) {
    radiant.copy(v);
    if (Math.abs(radiant.y) < 0.9) b1.crossVectors(radiant, new THREE.Vector3(0, 1, 0)).normalize();
    else b1.crossVectors(radiant, new THREE.Vector3(1, 0, 0)).normalize();
    b2.crossVectors(radiant, b1).normalize();
  }

  function spawn() {
    // 找一个空闲槽
    let idx = -1;
    for (let i = 0; i < pool; i++) if (!active[i]) { idx = i; break; }
    if (idx < 0) return;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * cone;
    const dx = Math.cos(theta) * Math.tan(phi);
    const dy = Math.sin(theta) * Math.tan(phi);
    dir[idx * 3] = radiant.x + b1.x * dx + b2.x * dy;
    dir[idx * 3 + 1] = radiant.y + b1.y * dx + b2.y * dy;
    dir[idx * 3 + 2] = radiant.z + b1.z * dx + b2.z * dy;
    const len = Math.hypot(dir[idx * 3], dir[idx * 3 + 1], dir[idx * 3 + 2]);
    dir[idx * 3] /= len; dir[idx * 3 + 1] /= len; dir[idx * 3 + 2] /= len;
    pos[idx * 3] = earthPos.x + dir[idx * 3] * spawnR;
    pos[idx * 3 + 1] = earthPos.y + dir[idx * 3 + 1] * spawnR;
    pos[idx * 3 + 2] = earthPos.z + dir[idx * 3 + 2] * spawnR;
    life[idx] = 0;
    maxLife[idx] = 0.4 + Math.random() * 0.7;
    speed[idx] = CONFIG.meteor.speedScale * (0.8 + Math.random() * 0.5);
    active[idx] = 1;
  }

  function update(dt, ePos, radiantDir) {
    earthPos.copy(ePos);
    setRadiant(radiantDir);

    // 推进存活流星
    for (let i = 0; i < pool; i++) {
      if (!active[i]) continue;
      life[i] += dt;
      if (life[i] >= maxLife[i]) { active[i] = 0; continue; }
      pos[i * 3] += dir[i * 3] * speed[i] * dt;
      pos[i * 3 + 1] += dir[i * 3 + 1] * speed[i] * dt;
      pos[i * 3 + 2] += dir[i * 3 + 2] * speed[i] * dt;
    }

    // 生成新流星
    const rate = intensity * 140;
    spawnAcc += rate * dt;
    while (spawnAcc >= 1) { spawnAcc -= 1; spawn(); }

    // 写几何体（尾迹 + 辅助线）
    const mPos = meteors.geo.attributes.position.array;
    const mAlpha = meteors.geo.attributes.aAlpha.array;
    const aPos = aux.geo.attributes.position.array;
    const aAlpha = aux.geo.attributes.aAlpha.array;
    for (let i = 0; i < pool; i++) {
      const o = i * 3;
      const lifeF = active[i] ? life[i] / maxLife[i] : 1;
      const alpha = active[i] ? (1 - lifeF) : 0;
      // 尾迹：head -> tail（反向延长指向辐射点）
      if (active[i]) {
        mPos[o] = pos[i * 3]; mPos[o + 1] = pos[i * 3 + 1]; mPos[o + 2] = pos[i * 3 + 2];
        mPos[o + 3] = pos[i * 3] - dir[i * 3] * trailLen;
        mPos[o + 4] = pos[i * 3 + 1] - dir[i * 3 + 1] * trailLen;
        mPos[o + 5] = pos[i * 3 + 2] - dir[i * 3 + 2] * trailLen;
        // 辅助线：向辐射点方向延长
        aPos[o] = pos[i * 3]; aPos[o + 1] = pos[i * 3 + 1]; aPos[o + 2] = pos[i * 3 + 2];
        aPos[o + 3] = pos[i * 3] - dir[i * 3] * auxLen;
        aPos[o + 4] = pos[i * 3 + 1] - dir[i * 3 + 1] * auxLen;
        aPos[o + 5] = pos[i * 3 + 2] - dir[i * 3 + 2] * auxLen;
      } else {
        mPos[o + 3] = mPos[o] = 0; mPos[o + 4] = mPos[o + 1] = 0; mPos[o + 5] = mPos[o + 2] = 0;
        aPos[o + 3] = aPos[o] = 0; aPos[o + 4] = aPos[o + 1] = 0; aPos[o + 5] = aPos[o + 2] = 0;
      }
      mAlpha[i * 2] = alpha;
      mAlpha[i * 2 + 1] = alpha * 0.1;
      aAlpha[i * 2] = alpha * 0.7;
      aAlpha[i * 2 + 1] = alpha * 0.7;
    }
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
