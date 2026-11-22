// Procedural skeletal poses.  The 2D game's AnimationStateMachine still decides *which* animation plays (225 names);
// this module turns "name + phase" into joint angles (degrees) for the 3D rig.
// Conventions (see Rig.solve): fwd>0 swings forward, abd>0 moves away from the body, knee/elbow>0 bends,
// sp/rp>0 lean forward, sr/rr>0 lean to the wearer's left, hp>0 head down, hy>0 look left.
import { TAU, clamp, lerp, sm, kf, kfl, ks, setSmooth, POSE_KEYS, resetPose, makePose, arms, legs, mirror } from './pmath.js';
import { GAIT, gait } from './gait.js';
import { V8, poseV8 } from './poses8.js';
export { kf, POSE_KEYS, makePose, resetPose };
// Poses that must stay EXACTLY as they were in v7 (the player is happy with them): tackles and slides keep the old smoothstep keys.
export const LEGACY_RE = /^(standing_tackle|tackle_block|tackle_hook|tackle_poke|sliding_tackle|slide_block|shoulder_challenge|tackle_recover)$/;
// ---- locomotion -------------------------------------------------------------------------------------------------------
function strafe(T, ph, o, ctx) { // sidestep / defend_shuffle / strafe_run / jockey
  const d = ctx.lat >= 0 ? 1 : -1, s = Math.sin(ph) * d, c = Math.cos(ph);
  const low = o.low || 0;
  T.llk = T.lrk = 20 + low; T.sp = 10 + low * .3; T.hp = -6;
  // lead leg opens, trailing leg crosses: legs abduct alternately
  T.lla = 14 + 16 * Math.max(0, s) - 10 * Math.max(0, -s); T.lra = 14 + 16 * Math.max(0, -s) - 10 * Math.max(0, s);
  T.llf = 6 * c; T.lrf = -6 * c; T.llk += 10 * Math.max(0, s); T.lrk += 10 * Math.max(0, -s);
  arms(T, 12, 38, 70, 12, 38, 70); T.y = (o.hop || 0) * Math.abs(Math.sin(ph)); T.rr = -4 * s * (o.sway || 1);
}

// ---- kicks ------------------------------------------------------------------------------------------------------------
const KICKS = {
  short_pass: { back: 22, fwd: 42 }, one_touch_pass: { back: 10, fwd: 32, kb: 35 }, outside_pass: { back: 15, fwd: 40, swing: -22 }, through_pass: { back: 28, fwd: 48 },
  long_pass: { back: 46, fwd: 70, lean: 10, lb: -10, out: 45 }, driven_pass: { back: 38, fwd: 62, lean: 8 }, chip_pass: { back: 20, fwd: 52, kh: 52 }, crossing: { back: 42, fwd: 68, lb: -6, out: 42 },
  corner_kick: { back: 48, fwd: 72, lb: -8, out: 48 }, kick_off_tap: { back: 8, fwd: 28, kb: 30 }, shoot: { back: 48, fwd: 74, lean: 8, out: 45 }, power_shot: { back: 64, fwd: 90, lean: 14, lb: -14, out: 60 },
  finesse_shot: { back: 38, fwd: 62, swing: -36, out: 45 }, side_foot_shot: { back: 26, fwd: 52, swing: 6 }, toe_poke_shot: { back: 10, fwd: 46, kb: 28 }, knuckle_shot: { back: 52, fwd: 78, lean: 6 },
  lob_shot: { back: 30, fwd: 62, kh: 56 }, free_kick: { back: 56, fwd: 80, lean: 8, out: 50 }, penalty_kick: { back: 50, fwd: 76, lean: 6 }, clearance_kick: { back: 62, fwd: 94, lean: 12, lb: -14, out: 58 },
  gk_goal_kick: { back: 56, fwd: 86, lean: 10, out: 40 }, gk_drop_kick: { back: 50, fwd: 90, lean: 10, out: 40 }, gk_pass_foot: { back: 22, fwd: 44 },
  half_volley: { back: 16, fwd: 66, swing: 22, roll: 12 }, volley: { back: 20, fwd: 80, swing: 34, roll: 20, out: 55 }, drop_volley: { back: 18, fwd: 72, swing: 26, roll: 14 }
};
function kick(T, t, c, o) {
  c = clamp(c || .45, .2, .8);
  const tb = c * .55, tf = c + (1 - c) * .35, b = o.back, f = o.fwd, ln = o.lean == null ? 4 : o.lean, lb = o.lb == null ? -4 : o.lb, out = o.out == null ? 34 : o.out;
  T.lrf = kf(t, [0, 0, tb, -b, c, f, tf, f * 1.3, 1, 0]); T.lrk = kf(t, [0, 3, tb, o.kb || 72, c, o.kh || 22, tf, 36, 1, 3]);
  T.lra = kf(t, [0, 3, tb, 3, c, 3 + (o.swing || 0), tf, 3 + (o.swing || 0) * 1.6, 1, 3]); T.lrt = kf(t, [0, 0, tb, -25, c, -32, tf, -36, 1, 0]);
  T.llf = kf(t, [0, 0, tb, 6, c, 12, tf, 8, 1, 0]); T.llk = kf(t, [0, 3, tb, 20, c, 26, tf, 18, 1, 3]); T.llt = 0;
  T.sp = kf(t, [0, 0, tb, lb, c, ln, tf, ln + 6, 1, 0]); T.sy = kf(t, [0, 0, tb, -10, c, 12, tf, 18, 1, 0]); T.ry = kf(t, [0, 0, tb, 8, c, -10, tf, -16, 1, 0]);
  T.rr = kf(t, [0, 0, c, (o.roll || 0), tf, (o.roll || 0), 1, 0]); T.hp = kf(t, [0, 0, c, 12, tf, 14, 1, 0]);
  T.alf = kf(t, [0, 0, tb, 24, c, 12, tf, 6, 1, 0]); T.ala = kf(t, [0, 7, tb, out, c, out * 1.15, tf, out, 1, 7]); T.ale = kf(t, [0, 14, c, 24, 1, 14]);
  T.arf = kf(t, [0, 0, tb, -22, c, -26, tf, -10, 1, 0]); T.ara = kf(t, [0, 7, tb, out * .85, c, out * .9, tf, out * .8, 1, 7]); T.are = T.ale;
}
function kickSpecial(T, t, c, name) {
  c = clamp(c || .45, .2, .8); const tb = c * .55, tf = c + (1 - c) * .35;
  if (name === 'backheel_pass') { T.lrf = kf(t, [0, 0, tb, 8, c, -52, tf, -60, 1, 0]); T.lrk = kf(t, [0, 3, tb, 40, c, 24, 1, 3]); T.sp = kf(t, [0, 0, c, 14, 1, 0]); T.llk = 22; T.hp = 10; arms(T, 10, 30, 20, 10, 30, 20); }
  else if (name === 'rabona') { T.lrf = kf(t, [0, 0, tb, -34, c, 38, tf, 55, 1, 0]); T.lra = kf(t, [0, 3, tb, -26, c, -34, tf, -30, 1, 3]); T.lrk = kf(t, [0, 3, tb, 80, c, 30, 1, 3]); T.llk = 30; T.sp = kf(t, [0, 0, c, 8, 1, 0]); T.rr = kf(t, [0, 0, c, -10, 1, 0]); arms(T, 20, 55, 20, -10, 60, 20); }
  else if (name === 'heel_flick') { T.lrf = kf(t, [0, 0, c, -45, tf, -55, 1, 0]); T.lrk = kf(t, [0, 3, c, 70, tf, 90, 1, 3]); T.sp = 12; T.hp = 12; arms(T, 10, 30, 30, 10, 30, 30); }
  else if (name === 'flick_up') { T.lrf = kf(t, [0, 0, c, 38, tf, 60, 1, 0]); T.lrk = kf(t, [0, 3, c, 90, tf, 40, 1, 3]); T.sp = 6; T.hp = 14; arms(T, 5, 40, 30, 5, 40, 30); }
}

