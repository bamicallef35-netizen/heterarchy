import test from "node:test";
import assert from "node:assert/strict";
import * as J from "../web/joint.js";

// Lengths along a beam, read off models/joint/three-beam-joint.blend, in metres:
// from the prop to the face where the neighbour lands, and to the beam's own end.
const A = 1.0 - 0.2166, L = 1.1732;

test("the landing ratio is the one in the model", () => {
  assert.ok(Math.abs(A / L - J.LANDING) < 0.001);
});

test("every joint passes on 2.01 times the load, the figure in the drawings", () => {
  assert.equal(J.passedOn().toFixed(2), "2.01");
  for (const r of J.joint([1, 1, 1]).R) assert.equal(r.toFixed(2), "2.01");
});

test("the props carry the whole load, for any loads", () => {
  for (const P of [[1, 1, 1], [1, 0, 0], [3, 1, 7]]) {
    const sum = (a) => a.reduce((x, y) => x + y, 0);
    assert.ok(Math.abs(sum(J.joint(P).props) - sum(P)) < 1e-9);
  }
});

test("a load on one beam reaches all three joints", () => {
  assert.ok(J.joint([1, 0, 0]).R.every((r) => r > 0.4));
});

test("with a beam out and nothing propped, none stands; propped, the other two do", () => {
  for (const i of [0, 1, 2]) {
    assert.deepEqual(J.without(i), []);
    assert.equal(J.without(i, [0, 1, 2]).length, 2);
  }
});
