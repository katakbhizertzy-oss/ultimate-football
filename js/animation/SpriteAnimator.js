// Frame player for one animation. Time-based (delta time), so speed never depends on the device frame rate.
export class SpriteAnimator {
  constructor() { this.meta = null; this.frame = 0; this.loop = true; this.done = false; this.onComplete = null; }
  play(meta, phase = 0, onComplete = null) {
    this.meta = meta; this.loop = !!meta.loop; this.done = false; this.onComplete = onComplete;
    this.frame = Math.min(meta.frames - 1e-3, Math.max(0, phase * meta.frames));
  }
  get phase() { return this.meta ? this.frame / this.meta.frames : 0; }
  // rate: playback multiplier (e.g. movement speed / stride length for locomotion cycles).
  update(dt, rate = 1) {
    const m = this.meta; if (!m || this.done) return;
    this.frame += dt * 1000 / m.frameDuration * rate;
    if (this.loop) { this.frame %= m.frames; return; }
    if (this.frame >= m.frames - 1) {
      this.frame = m.frames - 1; this.done = true;
      const cb = this.onComplete; this.onComplete = null; if (cb) cb();
    }
  }
  get index() { const m = this.meta; return Math.min(m.frames - 1, this.frame | 0); }
}
export function drawFrame(ctx, sheet, meta, frame, dir, x, y, scale, alpha = 1) {
  const F = meta.frame * sheet.res, k = meta.frame * scale;
  if (alpha !== 1) ctx.globalAlpha = alpha;
  ctx.drawImage(sheet.canvas, frame * F, dir * F, F, F, x - k * meta.pivot[0], y - k * meta.pivot[1], k, k);
  if (alpha !== 1) ctx.globalAlpha = 1;
}
