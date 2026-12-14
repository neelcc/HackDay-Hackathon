import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../config/database.js";
import type { Context } from "../common.js";
import type { Range } from "./analytics.schema.js";

function scope({ userId, zone }: Context, { from, to, tripId }: Range) {
  return Prisma.sql`t."userId"=${userId}
 ${tripId ? Prisma.sql`AND t."tripId"=${tripId}` : Prisma.empty}
 ${from ? Prisma.sql`AND t."occurredAt">=(${from}::date::timestamp AT TIME ZONE ${zone})` : Prisma.empty}
 ${to ? Prisma.sql`AND t."occurredAt"<((${to}::date+1)::timestamp AT TIME ZONE ${zone})` : Prisma.empty}`;
}
export type PeriodRow = { date: string; spent: bigint; income: bigint };
export function series(ctx: Context, f: Range, monthly = false) {
  return prisma.$queryRaw<PeriodRow[]>`SELECT
 to_char(t."occurredAt" AT TIME ZONE ${ctx.zone},${monthly ? "YYYY-MM" : "YYYY-MM-DD"}) AS date,
 COALESCE(SUM(t.amount) FILTER (WHERE t.type='EXPENSE'),0)::bigint AS spent,
 COALESCE(SUM(t.amount) FILTER (WHERE t.type='INCOME'),0)::bigint AS income
 FROM "Transaction" t WHERE ${scope(ctx, f)}
 GROUP BY 1 ORDER BY 1`;
}
export function totals(ctx: Context, f: Range, today: string) {
  return prisma.$queryRaw<
    {
      income: bigint;
      spent: bigint;
      currentBalance: bigint;
      first: string | null;
      today: bigint;
      highest: string | null;
      peak: bigint;
    }[]
  >`
 WITH daily AS (
 SELECT (t."occurredAt" AT TIME ZONE ${ctx.zone})::date AS day,
 COALESCE(SUM(t.amount) FILTER (WHERE t.type='EXPENSE'),0) AS spent,
 COALESCE(SUM(t.amount) FILTER (WHERE t.type='INCOME'),0) AS income
 FROM "Transaction" t WHERE ${scope(ctx, f)} GROUP BY 1
 )
 SELECT COALESCE(SUM(spent),0)::bigint AS spent,COALESCE(SUM(income),0)::bigint AS income,
 (SELECT COALESCE(SUM(CASE WHEN t.type='EXPENSE' THEN -t.amount ELSE t.amount END),0)::bigint
 FROM "Transaction" t WHERE ${scope(ctx, { tripId: f.tripId })}) AS "currentBalance",
 MIN(day)::text AS first,COALESCE(MAX(spent),0)::bigint AS peak,
 (SELECT day::text FROM daily WHERE spent>0 ORDER BY spent DESC,day LIMIT 1) AS highest,
 (SELECT COALESCE(SUM(t.amount),0)::bigint FROM "Transaction" t WHERE t.type='EXPENSE' AND ${scope(ctx, { tripId: f.tripId, from: today, to: today })}) AS today
 FROM daily`;
}
// Pick the first surviving tag, so a deleted primary promotes the next one.
export function tags(ctx: Context, f: Range) {
  return prisma.$queryRaw<{ id: string | null; name: string; color: string; spent: bigint }[]>`
 SELECT g.id,COALESCE(g.name,'Untagged') AS name,COALESCE(g.color,'#C9C4BA') AS color,SUM(t.amount)::bigint AS spent
 FROM "Transaction" t LEFT JOIN LATERAL (
 SELECT l."tagId" FROM "TransactionTag" l WHERE l."transactionId"=t.id ORDER BY l.position LIMIT 1
 ) p ON true LEFT JOIN "Tag" g ON g.id=p."tagId" AND g."userId"=t."userId"
 WHERE t.type='EXPENSE' AND ${scope(ctx, f)}
 GROUP BY g.id ORDER BY spent DESC,g.id`;
}
