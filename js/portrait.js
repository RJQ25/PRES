// Builds the portrait from her photo: a softly rounded picture made of numbers, facing her.

const Bp = new Float32Array(N * 3), // position of every number
  Bc = new Uint8Array(N * 3); // colour of every number
{
  const { w, h, front } = PORTRAIT,
    s = atob(front),
    k = 3.35 / h,
    used = [],
    end = h - 13; // stop above the rough last rows, and fade out just before that
  for (let i = 0; i < w * h; i++) if (s.charCodeAt(i * 4 + 3) && i < end * w) used.push(i);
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
    clear[q] = max(0.45, min(1.15, wanted / max(l, 1))) * min(1, 0.12 + (end - floor(q / w)) / 12);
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
}
const FACE_POINTS = min(N, 64000); // enough to draw the portrait once
