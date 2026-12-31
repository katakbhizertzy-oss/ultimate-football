import { Camera } from './camera.js';
import { Engine, MAX_BONES } from './gl/engine.js';
import { mat4 } from './gl/math.js';
import { buildWorld } from './gl/world.js';
import { Rig, BODY_H } from './gl/humanoid.js';
import { buildBodyGeoHD, buildHairGeoHD, HAIR } from './gl/hd_geo.js';
import { paintPlayerHD, playerLookHD } from './gl/hd_paint.js';
import { poseFor, makePose, POSE_KEYS, LEGACY_RE } from './gl/poses.js';
import { newBlend, blendPose, secondary } from './gl/blend.js';

const PLAYER_H = 27;                       // world units (game scale: ball height 9 = chest, 33 = crossbar)
const HEIGHT = { Low: 400, Medium: 640, High: 900, Ultra: 1200 };
const DETAIL = { Low: .55, Medium: .9, High: 1.3, Ultra: 1.65 }, ATLAS = { Low: 256, Medium: 512, High: 1024, Ultra: 1024 };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const tmpA = mat4.create(), tmpB = mat4.create(), tmpC = mat4.create(), mm = mat4.create(), bm = mat4.create();

export class Renderer {
  constructor(canvas, quality = 'Medium') {
    this.canvas = canvas; this.quality = quality; this.eng = new Engine(canvas); this.camera = new Camera(); this.anim = null; this.time = 0;
    this.world = buildWorld(this.eng); this.buildMeshes(); this.rig = new Rig(); this.target = makePose();
    this.radar = document.getElementById('radar').getContext('2d'); this.models = new Map(); this.parts = [];
    this.eng.fog.col = [.69, .79, .88]; this.eng.fog.near = 1250; this.eng.fog.far = 4200; this.eng.amb = .72; this.eng.light = [-.42, .88, .30];
  }
  buildMeshes() {
    const E = this.eng, D = DETAIL[this.quality] || .72; for (const m of [this.body, ...(this.hair ? Object.values(this.hair) : [])]) if (m) { E.gl.deleteBuffer(m.vb); E.gl.deleteBuffer(m.ib); }
    this.body = E.mesh(buildBodyGeoHD(D)); this.hair = {}; for (const st of Object.keys(HAIR)) this.hair[st] = E.mesh(buildHairGeoHD(st, D)); this.meshQ = this.quality;
  }
  setQuality(q) { this.quality = q; if (this.meshQ !== q) this.buildMeshes(); }
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    this.eng.setTarget(HEIGHT[this.quality] || 720);
  }
  // build a texture + animation state for every player of a new match
  async setMatch(game, mgr, progress) {
    for (const m of this.models.values()) this.eng.free(m.tex); this.models.clear(); this.anim = mgr;
    const kits = new Set(game.players.map(p => p.kit).filter(Boolean)); for (const k of kits) mgr.decals.frontTex(k);
    const v0 = mgr.decals.ver; for (let i = 0; i < 12 && mgr.decals.ver === v0; i++) await new Promise(r => setTimeout(r, 60)); // let crest images finish loading
    const S = ATLAS[this.quality] || 512; mgr.decals.k = 2.2; mgr.decals.front.clear(); mgr.decals.back.clear(); let i = 0;
    for (const p of game.players) {
      p.look = playerLookHD(p); const px = paintPlayerHD(p, p.kit, mgr.decals, S);
      this.models.set(p, { tex: this.eng.texture(S, S, px, { smooth: true }), pose: makePose(), blend: newBlend(), bones: new Float32Array(MAX_BONES * 16), model: mat4.create(), yaw: p.dir, lock: p.dir, name: '', scale: [p.look.build, p.look.height] });
      if (progress) progress(++i / game.players.length); if (i % 4 === 0) await new Promise(r => setTimeout(r, 0));
    }
  }
  updatePlayer(p, dt) {
    const M = this.models.get(p); if (!M || !p.sm) return null; const sm = p.sm, name = sm.name, m = this.anim.meta(name) || {};
    const loop = !!m.loop, t = loop ? sm.an.phase : Math.min(1, sm.an.frame / Math.max(1, (m.frames || 2) - 1));
    const face = p.face !== undefined && sm.strafe ? p.face : p.dir;
    if (M.name !== name) { M.name = name; M.lock = p.face !== undefined ? p.face : p.dir; }
    const aim = loop ? face : M.lock;
    M.yaw += wrap(aim - M.yaw) * Math.min(1, dt * (loop ? 12 : 30));
    const sp = Math.hypot(p.vx, p.vy), lat = sp > 1 ? (p.vx * Math.sin(face) - p.vy * Math.cos(face)) : 0;
    poseFor(this.target, name, t, { m, time: this.time + p.phase, sp, lat: lat >= 0 ? 1 : -1, foot: p.look.foot });
    const legacy = LEGACY_RE.test(name);
    secondary(M.blend, this.target, sp, p.dir, dt, loop && !legacy);
    blendPose(M.blend, M.pose, this.target, name, dt, legacy, m.fade != null ? m.fade : m.contact != null ? .07 : undefined);
    const cur = M.pose;
    this.rig.solve(cur, M.bones);
    // model = T(x,0,z) * Ry(psi) * S
    const psi = Math.PI / 2 - M.yaw, sc = PLAYER_H / BODY_H; mat4.rotY(tmpA, psi); mat4.scale(tmpB, sc * M.scale[0], sc * M.scale[1], sc * M.scale[0]); mat4.mul(tmpC, tmpA, tmpB);
    tmpC[12] = p.x; tmpC[13] = 0; tmpC[14] = p.y; M.model.set(tmpC);
    return M;
  }
  draw(game, dt) {
    if (this.eng.lostCtx) return; this.resize(); this.time += dt; const E = this.eng, W = this.world;
    if (game) this.camera.update(game.ball, dt); else this.camera.attract(dt);
    const cam = this.camera; E.begin(E.fog.col, cam.fov, 24, 5200, cam.eye, cam.target);
    E.draw(W.sky, null, null, { sky: true, cull: false });
    E.draw(W.ground, null, null, { cull: false }); E.draw(W.pitch, W.tex.pitch, null, { cull: false });
    E.draw(W.walls, null, null, { cull: false }); E.draw(W.ads, W.tex.ad, null, { cull: false });
    const fr = Math.floor(this.time * 2.5) & 1; E.draw(W.stand[fr], W.tex['crowd' + fr], null, { cull: false });
    E.draw(W.roof, null, null, { cull: false }); E.draw(W.led, W.tex.led, null, { cull: false });
    E.draw(W.goals, null, null, { cull: false }); E.draw(W.nets, W.tex.net, null, { cull: false }); E.draw(W.flags, null, null, { cull: false }); E.draw(W.towers, null, null, { cull: false });
    if (game) {
      const live = []; for (const p of game.players) { const M = this.updatePlayer(p, dt); if (M) live.push([p, M]); }
      const b = game.ball;
      // blob shadows (PS1 games drew simple dark discs under the players)
      // sliding tackle: grass spray + dust puffs behind the player, long streaked shadow along the slide
      for (const [p] of live) if (p.sliding) { p.slideT = (p.slideT || 0) + dt; const ux = Math.cos(p.dir), uy = Math.sin(p.dir);
        for (let i = 0; i < 2; i++) this.parts.push({ x: p.x - ux * 7 + (Math.random() - .5) * 6, y: p.y - uy * 7 + (Math.random() - .5) * 6, z: 1 + Math.random() * 2, vx: -ux * 26 + (Math.random() - .5) * 34, vy: -uy * 26 + (Math.random() - .5) * 34, vz: 10 + Math.random() * 18, life: 0, max: .45 + Math.random() * .35, s: 3 + Math.random() * 3 }); }
      for (let i = this.parts.length - 1; i >= 0; i--) { const q = this.parts[i]; q.life += dt; if (q.life >= q.max) { this.parts.splice(i, 1); continue; }
        q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vz -= 22 * dt; q.vx *= .96; q.vy *= .96; const k = q.life / q.max, sz = q.s * (1 + k * 1.6);
        mat4.scale(mm, sz, 1, sz); mm[12] = q.x; mm[13] = Math.max(1.5, q.z); mm[14] = q.y; E.draw(W.quad, W.tex.dust, mm, { blend: true, alpha: .8 * (1 - k), cull: false, depthWrite: false }); }
      for (const [p] of live) { if (p.sliding) { const L = 17, a = Math.atan2(p.vy, p.vx), c = Math.cos(a), s = Math.sin(a); mat4.scale(mm, L, 1, 4.2); mm[0] = c * L; mm[2] = s * L; mm[8] = -s * 4.2; mm[10] = c * 4.2; mm[12] = p.x + c * 4; mm[13] = 1.15; mm[14] = p.y + s * 4 + 1; E.draw(W.quad, W.tex.shadow, mm, { blend: true, alpha: .85, cull: false, depthWrite: false }); continue; } mat4.scale(mm, 8.5, 1, 6); mm[12] = p.x; mm[13] = 1.1; mm[14] = p.y + 1; E.draw(W.quad, W.tex.shadow, mm, { blend: true, alpha: .8, cull: false, depthWrite: false }); }
      { const h = Math.max(0, b.z), s = Math.max(2.2, 4.4 - h * .05); mat4.scale(mm, s, 1, s); mm[12] = b.x + h * .1; mm[13] = 1.2; mm[14] = b.y + h * .06; E.draw(W.quad, W.tex.shadow, mm, { blend: true, alpha: Math.max(.35, .85 - h * .012), cull: false, depthWrite: false }); }
      const sel = game.selected;
      if (sel) { const pulse = 11.5 + Math.sin(this.time * 6) * .9; mat4.scale(mm, pulse, 1, pulse * .8); mm[12] = sel.x; mm[13] = 1.4; mm[14] = sel.y + 1; E.draw(W.quad, W.tex.ring, mm, { blend: true, alpha: 1, cull: false, depthWrite: false }); }
      const s2r = game.sel2; if (s2r && game.net) { const pulse = 10.5 + Math.sin(this.time * 6) * .9; mat4.scale(mm, pulse, 1, pulse * .8); mm[12] = s2r.x; mm[13] = 1.4; mm[14] = s2r.y + 1; E.draw(W.quad, W.tex.ring, mm, { blend: true, alpha: .5, cull: false, depthWrite: false }); }
      for (const [p, M] of live) { E.draw(this.body, M.tex, M.model, { bones: M.bones, cull: true, hd: true, spec: .12, shine: 22, fat: p.look.fat }); const hm = this.hair[p.look.style]; if (hm) E.draw(hm, M.tex, M.model, { bones: M.bones, cull: true, hd: true, spec: .35, shine: 30, fat: p.look.fat }); }
      // ball: roll around the axis perpendicular to the heading
      const ang = b.roll * 6.2832 + b.spin * .6, h = b.heading, ax = Math.sin(h), az = -Math.cos(h), c = Math.cos(ang), s = Math.sin(ang), C = 1 - c;
      bm.fill(0); bm[0] = c + ax * ax * C; bm[1] = az * s; bm[2] = ax * az * C; bm[4] = -az * s; bm[5] = c; bm[6] = ax * s; bm[8] = ax * az * C; bm[9] = -ax * s; bm[10] = c + az * az * C; bm[15] = 1;
      bm[12] = b.x; bm[13] = Math.max(0, b.z) + 3.6; bm[14] = b.y; E.draw(W.ball, null, bm, { cull: false });
      if (sel) { const M = this.models.get(sel), bob = Math.sin(this.time * 7) * 1.2; mat4.translate(mm, sel.x, PLAYER_H * (M ? M.scale[1] : 1) + 8 + bob, sel.y); E.draw(W.arrow, null, mm, { cull: false }); }
    }
    E.present(); if (game) this.drawRadar(game);
  }
  drawRadar(game) { let r = this.radar; r.clearRect(0, 0, 150, 86); r.fillStyle = '#06142bcc'; r.fillRect(0, 0, 150, 86); r.strokeStyle = '#d6f4ff75'; r.lineWidth = 1; r.strokeRect(5, 5, 140, 76); r.beginPath(); r.moveTo(75, 5); r.lineTo(75, 81); r.stroke(); r.beginPath(); r.arc(75, 43, 10, 0, Math.PI * 2); r.stroke(); for (let p of game.players) { r.fillStyle = p.side === 0 ? '#ff6668' : '#62c9ff'; r.beginPath(); r.arc(5 + (p.x - 100) / 1000 * 140, 5 + (p.y - 100) / 560 * 76, p === game.selected ? 3.4 : 2.4, 0, 7); r.fill() } let b = game.ball; r.fillStyle = '#fff'; r.beginPath(); r.arc(5 + (b.x - 100) / 1000 * 140, 5 + (b.y - 100) / 560 * 76, 2, 0, 7); r.fill() }
}
