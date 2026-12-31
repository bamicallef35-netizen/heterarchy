// The power of the houses: three 48 V buses in a ring, with no master.
//
// Voltage is the only signal. A battery's converter holds its bus at 48 V when
// empty and 54 V when full. A tie passes 10 A for every volt of difference,
// from the higher bus to the lower, and never more than 30 A.
//
// Quasi-static: the converters are taken as instant. Whether three real
// converters and three real ties stay steady together is a bench test.

export const EMPTY_V = 48, FULL_V = 54, A_PER_V = 10, MAX_A = 30, KWH = 10;

export const volts = (charge) => EMPTY_V + (FULL_V - EMPTY_V) * charge;
export const tieAmps = (vFrom, vTo) => Math.max(-MAX_A, Math.min(MAX_A, A_PER_V * (vFrom - vTo)));

// The ring. Cut one and it is a line, which still joins all three.
export const TIES = [[0, 1], [1, 2], [2, 0]];

// One step of dt hours. charge: three numbers from 0 to 1.
export function step(charge, dt = 1 / 60, ties = TIES) {
  const v = charge.map(volts), kw = [0, 0, 0];
  for (const [a, b] of ties) {
    const amps = tieAmps(v[a], v[b]);
    kw[a] -= (amps * v[a]) / 1000;
    kw[b] += (amps * v[b]) / 1000;
  }
  return charge.map((c, i) => c + (kw[i] * dt) / KWH);
}

export const spread = (charge) => Math.max(...charge) - Math.min(...charge);

// Hours until the three buses stand within `within` of one another.
export function hoursToLevel(charge, { within = 0.02, ties = TIES, dt = 1 / 60, limit = 200 } = {}) {
  let t = 0;
  while (spread(charge) > within && t < limit) { charge = step(charge, dt, ties); t += dt; }
  return { hours: t, charge };
}
