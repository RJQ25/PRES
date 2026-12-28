// Builds the bouquet: lilies, yellow blooms, leaves, tissue paper, handle and the hidden heart.

const P = [];
let MAT = 1; // 1 petal, 2 stamen, 3 leaf, 4 tissue paper

// Scatter n points over a curved surface
const surf = (f, n, col, B = I, o = [0, 0, 0], S = 1) => {
  const to = (p) => [0, 1, 2].map((i) => o[i] + S * (p[0] * B[0][i] + p[1] * B[1][i] + p[2] * B[2][i]));
  const e = 0.004;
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

const petal =
  (ang, L, W, z, cup = 0.2) =>
  (u, v) => {
    const w = W * Math.pow(max(0, sin(PI * Math.pow(min(1, u), 0.75))), 0.8) * v,
      r = L * u;
    return [r * cos(ang) - w * sin(ang), r * sin(ang) + w * cos(ang), z(u) + cup * v * v * W];
  };
function lily(o, ax, S, edge, heart) {
  const B = basis(ax, R() * 6);
  for (let k = 0; k < 6; k++) {
    const lift = k % 2 ? 0.07 : 0;
    MAT = 1;
    surf(
      petal((k * PI) / 3, 1.12, 0.4, (u) => lift + 0.5 * u - 0.52 * u ** 3, -0.16),
      1250,
      (u, v) => {
        const t = min(
          1,
          max(0, 1.3 - u * 1.75) +
            max(0, 0.3 - abs(v)) * 0.9 * (1 - u) +
            (abs(v) > 0.8 || u > 0.95 ? 0.55 : 0),
        ); // hot pink throat, pale tips
        return mixc(edge, heart, t).map((x) => x * (0.72 + 0.28 * min(1, u * 3)));
      },
      B,
      o,
      S,
    );
    MAT = 2;
    const a = (k * PI) / 3 + 0.5,
      q = 0.26;
    surf(
      (u, v) => [q * u * cos(a) + 0.014 * v, q * u * sin(a), 0.06 + 0.5 * u],
      110,
      (u) => mixc(hex("#ffc0e0"), hex("#ffffff"), u),
      B,
      o,
      S,
    );
    surf(
      (u, v) => [q * cos(a) + 0.06 * cos(u * 6.3) * v, q * sin(a) + 0.06 * sin(u * 6.3) * v, 0.56 + 0.03 * u],
      60,
      () => [255, 132, 60],
      B,
      o,
      S,
    );
  }
  MAT = 1;
}
function rose(o, ax, S, light, dark) {
  const B = basis(ax, R() * 6);
  [
    [3, 0.3, 2.35],
    [4, 0.48, 2.05],
    [5, 0.68, 1.8],
    [6, 0.88, 1.52],
  ].forEach(([c, r, top], k) => {
    for (let j = 0; j < c; j++) {
      const a0 = (j * 2 * PI) / c + k * 0.7,
        hw = (PI / c) * 1.28;
      surf(
        (u, v) => {
          const lip = Math.max(0, u - 0.75),
            t = 0.25 + u * (top - 0.25) * (1 - 0.1 * v * v),
            q = r * (1 + 0.07 * v + lip * 0.75),
            a = a0 + v * hw;
          return [q * sin(t) * cos(a), q * sin(t) * sin(a), 0.25 - q * cos(t) * 0.95];
        },
        170 + k * 110,
        (u, v) => mixc(dark, light, min(1, 0.1 + u * u * 0.95)).map((x) => x * (0.88 + 0.07 * k)),
        B,
        o,
        S,
      );
    }
  });
}
const dir = (el, az) => [sin(el) * sin(az), cos(el), sin(el) * cos(az)];
const put = (el, az, r) => {
  const d = dir(el, az);
  return [[d[0] * r, 0.1 + d[1] * r * 0.92, d[2] * r], d];
};
{
  const blush = hex("#ffc2ea"),
    hot = hex("#ff2f9e"),
    rosy = hex("#ff9fdc"),
    lime = hex("#f4ff55"),
    olive = hex("#d3df1e");
  // large lilies over the dome, yellow blooms tucked between them
  {
    const [o, d] = put(0.12, 0.6, 1.0);
    lily(o, d, 0.66, blush, hot);
  }
  for (let i = 0; i < 5; i++) {
    const [o, d] = put(i % 2 ? 1.0 : 1.14, (i * 2 * PI) / 5 + 0.1, 1.16);
    lily(o, d, 0.7, i % 2 ? rosy : blush, hot);
  }
  for (let i = 0; i < 5; i++) {
    const [o, d] = put(1.74, (i * 2 * PI) / 5 + 0.75, 1.02);
    lily(o, d, 0.56, i % 2 ? blush : rosy, hot);
  }
  for (const [el, az, q] of [
    [0.55, 0.72, 0.27],
    [0.62, 2.6, 0.25],
    [0.5, 4.4, 0.28],
    [1.36, 0.74, 0.3],
    [1.5, 2.05, 0.27],
    [1.3, 3.3, 0.31],
    [1.55, 4.5, 0.28],
    [1.36, 5.75, 0.24],
  ]) {
    const [o, d] = put(el, az, 1.3);
    rose(o, d, q, lime, olive);
  }
  MAT = 3;
  for (let i = 0; i < 22; i++) {
    // broad leaves, teal and green, spilling out below
    const low = i % 2,
      [o, d] = put(low ? 1.98 : 1.8, (i * PI) / 11 + 0.12, low ? 0.72 : 0.74);
    const B = basis([d[0], d[1] - (low ? 0.35 : 0.05), d[2]], R() * 1.2 - 0.6),
      c = i % 3 == 1 ? [hex("#1c7f86"), hex("#62d0cf")] : [hex("#0b6b3a"), hex("#38c172")];
    surf(
      (u, v) => {
        const w = 0.27 * sin(PI * min(1, u) ** 0.8) * v;
        return [w, 0.12 * sin(u * 3.4) + 0.25 * abs(w), u * 0.98];
      },
      700,
      (u, v) => mixc(c[0], c[1], abs(v) < 0.1 ? 1 : 0.25 + u * 0.5),
      B,
      o,
    );
  }
  MAT = 4;
  for (const [y0, y1, r1, n] of [
    [-0.62, -0.3, 1.3, 5200],
    [-0.72, -0.52, 1.02, 3800],
  ]) // two layers of tissue
    surf(
      (u, v) => {
        const a = v * PI,
          k = 0.09 * sin(a * 13) + 0.06 * sin(a * 7 + 1),
          r = mix(0.4, r1, u) + k * u;
        return [r * sin(a), mix(y0, y1, u) + k * u * 0.9, r * cos(a)];
      },
      n,
      (u, v) => mixc(hex("#e58fc4"), hex("#ffe6f4"), u).map((x) => x * (0.8 + 0.2 * sin(v * PI * 13))),
    );
  MAT = 5; // the heart inside, seen when she drags
  surf(
    (u, v) => {
      const a = (v + 1) * PI,
        k = sqrt(u),
        q = 0.034 * k;
      return [
        16 * sin(a) ** 3 * q,
        0.3 + (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) * q,
        (R() < 0.5 ? -1 : 1) * 0.26 * sqrt(1 - u),
      ];
    },
    6000,
    (u) => mixc(hex("#ff5a86"), hex("#ff1f5e"), u),
  );
  MAT = 1; // short round handle
  surf(
    (u, v) => {
      const a = v * PI,
        r =
          (0.42 + 0.13 * sin(u * 2.4)) *
          (u > 0.86 ? sqrt(max(0, 1 - ((u - 0.86) / 0.14) ** 2)) : 1) *
          (1 + 0.025 * sin(a * 12));
      return [r * sin(a), mix(-0.62, -1.55, u), r * cos(a)];
    },
    7600,
    (u, v) => mixc(hex("#ffd9f0"), hex("#f29ad0"), u).map((x) => x * (0.86 + 0.14 * sin(v * PI * 12))),
  );
}
for (let i = P.length - 1; i > 0; i--) {
  const j = floor(R() * (i + 1));
  [P[i], P[j]] = [P[j], P[i]];
}

// Pack the points into fast arrays: position, direction, colour, material
const Mt = new Uint8Array(N),
  A = new Float32Array(N * 3),
  An = new Float32Array(N * 3),
  Ac = new Uint8Array(N * 3);
for (let i = 0; i < N; i++) {
  const p = P[i % P.length];
  Mt[i] = p[9];
  for (let k = 0; k < 3; k++) {
    A[i * 3 + k] = p[k] + (k == 1 ? -0.08 : 0);
    An[i * 3 + k] = p[3 + k];
    Ac[i * 3 + k] = min(255, max(0, p[6 + k]));
  }
}
P.length = 0;
