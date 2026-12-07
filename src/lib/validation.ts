import { z } from "zod";
import {
  ALERT_TYPES,
  AREA_CLUSTERS,
  CASE_STATUSES,
  CLASSIFICATION_TYPES,
  INCIDENT_CATEGORIES,
  SOS_STATUSES,
} from "./constants";

/**
 * One registration path: every account is a GUARDIAN member.
 * No account-type picker, no community/institution scope, no responder intake.
 */
export const registerSchema = z.object({
  email: z.string().trim().email("Valid email is required").max(120),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  preferredLanguage: z.enum(["en", "id"]).default("en"),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export const createSosSchema = z.object({
  alertType: z.enum(ALERT_TYPES),
  gpsFallbackMode: z
    .enum(["GPS", "MANUAL_APPROX", "OFFLINE_GUIDANCE"])
    .default("GPS"),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  locationAccuracy: z.number().min(0).max(50000).nullable().optional(),
  locationLabel: z.string().trim().max(180).optional(),
});

export const sosRespondSchema = z.object({
  decision: z.enum(["ACCEPTED", "DECLINED", "UNABLE"]),
});

export const sosTransitionSchema = z.object({
  nextStatus: z.enum(SOS_STATUSES),
  reason: z.string().trim().max(200).optional(),
});

export const sosAbuseSchema = z.object({
  targetType: z.enum(["RESPONDER", "ALERT"]),
  targetUserId: z.string().trim().optional(),
  reason: z.string().trim().min(5, "Please describe the abuse concern").max(500),
});

export const responderSettingsSchema = z.object({
  isAvailable: z.boolean(),
  baseLat: z.number().min(-90).max(90),
  baseLng: z.number().min(-180).max(180),
  radiusKm: z.number().min(0.5).max(50),
  skillsNote: z.string().trim().max(240).optional(),
});

export const responderAvailabilitySchema = z.object({
  isAvailable: z.boolean(),
});

/**
 * Voluntary responder application. This is a capability request, not a new
 * account type. Explicit ethics and safety-protocol consent is required.
 */
export const responderApplySchema = z.object({
  ethicsAccepted: z.literal(true, {
    errorMap: () => ({
      message: "You must accept the GUARDIAN responder code of ethics.",
    }),
  }),
  safetyProtocolAccepted: z.literal(true, {
    errorMap: () => ({
      message: "You must accept the responder safety protocol.",
    }),
  }),
  baseLat: z.number().min(-90).max(90),
  baseLng: z.number().min(-180).max(180),
  radiusKm: z.number().min(0.5).max(50).default(5),
  skillsNote: z.string().trim().max(240).optional(),
});

export const verifyResponderSchema = z.object({
  decision: z.enum(["VERIFIED", "REJECTED", "SUSPENDED"]),
  rejectionReason: z.string().trim().max(240).optional(),
});

const categoryValues = INCIDENT_CATEGORIES.map((c) => c.value) as [string, ...string[]];
const classValues = CLASSIFICATION_TYPES.map((c) => c.value) as [string, ...string[]];

export const createReportSchema = z.object({
  category: z.enum(categoryValues),
  classificationType: z.enum(classValues).default("UNCLASSIFIED"),
  description: z.string().trim().min(15, "Please provide at least 15 characters describing what happened").max(3000),
  approxTime: z.string().trim().min(2, "Approximate time is required").max(120),
  approxLocation: z.string().trim().min(2, "Approximate location is required").max(180),
  areaCluster: z.enum(AREA_CLUSTERS).default("General Community Area"),
  isOngoing: z.boolean().default(false),
  needsImmediateHelp: z.boolean().default(false),
  confidentialityMode: z
    .enum(["CONFIDENTIAL_IDENTIFIED", "CONFIDENTIAL_MINIMAL"])
    .default("CONFIDENTIAL_IDENTIFIED"),
  evidenceNote: z.string().trim().max(500).optional(),
  acknowledgedPrivacyDisclosure: z.literal(true, {
    errorMap: () => ({ message: "Please review and acknowledge how your report is shared." }),
  }),
});

export const updateCaseSchema = z.object({
  caseStatus: z.enum(CASE_STATUSES).optional(),
  classificationType: z.enum(classValues).optional(),
  assignedHandlerId: z.string().trim().nullable().optional(),
  noteType: z
    .enum(["STATUS_CHANGE", "FOLLOW_UP", "INTERNAL_NOTE", "ASSIGNMENT"])
    .default("INTERNAL_NOTE"),
  noteContent: z.string().trim().min(3).max(1500),
});

export const educationProgressSchema = z.object({
  pathSlug: z.string().trim().min(2).max(50),
  scenarioId: z.string().trim().min(2).max(50),
  selectedChoice: z.string().trim().min(1).max(200),
});

export const userPreferencesSchema = z.object({
  preferredLanguage: z.enum(["en", "id"]).optional(),
  reducedMotion: z.boolean().optional(),
  soundAlertsEnabled: z.boolean().optional(),
  browserNotificationsEnabled: z.boolean().optional(),
});
