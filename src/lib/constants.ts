/**
 * Base account roles. Every account is a GUARDIAN member first.
 * Responder status is a separate voluntary capability (ResponderProfile),
 * never a role and never a second registration path.
 */
export const ROLES = [
  "MEMBER",
  "CASE_HANDLER",
  "COMMUNITY_LEADER",
  "SUPER_ADMIN",
] as const;
export type UserRole = (typeof ROLES)[number];

export const ROLE_LABELS: Record<UserRole, string> = {
  MEMBER: "Anggota GUARDIAN",
  CASE_HANDLER: "Case Handler",
  COMMUNITY_LEADER: "Community Leader",
  SUPER_ADMIN: "Platform Super Administrator",
};

/** Case-routing scope for members who did not register through an organization. */
export const GENERAL_COMMUNITY_SCOPE = "GENERAL_COMMUNITY";

/** Default platform search radius for geo-based responder discovery. */
export const DEFAULT_RESPONDER_SEARCH_RADIUS_KM = 10;

export type MemberCapability =
  | "SEND_SOS_NOW"
  | "SEND_HELP_ALERT"
  | "SUBMIT_REPORT"
  | "BE_WITNESS"
  | "ACCESS_EDUCATION"
  | "APPLY_AS_RESPONDER"
  | "RESPONDER_PENDING"
  | "VERIFIED_RESPONDER";

/**
 * Capabilities are derived, never stored on the user row.
 * A verified responder is still a member who can ask for help.
 */
export function buildMemberCapabilities(
  _role: UserRole,
  responderVerificationStatus: string | null
): MemberCapability[] {
  const capabilities: MemberCapability[] = [
    "SEND_SOS_NOW",
    "SEND_HELP_ALERT",
    "SUBMIT_REPORT",
    "BE_WITNESS",
    "ACCESS_EDUCATION",
    "APPLY_AS_RESPONDER",
  ];

  if (responderVerificationStatus === "PENDING") {
    capabilities.push("RESPONDER_PENDING");
  }
  if (responderVerificationStatus === "VERIFIED") {
    capabilities.push("VERIFIED_RESPONDER");
  }

  // Administrative roles keep member capabilities; scoped access is enforced
  // separately by canManageCases(), canManageCommunity(), and canVerifyResponders().
  return capabilities;
}

export const VERIFICATION_STATUSES = [
  "PENDING",
  "VERIFIED",
  "REJECTED",
  "SUSPENDED",
] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const ALERT_TYPES = ["SOS_NOW", "HELP_ALERT"] as const;
export type AlertType = (typeof ALERT_TYPES)[number];

export const SOS_STATUSES = [
  "CREATED",
  "DISPATCHING",
  "RESPONDER_NOTIFIED",
  "ACCEPTED",
  "ASSISTANCE_IN_PROGRESS",
  "RESOLVED",
  "CANCELLED",
  "EXPIRED",
  "UNANSWERED",
  "ESCALATED",
] as const;
export type SosStatus = (typeof SOS_STATUSES)[number];

export const TERMINAL_SOS_STATUSES: ReadonlySet<SosStatus> = new Set([
  "RESOLVED",
  "CANCELLED",
  "EXPIRED",
]);

export const ACTIVE_SOS_STATUSES: readonly SosStatus[] = [
  "CREATED",
  "DISPATCHING",
  "RESPONDER_NOTIFIED",
  "ACCEPTED",
  "ASSISTANCE_IN_PROGRESS",
  "UNANSWERED",
  "ESCALATED",
];

/**
 * Server-enforced SOS state transition table.
 * Terminal states (RESOLVED, CANCELLED, EXPIRED) have zero outgoing transitions.
 */
