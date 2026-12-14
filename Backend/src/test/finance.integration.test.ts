import { beforeAll, afterAll, expect, it } from "vitest";
import { startIsolated } from "./isolated.js";

let db: Awaited<ReturnType<typeof startIsolated>>;
let alice: string, bob: string;
async function call(
  path: string,
  method = "GET",
  body?: unknown,
  cookie = alice,
  status = 200,
  key?: string,
  zone = "Asia/Kolkata",
) {
  const response = await fetch(db.url + path, {
    method,
    headers: {
      origin: "http://localhost:5173",
      cookie,
      "X-Time-Zone": zone,
      ...(body ? { "content-type": "application/json" } : {}),
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  expect(response.status, path + " " + (response.ok ? "" : JSON.stringify(data))).toBe(status);
  return data;
}
async function signUp(name: string) {
  const response = await fetch(db.url + "auth/sign-up/email", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost:5173" },
    body: JSON.stringify({ name, email: name + "@example.org", password: "test-password-123" }),
  });
  expect(response.ok).toBe(true);
  const cookie = response.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  expect(cookie).toBeTruthy();
  return cookie;
}
const post = (path: string, body: unknown) => call(path, "POST", body, alice, 201);
const expense = { type: "EXPENSE", amount: "10001", occurredAt: "2025-02-01T18:30:00Z" };
beforeAll(async () => {
  db = await startIsolated();
  alice = await signUp("Alice");
  bob = await signUp("Bob");
}, 45000);
afterAll(async () => {
  await db?.close();
});

it("uses Better Auth sessions, queues email verification and starts empty", async () => {
  expect((await call("me")).user.name).toBe("Alice");
  await expect.poll(() => db.prisma.eventJob.count()).toBe(2);
  const job = await db.prisma.eventJob.findFirstOrThrow({
    where: { recipientEmail: "alice@example.org" },
  });
  const url = new URL(job.verificationUrl);
  const verified = await fetch(new URL(url.pathname + url.search, db.url), {
    redirect: "manual",
    headers: { cookie: alice },
  });
  expect(verified.status).toBeLessThan(400);
  expect((await call("me")).user.emailVerified).toBe(true);
  for (const path of ["transactions", "tags", "budgets", "trips", "analytics/daily"])
    await call(path, "GET", undefined, "", 401);
  expect(await call("transactions")).toMatchObject({
    items: [],
    total: 0,
    totalPages: 0,
    limit: 20,
  });
  expect(await call("analytics/overview")).toMatchObject({
    spent: "0",
    income: "0",
    balance: "0",
    highest: null,
    average: "0",
  });
});
it("rejects invalid money, spoofed users, invalid ranges and excessive pages", async () => {
  for (const amount of ["-10", 0, 1.5, "1.2", "1000000000000000"])
    await call("transactions", "POST", { ...expense, amount }, alice, 400);
  await call("transactions", "POST", { ...expense, userId: "x" }, alice, 400);
  await call("transactions?limit=101", "GET", undefined, alice, 400);
  await call("transactions?from=2025-02-30", "GET", undefined, alice, 400);
  await call("transactions", "GET", undefined, alice, 400, undefined, "invalid");
  await call(
    "budgets",
    "POST",
    { name: "Invalid", amount: 1, startDate: "2026-01-01", endDate: "2025-12-31" },
    alice,
    400,
  );
});
it("creates once, rejects mismatched retries, edits, reads and deletes", async () => {
  const a = await call("transactions", "POST", expense, alice, 201, "retry");
  expect((await call("transactions", "POST", expense, alice, 201, "retry")).id).toBe(a.id);
  await call("transactions", "POST", { ...expense, amount: 200 }, alice, 409, "retry");
  expect((await call("transactions")).total).toBe(1);
  await call("transactions/" + a.id, "PATCH", { type: "INCOME", amount: 300 });
  expect((await call("transactions/" + a.id)).amount).toBe("300");
  expect((await call("analytics/overview")).balance).toBe("300");
  await call("transactions/" + a.id, "DELETE");
  await call("transactions/" + a.id, "GET", undefined, alice, 404);
});
it("scopes all records and foreign keys to the session", async () => {
  const tag = await post("tags", { name: "Food" });
  const trip = await post("trips", { name: "Goa", amount: 50000 });
  const budget = await post("budgets", { name: "Trip cap", amount: 500, tripId: trip.id });
  const tx = await post("transactions", { ...expense, tripId: trip.id, tagIds: [tag.id] });
  for (const [name, item] of Object.entries({
    tags: tag,
    trips: trip,
    budgets: budget,
    transactions: tx,
  })) {
    await call(name + "/" + item.id, "DELETE", undefined, bob, 404);
    await call(
      name + "/" + item.id,
      "PATCH",
      name === "transactions" ? { amount: 1 } : { name: "Other" },
      bob,
      404,
    );
    if (name !== "tags") await call(name + "/" + item.id, "GET", undefined, bob, 404);
  }
  await call("trips/" + trip.id + "/complete", "PATCH", undefined, bob, 404);
  await call("transactions", "POST", { ...expense, tripId: trip.id }, bob, 404);
  await call("transactions", "POST", { ...expense, tagIds: [tag.id] }, bob, 404);
  await call("budgets", "POST", { name: "Other", amount: 100, tripId: trip.id }, bob, 404);
  expect((await call("analytics/overview?tripId=" + trip.id, "GET", undefined, bob)).spent).toBe(
    "0",
  );
  await call("trips/" + trip.id, "DELETE", undefined, alice, 409);
  await call("budgets/" + budget.id, "DELETE");
  await call("trips/" + trip.id, "DELETE");
  expect((await call("transactions/" + tx.id)).tripId).toBeNull();
  await call("transactions/" + tx.id, "DELETE");
  await call("tags/" + tag.id, "DELETE");
});
it("groups day boundaries, paginates ties and never counts two tags twice", async () => {
  const a = await post("tags", { name: "Meals" }),
    b = await post("tags", { name: "Trip" });
  await call("tags", "POST", { name: " meals " }, alice, 409);
  await call("tags/" + a.id, "PATCH", { name: "Food", color: "#BBAAFF" });
  const trip = await post("trips", {
    name: "Delhi",
    amount: 15000,
    startDate: "2025-02-01",
    endDate: "2025-02-02",
  });
  const budget = await post("budgets", {
    name: "Day two",
    amount: 9000,
    startDate: "2025-02-02",
    endDate: "2025-02-02",
    tripId: trip.id,
  });
  const first = await post("transactions", {
    ...expense,
    tripId: trip.id,
    tagIds: [a.id, b.id],
    title: "Breakfast",
  });
  await post("transactions", {
    ...expense,
    tripId: trip.id,
    amount: 2000,
    occurredAt: "2025-02-01T18:29:59Z",
  });
  await post("transactions", { ...expense, type: "INCOME", tripId: trip.id, amount: 36000 });
  await post("transactions", { ...expense, amount: 1000, description: "Lunch" });
  expect(await call("analytics/overview")).toMatchObject({
    income: "36000",
    spent: "13001",
    balance: "22999",
    highest: "2025-02-02",
    peak: "11001",
  });
  expect(
    (await call("analytics/tags")).reduce(
      (a: number, t: { spent: string }) => a + Number(t.spent),
      0,
    ),
  ).toBe(13001);
  expect(await call("analytics/monthly")).toEqual([
    { date: "2025-02", income: "36000", spent: "13001" },
  ]);
  expect(await call("analytics/daily")).toHaveLength(2);
  expect(
    await call("analytics/daily", "GET", undefined, alice, 200, undefined, "UTC"),
  ).toHaveLength(1);
  expect(await call("budgets/" + budget.id + "/summary")).toMatchObject({
    spent: "10001",
    remaining: "-1001",
    overBudget: "1001",
    threshold: 100,
  });
  expect(await call("analytics/overview?from=2025-02-02&to=2025-02-02")).toMatchObject({
    currentBalance: "22999",
    balance: "24999",
  });
  const day = "transactions?from=2025-02-02&to=2025-02-02";
  expect((await call(day)).total).toBe(3);
  const ids = new Set();
  for (const page of [1, 2, 3]) ids.add((await call(day + "&limit=1&page=" + page)).items[0].id);
  expect(ids.size).toBe(3);
  expect((await call("transactions?search=lUnCh&maxAmount=1000")).total).toBe(1);
  expect(
    (
      await call(
        "transactions?type=EXPENSE&minAmount=1500&sortOrder=asc&sortBy=amount&tripId=" + trip.id,
      )
    ).items[0].amount,
  ).toBe("2000");
  expect((await call("transactions?tagIds=" + b.id)).total).toBe(1);
  await call("tags/" + a.id, "DELETE");
  expect((await call("transactions/" + first.id)).tags[0].name).toBe("Trip");
  await call("transactions/" + first.id, "PATCH", { tagIds: [] });
  expect(await call("analytics/tags")).toHaveLength(1);
  await call("trips/" + trip.id + "/complete", "PATCH");
  expect(await call("trips/" + trip.id + "/summary")).toMatchObject({
    status: "COMPLETED",
    spent: "12001",
    average: "6000",
    allowance: null,
    remaining: "2999",
    income: "36000",
  });
  expect((await call("transactions?tripId=" + trip.id)).total).toBe(3);
}, 20000);

it("includes DST transitions and open-ended budgets in the viewer's calendar", async () => {
  const zone = "America/New_York";
  const add = (path: string, body: unknown) => call(path, "POST", body, bob, 201, undefined, zone);
  const b = await add("budgets", { name: "Spring", amount: 500, startDate: "2026-03-08" });
  for (const occurredAt of [
    "2026-03-08T04:59:59Z",
    "2026-03-08T05:00:00Z",
    "2026-03-09T03:59:59Z",
    "2026-03-09T04:00:00Z",
  ]) {
    await add("transactions", { type: "EXPENSE", amount: 100, occurredAt });
  }
  const summary = () =>
    call("budgets/" + b.id + "/summary", "GET", undefined, bob, 200, undefined, zone);
  expect((await summary()).spent).toBe("300");
  await call("budgets/" + b.id, "PATCH", { endDate: "2026-03-08" }, bob);
  expect((await summary()).spent).toBe("200");
  expect(
    (
      await call(
        "transactions?from=2026-03-08&to=2026-03-08",
        "GET",
        undefined,
        bob,
        200,
        undefined,
        zone,
      )
    ).total,
  ).toBe(2);
});
