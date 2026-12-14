import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Both src/config and dist/config sit two levels below the backend root.
export const supabaseCA = fileURLToPath(new URL("../../prod-ca-2021.crt", import.meta.url));

export function databaseUrl(raw: string, driver: "pg" | "prisma", ca = supabaseCA) {
  const url = new URL(raw);
  if (!url.hostname.endsWith(".pooler.supabase.com") && !url.hostname.endsWith(".supabase.co")) {
    return raw;
  }

  const params = url.searchParams;
  if (!params.has("connect_timeout")) params.set("connect_timeout", "30");
  // The migration engine and node-postgres use different names for the trust root.
  if (driver === "prisma") {
    params.set("sslmode", "require");
    params.set("sslaccept", "strict");
    if (existsSync(ca)) params.set("sslcert", ca);
  } else {
    params.set("sslmode", "verify-full");
    if (existsSync(ca)) params.set("sslrootcert", ca);
  }
  return url.href;
}
