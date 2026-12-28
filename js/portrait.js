// Builds the portrait from her photo: a gently curved picture made of numbers.

const Bp = new Float32Array(N * 3), // position of every number
  Bc = new Uint8Array(N * 3); // colour of every number
{
  const { w, h, front } = PORTRAIT,
    s = atob(front),
    k = 3.35 / h,
    used = [];
  for (let i = 0; i < w * h; i++) if (s.charCodeAt(i * 4 + 3)) used.push(i);
  for (let i = 0; i < N; i++) {
    const q = used[floor((i / N) * used.length)],
      x = q % w,
      y = floor(q / w);
    Bp[i * 3] = (x + R() - w * 0.5) * k;
    Bp[i * 3 + 1] = (h * 0.5 - y - R()) * k;
    Bp[i * 3 + 2] = (((s.charCodeAt(q * 4 + 3) - 1) / 254) * 2.6 - 1.3) * 0.22;
    for (let c = 0; c < 3; c++) Bc[i * 3 + c] = s.charCodeAt(q * 4 + c);
  }
}
