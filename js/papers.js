// The three flying envelopes (drawn with numbers) and the message card.

const papers = [...document.querySelectorAll(".paper")],
  note = $("note");
let opened = 0; // how many messages she has read so far

// The trick: a new paper always opens the next message in order.
// A paper that was already opened shows its own message again.
function openPaper(paper) {
  if (paper.message == null) {
    paper.message = opened++;
    paper.classList.add("read");
    paper.setAttribute("aria-label", "Envelope " + opened + ", opened");
    drawEnvelope(paper);
  }
  const { title, text } = MESSAGES[paper.message];
  typing++;
  note.classList.remove("closing");
  if (!note.open) note.showModal();
  $("hey").textContent = title;
  $("words").textContent = text;
  fitLetter();
  setUpLetter();
  decode($("hey"), title, 600);
  decode($("words"), text, 1500);
}

// Make the words exactly as big as the screen allows, so the whole message shows at once
function fitLetter() {
  const words = [$("hey"), $("words")];
  for (const el of words) el.style.height = "";
  note.classList.toggle("short", innerHeight < 620);
  for (let size = 18; size >= 11; size -= 0.5) {
    note.style.fontSize = size + "px";
    if (note.offsetHeight <= innerHeight - 20) break;
  }
  for (const el of words) el.style.height = el.offsetHeight + "px"; // hold still while the numbers settle
}

// Closing: the letter slides back in, then the envelope floats away
let closeTimer = 0;
function closeNote() {
  if (note.classList.contains("closing")) return;
  if (still) return note.close();
  note.classList.add("closing");
  clearTimeout(closeTimer);
  closeTimer = setTimeout(() => note.close(), 880);
}
const allRead = () => opened >= papers.length;
const nextPaper = () => papers.find((p) => p.message == null);

papers.forEach((p) => (p.onclick = () => openPaper(p)));
$("close").onclick = closeNote;
note.onclick = (e) => {
  if (e.target == note) closeNote();
};
note.oncancel = (e) => {
  e.preventDefault(); // the Esc or back button gets the smooth close too
  closeNote();
};

// Numbers settle into letters
let typing = 0;
function decode(el, text, ms) {
  if (still) {
    el.textContent = text;
    return;
  }
  const t0 = performance.now() + 850, // wait until the letter has finished sliding up
    id = typing;
  let shownAt = -100;
  const step = (now) => {
    if (id != typing) return;
    if (now - shownAt < 40) return requestAnimationFrame(step);
    shownAt = now;
    const k = (max(0, now - t0) / ms) * text.length;
    el.textContent = [...text]
      .map((c, i) => (i < k - 6 || /\s/.test(c) ? c : floor(Math.random() * 10)))
      .join("");
    if (k < text.length + 6) requestAnimationFrame(step);
    else el.textContent = text;
  };
  requestAnimationFrame(step);
}

// ---- The open letter: numbers around its edge, with two lights running along them ----
const EDGE = [7.4, 11]; // size of one number on the letter, in px
let letter = null;

function setUpLetter() {
  const sheet = $("sheet"),
    pocket = $("pocket"),
    grid = (box) => {
      const w = box.offsetWidth,
        h = box.offsetHeight,
        pen = sharpCanvas(box.querySelector("canvas"), w, h);
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      const cols = Math.round(w / EDGE[0]),
        rows = Math.round(h / EDGE[1]);
      return {
        pen,
        w,
        h,
        cols,
        rows,
        cw: w / cols,
        ch: h / rows,
        digits: Array.from({ length: cols * rows }, anyNumber),
      };
    };
  const first = !letter;
  letterStart = performance.now() + 1150; // the lights start running after the slide
  letter = { sheet: grid(sheet), pocket: grid(pocket) };
  drawLetter(0);
  if (first && !still) requestAnimationFrame(runLetter);
}
let lastDraw = 0,
  letterStart = 0;
function runLetter(now) {
  if (!note.open) {
    letter = null;
    return;
  }
  if (now > letterStart && now - lastDraw > 33 && !note.classList.contains("closing")) {
    lastDraw = now;
    drawLetter((now - letterStart) / 1000);
  }
  requestAnimationFrame(runLetter);
}

