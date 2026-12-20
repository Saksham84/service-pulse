import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { clean, stats, compare } from "./public/data.js";
const input = JSON.parse(
  readFileSync(new URL("./service-usage.json", import.meta.url)),
);
const data = clean(input);
test("snapshot retains 239 unique service days and reports the gateway gap", () => {
  assert.equal(data.rows.length, 239);
  assert.equal(data.services.length, 8);
  assert.equal(data.dates.length, 30);
  assert.equal(data.notes.length, 6);
  assert.ok(data.notes.some((n) => n.includes("2026-10-19 web-gateway")));
  assert.equal(stats(data.rows).requests, 44229319);
});
test("case collision keeps the canonical row even when input is reversed", () => {
  const result = clean([...input].reverse());
  const payments = result.rows.filter(
    (r) => r.date === "2026-10-19" && r.service === "payments-api",
  );
  assert.deepEqual(
    payments.map((r) => r.requests),
    [95398],
  );
});
test("missing latency and disputed billing do not erase traffic", () => {
  const row = data.rows.find((r) => r.cost_usd === null);
  assert.equal(stats([row]).cost, null);
  assert.equal(stats([row]).requests, 273809);
  assert.equal(stats(data.rows).cost, 16713.25);
  assert.equal(stats(data.rows.filter((r) => r.p95_ms == null)).peak, null);
});
test("rate weights by request count and handles zero traffic", () => {
  assert.equal(
    stats([
      { requests: 10, errors: 5 },
      { requests: 90, errors: 0 },
    ]).rate,
    5,
  );
  assert.equal(stats([]).rate, null);
});
test("search deteriorates while incomplete windows are skipped", () => {
  const trend = (s) =>
    compare(
      data.rows.filter((r) => r.service === s),
      data.dates,
    );
  assert.equal(trend("search").delta.toFixed(2), "1.85");
  assert.equal(trend("web-gateway"), null);
  assert.equal(compare(data.rows, data.dates.slice(0, 1)), null);
});
