export type User = { id: string; name: string; email: string; emailVerified: boolean };
export type Tag = { id: string; name: string; color: string; icon?: string | null; spent: string };
export type Kind = "EXPENSE" | "INCOME";
export type Entry = {
  id: string;
  amount: string;
  type: Kind;
  title: string | null;
  description: string | null;
  tags: Tag[];
  tripId: string | null;
  trip: { id: string; name: string } | null;
  occurredAt: string;
};
export type Page = {
  items: Entry[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};
export type Plan = {
  id: string;
  name: string;
  amount: string;
  startDate: string;
  endDate: string | null;
};
export type Progress = {
  spent: string;
  remaining: string;
  percent: number;
  overBudget: string;
  threshold: number;
};
export type Budget = Plan & Progress & { tripId: string | null };
export type Trip = Plan & {
  destination: string | null;
  description: string | null;
  status: "ACTIVE" | "COMPLETED";
  completedAt: string | null;
};
export type Overview = {
  spent: string;
  income: string;
  balance: string;
  currentBalance: string;
  today: string;
  average: string;
  peak: string;
  highest: string | null;
};
export type TripSummary = Trip &
  Overview &
  Progress & { allowance: string | null; duration: number; remainingDays: number; elapsed: number };
export type Slice = { id: string | null; name: string; color: string; spent: string };
export type Point = { date: string; income: string; spent: string };
export type Params = Record<string, string | number | undefined>;
