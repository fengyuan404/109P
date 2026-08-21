import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { NOISE_GLSL } from '../shaders/noise.js';

// 生成径向渐变纹理（用于日冕辉光 Sprite）
function makeGlowTexture(colorStops) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [stop, rgba] of colorStops) g.addColorStop(stop, rgba);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 太阳：发光球体 + 表面噪声 Shader + 日冕辉光（Bloom 主要贡献者）
export function createSun() {
  const cfg = CONFIG.bodies.sun;
  const group = new THREE.Group();

  const geo = new THREE.SphereGeometry(1, 64, 64);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(cfg.color) } },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vPos;
      void main(){
        vNormal = normalize(normalMatrix * normal);
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying vec3 vNormal;
      varying vec3 vPos;
      ${NOISE_GLSL}
      void main(){
        vec3 n = normalize(vPos);
        float f = fbm(n.xy * 3.0 + n.z * 2.0);
        float f2 = fbm(n.xy * 9.0 - n.z * 5.0);
        vec3 col = mix(uColor * 1.3, vec3(1.0, 0.96, 0.86), f * 0.5 + f2 * 0.25);
        float limb = 0.7 + 0.3 * abs(normalize(vNormal).z);
        col *= limb;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  group.add(mesh);

  // 日冕辉光：叠加多个 Sprite
  const coronaTex = makeGlowTexture([
    [0.0, 'rgba(255,240,200,1.0)'],
    [0.25, 'rgba(255,200,120,0.55)'],
    [0.6, 'rgba(255,150,60,0.18)'],
    [1.0, 'rgba(255,120,40,0.0)'],
  ]);
  const corona = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: coronaTex,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    })
  );
  group.add(corona);

  let bodyScale = 1;
  function setScale(s) {
    bodyScale = s;
    mesh.scale.setScalar(cfg.visualRadius * s);
    corona.scale.setScalar(cfg.visualRadius * s * 6.5);
  }
  setScale(1);

  function update(dt) {
    mesh.rotation.y += dt * 0.05;
  }

  return { group, setScale, update, mesh };
}
