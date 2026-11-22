// v8: locomotion (17), goalkeeper (11), celebrations (20), idle gestures (13) and reactions (10).
import { def, kick2, set, add, over, run, arc, ease, bump, clamp, lerp, ks, TAU, WIN, GAIT, gait, V8 } from './poses8_core.js';
import { arms } from './pmath.js';
const sin = Math.sin, cos = Math.cos, PI = Math.PI;

// ---- locomotion ---------------------------------------------------------------------------------------------------------
const L = (name, d, g, stride, pri, post) => def(name, { d, loop: true, pri, stride, cat: 'move' }, (T, t, x) => { gait(T, t * TAU, GAIT[g], x); if (post) post(T, t, x); });
L('run_power', .46, 'run_power', 52, 3);
L('run_light_feet', .42, 'run_light', 50, 3);
L('run_crouch_low', .5, 'run_low', 40, 3);
L('run_recover', .56, 'run_recover', 44, 3);
L('jog_glance', .6, 'jog_glance', 40, 2, (T, t) => { T.hy = 38 * sin(t * TAU * .5) * Math.abs(sin(t * TAU * .5)); });
L('walk_hands_hips', 1.0, 'walk_hips', 32, 1, T => { arms(T, 4, 40, 105, 4, 40, 105); });
L('walk_proud', 1.0, 'walk_proud', 36, 1, (T, t) => { T.sp = -2; T.hp = -8 + 2 * sin(t * TAU * 2); });
L('walk_cool_down', 1.2, 'walk_cool', 28, 1, (T, t) => { T.hp = 12 + 3 * sin(t * TAU * 2); arms(T, 6, 8, 12, 6, 8, 12); });
def('sprint_explosive_start', { d: .46, pri: 5, cat: 'move' }, (T, t, x) => {
  run(T, 'sprint', t, 1.5, x); const q = 1 - ease(t, .1, .9);
  T.sp += 24 * q; T.hp -= 10 * q; T.llk += 40 * q; T.lrk += 40 * q; T.llf *= .6 + .4 * (1 - q); T.lrf *= .6 + .4 * (1 - q); T.alf *= .8; T.arf *= .8; T.sy *= 1 + .5 * q; T.fz = -.1 * q;
});
def('sprint_stop_skid', { d: .52, pri: 5, cat: 'move' }, (T, t, x) => {
  const d = ks(t, [0, 0, .2, 1, .7, .8, 1, 0]);
  set(T, t, { sp: [0, 16, .2, -12, .7, 2, 1, 0], rp: [0, 0, .2, -8, .6, -4, 1, 0], hp: [0, 0, .25, -8, 1, 0], llf: [0, 20, .2, 34, .7, 10, 1, 0], lrf: [0, -20, .2, 8, .7, 0, 1, 0], llk: [0, 40, .2, 36, .7, 30, 1, 3], lrk: [0, 40, .2, 60, .7, 36, 1, 3], llt: [0, 0, .2, 16, 1, 0], lrt: [0, -20, .2, -6, 1, 0] });
  arms(T, 22 * d, 34 + 40 * d, 40, 22 * d, 34 + 40 * d, 40); T.fz = .14 * d; T.rr = 4 * sin(t * PI);
});
const cut = s => (T, t, x) => {                              // s = +1 cut to the wearer's left, -1 to the right
  run(T, 'run', t, 1.3, x); const w = arc(t, .05, .95), c = ks(t, [0, 0, .4, 1, 1, 0]);
  T.rr += 14 * s * c; T.sr += 12 * s * c; T.ry += 18 * s * ks(t, [0, 0, .45, 0, 1, 1]) * .6; T.sp += 8 * c; T.hr -= 8 * s * c; T.lla += (s > 0 ? 6 : 20) * c; T.lra += (s > 0 ? 20 : 6) * c;
  T.ala += 14 * w; T.ara += 14 * w;
};
def('cut_left', { d: .4, pri: 5, cat: 'move' }, cut(1)); def('cut_right', { d: .4, pri: 5, cat: 'move' }, cut(-1));
def('turn_180_run', { d: .52, pri: 5, cat: 'move' }, (T, t, x) => {
  run(T, 'jog', t, 1.4, x); over(T, t, [0, 0, .12, 1, .8, 1, 1, 0], { ry: [0, 0, .25, -10, .75, -170, 1, -180], llk: [0, 3, .3, 40, .75, 36, 1, 3], lrk: [0, 3, .3, 40, .75, 36, 1, 3], sp: [0, 9, .4, 18, 1, 9], rr: [0, 0, .4, 10, 1, 0], ala: [0, 7, .4, 36, .8, 36, 1, 7], ara: [0, 7, .4, 36, .8, 36, 1, 7] });
});
def('jump_hurdle', { d: .56, pri: 6, cat: 'move' }, (T, t, x) => {
  run(T, 'run', t, 1, x); const j = arc(t, .08, .92); T.y += .46 * j; over(T, t, WIN, { llf: [0, 0, .3, 70, .7, 20, 1, 0], llk: [0, 3, .3, 40, .5, 20, 1, 3], lrf: [0, 0, .3, -30, .55, 20, .7, 40, 1, 0], lrk: [0, 3, .3, 100, .7, 60, 1, 3], sp: [0, 9, .35, 22, 1, 9], ala: [0, 7, .35, 56, .8, 56, 1, 7], ara: [0, 7, .35, 56, .8, 56, 1, 7] });
});
def('side_hop', { d: .42, pri: 6, cat: 'move' }, (T, t, x) => {
  const j = arc(t, .05, .9), d = x.lat >= 0 ? 1 : -1; T.y = .2 * j; T.llk = T.lrk = 3 + 56 * j; T.llf = T.lrf = 22 * j; T.lla = 3 + 16 * j * (d > 0 ? 1 : .3); T.lra = 3 + 16 * j * (d > 0 ? .3 : 1);
  T.rr = 8 * d * j; T.sr = -6 * d * j; T.sp = 12 * j; T.hp = -6 * j; arms(T, 18 * j, 40 + 20 * j, 50, 18 * j, 40 + 20 * j, 50);
});
def('brace_contact', { d: .46, pri: 6, cat: 'move' }, (T, t, x) => {
  const b = arc(t, 0, 1); set(T, t, { sp: [0, 0, .3, 22, .7, 20, 1, 0], sr: [0, 0, .3, -10, .7, -10, 1, 0], llk: [0, 3, .3, 44, .7, 40, 1, 3], lrk: [0, 3, .3, 44, .7, 40, 1, 3], lla: [0, 3, .3, 26, 1, 3], lra: [0, 3, .3, 26, 1, 3], hp: [0, 0, .3, -10, 1, 0], ry: [0, 0, .3, -14, .7, -14, 1, 0] });
  arms(T, 40 * b, 40 + 20 * b, 100, 20 * b, 20 + 20 * b, 70);
});
def('stumble_recover', { d: .72, pri: 8, cat: 'move' }, (T, t, x) => {
  run(T, 'run_tired', t, 1, x); const d = ks(t, [0, 0, .3, 1, .7, .5, 1, 0]);
  T.sp += 36 * d; T.lrf = -44 * d + T.lrf * (1 - d); T.lrk = 56 * d + T.lrk * (1 - d); T.hp -= 12 * d; T.arf = 110 * d + T.arf * (1 - d); T.alf = 100 * d + T.alf * (1 - d); T.ala = 30 + 40 * d; T.ara = 30 + 40 * d; T.fz = .1 * d;
});

