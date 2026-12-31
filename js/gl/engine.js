// Lightweight WebGL1 engine with scalable HD stadium rendering:
//  - scene is rendered to a scalable framebuffer with high-quality linear upscaling
//  - HD player meshes retain perspective-correct texture mapping
//  - configurable post-process color grading
//  - per-pixel material lighting, specular response and distance fog
//  - GPU skinning (2 bones per vertex) for animated player bodies
import { mat4 } from './math.js';

export const MAX_BONES = 13;
const STRIDE = 14 * 4; // pos3 nrm3 uv2 col3 bone3

const VS = `
precision highp float;
attribute vec3 aPos; attribute vec3 aNrm; attribute vec2 aUV; attribute vec3 aCol; attribute vec3 aBone;
uniform mat4 uBones[${MAX_BONES}];
uniform mat4 uModel, uView, uProj;
uniform vec2 uRes; uniform float uSnap;
uniform vec3 uLight; uniform float uAmb; uniform vec3 uTint;
uniform float uFogNear, uFogFar; uniform float uSky; uniform float uHD; uniform vec3 uEye; uniform float uFat;
varying vec3 vUVW; varying vec3 vCol; varying float vFog; varying vec3 vN; varying vec3 vVD; varying vec3 vVN; varying float vAO;
void main(){
  mat4 sk = uBones[int(aBone.x + .5)] * aBone.z + uBones[int(aBone.y + .5)] * (1.0 - aBone.z);
  vec3 P = aPos;
  if (abs(uFat) > .0001) {
    float m = smoothstep(.10, .30, aPos.y) * (1.0 - smoothstep(1.50, 1.60, aPos.y));
    if ((abs(aBone.x - 4.0) < .5 || abs(aBone.x - 6.0) < .5) && aPos.y < .96) m = 0.0;
    float belly = max(aNrm.z, 0.0) * exp(-pow((aPos.y - 1.06) / .13, 2.0));
    P += aNrm * uFat * m + vec3(0.0, 0.0, 1.0) * uFat * 1.1 * belly * step(0.0, uFat);
  }
  vec4 w = uModel * (sk * vec4(P, 1.0));
  vec3 n = (uModel * (sk * vec4(aNrm, 0.0))).xyz;
  vec4 v = uView * w;
  vec4 c = uProj * v;
  vec2 ndc = c.xy / c.w;
  vec2 s = (ndc * .5 + .5) * uRes;
  if (uHD < .5) s = floor(s * uSnap + .5) / uSnap;   // PS1 vertex snapping (off for HD models)
  c.xy = ((s / uRes - .5) * 2.0) * c.w;
  gl_Position = c;
  float cw = mix(c.w, 1.0, uHD);
  vUVW = vec3(aUV * cw, cw);                         // affine mapping for the PS1 look, perspective-correct for HD
  vec3 nn = normalize(n);
  float d = dot(nn, uLight);
  float l = max(d, 0.0) * .75 + clamp(d * .5 + .5, 0.0, 1.0) * .25;          // soft wrap lighting
  vec3 amb = mix(vec3(.44, .50, .42), vec3(.80, .88, 1.0), nn.y * .5 + .5) * uAmb;  // sky/ground bounce
  vec3 sun = vec3(1.0, .94, .80) * (1.0 - uAmb) * 1.4 * l;
  vCol = aCol * mix(amb + sun, vec3(1.0), uSky) * uTint;
  vN = nn; vVD = uEye - w.xyz; vVN = (uView * vec4(nn, 0.0)).xyz; vAO = aCol.r;
  vFog = uSky > .5 ? 0.0 : clamp((length(v.xyz) - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
}`;

