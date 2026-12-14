import createError from "http-errors";
import { prisma } from "../../config/database.js";
import { Prisma } from "../../generated/prisma/client.js";
import { dates, required, type Context } from "../common.js";
import * as repo from "./trip.repository.js";
import type { TripInput } from "./trip.schema.js";
import { overview } from "../analytics/analytics.service.js";
import { tripStats } from "./calculations.js";

export const create = ({ userId, zone }: Context, input: TripInput) =>
  repo.create({ userId, ...input, ...dates(input, zone) });
export const list = ({ userId }: Context) => repo.list(userId);
export const get = async ({ userId }: Context, id: string) => required(await repo.find(userId, id));
export const edit = ({ userId, zone }: Context, id: string, input: Partial<TripInput>) =>
  prisma.$transaction(
    async (db) => {
      const old = required(await repo.find(userId, id, db));
      return repo.edit(db, userId, id, { ...input, ...dates(input, zone, old) });
    },
    { isolationLevel: "Serializable" },
  );
export async function complete(ctx: Context, id: string) {
  await repo.complete(ctx.userId, id);
  return get(ctx, id);
}
export async function summary(ctx: Context, id: string) {
  const trip = await get(ctx, id);
  const totals = await overview(ctx, { tripId: id });
  return { ...trip, ...totals, ...tripStats(trip, ctx.zone, totals) };
}
export async function remove(ctx: Context, id: string) {
  try {
    return await repo.remove(ctx.userId, id);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2003")
      throw createError(409, "Reassign or remove this trip’s budgets first.");
    throw e;
  }
}
