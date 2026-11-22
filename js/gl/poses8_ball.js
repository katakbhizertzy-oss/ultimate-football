// v8: shooting, passing, heading, clearing and ball-control animations (43 new).
import { def, kick2, set, add, over, run, arc, ease, clamp, lerp, ks, TAU, V8, WIN } from './poses8_core.js';
import { POSE_KEYS, resetPose, arms } from './pmath.js';
const scratch = {};
// kick with an optional run-up: the base is a jog cycle that blends into the kick pose before the back swing
function kickRun(T, t, c, o, r) {
  run(T, r.g || 'jog_relaxed', t, r.cyc || 2, {});
  const K = resetPose(scratch); kick2(K, t, c, o);
  const w = ease(t, 0, Math.max(.1, c * (r.up || .55)));
  for (const k of POSE_KEYS) T[k] = lerp(T[k], K[k], w);
}
const K = (name, d, c, o, cat = 'shot', ex = {}, run0 = null, post = null) =>
  def(name, Object.assign({ d, c, pri: 8, foot: true, cat }, ex), (T, t, x, m) => { if (run0) kickRun(T, t, m.c, o, run0); else kick2(T, t, m.c, o); if (post) post(T, t, m); });

// ---- shots (ground) ----------------------------------------------------------------------------------------------------
K('shot_laces_drive', .5, .44, { b: 60, f: 54, kb: 84, kh: 54, ft: -44, ln: 12, lb: -10, out: 50, fz: 0.38 });
K('shot_placed_inside', .42, .42, { b: 22, f: 42, kb: 56, kh: 42, ft: -8, sw: 10, ln: 6, out: 30, fz: 0.34, head: 24 });
K('shot_trivela', .5, .44, { b: 44, f: 44, kb: 74, kh: 34, ft: -26, sw: 32, ln: 6, out: 40, roll: -4, fz: 0.3 });
K('shot_curler_far', .52, .46, { b: 46, f: 32, kb: 76, kh: 28, ft: -20, sw: -26, ln: 5, lean: 5, roll: 6, fz: 0.34 });
K('shot_dipping_long', .62, .48, { b: 62, f: 40, kb: 92, kh: 28, ft: -40, ln: -4, lb: -16, out: 56, fz: 0.3, pa: 3 });
K('shot_snap_quick', .3, .38, { b: 14, f: 44, kb: 30, kh: 34, ft: -30, ln: 10, tw: .6, out: 26, fz: 0.26, fol: 1 });
K('shot_stretch_poke', .38, .36, { b: 6, f: 28, kb: 20, kh: 14, ft: -40, ln: 22, lb: 6, out: 56, pk: 34, pf: 18, fz: 0.38, roll: 10, head: 30 });
K('shot_off_balance', .5, .42, { b: 36, f: 46, kb: 64, kh: 30, ft: -30, ln: -10, lean: -14, roll: -12, out: 68, hop: .14, fz: 0.18, tw: 1.3 });
K('shot_run_through', .62, .5, { b: 52, f: 38, kb: 80, kh: 26, ft: -36, ln: 14, lb: -6, out: 46, fz: 0.3, hop: .08 }, 'shot', {}, { g: 'run', cyc: 2.2, up: .5 });
K('shot_long_rocket', .7, .52, { b: 70, f: 54, kb: 98, kh: 60, ft: -46, ln: 10, lb: -14, out: 62, fz: 0.46, hop: .1, fol: 1.35 }, 'shot', {}, { g: 'jog', cyc: 1.6, up: .5 });
K('shot_chip_scoop', .5, .44, { b: 18, f: 44, kb: 56, kh: 46, ft: -4, ln: 6, lb: -2, out: 30, head: 26, sw: 6, fz: 0.34 });
K('shot_panenka', 1.0, .62, { b: 14, f: 44, kb: 40, kh: 48, ft: -4, ln: 4, lb: 2, out: 24, head: 28, fz: 0.34, fol: .9 }, 'shot', {}, { g: 'jog_relaxed', cyc: 2.4, up: .7 });
// ---- shots (aerial) ----------------------------------------------------------------------------------------------------
K('shot_volley_laces', .6, .46, { b: 30, f: 78, kb: 60, kh: 20, ft: -44, ln: -8, lb: -10, out: 60, roll: 14, sw: 30, jump: .1, air: 1, fz: .2, tw: 1.2 });
K('shot_volley_sidefoot', .52, .44, { b: 20, f: 68, kb: 46, kh: 30, ft: -14, sw: 20, ln: 2, roll: 8, out: 48, fz: .2 });
K('shot_jump_volley', .7, .5, { b: 26, f: 84, kb: 62, kh: 24, ft: -44, ln: -18, lb: -14, out: 64, roll: 22, jump: .38, air: 1, sw: 34, fz: .12 });
K('shot_half_volley_snap', .4, .4, { b: 22, f: 62, kb: 46, kh: 30, ft: -36, ln: 10, out: 40, fz: .26, tw: .8 });
def('shot_scorpion', { d: .95, c: .5, pri: 9, foot: true, cat: 'shot', lying: true, getup: 'get_up_front' }, (T, t, x, m) => {
  const j = arc(t, .08, .86);
  set(T, t, { rp: [0, 0, .3, 40, .5, 70, .85, 75, 1, 60], sp: [0, 0, .5, 10, 1, 0], hp: [0, 0, .5, -30, 1, -10], y: [0, 0, .3, .5, .5, .62, .85, .2, 1, 0] });
  set(T, t, { lrf: [0, 0, .25, -40, .5, -95, .75, -80, 1, -30], lrk: [0, 3, .25, 60, .5, 118, .75, 100, 1, 50], lrt: [0, 0, .5, -30, 1, 0], llf: [0, 0, .3, 30, .5, 10, 1, 40], llk: [0, 3, .4, 60, 1, 40] });
  set(T, t, { alf: [0, 0, .4, 120, .7, 110, 1, 100], arf: [0, 0, .4, 120, .7, 110, 1, 100], ala: [0, 7, .5, 24, 1, 24], ara: [0, 7, .5, 24, 1, 24], ale: [0, 14, 1, 14], are: [0, 14, 1, 14] });
});
// ---- passes ------------------------------------------------------------------------------------------------------------
K('pass_no_look', .38, .4, { b: 20, f: 44, kb: 48, kh: 38, ft: -14, ln: 4, out: 24, fz: 0.26, tw: .7 }, 'pass', {}, null, (T, t) => { T.hy = ks(t, [0, 0, .25, -52, .75, -52, 1, 0]); T.hp = ks(t, [0, 0, .3, -6, 1, 0]); });
K('pass_trivela', .46, .42, { b: 34, f: 40, kb: 66, kh: 36, ft: -22, sw: 30, ln: 4, out: 34, fz: 0.38 }, 'pass');
K('pass_whipped_cross', .56, .46, { b: 50, f: 36, kb: 80, kh: 24, ft: -34, sw: -12, ln: 2, lb: -12, out: 50, roll: 6, fz: 0.3 }, 'pass');
K('pass_driven_cross', .5, .44, { b: 44, f: 40, kb: 70, kh: 28, ft: -40, ln: 12, out: 44, fz: 0.3 }, 'pass');
K('pass_lofted_through', .48, .43, { b: 34, f: 42, kb: 66, kh: 38, ft: -14, ln: -2, lb: -10, out: 36, fz: 0.3 }, 'pass');
K('pass_switch_long', .66, .5, { b: 66, f: 50, kb: 90, kh: 54, ft: -38, ln: 6, lb: -16, out: 58, fz: 0.42, fol: 1.4 }, 'pass');
K('pass_first_time_inside', .3, .36, { b: 8, f: 36, kb: 24, kh: 32, ft: -6, sw: 14, out: 26, fz: 0.34, fol: 1 }, 'pass');
K('pass_outside_chip', .44, .42, { b: 20, f: 46, kb: 44, kh: 50, ft: -10, sw: 20, out: 30, head: 22, fz: 0.38 }, 'pass');
def('pass_sole_roll', { d: .4, c: .4, pri: 7, foot: true, cat: 'pass' }, (T, t, x, m) => {
  const c = m.c; set(T, t, { lrf: [0, 0, c, 40, .7, 18, 1, 0], lrk: [0, 3, c, 42, 1, 3], lrt: [0, 0, c, 30, 1, 0], lra: [0, 3, c, 8, 1, 3], sp: [0, 0, c, 14, 1, 0], hp: [0, 0, c, 22, 1, 0], llk: [0, 3, c, 24, 1, 3], fz: [0, 0, c, .22, 1, 0] });
  arms(T, 12, 34, 30, 8, 40, 30);
});
def('pass_flick_on', { d: .42, c: .42, pri: 7, foot: true, cat: 'pass' }, (T, t, x, m) => {
  const c = m.c; set(T, t, { lrf: [0, 0, c, -42, .75, -12, 1, 0], lrk: [0, 3, c * .6, 40, c, 74, 1, 3], lrt: [0, 0, c, -10, 1, 0], sp: [0, 0, c, 12, 1, 0], hp: [0, 0, c, 14, 1, 0], llk: [0, 3, c, 26, 1, 3], fz: [0, 0, c, -.1, 1, 0] });
  arms(T, 8, 34, 30, 8, 34, 30);
});
// ---- clearances --------------------------------------------------------------------------------------------------------
K('clear_hoof', .6, .48, { b: 74, f: 56, kb: 100, kh: 62, ft: -48, ln: 8, lb: -18, out: 66, fz: 0.46, fol: 1.4 }, 'clear');
K('clear_scramble', .5, .4, { b: 30, f: 48, kb: 50, kh: 32, ft: -32, ln: -4, lean: -10, roll: -10, out: 70, hop: .12, tw: 1.4, fz: 0.18 }, 'clear');
K('clear_toe_hack', .4, .38, { b: 12, f: 48, kb: 24, kh: 42, ft: -44, ln: 18, out: 50, fz: 0.34 }, 'clear');
// ---- headers -----------------------------------------------------------------------------------------------------------
function head2(T, t, c, o) {
  c = clamp(c || .5, .3, .7); const tb = c * .6, j = o.jump == null ? .4 : o.jump, ja = Math.sin(Math.PI * clamp((t - (o.j0 == null ? .04 : o.j0)) / (o.jw || .86), 0, 1));
  T.y = j * ja; T.sp = ks(t, [0, 0, tb, o.back == null ? -24 : o.back, c, o.fwd == null ? 18 : o.fwd, 1, 0]); T.hp = ks(t, [0, 0, tb, -(o.neck || 18), c, o.nod == null ? 24 : o.nod, 1, 0]);
  T.llf = ks(t, [0, 0, tb, -18, 1, 0]); T.lrf = ks(t, [0, 0, tb, 8, 1, 0]); T.llk = T.lrk = 3 + (o.tuck == null ? 46 : o.tuck) * ja;
  arms(T, 10, 45 + (o.arms || 0), 40, 10, 45 + (o.arms || 0), 40);
  if (o.hy) T.hy = ks(t, [0, 0, tb, 0, c, o.hy, 1, 0]); if (o.twist) { T.sy = ks(t, [0, 0, tb, -o.twist, c, o.twist, 1, 0]); T.ry = -T.sy * .5; }
  if (o.rp) T.rp = ks(t, [0, 0, tb, 0, c, o.rp, .9, o.rp, 1, 0]); if (o.fz) T.fz = ks(t, [0, 0, c, o.fz, 1, 0]);
}
const H = (name, d, c, o, pri = 8) => def(name, { d, c, pri, cat: 'header' }, (T, t, x, m) => head2(T, t, m.c, o));
H('header_power_jump', .7, .5, { jump: .52, back: -30, fwd: 24, neck: 24, nod: 30, tuck: 60, arms: 20 });
H('header_glance', .5, .48, { jump: .3, back: -8, fwd: 8, hy: 38, twist: 14, nod: 8 });
H('header_back_flick', .55, .5, { jump: .36, back: -16, fwd: -22, nod: -16, neck: 0, rp: -8 });
H('header_drop_cushion', .55, .5, { jump: .24, back: -12, fwd: 8, nod: 10, neck: 8, tuck: 30 });
H('header_tap_in', .5, .46, { jump: 0, back: 20, fwd: 42, nod: 32, neck: 4, tuck: 50, rp: 14, fz: .24 });
H('header_clear_big', .65, .52, { jump: .46, back: -34, fwd: 20, neck: 28, nod: 26, tuck: 52, arms: 30 });
// ---- ball control / first touch ----------------------------------------------------------------------------------------
const C = (name, d, fn, ex = {}) => def(name, Object.assign({ d, pri: 6, foot: true, cat: 'control' }, ex), fn);
C('control_cushion_instep', .5, (T, t) => { set(T, t, { lrf: [0, 0, .3, 48, .6, 30, 1, 0], lrk: [0, 3, .3, 44, .6, 30, 1, 3], lrt: [0, 0, .3, -24, 1, 0], sp: [0, 0, .3, 10, 1, 0], hp: [0, 0, .3, 22, 1, 0], llk: [0, 3, .3, 20, 1, 3] }); arms(T, 8, 40, 36, 8, 40, 36); });
C('control_inside_foot', .45, (T, t) => { set(T, t, { lrf: [0, 0, .3, 24, .6, 8, 1, 0], lra: [0, 3, .3, 40, .6, 14, 1, 3], lrk: [0, 3, .3, 28, 1, 3], sp: [0, 0, .3, 8, 1, 0], hp: [0, 0, .3, 20, 1, 0], llk: [0, 3, .3, 18, 1, 3] }); arms(T, 8, 44, 36, 8, 44, 36); });
C('control_chest_roll', .55, (T, t) => { const p = arc(t, 0, .8); set(T, t, { sp: [0, 0, .25, -22, .6, 26, 1, 0], hp: [0, 0, .25, -14, .6, 26, 1, 0], llk: [0, 3, .3, 22, .6, 34, 1, 3], lrk: [0, 3, .3, 22, .6, 34, 1, 3] }); arms(T, 16, 64 + 14 * p, 50, 16, 64 + 14 * p, 50); });
C('control_sole_stop', .4, (T, t) => { set(T, t, { lrf: [0, 0, .35, 38, .7, 16, 1, 0], lrk: [0, 3, .35, 30, 1, 3], lrt: [0, 0, .35, 34, 1, 0], sp: [0, 0, .35, 12, 1, 0], hp: [0, 0, .35, 20, 1, 0], llk: [0, 3, .35, 26, 1, 3] }); arms(T, 10, 50, 40, 10, 50, 40); });
C('control_outside_trap', .45, (T, t) => { set(T, t, { lrf: [0, 0, .3, 30, .6, 10, 1, 0], lra: [0, 3, .3, -22, .6, -6, 1, 3], lrk: [0, 3, .3, 32, 1, 3], lrt: [0, 0, .3, -10, 1, 0], sp: [0, 0, .3, 10, 1, 0], hp: [0, 0, .3, 20, 1, 0], llk: [0, 3, .3, 22, 1, 3] }); arms(T, 8, 40, 36, 8, 40, 36); });
C('control_thigh_cushion', .5, (T, t) => { set(T, t, { lrf: [0, 0, .3, 86, .55, 62, 1, 0], lrk: [0, 3, .3, 92, .55, 70, 1, 3], sp: [0, 0, .3, -8, 1, 0], hp: [0, 0, .3, 18, 1, 0], llk: [0, 3, .3, 14, 1, 3] }); arms(T, 18, 50, 50, 18, 50, 50); });
C('control_head_cushion', .55, (T, t) => { const j = arc(t, .05, .6); T.y = .18 * j; set(T, t, { sp: [0, 0, .3, -14, .6, 14, 1, 0], hp: [0, 0, .3, -22, .55, 22, 1, 0], llk: [0, 3, .6, 36, 1, 3], lrk: [0, 3, .6, 36, 1, 3] }); arms(T, 14, 44, 40, 14, 44, 40); }, { foot: false });
C('control_turn_on_ball', .6, (T, t) => { run(T, 'jog_relaxed', t, 1, {}); over(T, t, WIN, { ry: [0, 0, .25, -10, .8, -150, 1, -170], lrf: [0, 0, .3, 34, .6, 8, 1, 0], lrk: [0, 3, .3, 34, 1, 3], sp: [0, 0, .3, 16, 1, 8], hp: [0, 0, .3, 24, 1, 14], sy: [0, 0, .4, 12, 1, 0] }); }, { pri: 7 });
C('control_volley_kill', .5, (T, t) => { const j = arc(t, .1, .8); T.y = .06 * j; set(T, t, { lrf: [0, 0, .3, 68, .6, 24, 1, 0], lrk: [0, 3, .3, 66, .6, 30, 1, 3], lrt: [0, 0, .3, -28, 1, 0], sp: [0, 0, .3, -6, 1, 0], hp: [0, 0, .3, 22, 1, 0], llk: [0, 3, .3, 24, 1, 3], rr: [0, 0, .3, 8, 1, 0] }); arms(T, 14, 62, 40, 14, 62, 40); });
C('control_heel_trap', .5, (T, t) => { set(T, t, { lrf: [0, 0, .35, -30, .7, -8, 1, 0], lrk: [0, 3, .35, 52, 1, 3], lrt: [0, 0, .35, 20, 1, 0], sp: [0, 0, .35, 14, 1, 0], hp: [0, 0, .35, 18, 1, 0], hy: [0, 0, .35, -24, 1, 0], llk: [0, 3, .35, 24, 1, 3] }); arms(T, 10, 44, 36, 10, 44, 36); });
