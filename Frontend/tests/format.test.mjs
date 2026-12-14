import test from "node:test";
import assert from "node:assert/strict";
import { money, decimal, paise, dateKey, range } from "../src/lib/format.ts";

test("the keypad and formatter keep paise exact", () => {
  assert.equal(paise("12.30") + paise("0.01"), 1231n);
  assert.equal(paise("0.1"), 10n);
  assert.equal(money(-123456789n), "−₹12,34,567.89");
  assert.equal(paise(decimal(999999999999999n)), 999999999999999n);
});
test("malformed amounts cannot be submitted", () => {
  for (const s of ["", "-1", "1.345", "1e3", "NaN", "0.00", "10000000000000"])
    assert.equal(paise(s), 0n);
});
test("calendar ranges start at local midnight and weeks start on Monday", () => {
  const d = new Date(2026, 1, 1, 0, 1);
  assert.equal(dateKey(d), "2026-02-01");
  assert.deepEqual(range("This week", d), { from: "2026-01-26", to: "2026-02-01" });
  assert.deepEqual(range("This month", d), { from: "2026-02-01", to: "2026-02-01" });
  assert.deepEqual(range("All time", d), {});
});
