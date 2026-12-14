import { prisma } from "../../config/database.js";
import { Prisma } from "../../generated/prisma/client.js";
import type { Context } from "../common.js";
import type { Entry, Filters } from "./transaction.schema.js";

const include = {
  tags: { orderBy: { position: "asc" }, include: { tag: true } },
  trip: { select: { name: true, id: true } },
} as const;
type Row = Prisma.TransactionGetPayload<{ include: typeof include }>;
export function present({ tags, idempotencyKey: _key, requestHash: _hash, ...row }: Row) {
  return { ...row, tags: tags.map((t) => t.tag) };
}
export const find = (userId: string, id: string) =>
  prisma.transaction.findUnique({ where: { userId, id }, include });
export const replay = (userId: string, idempotencyKey: string) =>
  prisma.transaction.findUnique({
    where: { userId_idempotencyKey: { userId, idempotencyKey } },
    include,
  });
export const remove = (userId: string, id: string) =>
  prisma.transaction.delete({ where: { userId, id }, select: { id: true } });
export const countTags = (db: Prisma.TransactionClient, userId: string, ids: string[]) =>
  db.tag.count({ where: { userId, id: { in: ids } } });
const links = (tagIds: string[]) => tagIds.map((tagId, position) => ({ position, tagId }));
export function insert(
  db: Prisma.TransactionClient,
  userId: string,
  { tagIds = [], ...data }: Entry,
  idempotencyKey?: string,
  requestHash?: string,
) {
  return db.transaction.create({
    data: { userId, ...data, idempotencyKey, requestHash, tags: { create: links(tagIds) } },
    include,
  });
}
export function update(
  db: Prisma.TransactionClient,
  userId: string,
  id: string,
  { tagIds, ...data }: Partial<Entry>,
) {
  return db.transaction.update({
    where: { id, userId },
    data: { ...data, tags: tagIds ? { deleteMany: {}, create: links(tagIds) } : undefined },
    include,
  });
}

export async function list({ userId, zone }: Context, f: Filters) {
  let occurredAt: Prisma.DateTimeFilter | undefined;
  if (f.from || f.to) {
    const [bounds] = await prisma.$queryRaw<{ start: Date | null; end: Date | null }[]>`SELECT
 ${f.from ?? null}::date::timestamp AT TIME ZONE ${zone} AS start,
 (${f.to ?? null}::date + 1)::timestamp AT TIME ZONE ${zone} AS "end"`;
    occurredAt = { gte: bounds.start ?? undefined, lt: bounds.end ?? undefined };
  }
  const search = f.search?.replace(/[\\%_]/g, "\\$&");
  const match = { contains: search, mode: "insensitive" as const };
  const where: Prisma.TransactionWhereInput = {
    userId,
    type: f.type,
    tripId: f.tripId,
    occurredAt,
    amount: { gte: f.minAmount, lte: f.maxAmount },
    tags: f.tagIds?.length ? { some: { tagId: { in: f.tagIds } } } : undefined,
    OR: search ? [{ title: match }, { description: match }] : undefined,
  };
  const [rows, total] = await prisma.$transaction(
    [
      prisma.transaction.findMany({
        where,
        include,
        skip: (f.page - 1) * f.limit,
        take: f.limit,
        orderBy: [{ [f.sortBy]: f.sortOrder }, { id: f.sortOrder }],
      }),
      prisma.transaction.count({ where }),
    ],
    { isolationLevel: "RepeatableRead" },
  );
  return {
    items: rows.map(present),
    page: f.page,
    limit: f.limit,
    total,
    totalPages: Math.ceil(total / f.limit),
  };
}
