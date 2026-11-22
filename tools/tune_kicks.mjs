// Offline tuner: for every ground kick in poses8_ball.js pick thigh / knee / body-step values so the kicking boot is on the ball at the contact frame
// (ball = 0.83 m in front of the body, ~0.13 m high).  Rewrites f / kh / fz in the source.  Usage: node --experimental-default-type=module tools/tune_kicks.mjs
import fs from 'node:fs';
import { poseFor, makePose } from '../js/gl/poses.js';
import { V8 } from '../js/gl/poses8.js';
import { fk } from '../tests/lib_fk.mjs';
import { kick2 } from '../js/gl/poses8_core.js';
import { resetPose } from '../js/gl/pmath.js';
const file = new URL('../js/gl/poses8_ball.js', import.meta.url); let src = fs.readFileSync(file, 'utf8');
const BALL = .83, HT = .13, lines = src.split('\n'); let changed = 0;
const SKIP = /volley|scorpion|flick_on|sole_roll/;
for (let i = 0; i < lines.length; i++) {
  const mm = lines[i].match(/^K\('((shot|pass|clear)_[a-z_]+)', ([\d.]+), ([\d.]+), (\{[^}]*\})/); if (!mm || SKIP.test(mm[1])) continue;
  const name = mm[1], o0 = eval('(' + mm[5] + ')'), c = +mm[4];
  let best = null;
  for (let f = 16; f <= 96; f += 2) for (let kh = 4; kh <= 70; kh += 2) for (let fz = .1; fz <= .56; fz += .04) {
    const o = { ...o0, f, kh, fz }, T = resetPose({}); kick2(T, c, c, o); const P = fk(T), toe = P.toeR;
    const cost = 3 * Math.abs(toe[2] - BALL) + 2 * Math.max(0, toe[1] - HT) + Math.max(0, .02 - toe[1]) * 4 + .004 * Math.abs(f - (o0.f ?? 52)) + .004 * Math.abs(kh - (o0.kh ?? 30)) + .6 * Math.abs(fz - (o0.fz ?? .3));
    if (!best || cost < best.cost) best = { cost, f, kh, fz: +fz.toFixed(2), z: toe[2], h: toe[1] };
  }
  let obj = mm[5];
  const put = (k, v) => { const re = new RegExp('\\b' + k + ': -?[\\d.]+'); obj = re.test(obj) ? obj.replace(re, k + ': ' + v) : obj.replace(/\}$/, ', ' + k + ': ' + v + ' }'); };
  put('f', best.f); put('kh', best.kh); put('fz', best.fz);
  lines[i] = lines[i].replace(mm[5], obj); changed++;
  console.log(name.padEnd(24), 'f', best.f, 'kh', best.kh, 'fz', best.fz, '-> toe z', best.z.toFixed(2), 'h', best.h.toFixed(2));
}
fs.writeFileSync(file, lines.join('\n')); console.log('tuned', changed, 'kicks');
