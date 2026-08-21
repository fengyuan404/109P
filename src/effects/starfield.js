import * as THREE from 'three';
import { CONFIG } from '../config.js';

// 生成银河带纹理（canvas，程序化，无外部贴图）
function makeGalaxyTexture() {
  const w = 1024, h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);
  // 银河带（水平，略带噪声和亮度起伏）
  const cx = w / 2, cy = h / 2;
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * w;
    const yy = (Math.random() + Math.random()) * 0.5 * h; // 中间更密集
    const y = cy + (yy - cy) * 0.9;
    const d = Math.abs(y - cy) / (h * 0.4);
    const a = Math.max(0, 1 - d) * (0.4 + Math.random() * 0.6);
    ctx.fillStyle = `rgba(${180 + Math.random() * 75},${180 + Math.random() * 75},${200 + Math.random() * 55},${a * 0.12})`;
    ctx.fillRect(x, y, Math.random() * 3 + 1, Math.random() * 2 + 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 径向辉光 Sprite 纹理（柔和光晕，用于辐射点标记 / 星座亮星光晕）
function makeGlow(color) {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  return new THREE.CanvasTexture(canvas);
}

// 星点亮核 Sprite 纹理：中心高亮小白点 + 快速衰减的冷色光斑（避免大而模糊）
function makeCoreTexture() {
  const s = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.22, 'rgba(232,241,255,0.95)');
  g.addColorStop(0.5, 'rgba(150,185,255,0.35)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  return new THREE.CanvasTexture(canvas);
}

// 星空：星点 + 银河渐变 + 英仙座辐射点（辉光标记/亮星轮廓连线）
// 辐射点"英仙座辐射点"文字标签改为屏幕锚定的 DOM 标签（ui.js + main.js 投影定位），任意距离都清晰。

export function createStarfield(radiantDir) {
  const group = new THREE.Group();
  const R = CONFIG.starfield.radius;
  const count = CONFIG.starfield.starCount;

  // 星点
  const pos = new Float32Array(count * 3);
  const aSize = new Float32Array(count);
  const aBright = new Float32Array(count);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    v.randomDirection();
    pos[i * 3] = v.x * R;
    pos[i * 3 + 1] = v.y * R;
    pos[i * 3 + 2] = v.z * R;
    aSize[i] = Math.random() * 2.2 + 0.4;
    aBright[i] = Math.pow(Math.random(), 2.2) * 1.4;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));
  starGeo.setAttribute('aBright', new THREE.BufferAttribute(aBright, 1));
  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {},
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aBright;
      varying float vB;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float d = -mv.z;
        vB = aBright;
        gl_PointSize = aSize * (2000.0 / max(d, 1.0));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vB;
      void main(){
        float r = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, r) * vB;
        vec3 col = vec3(0.8, 0.85, 1.0) * (0.6 + 0.4 * vB);
        gl_FragColor = vec4(col, a);
      }
    `,
  });
  group.add(new THREE.Points(starGeo, starMat));

  // 银河渐变（内表面）
  const galaxyTex = makeGalaxyTexture();
  const galaxy = new THREE.Mesh(
    new THREE.SphereGeometry(R * 0.98, 48, 48),
    new THREE.MeshBasicMaterial({
      map: galaxyTex,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  galaxy.rotation.z = 0.6;
  group.add(galaxy);

  // ---- 英仙座（真实星表轮廓）----
  const CST = CONFIG.constellation;
  const glowTex = makeGlow('rgba(180,220,255,0.9)');
  const coreTex = makeCoreTexture();

  // 切平面基：以辐射点方向为法线，t2 指向"北/上"，t1 指向"东/右"，用于按真实天球坐标摆放亮星
  const up = new THREE.Vector3(0, 1, 0);
  let t2;
  if (Math.abs(radiantDir.dot(up)) < 0.999) {
    t2 = up.clone().addScaledVector(radiantDir, -up.dot(radiantDir)).normalize();
  } else {
    t2 = new THREE.Vector3(0, 0, 1).addScaledVector(radiantDir, -radiantDir.z).normalize();
  }
  const t1 = new THREE.Vector3().crossVectors(t2, radiantDir).normalize();

  // 辐射点标记（辉光点）
  const marker = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  marker.scale.setScalar(44);
  marker.position.copy(radiantDir).multiplyScalar(R * 0.96);
  group.add(marker);

  // 把每颗英仙座亮星的真实天球坐标（RA/Dec）投影到以辐射点为原点的切平面
  const raRad = THREE.MathUtils.degToRad(CST.radiantRA * 15);
  const decRad = THREE.MathUtils.degToRad(CST.radiantDec);
  const cosDec = Math.cos(decRad);
  const starDirs = [];
  for (const [, raH, decD, mag] of CST.stars) {
    // 切平面近似：东向 = ΔRA·cos(Dec)，北向 = ΔDec
    const east = (THREE.MathUtils.degToRad(raH * 15) - raRad) * cosDec;
    const north = THREE.MathUtils.degToRad(decD) - decRad;
    const dir = radiantDir.clone().addScaledVector(t1, east).addScaledVector(t2, north).normalize();
    starDirs.push(dir);

    // 亮度：视星等越小越亮；映射到亮核 + 光晕尺寸
    const brightness = THREE.MathUtils.clamp((6.0 - mag) / 4.5, 0.25, 1.0);
    const p = dir.clone().multiplyScalar(R * 0.955);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false,
        color: 0xbfd6ff, opacity: CST.starHaloAlpha,
      })
    );
    halo.scale.setScalar(THREE.MathUtils.lerp(CST.starHaloBase, CST.starHaloMax, brightness));
    halo.position.copy(p);
    group.add(halo);
    const core = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: coreTex, blending: THREE.AdditiveBlending, depthWrite: false,
        opacity: CST.starCoreAlpha,
      })
    );
    core.scale.setScalar(THREE.MathUtils.lerp(CST.starCoreBase, CST.starCoreMax, brightness));
    core.position.copy(p);
    group.add(core);
  }

  // 星座连线（真实 topo：segment "剑"/"手臂" 轮廓）
  const linePos = new Float32Array(CST.edges.length * 6);
  CST.edges.forEach(([a, b], i) => {
    const pa = starDirs[a].clone().multiplyScalar(R * 0.955);
    const pb = starDirs[b].clone().multiplyScalar(R * 0.955);
    linePos[i * 6] = pa.x; linePos[i * 6 + 1] = pa.y; linePos[i * 6 + 2] = pa.z;
    linePos[i * 6 + 3] = pb.x; linePos[i * 6 + 4] = pb.y; linePos[i * 6 + 5] = pb.z;
  });
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
  const constLines = new THREE.LineSegments(
    lineGeo,
    new THREE.LineBasicMaterial({
      color: CST.lineColor, transparent: true, opacity: CST.lineOpacity, depthWrite: false,
    })
  );
  group.add(constLines);

  // 暴露星座连线：供"轨道线"开关联动隐藏
  return { group, constLines };
}
