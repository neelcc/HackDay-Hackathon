import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { readFile, readdir } from "node:fs/promises";
import { once } from "node:events";
import type { AddressInfo } from "node:net";

// Only used by tests. No dependency on .env, Docker, OAuth or a real mail provider.
export async function startIsolated(port = 0, client = "http://localhost:5173") {
  const db = await PGlite.create();
  await db.exec("SET TIME ZONE 'UTC'");
  const dir = "src/prisma/migrations";
  for (const migration of (await readdir(dir)).sort()) {
    if (/^\d/.test(migration))
      await db.exec(await readFile(dir + "/" + migration + "/migration.sql", "utf8"));
  }
  const socket = new PGLiteSocketServer({ db, port: 0, host: "127.0.0.1" });
  await socket.start();
  Object.assign(process.env, {
    NODE_ENV: "test",
    PORT: String(port || 3000),
    CLIENT_URL: client,
    CORS_ORIGIN: client,
    DATABASE_URL: "postgresql://postgres:postgres@" + socket.getServerConn() + "/postgres",
    BETTER_AUTH_URL: "http://localhost:" + (port || 3000),
    BETTER_AUTH_SECRET: crypto.randomUUID() + crypto.randomUUID(),
    RESEND_API_KEY: "re_testing",
    RESEND_FROM_EMAIL: "test@example.org",
    RESEND_EMAIL_VERIFICATION_TEMPLATE_ID: "test",
    RESEND_WEBHOOK_SECRET: "test",
    EMAIL_MAX_ATTEMPTS: "4",
    BASE_DELAY_MS: "100",
    MAX_DELAY_MS: "5000",
    GOOGLE_CLIENT_ID: "test",
    GOOGLE_CLIENT_SECRET: "test",
    GOOGLE_DRIVE_CLIENT_ID: "test",
    GOOGLE_DRIVE_CLIENT_SECRET: "test",
    GOOGLE_DRIVE_REDIRECT_URI: client,
  });
  const { app } = await import("../app.js");
  const { prisma } = await import("../config/database.js");
  const api = app.listen(port, "127.0.0.1");
  await once(api, "listening");
  return {
    url: "http://127.0.0.1:" + (api.address() as AddressInfo).port + "/api/",
    prisma,
    async close() {
      api.close();
      await prisma.$disconnect();
      await socket.stop();
      await db.close();
    },
  };
}