const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uTex; uniform vec3 uFogCol; uniform float uAlpha; uniform float uBlend;
uniform float uHD; uniform float uSpec; uniform float uShine; uniform vec3 uLight; uniform float uAmb; uniform vec3 uTint;
varying vec3 vUVW; varying vec3 vCol; varying float vFog; varying vec3 vN; varying vec3 vVD; varying vec3 vVN; varying float vAO;
float bayer(vec2 p){
  vec2 q = floor(mod(p, 4.0));
  vec4 r = q.y < .5 ? vec4(0., 8., 2., 10.) : q.y < 1.5 ? vec4(12., 4., 14., 6.) : q.y < 2.5 ? vec4(3., 11., 1., 9.) : vec4(15., 7., 13., 5.);
  float v = q.x < .5 ? r.x : q.x < 1.5 ? r.y : q.x < 2.5 ? r.z : r.w;
  return (v + .5) / 16.0;
}
void main(){
  vec4 t = texture2D(uTex, vUVW.xy / vUVW.z);
  if (uBlend < .5 && t.a < .5) discard;
  if (uHD > .5) {
    vec3 n = normalize(vN); vec3 vd = normalize(vVD);
    float d = dot(n, uLight);
    float diff = clamp(d * .5 + .5, 0.0, 1.0); diff = diff * diff * .5 + max(d, 0.0) * .5;
    vec3 amb = mix(vec3(.56, .50, .45), vec3(.84, .88, .98), n.y * .5 + .5) * uAmb;
    vec3 sun = vec3(1.0, .95, .82) * (1.0 - uAmb) * 1.5 * diff;
    float rim = pow(1.0 - max(normalize(vVN).z, 0.0), 3.0);
    vec3 lit = (amb + sun) * vAO + rim * vec3(.07, .09, .12) * (.5 + .5 * n.y);
    float sp = pow(max(dot(n, normalize(uLight + vd)), 0.0), uShine) * uSpec * (.4 + .6 * max(d, 0.0));
    vec3 hc = t.rgb * lit * uTint + sp * vec3(1.0, .96, .88);
    hc = mix(hc, uFogCol, vFog);
    hc = hc * (1.04 + .0 * hc) ; hc = hc * hc * (3.0 - 2.0 * hc) * .22 + hc * .78;
    gl_FragColor = vec4(hc, 1.0); return;
  }
  vec3 col = mix(t.rgb * vCol, uFogCol, vFog);
  float g = dot(col, vec3(.299, .587, .114));
  col = mix(vec3(g), col, 1.14);                              // richer colour
  col = col * col * (3.0 - 2.0 * col) * .35 + col * .65;      // gentle S-curve contrast
  col = floor(col * 96.0 + bayer(gl_FragCoord.xy)) / 96.0;    // fine dither only, no more banding
  gl_FragColor = vec4(col, uBlend > .5 ? t.a * uAlpha : 1.0);
}`;

const PVS = `attribute vec2 aP; varying vec2 vT; void main(){ vT = aP * .5 + .5; gl_Position = vec4(aP, 0., 1.); }`;
const PFS = `precision mediump float; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uStyle; varying vec2 vT;
float lu(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
void main(){
  vec3 c = texture2D(uTex, vT).rgb;
  vec3 nw = texture2D(uTex, vT + vec2(-1., -1.) * uTexel).rgb, ne = texture2D(uTex, vT + vec2(1., -1.) * uTexel).rgb;
  vec3 sw = texture2D(uTex, vT + vec2(-1., 1.) * uTexel).rgb, se = texture2D(uTex, vT + vec2(1., 1.) * uTexel).rgb;
  float lc = lu(c), lnw = lu(nw), lne = lu(ne), lsw = lu(sw), lse = lu(se);
  float lmin = min(lc, min(min(lnw, lne), min(lsw, lse))), lmax = max(lc, max(max(lnw, lne), max(lsw, lse)));
  vec2 dir = vec2(-((lnw + lne) - (lsw + lse)), ((lnw + lsw) - (lne + lse)));
  float red = max((lnw + lne + lsw + lse) * .03125, 1.0 / 128.0), rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + red);
  dir = clamp(dir * rcp, vec2(-8.), vec2(8.)) * uTexel;
  vec3 a = .5 * (texture2D(uTex, vT + dir * (1.0 / 3.0 - .5)).rgb + texture2D(uTex, vT + dir * (2.0 / 3.0 - .5)).rgb);
  vec3 b = a * .5 + .25 * (texture2D(uTex, vT + dir * -.5).rgb + texture2D(uTex, vT + dir * .5).rgb);
  float lb = lu(b); c = (lb < lmin || lb > lmax) ? a : b;
  vec3 n = texture2D(uTex, vT + vec2(0., uTexel.y)).rgb + texture2D(uTex, vT - vec2(0., uTexel.y)).rgb + texture2D(uTex, vT + vec2(uTexel.x, 0.)).rgb + texture2D(uTex, vT - vec2(uTexel.x, 0.)).rgb;
  c = clamp(c + (c - n * .25) * .25, 0., 1.);
  vec2 d = vT - .5; c *= 1.0 - dot(d, d) * (uStyle > 1.5 ? .12 : .22);
  if (uStyle < .5) { float y = lu(c); c = mix(vec3(y), c, 1.12); }
  else if (uStyle > 1.5) { c = pow(max(c, vec3(0.0)), vec3(.94)); c = c * (1.08 - .08 * c); }
  else { c = pow(max(c, vec3(0.0)), vec3(.98)); }
  gl_FragColor = vec4(c, 1.);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error('Shader: ' + gl.getShaderInfoLog(s));
  return s;
}
function program(gl, vs, fs) {
  const p = gl.createProgram(); gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('Link: ' + gl.getProgramInfoLog(p));
  return p;
}

