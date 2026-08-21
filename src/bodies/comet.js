import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { NOISE_GLSL } from '../shaders/noise.js';

// 彗星：核 + 彗尾（离子尾 + 尘埃尾，背离太阳方向；近日点出现、远日点消失）
export function createComet() {
  const cfg = CONFIG.bodies.comet;
  const group = new THREE.Group();

  // 彗核
  const nucleusMat = new THREE.ShaderMaterial({
    uniforms: {},
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vPos;
      ${NOISE_GLSL}
      void main(){
        vec3 n = normalize(vPos);
        float f = fbm(n.xy * 6.0 + n.z * 3.0);
        vec3 col = mix(vec3(0.6, 0.75, 0.85), vec3(1.0, 1.0, 1.0), f * 0.6);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const nucleus = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 48), nucleusMat);
  group.add(nucleus);

  // 彗尾：离子尾（直、偏蓝） + 尘埃尾（弯、偏暖）
  const tailCount = { ion: 700, dust: 1400 };
  // 预生成每粒子的随机散布
  function randomSpreads(n) {
    const a = new Float32Array(n);
    const b = new Float32Array(n);
    const c = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      a[i] = Math.random();
      b[i] = Math.random() - 0.5;
      c[i] = Math.random() - 0.5;
    }
    return { a, b, c };
  }

  function makeTail(count, color, len, spread, curve, size) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: 0 },
      },
      vertexShader: /* glsl */ `
        attribute float aSize;
        varying float vFade;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float d = -mv.z;
          vFade = clamp(1.0 - d / 60.0, 0.0, 1.0);
          gl_PointSize = aSize * (60.0 / max(d, 1.0));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying float vFade;
        void main(){
          float r = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, r) * vFade * uOpacity;
          if (a < 0.01) discard;
          gl_FragColor = vec4(uColor, a);
        }
      `,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    group.add(pts);
    return {
      pts,
      mat,
      geo,
      count,
      len,
      spread,
      curve,
      size,
      spreads: randomSpreads(count),
    };
  }

  // 彗尾：离子尾（直、偏蓝） + 尘埃尾（弯、偏暖）
  // 长度/Bloom 已收敛：避免背日方向的彗尾在交叉日恰好指向地球，被误看成"从太阳射向地球的流星"
  const ion = makeTail(tailCount.ion, 0x5aa0ff, 7, 0.06, 0.0, 0.6);
  const dust = makeTail(tailCount.dust, 0xffd9a0, 15, 0.16, 0.5, 0.9);

  // 轴，用于彗尾散布（垂直于视线方向）
  const u = new THREE.Vector3(0, 1, 0);
  const v = new THREE.Vector3(1, 0, 0);

  let bodyScale = 1;
  function setScale(s) {
    bodyScale = s;
    nucleus.scale.setScalar(cfg.visualRadius * s);
  }
  setScale(1);

  function update(dt, sunWorldPos) {
    nucleus.rotation.y += dt * 0.2;
    const nucWorld = group.position.clone();
    const rScene = nucWorld.distanceTo(sunWorldPos);
    const proximity = Math.max(0, Math.min(1, 1 - rScene / 40)); // 距太阳越近越强
    const sunDir = nucWorld.clone().sub(sunWorldPos).normalize(); // 背离太阳
    // 建立垂直基
    v.crossVectors(u, sunDir).normalize();
    if (v.lengthSq() < 1e-6) v.set(1, 0, 0);
    u.crossVectors(sunDir, v).normalize();

    const setTail = (t) => {
      const pos = t.geo.attributes.position.array;
      const { a, b, c } = t.spreads;
      for (let i = 0; i < t.count; i++) {
        const s = i / t.count;
        const L = t.len * proximity;
        const spread = t.spread * proximity * s;
        const px = sunDir.x * s * L + v.x * b[i] * spread + u.x * c[i] * spread;
        const py = sunDir.y * s * L + v.y * b[i] * spread + u.y * c[i] * spread;
        const pz = sunDir.z * s * L + v.z * b[i] * spread + u.z * c[i] * spread;
        // 尘埃尾弯曲
        const bend = t.curve * s * s * proximity;
        pos[i * 3] = px + sunDir.x * bend;
        pos[i * 3 + 1] = py + sunDir.y * bend;
        pos[i * 3 + 2] = pz + sunDir.z * bend;
      }
      t.geo.attributes.position.needsUpdate = true;
      t.mat.uniforms.uOpacity.value = proximity * 0.7;
    };
    setTail(ion);
    setTail(dust);
  }

  return { group, setScale, update, mesh: nucleus, pickMeshes: [nucleus] };
}