// ---- aerial / ground work ---------------------------------------------------------------------------------------------
function header(T, t, c, o) {
  c = clamp(c || .5, .3, .7); const jump = Math.sin(Math.PI * clamp(t * 1.1 - .05, 0, 1));
  T.y = (o.jump == null ? .35 : o.jump) * jump; T.sp = kf(t, [0, 0, c * .6, -22, c, 16, 1, 0]); T.hp = kf(t, [0, 0, c * .6, -18, c, 22, 1, 0]); T.rp = kf(t, [0, 0, c, o.dive || 0, 1, o.dive ? 40 : 0]);
  T.llf = kf(t, [0, 0, c * .6, -18, 1, 0]); T.lrf = kf(t, [0, 0, c * .6, 6, 1, 0]); T.llk = T.lrk = 3 + 50 * jump; arms(T, 10, 45, 40, 10, 45, 40);
  if (o.dive) { T.rp = kf(t, [0, 0, c, o.dive, .9, o.dive, 1, o.dive * .9]); T.alf = 150; T.arf = 150; T.ala = 20; T.ara = 20; T.ale = 12; T.are = 12; T.llf = -15; T.lrf = -15; T.llk = T.lrk = 40; T.y = .3 * Math.sin(Math.PI * clamp(t * 1.1, 0, 1)); }
}
function tackle(T, t, c, name) {
  c = clamp(c || .42, .25, .6); const tb = c * .5;
  if (name === 'sliding_tackle' || name === 'slide_block') {
    // A real slide: dip -> hip hits the turf -> glide on the back/side with one leg flat out front and the other folded under
    // -> toe poke at the ball -> push up with a hand.  Pelvis pitch R means the legs already point R degrees forward,
    // so the lead thigh only adds (82 - R) to lie almost parallel to the grass.
    const blk = name === 'slide_block', R = 76;
    const d = kf(t, [0, 0, .08, .12, .3, 1, .8, 1, 1, .18]);              // 0 = running, 1 = fully down
    const poke = kf(t, [0, 0, .32, 0, .45, 1, .62, 0, 1, 0]);             // the leg shoots at the ball around contact
    T.rp = kf(t, [0, 8, .08, 14, .3, -R, .8, -R, 1, -22]);               // brief forward dip first, then drop backwards
    T.rr = (blk ? 8 : 20) * d;                                            // lies on the hip, not flat on the spine
    T.ry = 0; T.sp = lerp(14, -12, d); T.sr = -8 * d; T.hp = lerp(10, -10, d);
    T.lrf = 6 * d + 16 * poke + (blk ? 10 * d : 0); T.lrk = 3 + 5 * d - 4 * poke; T.lra = 3 + (blk ? 20 : 4) * d; T.lrt = -28 * d;
    T.llf = -16 * d; T.lla = 3 + 14 * d; T.llk = 3 + 118 * d; T.llt = 20 * d;
    T.alf = -58 * d; T.ala = 7 + 26 * d; T.ale = 14 + 6 * d;              // left hand braces on the ground behind
    T.arf = lerp(0, 46, d); T.ara = 7 + 66 * d; T.are = 16 + 8 * d;       // right arm out for balance
    if (blk) { T.arf = 70 * d; T.ara = 30 * d + 7; T.are = 40 * d + 14; } // block slide: arm tucked in, chasing the shot
    T.y = 0;
    return;
  }
  if (name === 'standing_tackle') { T.lrf = kf(t, [0, 0, tb, -10, c, 72, .75, 55, 1, 0]); T.lrk = kf(t, [0, 3, tb, 40, c, 12, 1, 3]); T.sp = kf(t, [0, 0, c, 22, .8, 14, 1, 0]); T.llk = kf(t, [0, 3, c, 30, 1, 3]); T.llf = kf(t, [0, 0, c, -10, 1, 0]); T.hp = 14; arms(T, -20, 50, 30, -20, 50, 30); }
  else if (name === 'tackle_block') { T.lrf = kf(t, [0, 0, tb, 20, c, 64, .8, 40, 1, 0]); T.lra = kf(t, [0, 3, c, 22, 1, 3]); T.lrk = kf(t, [0, 3, tb, 60, c, 30, 1, 3]); T.sp = kf(t, [0, 0, c, 12, 1, 0]); T.llk = kf(t, [0, 3, c, 34, 1, 3]); arms(T, 10, 45, 40, 10, 60, 40); }
  else if (name === 'tackle_hook') { T.lrf = kf(t, [0, 0, tb, 20, c, 60, .8, 30, 1, 0]); T.lra = kf(t, [0, 3, tb, -10, c, -32, .8, -10, 1, 3]); T.lrk = kf(t, [0, 3, tb, 70, c, 40, 1, 3]); T.sp = kf(t, [0, 0, c, 16, 1, 0]); T.rr = kf(t, [0, 0, c, 12, 1, 0]); T.llk = 30; arms(T, 0, 50, 30, 0, 50, 30); }
  else if (name === 'tackle_poke') { T.lrf = kf(t, [0, 0, tb, 0, c, 84, .7, 70, 1, 0]); T.lrk = kf(t, [0, 3, tb, 50, c, 6, 1, 3]); T.sp = kf(t, [0, 0, c, 20, 1, 0]); T.llk = kf(t, [0, 3, c, 38, 1, 3]); T.hp = 16; arms(T, -10, 40, 40, 20, 40, 40); }
  else if (name === 'shoulder_challenge') { T.sr = kf(t, [0, 0, c, -16, 1, 0]); T.rr = kf(t, [0, 0, c, -10, 1, 0]); T.sp = 14; T.sy = kf(t, [0, 0, c, -26, 1, 0]); T.llk = T.lrk = 30; arms(T, 30, 50, 90, 10, 20, 110); }
  else if (name === 'tackle_recover') { const d = kf(t, [0, 1, .6, .25, 1, 0]); T.rp = -55 * d; T.llk = 100 * d + 3; T.lrf = 40 * d; T.lrk = 40 * d + 3; T.sp = 20 * d; arms(T, -20 * d, 55, 30, -20 * d, 55, 30); }
}
function jump(T, t, o) {
  const j = Math.sin(Math.PI * clamp(t, 0, 1)); T.y = (o.h || .4) * j; T.llk = T.lrk = 3 + (o.tuck || 60) * j; T.llf = T.lrf = (o.tuck || 60) * .5 * j;
  T.sp = (o.lean || 4) * j; arms(T, (o.arm || 40) * j, 30 + 40 * j, 30, (o.arm || 40) * j, 30 + 40 * j, 30);
}
function lying(T, t, kind) { // falls and get-ups: -85 = flat on the back, +85 = flat on the front
  if (kind === 'fall') { const d = kf(t, [0, 0, .65, 1, 1, 1]); T.rp = -84 * d; T.sp = 8 * (1 - d); T.hp = -10 * d; T.llk = 40 * d + 3; T.lrk = 70 * d + 3; T.lrf = 30 * d; arms(T, 85 * d, 50 * d + 7, 25, 70 * d, 40 * d + 7, 25); T.y = .15 * Math.sin(Math.PI * clamp(t * 1.4, 0, 1)); }
  else if (kind === 'fall_forward') { const d = kf(t, [0, 0, .6, 1, 1, 1]); T.rp = 80 * d; T.sp = 8 * (1 - d); T.hp = -30 * d; T.lrf = -12 * d; T.llf = 6 * d; T.lrk = 30 * d + 3; T.llk = 12 * d + 3; arms(T, 105 * d, 28, 20, 105 * d, 28, 20); }
  else if (kind === 'get_up') { const d = kf(t, [0, 1, .3, .9, .62, .4, 1, 0]); T.rp = -84 * d; T.sp = 40 * (1 - d) * Math.sin(Math.PI * clamp(t * 1.2, 0, 1)); T.llk = 100 * Math.sin(Math.PI * clamp(t * 1.1, 0, 1)) + 3; T.lrk = 30 * d + 3; T.lrf = 38 * Math.sin(Math.PI * clamp(t * 1.1, 0, 1)); T.llf = 38 * Math.sin(Math.PI * clamp(t * 1.1, 0, 1)); arms(T, -30 * d, 40, 20, -30 * d, 40, 20); }
  else if (kind === 'get_up_front') { const d = kf(t, [0, 1, .3, .8, .65, .25, 1, 0]); T.rp = 80 * d; T.sp = 20 * (1 - d); T.llk = T.lrk = 90 * Math.sin(Math.PI * clamp(t * 1.2, 0, 1)) + 3; T.llf = T.lrf = 60 * Math.sin(Math.PI * clamp(t * 1.2, 0, 1)); arms(T, 40 * (1 - d) + 100 * d, 25, 15, 40 * (1 - d) + 100 * d, 25, 15); }
}

