// v8 animation set: aggregator.  Importing this file registers every animation (see poses8_*.js).
import { V8, poseV8 } from './poses8_core.js';
import './poses8_ball.js';
import './poses8_skill.js';
import './poses8_misc.js';
export { V8, poseV8 };
export const V8_NAMES = Object.keys(V8);
// metadata -> animation-config.json entries (the 2D sprite fields are kept only so the old state machine code can read the same shape)
export function v8Config() {
  const out = {};
  for (const [name, s] of Object.entries(V8)) {
    const m = s.m, frames = Math.max(12, Math.round(m.d * 30)), e = { set: m.gk ? 'goalkeeper' : 'outfield', file: name + '.png', kit: name + '_kit.png', frame: 64, frames, cols: frames, rows: 8, duration: m.d, frameDuration: +(m.d * 1000 / frames).toFixed(2), loop: !!m.loop, priority: m.pri, pivot: [.5, .74], torso: 0, v8: true, cat: m.cat };
    if (m.c != null) e.contact = m.c; if (m.touches) e.touches = m.touches; if (m.stride) e.stride = m.stride; if (m.next) e.next = m.next; if (m.lying) e.endsLying = true; if (m.getup) e.getup = m.getup; if (m.ball) e.ball = m.ball; if (m.fade != null) e.fade = m.fade;
    out[name] = e;
  }
  return out;
}
