import { CONFIG } from '../config.js';

// 模拟时间引擎：以"模拟天数"推进，自 epoch 起；支持加速档位与日历滑杆
export class TimeEngine {
  constructor() {
    this.simDays = 0;
    this.paused = false;
    this.speedIndex = CONFIG.time.defaultSpeedIndex;
  }

  get daysPerSecond() {
    return CONFIG.time.speeds[this.speedIndex];
  }

  get date() {
    return new Date(CONFIG.time.epochMs + this.simDays * 86400000);
  }

  setSpeed(i) {
    this.speedIndex = i;
  }

  toggle() {
    this.paused = !this.paused;
  }

  setDate(d) {
    this.simDays = (d.getTime() - CONFIG.time.epochMs) / 86400000;
  }

  // 日历滑杆：0..1 对应 1月1日..下一年1月1日（年循环）
  get yearFraction() {
    return (this.simDays % 365.25) / 365.25;
  }

  setYearFraction(f) {
    const base = Math.floor(this.simDays / 365.25) * 365.25;
    this.simDays = base + Math.max(0, Math.min(1, f)) * 365.25;
  }

  update(dt) {
    if (!this.paused) this.simDays += this.daysPerSecond * dt;
    return this.simDays;
  }
}
