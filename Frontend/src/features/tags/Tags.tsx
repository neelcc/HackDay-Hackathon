import { useState } from "react";
import { useData, useWrite } from "../../lib/api";
import { money } from "../../lib/format";
import type { Tag } from "../../lib/types";
import { Empty, Loading, Notice, Sheet } from "../../components/ui";
import { Plus, Tag as TagIcon, Pencil, Check } from "lucide-react";
const colors = ["#FFA38C", "#FFD078", "#9CC8EF", "#B9A1DA", "#93CFAE", "#EFB8CA", "#B8C7CF"];
export function TagForm({
  tag,
  close,
  save,
}: {
  tag?: Tag;
  close: () => void;
  save?: (id: string) => void;
}) {
  const [color, set] = useState(tag?.color ?? colors[0]);
  const write = useWrite("tags", (result) => {
    if (!tag) save?.(result.id);
    close();
  });
  return (
    <Sheet title={tag ? "Edit tag" : "New tag"} close={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          write.mutate({
            id: tag?.id,
            body: { name: f.get("name"), icon: f.get("icon") || null, color },
          });
        }}
      >
        <div className="flex gap-3">
          <label className="grow">
            Tag name
            <input
              required
              maxLength={32}
              name="name"
              defaultValue={tag?.name}
              placeholder="Food"
            />
          </label>
          <label className="w-23">
            Icon
            <input maxLength={8} name="icon" placeholder="🍔" defaultValue={tag?.icon ?? ""} />
          </label>
        </div>
        <div className="flex gap-2 flex-wrap">
          {colors.map((c) => (
            <button
              className="swatch"
              key={c}
              type="button"
              aria-label={"Use " + c}
              onClick={() => set(c)}
              style={{ background: c }}
            >
              {color === c && <Check size={18} />}
            </button>
          ))}
          <input
            aria-label="Custom color"
            type="color"
            value={color}
            onChange={(e) => set(e.target.value)}
          />
        </div>
        <Notice error={write.error} />
        <button className="primary" disabled={write.isPending}>
          Save tag
        </button>
        {tag && (
          <button
            type="button"
            className="danger"
            disabled={write.isPending}
            onClick={() => {
              if (confirm("Delete this tag? All transactions will be kept."))
                write.mutate({ id: tag.id, method: "DELETE" });
            }}
          >
            Delete tag
          </button>
        )}
      </form>
    </Sheet>
  );
}
export function TagBadge({ tag }: { tag?: Tag }) {
  return (
    <span className="badge" style={{ background: tag ? tag.color + "52" : "#f4ebdf" }}>
      {tag?.icon || <TagIcon size={18} />}
    </span>
  );
}
export default function Tags() {
  const tags = useData("tags"),
    [editing, set] = useState<Tag | null>();
  return (
    <div className="stack narrow">
      <div className="row">
        <h1>Tags</h1>
        <button className="primary" onClick={() => set(null)}>
          <Plus />
          New tag
        </button>
      </div>
      <section className="card">
        <h2>Spending by tag</h2>
        <p className="muted">Each tag includes the full expense. These totals can overlap.</p>
        <Notice error={tags.error} />
        {tags.isPending && <Loading />}
        {tags.data?.length === 0 && (
          <Empty>Create tags for meals, travel or anything you like.</Empty>
        )}
        {tags.data?.map((t) => (
          <button key={t.id} className="listrow" onClick={() => set(t)}>
            <TagBadge tag={t} />
            <strong className="grow">{t.name}</strong>
            {money(t.spent)}
            <Pencil size={16} />
          </button>
        ))}
      </section>
      {editing !== undefined && <TagForm tag={editing ?? undefined} close={() => set(undefined)} />}
    </div>
  );
}