// ---- standing gestures (looping variants) -----------------------------------------------------------------------------
function idle(T, name, t, time) {
  const br = Math.sin(time * 2.2); T.sp = 1.5 + br * .8; T.hp = -1; T.llk = T.lrk = 5; T.llf = -2; T.lrf = 2; arms(T, 0, 8, 14, 0, 8, 14);
  const w = t * TAU;
  switch (name) {
    case 'idle_hands_hips': arms(T, 4, 38, 105, 4, 38, 105); T.hy = 20 * Math.sin(w); break;
    case 'idle_look_around': T.hy = 42 * Math.sin(w); T.hp = 6; T.sy = 6 * Math.sin(w); break;
    case 'idle_stretch_arms': { const u = .5 - .5 * Math.cos(w); arms(T, 150 * u, 10 + 30 * u, 10, 150 * u, 10 + 30 * u, 10); T.sp = -8 * u; T.hp = -10 * u; break; }
    case 'idle_bounce': case 'warm_up': { const b = Math.abs(Math.sin(w * 2)); T.llk = T.lrk = 12 + 22 * b; T.y = .03 * b; T.sp = 8; arms(T, 30 * b, 20, 70, 30 * b, 20, 70); break; }
    case 'idle_shake_legs': { const l = Math.sin(w * 3); T.lrf = 22 * Math.max(0, l); T.lrk = 40 * Math.max(0, l) + 3; T.llf = 22 * Math.max(0, -l); T.llk = 40 * Math.max(0, -l) + 3; T.sp = 4; break; }
    case 'idle_arms_crossed': arms(T, 55, -4, 125, 55, -4, 125); break;
    case 'idle_adjust_socks': { const d = kf(t, [0, 0, .2, 1, .8, 1, 1, 0]); T.sp = 62 * d; T.hp = 10 * d; T.llk = 70 * d + 5; T.llf = 20 * d; arms(T, 50 * d, 8, 30 * d + 14, 8, 8, 14); T.arf = 80 * d; T.are = 14 + 8 * d; break; }
    case 'idle_tie_boot': { const d = kf(t, [0, 0, .2, 1, .8, 1, 1, 0]); T.sp = 40 * d; T.hp = 18 * d; T.lrf = 80 * d; T.lrk = 100 * d + 3; T.llk = 90 * d + 5; T.llf = -10 * d; T.rr = 0; arms(T, 70 * d, 20, 40 * d, 70 * d, 20, 40 * d); break; }
    case 'idle_call_ball': arms(T, 0, 8, 14, 140, 20, 12); T.hy = -12; break;
    case 'idle_clap': case 'applaud': case 'celeb_clap': { const c = .5 + .5 * Math.sin(w * 4); arms(T, 70, 10 + 14 * c, 95, 70, 10 + 14 * c, 95); T.hp = -4; break; }
    case 'idle_wave': case 'wave_fans': arms(T, 0, 8, 14, 20, 100 + 12 * Math.sin(w * 3), 70 + 10 * Math.sin(w * 3)); T.hr = 6; break;
    case 'idle_ready_press': T.sp = 18; T.llk = T.lrk = 30; T.llf = 10; T.lrf = -6; arms(T, 20, 40, 60, 20, 40, 60); T.y = 0; break;
    case 'idle_breathe_tired': T.sp = 34 + 2 * br; T.hp = 18; T.llk = T.lrk = 22; arms(T, 38, 6, 8, 38, 6, 8); break;
    case 'wall_stand': arms(T, 0, 0, 20, 0, 0, 20); T.llf = T.lrf = 0; T.llk = T.lrk = 4; arms(T, 70, -6, 110, 70, -6, 110); break;
    case 'free_kick_stand': arms(T, 20, 30, 20, 20, 30, 20); T.hy = 10; break;
    case 'bow': { const d = kf(t, [0, 0, .35, 1, .7, 1, 1, 0]); T.sp = 48 * d; T.hp = 20 * d; break; }
    case 'salute': arms(T, 0, 8, 14, 90, 40, 130); break;
    case 'shrug': { const u = Math.sin(Math.PI * t); arms(T, 10, 30 + 10 * u, 100, 10, 30 + 10 * u, 100); T.hr = 8 * u; break; }
    case 'point': arms(T, 0, 8, 14, 95, 20, 5); T.hy = -12; break;
    case 'clap_sarcastic': { const c = .5 + .5 * Math.sin(w * 5); arms(T, 60, 8 + 12 * c, 95, 60, 8 + 12 * c, 95); T.hy = 10 * Math.sin(w); break; }
    case 'argue': arms(T, 40, 50, 90, 30 + 40 * Math.sin(w * 3), 40, 80); T.hy = -14; T.sp = 8; break;
    case 'appeal_arms_up': arms(T, 20, 70, 60, 20, 70, 60); T.hp = -4; break;
    case 'appeal_handball': arms(T, 120, 20, 50, 20, 60, 90); T.hy = -12; break;
    case 'substitution': arms(T, 0, 8, 14, 0, 8, 14); T.hy = 10 * Math.sin(w); break;
    case 'shirt_tug': arms(T, 40, 12, 85, 3, 7, 14); break;
    case 'decel': T.sp = -8; arms(T, 20, 40, 40, 20, 40, 40); T.llk = T.lrk = 20; T.llf = 10; T.lrf = -10; break;
    case 'keepy_uppy': { const l = Math.sin(w * 4); T.lrf = 35 + 25 * l; T.lrk = 50 + 20 * l; T.llk = 10; T.sp = 4; T.hp = 22; arms(T, 10, 36, 30, 10, 36, 30); break; }
    case 'warm_up_stretch': case 'arm_circles': { const a = w * 2; arms(T, 80 + 70 * Math.sin(a), 8, 10, 80 - 70 * Math.sin(a), 8, 10); break; }
    case 'jumping_jack': { const u = .5 - .5 * Math.cos(w * 2); arms(T, 0, 10 + 150 * u, 10, 0, 10 + 150 * u, 10); T.lla = T.lra = 3 + 22 * u; T.y = .07 * u; break; }
    case 'warm_high_knees': case 'high_knees': { const l = Math.sin(w * 4); T.llf = 80 * Math.max(0, l); T.llk = 95 * Math.max(0, l) + 5; T.lrf = 80 * Math.max(0, -l); T.lrk = 95 * Math.max(0, -l) + 5; T.sp = 4; arms(T, -30 * l, 8, 90, 30 * l, 8, 90); T.y = .04 * Math.abs(l); break; }
    case 'lunge': { const d = .5 - .5 * Math.cos(w); T.llf = 60 * d; T.llk = 70 * d + 5; T.lrf = -35 * d; T.lrk = 25 * d + 5; T.sp = 4; arms(T, 0, 10, 14, 0, 10, 14); break; }
    case 'side_shuffle_warm': { const l = Math.sin(w * 3); T.lla = 20 + 14 * l; T.lra = 20 - 14 * l; T.llk = T.lrk = 25; T.sp = 10; arms(T, 10, 30, 90, 10, 30, 90); break; }
    case 'hamstring_stretch': { const d = kf(t, [0, 0, .25, 1, .85, 1, 1, 0]); T.sp = 70 * d; T.hp = 10 * d; T.llk = 3; T.lrf = 60 * d; T.lrk = 3; T.llf = -4; arms(T, 85 * d, 8, 6, 85 * d, 8, 6); break; }
  }
}

