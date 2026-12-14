import { endpoint } from "../common.js";
import * as schema from "./trip.schema.js";
import * as service from "./trip.service.js";
export const create = endpoint({ body: schema.create, status: 201 }, (ctx, b) =>
  service.create(ctx, b),
);
export const edit = endpoint({ body: schema.edit, item: true }, (ctx, b, id) =>
  service.edit(ctx, id, b),
);
export const list = endpoint({}, (ctx) => service.list(ctx));
export const remove = endpoint({ item: true }, (ctx, _, id) => service.remove(ctx, id));
export const get = endpoint({ item: true }, (ctx, _, id) => service.get(ctx, id));
export const summary = endpoint({ item: true }, (ctx, _, id) => service.summary(ctx, id));
export const complete = endpoint({ item: true }, (ctx, _, id) => service.complete(ctx, id));
