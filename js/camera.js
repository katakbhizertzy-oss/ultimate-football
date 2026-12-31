// Broadcast-style 3D follow camera (high, behind the near touchline, looking across the pitch).
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export class Camera {
  constructor() { this.mode = localStorage.getItem('uf3d.camera') || 'broadcast'; this.cx = 600; this.cz = 380; this.ready = false; this.eye = [600, 250, 680]; this.target = [600, 0, 350]; this.fov = 40 * Math.PI / 180; this.t = 0; }
  update(ball, dt) {
    this.t += dt;
    const tx = clamp(ball.x + ball.vx * .22, 250, 950), tz = 380 + (clamp(ball.y, 100, 660) - 380) * .5;
    if (!this.ready) { this.cx = tx; this.cz = tz; this.ready = true; }
    const k = Math.min(1, dt * 2.6); this.cx += (tx - this.cx) * k; this.cz += (tz - this.cz) * k;
    if (this.mode === 'tele') { this.eye = [this.cx - 80, 310, this.cz + 430]; this.target = [this.cx + 30, 0, this.cz - 70]; this.fov = 34 * Math.PI / 180; }
    else if (this.mode === 'dynamic') { this.eye = [this.cx + Math.sin(this.t * .22) * 125, 185, this.cz + 205]; this.target = [this.cx, 0, this.cz - 30]; this.fov = 48 * Math.PI / 180; }
    else if (this.mode === 'tactical') { this.eye = [this.cx, 360, this.cz + 330]; this.target = [this.cx, 0, this.cz - 100]; this.fov = 52 * Math.PI / 180; }
    else { this.eye = [this.cx, 225, Math.min(860, this.cz + 285)]; this.target = [this.cx, 0, this.cz - 45]; this.fov = 40 * Math.PI / 180; }
  }
  attract(dt) { this.t += dt; const a = this.t * .12; this.eye = [600 + Math.cos(a) * 820, 230, 380 + Math.sin(a) * 620]; this.target = [600, 0, 380]; }
}
