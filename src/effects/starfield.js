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

// 径向辉光 Sprite 纹理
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

// 星空：星点 + 银河渐变 + 英仙座辐射点（标记/连线/亮星）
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

  // ---- 英仙座辐射点 ----
  const glowTex = makeGlow('rgba(180,220,255,0.9)');
  const marker = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  marker.scale.setScalar(40);
  marker.position.copy(radiantDir).multiplyScalar(R * 0.96);
  group.add(marker);

  // 辐射点标签
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 256; labelCanvas.height = 96;
  const lc = labelCanvas.getContext('2d');
  lc.fillStyle = 'rgba(160,200,255,0.95)';
  lc.font = 'bold 34px sans-serif';
  lc.textAlign = 'center';
  lc.fillText(CONFIG.radiant.label, 128, 52);
  const label = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(labelCanvas), depthWrite: false })
  );
  label.position.copy(radiantDir).multiplyScalar(R * 0.9);
  label.scale.setScalar(120);
  group.add(label);

  // 辐射点附近亮星 + 星座连线
  const t1 = new THREE.Vector3();
  const t2 = new THREE.Vector3();
  if (Math.abs(radiantDir.y) < 0.9) t1.crossVectors(radiantDir, new THREE.Vector3(0, 1, 0)).normalize();
  else t1.crossVectors(radiantDir, new THREE.Vector3(1, 0, 0)).normalize();
  t2.crossVectors(radiantDir, t1).normalize();
  const starDirs = [];
  const offsets = [
    [0, 0.35], [0.35, 0.2], [0.45, -0.1], [0.2, -0.35], [-0.15, -0.4], [-0.4, -0.15], [-0.45, 0.2], [-0.2, 0.4],
  ];
  for (const [o1, o2] of offsets) {
    const d = radiantDir.clone().addScaledVector(t1, o1).addScaledVector(t2, o2).normalize();
    starDirs.push(d);
    const spr = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    spr.scale.setScalar(12 + Math.random() * 8);
    spr.position.copy(d).multiplyScalar(R * 0.96);
    group.add(spr);
  }
  // 连线（几段简单星座线）
  const linePts = [];
  const seq = [0, 1, 2, 3, 4, 5, 6, 7, 0];
  for (let i = 0; i < seq.length - 1; i++) {
    linePts.push(starDirs[seq[i]].clone().multiplyScalar(R * 0.955));
    linePts.push(starDirs[seq[i + 1]].clone().multiplyScalar(R * 0.955));
  }
  const lineGeo = new THREE.BufferGeometry().setFromPoints(linePts);
  const lines = new THREE.LineSegments(
    lineGeo,
    new THREE.LineBasicMaterial({ color: 0x6fa8ff, transparent: true, opacity: 0.5, depthWrite: false })
  );
  group.add(lines);

  return { group };
}
