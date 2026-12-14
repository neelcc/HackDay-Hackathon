import { z } from "zod";
import { changed } from "../common.js";
export const create = z.strictObject({
  name: z.string().trim().min(1).max(32),
  color: z
    .string()
    .regex(/^#[a-fA-F0-9]{6}$/)
    .optional(),
  icon: z.string().trim().max(24).nullish(),
});
export const edit = create.partial().refine(changed, "No changes provided");
export type TagInput = z.infer<typeof create>;