// ---- goalkeeper ---------------------------------------------------------------------------------------------------------
const GK = (name, d, ex, fn) => def(name, Object.assign({ d, pri: 8, cat: 'gk', gk: true }, ex), fn);
const oneHand = side => (T, t) => {
  const d = ks(t, [0, 0, .3, 1, .8, 1, 1, .85]), up = side > 0 ? 'l' : 'r', dn = side > 0 ? 'r' : 'l';
  T.rr = side * 74 * d; T.sr = side * 8 * d; T.y = .46 * sin(PI * clamp(t * 1.15, 0, 1)) * (t < .8 ? 1 : .2);
  T['a' + up + 'f'] = 168 * d; T['a' + up + 'a'] = 14 + 10 * d; T['a' + up + 'e'] = 4; T['a' + dn + 'f'] = 40 * d; T['a' + dn + 'a'] = 50 * d + 7; T['a' + dn + 'e'] = 40;
  T.llf = 36 * d; T.lrf = -26 * d; T.llk = T.lrk = 3 + 46 * d; T.hp = -8 * d; T.hr = -side * 12 * d;
};
GK('gk_save_one_hand_left', .78, { pri: 9, lying: true }, oneHand(1)); GK('gk_save_one_hand_right', .78, { pri: 9, lying: true }, oneHand(-1));
GK('gk_starfish', .8, { pri: 9, lying: true, getup: 'gk_get_up_front' }, (T, t) => {
  const d = ks(t, [0, 0, .25, 1, .75, 1, 1, .2]); T.fz = .3 * d; T.sp = 22 * d; T.y = .1 * arc(t, 0, .7);
  T.llk = T.lrk = 3 + 50 * d; T.lla = T.lra = 3 + 40 * d; T.llf = 24 * d; T.lrf = 12 * d; T.hp = -16 * d; arms(T, 140 * d, 70 * d + 7, 10, 140 * d, 70 * d + 7, 10);
});
GK('gk_foot_save', .62, { pri: 9, foot: true, lying: true, getup: 'gk_get_up' }, (T, t) => {
  const d = ks(t, [0, 0, .3, 1, .7, 1, 1, .4]), s = arc(t, .15, .6); T.rp = -30 * d; T.y = .14 * s; T.lrf = 84 * d; T.lra = 3 + 26 * d; T.lrk = 3 + 12 * d; T.lrt = -10 * d;
  T.llf = -10 * d; T.llk = 3 + 60 * d; T.sp = 14 * d; arms(T, 40 * d, 60 * d + 7, 30, 40 * d, 60 * d + 7, 30);
});
def('gk_rush_out', { d: .4, loop: true, pri: 4, stride: 66, cat: 'gk', gk: true }, (T, t, x) => { gait(T, t * TAU, GAIT.gk_sprint, x); T.ala = T.ara = 40; T.alf *= .5; T.arf *= .5; T.lla += 10; T.lra += 10; T.hp = -14; });
GK('gk_throw_overarm', .62, { pri: 7, c: .52, foot: true }, (T, t, x, m) => {
  const c = m.c, d = ks(t, [0, 0, .3, -1, c, 1, 1, 0]); T.sp = 16 * d; T.sy = -26 * d; T.ry = 8 * d; T.llf = 18 * d; T.lrf = -12 * d; T.llk = 3 + 14 * Math.abs(d); T.hp = -4;
  T.arf = ks(t, [0, 0, .3, 160, c, 120, 1, 0]) * (d < 0 ? 1 : 1) - 0; T.ara = 30; T.are = ks(t, [0, 14, .3, 110, c, 6, 1, 14]); T.alf = ks(t, [0, 0, .3, 70, c, 20, 1, 0]); T.ala = 38; T.ale = 40;
});
GK('gk_punt_volley', .6, { pri: 7, c: .48, foot: true }, (T, t, x, m) => { kick2(T, t, m.c, { b: 40, f: 86, kb: 60, kh: 14, ft: -48, ln: 2, lb: -10, out: 56, fz: .3, fol: 1.4 }); arms(T, ks(t, [0, 40, .3, 90, m.c, 20, 1, 0]), 40, 30, 20, 40, 30); });
GK('gk_cross_claim_jump', .86, { pri: 8, foot: true }, (T, t) => {
  const j = arc(t, .05, .92); T.y = .55 * j; T.sp = -10 * j; arms(T, 170 * j, 20, 6, 170 * j, 20, 6); T.lrf = 84 * j; T.lrk = 3 + 100 * j; T.llk = 3 + 18 * j; T.llf = -6 * j; T.hp = -12 * j;
});
def('gk_stand_tall', { d: 2.4, loop: true, pri: 1, cat: 'gk', gk: true }, (T, t) => { const b = sin(t * TAU); T.sp = -2 + b; T.hp = -8; T.llk = T.lrk = 6; T.lla = T.lra = 10; arms(T, 18, 36, 70, 18, 36, 70); T.y = 0; });
GK('gk_roll_recover', .8, { pri: 9 }, (T, t) => {
  const d = ks(t, [0, 1, .35, .7, .7, .1, 1, 0]); T.rr = 84 * d; T.rp = 0; T.llk = 3 + 90 * ks(t, [0, 40, .4, 100, 1, 3]) / 100; T.lrk = 3 + 70 * (1 - ease(t, .5, 1)); T.llf = 40 * arc(t, .1, .9); T.sp = 30 * arc(t, .2, .9);
  arms(T, -20 * d, 40 + 40 * d, 20, 30 * d, 50, 20);
});
GK('gk_pass_sidefoot', .42, { pri: 7, c: .4, foot: true }, (T, t, x, m) => kick2(T, t, m.c, { b: 20, f: 42, kb: 50, kh: 38, ft: -10, sw: 10, out: 36, fz: .22 }));

