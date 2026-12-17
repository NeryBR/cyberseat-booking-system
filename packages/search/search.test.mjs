import { test } from "node:test";
import assert from "node:assert/strict";
import { cities, defaults, valid, shift, quantity } from "./search.ts";

test("Late evening in UTC+5 rolls the default into next year", () => {
  const now = Date.parse("2026-12-31T18:50Z");
  const filters = defaults(now);
  assert.equal(filters.today, "2026-12-31");
  assert.equal(filters.date, "2027-01-01");
  assert.equal(filters.time, "19:00");
  assert.ok(valid(filters, now));
});

test("Starts must be strictly later than the current minute in UTC+5", () => {
  const now = Date.parse("2026-12-31T19:00Z");
  const filters = defaults(now);
  assert.equal(filters.today, "2027-01-01");
  assert.equal(valid({ ...filters, time: "00:00" }, now), false);
  assert.equal(valid({ ...filters, time: "00:01" }, now), true);
});

test("Search accepts the last day of the 60-day window and real leap days", () => {
  const now = Date.parse("2028-02-01T05:00Z");
  const filters = defaults(now);
  assert.equal(shift("2028-02-28", 1), "2028-02-29");
  assert.ok(valid({ ...filters, date: "2028-02-29" }, now));
  assert.ok(valid({ ...filters, date: shift(filters.today, 60) }, now));
  assert.equal(
    valid({ ...filters, date: shift(filters.today, 61) }, now),
    false,
  );
});

test("Reject invalid calendar dates and unsupported filters", () => {
  const now = Date.parse("2027-02-01T05:00Z");
  const filters = defaults(now);
  for (const patch of [
    { date: "2027-02-29" },
    { time: "24:00" },
    { time: "12:60" },
    { players: 0 },
    { players: 6 },
    { duration: 90 },
    { duration: 420 },
    { city: "" },
    { q: "x".repeat(121) },
  ]) {
    assert.equal(
      valid({ ...filters, ...patch }, now),
      false,
      JSON.stringify(patch),
    );
  }
});

test("Supported cities and limits work across clients", () => {
  const now = Date.parse("2027-03-01T10:00Z");
  const filters = defaults(now);
  for (const city of cities) {
    assert.ok(valid({ ...filters, city, players: 1, duration: 60 }, now));
    assert.ok(
      valid(
        { ...filters, city, players: 5, duration: 360, q: "я".repeat(120) },
        now,
      ),
    );
  }
});

test("Russian labels reflect the allowed group sizes and durations", () => {
  assert.equal(quantity(1, "hours"), "1 час");
  assert.equal(quantity(3, "hours"), "3 часа");
  assert.equal(quantity(5, "players"), "5 игроков");
});
