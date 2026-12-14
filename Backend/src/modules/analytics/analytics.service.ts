import { localDay, type Context } from "../common.js";
import { days } from "../trips/calculations.js";
import type { Range } from "./analytics.schema.js";
import * as repo from "./analytics.repository.js";
export async function overview(ctx: Context, f: Range) {
  const today = localDay(ctx.zone);
  const [{ first, ...data }] = await repo.totals(ctx, f, today);
  const end = f.to && f.to < today ? f.to : today;
  const count = days(f.from ?? first ?? end, end);
  return {
    ...data,
    balance: data.income - data.spent,
    average: count ? data.spent / BigInt(count) : 0n,
  };
}
export const daily = (ctx: Context, f: Range) => repo.series(ctx, f);
export const monthly = (ctx: Context, f: Range) => repo.series(ctx, f, true);
export const tags = (ctx: Context, f: Range) => repo.tags(ctx, f);