// ---- celebrations -------------------------------------------------------------------------------------------------------
const CE = (name, d, loop, fn, ex = {}) => def(name, Object.assign({ d, loop, pri: 10, cat: 'celeb' }, ex), fn);
CE('celeb_siu', 1.5, false, (T, t) => {
  const j = arc(t, .08, .46), s = ease(t, .12, .46), h = ease(t, .5, .62);
  T.y = .62 * j; T.ry = -180 * s; T.sp = ks(t, [0, 0, .12, -10, .45, -14, .6, -6, 1, -6]); T.hp = -18 * h;
  T.llk = T.lrk = 3 + 70 * j + 12 * h; T.llf = T.lrf = 30 * j; T.lla = T.lra = 3 + 22 * h + 6 * (1 - h);
  arms(T, 100 * j * (1 - h), 14 + 40 * j, 20, 100 * j * (1 - h), 14 + 40 * j, 20); T.ala += 22 * h; T.ara += 22 * h; T.alf = ks(t, [0, 0, .3, 70, .6, 0, 1, 0]); T.arf = T.alf; T.ale = T.are = 10;
}, { next: 'celeb_arms_wide' });
CE('celeb_knee_pump', 1.0, true, (T, t) => { const l = sin(t * TAU * 2); T.llf = 70 * Math.max(0, l); T.llk = 3 + 90 * Math.max(0, l); T.lrf = 70 * Math.max(0, -l); T.lrk = 3 + 90 * Math.max(0, -l); T.y = .08 * Math.abs(l); T.sp = -6; arms(T, 130 * Math.max(0, -l) - 20, 24, 90, 130 * Math.max(0, l) - 20, 24, 90); T.hp = -14; });
CE('celeb_cartwheel', 1.2, false, (T, t) => {
  const r = ease(t, .15, .8), j = arc(t, .15, .8); T.rr = -360 * r; T.y = .32 * j; arms(T, 10, 80 + 70 * j, 8, 10, 80 + 70 * j, 8); T.lla = T.lra = 3 + 60 * j; T.llf = T.lrf = 0; T.llk = T.lrk = 3; T.sp = 0; T.hp = -8 * j; T.sr = 0;
}, { next: 'celeb_fist_pump' });
CE('celeb_front_flip', 1.3, false, (T, t) => {
  const r = ease(t, .15, .75), j = arc(t, .08, .82); T.rp = 360 * r; T.y = 1.0 * j; T.llk = T.lrk = 3 + 120 * arc(t, .15, .75); T.llf = T.lrf = 70 * arc(t, .15, .75); arms(T, 50 * arc(t, .1, .8), 24, 60, 50 * arc(t, .1, .8), 24, 60); T.sp = 20 * arc(t, .1, .8);
}, { next: 'celeb_arms_wide' });
CE('celeb_moonwalk', 1.0, true, (T, t) => { gait(T, t * TAU, { amp: 14, knee: 8, base: 3, lean: -4, arm: 0, elb: 0, tw: 0, rev: 1, abd: 8 }, {}); T.llt = -26 * Math.max(0, sin(t * TAU)); T.lrt = -26 * Math.max(0, -sin(t * TAU)); arms(T, 0, 8, 14, 150, 20, 6); T.hp = -4; T.sp = -4; T.rr = 0; });
CE('celeb_swim', 1.2, true, (T, t) => { const a = t * TAU; T.sp = 26; T.hp = -18; T.llk = T.lrk = 22; arms(T, 120 + 70 * sin(a), 14, 6, 120 - 70 * sin(a), 14, 6); T.y = 0; T.llf = 10 * sin(a * 2); T.lrf = -10 * sin(a * 2); });
CE('celeb_rock_baby', 1.6, true, (T, t) => { const s = sin(t * TAU); T.sr = 8 * s; T.rr = 5 * s; T.sp = 10; T.hp = 16; T.llk = T.lrk = 10; arms(T, 70 + 6 * s, 14, 120, 40 + 6 * s, 30, 130); T.hr = -6 * s; });
CE('celeb_sway_dance', 1.2, true, (T, t) => { const s = sin(t * TAU), c = cos(t * TAU); T.ry = 14 * s; T.rr = 8 * s; T.sr = -6 * s; T.llk = T.lrk = 18 + 8 * Math.abs(s); T.y = .02 * Math.abs(c); T.sp = 6; arms(T, 110 + 40 * s, 40, 40, 110 - 40 * s, 40, 40); T.lla = 12 + 10 * s; T.lra = 12 - 10 * s; });
CE('celeb_pray', 1.8, true, (T, t) => { const d = ks(t, [0, .75, .12, 1, 1, 1]); T.llk = T.lrk = 3 + 128 * d; T.llf = T.lrf = 4 * d; T.sp = 8 * d; T.hp = 30 * d; arms(T, 70 * d, 18, 120 * d + 14, 70 * d, 18, 120 * d + 14); T.hy = 0; });
CE('celeb_tear_shirt', 1.4, false, (T, t) => { const d = ks(t, [0, 0, .25, 1, .75, 1, 1, 0]), p = sin(t * TAU * 3) * d; T.sp = 8 * d; T.hp = -10 * d; T.llk = T.lrk = 12; arms(T, 70 * d, 30 + 20 * d, 100 - 40 * Math.abs(p), 70 * d, 30 + 20 * d, 100 - 40 * Math.abs(p)); T.ry = 6 * p; }, { next: 'celeb_scream' });
CE('celeb_heart_hands', 1.4, true, (T, t) => { const b = sin(t * TAU * 2) * .5 + .5; arms(T, 150, 36 - 10 * b, 70, 150, 36 - 10 * b, 70); T.hp = -8; T.sp = -4; T.llk = T.lrk = 8 + 6 * b; T.hr = 6 * sin(t * TAU); });
CE('celeb_zip_lips', 1.4, false, (T, t) => { const d = ks(t, [0, 0, .25, 1, .8, 1, 1, 0]); arms(T, 0, 8, 14, 112 * d, 20, 118 * d + 14 * (1 - d)); T.hp = 4 * d; T.hy = 10 * sin(t * TAU * 2) * d; T.sp = 2; }, { next: 'celeb_flex' });
CE('celeb_binoculars', 1.8, true, (T, t) => { arms(T, 100, 14, 130, 100, 14, 130); T.hy = 40 * sin(t * TAU); T.hp = -4; T.sp = 4; T.llk = T.lrk = 8; });
CE('celeb_archer', 1.3, false, (T, t) => {
  const d = ks(t, [0, 0, .3, 1, .7, 1, .78, 0, 1, 0]); T.ry = -50 * d; T.sy = 20 * d; T.llk = T.lrk = 12 + 10 * d; T.lla = T.lra = 3 + 22 * d;
  arms(T, 95 * d, 70 * d + 7, 6, 90 * d, 20, 130 * d + 14 * (1 - d)); T.hy = 50 * d; T.sp = 4;
}, { next: 'celeb_flex' });
CE('celeb_run_arms_up', .4, true, (T, t, x) => { gait(T, t * TAU, GAIT.sprint, x); arms(T, 150, 30, 8, 150, 30, 8); T.hp = -22; T.sp -= 10; }, { stride: 62, pri: 10 });
CE('celeb_cup_ears', 1.4, true, (T, t) => { const s = sin(t * TAU * 2); arms(T, 90, 50, 130, 90, 50, 130); T.hp = -18; T.sp = -12; T.hy = 6 * s; T.llk = T.lrk = 14; T.lla = T.lra = 12; });
CE('celeb_t_pose', 1.6, true, (T, t) => { T.sp = -6; T.hp = -12; arms(T, 0, 88, 4, 0, 88, 4); T.llk = T.lrk = 4; T.y = .01 * sin(t * TAU * 2); });
CE('celeb_bow_fans', 1.8, false, (T, t) => { const b = ks(t, [0, 0, .3, 1, .55, 1, .8, 0, 1, 0]), u = ease(t, .7, .9); T.sp = 62 * b; T.hp = 12 * b; T.llk = T.lrk = 8 * b + 3; arms(T, 10 * b + 150 * u, 12, 10, 10 * b + 150 * u, 12, 10); T.y = 0; }, { next: 'celeb_arms_wide' });
CE('celeb_group_jump', .7, true, (T, t) => { const j = Math.abs(sin(t * TAU * .5 * 2)); T.y = .26 * j; T.llk = T.lrk = 3 + 40 * j; T.llf = T.lrf = 14 * j; arms(T, 140 * j + 30, 30, 20, 140 * j + 30, 30, 20); T.hp = -14 * j; });
CE('celeb_spin_arms', 1.2, false, (T, t) => { const s = ease(t, .05, .9); T.ry = -720 * s; arms(T, 10, 86, 6, 10, 86, 6); T.llk = T.lrk = 12; T.y = .06 * arc(t, .05, .9); T.hp = -12; }, { next: 'celeb_fist_pump' });

