// The control of the houses: three loops, each overriding one other, none on top.
//
//   Ground   (wind, cold nights)   asks for state A, closed   overrides People
//   People   (the levers)          asks for state C, supper   overrides Climate
//   Climate  (room thermostats)    asks for state B, breeze   overrides Ground
//
// Each loop is one McCulloch-Pitts unit: it fires when enough exciting inputs
// are on, and a single inhibiting input stops it. A relay with one normally
// closed contact in series is the same unit in brass.

export const LOOPS = ["ground", "climate", "people"];
export const STATE = { ground: "A", climate: "B", people: "C" };
export const OVERRIDES = { ground: "people", people: "climate", climate: "ground" };
export const OVERRIDDEN_BY = Object.fromEntries(Object.entries(OVERRIDES).map(([a, b]) => [b, a]));

// McCulloch and Pitts, 1943: threshold on the sum, absolute inhibition.
export function unit(excite, inhibit = [], threshold = 1) {
  if (inhibit.some(Boolean)) return false;
  return excite.filter(Boolean).length >= threshold;
}

export const none = () => ({ ground: false, climate: false, people: false });

// Wiring 1, "on the output": each loop is stopped by the OUTPUT of the loop
// above it. The three stopping lines close into a ring.
export function onOutput(ask, out) {
  const next = {};
  for (const l of LOOPS) next[l] = unit([ask[l]], [out[OVERRIDDEN_BY[l]]]);
  return next;
}

// Wiring 2, "on the request": each loop is stopped by the REQUEST of the loop
// above it. Nothing feeds back, so the relays have nothing to chase.
export function onRequest(ask) {
  const next = {};
  for (const l of LOOPS) next[l] = unit([ask[l]], [ask[OVERRIDDEN_BY[l]]]);
  return next;
}

// The same three loops in a ranked order, for comparison.
export function ranked(ask, order = ["ground", "climate", "people"]) {
  const winner = order.find((l) => ask[l]);
  return { ...none(), ...(winner ? { [winner]: true } : {}) };
}

export const key = (s) => LOOPS.map((l) => (s[l] ? 1 : 0)).join("");
export const all = () =>
  Array.from({ length: 8 }, (_, i) => ({ ground: !!(i & 4), climate: !!(i & 2), people: !!(i & 1) }));

// Relay states that stay put under a wiring, for a given set of requests.
export const settled = (wiring, ask) => all().filter((s) => key(wiring(ask, s)) === key(s));

// Relays never move at exactly the same instant. From one state, every relay
// that wants to change may be the next to move; this walks every order.
export function reachable(wiring, ask, from) {
  const seen = new Map([[key(from), from]]);
  const queue = [from];
  while (queue.length) {
    const s = queue.shift();
    const want = wiring(ask, s);
    for (const l of LOOPS) {
      if (want[l] === s[l]) continue;
      const n = { ...s, [l]: want[l] };
      if (!seen.has(key(n))) { seen.set(key(n), n); queue.push(n); }
    }
  }
  return [...seen.values()];
}

// Does this wiring hunt for these requests? It hunts if some start can reach
// no settled state, whatever order the relays move in.
export function hunts(wiring, ask) {
  const rest = new Set(settled(wiring, ask).map(key));
  return all().some((s) => !reachable(wiring, ask, s).some((r) => rest.has(key(r))));
}

// The one state the house is asked for, or null when no loop gets through.
export function request(out) {
  const on = LOOPS.filter((l) => out[l]);
  return on.length === 1 ? STATE[on[0]] : null;
}

// McCulloch, 1945: is there any ranking of the three that predicts all three
// choices? Returns, for every ranking, how many of the three it gets right.
export function rankings() {
  const perms = LOOPS.flatMap((a) => LOOPS.filter((b) => b !== a).map((b) => [a, b, LOOPS.find((c) => c !== a && c !== b)]));
  return perms.map((order) => ({
    order,
    right: LOOPS.filter((l) => order.indexOf(l) < order.indexOf(OVERRIDES[l])).length,
  }));
}
