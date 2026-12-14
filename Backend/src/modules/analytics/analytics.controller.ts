import { endpoint } from "../common.js";
import { range } from "./analytics.schema.js";
import * as service from "./analytics.service.js";
export const overview = endpoint({ query: range }, (ctx, _, _id, q) => service.overview(ctx, q));
export const daily = endpoint({ query: range }, (ctx, _, _id, q) => service.daily(ctx, q));
export const monthly = endpoint({ query: range }, (ctx, _, _id, q) => service.monthly(ctx, q));
export const tags = endpoint({ query: range }, (ctx, _, _id, q) => service.tags(ctx, q));
