// Builds the bouquet: a round 3D bunch of wildflowers on thin stems, tied with a bow.
// Every flower is a line in one of the lists below: change a position, size or colour to rearrange it.

const P = [];
let MAT = 1; // 1 petal, 2 flower centre, 3 leaf, 4 ribbon, 6 stem

// Scatter n points over a curved surface
const surf = (f, n, col, B = I, o = [0, 0, 0], S = 1) => {
  const to = (p) => [0, 1, 2].map((i) => o[i] + S * (p[0] * B[0][i] + p[1] * B[1][i] + p[2] * B[2][i]));
  const e = 0.004;
  n *= 0.62; // how densely everything is covered: lower is lighter for phones
  for (let i = 0; i < n; i++) {
    const u = R(),
      v = R() * 2 - 1,
      a = to(f(u, v)),
      b = to(f(u + e, v)),
      c = to(f(u, v + e));
    const nn = norm(
      cross(
        b.map((x, k) => x - a[k]),
        c.map((x, k) => x - a[k]),
      ),
    );
    P.push([...a, ...nn, ...col(u, v), MAT]);
  }
};
const ball = (o, r, n, color) =>
  surf(
    (u, v) => [r * sin(u * PI) * cos(v * PI), r * sin(u * PI) * sin(v * PI), r * cos(u * PI)],
    n,
    () => color,
    I,
    o,
  );

// ---- Colours ----
const C1 = {
  pink: [hex("#ffb3d1"), hex("#ff5c9d")],
  blush: [hex("#ffe0ea"), hex("#ff9fc0")],
  coral: [hex("#ff9a94"), hex("#f0566a")],
  butter: [hex("#ffe58a"), hex("#ffb52e")],
  sky: [hex("#bfe0ff"), hex("#5d9dee")],
  blue: [hex("#86b4ff"), hex("#4a74e0")],
  leaf: [hex("#8fd67a"), hex("#3f9a55")],
  olive: [hex("#c3cf6a"), hex("#7f9a3a")],
  ribbon: [hex("#ffd9e6"), hex("#ff9dbd")],
  plum: hex("#8a2f66"),
  gold: hex("#ffc23d"),
};

// ---- Stems: all of them meet at the knot of the bow ----
const KNOT = [0, -0.74, 0.06];
const stemPoint = (tip, u) => {
  const mid = [tip[0] * 0.38, KNOT[1] + (tip[1] - KNOT[1]) * 0.42, tip[2] * 0.5],
    a = (1 - u) * (1 - u),
    b = 2 * u * (1 - u),
    c = u * u;
  return [0, 1, 2].map((i) => a * KNOT[i] + b * mid[i] + c * tip[i]);
};
function stem(tip, color = C1.leaf[1]) {
  MAT = 6;
  surf(
    (u, v) => {
      const p = stemPoint(tip, min(1, u));
      return [p[0] + 0.012 * cos(v * PI), p[1], p[2] + 0.012 * sin(v * PI)];
    },
    420,
    (u) => mixc(color, C1.leaf[0], u * 0.5),
  );
}
// Directions around a stem: out (away from the middle of the bouquet) and side (around it)
const around = (tip) => {
  const r = Math.hypot(tip[0], tip[2]) || 1,
    out = [tip[0] / r, 0, tip[2] / r];
  return { out, side: [out[2], 0, -out[0]] };
};
// A slim leaf growing out of a stem. turn: 1 or -1, which way it leans
function leaf(tip, at, turn, size, tone = C1.leaf) {
  const p = stemPoint(tip, at),
    { out, side } = around(tip),
    along = norm([0, 1, 2].map((i) => out[i] * 0.55 + side[i] * turn * 0.85 + (i == 1 ? 0.55 : 0))),
    across = norm(cross(along, norm([out[0], 0.35, out[2]]))),
    up = cross(across, along);
  MAT = 3;
  surf(
    (u, v) => [0.2 * sin(PI * min(1, u) ** 0.85) * v, u, 0.16 * sin(u * 3) - 0.09 * abs(v)], // folded along the middle
    260,
    (u, v) => mixc(tone[1], tone[0], abs(v) < 0.2 ? 0.95 : 0.15 + u * 0.5),
    [across, along, up],
    p,
    size,
  );
}

