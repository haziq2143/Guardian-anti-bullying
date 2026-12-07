import crypto from "crypto";
export { isSameOriginMutation } from "./csrf";

/**
 * Derives a rate-limit client key without trusting spoofable X-Forwarded-For headers
 * unless explicitly configured behind a trusted reverse proxy.
 */
export function getRateLimitClientKey(req: Request): string {
  const trustProxy = process.env.TRUST_PROXY_HEADERS === "true";
  const rawIp = trustProxy
    ? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "proxy-unknown"
    : req.headers.get("x-real-ip") || "direct-client";

  const ua = req.headers.get("user-agent") || "no-ua";
  return crypto
    .createHash("sha256")
    .update(`${rawIp}:${ua.slice(0, 80)}`)
    .digest("hex")
    .slice(0, 24);
}
