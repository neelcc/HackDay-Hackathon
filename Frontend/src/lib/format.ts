export function paise(s: string) {
  if (!/^\d{1,13}(\.\d{0,2})?$/.test(s)) return 0n;
  const [whole, rest = ""] = s.split(".");
  return BigInt(whole) * 100n + BigInt(rest.padEnd(2, "0"));
}
export function decimal(n: string | bigint) {
  const v = BigInt(n);
  return String(v / 100n) + (v % 100n ? "." + String(v % 100n).padStart(2, "0") : "");
}
export function money(n: string | bigint) {
  const v = BigInt(n),
    a = v < 0n ? -v : v;
  return (
    (v < 0n ? "−" : "") +
    "₹" +
    (a / 100n).toLocaleString("en-IN") +
    (a % 100n ? "." + String(a % 100n).padStart(2, "0") : "")
  );
}
export const localDateTime = (d: Date) =>
  new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
export const dateKey = (d = new Date()) => localDateTime(d).slice(0, 10);
export const shortDate = (day: string) =>
  new Date(day.slice(0, 10) + "T12:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const time = (v: string) =>
  new Date(v).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
export function dayName(key: string) {
  const y = new Date();
  y.setDate(y.getDate() - 1);
  return key === dateKey() ? "Today" : key === dateKey(y) ? "Yesterday" : shortDate(key);
}
export function range(name: string, now = new Date()) {
  const d = new Date(now),
    to = dateKey(d);
  if (name === "All time") return {};
  if (name === "This month") d.setDate(1);
  if (name === "This week") d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return { from: dateKey(d), to };
}
export const active = (b: { startDate: string; endDate: string | null }) =>
  b.startDate.slice(0, 10) <= dateKey() && (!b.endDate || b.endDate.slice(0, 10) >= dateKey());