function drawLetter(t) {
  const cell = (g, c, r, color, back) => {
    const x = c * g.cw,
      y = r * g.ch,
      i = r * g.cols + c;
    if (Math.random() < 0.012) g.digits[i] = anyNumber(); // a number changes now and then
    if (back) {
      g.pen.fillStyle = back;
      g.pen.fillRect(x, y, g.cw + 0.4, g.ch + 0.4);
    }
    g.pen.fillStyle = color;
    g.pen.fillText(g.digits[i], x + g.cw / 2, y + g.ch / 2 + 0.6);
  };
  const { sheet: s, pocket: p } = letter;
  for (const g of [s, p]) {
    g.pen.clearRect(0, 0, g.w, g.h);
    g.pen.font = g.ch * 0.98 + "px Dig, monospace";
  }
  // the letter: faint numbers like watermarks, bright ones along the edge
  const round = 2 * (s.cols + s.rows);
  for (let r = 0; r < s.rows; r++)
    for (let c = 0; c < s.cols; c++) {
      const edge = !r || !c || c == s.cols - 1;
      if (!edge) {
        if ((c * 7 + r * 13) % 11 == 0) cell(s, c, r, "rgba(190,170,255,.09)");
        continue;
      }
      const place = !c ? s.rows - r : !r ? s.rows + c : s.rows + s.cols + r; // steps along the edge
      let light = 0;
      for (const start of [0, round / 2]) {
        const behind = (((t * 26 + start - place) % round) + round) % round;
        light = max(light, 1 - behind / 22);
      }
      light = max(0, light);
      cell(
        s,
        c,
        r,
        `rgba(255,${190 + 60 * light},${220 + 30 * light},${0.5 + 0.5 * light})`,
        `rgba(255,111,181,${0.13 + 0.55 * light})`,
      );
    }
  // the envelope in front, with a dip in the middle where the letter comes out
  for (let c = 0; c < p.cols; c++) {
    const side = min(c, p.cols - 1 - c) / (p.cols / 2),
      dip = Math.round(side * 4.6);
    for (let r = dip; r < p.rows; r++) {
      const edge = r == dip || !c || c == p.cols - 1 || r == p.rows - 1,
        shimmer = 0.5 + 0.5 * sin(t * 2 + c * 0.22 + r * 0.3);
      if (edge)
        cell(p, c, r, "#fff4fa", `rgb(${165 + 45 * shimmer},${72 + 22 * shimmer},${126 + 28 * shimmer})`);
      else cell(p, c, r, "rgba(255,190,222,.2)", "#3a1c40");
    }
  }
}

// ---- Drawing: a simple envelope outline made of numbers, with a soft light behind it ----
const CELL = [3.6, 5.3]; // size of one number, in px
const PAPER = { w: 72, h: 68, top: 21 }; // the envelope starts at "top", the open flap goes above it
const anyNumber = () => "0123456789"[floor(Math.random() * 10)];

function sharpCanvas(canvas, w, h) {
  const q = 3,
    pen = canvas.getContext("2d");
  canvas.width = w * q;
  canvas.height = h * q;
  canvas.style.width = w + "px";
  canvas.style.height = h + "px";
  pen.scale(q, q);
  return pen;
}

function drawEnvelope(paper) {
  const [glowCanvas, body] = paper.querySelectorAll("canvas"),
    isOpen = paper.message != null,
    { w, h, top } = PAPER;

  // the light (style.css fades it away once the envelope is opened)
  const pad = 34,
    light = sharpCanvas(glowCanvas, w + pad * 2, h - top + pad * 2);
  light.fillStyle = "#ff7fbd";
  light.shadowColor = "#ff6fb5";
  for (const blur of [90, 54, 24]) {
    light.shadowBlur = blur;
    light.fillRect(pad + 4, pad + 4, w - 8, 34);
  }

  // the envelope
  const pen = sharpCanvas(body, w, h);
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.font = CELL[1] * 1.14 + "px Dig, monospace";
  const cols = floor(w / CELL[0]),
    rows = floor((h - top) / CELL[1]),
    flapRows = floor(rows * 0.62);
  const put = (c, r, color, back) => {
    const x = c * CELL[0],
      y = top + r * CELL[1];
    pen.globalAlpha = 1;
    pen.fillStyle = back;
    pen.fillRect(x, y, CELL[0] + 0.15, CELL[1] + 0.15);
    pen.fillStyle = color;
    pen.fillText(anyNumber(), x + CELL[0] / 2, y + CELL[1] / 2 + 0.3);
  };
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const edge = !r || r == rows - 1 || c < 1 || c == cols - 1,
        fold = (min(c, cols - 1 - c) / (cols / 2)) * flapRows, // how low the flap line is in this column
        line = !isOpen && abs(r - fold) < 0.62;
      if (edge || line) put(c, r, "#fff4fa", "#b85a8c");
      else put(c, r, "rgba(255,190,222,.34)", "#3a1c40");
    }
  if (isOpen)
    for (let c = 0; c < cols; c++) {
      const up = (min(c, cols - 1 - c) / (cols / 2)) * 3.7; // the flap, lifted
      put(c, -Math.round(up), "#fff4fa", "#b85a8c");
    }
}
document.fonts.load("20px Dig", "0").finally(() => papers.forEach(drawEnvelope));
addEventListener("resize", () => {
  if (!note.open || note.classList.contains("closing")) return;
  fitLetter();
  setUpLetter();
});
