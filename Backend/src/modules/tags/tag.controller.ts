import { endpoint } from "../common.js";
import * as schema from "./tag.schema.js";
import * as service from "./tag.service.js";
export const create = endpoint({ body: schema.create, status: 201 }, (ctx, b) =>
  service.create(ctx, b),
);
export const edit = endpoint({ body: schema.edit, item: true }, (ctx, b, id) =>
  service.edit(ctx, id, b),
);
export const list = endpoint({}, (ctx) => service.list(ctx));
export const remove = endpoint({ item: true }, (ctx, _, id) => service.remove(ctx, id));
