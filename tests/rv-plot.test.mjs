// Tests for the pure helpers in assets/rv-plot.js. Run: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { _: h } = createRequire(import.meta.url)("../assets/rv-plot.js");

test("toX reads years, months, days and numbers", () => {
  assert.equal(h.toX("2026"), Date.UTC(2026, 0, 1));
  assert.equal(h.toX("2026-12"), Date.UTC(2026, 11, 1));
  assert.equal(h.toX("2026-12-27"), Date.UTC(2026, 11, 27));
  assert.equal(h.toX(42), 42);
  assert.ok(Number.isNaN(h.toX("Dec 27")));
});

test("fmtDate writes yyyy-mm-dd", () => {
  assert.equal(h.fmtDate(h.toX("2027-01-02")), "2027-01-02");
});

test("fmtNum uses commas from 1,000 and trims decimals", () => {
  assert.equal(h.fmtNum(12500), "12,500");
  assert.equal(h.fmtNum(2026.4), "2,026");
  assert.equal(h.fmtNum(12.34), "12.3");
  assert.equal(h.fmtNum(0.125), "0.13");
  assert.equal(h.fmtNum(null), "–");
});

test("ticks gives about three nice values covering the range", () => {
  assert.deepEqual(h.ticks(0, 100, 3), [0, 50, 100]);
  assert.deepEqual(h.ticks(0, 87, 3), [0, 50, 100]);
  assert.deepEqual(h.ticks(0.2, 0.9, 3), [0, 0.5, 1]);
  const t = h.ticks(1200, 5400, 3);
  assert.ok(t[0] <= 1200 && t.at(-1) >= 5400 && t.length <= 4);
  assert.deepEqual(h.ticks(0, 119, 3), [0, 50, 100, 150]);
  assert.deepEqual(h.ticks(5, 5), [5]);
});

test("logTicks gives powers of ten", () => {
  assert.deepEqual(h.logTicks(0.5, 300), [0.1, 1, 10, 100, 1000]);
});

test("extent skips gaps and widens a flat range", () => {
  assert.deepEqual(h.extent([3, null, 1, NaN, 7]), [1, 7]);
  assert.deepEqual(h.extent([4, 4]), [3, 5]);
  assert.deepEqual(h.extent([]), [0, 1]);
});

test("spread keeps end labels apart and inside the plot", () => {
  const out = h.spread([50, 52, 51], 12, 0, 200);
  const s = [...out].sort((a, b) => a - b);
  assert.ok(s[1] - s[0] >= 12 && s[2] - s[1] >= 12);
  const low = h.spread([195, 198], 12, 0, 200);
  assert.ok(Math.max(...low) <= 200 && Math.abs(low[0] - low[1]) >= 12);
});

test("nearest finds the closest x", () => {
  assert.equal(h.nearest([1, 5, 9], 6), 1);
  assert.equal(h.nearest([1, 5, 9], 8), 2);
  assert.equal(h.nearest([1], 100), 0);
});
