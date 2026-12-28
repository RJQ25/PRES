// The background: glowing stars that flicker, and a few meteors.

const STARS = 130; // how many stars
const METEOR_GAP = [2.2, 5]; // seconds between meteors, shortest and longest

// Soft round lights. "spike" adds a little cross-shaped sparkle.
const skyProgram = gl.createProgram();
gl.attachShader(
  skyProgram,
  sh(
    gl.VERTEX_SHADER,
    `attribute vec4 a;attribute vec4 b;uniform vec2 res;uniform float ratio;uniform vec3 view;varying vec4 c;varying float spike;
void main(){c=vec4(b.rgb*a.w,1.);spike=b.a;vec2 p=a.xy/res*view.z+view.xy;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);gl_PointSize=a.z*ratio*(1.+(view.z-1.)*.3);}`,
  ),
);
gl.attachShader(
  skyProgram,
  sh(
    gl.FRAGMENT_SHADER,
    `precision mediump float;varying vec4 c;varying float spike;
void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float d=length(p);float edge=max(0.,1.-d);
float light=smoothstep(.2,.04,d)+.38*edge*edge*edge;
light+=spike*edge*(smoothstep(.06,.0,p.x)+smoothstep(.06,.0,p.y))*.6;gl_FragColor=vec4(c.rgb*light,1.);}`,
  ),
);
gl.linkProgram(skyProgram);
const skyU = (n) => gl.getUniformLocation(skyProgram, n),
  skyA = gl.getAttribLocation(skyProgram, "a"),
  skyB = gl.getAttribLocation(skyProgram, "b"),
  skyBuffer = gl.createBuffer();

const TINTS = [
  [1, 1, 1],
  [1, 0.78, 0.92],
  [0.72, 0.82, 1],
  [1, 0.93, 0.74],
];
const stars = Array.from({ length: STARS }, () => {
  const big = R() < 0.16;
  return {
    x: R(),
    y: R(),
    size: big ? 26 + R() * 16 : 9 + R() * 9,
    light: big ? 0.75 : 0.35 + R() * 0.35,
    spike: big ? 1 : 0,
    speed: 0.5 + R() * 1.3,
    phase: R() * 6.3,
    tint: TINTS[floor(R() * 4)],
    seen: 1,
  };
});
const TAIL = 34;
const meteors = [];
let nextMeteor = 3;
const lights = new Float32Array((STARS + TAIL * 4) * 8);

// Is a number or a letter in front of this spot?
function covered(x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return false;
  const i = floor(y / G.h) * G.C + floor(x / G.w),
    j = floor(y / L2.h) * L2.C + floor(x / L2.w);
  return Z[i] > -1e8 || L2.Q[j * 4 + 3] != EMPTY;
}

function drawSky(t, dt, close) {
  let n = 0;
  const add = (x, y, size, light, tint, spike) => {
    lights.set([x, y, size, light, tint[0], tint[1], tint[2], spike], n * 8);
    n++;
  };
  for (const s of stars) {
    const x = s.x * W,
      y = s.y * H + (still ? 0 : sin(t * 0.12 + s.phase) * 5);
    s.seen += ((covered(x, y) ? 0 : 1) - s.seen) * min(1, dt * 5); // slip behind the flowers softly
    const slow = 0.5 + 0.5 * sin(t * s.speed + s.phase),
      quick = sin(t * 7.3 * s.speed + s.phase * 5) * sin(t * 4.1 + s.phase); // the small flicker
    const flicker = still ? 0.8 : 0.45 + 0.5 * slow + 0.13 * quick;
    add(x, y, s.size * (0.9 + 0.15 * slow), s.light * flicker * s.seen * (1 - 0.7 * close), s.tint, s.spike);
  }
  if (!still) {
    nextMeteor -= dt;
    if (nextMeteor < 0 && meteors.length < 3) {
      const dir = Math.random() < 0.5 ? 1 : -1;
      meteors.push({
        x: W * (dir > 0 ? Math.random() * 0.6 - 0.1 : 0.5 + Math.random() * 0.6),
        y: H * (Math.random() * 0.42 - 0.05),
        vx: dir * (210 + Math.random() * 130),
        vy: 120 + Math.random() * 70,
        age: 0,
        life: 1.3 + Math.random() * 0.7,
      });
      nextMeteor = mix(METEOR_GAP[0], METEOR_GAP[1], Math.random());
    }
    for (const s of meteors) {
      s.age += dt;
      const fade = sin(PI * min(1, s.age / s.life)) * (1 - 0.7 * close);
      for (let k = 0; k < TAIL; k++) {
        const back = (k / TAIL) * 0.42, // the tail is where it was a moment ago
          x = s.x + s.vx * (s.age - back),
          y = s.y + s.vy * (s.age - back),
          thin = 1 - k / TAIL;
        if (!covered(x, y))
          add(x, y, k ? 5 + 9 * thin : 30, fade * (k ? 0.95 * thin * thin : 1), TINTS[k ? 2 : 0], 0);
      }
    }
    for (let i = meteors.length - 1; i >= 0; i--) if (meteors[i].age > meteors[i].life) meteors.splice(i, 1);
  }
  gl.useProgram(skyProgram);
  gl.bindBuffer(gl.ARRAY_BUFFER, skyBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, lights.subarray(0, n * 8), gl.DYNAMIC_DRAW);
  useInputs(skyA, skyB);
  gl.vertexAttribPointer(skyA, 4, gl.FLOAT, false, 32, 0);
  gl.vertexAttribPointer(skyB, 4, gl.FLOAT, false, 32, 16);
  gl.uniform2f(skyU("res"), W, H);
  gl.uniform1f(skyU("ratio"), dpr);
  gl.uniform3f(skyU("view"), view.x, view.y, view.z);
  gl.drawArrays(gl.POINTS, 0, n);
}
