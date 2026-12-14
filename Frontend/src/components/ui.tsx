import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, X, PawPrint, CalendarDays } from "lucide-react";
import { dateKey } from "../lib/format";
import type { Trip } from "../lib/types";
export function Notice({ error }: { error: Error | null | undefined }) {
  return error ? (
    <p role="alert" className="notice">
      {error.message}
    </p>
  ) : null;
}
export function Empty({
  children,
  to,
  action,
}: {
  children: ReactNode;
  to?: string;
  action?: string;
}) {
  return (
    <div className="empty">
      <PawPrint size={24} />
      <p>{children}</p>
      {to && (
        <Link className="link" to={to}>
          {action} <ChevronRight size={15} />
        </Link>
      )}
    </div>
  );
}
export function Loading() {
  return <div aria-label="Loading" role="status" className="skeleton" />;
}
export function Section({
  title,
  to,
  action,
  children,
}: {
  title: string;
  to?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="card">
      <div className="row sectionhead">
        <h2>{title}</h2>
        {to ? (
          <Link className="link" to={to}>
            {action ?? "View all"}
            <ChevronRight size={15} />
          </Link>
        ) : (
          action
        )}
      </div>
      {children}
    </section>
  );
}
export function Sheet({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="sheet">
        <div className="row">
          <h2>{title}</h2>
          <button type="button" className="icon" aria-label="Close" onClick={close}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function TripSelect({
  trips,
  value,
  onChange,
  empty = "No trip",
}: {
  trips?: Trip[];
  value: string;
  onChange: (v: string) => void;
  empty?: string;
}) {
  return (
    <select aria-label="Trip" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{empty}</option>
      {trips?.map((t) => (
        <option key={t.id} value={t.id}>
          {t.name}
          {t.status === "COMPLETED" ? " · Completed" : ""}
        </option>
      ))}
    </select>
  );
}
export type Period = { name: string; from: string; to: string };
export const initialPeriod = {
  name: "This month",
  from: dateKey().slice(0, 8) + "01",
  to: dateKey(),
};
export function PeriodPicker({
  value: v,
  onChange: set,
}: {
  value: Period;
  onChange: (p: Period) => void;
}) {
  return (
    <div className="period">
      <label className="selectpill">
        <CalendarDays size={15} />
        <select
          aria-label="Date range"
          value={v.name}
          onChange={(e) => set({ ...v, name: e.target.value })}
        >
          {["Today", "This week", "This month", "All time", "Custom"].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      {v.name === "Custom" && (
        <div className="pair">
          <input
            type="date"
            aria-label="From"
            value={v.from}
            max={v.to}
            onChange={(e) => set({ ...v, from: e.target.value })}
          />
          <input
            type="date"
            aria-label="Through"
            value={v.to}
            min={v.from}
            onChange={(e) => set({ ...v, to: e.target.value })}
          />
        </div>
      )}
    </div>
  );
}
