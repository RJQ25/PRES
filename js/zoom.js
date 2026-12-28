// Zoom: pinch on a phone, scroll wheel on a computer, or the + and - buttons.

const MAX_ZOOM = 6;
const view = { z: 1, x: 0, y: 0 }; // what is on screen now (x and y are shifts, as a share of the screen)
const aim = { z: 1, x: 0, y: 0 }; // where it is heading
const zoomed = () => aim.z > 1.02;

// Keep the picture covering the screen
const clampAim = () => {
  aim.z = max(1, min(MAX_ZOOM, aim.z));
  aim.x = max(1 - aim.z, min(0, aim.x));
  aim.y = max(1 - aim.z, min(0, aim.y));
};
// Zoom by a factor while the point under px, py stays where it is
function zoomAt(px, py, factor) {
  const u = px / W,
    v = py / H,
    z = max(1, min(MAX_ZOOM, aim.z * factor)),
    f = z / aim.z;
  aim.x = u - (u - aim.x) * f;
  aim.y = v - (v - aim.y) * f;
  aim.z = z;
  clampAim();
}
function panBy(dx, dy) {
  aim.x += dx / W;
  aim.y += dy / H;
  clampAim();
}
// Glide towards the aim on every frame
function moveView(dt) {
  const f = still ? 1 : 1 - Math.exp(-dt * 14);
  for (const k of ["x", "y", "z"]) view[k] += (aim[k] - view[k]) * f;
}