// ---- celebrations / disappointment -----------------------------------------------------------------------------------
function celebrate(T, name, t, time, ph) {
  const w = t * TAU, b = Math.abs(Math.sin(w * 2));
  switch (name) {
    case 'celebration': case 'celeb_scream': arms(T, 150, 28, 24, 150, 28, 24); T.hp = -22; T.sp = -8; T.llk = T.lrk = 14 + 20 * b; T.y = .05 + .12 * b; break;
    case 'knee_slide': case 'celeb_slide_both': { const d = kf(t, [0, 0, .25, 1, 1, 1]); T.llk = T.lrk = 3 + 140 * d; T.llf = T.lrf = 4 * d; T.sp = -22 * d; T.hp = -22 * d; arms(T, 20 * d, 16 + 62 * d, 10, 20 * d, 16 + 62 * d, 10); if (name === 'celeb_slide_both') arms(T, 10, 80, 10, 10, 80, 10); break; }
    case 'celeb_airplane': arms(T, 0, 88, 6, 0, 88, 6); T.sp = 14; T.rr = 14 * Math.sin(w); T.sr = 10 * Math.sin(w); T.llk = T.lrk = 20; T.llf = 20 * Math.sin(w * 2); T.lrf = -20 * Math.sin(w * 2); break;
    case 'celeb_arms_wide': arms(T, 15, 84, 8, 15, 84, 8); T.hp = -20; T.sp = -12; break;
    case 'celeb_backflip': { const s = clamp(t * 1.15, 0, 1); T.rp = -360 * sm(clamp((s - .15) / .65, 0, 1)); T.y = 1.1 * Math.sin(Math.PI * clamp((s - .08) / .78, 0, 1)); T.llk = T.lrk = 3 + 110 * Math.sin(Math.PI * clamp((s - .12) / .7, 0, 1)); T.llf = T.lrf = 60 * Math.sin(Math.PI * clamp((s - .12) / .7, 0, 1)); arms(T, 60, 20, 60, 60, 20, 60); break; }
    case 'celeb_chest_bump': { const j = Math.sin(Math.PI * clamp(t * 1.2, 0, 1)); T.y = .3 * j; T.sp = 8; T.llk = T.lrk = 3 + 40 * j; arms(T, 85, 28 - 14 * j, 90, 85, 28 - 14 * j, 90); break; }
    case 'celeb_dab': arms(T, 140, 36, 8, 55, 10, 130); T.hp = 34; T.hr = -22; T.sp = 8; break;
    case 'celeb_fist_pump': { const p = Math.sin(w * 3); arms(T, 8, 14, 20, 90 + 40 * p, 24, 95 - 30 * p); T.sp = -4; T.hp = -8; T.llk = T.lrk = 12 + 12 * b; break; }
    case 'celeb_flex': arms(T, 20, 86, 135, 20, 86, 135); T.sp = 6; T.hp = 6; T.llk = T.lrk = 12; T.lla = T.lra = 12; break;
    case 'celeb_hug': { const u = .5 - .5 * Math.cos(w); arms(T, 55, 40 - 25 * u, 40, 55, 40 - 25 * u, 40); T.sp = 6 + 6 * u; break; }
    case 'celeb_kiss_badge': arms(T, 0, 8, 14, 30, 4, 150); T.hp = 28; T.sp = 8; break;
    case 'celeb_kneel': { const d = kf(t, [0, 0, .3, 1, 1, 1]); T.llk = T.lrk = 3 + 135 * d; T.llf = T.lrf = 0; T.sp = -6 * d; T.hp = -16 * d; arms(T, 140 * d, 30, 12, 140 * d, 30, 12); break; }
    case 'celeb_listen': arms(T, 0, 8, 14, 60, 66, 145); T.hy = -18; T.hr = -10; T.sp = 4; break;
    case 'celeb_point_sky': arms(T, 0, 8, 14, 170, 10, 4); T.hp = -22; T.sp = -4; break;
    case 'celeb_robot': { const s = Math.floor(t * 8) % 2; arms(T, 90 * s, 20, 90, 90 * (1 - s), 20, 90); T.sp = 4; T.hy = 24 * (s - .5); T.llk = T.lrk = 12; break; }
    case 'celeb_shuffle': { const l = Math.sin(w * 4); T.llf = 22 * l; T.lrf = -22 * l; T.lla = 12 + 10 * l; T.lra = 12 - 10 * l; T.llk = T.lrk = 28; T.sp = 12; arms(T, 40 * l, 20, 80, -40 * l, 20, 80); T.y = .02; break; }
    case 'celeb_spin_jump': { const j = Math.sin(Math.PI * clamp(t * 1.1, 0, 1)); T.y = .5 * j; T.ry = -360 * sm(clamp(t * 1.1, 0, 1)); T.llk = T.lrk = 3 + 60 * j; T.llf = T.lrf = 30 * j; arms(T, 150, 30, 10, 150, 30, 10); break; }
    case 'celeb_clap': { const c = .5 + .5 * Math.sin(w * 4); arms(T, 70, 10 + 14 * c, 95, 70, 10 + 14 * c, 95); T.hp = -4; break; }
    case 'wave_fans': break;
  }
}
function disappoint(T, name, t, time) {
  const w = t * TAU;
  switch (name) {
    case 'dis_hands_head': arms(T, 150, 40, 150, 150, 40, 150); T.hp = 20; T.sp = 6; break;
    case 'dis_hands_knees': { const d = kf(t, [0, 0, .3, 1, 1, 1]); T.sp = 40 * d; T.hp = 22 * d; T.llk = T.lrk = 3 + 18 * d; arms(T, 38 * d, 8, 6, 38 * d, 8, 6); break; }
    case 'dis_shake_head': arms(T, 4, 38, 105, 4, 38, 105); T.hy = 34 * Math.sin(w * 3); T.hp = 18; T.sp = 8; break;
    case 'dis_squat': { const d = kf(t, [0, 0, .3, 1, 1, 1]); T.llk = T.lrk = 3 + 120 * d; T.llf = T.lrf = 70 * d; T.sp = 28 * d; T.hp = 24 * d; arms(T, 100 * d, 30, 150 * d + 14, 100 * d, 30, 150 * d + 14); break; }
    case 'dis_protest': arms(T, 50, 56, 95, 50, 56, 95); T.hy = 8 * Math.sin(w * 2); T.sp = 6; break;
    case 'dis_kick_ground': { const k = kf(t, [0, 0, .3, -30, .5, 38, 1, 0]); T.lrf = k; T.lrk = 20 + (k < 0 ? 40 : 0); T.sp = 14; T.hp = 28; arms(T, 4, 38, 105, 4, 38, 105); break; }
    case 'disappointment': T.sp = 12; T.hp = 28; arms(T, 4, 38, 105, 4, 38, 105); T.hy = 10 * Math.sin(w); break;
    case 'dis_lie_back': { const d = kf(t, [0, 0, .45, 1, 1, 1]); T.rp = -84 * d; T.llk = T.lrk = 3 + 50 * d; arms(T, 30 * d, 70 * d + 7, 20, 30 * d, 70 * d + 7, 20); T.hp = -8 * d; break; }
  }
}

