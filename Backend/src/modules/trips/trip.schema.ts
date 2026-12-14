import { z } from "zod";
import { allocation, changed, description } from "../common.js";
export const create = z.strictObject({
  ...allocation,
  destination: z.string().trim().max(100).nullish(),
  description,
});
export const edit = create.partial().refine(changed, "No changes provided");
export type TripInput = z.infer<typeof create>;
