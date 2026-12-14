import { prisma } from "../../config/database.js";
import { Prisma, type Budget } from "../../generated/prisma/client.js";
import type { Context } from "../common.js";
export function summaries({ userId, zone }: Context, id?: string) {
  return prisma.$queryRaw<(Budget & { spent: bigint })[]>`
 SELECT b.*,COALESCE(SUM(t.amount),0)::bigint AS spent FROM "Budget" b
 LEFT JOIN "Transaction" t ON t."userId"=b."userId" AND t.type='EXPENSE'
 AND (b."tripId" IS NULL OR b."tripId"=t."tripId")
 AND t."occurredAt">=(b."startDate"::timestamp AT TIME ZONE ${zone})
 AND (b."endDate" IS NULL OR t."occurredAt"<((b."endDate"+1)::timestamp AT TIME ZONE ${zone}))
 WHERE b."userId"=${userId} ${id ? Prisma.sql`AND b.id=${id}` : Prisma.empty}
 GROUP BY b.id ORDER BY b."startDate" DESC,b.id`;
}
export const find = (db: Prisma.TransactionClient, userId: string, id: string) =>
  db.budget.findUnique({ where: { userId, id } });
export const create = (db: Prisma.TransactionClient, data: Prisma.BudgetUncheckedCreateInput) =>
  db.budget.create({ data });
export const edit = (
  db: Prisma.TransactionClient,
  userId: string,
  id: string,
  data: Prisma.BudgetUncheckedUpdateInput,
) => db.budget.update({ where: { userId, id }, data });
export const remove = (userId: string, id: string) =>
  prisma.budget.delete({ where: { userId, id }, select: { id: true } });