// ---- goalkeeper -------------------------------------------------------------------------------------------------------
function dive(T, t, side, kind) { // side: +1 = wearer's left, -1 = right.  kind: 'mid' | 'high' | 'low' | 'tip'
  const d = kf(t, [0, 0, .32, 1, .8, 1, 1, .85]), hi = kind === 'high' ? 1 : 0, lo = kind === 'low' ? 1 : 0;
  T.rr = side * (82 - 10 * lo) * d; T.sr = side * 6 * d; T.y = (hi ? .62 : lo ? .08 : .38) * Math.sin(Math.PI * clamp(t * 1.15, 0, 1)) * (t < .8 ? 1 : .2);
  const up = side > 0 ? 'l' : 'r', dn = side > 0 ? 'r' : 'l';                          // arm on the diving side reaches, the other follows
  T['a' + up + 'f'] = 150 * d; T['a' + up + 'a'] = 20 + 20 * d; T['a' + up + 'e'] = 8; T['a' + dn + 'f'] = 140 * d; T['a' + dn + 'a'] = 24; T['a' + dn + 'e'] = 10;
  T.llf = 30 * d; T.lrf = -20 * d; T.llk = T.lrk = 3 + 40 * d; T.hp = -10 * d; T.hr = side * -10 * d;
  if (kind === 'tip') { T['a' + dn + 'f'] = 30 * d; T['a' + dn + 'a'] = 40; }
}
function keeper(T, name, t, c, time, ctx) {
  const w = t * TAU;
  switch (name) {
    case 'gk_idle': T.sp = 6; T.llk = T.lrk = 10; arms(T, 8, 22, 40, 8, 22, 40); break;
    case 'gk_ready': T.sp = 18; T.llk = T.lrk = 38; T.llf = 14; T.lrf = 10; T.lla = T.lra = 12; arms(T, 36, 46, 42, 36, 46, 42); T.hp = -12; T.y = 0; break;
    case 'gk_ready_wide': T.sp = 20; T.llk = T.lrk = 44; T.llf = T.lrf = 12; T.lla = T.lra = 26; arms(T, 30, 82, 24, 30, 82, 24); T.hp = -14; break;
    case 'gk_crouch': T.sp = 34; T.llk = T.lrk = 70; T.llf = T.lrf = 38; T.lla = T.lra = 18; arms(T, 50, 40, 30, 50, 40, 30); T.hp = -22; break;
    case 'gk_stretch': { const u = .5 - .5 * Math.cos(w); arms(T, 150 * u, 30, 10, 150 * u, 30, 10); T.sp = -6 * u; break; }
    case 'gk_clap': case 'gk_celebrate': if (name === 'gk_celebrate') { arms(T, 150, 28, 24, 150, 28, 24); T.hp = -20; T.y = .1 * Math.abs(Math.sin(w * 2)); } else { const c2 = .5 + .5 * Math.sin(w * 4); arms(T, 70, 10 + 14 * c2, 95, 70, 10 + 14 * c2, 95); } break;
    case 'gk_bounce': { const b = Math.abs(Math.sin(w * 2)); T.llk = T.lrk = 12 + 26 * b; T.sp = 12; T.y = .04 * b; arms(T, 30, 40, 60, 30, 40, 60); break; }
    case 'gk_organize': arms(T, 0, 8, 14, 110 + 10 * Math.sin(w * 2), 40, 20); T.hy = -20; T.sp = 6; break;
    case 'gk_pen_ready': T.sp = 12; T.llk = T.lrk = 30; arms(T, 20, 90, 20, 20, 90, 20); T.lla = T.lra = 16; break;
    case 'gk_side_move': strafe(T, t * TAU * 2, { low: 14 }, ctx); arms(T, 30, 58, 40, 30, 58, 40); break;
    case 'gk_back_step': case 'gk_back_fast': { const g = { amp: name === 'gk_back_fast' ? 30 : 18, knee: 32, base: 22, lean: 14, arm: 10, elb: 40, tw: 2, rev: 1, abd: 50 }; gait(T, t * TAU, g, ctx); break; }
    case 'gk_catch': case 'gk_catch_chest': { const d = kf(t, [0, 0, .3, 1, .7, 1, 1, 0]); T.sp = 18 * d; T.llk = T.lrk = 3 + 28 * d; arms(T, 70 * d, 18 + 14 * (1 - d), 40 + 50 * d, 70 * d, 18 + 14 * (1 - d), 40 + 50 * d); break; }
    case 'gk_catch_high': case 'gk_claim': { const j = Math.sin(Math.PI * clamp(t * 1.1, 0, 1)); T.y = .45 * j; T.sp = -8 * j; arms(T, 165 * j, 22, 8, 165 * j, 22, 8); T.lrk = 3 + 80 * j; T.lrf = 60 * j; T.llk = 3 + 20 * j; if (name === 'gk_claim') { T.llf = -10; } break; }
    case 'gk_catch_low': { const d = kf(t, [0, 0, .3, 1, .75, 1, 1, 0]); T.sp = 62 * d; T.hp = 10 * d; T.llk = T.lrk = 3 + 40 * d; T.llf = T.lrf = 30 * d; arms(T, 70 * d, 12, 6, 70 * d, 12, 6); break; }
    case 'gk_smother': { const d = kf(t, [0, 0, .35, 1, 1, 1]); T.rp = 78 * d; T.llf = T.lrf = -10 * d; T.llk = T.lrk = 10 + 30 * d; arms(T, 120 * d, 20, 70 * d, 120 * d, 20, 70 * d); T.hp = 20 * d; break; }
    case 'gk_punch': case 'gk_punch_two': { const j = Math.sin(Math.PI * clamp(t * 1.2, 0, 1)), p = kf(t, [0, 0, .35, 1, .6, 1, 1, 0]); T.y = .3 * j; T.sp = -10 * j; T.llk = T.lrk = 3 + 30 * j; arms(T, 130 * p, 20, 120 - 100 * p, name === 'gk_punch' ? 20 : 130 * p, 20, name === 'gk_punch' ? 14 : 120 - 100 * p); break; }
    case 'gk_tip_left': dive(T, t, 1, 'tip'); break; case 'gk_tip_right': dive(T, t, -1, 'tip'); break;
    case 'gk_dive_left': dive(T, t, 1, 'mid'); break; case 'gk_dive_right': dive(T, t, -1, 'mid'); break;
    case 'gk_dive_high_left': dive(T, t, 1, 'high'); break; case 'gk_dive_high_right': dive(T, t, -1, 'high'); break;
    case 'gk_dive_low_left': dive(T, t, 1, 'low'); break; case 'gk_dive_low_right': dive(T, t, -1, 'low'); break;
    case 'gk_jump_save': { const j = Math.sin(Math.PI * clamp(t * 1.05, 0, 1)); T.y = .55 * j; T.sp = -6 * j; T.rr = 14 * j; arms(T, 168 * j, 24, 6, 168 * j, 24, 6); T.llk = 3 + 70 * j; T.lrk = 3 + 20 * j; T.llf = 50 * j; break; }
    case 'gk_slide': { const d = kf(t, [0, 0, .3, 1, .8, 1, 1, .5]); T.rp = -64 * d; T.lrf = 70 * d; T.llf = 30 * d; T.llk = 90 * d + 3; arms(T, 130 * d, 30, 10, 130 * d, 30, 10); break; }
    case 'gk_fall_over': lying(T, t, 'fall'); break; case 'gk_get_up': case 'gk_get_up_right': lying(T, t, 'get_up'); break; case 'gk_get_up_front': lying(T, t, 'get_up_front'); break;
    case 'gk_throw': { const d = kf(t, [0, 0, .35, -1, c || .55, 1, 1, 0]); T.sp = d * 14; T.sy = -d * 24; T.hp = 4; arms(T, 8, 22, 40, 150 - 150 * clamp(d, -1, 1) + 20 * (d < 0 ? 1 : 0), 30, 150 - 100 * (d > 0 ? d : 0)); T.llf = 10 * d; break; }
    case 'gk_roll_throw': { const d = kf(t, [0, 0, .3, 1, c || .5, 1, 1, 0]); T.sp = 40 * d; T.llk = T.lrk = 3 + 60 * d; T.llf = 40 * d; T.lrf = -8 * d; arms(T, 8, 22, 40, -40 + 100 * kf(t, [0, 0, .3, 0, c || .5, 1, 1, .4]), 14, 20, 0); break; }
    case 'gk_disappoint': T.sp = 14; T.hp = 28; arms(T, 4, 38, 105, 4, 38, 105); break;
    default: T.sp = 6; T.llk = T.lrk = 10; arms(T, 8, 22, 40, 8, 22, 40);
  }
}

