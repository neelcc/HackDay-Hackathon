import type { RequestHandler } from "express";
import { env } from "../config/env.js";
const limits = new Map<string, { until: number; count: number }>();
let lastSweep = 0;
export const financeGuard: RequestHandler = (req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  const origin = req.get("Origin");
  if (
    origin &&
    origin !== new URL(env.CLIENT_URL).origin &&
    origin !== new URL(env.BETTER_AUTH_URL).origin
  ) {
    res.status(403).json({ message: "Origin not allowed" });
    return;
  }
  const now = Date.now();
  if (now - lastSweep >= 60000) {
    for (const [key, value] of limits) if (value.until <= now) limits.delete(key);
    lastSweep = now;
  }
  const key = req.user!.id;
  let window = limits.get(key);
  if (!window || window.until <= now) {
    window = { until: now + 60000, count: 0 };
    limits.set(key, window);
  }
  if (++window.count > 240) {
    res.status(429).json({ message: "Too many requests. Try again shortly." });
    return;
  }
  next();
};
