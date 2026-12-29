import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  initial,
  summary,
  localSearch,
  total,
  exportCSV,
  restore,
} from "../src/model.ts";
const db = JSON.parse(readFileSync("public/foods.json")).map(([name, n]) => ({
  name,
  n,
  unit: "100 g",
}));
const banana = localSearch(db, "banana raw").find(
  (f) => f.name === "Bananas, raw",
);
const date = "2026-12-29";
const state = {
  ...initial,
  diary: [{ ...banana, qty: 2, date, meal: 0, time: "08:00" }],
};
test("USDA, portions and recipe division", () => {
  assert.equal(db.length, 7795);
  assert.ok(localSearch(db, "kwik trip tenders").length >= 1);
  assert.equal(banana.n[0], 89);
  assert.deepEqual(total(state.diary, 2), banana.n);
});
test("weekday targets and workout credit", () => {
  const s = {
    ...state,
    days: { 2: [1900, 230, 100, 60] },
    activity: [{ date, cal: 100 }],
  };
  assert.equal(summary(s, date).left, 1822);
  assert.equal(summary({ ...s, credit: false }, date).left, 1722);
});
test("CSV and JSON round trip and malformed backup", () => {
  assert.deepEqual(restore(exportCSV(state), true), state);
  assert.deepEqual(restore(JSON.stringify(state), false), state);
  assert.throws(() => restore('{"version":1}', false));
});
