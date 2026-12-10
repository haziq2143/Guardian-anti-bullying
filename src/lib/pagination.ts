/**
 * Cursor pagination helpers shared by list endpoints.
 *
 * Requests without `limit` or `cursor` keep the legacy "return everything"
 * behavior so existing integrations (and the API test suite) do not change.
 * When either parameter is present, results are paged newest-first and a
 * `nextCursor` is returned for the following page.
 */

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export interface PageCursor {
  createdAt: string;
  id: string;
  /** Only used by the case queue, ordered by urgency before recency. */
  urgent?: boolean;
}

export type PagingRequest =
  | { paginated: false; limit: number; cursor: null }
  | { paginated: true; limit: number; cursor: PageCursor | null };

export type PagingResult =
  | { ok: true; paging: PagingRequest }
  | { ok: false; error: string };

export function parsePagingRequest(url: URL): PagingResult {
  const rawLimit = url.searchParams.get("limit");
  const rawCursor = url.searchParams.get("cursor");
  const paginated = rawLimit !== null || rawCursor !== null;

  if (!paginated) {
    return {
      ok: true,
      paging: { paginated: false, limit: DEFAULT_PAGE_SIZE, cursor: null },
    };
  }

  let limit = DEFAULT_PAGE_SIZE;
  if (rawLimit !== null) {
    const parsed = Number(rawLimit);
    if (!Number.isInteger(parsed) || parsed < 1) {
      return { ok: false, error: "limit must be a positive integer." };
    }
    limit = Math.min(parsed, MAX_PAGE_SIZE);
  }

  let cursor: PageCursor | null = null;
  if (rawCursor !== null) {
    cursor = decodeCursor(rawCursor);
    if (!cursor) {
      return { ok: false, error: "Invalid pagination cursor." };
    }
  }

  return { ok: true, paging: { paginated: true, limit, cursor } };
}

export function encodeCursor(cursor: PageCursor): string {
  return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}

function decodeCursor(raw: string): PageCursor | null {
  try {
    const decoded = Buffer.from(raw, "base64url").toString("utf8");
    const value: unknown = JSON.parse(decoded);
    if (!value || typeof value !== "object") return null;

    const record = value as Record<string, unknown>;
    if (typeof record.id !== "string" || record.id.length === 0) return null;
    if (typeof record.createdAt !== "string") return null;

    const createdAt = new Date(record.createdAt);
    if (Number.isNaN(createdAt.getTime())) return null;

    return {
      id: record.id,
      createdAt: createdAt.toISOString(),
      urgent:
        typeof record.urgent === "boolean" ? record.urgent : undefined,
    };
  } catch {
    return null;
  }
}