// ---- Flowers ----
// An open flower looking outwards: curved petals around a rounded centre, green cup behind
function openFlower(tip, size, colors, centre, petals = 5) {
  stem(tip);
  const facing = norm([tip[0], 0.28 + tip[1] * 0.25, tip[2]]),
    B = basis(facing, 0.3 + tip[0]);
  MAT = 1;
  for (let k = 0; k < petals; k++) {
    const a = (k * 2 * PI) / petals,
      shade = k % 2 ? 1 : 0.86; // neighbours differ a little, so each petal can be seen
    surf(
      (u, v) => {
        const w = 0.43 * (0.22 + 0.78 * u) * Math.sqrt(max(0, 1 - u ** 7)) * v, // widens towards a round tip, with a gap to the next petal
          r = 0.22 + 0.86 * u;
        return [r * cos(a) - w * sin(a), r * sin(a) + w * cos(a), 0.46 * u ** 1.6 - 0.1 * v * v * u];
      },
      420,
      (u, v) =>
        mixc(colors[1], colors[0], min(1, u * 1.25)).map((x) => x * shade * (abs(v) > 0.86 ? 0.8 : 1)),
      B,
      tip,
      size,
    );
  }
  MAT = 2;
  surf(
    (u, v) => {
      const a = u * 1.6;
      return [0.25 * sin(a) * cos(v * PI), 0.25 * sin(a) * sin(v * PI), 0.08 + 0.2 * cos(a)];
    },
    300,
    (u) => mixc(centre, C1.gold, u > 0.65 ? 0.75 : 0),
    B,
    tip,
    size,
  );
  MAT = 3;
  surf(
    (u, v) => [0.42 * u * cos(v * PI), 0.42 * u * sin(v * PI), -0.24 + 0.26 * u * u],
    260,
    (u, v) => mixc(C1.leaf[1], C1.leaf[0], 0.5 + 0.5 * cos(v * PI * 5)),
    B,
    tip,
    size,
  );
}
// A cup-shaped flower seen from the side, like a tulip or poppy
function cupFlower(tip, size, colors) {
  stem(tip);
  const from = stemPoint(tip, 0.9),
    B = basis(norm([0, 1, 2].map((i) => tip[i] - from[i])), R());
  MAT = 1;
  for (let k = 0; k < 5; k++) {
    const a = (k * 2 * PI) / 5,
      shade = k % 2 ? 1 : 0.82;
    surf(
      (u, v) => {
        const t = a + v * 0.66,
          r = 0.62 * Math.pow(sin(min(1, u) * 1.75), 0.8) * (1 + 0.05 * v);
        return [r * cos(t), r * sin(t), u * 1.12 - 0.16 * v * v * u];
      },
      420,
      (u, v) => mixc(colors[1], colors[0], u).map((x) => x * shade * (0.88 + 0.12 * cos(v * 9))),
      B,
      tip,
      size,
    );
  }
  MAT = 3;
  ball(tip, size * 0.24, 70, C1.leaf[1]);
}
// A tall spike of little blossoms
function spike(tip, colors, length = 0.28) {
  stem(tip);
  const { out, side } = around(tip);
  MAT = 1;
  for (let i = 0; i < 18; i++) {
    const k = i / 17,
      p = stemPoint(tip, 1 - k * length),
      a = i * 2.4, // the blossoms wind around the stem
      far = 0.025 + 0.075 * k;
    ball(
      [0, 1, 2].map((j) => p[j] + far * (cos(a) * out[j] + sin(a) * side[j])),
      0.03 + 0.026 * k,
      60,
      mixc(colors[0], colors[1], (i % 3) / 2),
    );
  }
}
// A thin branch with round buds
function sprig(tip, colors, buds = 9, size = 0.045) {
  stem(tip, C1.olive[1]);
  const { out, side } = around(tip);
  MAT = 1;
  for (let i = 0; i < buds; i++) {
    const k = i / (buds - 1),
      p = stemPoint(tip, 1 - k * 0.46),
      a = i * 2.4,
      far = i ? 0.075 + 0.03 * k : 0;
    ball(
      [0, 1, 2].map((j) => p[j] + far * (cos(a) * side[j] + sin(a) * (j == 1 ? 0.9 : out[j] * 0.4))),
      size * (0.8 + 0.4 * k),
      70,
      colors[i % 2],
    );
  }
}
// A leafy branch
function branch(tip, tone = C1.leaf, size = 0.24) {
  stem(tip, tone[1]);
  for (let i = 0; i < 7; i++) leaf(tip, 0.44 + i * 0.08, i % 2 ? 1 : -1, size * (1.1 - i * 0.07), tone);
}

// ---- The arrangement ----
// at(angle, distance, height): angle goes around the bouquet in degrees (0 faces her, 90 is right, 180 is the back)
const at = (angle, distance, y) => [
  distance * sin((angle * PI) / 180),
  y,
  distance * cos((angle * PI) / 180),
];

// lower ring of big open flowers
openFlower(at(0, 0.82, 0.02), 0.34, C1.butter, hex("#7a3d1c"));
openFlower(at(62, 0.98, 0.2), 0.37, C1.coral, C1.plum);
openFlower(at(122, 0.94, 0.06), 0.35, C1.blush, C1.plum);
openFlower(at(180, 0.88, 0.2), 0.36, C1.pink, C1.gold);
openFlower(at(238, 0.94, 0.04), 0.34, C1.butter, hex("#7a3d1c"));
openFlower(at(298, 1.0, 0.24), 0.37, C1.pink, C1.plum);

// upper ring
openFlower(at(8, 0.42, 0.78), 0.34, C1.blush, C1.plum);
openFlower(at(132, 0.5, 0.82), 0.32, C1.pink, C1.plum);
openFlower(at(236, 0.5, 0.76), 0.32, C1.coral, C1.plum);

