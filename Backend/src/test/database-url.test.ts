import { expect, it } from "vitest";
import { resolve } from "node:path";
import { databaseUrl, supabaseCA } from "../config/database-url.js";

const remote =
  "postgresql://postgres.example:a%40b@aws-1-eu-west-1.pooler.supabase.com:5432/postgres?sslmode=require";

it("keeps local database settings unchanged", () => {
  const local = "postgresql://postgres@127.0.0.1:5432/postgres";
  expect(databaseUrl(local, "pg")).toBe(local);
  expect(databaseUrl(local, "prisma")).toBe(local);
});

it("preserves credentials and selects each driver's CA parameter", () => {
  expect(supabaseCA).toBe(resolve("prod-ca-2021.crt"));
  const file = resolve("package.json"); // Existing path for URL construction only.
  const runtime = new URL(databaseUrl(remote, "pg", file));
  const migration = new URL(databaseUrl(remote, "prisma", file));
  expect(runtime.password).toBe("a%40b");
  expect(runtime.searchParams.get("sslmode")).toBe("verify-full");
  expect(runtime.searchParams.get("sslrootcert")).toBe(file);
  expect(migration.searchParams.get("sslcert")).toBe(file);
  expect(migration.searchParams.get("sslaccept")).toBe("strict");
  expect(migration.searchParams.get("connect_timeout")).toBe("30");
});