// Geometry accumulator: build with add(), then Mesh.fromGeo().
export class Geo {
  constructor() { this.v = []; this.i = []; }
  get count() { return this.v.length / 14; }
  vert(px, py, pz, nx, ny, nz, u, v, r = 1, g = 1, b = 1, b0 = 0, b1 = 0, w = 1) { this.v.push(px, py, pz, nx, ny, nz, u, v, r, g, b, b0, b1, w); return this.count - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  // flat quad (CCW seen from the normal side), uv in 0..1 of a texture (u0,v0)-(u1,v1)
  flatQuad(p0, p1, p2, p3, uv0, uv1, col = [1, 1, 1], n = null) {
    if (!n) { const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2], bx = p3[0] - p0[0], by = p3[1] - p0[1], bz = p3[2] - p0[2]; n = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l); }
    const [r, g, b] = col;
    const a0 = this.vert(...p0, ...n, uv0[0], uv1[1], r, g, b), a1 = this.vert(...p1, ...n, uv1[0], uv1[1], r, g, b), a2 = this.vert(...p2, ...n, uv1[0], uv0[1], r, g, b), a3 = this.vert(...p3, ...n, uv0[0], uv0[1], r, g, b);
    this.quad(a0, a1, a2, a3);
  }
}

export class Mesh {
  constructor(gl, geo) {
    this.gl = gl; this.n = geo.i.length;
    this.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(geo.v), gl.STATIC_DRAW);
    this.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(geo.i), gl.STATIC_DRAW);
  }
}

