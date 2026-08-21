import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CONFIG } from '../config.js';

// 相机 Rig：OrbitControls + 缓动跟踪 + 上帝视角；所有运镜用缓动，禁止生硬跳切
export class CameraRig {
  constructor(camera, dom) {
    this.camera = camera;
    this.controls = new OrbitControls(camera, dom);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 1;
    this.controls.maxDistance = 3000;
    this.controls.enablePan = true;
    this.followTarget = null;
    this.followOffset = new THREE.Vector3(...CONFIG.camera.followOffset);
    this.godViewPos = new THREE.Vector3(...CONFIG.camera.godView.pos);
    this.godViewTarget = new THREE.Vector3(...CONFIG.camera.godView.target);
  }

  follow(obj) {
    this.followTarget = obj;
    const p = obj.position;
    this.controls.target.copy(p);
    this.camera.position.copy(p).add(this.followOffset);
    this.controls.update();
  }

  stopFollow() {
    this.followTarget = null;
  }

  goGodView() {
    this.followTarget = null;
    this.camera.position.copy(this.godViewPos);
    this.controls.target.copy(this.godViewTarget);
    this.controls.update();
  }

  update(dt) {
    if (this.followTarget) {
      // 平滑跟踪目标（缓动），保留用户自由旋转/缩放能力
      this.controls.target.lerp(this.followTarget.position, 1 - Math.exp(-dt * 5));
    }
    this.controls.update();
  }
}
