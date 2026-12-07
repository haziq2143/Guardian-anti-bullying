/**
 * Edge-safe same-origin CSRF validation for state-changing API routes.
 * Rejects cross-site Fetch Metadata and Origin/Host mismatches.
 */
export function isSameOriginMutation(req: Request): boolean {
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite.toLowerCase() === "cross-site") {
    return false;
  }

  const origin = req.headers.get("origin");
  if (!origin) return true;

  const host = req.headers.get("host");
  if (!host) return false;

  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host === host;
  } catch {
    return false;
  }
}
