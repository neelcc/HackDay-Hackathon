import { prisma } from "../../config/database.js";
import type { TagInput } from "./tag.schema.js";
export const list = (userId: string) => prisma.$queryRaw<
  { id: string; name: string; color: string; icon: string | null; spent: bigint }[]
>`
 SELECT g.id,g.name,g.color,g.icon,COALESCE(SUM(t.amount) FILTER (WHERE t.type='EXPENSE'),0)::bigint AS spent
 FROM "Tag" g LEFT JOIN "TransactionTag" l ON g.id=l."tagId"
 LEFT JOIN "Transaction" t ON t.id=l."transactionId" AND t."userId"=g."userId"
 WHERE g."userId"=${userId} GROUP BY g.id
 ORDER BY MAX(t."createdAt") DESC NULLS LAST,g."createdAt" DESC,g.id`;
export const create = (userId: string, data: TagInput, nameKey: string) =>
  prisma.tag.create({ data: { userId, ...data, nameKey } });
export const edit = (userId: string, id: string, data: Partial<TagInput>, nameKey?: string) =>
  prisma.tag.update({ where: { userId, id }, data: { ...data, nameKey } });
export const remove = (userId: string, id: string) =>
  prisma.tag.delete({ where: { userId, id }, select: { id: true } });
