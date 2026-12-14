import { endpoint } from "../common.js";
import * as schema from "./transaction.schema.js";
import * as service from "./transaction.service.js";
export const create = endpoint(
  { body: schema.transaction, key: true, status: 201 },
  (ctx, b, _id, _q, k) => service.create(ctx, b, k),
);
export const edit = endpoint({ item: true, body: schema.edit }, (ctx, b, id) =>
  service.edit(ctx, id, b),
);
export const get = endpoint({ item: true }, (ctx, _, id) => service.get(ctx, id));
export const list = endpoint({ query: schema.filters }, (ctx, _, _id, q) => service.list(ctx, q));
export const remove = endpoint({ item: true }, (ctx, _, id) => service.remove(ctx, id));
