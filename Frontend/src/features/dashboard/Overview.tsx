import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Luggage } from "lucide-react";
import { Link } from "react-router-dom";
import type { Overview, Params } from "../../lib/types";
import { useData, useSummary } from "../../lib/api";
import { active, money, range } from "../../lib/format";
import { Cat } from "../../components/Cat";
import { Section, Notice, Empty, Loading, PeriodPicker, initialPeriod } from "../../components/ui";
import { Entries } from "../transactions/History";
import { BudgetLine } from "../budgets/Budgets";

export function Breakdown({ params }: { params: Params }) {
  const tags = useData("analytics/tags", params);
  const rows = tags.data ?? [],
    total = rows.reduce((a, t) => a + BigInt(t.spent), 0n);
  let offset = 0;
  const pieces = rows.map((t) => {
    const start = offset;
    const size = Number((BigInt(t.spent) * 100000n) / total) / 1000;
    offset += size;
    return { ...t, size, start };
  });
  return (
    <Section title="Spending overview">
      <Notice error={tags.error} />
      {tags.isPending ? (
        <Loading />
      ) : !total ? (
        <Empty>No expenses in this period.</Empty>
      ) : (
        <div className="breakdown">
          <div className="donut">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              {pieces.map((t) => (
                <circle
                  key={t.id ?? "none"}
                  cx="50"
                  cy="50"
                  r="40"
                  pathLength="100"
                  stroke={t.color}
                  strokeWidth={18}
                  fill="none"
                  strokeDasharray={t.size + " " + (100 - t.size)}
                  strokeDashoffset={-t.start}
                  transform="rotate(-90 50 50)"
                />
              ))}
            </svg>
            <div>
              <b>{money(total)}</b>
              <small>Total</small>
            </div>
          </div>
          <div className="legend">
            {pieces.map((t) => (
              <div key={t.id ?? "none"}>
                <i style={{ background: t.color }} />
                <span>{t.name}</span>
                <b>{money(t.spent)}</b>
                <span className="muted">{Math.round(t.size)}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {!!total && <small className="caption">Each expense counts under its first tag.</small>}
    </Section>
  );
}
export function Totals({ data }: { data: Overview }) {
  return (
    <div className="pair totals">
      <div className="expense">
        <span>
          Expenses <ArrowUpRight />
        </span>
        <b>{money(data.spent)}</b>
      </div>
      <div className="income">
        <span>
          Income <ArrowDownLeft />
        </span>
        <b>{money(data.income)}</b>
      </div>
    </div>
  );
}
export function BudgetCard({ tripId }: { tripId?: string }) {
  const query = useData("budgets");
  const items = query.data?.filter((b) => active(b) && (!tripId || b.tripId === tripId));
  return (
    <Section title="Active budgets" to="/budgets" action="Manage">
      <Notice error={query.error} />
      {query.isPending && <Loading />}
      {items?.length === 0 ? (
        <Empty to="/budgets" action="Create budget">
          Set a spending limit and track what’s left.
        </Empty>
      ) : (
        items?.slice(0, 3).map((b) => <BudgetLine key={b.id} data={b} />)
      )}
    </Section>
  );
}
function ActiveTrip({ id, selected }: { id: string; selected: boolean }) {
  const query = useSummary(id),
    trip = query.data;
  if (!trip || trip.status !== "ACTIVE") return <Notice error={query.error} />;
  return (
    <Link to={"/trips/" + id} className="tripcard row">
      <Luggage />
      <div className="grow">
        <small>{selected ? "Adding to this trip" : "Active trip · Tap to select"}</small>
        <strong>{trip.name}</strong>
      </div>
      <div className="text-right">
        {money(trip.remaining)}
        <small>Remaining</small>
      </div>
      <ChevronRight size={16} />
    </Link>
  );
}
export default function Dashboard({
  name,
  tripId,
  selected,
}: {
  name: string;
  tripId: string;
  selected: boolean;
}) {
  const [period, set] = useState(initialPeriod);
  const params =
    period.name === "Custom" ? { from: period.from, to: period.to } : range(period.name);
  const query = useData("analytics/overview", params),
    recent = useData("transactions", { ...params, limit: 5 });
  const summary = query.data;
  return (
    <div className="stack">
      <div className="row headerrow">
        <div>
          <h1>
            Hi, {name.split(" ")[0]}! <span className="wave">👋</span>
          </h1>
          <p className="muted">Let’s manage your money</p>
        </div>
        <PeriodPicker value={period} onChange={set} />
      </div>
      <Notice error={query.error} />
      {summary ? (
        <div className="overview">
          <section className="balance">
            <div>
              <h3>Current balance</h3>
              <b>{money(summary.currentBalance)}</b>
              <p>
                Spent today <strong>{money(summary.today)}</strong>
              </p>
            </div>
            <Cat />
          </section>
          <Totals data={summary} />
        </div>
      ) : (
        query.isPending && <Loading />
      )}
      {tripId && <ActiveTrip id={tripId} selected={selected} />}
      <div className="columns homegrid">
        <Breakdown params={params} />
        <BudgetCard />
        <Section title="Recent transactions" to="/transactions">
          <Notice error={recent.error} />
          {recent.data ? (
            <Entries items={recent.data.items} recent />
          ) : (
            recent.isPending && <Loading />
          )}
        </Section>
      </div>
    </div>
  );
}
