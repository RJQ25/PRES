// Taps, drags, buttons, and starting everything.

let want = 0, // 0 bouquet, 1 portrait
  m = 0; // slides between the two
let turn = 0, // how far it is turned
  tilt = 0.18, // how far it is tipped
  vel = 0; // glide after letting go
let holo = 0, // 0 together, 1 scattered into layers
  over = 0, // 1 while she is dragging
  rest = 9; // seconds since the last drag
let clock = 0,
  last = 0;

const go = $("go");

// Bouquet <-> portrait
const flip = () => {
  want = 1 - want;
  if (still) m = want;
  updateScreen();
};

// The line at the bottom, the papers and the zoom buttons
function updateScreen() {
  const portrait = want && m >= 1,
    left = papers.length - opened;
  const text = !want
    ? HINTS.bouquet
    : allRead()
      ? HINTS.back
      : !opened
        ? HINTS.first
        : left > 1
          ? HINTS.more
          : HINTS.last;
  if (go.textContent != text) go.textContent = text;
  go.disabled = zoomed() || (!!want && !portrait); // hidden while zoomed in or changing
  go.classList.toggle("show", portrait && allRead());
  document.body.classList.toggle("papers", portrait && !zoomed());
  $("zoomout").disabled = !zoomed();
}
go.onclick = () => (!want || allRead() ? flip() : openPaper(nextPaper()));
$("zoomin").onclick = () => zoomAt(W / 2, zoomed() ? H / 2 : stageY, 1.7);
$("zoomout").onclick = () => zoomAt(W / 2, H / 2, 1 / 1.7);

// Fingers or mouse: one finger drags, two fingers zoom
const fingers = new Map();
let moved = 0,
  pinched = false,
  drag = false;
const spread = () => {
  const [a, b] = [...fingers.values()];
  return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
};
cv.onpointerdown = (e) => {
  if (!fingers.size) {
    moved = 0;
    pinched = false;
  }
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  cv.setPointerCapture(e.pointerId);
  if (fingers.size > 1) {
    pinched = true;
    over = 0;
  }
  drag = fingers.size == 1;
};
cv.onpointermove = (e) => {
  const p = fingers.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p[0],
    dy = e.clientY - p[1];
  if (fingers.size == 2) {
    const a = spread();
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    const b = spread();
    panBy(b.x - a.x, b.y - a.y);
    zoomAt(b.x, b.y, b.d / a.d);
    return;
  }
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  moved += abs(dx) + abs(dy);
  if (pinched) return;
  if (zoomed()) {
    panBy(dx, dy); // zoomed in: dragging looks around
    return;
  }
  turn += dx * 0.011;
  vel = dx * 0.4;
  rest = 0;
  tilt = max(-0.5, min(0.9, tilt + dy * 0.005));
  if (moved > 8) over = 1;
};
cv.onpointerup = cv.onpointercancel = (e) => {
  if (!fingers.delete(e.pointerId)) return;
  const tap = moved < 8 && !pinched && e.type == "pointerup";
  if (tap && !zoomed() && (m == 0 || m == 1)) flip(); // tap: bouquet to portrait, portrait to bouquet
  drag = false;
  over = 0;
};
cv.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0016));
  },
  { passive: false },
);
document.addEventListener("gesturestart", (e) => e.preventDefault()); // iPhone: no page zoom

// If the phone cannot keep up, draw slightly fewer pixels so the floating stays smooth
let slow = 0,
  counted = 0;
function watchSpeed(ms) {
  if ((m > 0 && m < 1) || holo > 0 || quality <= 2 || ms > 200) return;
  counted++;
  if (ms > 22) slow++;
  if (counted < 90) return;
  if (slow > 45) {
    quality = 2;
    size();
  }
  slow = counted = 0;
}

// Start
const loop = (now) => {
  const dt = min(0.05, (now - (last || now)) / 1000);
  const before = last || now;
  last = now;
  frame(clock + dt, dt);
  watchSpeed(now - before);
  if (!self.HALT) requestAnimationFrame(loop);
};
self.addEventListener("resize", size);
Promise.race([
  Promise.all([document.fonts.load("40px Msg", "Hi"), document.fonts.load("20px Dig", "0")]),
  new Promise((done) => setTimeout(done, 1500)),
])
  .catch(() => {})
  .then(() => {
    size();
    requestAnimationFrame(loop);
  });
