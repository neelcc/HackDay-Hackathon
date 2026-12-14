import { createHash } from "node:crypto";
import createError from "http-errors";
import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../config/database.js";
import { checkTrip, required, type Context } from "../common.js";
import type { Entry, Filters } from "./transaction.schema.js";
import * as repo from "./transaction.repository.js";

async function associations(
  db: Prisma.TransactionClient,
  user: string,
  { tagIds, tripId }: Partial<Entry>,
) {
  await checkTrip(db, user, tripId);
  if (tagIds?.length && (await repo.countTags(db, user, tagIds)) !== tagIds.length)
    throw createError(404, "Tag not found");
}
export async function create({ userId }: Context, input: Entry, key?: string) {
  const hash = key
    ? createHash("sha256")
        .update(JSON.stringify({ ...input, amount: String(input.amount) }))
        .digest("base64url")
    : undefined;
  try {
    const row = await prisma.$transaction(async (db) => {
      await associations(db, userId, input);
      return repo.insert(db, userId, input, key, hash);
    });
    return repo.present(row);
  } catch (error) {
    if (!key || !(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002")
      throw error;
    const previous = required(await repo.replay(userId, key));
    if (previous.requestHash !== hash)
      throw createError(409, "This request key was already used for a different transaction.");
    return repo.present(previous);
  }
}
export async function edit({ userId }: Context, id: string, input: Partial<Entry>) {
  return prisma.$transaction(async (db) => {
    await associations(db, userId, input);
    return repo.present(await repo.update(db, userId, id, input));
  });
}
export const get = async (ctx: Context, id: string) =>
  repo.present(required(await repo.find(ctx.userId, id)));
export const list = (ctx: Context, query: Filters) => repo.list(ctx, query);
export const remove = (ctx: Context, id: string) => repo.remove(ctx.userId, id);
