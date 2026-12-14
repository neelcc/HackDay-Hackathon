import type { Trip } from "../../generated/prisma/client.js";
import { dayKey, localDay, utilization } from "../common.js";
export function days(start: string, end: string) {
  return Math.max(0, 1 + (Date.parse(end) - Date.parse(start)) / 86400000);
}
export function tripStats(
  trip: Trip,
  zone: string,
  totals: { spent: bigint; income: bigint },
  today = localDay(zone),
) {
  const start = dayKey(trip.startDate);
  const end = trip.endDate ? dayKey(trip.endDate) : null;
  const cutoff = trip.completedAt ? localDay(zone, trip.completedAt) : today;
  const elapsed = days(start, end && end < cutoff ? end : cutoff);
  const remainingDays =
    trip.status === "ACTIVE" && end ? days(today < start ? start : today, end) : 0;
  const stats = utilization(trip.amount, totals.spent);
  return {
    ...stats,
    income: totals.income,
    elapsed,
    remainingDays,
    duration: end ? days(start, end) : elapsed,
    average: elapsed ? totals.spent / BigInt(elapsed) : 0n,
    allowance: remainingDays
      ? stats.remaining > 0n
        ? stats.remaining / BigInt(remainingDays)
        : 0n
      : null,
  };
}
