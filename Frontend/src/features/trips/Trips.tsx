import { useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { Check, ChevronLeft, ChevronRight, Luggage, Pencil, Plus } from "lucide-react";
import { useData, useSummary, useWrite } from "../../lib/api";
import { shortDate, money } from "../../lib/format";
import { Section, Empty, Loading, Notice } from "../../components/ui";
import { PlanForm, Meter } from "../budgets/Budgets";
import { Breakdown, Totals } from "../dashboard/Overview";
import History from "../transactions/History";

export default function Trips({
  choose,
  selected,
}: {
  choose: (v: string) => void;
  selected: string;
}) {
  const { id } = useParams(),
    navigate = useNavigate();
  const trips = useData("trips");
  const [editing, set] = useState(false);
  const query = useSummary(id ?? "");
  const complete = useWrite("trips", () => choose(""));
  const daily = useData("analytics/daily", { tripId: id }, !!id);
  const trip = query.data;
  const done = trip?.status === "COMPLETED";
  const error = trips.error || query.error || complete.error || daily.error;
  if (!id)
    return (
      <div className="stack narrow">
        <div className="row">
          <h1>Trips</h1>
          <button className="primary" onClick={() => set(true)}>
            <Plus />
            New trip
          </button>
        </div>
        <Notice error={error} />
        {trips.isPending && <Loading />}
        {(["ACTIVE", "COMPLETED"] as const).map((status) => {
          const items = trips.data?.filter((t) => t.status === status);
          return (
            <Section key={status} title={status === "ACTIVE" ? "Active trips" : "Trip history"}>
              {items?.length === 0 && (
                <Empty>
                  {status === "ACTIVE"
                    ? "Plan a trip to start tracking travel costs."
                    : "Completed trips and their summaries appear here."}
                </Empty>
              )}
              {items?.map((t) => (
                <Link to={"/trips/" + t.id} key={t.id} className="listrow">
                  <span className="badge">
                    <Luggage />
                  </span>
                  <div className="grow">
                    <strong>{t.name}</strong>
                    <small>
                      {t.destination && t.destination + " · "}
                      {shortDate(t.startDate)}
                    </small>
                  </div>
                  <strong>{t.id === selected ? "Selected" : money(t.amount)}</strong>
                  <ChevronRight size={16} />
                </Link>
              ))}
            </Section>
          );
        })}
        {selected && (
          <button className="secondary" onClick={() => choose("")}>
            Stop adding to selected trip
          </button>
        )}
        {editing && (
          <PlanForm
            trip
            close={() => set(false)}
            saved={(id) => {
              choose(id);
              navigate("/trips/" + id);
            }}
          />
        )}
      </div>
    );
  return (
    <div className="stack">
      <Link className="link" to="/trips">
        <ChevronLeft size={17} />
        All trips
      </Link>
      <Notice error={error} />
      {query.isPending && <Loading />}
      {trip && (
        <>
          <div className="row">
            <div>
              <h1>{trip.name}</h1>
              <p className="muted">
                {trip.destination && trip.destination + " · "}
                {done ? "Final summary" : "Trip mode"}
              </p>
            </div>
            <button className="icon" aria-label="Edit trip" onClick={() => set(true)}>
              <Pencil size={18} />
            </button>
          </div>
          <div className="card triphero stack">
            <div>
              {shortDate(trip.startDate)} –{" "}
              {trip.endDate
                ? shortDate(trip.endDate)
                : trip.completedAt
                  ? shortDate(trip.completedAt)
                  : "Ongoing"}{" "}
              · {trip.duration} {trip.duration === 1 ? "day" : "days"}
            </div>
            {trip.description && <p>{trip.description}</p>}
            <Meter data={trip} />
            <div className="pair metrics">
              {[
                ["Remaining", money(trip.remaining)],
                ["Daily average", money(trip.average)],
                ["Today", money(trip.today)],
                [
                  "Highest day",
                  trip.highest ? shortDate(trip.highest) + " · " + money(trip.peak) : "—",
                ],
                ...(!done
                  ? [
                      [
                        "Daily allowance",
                        trip.allowance === null
                          ? trip.endDate
                            ? "Trip dates ended"
                            : "Set an end date"
                          : money(trip.allowance) +
                            " · " +
                            trip.remainingDays +
                            (trip.remainingDays === 1 ? " day left" : " days left"),
                      ],
                    ]
                  : []),
              ].map(([k, v]) => (
                <div key={k}>
                  <small>{k}</small>
                  <b>{v}</b>
                </div>
              ))}
            </div>
          </div>
          <Totals data={trip} />
          <div className="columns">
            <div className="stack">
              <Breakdown params={{ tripId: id }} />
              <Section title="Spending by day">
                {!daily.data?.length && <Empty>No daily spending yet.</Empty>}
                <div className="daily">
                  {daily.data?.map((p) => (
                    <div key={p.date} className="row">
                      <span>{shortDate(p.date)}</span>
                      <strong>{money(p.spent)}</strong>
                    </div>
                  ))}
                </div>
              </Section>
              {!done && (
                <button
                  className="secondary"
                  disabled={complete.isPending}
                  onClick={() => {
                    if (confirm("Complete this trip and move it to history?"))
                      complete.mutate({ id: id + "/complete", method: "PATCH" });
                  }}
                >
                  <Check />
                  Complete trip
                </button>
              )}
            </div>
            <History key={id} tripId={id} />
          </div>
          {editing && (
            <PlanForm
              trip
              item={trip}
              close={() => set(false)}
              saved={() => {
                choose("");
                navigate("/trips");
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
