import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../web/ring.js";

test("a bus reads 48 V empty and 54 V full", () => {
  assert.equal(R.volts(0), 48); assert.equal(R.volts(1), 54);
});

test("a tie passes 10 A a volt, downhill, and stops at 30 A", () => {
  assert.equal(R.tieAmps(51.4, 50.1).toFixed(6), "13.000000");
  assert.equal(R.tieAmps(50, 51), -10);
  assert.equal(R.tieAmps(54, 48), 30);
});

const starts = [[1, 0, 0], [0, 1, .5], [.9, .1, .4], [1, 1, 0], [.2, .2, .9]];

test("three buses level out with no master, whole ring", () => {
  for (const s of starts) assert.ok(R.hoursToLevel(s).hours < 24, String(s));
});

test("they still level out with any one tie cut", () => {
  for (const s of starts) for (const cut of [0, 1, 2]) {
    const ties = R.TIES.filter((_, i) => i !== cut);
    assert.ok(R.hoursToLevel(s, { ties }).hours < 48, `${s} cut ${cut}`);
  }
});

test("the highest bus never rises and the lowest never falls on the way", () => {
  for (const s of starts) {
    let c = s;
    for (let i = 0; i < 2000; i++) {
      const n = R.step(c);
      assert.ok(Math.max(...n) <= Math.max(...c) + 1e-9 && Math.min(...n) >= Math.min(...c) - 1e-9);
      c = n;
    }
  }
});

test("two ties cut leaves one bus on its own", () => {
  const { charge } = R.hoursToLevel([1, .5, 0], { ties: [[0, 1]], limit: 50 });
  assert.equal(charge[2], 0);
});
