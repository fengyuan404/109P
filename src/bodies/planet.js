import * as THREE from 'three';
import { NOISE_GLSL } from '../shaders/noise.js';

// 通用行星工厂：按 cfg 程序化生成行星外观（rocky / gas / 环 / 大气 / 轴倾角）
// cfg 来自 CONFIG.bodies.planets[key]，category 为 key（水星=mercury 等）
export function createPlanet(cfg, category) {
  const group = new THREE.Group();
  const R = cfg.visualRadius;
  const sunPos = new THREE.Vector3(0, 0, 0);

  // 自转体（含轴倾角：天王星 98°）
  const spin = new THREE.Group();
  spin.rotation.z = THREE.MathUtils.degToRad(cfg.axialTilt || 0);
  group.add(spin);

  // 表面
  const surfaceMat = new THREE.ShaderMaterial({
    uniforms: {
      uSunPos: { value: sunPos },
      uColor: { value: new THREE.Color(cfg.color) },
      uType: { value: cfg.type === 'gas' ? 1 : 0 },
      uBand: { value: cfg.bandCount || 0 },
      uSpot: { value: cfg.spot ? 1 : 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vObjPos;
      void main(){
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vObjPos = position;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunPos;
      uniform vec3 uColor;
      uniform float uType;
      uniform float uBand;
      uniform float uSpot;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vObjPos;
      ${NOISE_GLSL}
      void main(){
        vec3 N = normalize(vWorldNormal);
        vec3 sunDir = normalize(uSunPos - vWorldPos);
        float day = smoothstep(-0.12, 0.4, dot(N, sunDir));
        vec3 d = normalize(vObjPos);
        float lat = asin(clamp(d.y, -1.0, 1.0));
        vec3 col;
        if (uType > 0.5) {
          // 气态：纬度条带 + 噪声
          float stripe = sin(lat * uBand * 2.0 + fbm(d.xy * 3.0) * 3.0);
          col = uColor * (0.82 + 0.35 * stripe);
          if (uSpot > 0.5) {
            vec2 p = vec2(d.x * 1.4, (lat - 0.25) * 2.2);
            float spot = smoothstep(0.12, 0.02, length(p));
            col = mix(col, vec3(0.85, 0.36, 0.26), spot * 0.9);
          }
        } else {
          // 岩石：噪声地形
          float n = fbm(d.xy * 4.0 + d.z * 3.0);
          col = uColor * (0.7 + 0.5 * n);
        }
        col *= (0.16 + 0.95 * day);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const surface = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 64), surfaceMat);
  spin.add(surface);

  // 环（土星 / 天王星），置于赤道面（x-rotation 平铺到 xz 面）
  let ring = null;
  if (cfg.ring) {
    const ringMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color(cfg.ringColor || 0xcbb37a) } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        varying vec2 vUv;
        void main(){
          float a = smoothstep(0.0, 0.06, vUv.x) * (0.45 + 0.4 * sin(vUv.x * 46.0));
          if (a < 0.02) discard;
          gl_FragColor = vec4(uColor, a);
        }
      `,
    });
    ring = new THREE.Mesh(new THREE.RingGeometry(R * 1.4, R * 2.3, 96), ringMat);
    ring.rotation.x = Math.PI / 2;
    spin.add(ring);
  }

  // 大气边缘光（金星）
  let atmo = null;
  if (cfg.atmosphere) {
    const atmoMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      uniforms: {
        uSunPos: { value: sunPos },
        uColor: { value: new THREE.Color(cfg.atmoColor || 0xffffff) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main(){
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSunPos;
        uniform vec3 uColor;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main(){
          vec3 N = normalize(vWorldNormal);
          vec3 V = normalize(-vWorldPos);
          vec3 sunDir = normalize(uSunPos - vWorldPos);
          float day = smoothstep(-0.1, 0.4, dot(N, sunDir));
          float rim = pow(1.0 - abs(dot(N, V)), 3.0);
          gl_FragColor = vec4(uColor * rim * (0.4 + 0.6 * day), rim);
        }
      `,
    });
    atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.05, 48, 48), atmoMat);
    spin.add(atmo);
  }

  let bodyScale = 1;
  function setScale(s) {
    bodyScale = s;
    group.scale.setScalar(s);
  }
  setScale(1);

  function update(dt, sunWorldPos) {
    sunPos.copy(sunWorldPos);
    spin.rotation.y += dt * 0.18;
  }

  return {
    group,
    setScale,
    update,
    mesh: surface,
    pickMeshes: [surface, ring, atmo].filter(Boolean),
    category,
  };
}
