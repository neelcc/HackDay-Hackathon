import "dotenv/config";
import { defineConfig, env } from "prisma/config";
import { databaseUrl } from "./src/config/database-url.js";

export default defineConfig({
  schema: "src/prisma/schema.prisma",
  migrations: {
    path: "src/prisma/migrations",
  },
  datasource: {
    url: databaseUrl(env("DATABASE_URL"), "prisma"),
  },
});
