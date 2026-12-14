import { z } from "zod";
import { amount, changed, description, id, period, validRange } from "../common.js";
const type = z.enum(["INCOME", "EXPENSE"]);
const tagIds = z
  .array(id)
  .max(20)
  .refine((ids) => new Set(ids).size === ids.length, "Duplicate tag");
export const transaction = z.strictObject({
  type,
  amount,
  title: z.string().trim().max(100).nullish(),
  description,
  occurredAt: z.iso
    .datetime({ offset: true })
    .refine(
      (s) => s.slice(0, 10) >= "1900-01-01" && s.slice(0, 10) < "9999-01-01",
      "Unsupported date",
    )
    .transform((s) => new Date(s))
    .optional(),
  tripId: id.nullish(),
  tagIds: tagIds.optional(),
});
export const edit = transaction.partial().refine(changed, "No changes provided");
export const filters = z
  .strictObject({
    ...period,
    type: type.optional(),
    search: z.string().trim().max(100).optional(),
    tagIds: z.preprocess((v) => (typeof v === "string" ? v.split(",") : v), tagIds).optional(),
    minAmount: amount.optional(),
    maxAmount: amount.optional(),
    sortBy: z.enum(["occurredAt", "amount", "createdAt"]).default("occurredAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
    page: z.coerce.number().int().min(1).max(1000000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .refine(validRange, "Invalid date range")
  .refine(
    (f) => !f.minAmount || !f.maxAmount || f.minAmount <= f.maxAmount,
    "Invalid amount range",
  );
export type Entry = z.infer<typeof transaction>;
export type Filters = z.infer<typeof filters>;
