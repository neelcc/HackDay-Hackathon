import { useState } from "react";
import {
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { Link } from "react-router-dom";
import { useData } from "../../lib/api";
import { range, money, shortDate } from "../../lib/format";
import type { Point, Params } from "../../lib/types";
import {
  PeriodPicker,
  initialPeriod,
  TripSelect,
  Notice,
  Section,
  Empty,
  Loading,
} from "../../components/ui";
import { Breakdown, BudgetCard, Totals } from "../dashboard/Overview";

// Draw missing days at zero for bounded ranges. Keep long histories sparse.
function timeline(data: Point[], params: Params, monthly: boolean) {
  if (monthly || !data.length) return data;
  const start = Date.parse(String(params.from || data[0].date));
  const end = Date.parse(String(params.to || data[data.length - 1].date));
  const count = (end - start) / 86400000 + 1;
  if (!Number.isInteger(count) || count < 2 || count > 366) return data;
  const byDate = new Map(data.map((p) => [p.date, p]));
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(start + i * 86400000).toISOString().slice(0, 10);
    return byDate.get(date) ?? { date, spent: "0", income: "0" };
  });
}
export function Series({ params, monthly = false }: { params: Params; monthly?: boolean }) {
  const query = useData(monthly ? "analytics/monthly" : "analytics/daily", params);
  const points = timeline(query.data ?? [], params, monthly).map((p) => ({
    ...p,
    expenseValue: Number(p.spent),
    incomeValue: Number(p.income),
  }));
  const axes = [
    <CartesianGrid key="grid" vertical={false} stroke="#ede6dc" strokeDasharray="3 4" />,
    <XAxis
      key="x"
      dataKey="date"
      tickLine={false}
      axisLine={false}
      tickFormatter={(d) => (monthly ? d : shortDate(d).slice(0, -5))}
      minTickGap={24}
    />,
    <YAxis
      key="y"
      width={54}
      tickLine={false}
      axisLine={false}
      tickFormatter={(v) => "₹" + (v / 100).toLocaleString("en-IN", { notation: "compact" })}
    />,
    <Tooltip
      key="tip"
      content={({ active, payload }) => {
        const p = payload?.[0]?.payload;
        return active && p ? (
          <div className="tip">
            {p.date}
            <p>Spent {money(p.spent)}</p>
            <p>Income {money(p.income)}</p>
          </div>
        ) : null;
      }}
    />,
  ];
  return (
    <Section title={monthly ? "Monthly overview" : "Daily spending"}>
      <Notice error={query.error} />
      {query.isPending ? (
        <Loading />
      ) : !points.length ? (
        <Empty>No entries for this period.</Empty>
      ) : (
        <>
          <div className="plot">
            <ResponsiveContainer width="100%" height="100%">
              {monthly ? (
                <BarChart data={points}>
                  {axes}
                  <Bar dataKey="expenseValue" fill="#f8a38e" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="incomeValue" fill="#87b99e" radius={[5, 5, 0, 0]} />
                </BarChart>
              ) : (
                <LineChart data={points}>
                  {axes}
                  <Line
                    dataKey="expenseValue"
                    type="linear"
                    stroke="#568867"
                    strokeWidth={2.5}
                    dot={points.length < 50 ? { r: 3, fill: "#fffdf8" } : false}
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
          {monthly ? (
            <small>
              <span className="negative">● Expenses</span>　
              <span className="positive">● Income</span>
            </small>
          ) : (
            <small>Tap a point for daily totals</small>
          )}
        </>
      )}
    </Section>
  );
}
export default function Stats() {
  const [period, set] = useState(initialPeriod),
    [trip, select] = useState("");
  const trips = useData("trips");
  const params = {
    ...(period.name === "Custom" ? { from: period.from, to: period.to } : range(period.name)),
    tripId: trip,
  };
  const query = useData("analytics/overview", params),
    d = query.data;
  return (
    <div className="stack">
      <div className="row headerrow">
        <h1>Stats</h1>
        <PeriodPicker value={period} onChange={set} />
      </div>
      <div className="row">
        <TripSelect trips={trips.data} value={trip} onChange={select} empty="All transactions" />
        {trip && (
          <Link className="link" to={"/trips/" + trip}>
            View trip
          </Link>
        )}
      </div>
      <Notice error={query.error || trips.error} />
      {d && (
        <>
          <Totals data={d} />
          <div className="pair card metrics">
            <div>
              <small>Daily average</small>
              <b>{money(d.average)}</b>
            </div>
            <div>
              <small>Highest day {d.highest && "· " + shortDate(d.highest)}</small>
              <b>{money(d.peak)}</b>
            </div>
          </div>
        </>
      )}
      <div className="columns">
        <div className="stack">
          <Breakdown params={params} />
          <BudgetCard tripId={trip} />
        </div>
        <div className="stack">
          <Series params={params} />
          <Series params={params} monthly />
        </div>
      </div>
    </div>
  );
}
