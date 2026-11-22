// Maps a heading (radians, screen y down) to one of 8 sprite rows: E,SE,S,SW,W,NW,N,NE.
const Q = Math.PI / 4;
export class DirectionController {
  constructor() { this.idx = 0; this.ready = false; }
  static index(a) { return ((Math.round(a / Q) % 8) + 8) % 8; }
  // Hysteresis: only switch row once the heading is clearly inside the next sector (no flicker on diagonals).
  update(a) {
    if (!this.ready) { this.idx = DirectionController.index(a); this.ready = true; return this.idx; }
    const d = Math.atan2(Math.sin(a - this.idx * Q), Math.cos(a - this.idx * Q));
    if (Math.abs(d) > Q / 2 + 0.14) this.idx = DirectionController.index(a);
    return this.idx;
  }
  set(a) { this.idx = DirectionController.index(a); this.ready = true; return this.idx; }
}
