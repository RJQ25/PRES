// The aura: numbers that rise from behind her outline, like a slow flame.

const AURA = 2000, // how many numbers
  AURA_REACH = 0.62, // how far they travel
  AURA_LIGHT = 1.35, // how bright they are
  AURA_COLOURS = [
    [255, 214, 226], // close to her
    [240, 130, 190],
    [128, 120, 240], // far away
  ];
const AF = 8, // values kept for each number: x, y, size, character, red, green, blue, strength
  aura = new Float32Array(AURA * AF),
  auraBuffer = gl.createBuffer(),
  pf = gl.createProgram();
gl.attachShader(
  pf,
  sh(
    gl.VERTEX_SHADER,
    `precision highp float;
attribute vec4 p;attribute vec4 c;
uniform vec2 screen;uniform vec3 place;uniform float px;
varying vec4 k;varying float d;varying vec3 at;
void main(){
  k=c;d=p.w;at=p.xyz;
  vec2 n=(p.xy*place.z+place.xy)/screen*2.-1.;
  gl_Position=c.a>0.?vec4(n.x,-n.y,0.,1.):vec4(2.,2.,2.,1.);
  gl_PointSize=p.z*place.z*px;
}`,
  ),
);
gl.attachShader(
  pf,
  sh(
    gl.FRAGMENT_SHADER,
    `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec4 k;varying float d;varying vec3 at;uniform sampler2D t;uniform sampler2D outline;uniform vec2 area;
void main(){
  vec2 q=vec2((gl_PointCoord.x-.5)*1.5+.5,gl_PointCoord.y);
  if(q.x<0.||q.x>1.)discard;
  float a=texture2D(t,vec2((q.x+d)/${DIG.length}.,q.y)).r;
  // hidden where she is, so the numbers come out from behind her
  float her=smoothstep(.3,.86,texture2D(outline,(at.xy+(gl_PointCoord-.5)*at.z)/area).r);
  gl_FragColor=vec4(k.rgb*a*k.a*(1.-her),1.);
}`,
  ),
);
gl.linkProgram(pf);

function placeAura(t, power) {
  const time = still ? 5 : t,
    unit = G.w * 1.6;
  for (let i = 0; i < AURA; i++) {
    const h = Hc[i],
      age = time * (0.1 + 0.09 * Hc[i + 1200]) + h * 7,
      life = age % 1,
      turnNo = floor(age);
    // every time a number starts again, it picks a new place on her outline
    const [ox, oy, nx, ny] = OUTLINE[floor(Hc[(i * 3 + turnNo * 977) % 5000] * OUTLINE.length)];
    // slow waves along the outline make some parts reach further, like flames
    const flame =
        0.5 +
        0.28 * sin(ox * 3.1 + time * 0.55) * cos(oy * 2.7 - time * 0.4) +
        0.22 * sin((ox - oy) * 6.3 + time * 0.9),
      low = max(0, -ny), // under her, the numbers only fall a little
      go = life ** 0.8 * AURA_REACH * (0.35 + 0.95 * flame) * (1 - 0.6 * low),
      lift = life * life * 0.42 * (1 - low),
      slide = (Hc[(i * 11 + 300) % 5000] - 0.5) * 0.16, // spread along the outline, so they never clump
      x = ox + nx * (go - 0.05) - ny * slide + 0.07 * life * sin(time * 0.8 + oy * 5 + h * 3),
      y = oy + ny * (go - 0.05) + nx * slide + lift;
    const c =
        life < 0.45
          ? mixc(AURA_COLOURS[0], AURA_COLOURS[1], life / 0.45)
          : mixc(AURA_COLOURS[1], AURA_COLOURS[2], (life - 0.45) / 0.55),
      light =
        AURA_LIGHT * power * min(1, life * 8) * (1 - life) ** 1.05 * (0.35 + 0.8 * flame) * (1 - 0.45 * low);
    aura.set(
      [
        W / 2 + x * stageS,
        stageY - y * stageS,
        unit * (1.05 - 0.4 * life),
        NUMBERS[floor(Hc[(i * 5 + floor(age * 5)) % 5000] * 10)],
        c[0] / 255,
        c[1] / 255,
        c[2] / 255,
        light,
      ],
      i * AF,
    );
  }
}
function drawAura(t, move, power) {
  placeAura(t, power);
  const S = (n) => gl.getUniformLocation(pf, n);
  gl.useProgram(pf);
  gl.uniform2f(S("screen"), W, H);
  gl.uniform3f(S("place"), view.x * W + move[0] * view.z, view.y * H + move[1] * view.z, view.z);
  gl.uniform1f(S("px"), dpr);
  gl.uniform2f(S("area"), G.C * G.w, G.R * G.h);
  gl.uniform1i(S("outline"), 1);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, G.edge);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, G.tex);
  gl.bindBuffer(gl.ARRAY_BUFFER, auraBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, aura, gl.DYNAMIC_DRAW);
  const p = gl.getAttribLocation(pf, "p"),
    c = gl.getAttribLocation(pf, "c");
  useInputs(p, c);
  gl.vertexAttribPointer(p, 4, gl.FLOAT, false, AF * 4, 0);
  gl.vertexAttribPointer(c, 4, gl.FLOAT, false, AF * 4, 16);
  gl.drawArrays(gl.POINTS, 0, AURA);
}
