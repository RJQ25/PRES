// Works out where every number is on each frame: floating, changing shape and scattering into layers.

const LAYERS = 6; // how many layers the numbers scatter into when dragged
const SPREAD = 0.105; // how far apart the layers go
const OUTSIDE = 0.055; // share of the numbers that fly out
const GLOW = 0.42; // soft light when floating (0 is none, 1 is very bright)
const GLOW_DRAG = 0.58; // light while dragging

// Random timing, flight direction and layer for every number
const Dl = new Float32Array(N),
  Bu = new Float32Array(N * 3),
  Ly = new Uint8Array(N);
for (let i = 0; i < N; i++) {
  Dl[i] = R();
  const a = R() * 2 * PI,
    z = R() * 2 - 1,
    r = sqrt(1 - z * z) * (0.6 + R() * 1.6);
  Bu[i * 3] = r * cos(a);
  Bu[i * 3 + 1] = z * 1.5 + 0.4;
  Bu[i * 3 + 2] = r * sin(a);
  Ly[i] = R() < OUTSIDE ? 1 + floor(R() * LAYERS) : 0;
}
const Rot = [],
  lagTurn = new Float32Array(LAYERS + 1),
  lagTilt = new Float32Array(LAYERS + 1).fill(0.18);

const CAM = 7;
// Put one point into the character grid, if nothing is in front of it
function plot(sx, sy, z, r, g, b, mt, layer) {
  const c = floor(sx / G.w),
    w = floor(sy / G.h);
  if (c < 0 || w < 0 || c >= G.C || w >= G.R) return;
  if (holo > 0 && !layer) {
    // the middle turns see-through
    const k = K[w * G.C + c];
    if (k && z > mix(1.9, k == 1 ? 0.3 : -0.3, holo)) return;
    const d = holo * (1 - m) * max(0, min(1, 0.45 - z * 0.7)); // deeper = bluer and dimmer
    r = mix(r, 90, d * 0.55);
    g = mix(g, 190, d * 0.55);
    b = mix(b, 255, d * 0.55);
    const dim = 1 - d * 0.35;
    r *= dim;
    g *= dim;
    b *= dim;
  }
  const i = w * G.C + c;
  if (mt) {
    if (z <= Z[i]) return;
  } else if (z <= Z[i] - 0.09) return;
  if (!mt && z < Z[i] + 0.09) {
    const j = i * 4;
    r = (r + G.Q[j] * 2) / 3;
    g = (g + G.Q[j + 1] * 2) / 3;
    b = (b + G.Q[j + 2] * 2) / 3;
    z = max(z, Z[i]);
  } // skin and hair: blend, so eyes and lips survive
  Z[i] = z;
  const l = (r * 0.35 + g * 0.5 + b * 0.15) / 255,
    j = i * 4,
    Q = G.Q,
    f = mt ? max(0.2, min(1.25, 0.84 + z * 0.5)) : max(0.72, min(1.1, 0.98 + z * 0.3)); // depth: near things bright, far ones dim
  Q[j] = min(255, r * f);
  Q[j + 1] = min(255, g * f);
  Q[j + 2] = min(255, b * f);
  // stems are made of 1s, everything else mixes all the digits
  Q[j + 3] = NUMBERS[mt == 6 ? 1 : floor(Hc[i] * 10)];
}
// Work out which number lands in every cell
function placeNumbers(t, dt, intro, cx) {
  const Q = G.Q,
    C = G.C,
    Rw = G.R;
  Z.fill(-1e9);
  if (holo > 0) {
    const c1 = mix(0.72, 1, m),
      c2 = mix(0.88, 1, m);
    for (let i = 0; i < G.n; i++) {
      const v = (Hc[i] + t * (0.04 + 0.12 * Hc[(i * 7) % G.n])) % 1;
      K[i] = v < c1 ? 0 : v < c2 ? 1 : 2;
    }
  }
  for (let i = 0; i < C * Rw; i++) Q[i * 4 + 3] = 255;
  const sway3d = still ? 0 : 0.36 * sin(t * 0.6) * (1 - 0.8 * holo) * (1 - 0.75 * min(1, view.z - 1));
  // Outer layers follow the finger later than inner ones
  for (let k = 0; k <= LAYERS; k++) {
    const f = 1 - Math.exp(-dt * (16 - k * 2.1));
    lagTurn[k] += (turn - lagTurn[k]) * f;
    lagTilt[k] += (tilt - lagTilt[k]) * f;
    const a1 = lagTurn[k] + sway3d, // the bouquet really turns a little while it floats
      a2 = 0.4 * Math.tanh(lagTurn[k]) + 0.32 * sway3d, // the portrait always faces her
      b1 = lagTilt[k],
      b2 = (b1 - 0.18) * 0.5;
    Rot[k] = [cos(a1), sin(a1), cos(b1), sin(b1), cos(a2), sin(a2), cos(b2), sin(b2)];
  }
  const count = holo > 0 ? N : m == 0 ? FLOWER_POINTS : m == 1 ? FACE_POINTS : N;
  for (let i = 0; i < count; i++) {
    const a = i * 3,
      k0 = Ly[i],
      [ca, sa, ct, st, cb2, sb, cu, su] = Rot[k0];
    let e = m * 1.6 - Dl[i] * 0.6;
    e = e <= 0 ? 0 : e >= 1 ? 1 : e * e * (3 - 2 * e);
    let x = 0,
      y = 0,
      z = 0,
      r = 0,
      g = 0,
      b = 0,
      x1,
      z1;
    if (e < 1) {
      const X = A[a],
        Y = A[a + 1],
        V = A[a + 2];
      x1 = X * ca + V * sa;
      z1 = V * ca - X * sa;
      x = x1;
      y = Y * ct - z1 * st;
      z = Y * st + z1 * ct;
      const nx = An[a] * ca + An[a + 2] * sa,
        n1 = An[a + 2] * ca - An[a] * sa;
      let ny = An[a + 1] * ct - n1 * st,
        nz = An[a + 1] * st + n1 * ct,
        s = nz < 0 ? -1 : 1;
      let L = (-0.38 * nx + 0.55 * ny + 0.74 * nz) * s;
      L = 0.7 + 0.4 * (L > 0 ? L : 0);
      if (Mt[i] == 2) L = 1.15;
      if (Mt[i] == 6) L = 0.5; // stems stay quiet behind the flowers
      r = Ac[a] * L;
      g = Ac[a + 1] * L;
      b = Ac[a + 2] * L;
    }
    if (e > 0) {
      const X = Bp[a],
        Y = Bp[a + 1],
        V = Bp[a + 2];
      const x2 = X * cb2 + V * sb,
        z2 = V * cb2 - X * sb,
        y2 = Y * cu - z2 * su,
        z3 = Y * su + z2 * cu;
      x = mix(x, x2, e);
      y = mix(y, y2, e);
      z = mix(z, z3, e);
      r = mix(r, Bc[a], e);
      g = mix(g, Bc[a + 1], e);
      b = mix(b, Bc[a + 2], e);
      if (e < 1) {
        const k = sin(e * PI) * 0.75;
        x += Bu[a] * k;
        y += Bu[a + 1] * k * 0.7;
        z += Bu[a + 2] * k;
      }
    }
    if (intro < 1) {
      let k = intro * 1.6 - Dl[i] * 0.6;
      k = k <= 0 ? 1 : k >= 1 ? 0 : (1 - k) ** 3;
      x += Bu[a] * k * 1.6;
      y += Bu[a + 1] * k * 1.4;
      z += Bu[a + 2] * k;
    }
    if (holo > 0) {
      // dragging: loosen the middle, push the layers outwards
      const grow = 1 + holo * k0 * SPREAD,
        loose = holo * (k0 ? 0.012 + 0.007 * k0 : 0.012),
        fade = 1 - holo * k0 * 0.07;
      x = x * grow + Bu[a] * loose;
      y = y * grow + Bu[a + 1] * loose;
      z = z * grow + Bu[a + 2] * loose;
      r *= fade;
      g *= fade;
      b *= fade;
    }
    const p = (CAM / (CAM - z)) * stageS;
    plot(cx + x * p, stageY - y * p, z, r, g, b, e < 0.5 ? Mt[i] : 0, holo > 0 ? k0 : 0);
  }
}
function frame(t, dt) {
  clock = t;
  moveView(dt);
  const close = min(1, view.z - 1); // 1 when zoomed in
  if (!still && !drag) {
    // let go: glide a little, then turn back to face front
    turn += vel * dt;
    vel *= Math.pow(0.04, dt);
    rest += dt;
    if (rest > 1.4) {
      const g = 2 * PI * Math.round(turn / (2 * PI));
      turn = g + (turn - g) * Math.pow(0.2, dt);
      if (abs(turn - g) < 0.002) {
        for (let k = 0; k <= LAYERS; k++) lagTurn[k] -= g;
        turn = 0;
      }
    }
  }
  if (drag) vel *= Math.pow(0.02, dt);
  holo += ((over ? 1 : 0) - holo) * (1 - Math.pow(over ? 0.01 : 0.12, dt));
  if (holo < 0.004) holo = 0;
  if (!drag) tilt += (0.18 - tilt) * (1 - Math.pow(0.35, dt));
  if (!drag && abs(tilt - 0.18) < 0.001) tilt = 0.18;
  m = want ? min(1, m + dt / 2.6) : max(0, m - dt / 2.6);
  updateScreen();
  const Q = G.Q,
    C = G.C,
    Rw = G.R;
  const intro = still ? 1 : min(1, t / 2.4),
    cx = W / 2;
  let busy =
    intro < 1 || (m > 0 && m < 1) || holo > 0 || turn != 0 || tilt != 0.18 || m != settledAt || !still;
  for (let k = 0; k <= LAYERS; k++) busy ||= abs(lagTurn[k] - turn) > 0.001 || abs(lagTilt[k] - tilt) > 0.001;
  // Nothing is changing shape: reuse the finished picture, which keeps the floating smooth
  if (settled && !busy) Q.set(Base);
  else {
    placeNumbers(t, dt, intro, cx);
    if (holo == 0 && (m == 0 || m == 1)) softenChanges(dt);
    else keepColours();
    if (m > 0.8 && (m < 1 || holo > 0 || !lit || lightTick % 2 == 0))
      traceOutline(G, still || m < 1 || holo > 0 ? 1 : 1 - Math.exp(-dt * 14));
    Base.set(Q);
    settled = !busy;
    settledAt = m;
    if ((m > 0 && m < 1) || holo > 0 || ++lightTick % 3 == 0 || !lit) blurLight(G);
    lit = true;
  }
  const beat8 = floor(t * 3);
  for (let i = 0; i < G.n; i++)
    if (Z[i] > -1e8) {
      const h = (Hc[i] * 977 + Hc[(i * 13 + beat8 * 31) % G.n]) % 1,
        j = i * 4;
      if (h < (0.05 + 0.05 * holo) * (1 - 0.85 * m)) {
        Q[j + 3] = 4 + (floor(h * 997) % 6);
        Q[j] *= 0.6;
        Q[j + 1] *= 0.6;
        Q[j + 2] *= 0.6;
      } else {
        const k = 1 + (0.28 - 0.2 * m) * (Hc[i] - 0.5);
        Q[j] = min(255, Q[j] * k);
        Q[j + 1] = min(255, Q[j + 1] * k);
        Q[j + 2] = min(255, Q[j + 2] * k);
      }
    }
  const text = TX[m < 0.5 ? 0 : 1],
    gone = m > 0 && m < 1 ? 1 - abs(2 * m - 1) : 0; // letters dissolve while the picture changes
  const lettersChanged = shownText != text || gone > 0 || lastGone > 0;
  if (lettersChanged) {
    placeLetters(text, gone, cx);
    blurLight(L2);
    shownText = text;
  }
  lastGone = gone;

  // Floating: slow waves of different lengths, so it never repeats exactly
  // Zoomed in it keeps moving, at the same gentle speed on screen
  const calm = still ? 0 : 1 / view.z,
    flower = 1 - m, // the portrait only glides, it never tips or turns, so its numbers stay steady
    figure = [
      (5 * sin(t * 0.43) + 2 * m * sin(t * 0.31 + 2)) * calm,
      (11 * sin(t * 0.85) + 3 * flower * sin(t * 0.52 + 1)) * calm,
      0.012 * sin(t * 0.61 + 2) * calm * flower,
      0,
    ],
    letters = [
      3 * sin(t * 0.47 + 2) * calm,
      5 * sin(t * 0.85 - 0.9) * calm,
      0.008 * sin(t * 0.7) * calm * flower,
      (0.13 * sin(t * 0.62 + 1) + 0.3 * sin(turn)) * calm * flower,
    ];
  const light = mix(GLOW, GLOW_DRAG, holo) * (1 - 0.6 * close);
  gl.clearColor(0.039, 0.039, 0.149, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  drawLight(G, light * (1 - 0.3 * m), figure); // a little softer on her face
  drawLight(L2, light * 1.1 * (still ? 1 : 1 + 0.12 * sin(t * 1.3)), letters);
  drawSky(t, dt, close);

  // Redraw the hidden pictures only when their numbers or the zoom changed
  const zoomKey = [view.x, view.y, view.z].map((n) => n.toFixed(4)).join();
  const figureKey = busy ? null : zoomKey + beat8;
  if (!figureKey || figureKey != shown.figure) {
    const fill = mix(mix(mix(0.12, 0.3, m), mix(0.1, 0.26, m), holo), 0.13, close);
    renderSheet(G, fill, 0.15 * holo * (1 - m) * (1 - close));
    shown.figure = figureKey;
  }
  if (shown.letters != zoomKey || lettersChanged) renderSheet(L2, 0.34, 0);
  shown.letters = zoomKey;
  const round = max(0, (m - 0.85) / 0.15) * max(0, 1 - holo * 1.6); // only the finished portrait has a smooth outline
  if (round > 0) drawAura(t, figure, round); // comes out from behind her
  drawSheet(G, zoomMove(figure), stageY, round);
  drawSheet(L2, zoomMove(letters), text.y, 0);
}
// The pictures already include the zoom, so slide them by the zoomed distance
const zoomMove = ([x, y, tip, turned]) => [x * view.z, y * view.z, tip, turned];

// Numbers fade in, out and between colours instead of popping, so the slow turning looks smooth
function softenChanges(dt) {
  const Q = G.Q,
    f = still ? 1 : 1 - Math.exp(-dt * 9);
  for (let i = 0; i < G.n; i++) {
    const j = i * 4,
      a = i * 3,
      on = Q[j + 3] != EMPTY;
    let light = 0;
    for (let c = 0; c < 3; c++) {
      soft[a + c] += ((on ? Q[j + c] : 0) - soft[a + c]) * f;
      Q[j + c] = soft[a + c];
      light += soft[a + c];
    }
    if (!on && light > 24) Q[j + 3] = NUMBERS[floor(Hc[i] * 10)];
  }
}
// While she drags or the picture changes, just remember the colours
function keepColours() {
  const Q = G.Q;
  for (let i = 0; i < G.n; i++)
    for (let c = 0; c < 3; c++) soft[i * 3 + c] = Q[i * 4 + 3] == EMPTY ? 0 : Q[i * 4 + c];
}

// Build the big words out of numbers: solid letters with a darker side
let lastGone = 0,
  lightTick = 0,
  lit = false;
function placeLetters(T, gone, cx) {
  const { Q, C, R: Rw, w: cw, h: ch } = L2,
    D = T.fs * 0.13,
    q = T.p,
    need = ((cw * ch) / 2.25) * 0.45;
  F.fill(0);
  for (let i = 0; i < q.length; i += 4)
    if (q[i + 3] >= gone)
      for (let k = 0; k < 2; k++) {
        const c = floor((cx + q[i] + (k ? D * 0.5 : 0)) / cw),
          v = floor((T.y + q[i + 1] + (k ? D * 0.55 : 0)) / ch);
        if (c >= 0 && v >= 0 && c < C && v < Rw) {
          const j = (v * C + c) * 2;
          F[j + k]++;
          if (q[i + 2]) F[j + k] += 0.001;
        }
      }
  for (let i = 0; i < C * Rw; i++) {
    Q[i * 4 + 3] = 255; // a cell lights up only when a letter really covers it
    const a = F[i * 2],
      b = F[i * 2 + 1],
      k = a >= need ? 0 : b >= need ? 1 : -1;
    if (k < 0) continue;
    const heart = (k ? b : a) % 1 > 0,
      c = k ? (heart ? [110, 10, 45] : [120, 22, 82]) : heart ? [255, 62, 120] : [255, 240, 247];
    Q.set([...c, k ? 1 : heart ? 6 : 9], i * 4);
  }
}
