import assert from "node:assert/strict";
import { test } from "node:test";
import { damp, span } from "../lib/scroll-engine/math";
import { locate, localOf } from "../lib/scroll-engine/timeline";

test("progress maps to the right clip, including both ends", () => {
  assert.deepEqual(locate(0, 4), { index: 0, local: 0 });
  assert.deepEqual(locate(0.25, 4), { index: 1, local: 0 });
  assert.deepEqual(locate(0.375, 4), { index: 1, local: 0.5 });
  assert.deepEqual(locate(1, 4), { index: 3, local: 1 });
  assert.deepEqual(locate(-2, 4), { index: 0, local: 0 });
  assert.deepEqual(locate(9, 4), { index: 3, local: 1 });
});

test("neighbouring clips park on the frames that meet at a handoff", () => {
  assert.equal(localOf(0.25, 4, 0), 1);
  assert.equal(localOf(0.25, 4, 1), 0);
});

test("damping covers the same distance at 60 Hz and 120 Hz", () => {
  let a = 0, b = 0;
  for (let i = 0; i < 60; i++) a = damp(a, 1, 9, 1 / 60);
  for (let i = 0; i < 120; i++) b = damp(b, 1, 9, 1 / 120);
  assert.ok(Math.abs(a - b) < 1e-9);
});

test("span clamps and survives a zero-width range", () => {
  assert.equal(span(5, 0, 10), 0.5);
  assert.equal(span(-1, 0, 10), 0);
  assert.equal(span(1, 1, 1), 1);
});
