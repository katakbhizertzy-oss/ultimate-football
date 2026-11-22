// online.js - multipemain online lewat kode ruang (WebRTC peer-to-peer via PeerJS, tanpa server sendiri).
// Host menjalankan seluruh pertandingan. Tamu mengirim input (joystick + tombol) dan menerima snapshot lapangan.
//   versus : host = tim 1 (kiri->kanan), tamu = tim 2, sisanya bot
//   co-op  : host + tamu satu tim melawan bot
const PFX = 'ufoot26-', CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ', SNAP_MS = 33, MIN_DELAY = 90, MAX_DELAY = 300;
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:global.stun.twilio.com:3478' },
  { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
  { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' }];
const ACTIONS = ['pass', 'through', 'lob', 'shoot', 'chip', 'tackle', 'slide', 'skill', 'switch'];
const $ = id => document.getElementById(id);
const H = {};   // hooks dari main.js: db, launch, show, hostCfg, quit
const ST = { role: null, peer: null, conn: null, rt: null, code: '', mode: 'vs', connected: false, game: null, buf: [], seq: 0, tSnap: 0, tIn: 0, ready: false, wait: null, msg: '', busy: false,
  gp: null, gpName: '', hp: null, hostPick: null, lastHp: '', lastPick: '', off: null, offs: [], jit: 0, delay: 110, rtime: null, lastFr: 0, inN: 0, inSeq: 0, lastIn: 0, lastSent: null };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const lerp = (a, b, t) => a + (b - a) * t;
const lang = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

// ---------------- transport ----------------
const mkCode = () => [...Array(4)].map(() => CH[Math.random() * CH.length | 0]).join('');
function peerNew(id) {
  return new Promise((res, rej) => {
    if (typeof Peer === 'undefined') return rej({ type: 'nolib' });
    let p, done = 0; const cfg = { debug: 0, config: { iceServers: ICE } };
    try { p = id ? new Peer(id, cfg) : new Peer(cfg); } catch (e) { return rej(e); }
    const kill = () => { try { p.destroy(); } catch (e) { } };
    const tm = setTimeout(() => { if (!done) { done = 1; kill(); rej({ type: 'timeout' }); } }, 12000);
    p.on('open', () => { if (done) return; done = 1; clearTimeout(tm); res(p); });
    p.on('error', e => { if (!done) { done = 1; clearTimeout(tm); kill(); rej(e); } else console.warn('peer', e); });
  });
}
function send(c, m) { try { if (c && c.open) c.send(m); } catch (e) { console.warn(e); } }
const toast = (t, ms = 2600) => { let el = $('onToast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), ms); };

// ---------------- UI ----------------
function build() {
  const css = document.createElement('div');
  css.innerHTML = `<div id="onlineScreen" class="modal" hidden><div class="modal-card scroll onc" id="onBody"></div></div>
  <div id="onBar" hidden><b id="onBarTxt"></b><button id="onBarMode" class="onmini"></button></div><div id="onToast"></div>`;
  while (css.firstChild) document.body.appendChild(css.firstChild);
  const b = $('onlineBtn'); if (b) b.onclick = () => { ST.msg = ''; $('onlineScreen').hidden = false; ui(); };
  $('onBarMode').onclick = () => { if (ST.role === 'guest') { leave(); ST.msg = ''; H.show('hub'); $('onlineScreen').hidden = false; ui(); } else setMode(ST.mode === 'vs' ? 'coop' : 'vs'); };
  setInterval(barTick, 400);
}
function modeName(m) { return m === 'coop' ? 'CO-OP (satu tim)' : 'VERSUS (1 lawan 1)'; }
function ui() {
  const c = $('onBody'); if (!c) return;
  if (!ST.role) {
    c.innerHTML = `<small>MULTIPEMAIN ONLINE</small><h2>Main bareng teman</h2>
      <button class="primary" id="onHost">BUAT RUANG</button>
      <div class="onrow"><input id="onCode" maxlength="4" placeholder="KODE" autocapitalize="characters" autocomplete="off" spellcheck="false"><button class="primary" id="onJoin">GABUNG</button></div>
      <p class="onmsg" id="onMsg">${esc(ST.msg)}</p><button class="ghost" id="onClose">TUTUP</button>`;
    $('onHost').onclick = hostRoom; $('onJoin').onclick = joinRoom; $('onClose').onclick = () => { $('onlineScreen').hidden = true; };
    $('onCode').oninput = e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); };
  } else if (ST.role === 'host') {
    c.innerHTML = `<small>RUANG KAMU</small><div class="oncode">${ST.code}</div>
      <p class="onmsg">Bagikan kode ini. Teman buka game yang sama &gt; ONLINE &gt; isi kode &gt; GABUNG.</p>
      <p class="onstat ${ST.connected ? 'ok' : ''}">${ST.connected ? 'Teman sudah terhubung ✓' : 'Menunggu teman…'}</p>
      <div class="onmodes"><button id="onVs" class="${ST.mode === 'vs' ? 'primary' : 'ghost'}">VERSUS</button><button id="onCoop" class="${ST.mode === 'coop' ? 'primary' : 'ghost'}">CO-OP</button></div>
      <p class="onmsg">${ST.mode === 'coop' ? 'Co-op: kamu dan teman satu tim melawan bot.' : 'Versus: kamu tim kiri, teman tim kanan.'}</p>
      <button class="primary" id="onGo">ATUR TIM &amp; MULAI</button><button class="ghost" id="onCancel">BATALKAN RUANG</button>`;
    $('onVs').onclick = () => setMode('vs'); $('onCoop').onclick = () => setMode('coop');
    $('onGo').onclick = () => { $('onlineScreen').hidden = true; H.show('menu'); };
    $('onCancel').onclick = () => { leave(); ST.msg = ''; ui(); };
  } else {
    const vs = ST.mode === 'vs';
    c.innerHTML = `<small>RUANG ${ST.code}</small><h2>Terhubung ✓</h2>
      <p class="onmsg">Mode: <b>${modeName(ST.mode)}</b>.<br>${vs ? 'Pilih tim dan jersey kamu sendiri. Host yang memulai pertandingan.' : 'Co-op: kamu satu tim dengan host. Menunggu host memulai pertandingan…'}</p>${vs ? '<button class="primary" id="onPick">PILIH TIM &amp; JERSEY</button>' : ''}<button class="ghost" id="onLeave">KELUAR</button>`;
    if (vs) $('onPick').onclick = guestEnterMenu;
    $('onLeave').onclick = () => { leave(); ST.msg = ''; ui(); };
  }
  barUpdate();
}
function barUpdate() {
  const t = $('onBarTxt'), mb = $('onBarMode'); if (!t) return;
  if (ST.role === 'guest') { t.textContent = `ONLINE · KODE ${ST.code} · ${ST.mode === 'coop' ? 'CO-OP' : 'VERSUS'} · menunggu host`; mb.textContent = 'KELUAR'; return; }
  t.textContent = `ONLINE · KODE ${ST.code} · ${ST.connected ? 'teman ✓' : 'menunggu teman…'}`;
  mb.textContent = ST.mode === 'coop' ? 'CO-OP' : 'VERSUS';
}
function barTick() {
  const bar = $('onBar'); if (!bar) return;
  const vis = (ST.role === 'host' || ST.role === 'guest') && !ST.game && !$('menu').hidden;
  bar.hidden = !vis; if (vis) barUpdate();
}
function warn(t) { const w = $('kit-warning'); if (w) w.textContent = t; toast(t, 3200); }

// ---------------- room ----------------
function setMode(m) {
  if (ST.role !== 'host') return; ST.mode = m; send(ST.conn, { k: 'mode', mode: m });
  try { if (H.applyGuest) H.applyGuest(m === 'vs' ? ST.gp : null); } catch (e) { }
  ui();
}
async function hostRoom() {
  if (ST.busy) return; ST.busy = true; ST.msg = 'Membuat ruang…'; ui();
  let p = null, c = '', err = '';
  for (let t = 0; t < 6 && !p; t++) { c = mkCode(); try { p = await peerNew(PFX + c); } catch (e) { if (e.type !== 'unavailable-id') { err = e.type; break; } } }
  ST.busy = false;
  if (!p) { ST.msg = err === 'nolib' ? 'Pustaka PeerJS gagal dimuat. Cek internet lalu muat ulang halaman.' : 'Tidak bisa menghubungi server perantara. Coba lagi.'; return ui(); }
  Object.assign(ST, { role: 'host', peer: p, code: c, mode: 'vs', connected: false, conn: null, game: null, ready: false, msg: '' });
  p.on('connection', conn => {
    if (conn.metadata && conn.metadata.ch === 'rt') {   // jalur data cepat (tak berurutan) dari tamu yang sama
      const tryRt = n => { if (ST.role === 'host' && ST.conn && ST.conn.open && ST.conn.peer === conn.peer) ST.rt = conn; else if (n < 4) setTimeout(() => tryRt(n + 1), 500); else { try { conn.close(); } catch (e) { } } };
      conn.on('open', () => tryRt(0));
      conn.on('data', d => { if (ST.rt === conn && d && typeof d === 'object') hostRecv(d); });
      conn.on('close', () => { if (ST.rt === conn) ST.rt = null; });
      conn.on('error', e => console.warn(e));
      return;
    }
    conn.on('open', () => {
      if (ST.role !== 'host') return;
      if ((ST.conn && ST.conn.open) || ST.game) { send(conn, { k: 'full' }); setTimeout(() => { try { conn.close(); } catch (e) { } }, 400); return; }
      ST.conn = conn; ST.connected = true; ST.rt = null; ST.gp = null; ST.gpName = ''; send(conn, { k: 'welcome', mode: ST.mode }); sendHp(); toast('Teman terhubung!'); ui();
    });
    conn.on('data', d => { if (ST.conn === conn && d && typeof d === 'object') hostRecv(d); });
    conn.on('close', () => {
      if (ST.conn !== conn) return; ST.conn = null; ST.rt = null; ST.connected = false; ST.gp = null; ST.gpName = '';
      try { if (H.applyGuest) H.applyGuest(null); } catch (e) { }
      if (ST.game && ST.game.net) { ST.game.disableSecond(); toast('Teman terputus. Bot mengambil alih.', 3500); }
      ui();
    });
    conn.on('error', e => console.warn(e));
  });
  p.on('disconnected', () => { try { p.reconnect(); } catch (e) { } });
  ui();
}
async function joinRoom() {
  if (ST.busy) return; const code = ($('onCode').value || '').trim().toUpperCase();
  if (code.length !== 4) { ST.msg = 'Masukkan 4 huruf kode ruang.'; return ui(); }
  ST.busy = true; $('onMsg').textContent = 'Menghubungkan…';
  let p; try { p = await peerNew(); } catch (e) { ST.busy = false; ST.msg = e.type === 'nolib' ? 'Pustaka PeerJS gagal dimuat. Cek internet lalu muat ulang halaman.' : 'Tidak bisa menghubungi server perantara. Coba lagi.'; return ui(); }
  let ok = 0; const kill = () => { try { p.destroy(); } catch (e) { } };
  const fail = s => { if (ok) return; ok = -1; clearTimeout(to); kill(); ST.busy = false; ST.msg = s; ui(); };
  const to = setTimeout(() => fail('Waktu habis. Pastikan kode benar dan host masih di lobi.'), 15000);
  p.on('error', e => { fail(e.type === 'peer-unavailable' ? 'Ruang tidak ditemukan.' : 'Gagal terhubung.'); });
  const conn = p.connect(PFX + code, { serialization: 'json', reliable: true });
  conn.on('open', () => {
    if (ok < 0) return; ok = 1; clearTimeout(to); ST.busy = false;
    Object.assign(ST, { role: 'guest', peer: p, conn, rt: null, code, connected: true, game: null, buf: [], msg: '', hostPick: null, lastPick: '', off: null, offs: [], jit: 0 });
    send(conn, { k: 'hi' }); ui();
    try {   // jalur kedua: tak berurutan, supaya paket yang telat tidak menahan paket berikutnya
      const rt = p.connect(PFX + code, { serialization: 'json', reliable: false, label: 'rt', metadata: { ch: 'rt' } });
      rt.on('open', () => { if (ST.conn === conn) ST.rt = rt; });
      rt.on('data', d => { if (d && typeof d === 'object') guestRecv(d); });
      rt.on('close', () => { if (ST.rt === rt) ST.rt = null; });
      rt.on('error', e => console.warn(e));
    } catch (e) { console.warn(e); }
  });
  conn.on('data', d => { if (d && typeof d === 'object') guestRecv(d); });
  conn.on('close', () => { if (ST.role === 'guest' && ST.conn === conn) { toast('Terputus dari host.', 3500); if (ST.game) H.quit(); else leave(); ui(); } });
  conn.on('error', e => console.warn(e));
}
function leave(delay) {
  clearTimeout(ST.wait);
  const c = ST.conn, p = ST.peer; Object.assign(ST, { role: null, peer: null, conn: null, rt: null, connected: false, game: null, buf: [], ready: false, code: '', busy: false, gp: null, gpName: '', hp: null, hostPick: null, lastHp: '', lastPick: '' });
  const close = () => { try { c && c.close(); } catch (e) { } try { p && p.destroy(); } catch (e) { } };
  if (delay) setTimeout(close, delay); else close();
  const b = $('onBar'); if (b) b.hidden = true;
  try { if (H.applyGuest) H.applyGuest(null); } catch (e) { }
}

// ---------------- host ----------------
function hostRecv(d) {
  const g = ST.game;
  if (d.k === 'in' && g && g.net) {
    if (d.n && d.n <= ST.inSeq) return; if (d.n) ST.inSeq = d.n; ST.lastIn = performance.now();
    const q = g.in2, cl = v => Math.max(-1, Math.min(1, +v || 0)); q.x = cl(d.x); q.y = cl(d.y); q.sprint = !!d.sp;
  } else if (d.k === 'act' && g && g.net && g.sel2 && !g.over && !g.paused && ACTIONS.includes(d.a)) {
    const aim = d.aim && typeof d.aim === 'object' ? { x: +d.aim.x || 0, y: +d.aim.y || 0, m: +d.aim.m || 0 } : null;
    g.actionFor(2, d.a, Math.max(0, Math.min(1, +d.p || 0)), aim);
  } else if (d.k === 'pick' && !g) {
    ST.gp = { id: String(d.id || ''), kit: String(d.kit || ''), f: String(d.f || '') };
    if (ST.mode === 'vs' && H.applyGuest) {
      H.applyGuest(ST.gp);
      const c = H.db().clubs.find(x => x.id === ST.gp.id);
      if (c && c.name !== ST.gpName) { ST.gpName = c.name; toast('Teman memilih ' + c.name); }
    }
  } else if (d.k === 'ready') { ST.ready = true; if (g) go(); }
  else if (d.k === 'fail') { toast(d.msg || 'Tamu gagal memuat game.', 3500); if (g) { go(); g.disableSecond(); } }
}
async function hostStart() {
  if (ST.role !== 'host') return;
  if (!ST.connected) return warn('Belum ada teman terhubung. Kode ruang: ' + ST.code);
  const cfg = H.hostCfg(); if (!cfg) return;
  const pay = { hId: cfg.h.id, aId: cfg.a.id, hkS: cfg.hkS, akS: cfg.akS, formation: cfg.formation, fA: cfg.formationAway, difficulty: cfg.difficulty, length: cfg.length, mode: ST.mode };
  ST.ready = false; send(ST.conn, { k: 'start', cfg: pay });
  const ok = await H.launch({ ...cfg, online: { role: 'host', mode: ST.mode } });
  if (!ok) { send(ST.conn, { k: 'abort' }); return; }
  const g = ST.game; if (!g) return;
  if (ST.ready) return;
  g.paused = true; g.banner = 'MENUNGGU TEMAN…'; g.bannerTime = 99;
  clearTimeout(ST.wait); ST.wait = setTimeout(go, 25000);
}
function go() {
  clearTimeout(ST.wait); const g = ST.game;
  if (g && g.paused && ST.role === 'host') { g.paused = false; g.banner = 'KICK OFF'; g.bannerTime = 1.5; }
}
function collect(g) { for (const p of g.players) if (p.event) p._ev = p.event; }
function snap(g, final) {
  const P = g.players, idx = new Map(P.map((p, i) => [p, i])), b = g.ball, ev = [];
  P.forEach((p, i) => { if (p._ev) { ev.push([i, p._ev]); p._ev = null; } });
  return {
    k: 's', n: ++ST.seq,
    p: P.map(p => [r1(p.x), r1(p.y), r1(p.vx), r1(p.vy), r2(p.dir), p.face === undefined || p.face === null ? null : r2(p.face), p.stamina | 0, r2(p.touch || 0),
      (p.press ? 1 : 0) | (p.shield ? 2 : 0) | (p.returning ? 4 : 0) | (p.pressured ? 8 : 0) | (p.sliding ? 16 : 0), p.lock > 0 ? 1 : 0]),
    b: [r1(b.x), r1(b.y), r1(b.z), r1(b.vx), r1(b.vy), r1(b.vz), r2(b.spin || 0), r2(b.roll || 0), r2(b.heading || 0), b.owner ? idx.get(b.owner) : -1, b.lastSide || 0],
    sc: g.score, el: r2(g.elapsed), hf: g.half ? 1 : 0, ov: g.over ? 1 : 0, bn: g.banner || '', s1: idx.get(g.selected), s2: g.sel2 ? idx.get(g.sel2) : -1, ev,
    st: [g.stats.shots, g.stats.passes, g.stats.poss.map(r1)]
  };
}
function sendHp() { if (ST.role === 'host' && ST.conn && ST.hp) send(ST.conn, { k: 'hp', ...ST.hp }); }
function hostFrame(g) {
  collect(g);
  const now = performance.now();
  if (g.net && ST.lastIn && now - ST.lastIn > 400) { g.in2.x = 0; g.in2.y = 0; g.in2.sprint = false; }   // input tamu berhenti datang: jangan biarkan pemainnya lari terus
  const fin = g.over && !ST.sentOver;
  if (now - ST.tSnap >= SNAP_MS || fin) {
    ST.tSnap = now;
    const ch = ST.rt && ST.rt.open ? ST.rt : ST.conn;
    if (!ch || !ch.open) { for (const p of g.players) p._ev = null; return; }
    const dc = ch.dataChannel;
    if (!fin && dc && dc.bufferedAmount > 24000) return;   // jalur macet: lewati satu snapshot, jangan menumpuk antrean
    const m = snap(g); m.ts = now;
    if (fin) { ST.sentOver = true; send(ST.conn, m); }      // snapshot akhir juga lewat jalur andal
    send(ch, m);
  }
}

// ---------------- guest ----------------
function guestRecv(d) {
  if (d.k === 'welcome' || d.k === 'mode') { ST.mode = d.mode || 'vs'; ui(); if (!ST.game) { if (ST.mode === 'vs') guestEnterMenu(); else guestLeaveMenu(); } }
  else if (d.k === 'hp') { ST.hostPick = d; if (!ST.game && H.setHostPick) H.setHostPick(d); }
  else if (d.k === 'full') { toast('Ruang penuh atau game sudah mulai.', 3500); leave(); ST.msg = 'Ruang penuh atau game sudah mulai.'; ui(); }
  else if (d.k === 'start') onStart(d.cfg);
  else if (d.k === 'abort') { toast('Host membatalkan.', 3000); if (ST.game) H.quit(); }
  else if (d.k === 's') guestSnap(d);
}
function guestEnterMenu() {
  if (ST.role !== 'guest' || ST.game || ST.mode !== 'vs') return;
  $('onlineScreen').hidden = true; H.show('menu'); if (H.refresh) H.refresh();
  if (ST.hostPick && H.setHostPick) H.setHostPick(ST.hostPick);
}
function guestLeaveMenu() {
  if (ST.role !== 'guest' || ST.game) return;
  H.show('hub'); if (H.refresh) H.refresh(); $('onlineScreen').hidden = false; ui();
}
// Snapshot masuk: waktu diambil dari jam host (ts), bukan waktu tiba, supaya jitter jaringan tidak jadi patah-patah.
function guestSnap(d) {
  if (!ST.game) return;
  const now = performance.now(), B = ST.buf;
  if (typeof d.ts !== 'number') d.ts = now - (ST.off || 0);
  if (B.some(e => e.s.n === d.n)) return;
  const o = now - d.ts; ST.offs.push(o); if (ST.offs.length > 240) ST.offs.shift();
  let mn = Infinity; for (const v of ST.offs) if (v < mn) mn = v;
  ST.off = mn; ST.jit = Math.max(ST.jit * 0.98, o - mn);
  const e = { t: d.ts, s: d, ev: false };
  let i = B.length; while (i > 0 && B[i - 1].t > e.t) i--; B.splice(i, 0, e);
  if (B.length > 90) B.splice(0, B.length - 90);
}
async function onStart(cfg) {
  const db = H.db(), h = db.clubs.find(c => c.id === cfg.hId), a = db.clubs.find(c => c.id === cfg.aId);
  if (!h || !a) { send(ST.conn, { k: 'fail', msg: 'Klub tidak ada di perangkat tamu.' }); toast('Klub dari host tidak ditemukan di perangkatmu.', 3500); return; }
  $('onlineScreen').hidden = true; ST.mode = cfg.mode || 'vs';
  const ok = await H.launch({ h, a, hkS: cfg.hkS, akS: cfg.akS, formation: cfg.formation, formationAway: cfg.fA, difficulty: cfg.difficulty, length: cfg.length, quality: $('quality').value, online: { role: 'guest', mode: ST.mode } });
  if (ok) send(ST.conn, { k: 'ready' }); else { send(ST.conn, { k: 'fail', msg: 'Tamu gagal memuat game.' }); H.show('hub'); }
}
function applyEv(g, s) { for (const [i, n] of s.ev || []) { const p = g.players[i]; if (p) p.event = n; } }
function guestApply(g, rt) {
  const B = ST.buf; if (!B.length) return;
  for (const e of B) if (!e.ev && e.t <= rt) { e.ev = true; applyEv(g, e.s); }
  let ia = 0; while (ia + 1 < B.length && B[ia + 1].t <= rt) ia++;
  if (ia > 0) B.splice(0, ia);
  const a = B[0], b = B[1];
  let al = 0, ex = 0;
  if (b) al = Math.max(0, Math.min(1, (rt - a.t) / ((b.t - a.t) || 1)));
  else ex = Math.max(0, Math.min(0.12, (rt - a.t) / 1000));   // data habis (paket telat): perkirakan lanjut dengan kecepatan terakhir
  const sa = a.s, sb = b ? b.s : a.s, P = g.players;
  for (let i = 0; i < P.length; i++) {
    const p = P[i], x = sa.p[i], y = sb.p[i]; if (!x || !y) continue;
    const jump = Math.hypot(x[0] - y[0], x[1] - y[1]) > 160, t = jump ? 1 : al;
    p.x = lerp(x[0], y[0], t) + y[2] * ex; p.y = lerp(x[1], y[1], t) + y[3] * ex; p.vx = lerp(x[2], y[2], t); p.vy = lerp(x[3], y[3], t);
    p.dir = lang(x[4], y[4], t);
    p.face = x[5] === null ? undefined : (y[5] === null ? x[5] : lang(x[5], y[5], t));
    p.stamina = x[6]; p.touch = x[7];
    const f = x[8]; p.press = !!(f & 1); p.shield = !!(f & 2); p.returning = !!(f & 4); p.pressured = !!(f & 8); p.sliding = !!(f & 16);
    p.lock = x[9] ? 1 : 0;
  }
  const bb = g.ball, ba = sa.b, bc = sb.b, jb = Math.hypot(ba[0] - bc[0], ba[1] - bc[1]) > 260, tb = jb ? 1 : al;
  bb.x = lerp(ba[0], bc[0], tb) + bc[3] * ex; bb.y = lerp(ba[1], bc[1], tb) + bc[4] * ex; bb.z = Math.max(0, lerp(ba[2], bc[2], tb) + bc[5] * ex);
  bb.vx = ba[3]; bb.vy = ba[4]; bb.vz = ba[5]; bb.spin = ba[6]; bb.roll = ba[7]; bb.heading = ba[8]; bb.owner = ba[9] >= 0 ? P[ba[9]] : null; bb.lastSide = ba[10];
  g.score = sa.sc; g.elapsed = sa.el; g.half = !!sa.hf; g.banner = sa.bn; g.bannerTime = sa.bn ? 1 : 0; g.intro = 0;
  g.stats = { shots: sa.st[0], passes: sa.st[1], poss: sa.st[2] };
  if (sa.ov && !g.over) { g.over = true; }
  g.selected = P[sa.s2 >= 0 ? sa.s2 : 0] || g.selected; g.sel2 = P[sa.s1] || null; g.net = true;
}
function guestFrame(g, dt, input) {
  const now = performance.now(), x = r2(input.x || 0), y = r2(input.y || 0), sp = input.sprint ? 1 : 0, L = ST.lastSent;
  const changed = !L || L[0] !== x || L[1] !== y || L[2] !== sp;
  if ((changed && now - ST.tIn >= 33) || now - ST.tIn >= 120) {
    ST.tIn = now; ST.lastSent = [x, y, sp];
    send(ST.rt && ST.rt.open ? ST.rt : ST.conn, { k: 'in', n: ++ST.inN, x, y, sp });
  }
  if (ST.off === null) return;
  // waktu tayang berjalan di garis waktu host, ditarik pelan ke target (±25%) agar tidak melompat
  ST.delay = Math.max(MIN_DELAY, Math.min(MAX_DELAY, SNAP_MS * 2 + ST.jit * 1.2));
  const target = now - ST.off - ST.delay, w = ST.lastFr ? Math.min(100, now - ST.lastFr) : 0; ST.lastFr = now;
  if (ST.rtime === null || Math.abs(target - ST.rtime) > 500) ST.rtime = target;
  else ST.rtime += w + Math.max(-0.25 * w, Math.min(0.25 * w, (target - (ST.rtime + w)) * 0.1));
  guestApply(g, ST.rtime);
}

// ---------------- API untuk main.js ----------------
export const ON = {
  init(h) { Object.assign(H, h); build(); },
  hosting: () => ST.role === 'host' && !ST.game,
  active: () => !!ST.role && !!ST.game,
  hostStart,
  guestVs: () => ST.role === 'guest' && !ST.game && ST.mode === 'vs',
  hostLock: () => ST.role === 'host' && !ST.game && ST.mode === 'vs' && !!ST.gp,
  hostPick(p) { if (ST.role !== 'host') return; ST.hp = p; const j = JSON.stringify(p); if (j === ST.lastHp) return; ST.lastHp = j; sendHp(); },
  sendPick(p) { if (ST.role !== 'guest' || ST.game) return; const j = JSON.stringify(p); if (j === ST.lastPick) return; ST.lastPick = j; send(ST.conn, { k: 'pick', ...p }); },
  attach(game, role, mode) {
    ST.game = game; ST.sentOver = false; ST.buf = []; ST.seq = 0; ST.tSnap = 0; ST.tIn = 0;
    ST.offs = []; ST.off = null; ST.jit = 0; ST.delay = 110; ST.rtime = null; ST.lastFr = 0; ST.inN = 0; ST.inSeq = 0; ST.lastIn = 0; ST.lastSent = null;
    if (role === 'host') game.enableSecond(mode);
    else { game.autoSwitch = false; game.net = true; }
    const o = $('onlineScreen'); if (o) o.hidden = true; const bar = $('onBar'); if (bar) bar.hidden = true;
  },
  frame(game, dt, input) {
    if (ST.game === game && ST.role === 'guest') { guestFrame(game, dt, input); return; }
    game.update(dt, input);
    if (ST.game === game && ST.role === 'host') hostFrame(game);
  },
  act(game, a, power, aim) {
    if (ST.game === game && ST.role === 'guest') {
      send(ST.conn, { k: 'act', a, p: r2(power || 0), aim: aim ? { x: r2(aim.x || 0), y: r2(aim.y || 0), m: r2(aim.m || 0) } : null }); return;
    }
    game.action(a, power, aim);
  },
  leave() { if (!ST.role) return; send(ST.conn, { k: ST.role === 'host' ? 'abort' : 'bye' }); leave(300); },
  _: { snap, guestApply, hostRecv, guestRecv, ST, hostFrame }
};
