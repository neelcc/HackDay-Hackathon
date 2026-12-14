import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { useWrite, useData } from "../../lib/api";
import { money, decimal, paise, dateKey, shortDate } from "../../lib/format";
import type { Trip, Budget, Plan, Progress } from "../../lib/types";
import { Sheet, TripSelect, Notice, Empty, Loading } from "../../components/ui";
export function Meter({ data: b }: { data: Plan & Progress }) {
  return (
    <div className={"meter alert" + b.threshold}>
      <div className="row">
        <strong>
          {money(b.spent)} <span className="muted">of {money(b.amount)}</span>
        </strong>
        <b>{b.percent}%</b>
      </div>
      <progress max="100" value={Math.min(b.percent, 100)} aria-label="Budget used" />
      <small>
        {BigInt(b.remaining) < 0n
          ? money(b.overBudget) + " over budget"
          : b.threshold === 100
            ? "Budget fully used"
            : money(b.remaining) +
              " left" +
              (b.threshold >= 90
                ? " · Almost spent"
                : b.threshold >= 75
                  ? " · 75% or more used"
                  : "")}
      </small>
    </div>
  );
}
export function BudgetLine({ data: b }: { data: Budget }) {
  return (
    <div className="budgetline">
      <h3>{b.name}</h3>
      <Meter data={b} />
    </div>
  );
}
export function PlanForm({
  item,
  trip = false,
  close,
  saved,
}: {
  item?: Trip | Budget;
  trip?: boolean;
  close: () => void;
  saved?: (id: string) => void;
}) {
  const trips = useData("trips");
  const [link, set] = useState(item && "tripId" in item ? (item.tripId ?? "") : "");
  const [error, warn] = useState("");
  const write = useWrite(trip ? "trips" : "budgets", (r) => {
    close();
    saved?.(r.id);
  });
  const name = trip ? "trip" : "budget";
  return (
    <Sheet title={(item ? "Edit " : "New ") + name} close={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          const fields = Object.fromEntries(new FormData(e.currentTarget)) as Record<
            string,
            string
          >;
          const value = paise(fields.amount);
          if (!value) return warn("Enter a positive amount with up to two decimal places.");
          if (fields.endDate && fields.endDate < fields.startDate)
            return warn("Check the date range.");
          warn("");
          write.mutate({
            id: item?.id,
            body: {
              ...fields,
              endDate: fields.endDate || null,
              amount: String(value),
              ...(!trip ? { tripId: link || null } : {}),
            },
          });
        }}
      >
        <label>
          {trip ? "Trip" : "Budget"} name
          <input
            name="name"
            maxLength={70}
            defaultValue={item?.name}
            required
            placeholder={trip ? "Goa getaway" : "Monthly spending"}
          />
        </label>
        {trip && (
          <label>
            Destination (optional)
            <input
              name="destination"
              maxLength={100}
              defaultValue={item && "destination" in item ? (item.destination ?? "") : ""}
            />
          </label>
        )}
        <label>
          Budget in ₹
          <input
            name="amount"
            inputMode="decimal"
            required
            placeholder="0.00"
            defaultValue={item ? decimal(item.amount) : ""}
          />
        </label>
        <div className="pair">
          <label>
            Start date
            <input
              name="startDate"
              required
              type="date"
              defaultValue={item?.startDate.slice(0, 10) ?? dateKey()}
            />
          </label>
          <label>
            End (optional)
            <input name="endDate" type="date" defaultValue={item?.endDate?.slice(0, 10)} />
          </label>
        </div>
        {trip ? (
          <label>
            Description (optional)
            <textarea
              name="description"
              maxLength={500}
              defaultValue={item && "description" in item ? (item.description ?? "") : ""}
            />
          </label>
        ) : (
          <label>
            Count expenses from
            <TripSelect empty="All expenses" value={link} trips={trips.data} onChange={set} />
          </label>
        )}
        {error && <p className="notice">{error}</p>}
        <Notice error={write.error} />
        <button className="primary" disabled={write.isPending}>
          Save {name}
        </button>
        {item && (
          <button
            type="button"
            disabled={write.isPending}
            className="danger"
            onClick={() => {
              if (confirm("Delete this " + name + "? Your transactions will be kept."))
                write.mutate({ method: "DELETE", id: item.id });
            }}
          >
            Delete {name}
          </button>
        )}
      </form>
    </Sheet>
  );
}
export default function Budgets() {
  const budgets = useData("budgets"),
    trips = useData("trips");
  const [editing, set] = useState<Budget | null>();
  return (
    <div className="stack narrow">
      <div className="row">
        <h1>Budgets</h1>
        <button className="primary" onClick={() => set(null)}>
          <Plus />
          New budget
        </button>
      </div>
      <Notice error={budgets.error || trips.error} />
      {budgets.isPending && <Loading />}
      {budgets.data?.length === 0 && (
        <Empty>Create a budget to track a spending limit over time.</Empty>
      )}
      {budgets.data?.map((b) => (
        <section className="card" key={b.id}>
          <div className="row">
            <small>
              {trips.data?.find((t) => t.id === b.tripId)?.name ?? "All expenses"} ·{" "}
              {shortDate(b.startDate)} – {b.endDate ? shortDate(b.endDate) : "Ongoing"}
            </small>
            <button aria-label={"Edit " + b.name} className="icon" onClick={() => set(b)}>
              <Pencil size={17} />
            </button>
          </div>
          <BudgetLine data={b} />
        </section>
      ))}
      {editing !== undefined && (
        <PlanForm item={editing ?? undefined} close={() => set(undefined)} />
      )}
    </div>
  );
}
