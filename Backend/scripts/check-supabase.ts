import "dotenv/config";
import { X509Certificate } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { Client } from "pg";
import { databaseUrl, supabaseCA } from "../src/config/database-url.js";

const source =
  "https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt";

async function loadCertificate() {
  const local = existsSync(supabaseCA);
  const text = local ? readFileSync(supabaseCA, "utf8") : await download();
  const cert = new X509Certificate(text);
  if (
    !cert.ca ||
    !/supabase/i.test(cert.subject) ||
    !cert.verify(cert.publicKey) ||
    Date.parse(cert.validFrom) > Date.now() ||
    Date.parse(cert.validTo) <= Date.now()
  ) {
    throw new Error("Unexpected or expired certificate");
  }
  if (!local) writeFileSync(supabaseCA, cert.toString(), { flag: "wx" });
}

async function download() {
  const response = await fetch(source, { redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Certificate download failed");
  return response.text();
}

let step = "Read DATABASE_URL";
try {
  const raw = process.env.DATABASE_URL ?? "";
  const host = new URL(raw).hostname;
  if (!host.endsWith(".pooler.supabase.com") && !host.endsWith(".supabase.co")) {
    throw new Error("Expected a Supabase database URL");
  }
  step = "Load Supabase CA (or save the dashboard certificate as Backend/prod-ca-2021.crt)";
  await loadCertificate();
  step = "Connect to " + host;
  const client = new Client({
    connectionString: databaseUrl(raw, "pg"),
    connectionTimeoutMillis: 30000,
    options: "-c timezone=UTC",
  });
  try {
    await client.connect();
    step = "Run SELECT 1";
    await client.query("SELECT 1");
    console.log("Supabase TLS, login and SELECT 1 succeeded.");
  } finally {
    await client.end();
  }
} catch (error) {
  const e = error as { code?: string; cause?: { code?: string } };
  console.error(step, "failed", e.code ?? e.cause?.code ?? "");
  process.exitCode = 1;
}
