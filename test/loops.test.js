import test from "node:test";
import assert from "node:assert/strict";
import * as L from "../web/loops.js";

const only = (...on) => ({ ...L.none(), ...Object.fromEntries(on.map((l) => [l, true])) });

test("each loop overrides one other, and the three close into a circle", () => {
  let l = "ground"; const walk = [];
  for (let i = 0; i < 3; i++) { walk.push(l); l = L.OVERRIDES[l]; }
  assert.equal(l, "ground");
  assert.equal(new Set(walk).size, 3);
});

test("no ranking of the three gives all three choices", () => {
  const r = L.rankings();
  assert.equal(r.length, 6);
  assert.deepEqual(r.map((x) => x.right).sort(), [1, 1, 1, 2, 2, 2]);
});

test("wired on the output, all three asking at once has no settled state and hunts", () => {
  const ask = only("ground", "climate", "people");
  assert.equal(L.settled(L.onOutput, ask).length, 0);
  assert.equal(L.hunts(L.onOutput, ask), true);
});

test("wired on the output, all three asking is the only case that hunts", () => {
  const bad = L.all().filter((ask) => L.hunts(L.onOutput, ask)).map(L.key);
  assert.deepEqual(bad, ["111"]);
});

test("wired on the request, nothing hunts, from any start and in any relay order", () => {
  for (const ask of L.all()) {
    const rest = L.settled(L.onRequest, ask).map(L.key);
    assert.equal(rest.length, 1, L.key(ask));
    assert.equal(L.hunts(L.onRequest, ask), false, L.key(ask));
    // No relay ever moves twice: each one goes straight to where it stays.
    for (const s of L.all())
      for (const r of L.reachable(L.onRequest, ask, s))
        for (const l of L.LOOPS) assert.ok(r[l] === s[l] || r[l] === L.onRequest(ask)[l]);
  }
});

test("one loop asking gets its state; of two, the overriding one gets its state", () => {
  for (const l of L.LOOPS) {
    assert.equal(L.request(L.onRequest(only(l))), L.STATE[l]);
    assert.equal(L.request(L.onRequest(only(l, L.OVERRIDES[l]))), L.STATE[l]);
  }
});

test("all three asking gets no request, so the house holds where it stands", () => {
  assert.equal(L.request(L.onRequest(only(...L.LOOPS))), null);
});

test("at most one loop ever gets through", () => {
  for (const ask of L.all())
    assert.ok(L.LOOPS.filter((l) => L.onRequest(ask)[l]).length <= 1);
});

test("a unit is stopped by one inhibiting input however many excite it", () => {
  assert.equal(L.unit([1, 1, 1], [1]), false);
  assert.equal(L.unit([1, 0, 0], [0], 2), false);
  assert.equal(L.unit([1, 1, 0], [0], 2), true);
});