export const SOS_TRANSITIONS: Record<SosStatus, readonly SosStatus[]> = {
  CREATED: ["DISPATCHING", "CANCELLED", "EXPIRED"],
  DISPATCHING: [
    "RESPONDER_NOTIFIED",
    "UNANSWERED",
    "CANCELLED",
    "EXPIRED",
    "ESCALATED",
  ],
  RESPONDER_NOTIFIED: [
    "ACCEPTED",
    "UNANSWERED",
    "CANCELLED",
    "EXPIRED",
    "ESCALATED",
  ],
  ACCEPTED: [
    "ASSISTANCE_IN_PROGRESS",
    "RESOLVED",
    "CANCELLED",
    "EXPIRED",
    "ESCALATED",
  ],
  ASSISTANCE_IN_PROGRESS: ["RESOLVED", "CANCELLED", "EXPIRED", "ESCALATED"],
  UNANSWERED: ["DISPATCHING", "ESCALATED", "CANCELLED", "EXPIRED", "RESOLVED"],
  ESCALATED: [
    "ACCEPTED",
    "ASSISTANCE_IN_PROGRESS",
    "RESOLVED",
    "CANCELLED",
    "EXPIRED",
  ],
  RESOLVED: [],
  CANCELLED: [],
  EXPIRED: [],
};

export const INCIDENT_CATEGORIES = [
  { value: "PHYSICAL", label: "Physical Bullying / Violence" },
  { value: "VERBAL", label: "Verbal Bullying / Threats" },
  { value: "PSYCHOLOGICAL", label: "Psychological / Emotional Bullying" },
  { value: "SOCIAL_EXCLUSION", label: "Social Exclusion / Relational Aggression" },
  { value: "CYBERBULLYING", label: "Cyberbullying / Online Harassment" },
  { value: "SEXUAL_HARASSMENT", label: "Sexual Harassment" },
  { value: "OTHER_SAFETY", label: "Other Safety Concern" },
] as const;

export const CLASSIFICATION_TYPES = [
  { value: "CONFLICT", label: "Ordinary Interpersonal Conflict" },
  { value: "REPEATED_BULLYING", label: "Repeated Bullying Pattern" },
  { value: "HARASSMENT", label: "Harassment / Sexual Harassment" },
  { value: "VIOLENCE", label: "Physical Violence" },
  { value: "IMMEDIATE_THREAT", label: "Immediate Safety Threat" },
  { value: "UNCLASSIFIED", label: "Pending Staff Triage" },
] as const;

export const CASE_STATUSES = [
  "SUBMITTED",
  "TRIAGED",
  "IN_REVIEW",
  "FOLLOW_UP_RECORDED",
  "REFERRED",
  "CLOSED",
] as const;

export const AREA_CLUSTERS = [
  "North Campus Courtyard",
  "Engineering & Lab Wing",
  "Library & Study Commons",
  "Student Transit Corridor",
  "Dormitory & Housing Block",
  "Online Class / LMS Forum",
  "General Community Area",
] as const;

export const SOS_TTL_MINUTES = 30;
export const MAX_DISPATCH_RESPONDERS = 5;
export const ALLOWED_EVIDENCE_MIME = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
]);
// Per-file hard cap enforced server-side. Images are compressed client-side
// toward a smaller target before upload; PDFs cannot be compressed in-browser.
export const MAX_EVIDENCE_BYTES = 3 * 1024 * 1024; // 3 MB per file
export const MAX_EVIDENCE_TOTAL_BYTES = 10 * 1024 * 1024; // 10 MB per report
export const MAX_EVIDENCE_FILES = 5;

export const EMERGENCY_FALLBACK_CONTACTS = [
  { label: "National Emergency Hotline", number: "112", note: "Immediate physical danger or life-threatening emergency" },
  { label: "Police Emergency", number: "110", note: "Active assault, stalking, or violent threat" },
  { label: "SAPA 129 (KemenPPPA)", number: "129 / WA 08111-129-129", note: "Violence & bullying support for women and youth" },
  { label: "Ambulance / Medical", number: "118 / 119", note: "Physical injury requiring medical attention" },
] as const;
