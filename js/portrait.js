// Builds the portrait from her photo: a softly rounded picture made of numbers, facing her.

const Bp = new Float32Array(N * 3), // position of every number
  Bc = new Uint8Array(N * 3), // colour of every number
  OUTLINE = []; // her outline: x, y, and the direction pointing away from her
{
  const { w, h, front } = PORTRAIT,
    s = atob(front),
    k = 3.35 / h,
    used = [];
  // How visible each spot is: the picture melts away in a curve at the bottom and sides instead of a straight cut
  const ease = (x) => ((x = max(0, min(1, x))), x * x * (3 - 2 * x)),
    shows = (q) => {
      const x = q % w,
        y = floor(q / w),
        side = abs((x - w * 0.52) / (w * 0.5));
      return ease((h - 13 - 15 * side ** 2.2 - y) / 26) * ease((min(x, w - 1 - x) + 1) / 12);
    };
  for (let i = 0; i < w * h; i++) if (s.charCodeAt(i * 4 + 3) && shows(i) > 0.03) used.push(i);
  // Make eyes, brows and lips stand out: compare each spot with the area around it
  const light = (q) =>
      s.charCodeAt(q * 4) * 0.35 + s.charCodeAt(q * 4 + 1) * 0.5 + s.charCodeAt(q * 4 + 2) * 0.15,
    clear = new Float32Array(w * h);
  for (const q of used) {
    let sum = 0,
      n = 0;
    for (let dy = -6; dy <= 6; dy += 2)
      for (let dx = -6; dx <= 6; dx += 2) {
        const X = (q % w) + dx,
          Y = floor(q / w) + dy,
          p = Y * w + X;
        if (X < 0 || Y < 0 || X >= w || Y >= h || !s.charCodeAt(p * 4 + 3)) continue;
        sum += light(p);
        n++;
      }
    const l = light(q),
      wanted = 255 * Math.pow(max(0, min(1, (l + (l - sum / n) * 0.45) / 255)), 1.12);
    clear[q] = max(0.45, min(1.15, wanted / max(l, 1))) * shows(q) * (R() < shows(q) + 0.35 ? 1 : 0.35); // some numbers go out first
  }
  for (let i = 0; i < N; i++) {
    const q = used[floor((((i * 60013) % N) / N) * used.length)], // mixed order, so any part of the list covers the whole face
      x = q % w,
      y = floor(q / w);
    Bp[i * 3] = (x + R() - w * 0.5) * k;
    Bp[i * 3 + 1] = (h * 0.5 - y - R()) * k;
    Bp[i * 3 + 2] = (((s.charCodeAt(q * 4 + 3) - 1) / 254) * 2.6 - 1.3) * 0.55; // how far the face, hair and shoulders stand out
    for (let c = 0; c < 3; c++) Bc[i * 3 + c] = min(255, s.charCodeAt(q * 4 + c) * clear[q]);
  }
  // Her outline: where the aura starts, and which way is outwards
  const solid = (x, y) =>
    x >= 0 && y >= 0 && x < w && y < h && s.charCodeAt((y * w + x) * 4 + 3) > 0 && shows(y * w + x) > 0.25;
  for (const q of used) {
    const x = q % w,
      y = floor(q / w);
    if (!solid(x, y) || (solid(x - 1, y) && solid(x + 1, y) && solid(x, y - 1) && solid(x, y + 1))) continue;
    let ox = 0,
      oy = 0;
    for (let dy = -6; dy <= 6; dy++)
      for (let dx = -6; dx <= 6; dx++)
        if (!solid(x + dx, y + dy)) {
          ox += dx;
          oy -= dy;
        }
    const l = Math.hypot(ox, oy) || 1;
    OUTLINE.push([(x + 0.5 - w * 0.5) * k, (h * 0.5 - y - 0.5) * k, ox / l, oy / l]);
  }
}
const FACE_POINTS = min(N, 64000); // enough to draw the portrait once
