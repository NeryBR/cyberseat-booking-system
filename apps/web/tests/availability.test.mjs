import assert from "node:assert/strict";
import { test } from "node:test";
import { busy, findRow } from "../src/features/booking/availability.ts";

const first = {
  id: "first",
  start: 100,
  end: 200,
  seats: [1, 2],
  price: 100,
  cancelled: false,
};

test("A booking blocks only its own half-open interval", () => {
  assert.deepEqual(busy([first], 90, 100), []);
  assert.deepEqual(busy([first], 200, 220), []);
  assert.deepEqual(busy([first], 150, 210), [1, 2]);
});

test("Cancelled visits free their seats and overlapping slots count each PC once", () => {
  const next = { ...first, id: "next", start: 200, end: 300 };
  assert.deepEqual(busy([first, next], 150, 250), [1, 2]);
  assert.deepEqual(busy([{ ...first, cancelled: true }], 110, 120), []);
});

test("A team fits in one row even when consecutive numbers straddle two rows", () => {
  assert.deepEqual(findRow(3, [1, 3]), [6, 7, 8]);
  assert.deepEqual(findRow(3, [1, 3, 8]), []);
  assert.deepEqual(findRow(5, []), [1, 2, 3, 4, 5]);
});
