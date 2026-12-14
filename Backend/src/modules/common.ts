import type { RequestHandler } from "express";
import createError from "http-errors";
import { z } from "zod";
import { Prisma } from "../generated/prisma/client.js";

export const amount = z
  .union([z.number().int().positive(), z.string().regex(/^[1-9]\d{0,14}$/)])
  .transform((n) => BigInt(n))
  .pipe(z.bigint().positive().max(999999999999999n));
export const id = z.uuid();
export const label = z.string().trim().min(1).max(70);
export const description = z.string().trim().max(500).nullish();
export const date = z.iso
  .date()
  .refine((s) => s >= "1900-01-01" && s < "9999-01-01", "Unsupported date");
export const period = { from: date.optional(), to: date.optional(), tripId: id.optional() };
export const validRange = (f: { from?: string; to?: string }) => !f.from || !f.to || f.to >= f.from;
export const allocation = {
  name: label,
  amount,
  startDate: date.optional(),
  endDate: date.nullish(),
};
export const changed = (value: object) => Object.keys(value).length > 0;

export function localDay(zone: string, now = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
export function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}
export function dates(
  input: { startDate?: string; endDate?: string | null },
  zone: string,
  current?: { startDate: Date; endDate: Date | null },
) {
  const startDate = input.startDate
    ? new Date(input.startDate)
    : (current?.startDate ?? new Date(localDay(zone)));
  const endDate =
    input.endDate === undefined
      ? (current?.endDate ?? null)
      : input.endDate
        ? new Date(input.endDate)
        : null;
  if (endDate && endDate < startDate)
    throw createError(400, "End date must be on or after the start date");
  return { startDate, endDate };
}
export function required<T>(value: T | null): T {
  if (!value) throw createError(404, "Record not found");
  return value;
}
export function utilization(amount: bigint, spent: bigint) {
  const remaining = amount - spent;
  const threshold = [100, 90, 75].find((p) => spent * 100n >= amount * BigInt(p)) ?? 0;
  return {
    spent,
    remaining,
    overBudget: remaining < 0n ? -remaining : 0n,
    percent: Number((spent * 10000n) / amount) / 100,
    threshold,
  };
}
const timezone = z
  .string()
  .max(80)
  .refine((zone) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: zone });
      return /^[a-zA-Z][\w+./-]*$/.test(zone);
    } catch {
      return false;
    }
  }, "Invalid time zone");
export interface Context {
  userId: string;
  zone: string;
}
const empty = z.strictObject({});
// Validate the request at the route boundary before dispatching to a typed controller.
export function endpoint<B = undefined, Q = unknown>(
  options: {
    body?: z.ZodType<B>;
    query?: z.ZodType<Q>;
    item?: boolean;
    status?: number;
    key?: boolean;
  },
  handle: (ctx: Context, data: B, id: string, query: Q, key?: string) => Promise<unknown>,
): RequestHandler {
  return async (req, res) => {
    const ctx = { userId: req.user!.id, zone: timezone.parse(req.get("X-Time-Zone") ?? "UTC") };
    const item = options.item ? id.parse(req.params.id) : "";
    const key = options.key
      ? z.string().trim().min(1).max(128).optional().parse(req.get("Idempotency-Key"))
      : undefined;
    const query = (options.query ?? empty).parse(req.query) as Q;
    const body = options.body ? options.body.parse(req.body) : empty.parse(req.body ?? {});
    const result = await handle(ctx, body as B, item, query, key);
    res.status(options.status ?? 200).json(result);
  };
}
export async function checkTrip(
  db: Prisma.TransactionClient,
  userId: string,
  tripId?: string | null,
) {
  if (tripId)
    required(await db.trip.findUnique({ where: { id: tripId, userId }, select: { id: true } }));
}