// cups and spikes standing above
cupFlower(at(286, 0.86, 1.14), 0.26, C1.coral);
cupFlower(at(74, 0.98, 0.94), 0.23, C1.butter);
cupFlower(at(120, 0.22, 1.42), 0.26, C1.pink);
cupFlower(at(196, 0.8, 1.08), 0.25, C1.sky);
cupFlower(at(262, 1.3, 0.82), 0.21, C1.sky);
spike(at(318, 0.5, 1.4), C1.blue);
spike(at(62, 0.62, 1.42), C1.blue);
spike(at(168, 0.6, 1.36), C1.blue);

// thin branches and leaves on the outside
sprig(at(272, 1.5, 0.06), C1.pink);
sprig(at(86, 1.52, 0.42), C1.blush);
sprig(at(206, 1.4, 0.4), C1.pink);
sprig(at(150, 1.42, 0.5), C1.blush);
branch(at(284, 1.42, -0.42), C1.olive, 0.24);
branch(at(76, 1.42, -0.36), C1.leaf, 0.24);
branch(at(28, 1.2, -0.44), C1.leaf, 0.2);
branch(at(332, 1.2, -0.46), C1.olive, 0.2);
branch(at(160, 1.36, -0.4), C1.leaf, 0.24);
branch(at(215, 1.36, -0.38), C1.olive, 0.24);
branch(at(252, 1.4, 0.52), C1.leaf, 0.22);
branch(at(104, 1.3, 0.98), C1.olive, 0.2);

// Stem ends below the bow, spreading into a small circle
for (let i = 0; i < 13; i++) {
  const a = i * 2.4,
    far = 0.07 * sqrt(i),
    end = -1.44 - 0.05 * (i % 3);
  MAT = 6;
  surf(
    (u, v) => [
      far * cos(a) * (0.2 + u) + 0.012 * cos(v * PI),
      mix(KNOT[1], end, u),
      KNOT[2] + far * sin(a) * (0.2 + u) + 0.012 * sin(v * PI),
    ],
    260,
    (u) => mixc(C1.leaf[0], C1.leaf[1], u),
  );
}

// The bow: a band around the stems, two puffed loops, two tails and a knot
MAT = 4;
const stripes = (v, u) =>
  mixc(C1.ribbon[1], C1.ribbon[0], 0.5 + 0.5 * cos(v * 8)).map((x) => x * (0.5 + 0.52 * min(1, u * 1.5)));
surf(
  (u, v) => [0.17 * sin(v * PI), KNOT[1] - 0.09 + 0.18 * u, KNOT[2] + 0.17 * cos(v * PI)],
  1500,
  (u, v) => stripes(u * 1.2, 0.7),
);
for (const s of [-1, 1]) {
  for (const face of [1, -1])
    surf(
      (u, v) => {
        // a rounded loop, lifted at the outer end like a real bow
        const open = u ** 0.7 * (u > 0.62 ? sqrt(max(0, 1 - ((u - 0.62) / 0.39) ** 2)) : 1);
        return [
          s * (0.04 + 0.52 * u),
          KNOT[1] + 0.17 * u + v * (0.015 + 0.15 * open),
          0.24 + face * 0.13 * sin(u * PI), // the loop has a front and a back
        ];
      },
      1700,
      (u, v) => stripes(v, face > 0 ? u : u * 0.5),
    );
  surf(
    (u, v) => {
      const w = 0.035 + 0.085 * u,
        x = 0.03 + 0.52 * u ** 1.1,
        cut = 0.1 * u ** 6 * abs(v); // the little V at the end of the ribbon
      return [
        s * (x + v * w * 0.8),
        KNOT[1] - 0.05 - 0.72 * u + v * w * 0.45 - cut,
        0.28 + 0.05 * sin(u * 5),
      ];
    },
    2200,
    (u, v) => stripes(v, 1 - u * 0.4),
  );
}
ball([0, KNOT[1], 0.3], 0.085, 700, hex("#ff7fa8"));

// ---- Shuffle, then pack into fast arrays: position, direction, colour, material ----
for (let i = P.length - 1; i > 0; i--) {
  const j = floor(R() * (i + 1));
  [P[i], P[j]] = [P[j], P[i]];
}
const Mt = new Uint8Array(N),
  A = new Float32Array(N * 3),
  An = new Float32Array(N * 3),
  Ac = new Uint8Array(N * 3);
for (let i = 0; i < N; i++) {
  const p = P[i % P.length];
  Mt[i] = p[9];
  for (let k = 0; k < 3; k++) {
    A[i * 3 + k] = p[k] + (k == 1 ? -0.06 : 0);
    An[i * 3 + k] = p[3 + k];
    Ac[i * 3 + k] = min(255, max(0, p[6 + k]));
  }
}
const FLOWER_POINTS = min(N, P.length); // enough to draw the bouquet once
P.length = 0;