// ---- idle gestures ------------------------------------------------------------------------------------------------------
const ID = (name, d, loop, fn, ex = {}) => def(name, Object.assign({ d, loop, pri: loop ? 0 : 1, cat: 'idle' }, ex), (T, t, x) => { const br = sin((x.time || 0) * 2.2); T.sp = 1.5 + br * .8; T.hp = -1; T.llk = T.lrk = 5; T.llf = -2; T.lrf = 2; fn(T, t, x); });
ID('idle_juggle_head', 1.8, true, (T, t) => { const b = Math.abs(sin(t * TAU * 2)); T.llk = T.lrk = 8 + 22 * b; T.y = .03 * b; T.hp = -10 + 18 * b; T.sp = 4; arms(T, 20, 44, 50, 20, 44, 50); });
ID('idle_neck_roll', 2.4, true, (T, t) => { const a = t * TAU; T.hy = 28 * sin(a); T.hp = 14 * cos(a); T.hr = -10 * sin(a); });
ID('idle_shake_arms', 1.2, true, (T, t) => { const s = sin(t * TAU * 4); arms(T, 30 * s, 12, 20, -30 * s, 12, 20); T.llk = T.lrk = 8; T.y = .01 * Math.abs(s); });
ID('idle_pull_shorts', 1.6, false, (T, t) => { const d = ks(t, [0, 0, .25, 1, .75, 1, 1, 0]); T.sp = 14 * d; T.hp = 12 * d; arms(T, 42 * d, 18, 60 * d + 14, 42 * d, 18, 60 * d + 14); T.llk = T.lrk = 5 + 8 * d; });
ID('idle_look_sky', 2.2, false, (T, t) => { const d = ks(t, [0, 0, .25, 1, .8, 1, 1, 0]); T.hp = -30 * d; T.sp = -6 * d; arms(T, 4, 38, 105, 4, 38, 105); arms(T, 4 * d, 8 + 30 * d, 14 + 91 * d, 4 * d, 8 + 30 * d, 14 + 91 * d); });
ID('idle_hands_on_knees', 2.2, true, (T, t) => { const b = sin(t * TAU); T.sp = 42 + 2 * b; T.hp = 18; T.llk = T.lrk = 28; T.llf = T.lrf = 20; arms(T, 52, 12, 10, 52, 12, 10); });
ID('idle_ankle_roll', 2.0, false, (T, t) => { const d = ks(t, [0, 0, .2, 1, .8, 1, 1, 0]); T.lrf = 30 * d; T.lrk = 3 + 50 * d; T.lrt = 20 * Math.sin(t * TAU * 3) * d - 10 * d; T.llk = 8 * d + 5; arms(T, 10 * d, 30 + 20 * d, 20, 10 * d, 30 + 20 * d, 20); T.hp = 8 * d; });
ID('idle_chat_gesture', 2.4, true, (T, t) => { const a = t * TAU; arms(T, 50 + 20 * sin(a * 2), 20, 90 + 20 * sin(a * 3), 40 + 22 * cos(a * 2), 28, 80 + 16 * sin(a * 2)); T.hy = 10 * sin(a); T.hp = 4 + 4 * sin(a * 2); });
ID('idle_point_mate', 1.4, false, (T, t) => { const d = ks(t, [0, 0, .25, 1, .8, 1, 1, 0]); arms(T, 0, 8, 14, 100 * d, 12 + 14 * d, 6 * d + 14); T.hy = -20 * d; T.sy = -10 * d; });
ID('idle_encourage_clap', 1.0, true, (T, t) => { const c = .5 + .5 * sin(t * TAU * 3); arms(T, 130, 8 + 12 * c, 40, 130, 8 + 12 * c, 40); T.hp = -8; T.llk = T.lrk = 8; });
ID('idle_stand_tall', 3.0, true, (T, t) => { const b = sin(t * TAU); T.sp = -4 + 2 * b; T.hp = -8; arms(T, 6, 18 + 6 * b, 12, 6, 18 + 6 * b, 12); T.llk = T.lrk = 3; });
ID('idle_wipe_brow', 1.6, false, (T, t) => { const d = ks(t, [0, 0, .25, 1, .75, 1, 1, 0]); arms(T, 0, 8, 14, 140 * d, 20, 150 * d + 14 * (1 - d)); T.hp = 14 * d; T.sp = 6 * d; T.hy = 8 * sin(t * TAU * 3) * d; });
ID('idle_kick_turf', 1.4, false, (T, t) => { const k = ks(t, [0, 0, .3, -26, .5, 34, .8, 0, 1, 0]); T.lrf = k; T.lrk = 3 + (k < 0 ? 46 : 12); T.sp = 10; T.hp = 22; arms(T, 6, 36, 40, 6, 36, 40); T.llk = 10; });

