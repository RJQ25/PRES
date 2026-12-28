// Draws the numbers and the glow on the screen with WebGL.

const cv = document.getElementById("c"),
  gl = cv.getContext("webgl", { antialias: false, alpha: false });
const DIG = "-/=1%73#80|o+24569"; // all the characters
const EMPTY = 255; // marks a cell with nothing in it
const NUMBERS = [..."0123456789"].map((n) => DIG.indexOf(n)); // the flowers: every digit, mixed
const sh = (t, s) => {
  const o = gl.createShader(t);
  gl.shaderSource(o, s);
  gl.compileShader(o);
  return o;
};
// Program 1 draws one sheet of numbers. Every box starts exactly where the last one ends,
// on whole pixels, so there are never thin lines between them.
const pr = gl.createProgram();
gl.attachShader(
  pr,
  sh(
    gl.VERTEX_SHADER,
    `precision highp float;
attribute vec2 p;attribute vec4 c;
uniform vec2 cell;uniform vec2 off;uniform vec2 res;uniform float wob;uniform float time;
varying vec3 k;varying float d;varying vec4 box;
void main(){
  k=c.rgb;d=floor(c.a*255.+.5);
  vec2 shake=wob*cell*vec2(sin(p.x*12.9+p.y*4.1+time),cos(p.x*7.3-p.y*9.7+time*.8));
  vec2 lo=floor(p*cell+off+shake),hi=floor((p+1.)*cell+off+shake);
  box=vec4(lo,hi);
  gl_Position=d>200.?vec4(2.,2.,2.,1.):vec4((lo+hi)/res-1.,0.,1.);
  gl_PointSize=max(hi.x-lo.x,hi.y-lo.y)+2.;
}`,
  ),
);
gl.attachShader(
  pr,
  sh(
    gl.FRAGMENT_SHADER,
    `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 k;varying float d;varying vec4 box;uniform sampler2D t;uniform float b;
void main(){
  vec2 q=(gl_FragCoord.xy-box.xy)/(box.zw-box.xy);
  if(q.x<0.||q.y<0.||q.x>=1.||q.y>=1.)discard;
  float a=texture2D(t,vec2((q.x+d)/${DIG.length}.,q.y)).r;
  gl_FragColor=vec4(k*(b+(1.-b)*a),1.);
}`,
  ),
);
gl.linkProgram(pr);
// Program 2 floats the finished sheet across the screen as one smooth picture
const ps = gl.createProgram();
gl.attachShader(
  ps,
  sh(
    gl.VERTEX_SHADER,
    `precision highp float;
attribute vec2 p;uniform vec2 full;uniform vec2 screen;uniform vec2 centre;uniform vec4 move;uniform vec3 zoom;uniform vec2 area;varying vec2 u;varying vec2 e;
void main(){
  u=p*.5+.5;
  vec2 a=u*full-(full-screen)*.5-centre;
  e=((a+centre)-zoom.xy*screen)/zoom.z/area;
  float w=1.-a.x*sin(move.w)/1100.;
  a=vec2(a.x*cos(move.w),a.y)/w;
  a=vec2(a.x*cos(move.z)-a.y*sin(move.z),a.x*sin(move.z)+a.y*cos(move.z))+centre+move.xy;
  vec2 n=a/screen*2.-1.;gl_Position=vec4(n.x*w,-n.y*w,0.,w);
}`,
  ),
);
gl.attachShader(
  ps,
  sh(
    gl.FRAGMENT_SHADER,
    `precision mediump float;varying vec2 u;varying vec2 e;uniform sampler2D t;uniform sampler2D outline;uniform float round;uniform vec3 haze;uniform vec2 low;
void main(){
  vec3 k=texture2D(t,u).rgb;
  if(round>0.){
    vec4 o=texture2D(outline,e); // r = her outline, g = the same, very blurred
    float her=smoothstep(.3,.86,o.r); // trims the steps into a soft curve
    k*=mix(1.,her*mix(.6,1.,smoothstep(.45,.9,o.g)),round); // numbers get quieter near the edge
    // a haze that is strongest at the edge and fades away on both sides, so there is no line
    float glow=mix(pow(o.g,1.4),(1.-o.g)*.75,her);
    k+=haze*glow*round*(1.-smoothstep(low.x,low.y,e.y));
  }
  gl_FragColor=vec4(k,1.);
}`,
  ),
);
gl.bindAttribLocation(ps, 0, "p");
gl.linkProgram(ps);
const pg = gl.createProgram(); // the glow: a tiny blurred picture stretched over the screen
gl.attachShader(
  pg,
  sh(
    gl.VERTEX_SHADER,
    `attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x+1.,1.-p.y)*.5;gl_Position=vec4(p,0.,1.);}`,
  ),
);
gl.attachShader(
  pg,
  sh(
    gl.FRAGMENT_SHADER,
    `precision mediump float;varying vec2 u;uniform sampler2D t;uniform float a;uniform vec3 v;void main(){gl_FragColor=vec4(texture2D(t,(u-v.xy)/v.z).rgb*a,1.);}`,
  ),
);
gl.bindAttribLocation(pg, 0, "p");
gl.linkProgram(pg);
const quad = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, quad);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
gl.useProgram(pr);
const U = (n) => gl.getUniformLocation(pr, n),
  ap = gl.getAttribLocation(pr, "p"),
  ac = gl.getAttribLocation(pr, "c");