// ---- dispatcher -------------------------------------------------------------------------------------------------------
const GROUND_SKILL = new Set(['step_over', 'roulette', 'rainbow_flick', 'elastico', 'flip_flap', 'scissors', 'drag_back', 'cruyff_turn', 'la_croqueta', 'body_feint', 'sombrero_flick', 'nutmeg_poke', 'turn', 'sprint_turn', 'fake_pass', 'fake_shot', 'sole_trap']);
function skill(T, name, t, ctx) {
  const w = t * TAU, p = Math.sin(Math.PI * t);
  gait(T, w * 1.4, GAIT.jog_relaxed, ctx); T.y = 0; T.sp = 14; T.hp = 12;
  switch (name) {
    case 'step_over': T.lrf = 40 * Math.sin(Math.PI * clamp(t * 2, 0, 1)); T.lra = 3 + 40 * p; T.lrk = 40 * p; T.rr = -14 * p; break;
    case 'roulette': T.sp = 24; T.sy = 30 * Math.sin(w); T.llk = T.lrk = 40; T.llf = 20 * Math.sin(w); T.lrf = -20 * Math.sin(w); break;
    case 'rainbow_flick': T.lrf = kf(t, [0, 0, .3, -30, .6, 60, 1, 0]); T.lrk = kf(t, [0, 3, .3, 110, .6, 50, 1, 3]); T.y = .3 * p; T.sp = -4; break;
    case 'elastico': T.lrf = kf(t, [0, 0, .3, 40, .5, 40, 1, 0]); T.lra = kf(t, [0, 3, .3, 40, .55, -28, 1, 3]); T.sy = 16 * Math.sin(w); break;
    case 'flip_flap': T.lrf = kf(t, [0, 0, .3, 40, .5, 40, 1, 0]); T.lra = kf(t, [0, 3, .3, -26, .55, 40, 1, 3]); T.sy = -16 * Math.sin(w); break;
    case 'scissors': T.llf = 50 * Math.sin(w * 2); T.lrf = -50 * Math.sin(w * 2); T.llk = T.lrk = 50; T.sy = 20 * Math.sin(w * 2); break;
    case 'drag_back': T.ry = -90 * sm(t); T.lrf = 30 * p; T.lrk = 50 * p; T.sp = 10; break;
    case 'cruyff_turn': T.ry = -180 * sm(t); T.lrf = 40 * p; T.lrk = 60 * p; T.llk = 30; T.sp = 8; break;
    case 'la_croqueta': T.lrf = 40 * p; T.lra = -20 * p; T.llf = 40 * p; T.lla = -10 * p; T.sr = -14 * Math.sin(w); break;
    case 'body_feint': T.sr = 24 * Math.sin(w * 1.5); T.rr = -16 * Math.sin(w * 1.5); T.hr = -14 * Math.sin(w * 1.5); T.lla = 12 + 20 * Math.max(0, Math.sin(w)); T.llk = T.lrk = 36; break;
    case 'sombrero_flick': T.lrf = kf(t, [0, 0, .3, 50, .5, 20, 1, 0]); T.lrk = kf(t, [0, 3, .3, 90, 1, 3]); T.y = .5 * Math.sin(Math.PI * clamp(t * 1.2, 0, 1)); T.sp = -10 * p; arms(T, 30, 50, 40, 30, 50, 40); break;
    case 'nutmeg_poke': T.lrf = kf(t, [0, 0, .35, 70, .7, 40, 1, 0]); T.lrk = kf(t, [0, 3, .35, 8, 1, 3]); T.sp = 20 * p; break;
    case 'turn': T.ry = -60 * sm(t); T.lrf = 20 * p; T.lrk = 40 * p; T.sp = 10; break;
    case 'sprint_turn': gait(T, w * 2, GAIT.sprint, ctx); T.rr = 18 * p; T.sr = 14 * p; break;
    case 'fake_pass': kick(T, t * 1.5 > 1 ? 1 : t * 1.5, .5, KICKS.short_pass); T.lrf *= .6; break;
    case 'fake_shot': kick(T, clamp(t * 1.6, 0, 1), .5, { back: 55, fwd: 30 }); break;
    case 'sole_trap': T.lrf = kf(t, [0, 0, .35, 36, .7, 10, 1, 0]); T.lrk = kf(t, [0, 3, .35, 30, 1, 3]); T.lrt = 40 * p; T.sp = 10; break;
  }
}
function control(T, name, t, c, ctx) {
  const p = Math.sin(Math.PI * clamp(t, 0, 1));
  T.sp = 6; arms(T, 6, 36, 40, 6, 36, 40);
  switch (name) {
    case 'chest_control': T.sp = -16 * p; T.hp = 14 * p; arms(T, 20, 60 + 14 * p, 60, 20, 60 + 14 * p, 60); T.llk = T.lrk = 3 + 20 * p; break;
    case 'ball_control': T.lrf = 40 * p; T.lrk = 40 * p + 3; T.sp = 8; T.hp = 12; break;
    case 'first_touch': T.lrf = 28 * p; T.lrk = 28 * p + 3; T.sp = 12; T.hp = 12; break;
    case 'thigh_control': T.lrf = 84 * p; T.lrk = 84 * p + 3; T.sp = -6 * p; T.llk = 12; T.hp = 14; break;
    case 'interception': T.lrf = kf(t, [0, 0, .4, 70, 1, 0]); T.lra = 20 * p; T.sp = 14 * p; T.rr = -10 * p; break;
    case 'intercept_dive': { const d = kf(t, [0, 0, .4, 1, .85, 1, 1, .6]); T.rp = 74 * d; T.y = .15 * Math.sin(Math.PI * clamp(t * 1.2, 0, 1)); arms(T, 130 * d, 20, 10, 130 * d, 20, 10); T.llf = -12 * d; T.lrf = -6 * d; T.llk = T.lrk = 3 + 30 * d; break; }
    case 'block_shot': { const j = Math.sin(Math.PI * clamp(t * 1.1, 0, 1)); T.y = .12 * j; T.llk = T.lrk = 3 + 40 * j; T.llf = T.lrf = 20 * j; T.sp = 8; arms(T, 70 * j, 10, 120, 70 * j, 10, 120); break; }
    case 'lunge': T.lrf = 60; T.lrk = 70; T.llf = -35; T.llk = 25; T.sp = 8; break;
  }
}
function throwIn(T, t, c, far) {
  c = clamp(c || .55, .35, .7); const d = kf(t, [0, 0, c * .55, -1, c, 1, 1, 0]);
  T.sp = d * (far ? 22 : 16); T.hp = -d * 10; const a = d < 0 ? 170 + 20 * -d : 170 - 120 * d;
  arms(T, a, 24, 90 - 70 * clamp(d, 0, 1) + 30 * clamp(-d, 0, 1), a, 24, 90 - 70 * clamp(d, 0, 1) + 30 * clamp(-d, 0, 1));
  T.llk = T.lrk = 3 + 10 * Math.abs(d); T.llf = 8 * Math.max(0, d); T.lrf = -8 * Math.max(0, d);
}

