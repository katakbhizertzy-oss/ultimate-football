// Stadium, pitch, goals, ball and helper meshes.  World units: x = pitch length (100..1100), z = pitch width (100..660), y = up.
import { Geo } from './engine.js';

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const UP = [0, 1, 0];

function box(g, x0, y0, z0, x1, y1, z1, col, u = 1, v = 1) {
  const c = col;
  g.flatQuad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 0], [u, v], c, [0, 1, 0]);
  g.flatQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0], [u, v], c.map(k => k * .85), [0, 0, 1]);
  g.flatQuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0], [u, v], c.map(k => k * .8), [0, 0, -1]);
  g.flatQuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [0, 0], [u, v], c.map(k => k * .9), [1, 0, 0]);
  g.flatQuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [0, 0], [u, v], c.map(k => k * .9), [-1, 0, 0]);
}

export function pitchTexture() {
  const [c, x] = cv(1024, 512), sx = 1024 / 1200, sy = 512 / 760;
  x.fillStyle = '#2a6f33'; x.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#2f7a38' : '#276a30'; x.fillRect((50 + i * 100) * sx, 0, 100 * sx, 512); } // mowing stripes (outer apron included)
  x.fillStyle = '#245f2c'; x.fillRect(0, 0, 1024, 90 * sy); x.fillRect(0, 670 * sy, 1024, 90 * sy); x.fillRect(0, 0, 90 * sx, 512); x.fillRect(1110 * sx, 0, 90 * sx, 512);
  for (let i = 0; i < 2600; i++) { x.fillStyle = i % 3 ? 'rgba(180,230,150,.10)' : 'rgba(0,40,10,.12)'; x.fillRect((i * 97) % 1024, (i * 61 + (i * 7) % 13) % 512, 2, 1); }
  x.strokeStyle = '#e9f2dc'; x.lineWidth = 2.4; x.lineCap = 'butt';
  const R = (a, b, w, h) => x.strokeRect(a * sx, b * sy, w * sx, h * sy), E = (cx, cy, r, a0 = 0, a1 = Math.PI * 2) => { x.beginPath(); x.ellipse(cx * sx, cy * sy, r * sx, r * sy, 0, a0, a1); x.stroke(); };
  R(100, 100, 1000, 560); x.beginPath(); x.moveTo(600 * sx, 100 * sy); x.lineTo(600 * sx, 660 * sy); x.stroke(); E(600, 380, 78);
  R(100, 220, 160, 320); R(940, 220, 160, 320); R(100, 305, 58, 150); R(1042, 305, 58, 150);
  E(190, 380, 78, -Math.PI * .35, Math.PI * .35); E(1010, 380, 78, Math.PI * .65, Math.PI * 1.35);
  x.fillStyle = '#eef6e4'; for (const [px, py] of [[600, 380], [190, 380], [1010, 380]]) { x.beginPath(); x.ellipse(px * sx, py * sy, 3 * sx, 3 * sy, 0, 0, 7); x.fill(); }
  for (const [px, py, a] of [[100, 100, 0], [1100, 100, Math.PI / 2], [1100, 660, Math.PI], [100, 660, Math.PI * 1.5]]) E(px, py, 10, a, a + Math.PI / 2);
  return c;
}
function crowdTexture(seed) {
  const [c, x] = cv(64, 32); x.fillStyle = '#2a2d34'; x.fillRect(0, 0, 64, 32);
  const pal = ['#d7ddd1', '#947f69', '#789b78', '#b8705e', '#dfc28b', '#4b6362', '#c23b3b', '#2d5fb8', '#f0d23c', '#e8e8e8'];
  for (let r = 0; r < 8; r++) for (let k = 0; k < 16; k++) {
    const h = ((k * 7 + r * 13 + seed * 5) * 2654435761 >>> 0), col = pal[h % pal.length], px = k * 4, py = r * 4;
    x.fillStyle = '#1b1d22'; x.fillRect(px, py + 2, 4, 2); x.fillStyle = col; x.fillRect(px + 1, py + 1 + ((h >> 5) & 1 && seed ? 1 : 0), 2, 2); x.fillStyle = '#e8b998'; x.fillRect(px + 1, py + ((h >> 5) & 1 && seed ? 1 : 0), 2, 1);
  }
  return c;
}
function adTexture() {
  const [c, x] = cv(128, 16); const txt = ['ULTIMATE FOOTBALL', 'THE BEAUTIFUL GAME', 'NOVA AIR', 'APEX BANK'], col = ['#c2ff58', '#17304f', '#e33a3a', '#f4f4f0'];
  x.font = 'bold 9px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let i = 0; i < 4; i++) { x.fillStyle = col[i]; x.fillRect(i * 32, 0, 32, 16); x.fillStyle = i === 0 || i === 3 ? '#10281c' : '#fff'; x.save(); x.beginPath(); x.rect(i * 32, 0, 32, 16); x.clip(); x.font = 'bold 6px Arial'; x.fillText(txt[i].split(' ')[0], i * 32 + 16, 5); x.fillText(txt[i].split(' ')[1] || '', i * 32 + 16, 12); x.restore(); }
  return c;
}
function netTexture() { const [c, x] = cv(16, 16); x.clearRect(0, 0, 16, 16); x.fillStyle = '#f2f4f0'; for (let i = 0; i < 16; i++) { x.fillRect(i, i, 1, 1); x.fillRect(15 - i, i, 1, 1); } return c; }
function shadowTexture() { const [c, x] = cv(32, 32); const g = x.createRadialGradient(16, 16, 1, 16, 16, 15); g.addColorStop(0, 'rgba(0,12,4,.85)'); g.addColorStop(.6, 'rgba(0,12,4,.6)'); g.addColorStop(1, 'rgba(0,12,4,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return c; }
function dustTexture() { const [c, x] = cv(32, 32); const g = x.createRadialGradient(16, 16, 1, 16, 16, 15); g.addColorStop(0, 'rgba(206,222,150,.95)'); g.addColorStop(.5, 'rgba(160,190,110,.55)'); g.addColorStop(1, 'rgba(120,160,80,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return c; }
function ringTexture() { const [c, x] = cv(32, 32); x.strokeStyle = '#d8ff4a'; x.lineWidth = 3; x.beginPath(); x.arc(16, 16, 12.5, 0, 7); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 1; x.beginPath(); x.arc(16, 16, 14.5, 0, 7); x.stroke(); return c; }

export function buildWorld(eng) {
  const W = { meshes: [], tex: {} };
  const T = (name, cvs, opt) => (W.tex[name] = eng.canvasTexture(cvs, opt));
  T('pitch', pitchTexture()); T('crowd0', crowdTexture(0), { repeat: true }); T('crowd1', crowdTexture(1), { repeat: true }); T('ad', adTexture(), { repeat: true }); T('net', netTexture(), { repeat: true });
  T('shadow', shadowTexture()); T('ring', ringTexture()); T('dust', dustTexture());
  // pitch: subdivided so the affine texture warping and vertex snapping show up like on the real console
  let g = new Geo(); const NX = 12, NZ = 8;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
    const x0 = i * 100, x1 = x0 + 100, z0 = j * 95, z1 = z0 + 95;
    g.flatQuad([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], [x0 / 1200, z0 / 760], [x1 / 1200, z1 / 760], [1, 1, 1], UP);
  }
  W.pitch = eng.mesh(g);
  // surroundings: apron + stands (ring), ad boards, goals, flags, light towers
  g = new Geo(); // concrete / apron beyond the grass texture
  g.flatQuad([-600, -4, 1500], [1800, -4, 1500], [1800, -4, -600], [-600, -4, -600], [0, 0], [1, 1], [.18, .2, .2], UP);
  W.ground = eng.mesh(g);
  const standG = [new Geo(), new Geo()]; // two crowd frames
  const stand = (a, b, c, d, rep) => { // a,b = base edge (low) ; c,d = top edge ; flat quad in each frame
    for (const gg of standG) gg.flatQuad(a, b, c, d, [0, 0], rep, [1, 1, 1], [0, .6, .8]);
  };
  const H = 120, step = 40;
  // far side (z small), near side (z large; low), left/right ends
  const sideStand = (zBase, dir, hgt, depth, x0, x1) => { // dir: -1 = extends toward -z
    const zt = zBase + dir * depth;
    for (const gg of standG) gg.flatQuad(dir < 0 ? [x1, 6, zBase] : [x0, 6, zBase], dir < 0 ? [x0, 6, zBase] : [x1, 6, zBase], dir < 0 ? [x0, hgt, zt] : [x1, hgt, zt], dir < 0 ? [x1, hgt, zt] : [x0, hgt, zt], [0, 0], [(x1 - x0) / 36, hgt / 24], [1, 1, 1], dir < 0 ? [0, .6, .8] : [0, .8, -.6]);
  };
  sideStand(60, -1, H, 200, -60, 1260); sideStand(800, 1, 50, 120, -60, 1260);
  for (const gg of standG) { // end stands
    gg.flatQuad([30, 6, 80], [30, 6, 780], [-170, H - 20, 780], [-170, H - 20, 80], [0, 0], [20, 5], [1, 1, 1], [.6, .6, 0]);
    gg.flatQuad([1170, 6, 780], [1170, 6, 80], [1370, H - 20, 80], [1370, H - 20, 780], [0, 0], [20, 5], [1, 1, 1], [-.6, .6, 0]);
  }
  W.stand = standG.map(gg => eng.mesh(gg));
  g = new Geo(); // concrete walls under the crowd + roof edge strips
  box(g, -60, 0, 52, 1260, 7, 60, [.55, .56, .55]); box(g, -60, 0, 800, 1260, 4, 808, [.55, .56, .55]);
  box(g, 22, 0, 52, 30, 7, 808, [.55, .56, .55]); box(g, 1170, 0, 52, 1178, 7, 808, [.55, .56, .55]);
  W.walls = eng.mesh(g);
  g = new Geo(); // advertising boards
  const board = (x0, z0, x1, z1, nrm) => g.flatQuad([x0, 0, z0], [x1, 0, z1], [x1, 9, z1], [x0, 9, z0], [0, 0], [Math.hypot(x1 - x0, z1 - z0) / 64, 1], [1, 1, 1], nrm);
  board(1110, 88, 90, 88, [0, 0, 1]); board(90, 672, 1110, 672, [0, 0, -1]);
  W.ads = eng.mesh(g);
  // goals (posts radius ~1.3, crossbar at 34, depth 25)
  g = new Geo(); const post = [.96, .97, .95];
  for (const [gx, dir] of [[100, -1], [1100, 1]]) {
    const back = gx + dir * 25, cy = 380;
    for (const z of [cy - 66, cy + 66]) { box(g, gx - 1.3, 0, z - 1.3, gx + 1.3, 34, z + 1.3, post); box(g, back - .6, 0, z - .6, back + .6, 26, z + .6, [.8, .82, .8]); }
    box(g, gx - 1.3, 32.7, cy - 66, gx + 1.3, 35.3, cy + 66, post);
    box(g, Math.min(gx, back), 26 - .4, cy - 66, Math.max(gx, back), 26 + .4, cy + 66, [.8, .82, .8]);
    box(g, gx - 1.3, 34, cy - 66, back + .6 * dir, 35, cy - 65, [.8, .82, .8]);
  }
  W.goals = eng.mesh(g);
  g = new Geo(); const NU = 9, NV = 5;
  for (const [gx, dir] of [[100, -1], [1100, 1]]) {
    const back = gx + dir * 25, cy = 380, c = [1, 1, 1];
    g.flatQuad([back, 0, cy - 66], [back, 0, cy + 66], [back, 26, cy + 66], [back, 26, cy - 66], [0, 0], [NU, NV], c, [-dir, 0, 0]);
    g.flatQuad([gx, 34, cy - 66], [back, 26, cy - 66], [back, 26, cy + 66], [gx, 34, cy + 66], [0, 0], [NU, 3], c, [0, 1, 0]);
    for (const z of [cy - 66, cy + 66]) g.flatQuad([gx, 0, z], [back, 0, z], [back, 26, z], [gx, 34, z], [0, 0], [3, 3], c, [0, 0, z < cy ? 1 : -1]);
  }
  W.nets = eng.mesh(g);
  // corner flags
  g = new Geo(); for (const [x, z] of [[100, 100], [1100, 100], [100, 660], [1100, 660]]) { box(g, x - .4, 0, z - .4, x + .4, 14, z + .4, [.95, .95, .9]); box(g, x, 10, z - 3.5, x + 0.3, 14, z + .3, [.95, .78, .1]); }
  W.flags = eng.mesh(g);
  // light towers + sky dome (vertex gradient, unlit)
  g = new Geo(); for (const [x, z] of [[-110, 20], [1310, 20], [-110, 840], [1310, 840]]) { box(g, x - 3, 0, z - 3, x + 3, 330, z + 3, [.55, .58, .6]); box(g, x - 28, 330, z - 6, x + 28, 362, z + 6, [.9, .9, .82]); }
  W.towers = eng.mesh(g);
  g = new Geo(); const SK = 14, top = [.20, .38, .72], hor = [.74, .85, .94], below = [.4, .5, .55], R = 3200;
  for (let i = 0; i < SK; i++) {
    const a0 = i / SK * Math.PI * 2, a1 = (i + 1) / SK * Math.PI * 2;
    const ring = (h, y, c) => [[600 + Math.cos(a0) * R, y, 380 + Math.sin(a0) * R, c], [600 + Math.cos(a1) * R, y, 380 + Math.sin(a1) * R, c]];
    const rows = [[-300, below], [0, hor], [500, [.5, .68, .88]], [1500, top], [3000, top]];
    for (let r = 0; r < rows.length - 1; r++) {
      const [y0, c0] = rows[r], [y1, c1] = rows[r + 1];
      const a = g.vert(600 + Math.cos(a0) * R, y0, 380 + Math.sin(a0) * R, 0, -1, 0, 0, 0, ...c0), b = g.vert(600 + Math.cos(a1) * R, y0, 380 + Math.sin(a1) * R, 0, -1, 0, 0, 0, ...c0);
      const c = g.vert(600 + Math.cos(a1) * R, y1, 380 + Math.sin(a1) * R, 0, -1, 0, 0, 0, ...c1), d = g.vert(600 + Math.cos(a0) * R, y1, 380 + Math.sin(a0) * R, 0, -1, 0, 0, 0, ...c1); g.quad(a, b, c, d);
    }
  }
  W.sky = eng.mesh(g);
  // ball: once-subdivided icosahedron, black pentagon patches around the 12 original vertices
  W.ball = eng.mesh(buildBall());
  // blob shadow + selection ring (flat unit quads) + selection arrow
  g = new Geo(); g.flatQuad([-1, 0, 1], [1, 0, 1], [1, 0, -1], [-1, 0, -1], [0, 0], [1, 1], [1, 1, 1], UP); W.quad = eng.mesh(g);
  g = new Geo(); { const s = 2.6, h = 5, c = [.72, 1, .23]; const t = [[0, 0, 0], [s, h, 0], [0, h, s], [-s, h, 0], [0, h, -s]];
    const f = (a, b, d) => { const n = [0, .6, 0]; const i0 = g.vert(...t[a], ...n, 0, 0, ...c), i1 = g.vert(...t[b], ...n, 0, 0, ...c), i2 = g.vert(...t[d], ...n, 0, 0, ...c); g.tri(i0, i1, i2); };
    f(0, 1, 2); f(0, 2, 3); f(0, 3, 4); f(0, 4, 1); f(1, 4, 3); f(1, 3, 2); } W.arrow = eng.mesh(g);

  // Architectural stadium rebuild: upper bowl, roof canopy, exposed trusses and lighting rigs.
  // The pitch and all club/kit textures remain untouched.
  g = new Geo();
  const concrete=[.34,.38,.40], dark=[.075,.095,.115], metal=[.48,.55,.60], roof=[.70,.76,.79];
  // Upper seating bowl: four continuous elevated banks around the pitch.
  const tier=(a,b,c,d,rep,col)=>g.flatQuad(a,b,c,d,[0,0],rep,col,[0,.65,.76]);
  tier([-90,112,36],[1290,112,36],[1290,190,-165],[-90,190,-165],[34,8],[.78,.82,.84]);
  tier([-90,112,824],[1290,112,824],[1290,168,1010],[-90,168,1010],[34,7],[.72,.77,.80]);
  tier([-75,110,40],[-75,110,820],[-260,182,820],[-260,182,40],[20,8],[.76,.80,.82]);
  tier([1275,110,820],[1275,110,40],[1460,182,40],[1460,182,820],[20,8],[.76,.80,.82]);
  // Repeated structural ribs and cross braces, not a flat billboard roof.
  for(let x=-70;x<=1270;x+=110){
    box(g,x,176,-185,x+8,188,-150,metal);
    box(g,x,176,995,x+8,188,1030,metal);
    box(g,x,112,40,x+5,186,40+5,dark);
    box(g,x,112,820,x+5,170,825,dark);
    // roof cantilevers toward the pitch
    box(g,x,182,-165,x+7,194,70,roof);
    box(g,x,160,824,x+7,178,1035,roof);
  }
  for(let z=80;z<=780;z+=100){
    box(g,-260,176,z,-220,188,z+7,metal);
    box(g,1420,176,z,1460,188,z+7,metal);
    box(g,-255,180,z,-45,192,z+5,roof);
    box(g,1245,180,z,1455,192,z+5,roof);
  }
  // Inner fascia ribbons and LED score/advertising band around all four sides.
  const fascia=[.035,.075,.105];
  box(g,-75,105,44,1275,116,55,fascia);
  box(g,-75,105,805,1275,116,816,fascia);
  box(g,34,105,55,45,116,805,fascia);
  box(g,1155,105,55,1166,116,805,fascia);
  // Light gantries with multiple luminous panels on the roof edge.
  const lamp=[.98,.96,.82];
  for(const x of [-115,1310]) for(const z of [-115,930]){
    box(g,x-5,185,z-5,x+5,310,z+5,metal);
    box(g,x-48,305,z-9,x+48,318,z+9,dark);
    for(let i=0;i<8;i++) box(g,x-42+i*12,309,z-7,x-34+i*12,315,z+7,lamp);
  }
  W.roof=eng.mesh(g);
  // Pitch-side LED ribbon texture with high-contrast repeated panels.
  const [led,lc]=cv(512,32); lc.fillStyle='#071521';lc.fillRect(0,0,512,32);
  const words=['ULTIMATE FOOTBALL','PLAY WITH PASSION','THE BEAUTIFUL GAME','UF 3D'];
  for(let i=0;i<16;i++){lc.fillStyle=i%2?'#b7ef4c':'#e8f4ff';lc.fillRect(i*32,2,30,28);lc.fillStyle='#071521';lc.font='bold 5px Arial';lc.textAlign='center';lc.fillText(words[i%4],i*32+15,18);}
  T('led',led,{repeat:true});
  g=new Geo();
  const ledBoard=(x0,z0,x1,z1,n)=>g.flatQuad([x0,10,z0],[x1,10,z1],[x1,18,z1],[x0,18,z0],[0,0],[Math.hypot(x1-x0,z1-z0)/80,1],[1,1,1],n);
  ledBoard(1110,88,90,88,[0,0,1]); ledBoard(90,672,1110,672,[0,0,-1]);
  W.led=eng.mesh(g);
  return W;
}
function buildBall() {
  const t = (1 + Math.sqrt(5)) / 2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => { const l = Math.hypot(...v); return v.map(x => x / l); });
  const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const g = new Geo(), mid = (a, b) => { const m = a.map((x, i) => x + b[i]); const l = Math.hypot(...m); return m.map(x => x / l); };
  const R = 3.6, tri = (a, b, c, black) => { const col = black ? [.08, .08, .1] : [.97, .97, .95], n = a.map((x, i) => x + b[i] + c[i]), l = Math.hypot(...n), nn = n.map(x => x / l); const i0 = g.vert(a[0] * R, a[1] * R, a[2] * R, ...nn, 0, 0, ...col), i1 = g.vert(b[0] * R, b[1] * R, b[2] * R, ...nn, 0, 0, ...col), i2 = g.vert(c[0] * R, c[1] * R, c[2] * R, ...nn, 0, 0, ...col); g.tri(i0, i1, i2); };
  for (const [i, j, k] of F) { const a = V[i], b = V[j], c = V[k], ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); tri(a, ab, ca, 1); tri(b, bc, ab, 1); tri(c, ca, bc, 1); tri(ab, bc, ca, 0); }
  return g;
}
