import { expect, it } from "vitest";
import { localDay, utilization } from "../modules/common.js";
import { tripStats, days } from "../modules/trips/calculations.js";
import type { Trip } from "../generated/prisma/client.js";
it("evaluates budget thresholds with exact minor units", () => {
  for (const [spent, threshold] of [
    [7499, 0],
    [7500, 75],
    [8999, 75],
    [9000, 90],
    [10000, 100],
    [10100, 100],
  ]) {
    expect(utilization(10000n, BigInt(spent))).toMatchObject({
      threshold,
      remaining: 10000n - BigInt(spent),
    });
  }
});
it("counts local days including DST changes", () => {
  expect(days("2026-03-07", "2026-03-09")).toBe(3);
  const d = new Date("2025-12-31T18:30:00Z");
  expect(localDay("Asia/Kolkata", d)).toBe("2026-01-01");
  expect(localDay("America/New_York", d)).toBe("2025-12-31");
});
it("rounds allowances down and handles overspending, open trips and zero days", () => {
  const trip = {
    startDate: new Date("2026-01-01"),
    endDate: new Date("2026-01-04"),
    status: "ACTIVE",
    amount: 10000n,
  } as Trip;
  const totals = { income: 15000n, spent: 1001n };
  const stats = tripStats(trip, "UTC", totals, "2026-01-02");
  expect(stats).toMatchObject({
    average: 500n,
    remaining: 8999n,
    remainingDays: 3,
    allowance: 2999n,
  });
  expect(tripStats(trip, "UTC", { ...totals, spent: 11000n }, "2026-01-02").allowance).toBe(0n);
  expect(tripStats(trip, "UTC", totals, "2026-01-05").allowance).toBeNull();
  expect(tripStats({ ...trip, endDate: null }, "UTC", totals, "2025-12-30")).toMatchObject({
    allowance: null,
    average: 0n,
  });
});
