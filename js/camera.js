// Broadcast-style 3D follow camera (high, behind the near touchline, looking across the pitch).
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export class Camera {
  constructor() { this.cx = 600; this.cz = 380; this.ready = false; this.eye = [600, 250, 680]; this.target = [600, 0, 350]; this.fov = 40 * Math.PI / 180; this.t = 0; }
  update(ball, dt) {
    this.t += dt;
    const tx = clamp(ball.x + ball.vx * .22, 250, 950), tz = 380 + (clamp(ball.y, 100, 660) - 380) * .5;
    if (!this.ready) { this.cx = tx; this.cz = tz; this.ready = true; }
    const k = Math.min(1, dt * 2.6); this.cx += (tx - this.cx) * k; this.cz += (tz - this.cz) * k;
    this.eye = [this.cx, 200, Math.min(770, this.cz + 245)]; this.target = [this.cx, 0, this.cz - 25];
  }
  attract(dt) { this.t += dt; const a = this.t * .12; this.eye = [600 + Math.cos(a) * 820, 230, 380 + Math.sin(a) * 620]; this.target = [600, 0, 380]; }
}
