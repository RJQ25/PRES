// Small maths tools shared by the other files.

// How many numbers draw each picture. Lower it if a phone feels slow.
const N = 108000,
  still = matchMedia("(prefers-reduced-motion:reduce)").matches;
let seed = 7;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const { sin, cos, PI, min, max, abs, sqrt, floor } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.substr(i, 2), 16));

const norm = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((x) => x / l);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const basis = (z, spin = 0) => {
  z = norm(z);
  let x = norm(cross(abs(z[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], z)),
    y = cross(z, x);
  const c = cos(spin),
    s = sin(spin);
  return [x.map((v, i) => v * c + y[i] * s), y.map((v, i) => v * c - x[i] * s), z];
};
const I = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

// Shortcut to find something on the page by its id
const $ = (id) => document.getElementById(id);
