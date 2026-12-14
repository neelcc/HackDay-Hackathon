import type { Context } from "../common.js";
import type { TagInput } from "./tag.schema.js";
import * as repo from "./tag.repository.js";
const normalize = (s: string) => s.normalize("NFKC").toLowerCase();
export const create = ({ userId }: Context, input: TagInput) =>
  repo.create(userId, input, normalize(input.name));
export const edit = ({ userId }: Context, id: string, input: Partial<TagInput>) =>
  repo.edit(userId, id, input, input.name ? normalize(input.name) : undefined);
export const list = ({ userId }: Context) => repo.list(userId);
export const remove = ({ userId }: Context, id: string) => repo.remove(userId, id);
