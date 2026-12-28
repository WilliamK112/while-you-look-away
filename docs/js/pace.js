// How often to paint. A fast screen asks for 144 or 240 pictures a second; every second or third is
// enough here, looks the same and keeps the machine cool. Frames are always evenly spaced.
export function createPace() {
  let seen = 0, beat = 16.7, low = 99, since = 0, turn = 0;
  // now: the screen's own clock in ms. gap: the time between pictures we'd like. True means paint.
  return (now, gap) => {
    const d = now - seen; seen = now; if (d > 2 && d < low) low = d;
    since += Math.min(d, 100); if (since > 700) { if (low < 60) beat = low; low = 99; since = 0; }
    if (++turn < Math.max(1, Math.round(gap / beat))) return false;
    turn = 0; return true;
  };
}
