import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal } from "lucide-react";
import { useData } from "../../lib/api";
import { paise, dateKey, dayName, time, money } from "../../lib/format";
import type { Entry, Params } from "../../lib/types";
import { Empty, Loading, Notice, TripSelect } from "../../components/ui";
import { TagBadge } from "../tags/Tags";
import EntryForm from "./EntryForm";
export function Entries({
  items,
  recent = false,
  group = true,
}: {
  items: Entry[];
  recent?: boolean;
  group?: boolean;
}) {
  const [editing, set] = useState<Entry>();
  if (!items.length)
    return (
      <Empty>
        {recent
          ? "Tap + to record your first transaction."
          : "No transactions here. Try another filter or tap + to add one."}
      </Empty>
    );
  return (
    <div>
      {items.map((t, i) => {
        const day = dateKey(new Date(t.occurredAt));
        const tag = t.tags[0],
          income = t.type === "INCOME";
        const title = t.title || tag?.name || (income ? "Income" : "Expense");
        const detail = [
          t.description,
          t.tags
            .slice(t.title ? 0 : 1)
            .map((t) => t.name)
            .join(", "),
          t.trip?.name,
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          <div key={t.id}>
            {!recent && group && (!i || day !== dateKey(new Date(items[i - 1].occurredAt))) && (
              <h3 className="day">{dayName(day)}</h3>
            )}
            <button className="listrow" onClick={() => set(t)}>
              <TagBadge tag={tag} />
              <span className="grow min-w-0">
                <strong>{title}</strong>
                <small className="truncate">{detail || time(t.occurredAt)}</small>
              </span>
              <span className="text-right">
                <strong className={income ? "positive" : "negative"}>
                  {income ? "+" : "−"}
                  {money(t.amount)}
                </strong>
                <small>{recent || !group ? dayName(day) : time(t.occurredAt)}</small>
              </span>
            </button>
          </div>
        );
      })}
      {editing && <EntryForm item={editing} tripId="" close={() => set(undefined)} />}
    </div>
  );
}
const initial = {
  search: "",
  type: "",
  tagIds: "",
  tripId: "",
  from: "",
  to: "",
  minAmount: "",
  maxAmount: "",
  sortBy: "occurredAt",
  sortOrder: "desc",
};
export default function History({ tripId = "" }: { tripId?: string }) {
  const [filters, set] = useState(initial),
    [search, change] = useState(""),
    [page, go] = useState(1),
    [expanded, toggle] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      set((f) => (f.search === search ? f : { ...f, search }));
      go(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);
  const tags = useData("tags"),
    trips = useData("trips");
  const params: Params = { ...filters, tripId: tripId || filters.tripId, page };
  for (const k of ["minAmount", "maxAmount"] as const)
    if (filters[k]) params[k] = String(paise(filters[k]));
  const invalid =
    (!!filters.minAmount && !paise(filters.minAmount)) ||
    (!!filters.maxAmount && !paise(filters.maxAmount)) ||
    (!!filters.minAmount &&
      !!filters.maxAmount &&
      paise(filters.maxAmount) < paise(filters.minAmount)) ||
    (!!filters.from && !!filters.to && filters.from > filters.to);
  const query = useData("transactions", params, !invalid);
  function update(key: keyof typeof initial, value: string) {
    go(1);
    set({ ...filters, [key]: value });
  }
  const filtered = Object.keys(initial).some(
    (k) =>
      !["search", "type"].includes(k) &&
      filters[k as keyof typeof initial] !== initial[k as keyof typeof initial],
  );
  return (
    <section className="stack history">
      {tripId ? <h2>Trip transactions</h2> : <h1>Transactions</h1>}
      <div className="search">
        <Search size={18} />
        <input
          aria-label="Search transactions"
          value={search}
          onChange={(e) => change(e.target.value)}
          placeholder="Search titles and notes"
        />
        <button
          aria-label="Filters"
          aria-expanded={expanded}
          className={filtered ? "primary" : "icon"}
          onClick={() => toggle(!expanded)}
        >
          <SlidersHorizontal size={19} />
        </button>
      </div>
      <div className="chips">
        {["", "INCOME", "EXPENSE"].map((v, i) => (
          <button
            className="chip"
            aria-pressed={filters.type === v}
            key={v}
            onClick={() => update("type", v)}
          >
            {["All", "Income", "Expense"][i]}
          </button>
        ))}
        {filtered && (
          <button
            className="link"
            onClick={() => {
              set(initial);
              change("");
              go(1);
            }}
          >
            Reset filters
          </button>
        )}
      </div>
      {expanded && (
        <div className="card pair">
          <label>
            Tag
            <select value={filters.tagIds} onChange={(e) => update("tagIds", e.target.value)}>
              <option value="">All tags</option>
              {tags.data?.map((t) => (
                <option value={t.id} key={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          {!tripId && (
            <label>
              Trip
              <TripSelect
                empty="All trips"
                value={filters.tripId}
                trips={trips.data}
                onChange={(v) => update("tripId", v)}
              />
            </label>
          )}
          {(["from", "to", "minAmount", "maxAmount"] as const).map((k, i) => (
            <label key={k}>
              {["From", "Through", "Minimum ₹", "Maximum ₹"][i]}
              <input
                type={i < 2 ? "date" : "text"}
                inputMode={i >= 2 ? "decimal" : undefined}
                value={filters[k]}
                onChange={(e) => update(k, e.target.value)}
              />
            </label>
          ))}
          <label>
            Sort by
            <select value={filters.sortBy} onChange={(e) => update("sortBy", e.target.value)}>
              <option value="occurredAt">Date</option>
              <option value="amount">Amount</option>
            </select>
          </label>
          <label>
            Order
            <select value={filters.sortOrder} onChange={(e) => update("sortOrder", e.target.value)}>
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </label>
        </div>
      )}
      <Notice error={query.error || tags.error || trips.error} />
      {invalid ? (
        <p className="notice">Check your dates and positive amount range.</p>
      ) : query.data ? (
        <div className={"card " + (query.isPlaceholderData ? "opacity-60" : "")}>
          <Entries items={query.data.items} group={filters.sortBy === "occurredAt"} />
          {(page > 1 || query.data.totalPages > 1) && (
            <div className="row pagination">
              <button
                aria-label="Previous page"
                className="icon"
                disabled={page <= 1 || query.isPlaceholderData}
                onClick={() => go(page - 1)}
              >
                <ChevronLeft />
              </button>
              {page} / {Math.max(1, query.data.totalPages)} · {query.data.total} entries
              <button
                aria-label="Next page"
                className="icon"
                disabled={page >= query.data.totalPages || query.isPlaceholderData}
                onClick={() => go(page + 1)}
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </div>
      ) : (
        query.isPending && <Loading />
      )}
    </section>
  );
}
