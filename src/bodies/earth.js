import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { NOISE_GLSL } from '../shaders/noise.js';

// 地球：昼夜半球 + 云层 + 大气边缘光（全部程序化 Shader）
export function createEarth() {
  const cfg = CONFIG.bodies.earth;
  const R = cfg.visualRadius;
  const group = new THREE.Group();

  const sunPos = new THREE.Vector3(0, 0, 0);

  // 地面（昼夜半球）
  const surfaceMat = new THREE.ShaderMaterial({
    uniforms: { uSunPos: { value: sunPos } },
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
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      ${NOISE_GLSL}
      void main(){
        vec3 N = normalize(vWorldNormal);
        vec3 sunDir = normalize(uSunPos - vWorldPos);
        float day = smoothstep(-0.12, 0.35, dot(N, sunDir));
        // 大陆 / 海洋
        vec3 d = normalize(vWorldPos);
        float c = fbm(d.xy * 2.5 + d.z * 1.5);
        c = smoothstep(0.42, 0.62, c);
        vec3 ocean = vec3(0.04, 0.16, 0.38);
        vec3 land = mix(vec3(0.16, 0.42, 0.18), vec3(0.45, 0.36, 0.22), fbm(d.zy * 5.0));
        vec3 base = mix(ocean, land, c);
        // 白天：更亮，海洋加一点高光
        vec3 H = normalize(sunDir + normalize(-vWorldPos));
        float spec = pow(max(dot(N, H), 0.0), 40.0) * (1.0 - c) * 0.8;
        vec3 col = base * day * 1.4 + spec * day;
        // 夜间：极暗 + 城市灯光
        float city = step(0.72, fbm(d.xy * 24.0)) * step(0.45, c);
        col += vec3(1.0, 0.7, 0.35) * city * (1.0 - day) * 0.6;
        col += vec3(0.01, 0.02, 0.05) * (1.0 - day);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const surface = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 96), surfaceMat);
  group.add(surface);

  // 云层（半透明）
  const cloudMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uSunPos: { value: sunPos } },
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
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      ${NOISE_GLSL}
      void main(){
        vec3 N = normalize(vWorldNormal);
        vec3 d = normalize(vWorldPos);
        vec3 sunDir = normalize(uSunPos - vWorldPos);
        float day = smoothstep(-0.1, 0.3, dot(N, sunDir));
        float cl = fbm(d.xy * 4.0 + d.z * 2.0);
        cl = smoothstep(0.55, 0.75, cl);
        float a = cl * (0.55 + 0.45 * day);
        vec3 col = vec3(1.0, 1.0, 1.0) * (0.6 + 0.4 * day);
        gl_FragColor = vec4(col, a);
      }
    `,
  });
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(R * 1.015, 96, 96), cloudMat);
  group.add(clouds);

  // 大气边缘光（fresnel）
  const atmoMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    uniforms: { uSunPos: { value: sunPos } },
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
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main(){
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(-vWorldPos);
        vec3 sunDir = normalize(uSunPos - vWorldPos);
        float rim = pow(1.0 - abs(dot(N, V)), 3.0);
        float day = smoothstep(-0.1, 0.4, dot(N, sunDir));
        vec3 col = mix(vec3(0.1, 0.35, 0.8), vec3(0.3, 0.7, 1.0), day);
        gl_FragColor = vec4(col * rim, rim);
      }
    `,
  });
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.07, 96, 96), atmoMat);
  group.add(atmo);

  let bodyScale = 1;
  function setScale(s) {
    bodyScale = s;
    group.scale.setScalar(s);
  }
  setScale(1);

  function update(dt, sunWorldPos) {
    sunPos.copy(sunWorldPos);
    surface.rotation.y += dt * 0.25;
    clouds.rotation.y += dt * 0.34;
  }

  return { group, setScale, update, mesh: surface, pickMeshes: [surface, clouds, atmo] };
}
