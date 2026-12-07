import { GENERAL_COMMUNITY_SCOPE, UserRole } from "./constants";

/**
 * Institution/organization scopes are retained ONLY for staff case administration.
 * They are not member identity and must never drive responder discovery.
 */
export function isGeneralCommunityScope(scope: string | null | undefined): boolean {
  return !scope || scope === GENERAL_COMMUNITY_SCOPE;
}

/**
 * SUPER_ADMIN sees everything.
 * Institution staff see their own scope plus platform-wide general-community cases.
 * Members never use this helper to access another member's data.
 */
export function canStaffAccessScope(
  role: UserRole,
  staffScope: string | null | undefined,
  resourceScope: string | null | undefined
): boolean {
  if (role === "SUPER_ADMIN") return true;
  if (isGeneralCommunityScope(resourceScope)) return true;
  return Boolean(staffScope) && resourceScope === staffScope;
}

/**
 * Prisma where-clause fragment for scoped case queues.
 */
export function staffScopeWhere(
  role: UserRole,
  staffScope: string
): { OR?: { institutionScope: string }[] } {
  if (role === "SUPER_ADMIN") return {};
  return {
    OR: [
      { institutionScope: staffScope },
      { institutionScope: GENERAL_COMMUNITY_SCOPE },
    ],
  };
}
