import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { env } from "./env.js";
import { databaseUrl } from "./database-url.js";

const adapter = new PrismaPg({
  connectionString: databaseUrl(env.DATABASE_URL, "pg"),
  connectionTimeoutMillis: 30000,
  options: "-c timezone=UTC",
  // PGlite provides a single PostgreSQL connection for isolated integration tests.
  max: env.NODE_ENV === "test" ? 1 : undefined,
});

export const prisma = new PrismaClient({
  adapter,
});
