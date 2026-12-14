import { prisma } from "../../config/database.js";
import { dates, required, checkTrip, utilization, type Context } from "../common.js";
import * as repo from "./budget.repository.js";
import type { BudgetInput } from "./budget.schema.js";
export function create({ userId, zone }: Context, input: BudgetInput) {
  return prisma.$transaction(async (db) => {
    await checkTrip(db, userId, input.tripId);
    return repo.create(db, { userId, ...input, ...dates(input, zone) });
  });
}
export function edit({ userId, zone }: Context, id: string, input: Partial<BudgetInput>) {
  return prisma.$transaction(
    async (db) => {
      const old = required(await repo.find(db, userId, id));
      await checkTrip(db, userId, input.tripId);
      return repo.edit(db, userId, id, { ...input, ...dates(input, zone, old) });
    },
    { isolationLevel: "Serializable" },
  );
}
export const get = async ({ userId }: Context, id: string) =>
  required(await repo.find(prisma, userId, id));
export const remove = ({ userId }: Context, id: string) => repo.remove(userId, id);
export const list = async (ctx: Context, id?: string) =>
  (await repo.summaries(ctx, id)).map((b) => ({ ...b, ...utilization(b.amount, b.spent) }));
export const summary = async (ctx: Context, id: string) => required((await list(ctx, id))[0]);
