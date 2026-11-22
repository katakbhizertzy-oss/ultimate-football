import { SpriteAnimator, drawFrame } from './SpriteAnimator.js';
import { DirectionController } from './DirectionController.js';
const FADE = .09, DFADE = .07;
const STICKY_SET = new Set(['celebration', 'celeb_arms_wide', 'disappointment', 'warm_up', 'warm_up_stretch', 'substitution', 'injured_lying', 'gk_celebrate', 'gk_disappoint',
  'wave_fans', 'applaud', 'bow', 'salute', 'jumping_jack', 'warm_high_knees', 'lunge', 'arm_circles', 'side_shuffle_warm', 'hamstring_stretch', 'argue', 'clap_sarcastic', 'appeal_arms_up', 'appeal_handball', 'wall_stand', 'free_kick_stand', 'gk_clap', 'gk_pen_ready']);
const isSticky = n => STICKY_SET.has(n) || n.startsWith('celeb_') || n.startsWith('dis_');
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const pick = a => a[Math.random() * a.length | 0];
const IDLE_ANY = ['idle_neck_roll', 'idle_shake_arms', 'idle_pull_shorts', 'idle_look_sky', 'idle_hands_on_knees', 'idle_ankle_roll', 'idle_stand_tall', 'idle_wipe_brow', 'idle_kick_turf', 'idle_hands_hips', 'idle_look_around', 'idle_stretch_arms', 'idle_bounce', 'idle_shake_legs', 'idle_arms_crossed', 'idle_adjust_socks', 'idle_tie_boot'];
const GK_IDLE = ['gk_stand_tall', 'gk_stand_tall', 'gk_stretch', 'gk_clap', 'gk_bounce', 'gk_organize'];
const RUN_VAR = ['run', 'run', 'run_head_up', 'run_arms_wide', 'run_power', 'run_light_feet', 'run_crouch_low'];
const JOG_VAR = ['jog', 'jog', 'jog', 'jog_glance'];
const WALK_VAR = ['walk', 'walk', 'walk_proud', 'walk_hands_hips', 'walk_cool_down'];
const DRIB_VAR = ['dribble', 'dribble_outside', 'dribble_head_up', 'dribble_zigzag', 'dribble_both_feet', 'dribble_knee_lift', 'dribble_wide_arms', 'dribble_instep_carry', 'dribble_rhythm_bounce', 'dribble_toe_push', 'dribble_stepover_run', 'dribble_stutter'];
const DRIB_FAST = ['dribble_sprint', 'dribble_burst', 'dribble_head_down_fast', 'dribble_open_stride'];
const DRIB_PRESS = ['dribble_zigzag', 'dribble_hard_cut', 'dribble_slalom', 'dribble_tight_turns', 'dribble_shoulder_sway'];
const DRIB_SLOW = ['close_dribble', 'sole_roll', 'dribble_close_control', 'dribble_side_roll', 'dribble_cool_walk'];
const DRIB_SHIELD = ['shield_ball', 'dribble_back', 'dribble_shield_arm'];
// One per player. The game only writes `p.event` (an animation name) and movement; this class decides what plays.
// v5 fixes: the facing used for drawing follows the movement heading unless the player is deliberately strafing at low speed
// (pressing, keeper), so a controlled player can no longer walk "backwards" with a stale facing, or sprint sideways.
export class AnimationStateMachine {
  constructor(mgr, p) {
    this.m = mgr; this.p = p; this.an = new SpriteAnimator(); this.dirc = new DirectionController();
    this.name = p.role === 'GK' ? 'gk_idle' : 'idle'; this.dir = 0; this.lockDir = -1; this.prev = null; this.fade = 0;
    this.hold = 0; this.idleT = 0; this.lastSp = 0; this.cd = 0; this.strafe = false; this.idleVar = null; this.idleUntil = 0; this.nextIdle = 2 + Math.random() * 4;
    this.pickVars(); this.varT = 0; this.pDir = -1; this.bd = 12; this.bl = 0; this.ba = 7; this.dFade = 0; this.last = null;
    this.an.play(mgr.meta(this.name), Math.random());
    mgr.get(this.name, p.color);
  }
  pickVars() { this.runVar = pick(RUN_VAR); this.dribVar = pick(DRIB_VAR); this.walkVar = pick(WALK_VAR); this.jogVar = pick(JOG_VAR); this.dFast = pick(DRIB_FAST); this.dPress = pick(DRIB_PRESS); this.dSlow = pick(DRIB_SLOW); this.dShield = pick(DRIB_SHIELD); }
  get state() { return this.name.replace('gk_', '').toUpperCase(); }
  get busy() { const c = this.m.meta(this.name); return this.hold > 0 || (!c.loop && !this.an.done) || isSticky(this.name); }
  play(name, phase) {
    const m = this.m.meta(name); if (!m) return false;
    const old = this.m.meta(this.name);
    if (old && this.name !== name) { this.prev = { name: this.name, frame: this.an.frame, dir: this.dir }; this.fade = FADE; }
    const keep = old && old.loop && m.loop && old.stride && m.stride;           // keep leg phase across walk/jog/run/sprint
    this.an.play(m, phase !== undefined ? phase : keep ? this.an.phase : 0);
    this.name = name; this.hold = 0; this.lockDir = m.loop ? -1 : this.dir;
    this.m.get(name, this.p.color);
    return true;
  }
  request(name) {
    const p = this.p;
    if (name === 'reset') { this.hold = 0; this.idleVar = null; this.play(p.role === 'GK' ? 'gk_idle' : 'idle'); this.fade = 0; return; }
    const m = this.m.meta(name); if (!m) return;
    if (this.busy) {
      const c = this.m.meta(this.name);
      if (m.priority < c.priority || (m.priority === c.priority && !isSticky(name))) return;     // can't interrupt something more important
    }
    if (!m.loop) { this.dir = this.dirc.set(p.face !== undefined ? p.face : p.dir); }            // one-shots start facing exactly where the game says
    this.idleVar = null;
    this.play(name);
  }
  update(dt, game) {
    const p = this.p, sp = Math.hypot(p.vx, p.vy);
    this.cd -= dt; this.varT += dt;
    if (this.varT > 4) { this.varT = 0; this.pickVars(); }
    // ---- facing: strafe (look at ball/opponent) only at low speed, with hysteresis; otherwise face the way we move
    const gk = p.role === 'GK', lim = gk ? 78 : 96;
    if (this.strafe && sp > lim + 14) this.strafe = false;
    if (!this.strafe && sp < lim) this.strafe = true;
    const useFace = p.face !== undefined && this.strafe;
    let newDir = this.dir;
    if (this.lockDir >= 0) newDir = this.lockDir;
    else { newDir = this.dirc.update(useFace ? p.face : p.dir); if (newDir !== this.dir) { const df = Math.abs(((newDir - this.dir + 12) % 8) - 4); if (df >= 3) { this.pDir = this.dir; this.dFade = DFADE; } } }
    this.dir = newDir;
    if (this.fade > 0) this.fade -= dt;
    if (this.dFade > 0) this.dFade -= dt;
    if (p.event) { const e = p.event; p.event = null; this.request(e); }
    const m = this.m.meta(this.name);
    let rate = 1;
    if (m.stride) rate = Math.min(1.9, Math.max(.35, sp / m.stride * m.duration));   // feet advance with the ground instead of sliding
    this.an.update(dt, rate);
    p.touch = 0;
    { const bm = m.ball || { d: 12, l: 0, a: 7 }, k = Math.min(1, dt * 8); this.bd += (bm.d - this.bd) * k; this.bl += (bm.l - this.bl) * k; this.ba += (bm.a - this.ba) * k; p.bd = this.bd; p.bl = this.bl; p.ba = this.ba; }
    if (m.touches && game.ball.owner === p) {
      const ph = this.an.phase;
      for (const t of m.touches) { const d = (ph - t + 1) % 1; if (d < .17) { p.touch = Math.sin(Math.PI * d / .17); break; } }
    }
    if (this.hold > 0) { this.hold -= dt; if (this.hold <= 0) this.afterLying(); return; }
    if (!m.loop) { if (!this.an.done) return; if (m.endsLying) { this.hold = .12; return; } if (m.next) { this.play(m.next); return; } }
    else if (isSticky(this.name) && !(this.idleVar === this.name && sp > 8)) return;   // v8: an idle gesture that is sticky no longer traps a player who starts to run
    this.choose(sp, game, dt, useFace);
  }
  afterLying() {
    const n = this.name, mm = this.m.meta(n);
    if (mm && mm.getup && this.m.meta(mm.getup)) this.play(mm.getup);
    else if (n.startsWith('gk_dive') || n.startsWith('gk_tip') || n.startsWith('gk_save_one_hand')) this.play(Math.random() < .25 ? 'gk_roll_recover' : n.endsWith('right') ? 'gk_get_up_right' : 'gk_get_up');
    else if (n === 'fall_forward') this.play('get_up_front');
    else this.play(this.p.role === 'GK' ? 'gk_get_up' : 'get_up');
  }
  idleChoice(game, gk) {
    const p = this.p, b = game.ball, d = Math.hypot(b.x - p.x, b.y - p.y), teamHas = b.owner && b.owner.side === p.side;
    if (gk) return pick(GK_IDLE);
    if (p.stamina < 35) return 'idle_breathe_tired';
    const pool = [...IDLE_ANY];
    if (d > 320) pool.push('idle_juggle_head', 'idle_chat_gesture', 'keepy_uppy', 'idle_wave', 'warm_high_knees', 'idle_look_around');
    if (teamHas && b.owner !== p && d < 380) pool.push('idle_call_ball', 'idle_call_ball', 'idle_clap', 'idle_point_mate', 'idle_encourage_clap');
    if (b.owner && !teamHas && d < 260) pool.push('idle_ready_press', 'idle_ready_press', 'idle_bounce', 'idle_neck_roll', 'idle_shake_arms');
    return pick(pool);
  }
  choose(sp, game, dt, useFace) {
    const p = this.p, gk = p.role === 'GK', ball = game.ball, own = ball.owner === p;
    const ref = useFace ? p.face : p.dir;
    const mv = Math.atan2(p.vy, p.vx);
    const rel = sp > 8 ? Math.abs(wrap(mv - ref)) : 0;
    const tired = !gk && p.stamina < 32;
    let n;
    if (sp < 8) {
      this.idleT += dt;
      if (gk) {
        const near = Math.hypot(ball.x - p.x, ball.y - p.y), foe = ball.owner && ball.owner.side !== p.side;
        if (this.idleVar && this.idleT < this.idleUntil && near > 400) n = this.idleVar;
        else {
          this.idleVar = null; n = foe && near < 240 ? (this.idleT % 2 < 1 ? 'gk_ready_wide' : 'gk_crouch') : near < 380 ? 'gk_ready' : 'gk_idle';
          if (near > 420 && this.idleT > this.nextIdle) { this.idleVar = this.idleChoice(game, true); this.idleUntil = this.idleT + 2.5 + Math.random() * 2; this.nextIdle = this.idleUntil + 3 + Math.random() * 5; n = this.idleVar; }
        }
      } else {
        const cur = this.m.meta(this.name);
        if (this.idleVar && (this.idleT < this.idleUntil || (cur && !cur.loop && !this.an.done))) n = this.idleVar;
        else {
          this.idleVar = null; n = 'idle';
          if (p.stamina < 30 && this.idleT > .6) n = 'idle_breathe_tired';
          else if (this.idleT > this.nextIdle) { this.idleVar = this.idleChoice(game, false); const mm = this.m.meta(this.idleVar); this.idleUntil = this.idleT + (mm && !mm.loop ? mm.duration : 2 + Math.random() * 3.5); this.nextIdle = this.idleUntil + 2.5 + Math.random() * 5; n = this.idleVar; }
        }
        if (n === 'idle' && this.lastSp > 95 && this.cd <= 0 && this.name !== 'idle') { this.cd = .8; this.play(this.lastSp > 135 && this.m.meta('sprint_stop_skid') ? 'sprint_stop_skid' : 'decel'); this.lastSp = 0; return; }
      }
    } else {
      this.idleT = 0; this.idleVar = null; this.nextIdle = Math.min(this.nextIdle, 3 + Math.random() * 4);
      const lowSp = sp < (gk ? 78 : 112);
      if (useFace && lowSp && rel > 2.3) n = gk ? (sp > 45 ? 'gk_back_fast' : 'gk_back_step') : p.press ? 'backpedal_jockey' : sp > 62 ? 'backpedal_fast' : 'backward';
      else if (useFace && lowSp && rel > .95 && !gk && this.cd <= 0 && Math.random() < dt * .5) { this.cd = 1.2; this.play('side_hop'); return; }
      else if (useFace && lowSp && rel > .95) n = gk ? 'gk_side_move' : p.press ? 'defend_shuffle' : sp > 66 ? 'strafe_run' : 'sidestep';
      else if (gk) n = sp < 55 ? 'gk_walk' : sp < 112 ? 'gk_run' : (ball.owner && ball.owner.side !== p.side && Math.hypot(ball.x - p.x, ball.y - p.y) < 280 ? 'gk_rush_out' : 'gk_sprint');
      else if (own) n = sp > 135 ? this.dFast : sp > 85 ? (p.pressured ? this.dPress : this.dribVar) : sp > 35 ? (p.shield ? this.dShield : this.dSlow) : 'close_dribble';
      else if (p.returning && sp < 82) n = tired ? 'walk_tired' : sp < 45 ? (p.n % 3 ? 'walk_relaxed' : 'walk_back') : 'jog_relaxed';
      else if (sp < 45) n = tired ? 'walk_tired' : this.walkVar;
      else if (sp < 80) n = tired ? 'jog_tired' : this.jogVar;
      else if (sp < 125) n = tired ? 'run_tired' : p.stamina < 58 && this.runVar === 'run' ? 'run_recover' : this.runVar;
      else n = tired ? 'sprint_tired' : sp > 148 ? 'sprint_lean' : 'sprint';
      if (!gk && this.cd <= 0 && (n === 'run' || n === 'sprint') && (this.name === 'idle' || this.name === 'walk') && sp > 70) { this.cd = .9; this.play(sp > 95 && Math.random() < .6 ? 'sprint_explosive_start' : 'accel'); this.lastSp = sp; return; }
    }
    // sharp change of heading at speed -> cutting turn
    this.tRef = (this.tRef || 0) + dt; if (this.dPrev === undefined) this.dPrev = p.dir;
    if (this.tRef > .25) { const d = Math.abs(wrap(p.dir - (this.dRef ?? p.dir))); this.dRef = p.dir; this.tRef = 0; const sg = wrap(p.dir - this.dPrev); if (!gk && d > 1.5 && sp > 75 && this.cd <= 0) { this.cd = .7; this.play(Math.random() < .35 ? 'turn_180_run' : 'sprint_turn'); return; } if (!gk && !own && d > .75 && sp > 95 && this.cd <= 0) { this.cd = .6; this.play(sg < 0 ? 'cut_left' : 'cut_right'); return; } this.dPrev = p.dir; }
    this.lastSp = Math.max(sp, this.lastSp - 60 * dt);
    if (n !== this.name) this.play(n);
  }
  draw(ctx, x, y, scale) {
    const mgr = this.m, color = this.p.color;
    let m = mgr.meta(this.name), sh = mgr.get(this.name, color), frame = this.an.index, dir = this.dir, nm = this.name;
    if (!sh) {   // sheet still streaming in: keep showing the last pose that was ready instead of popping to idle
      const L = this.last;
      if (L && mgr.get(L.name, color)) { nm = L.name; m = mgr.meta(nm); sh = mgr.get(nm, color); frame = Math.min(m.frames - 1, L.frame); }
      else { nm = this.p.role === 'GK' ? 'gk_idle' : 'idle'; m = mgr.meta(nm); sh = mgr.get(nm, color); frame = 0; if (!sh) return false; }
    } else this.last = { name: nm, frame };
    if (this.fade > 0 && this.prev) {
      const pm = mgr.meta(this.prev.name), ps = mgr.get(this.prev.name, color);
      if (ps) drawFrame(ctx, ps, pm, Math.min(pm.frames - 1, this.prev.frame | 0), this.prev.dir, x, y, scale, this.fade / FADE * .8);
    }
    if (this.dFade > 0 && this.pDir >= 0) drawFrame(ctx, sh, m, frame, this.pDir, x, y, scale, this.dFade / DFADE * .55);
    drawFrame(ctx, sh, m, frame, dir, x, y, scale);
    if (mgr.blend && frame === this.an.index && nm === this.name && !this.an.done) {
      const fr = this.an.frame - frame, nx = frame + 1 < m.frames ? frame + 1 : (m.loop ? 0 : -1);
      if (nx >= 0 && fr > .08) drawFrame(ctx, sh, m, nx, dir, x, y, scale, fr * .85);
    }
    if (nm === this.name && this.p.kit && mgr.decalOn && mgr.decals) this.decal(ctx, m, nm, frame, dir, x, y, scale);
    return true;
  }
  // Jersey sponsor/crest/number: drawn at screen resolution into a scratch canvas, clipped to the shirt mask, then composited.
  decal(ctx, m, nm, frame, dir, x, y, scale) {
    const mgr = this.m, idx = mgr.torsoIdx(nm, frame, dir), kit = mgr.kitImg(nm);
    if (idx < 0 || !kit) return;
    const T = mgr.torsoBuf, face = T[idx];
    if (!face) return;
    const q = 8, tlx = T[idx + 1] / q, tly = T[idx + 2] / q, ux = (T[idx + 3] - T[idx + 1]) / q, uy = (T[idx + 4] - T[idx + 2]) / q, vx = T[idx + 5] / q, vy = T[idx + 6] / q;
    const wsp = Math.hypot(ux, uy); if (wsp < 2.2) return;
    const tr = ctx.getTransform ? ctx.getTransform() : null, dev = tr ? Math.hypot(tr.a, tr.b) : 1;
    const k = m.frame * scale, S = Math.min(256, Math.max(16, Math.ceil(k * dev))), r = S / m.frame;
    const tex = face > 0 ? mgr.decals.frontTex(this.p.kit) : mgr.decals.backTex(this.p.kit, this.p.n, this.p.data && this.p.data.name);
    const T2 = mgr.tmp, c = mgr.tctx; if (T2.width !== S) { T2.width = S; T2.height = S; } else c.clearRect(0, 0, S, S);
    const EX = 1.35, X0 = .175, V0 = .12, VS = 1.27;
    const ox = tlx - ux * X0 - vx * V0, oy = tly - uy * X0 - vy * V0, tw = tex.width, th = tex.height;
    c.setTransform(ux * EX / tw * r, uy * EX / tw * r, vx * VS / th * r, vy * VS / th * r, ox * r, oy * r);
    c.globalAlpha = Math.min(1, (wsp - 2.2) / 2.5);
    c.drawImage(tex, 0, 0);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
    c.globalCompositeOperation = 'destination-in';
    const F = m.frame; c.drawImage(kit, frame * F, dir * F, F, F, 0, 0, S, S);
    c.globalCompositeOperation = 'source-over';
    ctx.drawImage(T2, 0, 0, S, S, x - k * m.pivot[0], y - k * m.pivot[1], k, k);
  }
}