// Fills T for the given animation. ctx: { m: meta, time, sp: speed, lat: lateral sign, foot: 'L'|'R' }
export function poseFor(T, name, t, ctx) {
  resetPose(T); const m = ctx.m || {}, c = m.contact, time = ctx.time || 0, w = t * TAU;
  setSmooth(!LEGACY_RE.test(name));
  if (V8[name]) return poseV8(T, name, t, ctx);
  let mir = false;
  const G = GAIT[name];
  if (G) { gait(T, w, G, ctx); if (name === 'accel') T.sp = 26 * (1 - t) + 10; }
  else if (KICKS[name]) { kick(T, t, c, KICKS[name]); mir = ctx.foot === 'L'; }
  else if (name === 'backheel_pass' || name === 'rabona' || name === 'heel_flick' || name === 'flick_up') { kickSpecial(T, t, c, name); mir = ctx.foot === 'L'; }
  else if (name === 'bicycle_kick' || name === 'scissor_kick') {
    const j = Math.sin(Math.PI * clamp(t * 1.05, 0, 1)), d = kf(t, [0, 0, .5, 1, .85, 1, 1, 1]); T.y = .55 * j; T.rp = -(name === 'bicycle_kick' ? 92 : 70) * d; T.rr = name === 'scissor_kick' ? 24 * d : 0;
    T.lrf = kf(t, [0, 0, .3, -10, c || .55, 110, 1, 70]); T.lrk = kf(t, [0, 3, .3, 90, c || .55, 15, 1, 40]); T.llf = kf(t, [0, 0, .3, 70, c || .55, -10, 1, 20]); T.llk = kf(t, [0, 3, .3, 70, 1, 40]);
    arms(T, 30 * d, 60, 40, 30 * d, 60, 40); T.hp = -14 * d; mir = ctx.foot === 'L';
  }
  else if (name === 'header' || name === 'header_down' || name === 'header_flick' || name === 'clearance_header') header(T, t, c, { jump: name === 'header_down' ? .22 : .38 });
  else if (name === 'diving_header') header(T, t, c, { dive: 76, jump: 0 });
  else if (/^(standing_tackle|tackle_block|tackle_hook|tackle_poke|sliding_tackle|slide_block|shoulder_challenge|tackle_recover)$/.test(name)) { tackle(T, t, c, name); mir = ctx.foot === 'L' && name !== 'sliding_tackle' && name !== 'slide_block'; }
  else if (name === 'jump' || name === 'jump_contest' || name === 'wall_jump' || name === 'chest_jump' || name === 'landing') jump(T, t, name === 'landing' ? { h: .02, tuck: 40, lean: 12 } : name === 'jump_contest' ? { h: .5, tuck: 50, lean: -6, arm: 60 } : name === 'chest_jump' ? { h: .45, tuck: 40, lean: -14, arm: 30 } : { h: .42, tuck: 50 });
  else if (name === 'fall' || name === 'fall_forward' || name === 'get_up' || name === 'get_up_front') lying(T, t, name);
  else if (name === 'slip') { const d = kf(t, [0, 0, .45, 1, 1, 1]); T.rp = -30 * d; T.lrf = 50 * d; T.llf = 20 * d; T.lrk = 20; arms(T, 70 * d, 60, 30, 70 * d, 60, 30); T.y = .15 * Math.sin(Math.PI * t); }
  else if (name === 'trip_stumble') { const d = Math.sin(Math.PI * t); T.sp = 38 * d; T.lrf = -45 * d; T.lrk = 40 * d + 3; T.llf = 40 * d; arms(T, 100 * d, 40, 30, 100 * d, 40, 30); T.y = .05 * d; }
  else if (name === 'injured_lying') { T.rp = -84; T.llk = 70; T.lrk = 30; T.lrf = 20; arms(T, 130, 20, 70 + 10 * Math.sin(w * 2), 40, 40, 20); T.hp = -12; T.rr = 6 * Math.sin(w * 2); }
  else if (name === 'cramp') { const d = Math.sin(Math.PI * clamp(t * 1.1, 0, 1)); T.sp = 36 * d; T.lrf = -50 * d; T.lrk = 90 * d + 3; T.llk = 12 * d + 3; arms(T, 60 * d, 14, 20, 60 * d, 14, 20); T.y = 0; T.hp = 12 * d; }
  else if (name === 'pain_hop') { const h = Math.abs(Math.sin(w * 3)); T.sp = 24; T.lrf = -30; T.lrk = 100; T.y = .05 * h; arms(T, 70, 24, 40, 40, 30, 70); T.hp = 20; }
  else if (name === 'throw_in') throwIn(T, t, c, false); else if (name === 'throw_in_long') throwIn(T, t, c, true);
  else if (/^(sidestep|strafe_run|defend_shuffle|jockey)$/.test(name)) strafe(T, w * (name === 'strafe_run' ? 1.5 : 1.2), { low: name === 'jockey' || name === 'defend_shuffle' ? 18 : 0, hop: name === 'strafe_run' ? .04 : 0 }, ctx);
  else if (GROUND_SKILL.has(name)) { skill(T, name, t, ctx); mir = ctx.foot === 'L' && name !== 'drag_back' && name !== 'cruyff_turn' && name !== 'turn'; }
  else if (/^(chest_control|ball_control|first_touch|thigh_control|interception|intercept_dive|block_shot|lunge)$/.test(name)) { control(T, name, t, c, ctx); mir = ctx.foot === 'L'; }
  else if (name.startsWith('gk_')) { if (GAIT[name]) gait(T, w, GAIT[name], ctx); else if (KICKS[name]) { kick(T, t, c, KICKS[name]); mir = ctx.foot === 'L'; } else keeper(T, name, t, c, time, ctx); }
  else if (name.startsWith('celeb') || name === 'knee_slide') celebrate(T, name, t, time, ctx);
  else if (name.startsWith('dis')) disappoint(T, name, t, time);
  else idle(T, name, t, time);
  if (mir) mirror(T);
  return T;
}
