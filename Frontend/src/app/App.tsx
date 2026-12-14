import { Suspense, lazy, useState, useEffect } from "react";
import { Routes, Route, Link, NavLink, Navigate, useMatch, useLocation } from "react-router-dom";
import {
  House,
  ArrowRightLeft,
  ChartNoAxesColumn,
  Plus,
  Luggage,
  Tags,
  Wallet,
  UserRound,
} from "lucide-react";
import { client, useData, useSession } from "../lib/api";
import type { User } from "../lib/types";
import { Brand } from "../components/Cat";
import { Loading, Notice } from "../components/ui";
import Dashboard from "../features/dashboard/Overview";
import { Auth, Profile } from "../features/auth/Auth";
import EntryForm from "../features/transactions/EntryForm";
import History from "../features/transactions/History";
import TagsPage from "../features/tags/Tags";
import Budgets from "../features/budgets/Budgets";
const Trips = lazy(() => import("../features/trips/Trips"));
const Stats = lazy(() => import("../features/analytics/Stats"));
const links = [
  ["/", House, "Home"],
  ["/transactions", ArrowRightLeft, "Transactions"],
  ["/stats", ChartNoAxesColumn, "Stats"],
  ["/trips", Luggage, "Trips"],
  ["/budgets", Wallet, "Budgets"],
  ["/tags", Tags, "Tags"],
] as const;
function Workspace({ user }: { user: User }) {
  const [adding, set] = useState(false);
  // Keep Today, current ranges and trip allowances fresh across local midnight.
  useEffect(() => {
    let timer: number;
    function schedule() {
      const tomorrow = new Date();
      tomorrow.setHours(24, 0, 0, 50);
      timer = window.setTimeout(
        () => {
          void client.invalidateQueries();
          schedule();
        },
        Math.max(100, tomorrow.getTime() - Date.now()),
      );
    }
    schedule();
    return () => clearTimeout(timer);
  }, []);
  const [selected, choose] = useState("");
  const routeTrip = useMatch("/trips/:id")?.params.id;
  const { pathname } = useLocation();
  const trips = useData("trips");
  const current = trips.data?.find(
    (t) => t.id === (routeTrip ?? selected) && t.status === "ACTIVE",
  );
  const active = current ?? trips.data?.find((t) => t.status === "ACTIVE");
  useEffect(() => {
    window.scrollTo(0, 0);
    if (routeTrip && current) choose(routeTrip);
  }, [pathname, routeTrip, current]);
  const add = (
    <button
      disabled={!!routeTrip && trips.isPending}
      className="add"
      aria-label="Add transaction"
      onClick={() => set(true)}
    >
      <Plus />
      <span>Add transaction</span>
    </button>
  );
  return (
    <div className="shell">
      <aside className="sidebar">
        <Brand />
        <nav>
          {links.map(([to, Icon, title]) => (
            <NavLink key={to} to={to}>
              <Icon />
              {title}
            </NavLink>
          ))}
        </nav>
        {add}
        <Link to="/profile" className="profile">
          <span className="avatar">{user.name[0]}</span>
          <div>
            <strong>{user.name}</strong>
            <small>Profile & settings</small>
          </div>
        </Link>
      </aside>
      <main className="content">
        <div className="top">
          <Link to="/">
            <Brand />
          </Link>
          <div>
            <Link aria-label="Budgets" to="/budgets">
              <Wallet />
            </Link>
            <Link aria-label="Tags" to="/tags">
              <Tags />
            </Link>
            <Link aria-label="Profile and settings" to="/profile">
              <UserRound />
            </Link>
          </div>
        </div>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route
              path="/"
              element={
                <Dashboard selected={!!current} name={user.name} tripId={active?.id ?? ""} />
              }
            />
            <Route path="/transactions" element={<History />} />
            <Route path="/tags" element={<TagsPage />} />
            <Route path="/budgets" element={<Budgets />} />
            <Route path="/stats" element={<Stats />} />
            <Route
              path="/trips/:id?"
              element={<Trips choose={choose} selected={current?.id ?? ""} />}
            />
            <Route path="/profile" element={<Profile user={user} />} />
            <Route path="*" element={<Navigate replace to="/" />} />
          </Routes>
        </Suspense>
      </main>
      <nav className="bottom">
        {links.slice(0, 4).map(([to, Icon, title]) => (
          <NavLink key={to} to={to}>
            <Icon />
            {title}
          </NavLink>
        ))}
        {add}
      </nav>
      {adding && <EntryForm tripId={current?.id ?? ""} close={() => set(false)} />}
    </div>
  );
}
export default function App() {
  const session = useSession();
  if (session.isPending)
    return (
      <main className="content">
        <Loading />
      </main>
    );
  if (session.isError)
    return (
      <main className="content stack">
        <Brand />
        <Notice error={session.error} />
        <button className="primary" onClick={() => session.refetch()}>
          Retry connection
        </button>
      </main>
    );
  return session.data ? (
    <Workspace key={session.data.user.id} user={session.data.user} />
  ) : (
    <Auth />
  );
}
