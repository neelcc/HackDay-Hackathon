import { prisma } from "../../config/database.js";
import { Prisma } from "../../generated/prisma/client.js";
export const list = (userId: string) =>
  prisma.trip.findMany({ where: { userId }, orderBy: [{ status: "asc" }, { createdAt: "desc" }] });
export const find = (userId: string, id: string, db: Prisma.TransactionClient = prisma) =>
  db.trip.findUnique({ where: { id, userId } });
export const create = (data: Prisma.TripUncheckedCreateInput) => prisma.trip.create({ data });
export const edit = (
  db: Prisma.TransactionClient,
  userId: string,
  id: string,
  data: Prisma.TripUncheckedUpdateInput,
) => db.trip.update({ where: { userId, id }, data });
export const complete = (userId: string, id: string) =>
  prisma.trip.updateMany({
    where: { id, userId, status: "ACTIVE" },
    data: { status: "COMPLETED", completedAt: new Date() },
  });
export const remove = (userId: string, id: string) =>
  prisma.trip.delete({ where: { id, userId }, select: { id: true } });