export class Engine {
  constructor(canvas) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false })
      || canvas.getContext('experimental-webgl');
    if (!gl) throw Error('WebGL tidak tersedia di browser ini');
    this.gl = gl; this.canvas = canvas;
    this.prog = program(gl, VS, FS); this.post = program(gl, PVS, PFS);
    const u = {}; const n = gl.getProgramParameter(this.prog, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(this.prog, i); const name = a.name.replace('[0]', ''); u[name] = gl.getUniformLocation(this.prog, a.name); }
    this.u = u; this.a = { pos: gl.getAttribLocation(this.prog, 'aPos'), nrm: gl.getAttribLocation(this.prog, 'aNrm'), uv: gl.getAttribLocation(this.prog, 'aUV'), col: gl.getAttribLocation(this.prog, 'aCol'), bone: gl.getAttribLocation(this.prog, 'aBone') };
    this.quadVB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVB); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.rw = 0; this.rh = 0; this.fbo = null; this.view = mat4.create(); this.proj = mat4.create();
    this.ident = new Float32Array(16 * MAX_BONES); for (let i = 0; i < MAX_BONES; i++) this.ident[i * 16] = this.ident[i * 16 + 5] = this.ident[i * 16 + 10] = this.ident[i * 16 + 15] = 1;
    this.white = this.texture(1, 1, new Uint8Array([255, 255, 255, 255]));
    this.light = [0.45, 0.8, 0.35]; this.amb = 0.58; this.fog = { col: [0.62, 0.76, 0.88], near: 520, far: 1700 }; this.snap = 4;
    this.lostCtx = false;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lostCtx = true; });
    canvas.addEventListener('webglcontextrestored', () => { location.reload(); });
  }
  texture(w, h, data, { repeat = false, smooth = false } = {}) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    if (data instanceof Uint8Array) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, data);
    if (smooth) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      const ax = gl.getExtension('EXT_texture_filter_anisotropic'); if (ax) gl.texParameterf(gl.TEXTURE_2D, ax.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
    else { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); }
    const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return t;
  }
  // upload a canvas as a texture (replaces `old` when given)
  canvasTexture(cv, opts) { return this.texture(cv.width, cv.height, cv, opts); }
  updateTexture(t, cv) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); }
  mesh(geo) { return new Mesh(this.gl, geo); }
  free(tex) { if (tex) this.gl.deleteTexture(tex); }

  // Internal render resolution scales with the selected graphics preset.
  setTarget(height) {
    const gl = this.gl, cw = this.canvas.width, ch = this.canvas.height;
    const rh = Math.max(120, Math.min(height, ch)), rw = Math.max(160, Math.round(rh * cw / ch));
    if (rw === this.rw && rh === this.rh && this.fbo) return;
    this.rw = rw; this.rh = rh;
    if (this.fbo) { gl.deleteFramebuffer(this.fbo); gl.deleteTexture(this.fbTex); gl.deleteRenderbuffer(this.fbDepth); }
    this.fbTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.fbTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, rw, rh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.fbDepth = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.fbDepth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, rw, rh);
    this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.fbTex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.fbDepth);
  }

  begin(clear, fovy, near, far, eye, target) {
    const gl = this.gl, u = this.u;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.rw, this.rh);
    gl.clearColor(clear[0], clear[1], clear[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW);
    gl.useProgram(this.prog);
    mat4.perspective(this.proj, fovy, this.rw / this.rh, near, far); mat4.lookAt(this.view, eye[0], eye[1], eye[2], target[0], target[1], target[2]);
    gl.uniformMatrix4fv(u.uView, false, this.view); gl.uniformMatrix4fv(u.uProj, false, this.proj);
    gl.uniform2f(u.uRes, this.rw, this.rh); gl.uniform1f(u.uSnap, this.snap); gl.uniform3f(u.uEye, eye[0], eye[1], eye[2]);
    const L = this.light, l = Math.hypot(...L); gl.uniform3f(u.uLight, L[0] / l, L[1] / l, L[2] / l); gl.uniform1f(u.uAmb, this.amb);
    gl.uniform3f(u.uFogCol, ...this.fog.col); gl.uniform1f(u.uFogNear, this.fog.near); gl.uniform1f(u.uFogFar, this.fog.far);
    gl.uniform1i(u.uTex, 0); gl.uniform1f(u.uSky, 0); gl.uniform3f(u.uTint, 1, 1, 1); gl.uniform1f(u.uBlend, 0); gl.uniform1f(u.uAlpha, 1);
    gl.uniformMatrix4fv(u.uBones, false, this.ident);
    gl.enableVertexAttribArray(this.a.pos); gl.enableVertexAttribArray(this.a.nrm); gl.enableVertexAttribArray(this.a.uv); gl.enableVertexAttribArray(this.a.col); gl.enableVertexAttribArray(this.a.bone);
  }
  // opts: bones (Float32Array 13*16) | null, tint, sky, blend/alpha, cull(false) to draw two-sided, depthWrite
  draw(mesh, tex, model, o = {}) {
    const gl = this.gl, u = this.u, a = this.a;
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ib);
    gl.vertexAttribPointer(a.pos, 3, gl.FLOAT, false, STRIDE, 0); gl.vertexAttribPointer(a.nrm, 3, gl.FLOAT, false, STRIDE, 12);
    gl.vertexAttribPointer(a.uv, 2, gl.FLOAT, false, STRIDE, 24); gl.vertexAttribPointer(a.col, 3, gl.FLOAT, false, STRIDE, 32); gl.vertexAttribPointer(a.bone, 3, gl.FLOAT, false, STRIDE, 44);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex || this.white);
    gl.uniformMatrix4fv(u.uModel, false, model || this.ident.subarray(0, 16));
    gl.uniformMatrix4fv(u.uBones, false, o.bones || this.ident);
    const t = o.tint || NO_TINT; gl.uniform3f(u.uTint, t[0], t[1], t[2]);
    gl.uniform1f(u.uSky, o.sky ? 1 : 0); gl.uniform1f(u.uHD, o.hd ? 1 : 0); gl.uniform1f(u.uFat, o.fat || 0); gl.uniform1f(u.uSpec, o.spec || 0); gl.uniform1f(u.uShine, o.shine || 20);
    const blend = !!o.blend; gl.uniform1f(u.uBlend, blend ? 1 : 0); gl.uniform1f(u.uAlpha, o.alpha == null ? 1 : o.alpha);
    if (blend) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND);
    gl.depthMask(o.depthWrite !== false && !blend);
    if (o.cull === false) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE);
    gl.drawElements(gl.TRIANGLES, mesh.n, gl.UNSIGNED_SHORT, 0);
  }
  // Upscale the scene target and apply the selected color grade.
  present() {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.useProgram(this.post);
    for (const k of Object.values(this.a)) gl.disableVertexAttribArray(k);
    const pa = gl.getAttribLocation(this.post, 'aP');
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVB); gl.enableVertexAttribArray(pa); gl.vertexAttribPointer(pa, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fbTex); gl.uniform1i(gl.getUniformLocation(this.post, 'uTex'), 0); gl.uniform2f(gl.getUniformLocation(this.post, 'uTexel'), 1 / this.rw, 1 / this.rh);
    gl.uniform1f(gl.getUniformLocation(this.post, 'uStyle'), this.shaderStyle == null ? 1.0 : this.shaderStyle);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disableVertexAttribArray(pa);
  }
}
const NO_TINT = [1, 1, 1];
