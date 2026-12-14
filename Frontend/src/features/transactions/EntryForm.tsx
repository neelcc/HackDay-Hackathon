import { useRef, useState } from "react";
import { Plus, Delete, CalendarDays, NotebookPen, Luggage, Trash2 } from "lucide-react";
import { useData, useWrite } from "../../lib/api";
import { decimal, paise, localDateTime } from "../../lib/format";
import type { Entry, Kind } from "../../lib/types";
import { Sheet, Notice, TripSelect } from "../../components/ui";
import { TagForm } from "../tags/Tags";
export default function EntryForm({
  item,
  tripId,
  close,
}: {
  item?: Entry;
  tripId: string;
  close: () => void;
}) {
  const [type, setType] = useState<Kind>(item?.type ?? "EXPENSE");
  const [value, setValue] = useState(item ? decimal(item.amount) : "");
  const [ids, select] = useState(item?.tags.map((t) => t.id) ?? []);
  const [create, creating] = useState(false);
  const [trip, setTrip] = useState(item ? (item.tripId ?? "") : tripId);
  const [title, setTitle] = useState(item?.title ?? ""),
    [description, note] = useState(item?.description ?? "");
  const [date, setDate] = useState(item ? localDateTime(new Date(item.occurredAt)) : "");
  const tags = useData("tags"),
    trips = useData("trips");
  const write = useWrite("transactions", close);
  const key = useRef({ hash: "", key: "" });
  const amount = paise(value);
  function press(k: string) {
    const next =
      k === "⌫"
        ? value.slice(0, -1)
        : k.startsWith("+")
          ? decimal(amount + BigInt(k.slice(1)) * 100n)
          : (value + k).replace(/^\./, "0.").replace(/^0(\d)/, "$1");
    if (/^\d{0,13}(\.\d{0,2})?$/.test(next)) setValue(next);
  }
  function save() {
    if (write.isPending || amount <= 0n) return;
    const occurredAt =
      date && (!item || date !== localDateTime(new Date(item.occurredAt)))
        ? new Date(date).toISOString()
        : undefined;
    const body = {
      type,
      title: title.trim() || null,
      description: description.trim() || null,
      amount: String(amount),
      occurredAt,
      tripId: trip || null,
      tagIds: ids,
    };
    const hash = JSON.stringify(body);
    if (key.current.hash !== hash) key.current = { hash, key: crypto.randomUUID() };
    write.mutate({ body, id: item?.id, key: item ? undefined : key.current.key });
  }
  const visibleTags = tags.data ?? [];
  return (
    <Sheet
      title={item ? "Edit transaction" : "New transaction"}
      close={() => {
        if (!write.isPending) close();
      }}
    >
      <div className="entry">
        <div className="toggle">
          {(["EXPENSE", "INCOME"] as const).map((k) => (
            <button
              key={k}
              className={type === k ? "chosen " + k : ""}
              aria-pressed={type === k}
              onClick={() => setType(k)}
            >
              {k === "EXPENSE" ? "Expense" : "Income"}
            </button>
          ))}
        </div>
        <div className="amount">
          <span>₹</span>
          <input
            aria-label="Amount in rupees"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            style={{
              width: Math.max(value.length, 1) + 0.5 + "ch",
              fontSize: value.length > 10 ? "25px" : undefined,
            }}
            value={value}
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
            }}
            onChange={(e) => {
              const v = e.target.value.replace(/^\./, "0.");
              if (/^\d{0,13}(\.\d{0,2})?$/.test(v)) setValue(v);
            }}
          />
        </div>
        <div className="grid grid-cols-4 gap-2">
          {["+10", "+50", "+100", "+500"].map((k) => (
            <button className="increment" key={k} onClick={() => press(k)}>
              {k}
            </button>
          ))}
        </div>
        <div className="keypad">
          {[..."123456789.0", "⌫"].map((k) => (
            <button key={k} aria-label={k === "⌫" ? "Backspace" : k} onClick={() => press(k)}>
              {k === "⌫" ? <Delete size={22} /> : k}
            </button>
          ))}
        </div>
        <div className="chips">
          <strong>Tags</strong>
          <button className="chip" disabled={ids.length >= 20} onClick={() => creating(true)}>
            <Plus size={14} />
            Create
          </button>
          {visibleTags.map((t) => (
            <button
              key={t.id}
              disabled={ids.length >= 20 && !ids.includes(t.id)}
              aria-pressed={ids.includes(t.id)}
              className="chip"
              style={{ background: t.color + "44" }}
              onClick={() =>
                select(ids.includes(t.id) ? ids.filter((i) => i !== t.id) : [...ids, t.id])
              }
            >
              {t.icon} {t.name}
            </button>
          ))}
        </div>
        {ids.length > 1 && (
          <small>Chart tag · {visibleTags.find((t) => t.id === ids[0])?.name}</small>
        )}
        <details open={!!item?.title || !!item?.description}>
          <summary>
            <NotebookPen /> {title || "Add note"}
          </summary>
          <div className="stack">
            <input
              aria-label="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title"
              maxLength={100}
            />
            <textarea
              aria-label="Description"
              rows={2}
              maxLength={500}
              value={description}
              onChange={(e) => note(e.target.value)}
              placeholder="Description"
            />
          </div>
        </details>
        <details>
          <summary>
            <CalendarDays />
            {date ? date.replace("T", " · ") : "Today · Change date & time"}
          </summary>
          <input
            aria-label="Transaction date and time"
            type="datetime-local"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </details>
        {trips.data?.length || trip ? (
          <div className="tripselect">
            <Luggage />
            <TripSelect value={trip} trips={trips.data} onChange={setTrip} />
          </div>
        ) : null}
        <Notice error={write.error || tags.error || trips.error} />
        <div className="save">
          <button
            className="primary grow"
            disabled={amount <= 0n || write.isPending}
            onClick={save}
          >
            {write.isPending
              ? "Saving…"
              : item
                ? "Save changes"
                : type === "INCOME"
                  ? "Save income"
                  : "Save expense"}
          </button>
          {item && (
            <button
              className="icon danger"
              aria-label="Delete transaction"
              disabled={write.isPending}
              onClick={() => {
                if (confirm("Permanently delete this transaction?"))
                  write.mutate({ id: item.id, method: "DELETE" });
              }}
            >
              <Trash2 />
            </button>
          )}
        </div>
      </div>
      {create && <TagForm close={() => creating(false)} save={(id) => select([...ids, id])} />}
    </Sheet>
  );
}