// Turn on only the inputs a drawing step needs
const useInputs = (...list) => {
  for (let i = 0; i < 4; i++)
    list.includes(i) ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i);
};
gl.enable(gl.BLEND);
gl.blendFunc(gl.ONE, gl.ONE);
let soft, // colours eased from frame to frame
  Base, // the finished picture, reused while nothing moves
  settled = false,
  settledAt = 0,
  shownText = null,
  shown = {}, // what the hidden pictures currently hold
  Hc,
  K,
  F,
  W,
  H,
  dpr,
  cw,
  ch,
  C,
  Rw,
  Z,
  Q,
  G,
  L2,
  TX,
  T = null,
  stageY,
  stageS;

const grid = (w) => {
  // one sheet of character cells, w = cell width in px
  const h = w * 1.5,
    C = Math.ceil(W / w),
    R = Math.ceil(H / h),
    g = new Float32Array(C * R * 2);
  for (let i = 0; i < C * R; i++) {
    g[i * 2] = i % C;
    g[i * 2 + 1] = floor(i / C);
  }
  const o = {
    w,
    h,
    C,
    R,
    n: C * R,
    Q: new Uint8Array(C * R * 4),
    pb: gl.createBuffer(),
    cb: gl.createBuffer(),
    tex: gl.createTexture(),
    light: gl.createTexture(),
    edge: gl.createTexture(),
    gw: Math.ceil(W / 9),
    gh: Math.ceil(H / 9),
  };
  // the hidden picture this sheet is drawn into
  o.tw = Math.ceil((W + MARGIN * 2) * dpr);
  o.th = Math.ceil((H + MARGIN * 2) * dpr);
  o.picture = gl.createTexture();
  o.frame = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, o.picture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, o.tw, o.th, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, o.frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.picture, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  o.shape = new Float32Array(o.n); // which cells are filled, eased over time
  o.e1 = new Float32Array(o.n);
  o.e2 = new Float32Array(o.n);
  o.e8 = new Uint8Array(o.n * 4);
  o.ga = new Float32Array(o.gw * o.gh * 3);
  o.gb = new Float32Array(o.gw * o.gh * 3);
  o.g8 = new Uint8Array(o.gw * o.gh * 3);
  gl.bindBuffer(gl.ARRAY_BUFFER, o.pb);
  gl.bufferData(gl.ARRAY_BUFFER, g, gl.STATIC_DRAW);
  atlas(o.tex, w, h);
  return o;
};
const toss = (o) => {
  if (o) {
    gl.deleteBuffer(o.pb);
    gl.deleteBuffer(o.cb);
    gl.deleteTexture(o.tex);
    gl.deleteTexture(o.light);
    gl.deleteTexture(o.edge);
    gl.deleteTexture(o.picture);
    gl.deleteFramebuffer(o.frame);
  }
};
// Soft light around the numbers: shrink the picture, blur it, and lay it down first
function blurLight(o) {
  const { gw, gh, g8 } = o;
  let a = o.ga,
    b = o.gb;
  a.fill(0);
  const e = (o.w * o.h) / (((W / gw) * H) / gh);
  for (let i = 0; i < o.n; i++) {
    const j = i * 4;
    if (o.Q[j + 3] == EMPTY) continue;
    const x = min(gw - 1, floor((((i % o.C) + 0.5) * o.w * gw) / W)),
      y = min(gh - 1, floor(((floor(i / o.C) + 0.5) * o.h * gh) / H)),
      q = (y * gw + x) * 3;
    for (let c = 0; c < 3; c++) a[q + c] += o.Q[j + c] * e;
  }
  const L = a.length;
  for (let n = 0; n < 5; n++)
    for (const st of [3, gw * 3]) {
      for (let i = 0; i < L; i++)
        b[i] =
          ((i >= 2 * st ? a[i - 2 * st] : 0) +
            2 * (i >= st ? a[i - st] : 0) +
            3 * a[i] +
            2 * (i + st < L ? a[i + st] : 0) +
            (i + 2 * st < L ? a[i + 2 * st] : 0)) /
          9;
      [a, b] = [b, a];
    }
  for (let i = 0; i < L; i++) g8[i] = min(255, a[i]);
  gl.bindTexture(gl.TEXTURE_2D, o.light);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gw, gh, 0, gl.RGB, gl.UNSIGNED_BYTE, g8);
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
}
// The portrait's outline as a soft shape, so its edge is a smooth curve instead of steps
const HAZE = [0.4, 0.24, 0.33]; // colour and strength of the soft light at her edges
function traceOutline(o, ease) {
  const { C, R, n, shape, e8 } = o;
  let a = o.e1,
    b = o.e2;
  for (let i = 0; i < n; i++) a[i] = shape[i] += ((Z[i] > -1e8 ? 1 : 0) - shape[i]) * ease;
  const blur = (across, down) => {
    for (let k = 0; k < across + down; k++) {
      for (let y = 0; y < R; y++)
        for (let x = 0; x < C; x++) {
          const i = y * C + x,
            before = k < across ? (x ? i - 1 : i) : y ? i - C : i,
            after = k < across ? (x < C - 1 ? i + 1 : i) : y < R - 1 ? i + C : i;
          b[i] = (a[before] + 2 * a[i] + a[after]) / 4;
        }
      [a, b] = [b, a];
    }
  };
  blur(4, 2);
  for (let i = 0; i < n; i++) e8[i * 4] = a[i] * 255;
  blur(24, 10);
  for (let i = 0; i < n; i++) e8[i * 4 + 1] = a[i] * 255;
  gl.bindTexture(gl.TEXTURE_2D, o.edge);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, C, R, 0, gl.RGBA, gl.UNSIGNED_BYTE, e8);
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
}
// move = [slide x, slide y, tip, turn] in px and radians, so everything glides smoothly
function drawLight(o, power, move) {
  gl.useProgram(pg);
  gl.bindTexture(gl.TEXTURE_2D, o.light);
  gl.uniform1f(gl.getUniformLocation(pg, "a"), power);
  gl.uniform3f(
    gl.getUniformLocation(pg, "v"),
    view.x + (move[0] / W) * view.z,
    view.y + (move[1] / H) * view.z,
    view.z,
  );
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  useInputs(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
// Draw a sheet of numbers into its own hidden picture (only needed when something changed)
const MARGIN = 40; // extra px around the screen, so floating never shows an edge
function renderSheet(o, back, wob) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, o.frame);
  gl.viewport(0, 0, o.tw, o.th);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.disable(gl.BLEND);
  gl.useProgram(pr);
  useInputs(ap, ac);
  gl.uniform2f(U("cell"), o.w * view.z * dpr, o.h * view.z * dpr);
  gl.uniform2f(U("off"), (view.x * W + MARGIN) * dpr, (view.y * H + MARGIN) * dpr);
  gl.uniform2f(U("res"), o.tw, o.th);
  gl.uniform1f(U("wob"), wob);
  gl.uniform1f(U("time"), clock * 1.7);
  gl.uniform1f(U("b"), back);
  gl.bindTexture(gl.TEXTURE_2D, o.tex);
  gl.bindBuffer(gl.ARRAY_BUFFER, o.pb);
  gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, o.cb);
  gl.bufferData(gl.ARRAY_BUFFER, o.Q, gl.DYNAMIC_DRAW);
  gl.vertexAttribPointer(ac, 4, gl.UNSIGNED_BYTE, true, 0, 0);
  gl.drawArrays(gl.POINTS, 0, o.n);
  gl.enable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, cv.width, cv.height);
}
function drawSheet(o, move, cy, round) {
  const S = (n) => gl.getUniformLocation(ps, n);
  gl.useProgram(ps);
  gl.bindTexture(gl.TEXTURE_2D, o.picture);
  gl.uniform2f(S("full"), o.tw / dpr, o.th / dpr);
  gl.uniform2f(S("screen"), W, H);
  gl.uniform2f(S("centre"), W / 2, cy);
  gl.uniform4f(S("move"), ...move);
  gl.uniform3f(S("zoom"), view.x, view.y, view.z);
  gl.uniform2f(S("area"), o.C * o.w, o.R * o.h);
  gl.uniform1f(S("round"), round);
  gl.uniform3f(S("haze"), ...HAZE);
  gl.uniform2f(S("low"), (stageY + 0.75 * stageS) / (o.R * o.h), (stageY + 1.6 * stageS) / (o.R * o.h)); // no haze under her
  gl.uniform1i(S("outline"), 1);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, o.edge);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  useInputs(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
function atlas(tex, cw, ch) {
  const big = 4; // drawn at 4x so the numbers stay sharp when zoomed in
  const a = document.createElement("canvas"),
    x = a.getContext("2d"),
    gw = max(4, Math.round(cw * dpr * big)),
    gh = max(6, Math.round(ch * dpr * big));
  a.width = gw * DIG.length;
  a.height = gh;
  x.fillStyle = "#000";
  x.fillRect(0, 0, a.width, gh);
  x.fillStyle = "#fff";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = `${gh * 1.02}px Dig,monospace`;
  const fit = min(1.05, (gw * 1.02) / x.measureText("0").width);
  for (let i = 0; i < DIG.length; i++) {
    x.setTransform(fit, 0, 0, 1, (i + 0.5) * gw, gh * 0.54);
    x.fillText(DIG[i], 0, 0);
  }
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a);
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
}
function message(lines, fs) {
  // letters as pixels, later extruded backwards
  const a = document.createElement("canvas"),
    x = a.getContext("2d", { willReadFrequently: true }),
    f = `${fs}px Msg,sans-serif`;
  x.font = f;
  const wd = lines.map((l) => x.measureText(l).width);
  a.width = max(...wd) + 8;
  a.height = lines.length * fs * 0.98 + fs * 0.3;
  x.font = f;
  x.textBaseline = "middle";
  const out = [],
    w = a.width,
    h = a.height;
  lines.forEach((l, i) => {
    x.clearRect(0, 0, w, h);
    const x0 = (w - wd[i]) / 2;
    x.fillText(l, x0, (i + 0.62) * fs * 0.98);
    const cut = l.includes("<3") ? x0 + x.measureText(l.slice(0, l.indexOf("<3"))).width : 1e9;
    const d = x.getImageData(0, 0, w, h).data;
    for (let yy = 0; yy < h; yy += 1.5)
      for (let xx = 0; xx < w; xx += 1.5)
        if (d[(floor(yy) * w + floor(xx)) * 4 + 3] > 120)
          out.push(xx - w / 2, yy - h / 2, xx >= cut ? 1 : 0, R());
  });
  return { p: new Float32Array(out), h, cx: 0, fs };
}
let quality = 3; // sharpness limit, lowered by itself on slower phones
function size() {
  W = innerWidth;
  H = innerHeight;
  dpr = min(quality, devicePixelRatio || 1);
  cv.width = W * dpr;
  cv.height = H * dpr;
  toss(G);
  toss(L2);
  G = grid(W < 600 ? 4.4 : max(5.8, min(7, W / 205))); // bouquet and portrait: raise for bigger numbers
  L2 = grid(W < 600 ? 3.7 : max(4.6, min(5.6, W / 240))); // lettering
  Z = new Float32Array(G.n);
  Hc = Float32Array.from({ length: G.n }, R);
  K = new Uint8Array(G.n);
  Base = new Uint8Array(G.n * 4);
  soft = new Float32Array(G.n * 3);
  settled = false;
  lit = false;
  shownText = null;
  shown = {};
  F = new Float32Array(L2.n * 2);
  gl.viewport(0, 0, cv.width, cv.height);
  const tall = W < 720,
    fs = min(H * (tall ? 0.11 : 0.15), (W - 28) / (tall ? 5.15 : 8.7), 130);
  TX = WORDS.map((w) => message(tall ? w.phone : w.wide, fs));
  T = TX[0];
  for (const w of TX) w.y = H - 74 - w.h / 2; // sits above the button
  const room = H - 74 - T.h - 10;
  stageY = room * 0.5 + 6;
  stageS = min(room / 3.95, W / (tall ? 3.3 : 3.3));
}