// ---- reactions ----------------------------------------------------------------------------------------------------------
const RE = (name, d, pri, fn, ex = {}) => def(name, Object.assign({ d, pri, cat: 'react' }, ex), fn);
RE('react_duck_ball', .5, 8, (T, t) => { const d = ks(t, [0, 0, .25, 1, .6, 1, 1, 0]); T.sp = 46 * d; T.hp = 24 * d; T.llk = T.lrk = 3 + 62 * d; T.llf = T.lrf = 34 * d; arms(T, 130 * d, 30, 120 * d + 14, 130 * d, 30, 120 * d + 14); });
RE('react_flinch', .4, 7, (T, t) => { const d = ks(t, [0, 0, .2, 1, .6, .8, 1, 0]); T.sp = 12 * d; T.hy = 40 * d; T.hr = 10 * d; T.sr = -8 * d; T.llk = T.lrk = 3 + 22 * d; arms(T, 90 * d, 40, 100 * d + 14, 80 * d, 50, 110 * d + 14); });
RE('react_near_miss', 1.0, 6, (T, t) => { const d = ks(t, [0, 0, .2, 1, .75, 1, 1, 0]), s = sin(t * TAU * 2); T.sp = 6 * d; T.hp = 16 * d; arms(T, 140 * d, 24, 140 * d, 100 * d, 40, 80 * d + 14); T.hy = 14 * s * d; });
RE('react_wave_off', 1.0, 6, (T, t) => { const d = ks(t, [0, 0, .2, 1, .8, 1, 1, 0]), s = sin(t * TAU * 3); arms(T, 0, 8, 14, 20 * d, 70 * d + 7, 14 + 40 * d); T.ara = 40 + 40 * d + 16 * s * d; T.hy = -14 * d; T.sp = 4 * d; });
RE('react_pat_back', 1.0, 5, (T, t) => { const d = ks(t, [0, 0, .2, 1, .8, 1, 1, 0]), s = sin(t * TAU * 3); arms(T, 0, 8, 14, 60 * d + 14 * s * d, 28 * d + 7, 30 * d + 14); T.hy = -16 * d; T.sy = -12 * d; });
RE('react_fist_clench', .9, 6, (T, t) => { const d = ks(t, [0, 0, .2, 1, .7, 1, 1, 0]); arms(T, 70 * d, 24, 130 * d, 0, 8, 14); T.sp = 8 * d; T.hp = 8 * d; T.llk = T.lrk = 3 + 14 * d; T.hy = 0; });
RE('react_bounce_off', .6, 8, (T, t) => { const d = ks(t, [0, 0, .25, 1, .7, .3, 1, 0]); T.ry = -26 * d; T.sy = 20 * d; T.sp = -8 * d; T.rr = 8 * d; T.lrf = -26 * d; T.lrk = 3 + 30 * d; T.llk = 3 + 20 * d; T.fz = -.16 * d; arms(T, 40 * d, 70 * d + 7, 40, 90 * d, 50 * d + 7, 50); });
RE('react_trip_catch', .7, 8, (T, t) => { const d = ks(t, [0, 0, .3, 1, .7, .5, 1, 0]); T.sp = 48 * d; T.hp = -16 * d; T.lrf = -50 * d; T.lrk = 3 + 60 * d; T.llk = 3 + 38 * d; T.llf = 30 * d; arms(T, 110 * d, 24, 10, 70 * d, 40, 20); T.fz = .14 * d; });
RE('react_stop_hands_out', .5, 6, (T, t) => { const d = ks(t, [0, 0, .25, 1, .7, 1, 1, 0]); T.sp = -6 * d; T.llk = T.lrk = 3 + 20 * d; T.llf = 18 * d; T.lrf = -6 * d; arms(T, 90 * d, 30 + 14 * d, 20, 90 * d, 30 + 14 * d, 20); });
RE('react_look_up_ball', .8, 5, (T, t) => { const d = ks(t, [0, 0, .25, 1, .75, 1, 1, 0]); T.hp = -34 * d; T.sp = -6 * d; arms(T, 0, 8, 14, 130 * d, 20, 120 * d + 14 * (1 - d)); T.hy = 8 * sin(t * TAU) * d; });
