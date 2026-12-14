import { z } from "zod";
import { period, validRange } from "../common.js";
export const range = z.strictObject(period).refine(validRange, "Invalid date range");
export type Range = z.infer<typeof range>;
