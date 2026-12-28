// Turning the view with a captured mouse, for browsers that won't give us its raw movement (see lock()
// in walk.js). They put the hidden cursor back in the middle whenever it comes near the edge of the
// window, and reports still on their way are then measured from the wrong place: the view would leap a
// third of the window. A hand doesn't move that far between two reports, so those are left out.
export const leap = (x, y, w = innerWidth, h = innerHeight) => Math.abs(x) > w * 0.3 || Math.abs(y) > h * 0.3;

// One picture's worth of movement. parts: the separate reports it was added up from, if known.
export function steady(x, y, parts, w, h) {
  let sx = 0, sy = 0, gx = 0, gy = 0;
  for (const p of parts || []) { sx += p.movementX; sy += p.movementY; if (!leap(p.movementX, p.movementY, w, h)) { gx += p.movementX; gy += p.movementY; } }
  if (parts && parts.length && Math.abs(sx - x) < 2 && Math.abs(sy - y) < 2) return [gx, gy];
  return leap(x, y, w, h) ? [0, 0] : [x, y];
}
