// The joint of the houses: three beams, each ending on the side of the next.
// Engineers call it a reciprocal frame. No beam is the main beam.
//
// Beam i stands on a prop at its far end (x = 0). Its own load P[i] and the end
// of beam i-1 both land on it at x = b. Its own end (x = L) rests on beam i+1.
// Moments about the prop of beam i:   R[i] * L = (P[i] + R[i-1]) * b

export const LANDING = 0.668;                 // b / L

export function joint(P, landing = LANDING) {
  const k = landing, n = P.length;
  // R[i] = k (P[i] + R[i-1]) round a closed ring of n beams
  const R = P.map((_, i) => {
    let s = 0;
    for (let j = 0; j < n; j++) s += Math.pow(k, j + 1) * P[(i - j + n * n) % n];
    return s / (1 - Math.pow(k, n));
  });
  const props = P.map((p, i) => p + R[(i - 1 + n) % n] - R[i]);
  return { R, props };
}

// Force through each joint per unit of load, when all beams are loaded alike.
export const passedOn = (landing = LANDING) => landing / (1 - landing);

// Take one beam out: the beam that ended on it has nothing under its end.
export function without(i, propped = [], n = 3) {
  const left = Array.from({ length: n }, (_, k) => k).filter((k) => k !== i);
  const standing = new Set(left);
  let changed = true;
  while (changed) {
    changed = false;
    for (const b of [...standing]) {
      const rest = (b + 1) % n;
      if (!standing.has(rest) && !propped.includes(b)) { standing.delete(b); changed = true; }
    }
  }
  return [...standing];
}
