import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { orbitPosition, prepEl } from '../core/kepler.js';

// 尘埃碎屑带：沿彗星轨道散布的 Points，密度不均（近近日点/近地球轨道处更密）
export function createDustBand(cometEl) {
  const count = CONFIG.dust.count;
  const el = prepEl(cometEl);
  const scatter = CONFIG.dust.scatter; // AU
  const R = new THREE.Vector3();

  const pos = new Float32Array(count * 3);
  const aSize = new Float32Array(count);
  const aDens = new Float32Array(count);

  function rebuild(posScale) {
    for (let i = 0; i < count; i++) {
      const f = Math.random();
      const t = f * el.periodDays * 86400;
      const p = orbitPosition(el, t, posScale); // 场景坐标
      // 垂直随机散布
      R.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
        .normalize()
        .multiplyScalar(scatter * posScale * Math.pow(Math.random(), 0.5));
      p.add(R);
      pos[i * 3] = p.x;
      pos[i * 3 + 1] = p.y;
      pos[i * 3 + 2] = p.z;
      // 密度：靠近地球轨道（1 AU）和近日点的区域更密 → 对应极大期
      const rAU = p.length() / posScale;
      const nearEarth = Math.max(0, 1 - Math.abs(rAU - 1.0) / 0.8);
      const nearPeri = Math.max(0, 1 - rAU / 3.0);
      const dens = Math.min(1, 0.25 + 0.75 * (0.6 * nearEarth + 0.4 * nearPeri));
      aSize[i] = CONFIG.dust.size * (0.6 + dens * 1.2);
      aDens[i] = dens;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.aSize.needsUpdate = true;
    geo.attributes.aDens.needsUpdate = true;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));
  geo.setAttribute('aDens', new THREE.BufferAttribute(aDens, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color(CONFIG.dust.color) } },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aDens;
      varying float vDens;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float d = -mv.z;
        vDens = aDens;
        gl_PointSize = aSize * (140.0 / max(d, 1.0));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vDens;
      void main(){
        float r = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, r) * (0.15 + 0.85 * vDens);
        if (a < 0.01) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

  rebuild(CONFIG.scaleModes.teaching.posScale);

  return { points, rebuild };
}
