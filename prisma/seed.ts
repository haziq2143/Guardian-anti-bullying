import { PrismaClient } from "@prisma/client";
import crypto from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function main() {
  console.log("Seeding GUARDIAN competition MVP database...");

  // 1. Demo accounts: everyone is a GUARDIAN member. Responder status is an
  // optional capability stored only in ResponderProfile (never in User.role).
  const users = [
    {
      email: "user@guardian.local",
      name: "Alya Pratama (GUARDIAN Member)",
      role: "MEMBER",
      institutionScope: "GENERAL_COMMUNITY",
    },
    {
      email: "pending.responder@guardian.local",
      name: "Bima Santoso (Applicant Member)",
      role: "MEMBER",
      institutionScope: "GENERAL_COMMUNITY",
    },
    {
      email: "responder@guardian.local",
      name: "Rina Kusuma (Verified Responder)",
      role: "MEMBER",
      institutionScope: "GENERAL_COMMUNITY",
    },
    {
      email: "responder2@guardian.local",
      name: "Damar Wijaya (Verified Escort)",
      role: "MEMBER",
      institutionScope: "GENERAL_COMMUNITY",
    },
    {
      email: "handler@guardian.local",
      name: "Dr. Sari Wibowo (Case Handler)",
      role: "CASE_HANDLER",
      institutionScope: "CAMPUS_MAIN",
    },
    {
      email: "admin@guardian.local",
      name: "Hendra Putra (Institution Admin)",
      role: "INSTITUTION_ADMIN",
      institutionScope: "CAMPUS_MAIN",
    },
    {
      email: "superadmin@guardian.local",
      name: "GUARDIAN Platform Super Admin",
      role: "SUPER_ADMIN",
      institutionScope: "GLOBAL",
    },
  ];

  const pwHash = hashPassword("GuardianDemo2026!");
  const userMap: Record<string, string> = {};

  for (const u of users) {
    const upserted = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, institutionScope: u.institutionScope },
      create: {
        email: u.email,
        name: u.name,
        passwordHash: pwHash,
        role: u.role,
        institutionScope: u.institutionScope,
      },
    });
    userMap[u.email] = upserted.id;
  }

  // 2. Responder capability records (Campus main center ~ -6.200000, 106.816666)
  //    Only VERIFIED profiles may be available. Applicants accept ethics and
  //    safety protocol before entering PENDING review.
  const consentAt = new Date();

  await prisma.responderProfile.upsert({
    where: { userId: userMap["pending.responder@guardian.local"] },
    update: {
      verificationStatus: "PENDING",
      isAvailable: false,
      ethicsAcceptedAt: consentAt,
      safetyProtocolAcceptedAt: consentAt,
    },
    create: {
      userId: userMap["pending.responder@guardian.local"],
      verificationStatus: "PENDING",
      isAvailable: false,
      baseLat: -6.2002,
      baseLng: 106.8168,
      radiusKm: 5.0,
      skillsNote: "Student peer volunteer awaiting admin approval",
      appliedAt: consentAt,
      ethicsAcceptedAt: consentAt,
      safetyProtocolAcceptedAt: consentAt,
    },
  });

  await prisma.responderProfile.upsert({
    where: { userId: userMap["responder@guardian.local"] },
    update: {
      verificationStatus: "VERIFIED",
      isAvailable: true,
      verifiedById: userMap["admin@guardian.local"],
      verifiedAt: new Date(),
      ethicsAcceptedAt: consentAt,
      safetyProtocolAcceptedAt: consentAt,
    },
    create: {
      userId: userMap["responder@guardian.local"],
      verificationStatus: "VERIFIED",
      verifiedById: userMap["admin@guardian.local"],
      verifiedAt: new Date(),
      isAvailable: true,
      baseLat: -6.2005,
      baseLng: 106.8170,
      radiusKm: 5.0,
      skillsNote: "Campus safety escort & peer de-escalation trained",
      appliedAt: consentAt,
      ethicsAcceptedAt: consentAt,
      safetyProtocolAcceptedAt: consentAt,
    },
  });

  await prisma.responderProfile.upsert({
    where: { userId: userMap["responder2@guardian.local"] },
    update: {
      verificationStatus: "VERIFIED",
      isAvailable: true,
      verifiedById: userMap["admin@guardian.local"],
      verifiedAt: new Date(),
      ethicsAcceptedAt: consentAt,
      safetyProtocolAcceptedAt: consentAt,
    },
    create: {
      userId: userMap["responder2@guardian.local"],
      verificationStatus: "VERIFIED",
      verifiedById: userMap["admin@guardian.local"],
      verifiedAt: new Date(),
      isAvailable: true,
      baseLat: -6.2020,
      baseLng: 106.8190,
      radiusKm: 5.0,
      skillsNote: "Library wing volunteer coordinator",
      appliedAt: consentAt,
      ethicsAcceptedAt: consentAt,
      safetyProtocolAcceptedAt: consentAt,
    },
  });

  // 3. Synthetic de-identified demonstration reports for Case Management, Pattern Analyzer, & Insights
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const syntheticReports = [
    {
      trackingCode: "GRD-2026-1001",
      category: "CYBERBULLYING",
      classificationType: "REPEATED_BULLYING",
      description:
        "Synthetic demo report: Repeated mocking comments and altered screenshots shared inside an unofficial cohort chat group during late evening project sprints.",
      approxTime: "Evening 20:30 WIB (last 3 days)",
      approxLocation: "Online LMS / Cohort messaging channel",
      areaCluster: "Online Class / LMS Forum",
      isOngoing: true,
      needsImmediateHelp: false,
      caseStatus: "IN_REVIEW",
      createdAt: new Date(now - 2 * day),
    },
    {
      trackingCode: "GRD-2026-1002",
      category: "CYBERBULLYING",
      classificationType: "REPEATED_BULLYING",
      description:
        "Synthetic demo report: Coordinated mocking screenshots and exclusionary remarks inside online cohort chat channels after group presentations.",
      approxTime: "Evening 21:15 WIB",
      approxLocation: "Cohort online discussion thread",
      areaCluster: "Online Class / LMS Forum",
      isOngoing: true,
      needsImmediateHelp: false,
      caseStatus: "TRIAGED",
      createdAt: new Date(now - 3 * day),
    },
    {
      trackingCode: "GRD-2026-1003",
      category: "SOCIAL_EXCLUSION",
      classificationType: "REPEATED_BULLYING",
      description:
        "Synthetic demo report: Repeated removal of a student from shared lab bench bookings and group roster near the engineering lab hallway.",
      approxTime: "Afternoon 15:00 WIB",
      approxLocation: "Engineering Building Floor 3 Corridor",
      areaCluster: "Engineering & Lab Wing",
      isOngoing: true,
      needsImmediateHelp: false,
      caseStatus: "SUBMITTED",
      createdAt: new Date(now - 4 * day),
    },
    {
      trackingCode: "GRD-2026-1004",
      category: "VERBAL",
      classificationType: "IMMEDIATE_THREAT",
      description:
        "Synthetic demo report: Loud verbal intimidation and blocking exit path near west transit gate after evening extracurricular session.",
      approxTime: "Evening 19:45 WIB",
      approxLocation: "West Bus Shelter Corridor",
      areaCluster: "Student Transit Corridor",
      isOngoing: false,
      needsImmediateHelp: false,
      caseStatus: "FOLLOW_UP_RECORDED",
      createdAt: new Date(now - 5 * day),
    },
    {
      trackingCode: "GRD-2026-1005",
      category: "PSYCHOLOGICAL",
      classificationType: "CONFLICT",
      description:
        "Synthetic demo report: Tense interpersonal disagreement over lab equipment scheduling—staff triage suggests mediation rather than repeated bullying.",
      approxTime: "Morning 10:15 WIB",
      approxLocation: "Study Commons Table B",
      areaCluster: "Library & Study Commons",
      isOngoing: false,
      needsImmediateHelp: false,
      caseStatus: "CLOSED",
      createdAt: new Date(now - 9 * day),
    },
    {
      trackingCode: "GRD-2026-1006",
      category: "SEXUAL_HARASSMENT",
      classificationType: "HARASSMENT",
      description:
        "Synthetic demo report: Unwanted repeated remarks near dormitory stairwell; routed confidentially to authorized case handler.",
      approxTime: "Evening 22:00 WIB",
      approxLocation: "North Dormitory Entrance",
      areaCluster: "Dormitory & Housing Block",
      isOngoing: true,
      needsImmediateHelp: false,
      caseStatus: "IN_REVIEW",
      createdAt: new Date(now - 10 * day),
    },
  ];

  for (const r of syntheticReports) {
    const existing = await prisma.incidentReport.findUnique({
      where: { trackingCode: r.trackingCode },
    });
    if (!existing) {
      const created = await prisma.incidentReport.create({
        data: {
          ...r,
          reporterId: userMap["user@guardian.local"],
          assignedHandlerId: userMap["handler@guardian.local"],
          institutionScope: "CAMPUS_MAIN",
          isSyntheticDemo: true,
          evidenceNote: "Synthetic sample for demonstration purposes",
        },
      });
      await prisma.caseNote.create({
        data: {
          reportId: created.id,
          authorId: userMap["handler@guardian.local"],
          noteType: "ASSIGNMENT",
          content: "Synthetic demo record seeded for Case Handler review workflow.",
        },
      });
    }
  }

  // 4. Seed one resolved historical SOS record (with ended location sharing & nulled coordinates) for Insights demo
  const existingAudit = await prisma.auditLog.count();
  if (existingAudit === 0) {
    await prisma.auditLog.create({
      data: {
        actorId: userMap["admin@guardian.local"],
        action: "SEED_INITIALIZED",
        resourceType: "System",
        resourceId: "guardian-seed",
        outcome: "SUCCESS",
        metadataJson: JSON.stringify({ note: "Demo accounts and synthetic datasets seeded" }),
      },
    });
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
