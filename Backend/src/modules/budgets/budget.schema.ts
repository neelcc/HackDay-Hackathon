import { z } from "zod";
import { allocation, changed, id } from "../common.js";
export const create = z.strictObject({ ...allocation, tripId: id.nullish() });
export const edit = create.partial().refine(changed, "No changes provided");
export type BudgetInput = z.infer<typeof create>;
