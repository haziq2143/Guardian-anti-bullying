import fs from "fs/promises";
import path from "path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  getResponderSearchRadiusKm,
} from "@/lib/sos-service";
import { analyzeIncidentPatterns } from "@/lib/pattern-analyzer";
import { isSameOriginMutation, getRateLimitClientKey } from "@/lib/security";
import { hashPassword } from "@/lib/auth";
import { extractYouTubeVideoId } from "@/lib/youtube";
import { DICTIONARIES, formatTemplate } from "@/lib/i18n";

// Auth handlers
import { POST as registerPost } from "@/app/api/auth/register/route";
import { POST as loginPost } from "@/app/api/auth/login/route";
import { POST as logoutPost } from "@/app/api/auth/logout/route";
import { GET as meGet } from "@/app/api/auth/me/route";

// SOS handlers
import { GET as sosGet, POST as sosCreatePost } from "@/app/api/sos/route";
import { GET as sosDetailGet } from "@/app/api/sos/[id]/route";
import { POST as sosRespondPost } from "@/app/api/sos/[id]/respond/route";
import { POST as sosTransitionPost } from "@/app/api/sos/[id]/transition/route";
import { POST as sosAbusePost } from "@/app/api/sos/[id]/abuse/route";
import { PATCH as sosLocationPatch } from "@/app/api/sos/[id]/location/route";
import { POST as sosCommunityAckPost } from "@/app/api/sos/[id]/community-ack/route";
import { GET as sosNearbyGet } from "@/app/api/sos/nearby/route";
import {
  GET as sosCheckInGet,
  POST as sosCheckInPost,
  PATCH as sosCheckInPatch,
} from "@/app/api/sos/check-in/route";
import { GET as sosStreamGet } from "@/app/api/sos/stream/route";
import {
  GET as userSafetyGet,
  PATCH as userSafetyPatch,
} from "@/app/api/user/safety/route";
import {
  GET as trustedContactsGet,
  POST as trustedContactsPost,
  DELETE as trustedContactsDelete,
} from "@/app/api/user/trusted-contacts/route";

// Responder & Admin handlers
import { GET as responderAlertsGet } from "@/app/api/responder/alerts/route";
import {
  PATCH as responderProfilePatch,
} from "@/app/api/responder/profile/route";
import { POST as responderApplyPost } from "@/app/api/responder/apply/route";
import { GET as adminRespondersGet } from "@/app/api/admin/responders/route";
import { POST as adminVerifyPost } from "@/app/api/admin/responders/[userId]/verify/route";
import { GET as adminAuditGet } from "@/app/api/admin/audit/route";

// Reports, Cases, Patterns, Insights handlers
import { GET as reportsGet, POST as reportsPost } from "@/app/api/reports/route";
import { POST as anonymousFollowUpPost } from "@/app/api/reports/follow-up/route";
import {
  GET as educationResourcesGet,
  PATCH as educationResourcesPatch,
  POST as educationResourcesPost,
} from "@/app/api/education/resources/route";
import { POST as expertApplicationPost } from "@/app/api/community/expert/route";
import {
  GET as expertApplicationsGet,
  PATCH as expertApplicationReviewPatch,
} from "@/app/api/admin/education/contributors/route";
import { GET as reportByIdGet } from "@/app/api/reports/[id]/route";
import { GET as reportEvidenceGet } from "@/app/api/reports/[id]/evidence/route";
import { GET as casesGet } from "@/app/api/cases/route";
import { PATCH as casePatch } from "@/app/api/cases/[id]/route";
import { GET as patternsGet } from "@/app/api/patterns/route";
import { GET as insightsGet } from "@/app/api/insights/route";
import {
  GET as prefsGet,
  PATCH as prefsPatch,
} from "@/app/api/user/preferences/route";
import {
  DELETE as recoveryEntriesDelete,
  GET as recoveryEntriesGet,
  POST as recoveryEntriesPost,
} from "@/app/api/recovery/entries/route";
import { PUT as saveSafetyReview } from "@/app/api/cases/[id]/safety-review/route";
import { GET as safeZonesGet, POST as safeZonesPost } from "@/app/api/safe-zones/route";
import { GET as adminSafeZonesGet } from "@/app/api/admin/safe-zones/route";
import { PATCH as adminSafeZonePatch } from "@/app/api/admin/safe-zones/[id]/route";
import {
  GET as volunteerApplicationGet,
  POST as volunteerApplicationPost,
} from "@/app/api/community/volunteer/route";
import {
  GET as adminVolunteersGet,
  PATCH as adminVolunteerPatch,
} from "@/app/api/admin/volunteers/route";
import {
  GET as adminCommunityActivitiesGet,
  POST as adminCommunityActivitiesPost,
} from "@/app/api/admin/community/activities/route";
import { PATCH as adminCommunityActivityPatch } from "@/app/api/admin/community/activities/[id]/route";
import { PATCH as adminCommunityParticipantPatch } from "@/app/api/admin/community/participants/[id]/route";
import { GET as communityActivitiesGet } from "@/app/api/community/activities/route";
import { POST as communityActivityRegistrationPost } from "@/app/api/community/activities/[id]/registration/route";
import { GET as communitiesGet } from "@/app/api/communities/route";
import { POST as communityMembershipPost } from "@/app/api/communities/[id]/membership/route";
import { POST as communityProposalPost } from "@/app/api/community-proposals/route";
import { POST as communityProposalEndorsementPost } from "@/app/api/community-proposals/[id]/endorsement/route";
import { PATCH as reviewCommunityProposal } from "@/app/api/admin/community/proposals/route";
import { PATCH as appointCommunityLeader } from "@/app/api/admin/community/proposals/[id]/leader/route";
import { PATCH as profilePatch } from "@/app/api/user/profile/route";
import { PATCH as adminAbuseReviewPatch } from "@/app/api/admin/abuse/[id]/route";
import {
  GET as adminCommunityDetailGet,
  PATCH as adminCommunityGovernancePatch,
} from "@/app/api/admin/communities/[id]/route";
import {
  GET as caseHandlerApplyGet,
  POST as caseHandlerApplyPost,
} from "@/app/api/community/case-handler/route";
import {
  GET as adminCaseHandlersGet,
  PATCH as adminCaseHandlersPatch,
} from "@/app/api/admin/case-handlers/route";
import { GET as adminCaseHandlerCvGet } from "@/app/api/admin/case-handlers/[id]/cv/route";

const DEMO_PASSWORD = "GuardianDemo2026!";
const TEST_RUN_TAG = Date.now().toString(36);

const createdUserEmails: string[] = [];
const createdSosIds: string[] = [];
const createdReportIds: string[] = [];
const createdSafeZoneIds: string[] = [];
const createdCommunityActivityIds: string[] = [];
const createdCommunityProposalIds: string[] = [];
const createdCommunityIds: string[] = [];
const createdEvidencePaths: string[] = [];
const createdLearningResourceIds: string[] = [];

function extractCookieHeader(res: Response): string {
  const setCookie = res.headers.get("set-cookie");
  if (!setCookie) throw new Error("Expected Set-Cookie header from auth route");
  return setCookie.split(";")[0];
}

function jsonReq(
  url: string,
  method: string,
  body?: unknown,
  cookie?: string
) {
  return new Request(url, {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

async function loginCookie(
  email: string,
  password = DEMO_PASSWORD
): Promise<string> {
  const res = await loginPost(
    jsonReq("http://localhost/api/auth/login", "POST", { email, password })
  );
  expect(res.status).toBe(200);
  return extractCookieHeader(res);
}

async function registerMember(
  label: string,
  name: string
): Promise<{
  cookie: string;
  userId: string;
  email: string;
  json: { user: { id: string; role: string; capabilities: string[] } };
}> {
  const email = `${label}.${TEST_RUN_TAG}@guardian.local`;
  createdUserEmails.push(email);
  const res = await registerPost(
    jsonReq("http://localhost/api/auth/register", "POST", {
      email,
      password: "StrongPassword2026!",
      name,
    })
  );
  expect(res.status).toBe(201);
  const json = (await res.json()) as {
    user: { id: string; role: string; capabilities: string[] };
  };
  return {
    cookie: extractCookieHeader(res),
    userId: json.user.id,
    email,
    json,
  };
}

async function createDirectUser(
  label: string,
  role: "MEMBER" | "COMMUNITY_LEADER",
  institutionScope: string
): Promise<{ email: string; userId: string }> {
  const email = `${label}.${TEST_RUN_TAG}@guardian.local`;
  createdUserEmails.push(email);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: hashPassword(DEMO_PASSWORD),
      name: `${label} user`,
      role,
      institutionScope,
    },
  });
  return { email, userId: user.id };
}

async function cancelSession(cookie: string, sosId: string) {
  await sosTransitionPost(
    jsonReq(
      `http://localhost/api/sos/${sosId}/transition`,
      "POST",
      { nextStatus: "CANCELLED", reason: "Test cleanup" },
      cookie
    ),
    { params: Promise.resolve({ id: sosId }) }
  );
}

async function readSseSnapshot(cookie: string): Promise<{
  ownSessions: { id: string; latitude: number | null }[];
  responderAlerts: {
    id: string;
    latitude: number | null;
    status: string;
    myDispatchStatus: string | null;
  }[];
}> {
  const controller = new AbortController();
  const req = new Request("http://localhost/api/sos/stream", {
    headers: { cookie },
    signal: controller.signal,
  });
  const res = await sosStreamGet(req);
  expect(res.status).toBe(200);
  const reader = res.body!.getReader();
  const { value } = await reader.read();
  controller.abort();
  await reader.cancel().catch(() => {});
  const text = new TextDecoder().decode(value);
  const dataLine = text
    .split("\n")
    .find((line) => line.startsWith("data: "));
  expect(dataLine).toBeTruthy();
  return JSON.parse(dataLine!.slice("data: ".length));
}

async function resetDemoCapabilities() {
  const responder = await prisma.user.findUniqueOrThrow({
    where: { email: "responder@guardian.local" },
  });
  const responder2 = await prisma.user.findUniqueOrThrow({
    where: { email: "responder2@guardian.local" },
  });
  const pending = await prisma.user.findUniqueOrThrow({
    where: { email: "pending.responder@guardian.local" },
  });

  await prisma.user.update({
    where: { email: "user@guardian.local" },
    data: { role: "MEMBER", institutionScope: "GENERAL_COMMUNITY" },
  });

  await prisma.responderProfile.update({
    where: { userId: responder.id },
    data: {
      verificationStatus: "VERIFIED",
      isAvailable: true,
      baseLat: -6.2005,
      baseLng: 106.817,
      radiusKm: 5,
    },
  });
  await prisma.responderProfile.update({
    where: { userId: responder2.id },
    data: {
      verificationStatus: "VERIFIED",
      isAvailable: true,
      baseLat: -6.202,
      baseLng: 106.819,
      radiusKm: 5,
    },
  });
  await prisma.responderProfile.update({
    where: { userId: pending.id },
    data: { verificationStatus: "PENDING", isAvailable: false },
  });
  await prisma.user.update({
    where: { id: responder2.id },
    data: { institutionScope: "GENERAL_COMMUNITY" },
  });
}

beforeAll(async () => {
  process.env.RESPONDER_SEARCH_RADIUS_KM = "10";
  await prisma.rateLimitBucket.deleteMany({});
  await prisma.sosSession.updateMany({
    where: {
      status: {
        in: [
          "CREATED",
          "DISPATCHING",
          "RESPONDER_NOTIFIED",
          "ACCEPTED",
          "ASSISTANCE_IN_PROGRESS",
          "UNANSWERED",
          "ESCALATED",
        ],
      },
    },
    data: {
      status: "CANCELLED",
      locationSharingEndedAt: new Date(),
      endedReason: "Test cleanup",
    },
  });
  await prisma.user.update({
    where: { email: "admin@guardian.local" },
    data: { role: "COMMUNITY_LEADER", institutionScope: "CAMPUS_MAIN" },
  });
  await prisma.user.update({
    where: { email: "handler@guardian.local" },
    data: { role: "CASE_HANDLER", institutionScope: "CAMPUS_MAIN" },
  });
  await prisma.user.update({
    where: { email: "superadmin@guardian.local" },
    data: { role: "SUPER_ADMIN", institutionScope: "GLOBAL" },
  });
  await resetDemoCapabilities();
});

beforeEach(async () => {
  // Isolate rate-limit windows and never let an active alert leak across tests.
  await prisma.rateLimitBucket.deleteMany({});
  await prisma.sosSession.updateMany({
    where: {
      status: {
        in: [
          "CREATED",
          "DISPATCHING",
          "RESPONDER_NOTIFIED",
          "ACCEPTED",
          "ASSISTANCE_IN_PROGRESS",
          "UNANSWERED",
          "ESCALATED",
        ],
      },
    },
    data: {
      status: "CANCELLED",
      locationSharingEndedAt: new Date(),
      endedReason: "Test isolation",
    },
  });
});

afterAll(async () => {
  await resetDemoCapabilities();
  if (createdSosIds.length > 0) {
    await prisma.sosSession.deleteMany({ where: { id: { in: createdSosIds } } });
  }
  if (createdReportIds.length > 0) {
    await prisma.incidentReport.deleteMany({
      where: { id: { in: createdReportIds } },
    });
  }
  if (createdSafeZoneIds.length > 0) {
    await prisma.safeZoneLocation.deleteMany({
      where: { id: { in: createdSafeZoneIds } },
    });
  }
  if (createdCommunityActivityIds.length > 0) {
    await prisma.preventionActivity.deleteMany({
      where: { id: { in: createdCommunityActivityIds } },
    });
  }
  if (createdCommunityProposalIds.length > 0) {
    await prisma.communityProposal.deleteMany({
      where: { id: { in: createdCommunityProposalIds } },
    });
  }
  if (createdCommunityIds.length > 0) {
    await prisma.community.deleteMany({
      where: { id: { in: createdCommunityIds } },
    });
  }
  if (createdLearningResourceIds.length > 0) {
    await prisma.learningResource.deleteMany({
      where: { id: { in: createdLearningResourceIds } },
    });
  }
  if (createdUserEmails.length > 0) {
    await prisma.user.deleteMany({
      where: { email: { in: createdUserEmails } },
    });
  }
  for (const p of createdEvidencePaths) {
    await fs.unlink(p).catch(() => {});
  }
  await prisma.rateLimitBucket.deleteMany({});
  await prisma.$disconnect();
});

describe("GUARDIAN unified membership, responder capability & geo dispatch", () => {
  it("1. Registers one member identity and enforces member vs staff RBAC", async () => {
    const member = await registerMember("member.rbac", "Unified Member");
    expect(member.json.user.role).toBe("MEMBER");
    expect(member.json.user.capabilities).toEqual(
      expect.arrayContaining([
        "SEND_SOS_NOW",
        "SEND_HELP_ALERT",
        "SUBMIT_REPORT",
        "APPLY_AS_RESPONDER",
      ])
    );
    expect(member.json.user.capabilities).not.toContain("VERIFIED_RESPONDER");

    const me = await meGet(
      jsonReq("http://localhost/api/auth/me", "GET", undefined, member.cookie)
    );
    const meJson = (await me.json()) as {
      user: {
        role: string;
        institutionScope: string;
        responderVerificationStatus: string | null;
      } | null;
    };
    expect(meJson.user?.role).toBe("MEMBER");
    expect(meJson.user?.institutionScope).toBe("GENERAL_COMMUNITY");
    expect(meJson.user?.responderVerificationStatus).toBeNull();

    // A member has no responder/alerts/staff capability even if they guess URLs.
    for (const res of [
      await responderAlertsGet(
        jsonReq("http://localhost/api/responder/alerts", "GET", undefined, member.cookie)
      ),
      await casesGet(
        jsonReq("http://localhost/api/cases", "GET", undefined, member.cookie)
      ),
      await patternsGet(
        jsonReq("http://localhost/api/patterns", "GET", undefined, member.cookie)
      ),
      await adminRespondersGet(
        jsonReq("http://localhost/api/admin/responders", "GET", undefined, member.cookie)
      ),
      await adminAuditGet(
        jsonReq("http://localhost/api/admin/audit", "GET", undefined, member.cookie)
      ),
    ]) {
      expect(res.status).toBe(403);
    }

    // Logout revokes the database session immediately.
    const outRes = await logoutPost(
      jsonReq("http://localhost/api/auth/logout", "POST", undefined, member.cookie)
    );
    expect(outRes.status).toBe(200);
    const afterLogout = await meGet(
      jsonReq("http://localhost/api/auth/me", "GET", undefined, member.cookie)
    );
    expect(((await afterLogout.json()) as { user: unknown }).user).toBeNull();
  });

  it("2. Member can send SOS and file a confidential report; no coords means no notifications", async () => {
    const userCookie = await loginCookie("user@guardian.local");

    const sosRes = await sosCreatePost(
      jsonReq(
        "http://localhost/api/sos",
        "POST",
        {
          alertType: "HELP_ALERT",
          gpsFallbackMode: "MANUAL_APPROX",
          latitude: null,
          longitude: null,
          locationLabel: "Library lobby, no GPS consent",
        },
        userCookie
      )
    );
    expect(sosRes.status).toBe(201);
    const sosJson = (await sosRes.json()) as {
      session: { id: string; status: string; dispatchedCount: number };
    };
    createdSosIds.push(sosJson.session.id);
    expect(sosJson.session.status).toBe("UNANSWERED");
    expect(sosJson.session.dispatchedCount).toBe(0);
    expect(
      await prisma.sosDispatch.count({
        where: { sosSessionId: sosJson.session.id },
      })
    ).toBe(0);

    const reportRes = await reportsPost(
      jsonReq(
        "http://localhost/api/reports",
        "POST",
        {
          category: "CYBERBULLYING",
          classificationType: "REPEATED_BULLYING",
          description:
            "Repeated targeted insults in the cohort LMS forum across several weeks.",
          approxTime: "Evening 20:00",
          approxLocation: "Online LMS thread",
          areaCluster: "Online Class / LMS Forum",
          confidentialityMode: "CONFIDENTIAL_MINIMAL",
          acknowledgedPrivacyDisclosure: true,
        },
        userCookie
      )
    );
    expect(reportRes.status).toBe(201);
    const reportJson = (await reportRes.json()) as {
      report: { id: string; trackingCode: string };
    };
    createdReportIds.push(reportJson.report.id);

    const dbReport = await prisma.incidentReport.findUniqueOrThrow({
      where: { id: reportJson.report.id },
    });
    expect(dbReport.reporterId).not.toBe("");
    expect(dbReport.institutionScope).toBe("GENERAL_COMMUNITY");
    expect(dbReport.isSyntheticDemo).toBe(false);

    const myReports = await reportsGet(
      jsonReq("http://localhost/api/reports", "GET", undefined, userCookie)
    );
    expect(myReports.status).toBe(200);
    const myReportsJson = (await myReports.json()) as {
      reports: { id: string }[];
    };
    expect(myReportsJson.reports.some((r) => r.id === reportJson.report.id)).toBe(
      true
    );

    await cancelSession(userCookie, sosJson.session.id);
  });

  it("3. Responder capability application is PENDING, rejects unverified coordinates, and only updates capability on approval", async () => {
    const applicant = await registerMember("applicant.flow", "Applicant Member");
    const applicantCookie = applicant.cookie;

    // A plain member cannot open the responder alert stream.
    const beforeApply = await responderAlertsGet(
      jsonReq(
        "http://localhost/api/responder/alerts",
        "GET",
        undefined,
        applicantCookie
      )
    );
    expect(beforeApply.status).toBe(403);

    // Ethics + safety consent is mandatory.
    const noConsent = await responderApplyPost(
      jsonReq(
        "http://localhost/api/responder/apply",
        "POST",
        {
          ethicsAccepted: false,
          safetyProtocolAccepted: true,
          baseLat: -6.2001,
          baseLng: 106.8169,
          radiusKm: 5,
        },
        applicantCookie
      )
    );
    expect(noConsent.status).toBe(400);

    const applied = await responderApplyPost(
      jsonReq(
        "http://localhost/api/responder/apply",
        "POST",
        {
          ethicsAccepted: true,
          safetyProtocolAccepted: true,
          baseLat: -6.2001,
          baseLng: 106.8169,
          radiusKm: 5,
          skillsNote: "Peer de-escalation volunteer",
        },
        applicantCookie
      )
    );
    expect(applied.status).toBe(201);
    const appliedJson = (await applied.json()) as {
      profile: {
        verificationStatus: string;
        isAvailable: boolean;
        appliedAt: string;
        ethicsAcceptedAt: string;
        safetyProtocolAcceptedAt: string;
      };
    };
    expect(appliedJson.profile.verificationStatus).toBe("PENDING");
    expect(appliedJson.profile.isAvailable).toBe(false);
    expect(appliedJson.profile.appliedAt).toBeTruthy();
    expect(appliedJson.profile.ethicsAcceptedAt).toBeTruthy();
    expect(appliedJson.profile.safetyProtocolAcceptedAt).toBeTruthy();

    // The base identity is untouched: still MEMBER.
    const dbApplicant = await prisma.user.findUniqueOrThrow({
      where: { id: applicant.userId },
      include: { responderProfile: true },
    });
    expect(dbApplicant.role).toBe("MEMBER");
    expect(dbApplicant.responderProfile?.verificationStatus).toBe("PENDING");

    // PENDING applicants are not dispatched and cannot read coordinates.
    const userCookie = await loginCookie("user@guardian.local");
    const sosRes = await sosCreatePost(
      jsonReq(
        "http://localhost/api/sos",
        "POST",
        {
          alertType: "SOS_NOW",
          gpsFallbackMode: "GPS",
          latitude: -6.2001,
          longitude: 106.8169,
          locationLabel: "Quad near applicant",
        },
        userCookie
      )
    );
    expect(sosRes.status).toBe(201);
    const sosJson = (await sosRes.json()) as { session: { id: string } };
    createdSosIds.push(sosJson.session.id);

    expect(
      await prisma.sosDispatch.count({
        where: {
          sosSessionId: sosJson.session.id,
          responderUserId: applicant.userId,
        },
      })
    ).toBe(0);

    const pendingView = await sosDetailGet(
      jsonReq(
        `http://localhost/api/sos/${sosJson.session.id}`,
        "GET",
        undefined,
        applicantCookie
      ),
      { params: Promise.resolve({ id: sosJson.session.id }) }
    );
    expect(pendingView.status).toBe(403);
    const pendingAlerts = await responderAlertsGet(
      jsonReq(
        "http://localhost/api/responder/alerts",
        "GET",
        undefined,
        applicantCookie
      )
    );
    expect(pendingAlerts.status).toBe(403);

    // Administrator approval only promotes the capability record.
    const adminCookie = await loginCookie("superadmin@guardian.local");
    const approve = await adminVerifyPost(
      jsonReq(
        `http://localhost/api/admin/responders/${applicant.userId}/verify`,
        "POST",
        { decision: "VERIFIED" },
        adminCookie
      ),
      { params: Promise.resolve({ userId: applicant.userId }) }
    );
    expect(approve.status).toBe(200);
    const approveJson = (await approve.json()) as {
      user: { role: string };
      profile: { verificationStatus: string; isAvailable: boolean };
    };
    expect(approveJson.user.role).toBe("MEMBER");
    expect(approveJson.profile.verificationStatus).toBe("VERIFIED");
    expect(approveJson.profile.isAvailable).toBe(true);

    const afterApproveAlerts = await responderAlertsGet(
      jsonReq(
        "http://localhost/api/responder/alerts",
        "GET",
        undefined,
        applicantCookie
      )
    );
    expect(afterApproveAlerts.status).toBe(200);

    // Rejection reverts availability but never the base member role.
    const reject = await adminVerifyPost(
      jsonReq(
        `http://localhost/api/admin/responders/${applicant.userId}/verify`,
        "POST",
        { decision: "REJECTED", rejectionReason: "Protocol review required" },
        adminCookie
      ),
      { params: Promise.resolve({ userId: applicant.userId }) }
    );
    expect(reject.status).toBe(200);
    const rejectJson = (await reject.json()) as {
      user: { role: string };
      profile: { verificationStatus: string; isAvailable: boolean };
    };
    expect(rejectJson.user.role).toBe("MEMBER");
    expect(rejectJson.profile.verificationStatus).toBe("REJECTED");
    expect(rejectJson.profile.isAvailable).toBe(false);

    const rejectedAlerts = await responderAlertsGet(
      jsonReq(
        "http://localhost/api/responder/alerts",
        "GET",
        undefined,
        applicantCookie
      )
    );
    expect(rejectedAlerts.status).toBe(403);

    // Reapply returns to PENDING.
    const reapply = await responderApplyPost(
      jsonReq(
        "http://localhost/api/responder/apply",
        "POST",
        {
          ethicsAccepted: true,
          safetyProtocolAccepted: true,
          baseLat: -6.2001,
          baseLng: 106.8169,
          radiusKm: 5,
        },
        applicantCookie
      )
    );
    expect(reapply.status).toBe(201);
    expect(
      ((await reapply.json()) as { profile: { verificationStatus: string } })
        .profile.verificationStatus
    ).toBe("PENDING");

    await cancelSession(userCookie, sosJson.session.id);
  });

  it("4. Verified geo discovery sorts by distance, ignores institution scope, and honors radius", async () => {
    const userCookie = await loginCookie("user@guardian.local");
    const responder = await prisma.user.findUniqueOrThrow({
      where: { email: "responder@guardian.local" },
    });
    const responder2 = await prisma.user.findUniqueOrThrow({
      where: { email: "responder2@guardian.local" },
    });

    // Responder 2 belongs to a different organization scope. Geo discovery must
    // still include them because dispatch is distance-based, not institution-based.
    await prisma.user.update({
      where: { id: responder2.id },
      data: { institutionScope: "OTHER_INSTITUTION" },
    });

    const sosRes = await sosCreatePost(
      jsonReq(
        "http://localhost/api/sos",
        "POST",
        {
          alertType: "SOS_NOW",
          gpsFallbackMode: "GPS",
          latitude: -6.2005,
          longitude: 106.817,
          locationAccuracy: 15,
          locationLabel: "Engineering plaza",
        },
        userCookie
      )
    );
    expect(sosRes.status).toBe(201);
    const sosJson = (await sosRes.json()) as {
      session: { id: string; status: string; dispatchedCount: number };
    };
    createdSosIds.push(sosJson.session.id);
    expect(sosJson.session.status).toBe("RESPONDER_NOTIFIED");
    expect(sosJson.session.dispatchedCount).toBe(2);

    const dispatches = await prisma.sosDispatch.findMany({
      where: { sosSessionId: sosJson.session.id },
      orderBy: { approxDistanceMeters: "asc" },
    });
    expect(dispatches.map((d) => d.responderUserId)).toEqual(
      expect.arrayContaining([responder.id, responder2.id])
    );
    expect(dispatches[0].approxDistanceMeters).toBeLessThanOrEqual(
      dispatches[1].approxDistanceMeters
    );
    expect(dispatches[0].responderUserId).toBe(responder.id);

    // Notified responders see distance context but not exact victim coordinates.
    const responderCookie = await loginCookie("responder@guardian.local");
    const preAccept = await sosDetailGet(
      jsonReq(
        `http://localhost/api/sos/${sosJson.session.id}`,
        "GET",
        undefined,
        responderCookie
      ),
      { params: Promise.resolve({ id: sosJson.session.id }) }
    );
    expect(preAccept.status).toBe(200);
    const preAcceptJson = (await preAccept.json()) as {
      session: {
        latitude: number | null;
        longitude: number | null;
        approxDistanceText: string | null;
        dispatchOutcome: string;
      };
    };
    expect(preAcceptJson.session.latitude).toBeNull();
    expect(preAcceptJson.session.longitude).toBeNull();
    expect(preAcceptJson.session.approxDistanceText).toBeTruthy();
    expect(preAcceptJson.session.dispatchOutcome).toBe("DISPATCHED");

    await cancelSession(userCookie, sosJson.session.id);

    // Move responder 2 far outside the platform radius: only responder 1 matches.
    await prisma.responderProfile.update({
      where: { userId: responder2.id },
      data: { baseLat: -6.5, baseLng: 107.2 },
    });

    const nearRes = await sosCreatePost(
      jsonReq(
        "http://localhost/api/sos",
        "POST",
        {
          alertType: "HELP_ALERT",
          gpsFallbackMode: "GPS",
          latitude: -6.2005,
          longitude: 106.817,
        },
        userCookie
      )
    );
    expect(nearRes.status).toBe(201);
    const nearJson = (await nearRes.json()) as { session: { id: string } };
    createdSosIds.push(nearJson.session.id);
    const nearDispatches = await prisma.sosDispatch.findMany({
      where: { sosSessionId: nearJson.session.id },
    });
    expect(nearDispatches.map((d) => d.responderUserId)).toEqual([responder.id]);

    // Configurable radius helper is bounded and defensive.
    const originalRadius = process.env.RESPONDER_SEARCH_RADIUS_KM;
    process.env.RESPONDER_SEARCH_RADIUS_KM = "75";
    expect(getResponderSearchRadiusKm()).toBe(50);
    process.env.RESPONDER_SEARCH_RADIUS_KM = "not-a-number";
    expect(getResponderSearchRadiusKm()).toBe(10);
    if (originalRadius === undefined) delete process.env.RESPONDER_SEARCH_RADIUS_KM;
    else process.env.RESPONDER_SEARCH_RADIUS_KM = originalRadius;

    await cancelSession(userCookie, nearJson.session.id);
    await prisma.responderProfile.update({
      where: { userId: responder2.id },
      data: { baseLat: -6.202, baseLng: 106.819 },
    });
    await prisma.user.update({
      where: { id: responder2.id },
      data: { institutionScope: "GENERAL_COMMUNITY" },
    });
  });

  it("5. Responders can decline requests and can still send their own SOS", async () => {
    const userCookie = await loginCookie("user@guardian.local");
    const resp1Cookie = await loginCookie("responder@guardian.local");
    const resp2Cookie = await loginCookie("responder2@guardian.local");
    const responder = await prisma.user.findUniqueOrThrow({
      where: { email: "responder@guardian.local" },
    });
    const responder2 = await prisma.user.findUniqueOrThrow({
      where: { email: "responder2@guardian.local" },
    });

    const sosRes = await sosCreatePost(
      jsonReq(
        "http://localhost/api/sos",
        "POST",
        {
          alertType: "SOS_NOW",
          gpsFallbackMode: "GPS",
          latitude: -6.2005,
          longitude: 106.817,
          locationLabel: "Library exit",
        },
        userCookie
      )
    );
    expect(sosRes.status).toBe(201);
    const sosJson = (await sosRes.json()) as { session: { id: string } };
    createdSosIds.push(sosJson.session.id);

    // Declining does not end the alert while another responder is still notified.
    const decline = await sosRespondPost(
      jsonReq(
        `http://localhost/api/sos/${sosJson.session.id}/respond`,
        "POST",
        { decision: "DECLINED" },
        resp2Cookie
      ),
      { params: Promise.resolve({ id: sosJson.session.id }) }
    );
    expect(decline.status).toBe(200);
    const declinedDispatch = await prisma.sosDispatch.findUniqueOrThrow({
      where: {
        sosSessionId_responderUserId: {
          sosSessionId: sosJson.session.id,
          responderUserId: responder2.id,
        },
      },
    });
    expect(declinedDispatch.status).toBe("DECLINED");
    const afterDecline = await prisma.sosSession.findUniqueOrThrow({
      where: { id: sosJson.session.id },
    });
    expect(afterDecline.status).toBe("RESPONDER_NOTIFIED");

    // Another responder still accepts and resolves safely.
    const accept = await sosRespondPost(
      jsonReq(
        `http://localhost/api/sos/${sosJson.session.id}/respond`,
        "POST",
        { decision: "ACCEPTED" },
        resp1Cookie
      ),
      { params: Promise.resolve({ id: sosJson.session.id }) }
    );
    expect(accept.status).toBe(200);
    const resolved = await sosTransitionPost(
      jsonReq(
        `http://localhost/api/sos/${sosJson.session.id}/transition`,
        "POST",
        { nextStatus: "RESOLVED", reason: "Escorted to security desk" },
        userCookie
      ),
      { params: Promise.resolve({ id: sosJson.session.id }) }
    );
    expect(resolved.status).toBe(200);
    const resolvedJson = (await resolved.json()) as {
      session: { status: string; locationSharingActive: boolean };
    };
    expect(resolvedJson.session.status).toBe("RESOLVED");
    expect(resolvedJson.session.locationSharingActive).toBe(false);

    // A verified responder is still a member and may request help themselves.
    const selfRes = await sosCreatePost(
      jsonReq(
        "http://localhost/api/sos",
        "POST",
        {
          alertType: "HELP_ALERT",
          gpsFallbackMode: "GPS",
          latitude: -6.2005,
          longitude: 106.817,
          locationLabel: "Responder needs help",
        },
        resp1Cookie
      )
    );
    expect(selfRes.status).toBe(201);
    const selfJson = (await selfRes.json()) as { session: { id: string } };
    createdSosIds.push(selfJson.session.id);
    expect(
      await prisma.sosDispatch.count({
        where: {
          sosSessionId: selfJson.session.id,
          responderUserId: responder.id,
        },
      })
    ).toBe(0);
    const selfDispatches = await prisma.sosDispatch.findMany({
      where: { sosSessionId: selfJson.session.id },
    });
    expect(selfDispatches.map((d) => d.responderUserId)).toContain(responder2.id);

    await cancelSession(resp1Cookie, selfJson.session.id);
  });

  it("6. Off-duty responders receive no new alerts and availability changes are audited", async () => {
    const resp2Cookie = await loginCookie("responder2@guardian.local");
    const responder2 = await prisma.user.findUniqueOrThrow({
      where: { email: "responder2@guardian.local" },
    });

    const offDuty = await responderProfilePatch(
      jsonReq(
        "http://localhost/api/responder/profile",
        "PATCH",
        {
          isAvailable: false,
          baseLat: -6.202,
          baseLng: 106.819,
          radiusKm: 5,
          skillsNote: "Off duty for test",
        },
        resp2Cookie
      )
    );
    expect(offDuty.status).toBe(200);
    const offDutyJson = (await offDuty.json()) as {
      profile: { isAvailable: boolean };
    };
    expect(offDutyJson.profile.isAvailable).toBe(false);

    const userCookie = await loginCookie("user@guardian.local");
    const sosRes = await sosCreatePost(
      jsonReq(
        "http://localhost/api/sos",
        "POST",
        {
          alertType: "SOS_NOW",
          gpsFallbackMode: "GPS",
          latitude: -6.2005,
          longitude: 106.817,
        },
        userCookie
      )
    );
    expect(sosRes.status).toBe(201);
    const sosJson = (await sosRes.json()) as { session: { id: string } };
    createdSosIds.push(sosJson.session.id);

    // Off-duty responder is not dispatched and sees no matching alert.
    expect(
      await prisma.sosDispatch.count({
        where: {
          sosSessionId: sosJson.session.id,
          responderUserId: responder2.id,
        },
      })
    ).toBe(0);
    const offDutyAlerts = await responderAlertsGet(
      jsonReq(
        "http://localhost/api/responder/alerts",
        "GET",
        undefined,
        resp2Cookie
      )
    );
    expect(offDutyAlerts.status).toBe(200);
    const offDutyAlertsJson = (await offDutyAlerts.json()) as {
      alerts: { sos: { id: string } }[];
    };
    expect(
      offDutyAlertsJson.alerts.some((a) => a.sos.id === sosJson.session.id)
    ).toBe(false);

    const auditCount = await prisma.auditLog.count({
      where: {
        actorId: responder2.id,
        action: "RESPONDER_AVAILABILITY_CHANGED",
        outcome: "SUCCESS",
      },
    });
    expect(auditCount).toBeGreaterThan(0);

    // Restore duty.
    const onDuty = await responderProfilePatch(
      jsonReq(
        "http://localhost/api/responder/profile",
        "PATCH",
        {
          isAvailable: true,
          baseLat: -6.202,
          baseLng: 106.819,
          radiusKm: 5,
          skillsNote: "Back on duty",
        },
        resp2Cookie
      )
    );
    expect(onDuty.status).toBe(200);

    await cancelSession(userCookie, sosJson.session.id);
  });

  it("7. Staff scope separates organization cases while super admin sees all", async () => {
    const userCookie = await loginCookie("user@guardian.local");
    const handlerCookie = await loginCookie("handler@guardian.local");
    const adminCookie = await loginCookie("admin@guardian.local");
    const superCookie = await loginCookie("superadmin@guardian.local");

    const other = await createDirectUser(
      "other.org.member",
      "MEMBER",
      "OTHER_INSTITUTION"
    );
    const otherCookie = await loginCookie(other.email);

    // General community report: all staff may review it.
    const generalReport = await reportsPost(
      jsonReq(
        "http://localhost/api/reports",
        "POST",
        {
          category: "VERBAL",
          classificationType: "REPEATED_BULLYING",
          description:
            "Repeated verbal intimidation near the public transit corridor over two weeks.",
          approxTime: "Afternoon",
          approxLocation: "Transit corridor",
          areaCluster: "Student Transit Corridor",
          confidentialityMode: "CONFIDENTIAL_IDENTIFIED",
          acknowledgedPrivacyDisclosure: true,
        },
        userCookie
      )
    );
    const generalJson = (await generalReport.json()) as {
      report: { id: string };
    };
    createdReportIds.push(generalJson.report.id);

    const handlerGeneral = await reportByIdGet(
      jsonReq(
        `http://localhost/api/reports/${generalJson.report.id}`,
        "GET",
        undefined,
        handlerCookie
      ),
      { params: Promise.resolve({ id: generalJson.report.id }) }
    );
    expect(handlerGeneral.status).toBe(200);

    // Other-organization report: CAMPUS_MAIN staff are denied, super admin is not.
    const otherReport = await reportsPost(
      jsonReq(
        "http://localhost/api/reports",
        "POST",
        {
          category: "SOCIAL_EXCLUSION",
          classificationType: "REPEATED_BULLYING",
          description:
            "Repeated exclusion from shared project rosters inside another organization.",
          approxTime: "Morning",
          approxLocation: "Other organization building",
          areaCluster: "General Community Area",
          confidentialityMode: "CONFIDENTIAL_IDENTIFIED",
          acknowledgedPrivacyDisclosure: true,
        },
        otherCookie
      )
    );
    const otherJson = (await otherReport.json()) as {
      report: { id: string };
    };
    createdReportIds.push(otherJson.report.id);
    const dbOther = await prisma.incidentReport.findUniqueOrThrow({
      where: { id: otherJson.report.id },
    });
    expect(dbOther.institutionScope).toBe("OTHER_INSTITUTION");

    for (const cookie of [handlerCookie, adminCookie]) {
      const denied = await reportByIdGet(
        jsonReq(
          `http://localhost/api/reports/${otherJson.report.id}`,
          "GET",
          undefined,
          cookie
        ),
        { params: Promise.resolve({ id: otherJson.report.id }) }
      );
      expect(denied.status).toBe(403);
    }
    const superRead = await reportByIdGet(
      jsonReq(
        `http://localhost/api/reports/${otherJson.report.id}`,
        "GET",
        undefined,
        superCookie
      ),
      { params: Promise.resolve({ id: otherJson.report.id }) }
    );
    expect(superRead.status).toBe(200);

    // Cross-organization SOS: CAMPUS_MAIN admin denied, super admin allowed.
    const otherSos = await sosCreatePost(
      jsonReq(
        "http://localhost/api/sos",
        "POST",
        {
          alertType: "HELP_ALERT",
          gpsFallbackMode: "GPS",
          latitude: -6.2001,
          longitude: 106.8169,
          locationLabel: "Other org lobby",
        },
        otherCookie
      )
    );
    const otherSosJson = (await otherSos.json()) as { session: { id: string } };
    createdSosIds.push(otherSosJson.session.id);

    const crossAdmin = await sosDetailGet(
      jsonReq(
        `http://localhost/api/sos/${otherSosJson.session.id}`,
        "GET",
        undefined,
        adminCookie
      ),
      { params: Promise.resolve({ id: otherSosJson.session.id }) }
    );
    expect(crossAdmin.status).toBe(403);
    const superSos = await sosDetailGet(
      jsonReq(
        `http://localhost/api/sos/${otherSosJson.session.id}`,
        "GET",
        undefined,
        superCookie
      ),
      { params: Promise.resolve({ id: otherSosJson.session.id }) }
    );
    expect(superSos.status).toBe(200);

    // IDOR: an unrelated member cannot read the general report.
    const outsider = await registerMember("outsider.report", "Outsider Member");
    const outsiderRead = await reportByIdGet(
      jsonReq(
        `http://localhost/api/reports/${generalJson.report.id}`,
        "GET",
        undefined,
        outsider.cookie
      ),
      { params: Promise.resolve({ id: generalJson.report.id }) }
    );
    expect(outsiderRead.status).toBe(403);

    await cancelSession(otherCookie, otherSosJson.session.id);
  });

  it("8. Evidence stays outside public paths; confidentiality, case notes, patterns & insights hold", async () => {
    const userCookie = await loginCookie("user@guardian.local");
    const handlerCookie = await loginCookie("handler@guardian.local");
    const outsider = await registerMember("evidence.outsider", "Evidence Outsider");

    const pngBytes = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const jpegBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const pdfBytes = Buffer.from("%PDF-1.4 demo chronology");
    const basePayload = {
      category: "CYBERBULLYING",
      classificationType: "REPEATED_BULLYING",
      description:
        "Repeated targeted insults in cohort LMS forum after lab evaluations.",
      approxTime: "Evening 20:00",
      approxLocation: "Online LMS Thread",
      areaCluster: "Online Class / LMS Forum",
      confidentialityMode: "CONFIDENTIAL_MINIMAL",
      isOngoing: true,
      acknowledgedPrivacyDisclosure: true,
    };

    const form = new FormData();
    form.append("payload", JSON.stringify(basePayload));
    form.append(
      "evidence",
      new File([pngBytes], "chat_proof.png", { type: "image/png" })
    );
    form.append(
      "evidence",
      new File([jpegBytes], "chat_proof_2.jpg", { type: "image/jpeg" })
    );
    form.append(
      "evidence",
      new File([pdfBytes], "chronology.pdf", { type: "application/pdf" })
    );

    const upload = await reportsPost(
      new Request("http://localhost/api/reports", {
        method: "POST",
        headers: { cookie: userCookie },
        body: form,
      })
    );
    expect(upload.status).toBe(201);
    const uploadJson = (await upload.json()) as {
      report: { id: string; hasEvidenceFile: boolean };
    };
    const reportId = uploadJson.report.id;
    createdReportIds.push(reportId);
    expect(uploadJson.report.hasEvidenceFile).toBe(true);

    const dbRep = await prisma.incidentReport.findUniqueOrThrow({
      where: { id: reportId },
      include: { evidence: true },
    });
    expect(dbRep.evidence).toHaveLength(3);
    expect(dbRep.evidence.map((e) => e.kind)).toEqual([
      "IMAGE",
      "IMAGE",
      "DOCUMENT",
    ]);
    for (const item of dbRep.evidence) {
      const storedPath = path.resolve(
        process.cwd(),
        "storage",
        "evidence",
        item.storedName
      );
      createdEvidencePaths.push(storedPath);
      expect(storedPath).not.toContain(path.join("public", ""));
      expect(item.sha256).toMatch(/^[a-f0-9]{64}$/);
    }
    const storedFirst = await fs.stat(
      path.resolve(process.cwd(), "storage", "evidence", dbRep.evidence[0].storedName)
    );
    expect(storedFirst.size).toBe(pngBytes.length);

    // More than the maximum number of evidence files is rejected.
    const tooMany = new FormData();
    tooMany.append("payload", JSON.stringify(basePayload));
    for (let i = 0; i < 6; i += 1) {
      tooMany.append(
        "evidence",
        new File([pngBytes], `shot-${i}.png`, { type: "image/png" })
      );
    }
    const tooManyUpload = await reportsPost(
      new Request("http://localhost/api/reports", {
        method: "POST",
        headers: { cookie: userCookie },
        body: tooMany,
      })
    );
    expect(tooManyUpload.status).toBe(400);

    // A requested evidenceId must belong to the same report.
    const otherUserEvidence = await prisma.reportEvidence.findFirstOrThrow({
      where: { reportId: { not: reportId } },
    });
    const crossEvidence = await reportEvidenceGet(
      jsonReq(
        `http://localhost/api/reports/${reportId}/evidence?evidenceId=${otherUserEvidence.id}`,
        "GET",
        undefined,
        userCookie
      ),
      { params: Promise.resolve({ id: reportId }) }
    );
    expect(crossEvidence.status).toBe(404);

    // Unsupported file type rejected.
    const badForm = new FormData();
    badForm.append(
      "payload",
      JSON.stringify({
        category: "CYBERBULLYING",
        classificationType: "REPEATED_BULLYING",
        description: "Repeated demeaning posts inside group folder across weeks.",
        approxTime: "Wednesday evening",
        approxLocation: "Class group chat",
        areaCluster: "Online Class / LMS Forum",
        confidentialityMode: "CONFIDENTIAL_MINIMAL",
        acknowledgedPrivacyDisclosure: true,
      })
    );
    badForm.append(
      "evidence",
      new File([Buffer.from("MZ-fake")], "malware.exe", {
        type: "application/x-msdownload",
      })
    );
    const badUpload = await reportsPost(
      new Request("http://localhost/api/reports", {
        method: "POST",
        headers: { cookie: userCookie },
        body: badForm,
      })
    );
    expect(badUpload.status).toBe(400);

    // Outsider cannot access report or evidence.
    const outsiderRead = await reportByIdGet(
      jsonReq(
        `http://localhost/api/reports/${reportId}`,
        "GET",
        undefined,
        outsider.cookie
      ),
      { params: Promise.resolve({ id: reportId }) }
    );
    expect(outsiderRead.status).toBe(403);
    const outsiderEvidence = await reportEvidenceGet(
      jsonReq(
        `http://localhost/api/reports/${reportId}/evidence`,
        "GET",
        undefined,
        outsider.cookie
      ),
      { params: Promise.resolve({ id: reportId }) }
    );
    expect(outsiderEvidence.status).toBe(403);

    // Case handler sees minimized reporter and can add internal + follow-up notes.
    const queue = await casesGet(
      jsonReq("http://localhost/api/cases", "GET", undefined, handlerCookie)
    );
    expect(queue.status).toBe(200);
    const queueJson = (await queue.json()) as {
      cases: { id: string; reporter: { id: string }; isSyntheticDemo: boolean }[];
    };
    expect(queueJson.cases.find((c) => c.id === reportId)?.reporter.id).toBe(
      "REDACTED"
    );

    // Insights staff scope must mirror the case queue, not a narrower slice.
    const handlerInsights = await insightsGet(
      jsonReq("http://localhost/api/insights", "GET", undefined, handlerCookie)
    );
    expect(handlerInsights.status).toBe(200);
    const handlerInsightsJson = (await handlerInsights.json()) as {
      detailedAccess: boolean;
      totals: { reportsCount: number | null };
    };
    expect(handlerInsightsJson.detailedAccess).toBe(true);
    expect(handlerInsightsJson.totals.reportsCount).toBe(
      queueJson.cases.filter((c) => !c.isSyntheticDemo).length
    );

    const internalNote = await casePatch(
      jsonReq(
        `http://localhost/api/cases/${reportId}`,
        "PATCH",
        {
          caseStatus: "IN_REVIEW",
          noteType: "INTERNAL_NOTE",
          noteContent: "Staff-only coordinate cross-check complete.",
        },
        handlerCookie
      ),
      { params: Promise.resolve({ id: reportId }) }
    );
    expect(internalNote.status).toBe(200);

    const followUp = await casePatch(
      jsonReq(
        `http://localhost/api/cases/${reportId}`,
        "PATCH",
        {
          caseStatus: "FOLLOW_UP_RECORDED",
          noteType: "FOLLOW_UP",
          noteContent: "Advisor scheduled a confidential check-in.",
        },
        handlerCookie
      ),
      { params: Promise.resolve({ id: reportId }) }
    );
    expect(followUp.status).toBe(200);

    const reporterView = await reportsGet(
      jsonReq("http://localhost/api/reports", "GET", undefined, userCookie)
    );
    const reporterJson = (await reporterView.json()) as {
      reports: { id: string; notes: { noteType: string }[] }[];
    };
    const mine = reporterJson.reports.find((r) => r.id === reportId);
    expect(mine?.notes.some((n) => n.noteType === "INTERNAL_NOTE")).toBe(false);
    expect(mine?.notes.some((n) => n.noteType === "FOLLOW_UP")).toBe(true);

    // Pattern analyzer is explainable and non-judicial.
    const patterns = await patternsGet(
      jsonReq("http://localhost/api/patterns", "GET", undefined, handlerCookie)
    );
    expect(patterns.status).toBe(200);
    const patternsJson = (await patterns.json()) as {
      patterns: { disclaimer: string; similarityClusters: unknown[] };
    };
    expect(patternsJson.patterns.disclaimer.toLowerCase()).toContain(
      "do not prove wrongdoing, assign guilt"
    );
    const direct = analyzeIncidentPatterns([
      {
        id: "1",
        category: "CYBERBULLYING",
        classificationType: "REPEATED_BULLYING",
        areaCluster: "Online Class / LMS Forum",
        approxTime: "Evening 20:00",
        description: "Repeated targeted insults in cohort forum",
        createdAt: new Date(),
      },
      {
        id: "2",
        category: "CYBERBULLYING",
        classificationType: "REPEATED_BULLYING",
        areaCluster: "Online Class / LMS Forum",
        approxTime: "Evening 21:00",
        description: "Targeted cohort forum harassment continued tonight",
        createdAt: new Date(),
      },
    ]);
    expect(direct.similarityClusters.length).toBeGreaterThanOrEqual(1);

    const publicInsights = await insightsGet(
      jsonReq("http://localhost/api/insights", "GET")
    );
    expect(publicInsights.status).toBe(200);
    const publicJson = (await publicInsights.json()) as {
      detailedAccess: boolean;
      minimumAggregateSize: number;
      totals: { reportsCount: number | null };
      recurringCategories: { count: number }[];
    };
    expect(publicJson.detailedAccess).toBe(false);
    expect(publicJson.totals.reportsCount).toBeNull();
    expect(
      publicJson.recurringCategories.every(
        (category) => category.count >= publicJson.minimumAggregateSize
      )
    ).toBe(true);

    const superAdminCookie = await loginCookie("superadmin@guardian.local");
    const insights = await insightsGet(
      jsonReq("http://localhost/api/insights", "GET", undefined, superAdminCookie)
    );
    expect(insights.status).toBe(200);
    const insightsJson = (await insights.json()) as {
      disclosure: string;
      detailedAccess: boolean;
      totals: { syntheticDemoCount: number | null };
    };
    expect(insightsJson.detailedAccess).toBe(true);
    expect(insightsJson.totals.syntheticDemoCount).toBeGreaterThanOrEqual(6);
  });

  it("9. Rate limits, CSRF, malformed JSON, and audit outcomes are enforced", async () => {
    const limited = await registerMember("ratelimit.user", "Rate Limit Member");

    for (let i = 0; i < 5; i++) {
      const created = await sosCreatePost(
        jsonReq(
          "http://localhost/api/sos",
          "POST",
          {
            alertType: "HELP_ALERT",
            gpsFallbackMode: "MANUAL_APPROX",
            locationLabel: `Rate limit ${i}`,
          },
          limited.cookie
        )
      );
      expect(created.status).toBe(201);
      const createdJson = (await created.json()) as { session: { id: string } };
      createdSosIds.push(createdJson.session.id);
      await cancelSession(limited.cookie, createdJson.session.id);
    }

    const sixth = await sosCreatePost(
      jsonReq(
        "http://localhost/api/sos",
        "POST",
        {
          alertType: "HELP_ALERT",
          gpsFallbackMode: "MANUAL_APPROX",
          locationLabel: "Rate limit exceeded",
        },
        limited.cookie
      )
    );
    expect(sixth.status).toBe(429);

    // CSRF Origin / Fetch-Site checks.
    expect(
      isSameOriginMutation(
        new Request("http://localhost:3000/api/sos", {
          method: "POST",
          headers: { host: "localhost:3000", origin: "https://evil.example" },
        })
      )
    ).toBe(false);
    expect(
      isSameOriginMutation(
        new Request("http://localhost:3000/api/sos", {
          method: "POST",
          headers: { host: "localhost:3000", "sec-fetch-site": "cross-site" },
        })
      )
    ).toBe(false);
    expect(
      isSameOriginMutation(
        new Request("http://localhost:3000/api/sos", {
          method: "POST",
          headers: { host: "localhost:3000", origin: "http://localhost:3000" },
        })
      )
    ).toBe(true);

    // X-Forwarded-For spoofing cannot change the rate-limit key without opt-in.
    const k1 = getRateLimitClientKey(
      new Request("http://localhost/api/auth/register", {
        headers: { "x-forwarded-for": "1.1.1.1", "user-agent": "UA-A" },
      })
    );
    const k2 = getRateLimitClientKey(
      new Request("http://localhost/api/auth/register", {
        headers: { "x-forwarded-for": "9.9.9.9", "user-agent": "UA-A" },
      })
    );
    expect(k1).toBe(k2);

    // X-Real-IP is equally spoofable and must not rotate the direct-client key.
    const k3 = getRateLimitClientKey(
      new Request("http://localhost/api/auth/register", {
        headers: { "x-real-ip": "1.1.1.1", "user-agent": "UA-A" },
      })
    );
    expect(k1).toBe(k3);

    // Malformed JSON is a clean 400, not a 500.
    const userCookie = await loginCookie("user@guardian.local");
    const sosRes = await sosCreatePost(
      jsonReq(
        "http://localhost/api/sos",
        "POST",
        {
          alertType: "HELP_ALERT",
          gpsFallbackMode: "GPS",
          latitude: -6.2005,
          longitude: 106.817,
        },
        userCookie
      )
    );
    const sosJson = (await sosRes.json()) as { session: { id: string } };
    createdSosIds.push(sosJson.session.id);
    const malformed = await sosAbusePost(
      new Request(`http://localhost/api/sos/${sosJson.session.id}/abuse`, {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: userCookie },
        body: "{bad-json",
      }),
      { params: Promise.resolve({ id: sosJson.session.id }) }
    );
    expect(malformed.status).toBe(400);

    // Audit access is reserved for Super Admin.
    const communityLeaderCookie = await loginCookie("admin@guardian.local");
    const deniedAudit = await adminAuditGet(
      jsonReq("http://localhost/api/admin/audit", "GET", undefined, communityLeaderCookie)
    );
    expect(deniedAudit.status).toBe(403);
    const adminCookie = await loginCookie("superadmin@guardian.local");
    const audit = await adminAuditGet(
      jsonReq("http://localhost/api/admin/audit", "GET", undefined, adminCookie)
    );
    expect(audit.status).toBe(200);
    const auditJson = (await audit.json()) as {
      logs: { outcome: string }[];
    };
    expect(auditJson.logs.some((l) => l.outcome === "SUCCESS")).toBe(true);
    expect(auditJson.logs.some((l) => l.outcome === "DENIED")).toBe(true);
    expect(auditJson.logs.some((l) => l.outcome === "RATE_LIMITED")).toBe(true);

    await cancelSession(userCookie, sosJson.session.id);
  });

  it("10. SSE snapshots gate responder alerts by verified capability and hide coordinates", async () => {
    const userCookie = await loginCookie("user@guardian.local");
    const responderCookie = await loginCookie("responder@guardian.local");
    const pendingCookie = await loginCookie("pending.responder@guardian.local");

    const sosRes = await sosCreatePost(
      jsonReq(
        "http://localhost/api/sos",
        "POST",
        {
          alertType: "SOS_NOW",
          gpsFallbackMode: "GPS",
          latitude: -6.2005,
          longitude: 106.817,
          locationLabel: "Nearby campus courtyard",
        },
        userCookie
      )
    );
    expect(sosRes.status).toBe(201);
    const sosJson = (await sosRes.json()) as { session: { id: string } };
    createdSosIds.push(sosJson.session.id);

    // Member stream contains own session but no responder alert queue.
    const memberSnapshot = await readSseSnapshot(userCookie);
    expect(memberSnapshot.ownSessions.map((s) => s.id)).toContain(
      sosJson.session.id
    );
    expect(memberSnapshot.responderAlerts).toHaveLength(0);

    // Verified responder receives the alert but no exact coordinates pre-accept.
    const responderSnapshot = await readSseSnapshot(responderCookie);
    const responderAlert = responderSnapshot.responderAlerts.find(
      (a) => a.id === sosJson.session.id
    );
    expect(responderAlert).toBeTruthy();
    expect(responderAlert?.latitude).toBeNull();
    expect(responderAlert?.myDispatchStatus).toBe("NOTIFIED");

    // PENDING applicant receives no responder alerts.
    const pendingSnapshot = await readSseSnapshot(pendingCookie);
    expect(pendingSnapshot.responderAlerts).toHaveLength(0);

    await cancelSession(userCookie, sosJson.session.id);
  });

  it("11. Preferences persist securely across sessions", async () => {
    const unauthGet = await prefsGet(
      jsonReq("http://localhost/api/user/preferences", "GET")
    );
    expect(unauthGet.status).toBe(401);

    const prefEmail = `pref.user.${TEST_RUN_TAG}@guardian.local`;
    createdUserEmails.push(prefEmail);
    const reg = await registerPost(
      jsonReq("http://localhost/api/auth/register", "POST", {
        email: prefEmail,
        password: "StrongPassword2026!",
        name: "Preference Tester",
        preferredLanguage: "en",
      })
    );
    expect(reg.status).toBe(201);
    const cookie = extractCookieHeader(reg);

    const badLang = await prefsPatch(
      jsonReq(
        "http://localhost/api/user/preferences",
        "PATCH",
        { preferredLanguage: "fr" },
        cookie
      )
    );
    expect(badLang.status).toBe(400);

    const save = await prefsPatch(
      jsonReq(
        "http://localhost/api/user/preferences",
        "PATCH",
        {
          preferredLanguage: "id",
          reducedMotion: true,
          soundAlertsEnabled: false,
          browserNotificationsEnabled: true,
        },
        cookie
      )
    );
    expect(save.status).toBe(200);

    await logoutPost(
      jsonReq("http://localhost/api/auth/logout", "POST", undefined, cookie)
    );
    const freshCookie = await loginCookie(prefEmail, "StrongPassword2026!");
    const me = await meGet(
      jsonReq("http://localhost/api/auth/me", "GET", undefined, freshCookie)
    );
    const meJson = (await me.json()) as {
      user: {
        preferredLanguage: string;
        reducedMotion: boolean;
        soundAlertsEnabled: boolean;
        browserNotificationsEnabled: boolean;
      };
    };
    expect(meJson.user.preferredLanguage).toBe("id");
    expect(meJson.user.reducedMotion).toBe(true);
    expect(meJson.user.soundAlertsEnabled).toBe(false);
    expect(meJson.user.browserNotificationsEnabled).toBe(true);
  });

  it("12. Recovery entries remain private to their owner and can be deleted", async () => {
    const owner = await registerMember("recovery.owner", "Recovery Owner");
    const other = await registerMember("recovery.other", "Other Member");
    const createRes = await recoveryEntriesPost(
      jsonReq(
        "http://localhost/api/recovery/entries",
        "POST",
        { mood: "HARD", journal: "A private reflection for today." },
        owner.cookie
      )
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      entry: { id: string; journal: string };
    };
    expect(created.entry.journal).toBe("A private reflection for today.");

    const otherRes = await recoveryEntriesGet(
      jsonReq(
        "http://localhost/api/recovery/entries",
        "GET",
        undefined,
        other.cookie
      )
    );
    expect(otherRes.status).toBe(200);
    expect(((await otherRes.json()) as { entries: unknown[] }).entries).toHaveLength(0);

    const deniedDelete = await recoveryEntriesDelete(
      jsonReq(
        "http://localhost/api/recovery/entries",
        "DELETE",
        { id: created.entry.id },
        other.cookie
      )
    );
    expect(deniedDelete.status).toBe(404);

    const ownerDelete = await recoveryEntriesDelete(
      jsonReq(
        "http://localhost/api/recovery/entries",
        "DELETE",
        { id: created.entry.id },
        owner.cookie
      )
    );
    expect(ownerDelete.status).toBe(200);
  });

  it("13. Third-party reports require scoped human safety review before contact approval", async () => {
    const reporter = await registerMember("witness.reporter", "Witness Reporter");
    const handlerCookie = await loginCookie("handler@guardian.local");
    const reportRes = await reportsPost(
      jsonReq(
        "http://localhost/api/reports",
        "POST",
        {
          category: "VERBAL",
          classificationType: "UNCLASSIFIED",
          reporterRelationship: "WITNESS",
          description:
            "I witnessed repeated verbal intimidation near the public study area.",
          approxTime: "Afternoons this week",
          approxLocation: "Shared study area",
          areaCluster: "General Community Area",
          confidentialityMode: "CONFIDENTIAL_IDENTIFIED",
          acknowledgedPrivacyDisclosure: true,
        },
        reporter.cookie
      )
    );
    expect(reportRes.status).toBe(201);
    const reportJson = (await reportRes.json()) as {
      report: { id: string };
    };
    createdReportIds.push(reportJson.report.id);

    const invalidApproval = await saveSafetyReview(
      jsonReq(
        `http://localhost/api/cases/${reportJson.report.id}/safety-review`,
        "PUT",
        {
          decision: "SAFE_TO_CONTACT",
          riskFactors: ["UNSAFE_CHANNEL"],
          safeContactChannel: "NONE",
          safeContactWindow: "",
          rationale: "No safe channel has been established.",
          followUpPlan: "",
        },
        handlerCookie
      ),
      { params: Promise.resolve({ id: reportJson.report.id }) }
    );
    expect(invalidApproval.status).toBe(400);

    const saved = await saveSafetyReview(
      jsonReq(
        `http://localhost/api/cases/${reportJson.report.id}/safety-review`,
        "PUT",
        {
          decision: "SAFE_TO_CONTACT",
          riskFactors: [],
          safeContactChannel: "PHONE",
          safeContactWindow: "Only after 6pm",
          rationale: "The affected person confirmed this contact method is safe.",
          followUpPlan: "Ask before sharing details.",
        },
        handlerCookie
      ),
      { params: Promise.resolve({ id: reportJson.report.id }) }
    );
    expect(saved.status).toBe(200);
    const savedJson = (await saved.json()) as {
      review: { reviewerId: string; decision: string };
    };
    expect(savedJson.review.decision).toBe("SAFE_TO_CONTACT");
    expect(savedJson.review.reviewerId).toBeTruthy();

    const anonymousAttempt = await saveSafetyReview(
      jsonReq(
        `http://localhost/api/cases/${reportJson.report.id}/safety-review`,
        "PUT",
        {
          decision: "DEFER_CONTACT",
          rationale: "Follow-up is required before any contact.",
        }
      ),
      { params: Promise.resolve({ id: reportJson.report.id }) }
    );
    expect(anonymousAttempt.status).toBe(401);
  });

  it("14. EN/ID dictionaries keep structural parity, including the new membership copy", () => {
    function assertParity(a: unknown, b: unknown, keyPath = "root") {
      expect(typeof b, `Type mismatch at ${keyPath}`).toBe(typeof a);
      if (typeof a === "string") {
        expect((b as string).trim().length, `Empty ID at ${keyPath}`).toBeGreaterThan(0);
        expect(a.trim().length, `Empty EN at ${keyPath}`).toBeGreaterThan(0);
        return;
      }
      if (Array.isArray(a)) {
        const bArr = b as unknown[];
        expect(bArr.length, `Array length mismatch at ${keyPath}`).toBe(a.length);
        a.forEach((item, idx) =>
          assertParity(item, bArr[idx], `${keyPath}[${idx}]`)
        );
        return;
      }
      if (a && typeof a === "object") {
        const aKeys = Object.keys(a as Record<string, unknown>).sort();
        const bKeys = Object.keys(b as Record<string, unknown>).sort();
        expect(bKeys, `Object keys mismatch at ${keyPath}`).toEqual(aKeys);
        for (const k of aKeys) {
          assertParity(
            (a as Record<string, unknown>)[k],
            (b as Record<string, unknown>)[k],
            `${keyPath}.${k}`
          );
        }
      }
    }

    assertParity(DICTIONARIES.en, DICTIONARIES.id);
    expect(DICTIONARIES.en.enums.roles.MEMBER).toBe("GUARDIAN Member");
    expect(DICTIONARIES.id.enums.roles.MEMBER).toBe("Anggota GUARDIAN");
    expect(DICTIONARIES.en.memberDashboard.membershipValue).toBe(
      "GUARDIAN Member"
    );
    expect(DICTIONARIES.id.memberDashboard.membershipValue).toBe(
      "Anggota GUARDIAN"
    );
    expect(DICTIONARIES.en.auth.memberCapabilities.length).toBe(4);
    expect(DICTIONARIES.id.auth.memberCapabilities.length).toBe(4);
    expect(
      formatTemplate(DICTIONARIES.id.sos.acceptedBanner, { name: "Rina" })
    ).toContain("Rina");
  });

  it("14. Safe Zone listings stay hidden until an administrator verifies their source", async () => {
    const member = await registerMember("safe-zone.member", "Safe Zone Member");
    const unauthorizedQueue = await adminSafeZonesGet(
      jsonReq("http://localhost/api/admin/safe-zones", "GET", undefined, member.cookie)
    );
    expect(unauthorizedQueue.status).toBe(403);

    const unauthorizedSubmit = await safeZonesPost(
      jsonReq("http://localhost/api/safe-zones", "POST", {
        name: "Community Health Center",
        category: "HEALTHCARE",
        address: "Central District",
        sourceName: "Official directory",
        sourceUrl: "https://example.org/facilities",
      })
    );
    expect(unauthorizedSubmit.status).toBe(401);

    const submitted = await safeZonesPost(
      jsonReq(
        "http://localhost/api/safe-zones",
        "POST",
        {
          name: "Community Health Center",
          category: "HEALTHCARE",
          address: "Central District",
          sourceName: "Official directory",
          sourceUrl: "https://example.org/facilities",
        },
        member.cookie
      )
    );
    expect(submitted.status).toBe(201);
    const submittedJson = (await submitted.json()) as {
      location: { id: string; status: string };
    };
    createdSafeZoneIds.push(submittedJson.location.id);
    expect(submittedJson.location.status).toBe("PENDING");

    const publicBeforeReview = await safeZonesGet();
    const beforeJson = (await publicBeforeReview.json()) as {
      locations: { id: string }[];
    };
    expect(beforeJson.locations.some((item) => item.id === submittedJson.location.id)).toBe(false);

    const adminCookie = await loginCookie("superadmin@guardian.local");
    const approved = await adminSafeZonePatch(
      jsonReq(
        `http://localhost/api/admin/safe-zones/${submittedJson.location.id}`,
        "PATCH",
        { decision: "VERIFIED", reviewNote: "Matched to the cited official directory." },
        adminCookie
      ),
      { params: Promise.resolve({ id: submittedJson.location.id }) }
    );
    expect(approved.status).toBe(200);

    const publicAfterReview = await safeZonesGet();
    const afterJson = (await publicAfterReview.json()) as {
      locations: { id: string; lastVerifiedAt: string | null }[];
    };
    const visible = afterJson.locations.find((item) => item.id === submittedJson.location.id);
    expect(visible?.lastVerifiedAt).toBeTruthy();

    const changed = await adminSafeZonePatch(
      jsonReq(
        `http://localhost/api/admin/safe-zones/${submittedJson.location.id}`,
        "PATCH",
        { address: "Updated Central District", reviewNote: "Address needs a fresh source check." },
        adminCookie
      ),
      { params: Promise.resolve({ id: submittedJson.location.id }) }
    );
    expect(changed.status).toBe(200);
    const changedJson = (await changed.json()) as {
      location: { status: string; lastVerifiedAt: string | null };
    };
    expect(changedJson.location.status).toBe("PENDING");
    expect(changedJson.location.lastVerifiedAt).toBeNull();
  });

  it("15. Prevention volunteer approval is separate from responder permissions", async () => {
    const applicant = await registerMember("volunteer.applicant", "Volunteer Applicant");
    const deniedQueue = await adminVolunteersGet(
      jsonReq("http://localhost/api/admin/volunteers", "GET", undefined, applicant.cookie)
    );
    expect(deniedQueue.status).toBe(403);

    const submitted = await volunteerApplicationPost(
      jsonReq(
        "http://localhost/api/community/volunteer",
        "POST",
        {
          motivation: "I would like to help prepare peer education materials.",
          privacyAcknowledged: true,
        },
        applicant.cookie
      )
    );
    expect(submitted.status).toBe(201);
    const submittedJson = (await submitted.json()) as {
      application: { id: string; status: string };
    };
    expect(submittedJson.application.status).toBe("PENDING");

    const communityLeaderCookie = await loginCookie("admin@guardian.local");
    const leaderReview = await adminVolunteerPatch(
      jsonReq(
        "http://localhost/api/admin/volunteers",
        "PATCH",
        { id: submittedJson.application.id, decision: "APPROVED" },
        communityLeaderCookie
      )
    );
    expect(leaderReview.status).toBe(403);
    const adminCookie = await loginCookie("superadmin@guardian.local");
    const reviewed = await adminVolunteerPatch(
      jsonReq(
        "http://localhost/api/admin/volunteers",
        "PATCH",
        {
          id: submittedJson.application.id,
          decision: "APPROVED",
          reviewNote: "Approved for prevention education participation.",
        },
        adminCookie
      )
    );
    expect(reviewed.status).toBe(200);

    const ownStatus = await volunteerApplicationGet(
      jsonReq("http://localhost/api/community/volunteer", "GET", undefined, applicant.cookie)
    );
    const ownJson = (await ownStatus.json()) as {
      application: { status: string };
    };
    expect(ownJson.application.status).toBe("APPROVED");
    expect(applicant.json.user.role).toBe("MEMBER");
    expect(applicant.json.user.capabilities).not.toContain("VERIFIED_RESPONDER");
  });

  it("16. Community activities require approved volunteers and admin-verified attendance", async () => {
    const applicant = await registerMember("activity.volunteer", "Activity Volunteer");
    const outsider = await registerMember("activity.outsider", "Activity Outsider");
    const pendingApplication = await volunteerApplicationPost(
      jsonReq(
        "http://localhost/api/community/volunteer",
        "POST",
        {
          motivation: "I want to support community prevention education.",
          privacyAcknowledged: true,
        },
        applicant.cookie
      )
    );
    expect(pendingApplication.status).toBe(201);
    const pendingJson = (await pendingApplication.json()) as {
      application: { id: string };
    };

    const adminCookie = await loginCookie("admin@guardian.local");
    const superCookie = await loginCookie("superadmin@guardian.local");
    const forbiddenQueue = await adminCommunityActivitiesGet(
      jsonReq("http://localhost/api/admin/community/activities", "GET", undefined, applicant.cookie)
    );
    expect(forbiddenQueue.status).toBe(403);

    const startsAt = new Date(Date.now() + 24 * 60 * 60_000);
    const endsAt = new Date(startsAt.getTime() + 60 * 60_000);
    const created = await adminCommunityActivitiesPost(
      jsonReq(
        "http://localhost/api/admin/community/activities",
        "POST",
        {
          title: "Community prevention workshop",
          description: "A practical session about safe peer support and prevention.",
          format: "ONLINE",
          location: "Video meeting",
          startsAt: startsAt.toISOString(),
          endsAt: endsAt.toISOString(),
          status: "PUBLISHED",
        },
        adminCookie
      )
    );
    expect(created.status).toBe(201);
    const createdJson = (await created.json()) as { activity: { id: string } };
    createdCommunityActivityIds.push(createdJson.activity.id);
    const community = await prisma.community.findUniqueOrThrow({
      where: { leaderId: (await prisma.user.findUniqueOrThrow({ where: { email: "admin@guardian.local" } })).id },
      select: { id: true },
    });
    await prisma.communityMembership.create({
      data: { communityId: community.id, userId: applicant.userId },
    });

    const blockedRegistration = await communityActivityRegistrationPost(
      jsonReq(
        `http://localhost/api/community/activities/${createdJson.activity.id}/registration`,
        "POST",
        { action: "REGISTER" },
        applicant.cookie
      ),
      { params: Promise.resolve({ id: createdJson.activity.id }) }
    );
    expect(blockedRegistration.status).toBe(403);

    const approved = await adminVolunteerPatch(
      jsonReq(
        "http://localhost/api/admin/volunteers",
        "PATCH",
        { id: pendingJson.application.id, decision: "APPROVED" },
        superCookie
      )
    );
    expect(approved.status).toBe(200);
    const registered = await communityActivityRegistrationPost(
      jsonReq(
        `http://localhost/api/community/activities/${createdJson.activity.id}/registration`,
        "POST",
        { action: "REGISTER" },
        applicant.cookie
      ),
      { params: Promise.resolve({ id: createdJson.activity.id }) }
    );
    expect(registered.status).toBe(201);
    const registeredJson = (await registered.json()) as {
      participation: { id: string; status: string };
    };
    expect(registeredJson.participation.status).toBe("REGISTERED");
    const duplicateRegistration = await communityActivityRegistrationPost(
      jsonReq(
        `http://localhost/api/community/activities/${createdJson.activity.id}/registration`,
        "POST",
        { action: "REGISTER" },
        applicant.cookie
      ),
      { params: Promise.resolve({ id: createdJson.activity.id }) }
    );
    expect(duplicateRegistration.status).toBe(409);

    const publicListing = await communityActivitiesGet(
      jsonReq("http://localhost/api/community/activities", "GET")
    );
    const publicJson = (await publicListing.json()) as {
      activities: { id: string }[];
      myParticipations: Record<string, unknown>;
    };
    expect(publicJson.activities.map((activity) => activity.id)).toContain(createdJson.activity.id);
    expect(JSON.stringify(publicJson)).not.toContain(applicant.email);
    expect(publicJson.myParticipations).toEqual({});

    const cancelled = await communityActivityRegistrationPost(
      jsonReq(
        `http://localhost/api/community/activities/${createdJson.activity.id}/registration`,
        "POST",
        { action: "CANCEL" },
        applicant.cookie
      ),
      { params: Promise.resolve({ id: createdJson.activity.id }) }
    );
    expect(cancelled.status).toBe(200);
    const reRegistered = await communityActivityRegistrationPost(
      jsonReq(
        `http://localhost/api/community/activities/${createdJson.activity.id}/registration`,
        "POST",
        { action: "REGISTER" },
        applicant.cookie
      ),
      { params: Promise.resolve({ id: createdJson.activity.id }) }
    );
    expect(reRegistered.status).toBe(200);

    const reRegisteredJson = (await reRegistered.json()) as {
      participation: { id: string; status: string };
    };
    const earlyVerification = await adminCommunityParticipantPatch(
      jsonReq(
        `http://localhost/api/admin/community/participants/${reRegisteredJson.participation.id}`,
        "PATCH",
        { status: "VERIFIED" },
        adminCookie
      ),
      { params: Promise.resolve({ id: reRegisteredJson.participation.id }) }
    );
    expect(earlyVerification.status).toBe(409);
    const deniedVerification = await adminCommunityParticipantPatch(
      jsonReq(
        `http://localhost/api/admin/community/participants/${reRegisteredJson.participation.id}`,
        "PATCH",
        { status: "VERIFIED" },
        applicant.cookie
      ),
      { params: Promise.resolve({ id: reRegisteredJson.participation.id }) }
    );
    expect(deniedVerification.status).toBe(403);

    const pastStart = new Date(Date.now() - 2 * 60 * 60_000);
    const pastEnd = new Date(Date.now() - 60 * 60_000);
    const completed = await adminCommunityActivityPatch(
      jsonReq(
        `http://localhost/api/admin/community/activities/${createdJson.activity.id}`,
        "PATCH",
        {
          title: "Community prevention workshop",
          description: "A practical session about safe peer support and prevention.",
          format: "ONLINE",
          location: "Video meeting",
          startsAt: pastStart.toISOString(),
          endsAt: pastEnd.toISOString(),
          status: "COMPLETED",
        },
        adminCookie
      ),
      { params: Promise.resolve({ id: createdJson.activity.id }) }
    );
    expect(completed.status).toBe(200);
    const verified = await adminCommunityParticipantPatch(
      jsonReq(
        `http://localhost/api/admin/community/participants/${reRegisteredJson.participation.id}`,
        "PATCH",
        { status: "VERIFIED" },
        adminCookie
      ),
      { params: Promise.resolve({ id: reRegisteredJson.participation.id }) }
    );
    expect(verified.status).toBe(200);

    const ownHistory = await communityActivitiesGet(
      jsonReq("http://localhost/api/community/activities", "GET", undefined, applicant.cookie)
    );
    const ownHistoryJson = (await ownHistory.json()) as {
      myContributions: { activity: { title: string } }[];
    };
    expect(ownHistoryJson.myContributions).toHaveLength(1);
    expect(ownHistoryJson.myContributions[0].activity.title).toBe("Community prevention workshop");
    const outsiderHistory = await communityActivitiesGet(
      jsonReq("http://localhost/api/community/activities", "GET", undefined, outsider.cookie)
    );
    const outsiderHistoryJson = (await outsiderHistory.json()) as { myContributions: unknown[] };
    expect(outsiderHistoryJson.myContributions).toHaveLength(0);
    const adminQueue = await adminCommunityActivitiesGet(
      jsonReq("http://localhost/api/admin/community/activities", "GET", undefined, adminCookie)
    );
    expect(adminQueue.status).toBe(200);
  });

  it("20. Community proposals require five other accounts and separate leader appointment", async () => {
    const proposer = await registerMember("community.proposer", "Community Proposal Author");
    const supporters = await Promise.all(
      Array.from({ length: 5 }, (_, index) =>
        registerMember(`community.supporter.${index + 1}`, `Community Supporter ${index + 1}`)
      )
    );
    const submitted = await communityProposalPost(
      jsonReq(
        "http://localhost/api/community-proposals",
        "POST",
        {
          name: "Riverside Support Circle",
          area: "Riverside District",
          proposal:
            "Create a welcoming peer community where people affected by bullying can find safe information, trusted adults, and practical prevention activities.",
        },
        proposer.cookie
      )
    );
    expect(submitted.status).toBe(201);
    const submittedJson = (await submitted.json()) as { proposal: { id: string } };
    createdCommunityProposalIds.push(submittedJson.proposal.id);

    const ownEndorsement = await communityProposalEndorsementPost(
      jsonReq(
        `http://localhost/api/community-proposals/${submittedJson.proposal.id}/endorsement`,
        "POST",
        { action: "SUPPORT" },
        proposer.cookie
      ),
      { params: Promise.resolve({ id: submittedJson.proposal.id }) }
    );
    expect(ownEndorsement.status).toBe(403);

    const superCookie = await loginCookie("superadmin@guardian.local");
    const prematureApproval = await reviewCommunityProposal(
      jsonReq(
        "http://localhost/api/admin/community/proposals",
        "PATCH",
        {
          id: submittedJson.proposal.id,
          communityDecision: "APPROVED",
          leaderDecision: "DECLINED",
        },
        superCookie
      )
    );
    expect(prematureApproval.status).toBe(409);

    for (const supporter of supporters) {
      const endorsement = await communityProposalEndorsementPost(
        jsonReq(
          `http://localhost/api/community-proposals/${submittedJson.proposal.id}/endorsement`,
          "POST",
          { action: "SUPPORT" },
          supporter.cookie
        ),
        { params: Promise.resolve({ id: submittedJson.proposal.id }) }
      );
      expect(endorsement.status).toBe(200);
    }

    const approvals = await reviewCommunityProposal(
      jsonReq(
        "http://localhost/api/admin/community/proposals",
        "PATCH",
        {
          id: submittedJson.proposal.id,
          communityDecision: "APPROVED",
          leaderDecision: "DECLINED",
          reviewNote: "Community approved; leader appointment deferred.",
        },
        superCookie
      )
    );
    expect(approvals.status).toBe(200);
    const approvedJson = (await approvals.json()) as {
      proposal: { communityId: string; leaderDecision: string };
    };
    createdCommunityIds.push(approvedJson.proposal.communityId);
    expect(approvedJson.proposal.leaderDecision).toBe("DECLINED");

    const community = await prisma.community.findUniqueOrThrow({
      where: { id: approvedJson.proposal.communityId },
      select: { leaderId: true, scope: true },
    });
    expect(community.leaderId).toBeNull();
    expect((await prisma.user.findUniqueOrThrow({ where: { id: proposer.userId } })).role).toBe("MEMBER");
    expect(
      await prisma.communityMembership.count({
        where: { communityId: approvedJson.proposal.communityId },
      })
    ).toBe(6);

    const appointed = await appointCommunityLeader(
      jsonReq(
        `http://localhost/api/admin/community/proposals/${submittedJson.proposal.id}/leader`,
        "PATCH",
        { decision: "APPOINTED" },
        superCookie
      ),
      { params: Promise.resolve({ id: submittedJson.proposal.id }) }
    );
    expect(appointed.status).toBe(200);
    const promotedUser = await prisma.user.findUniqueOrThrow({ where: { id: proposer.userId } });
    expect(promotedUser.role).toBe("COMMUNITY_LEADER");
    expect(promotedUser.institutionScope).toBe(community.scope);

    const publicCommunities = await communitiesGet(
      jsonReq("http://localhost/api/communities", "GET")
    );
    const publicJson = (await publicCommunities.json()) as {
      communities: { id: string; memberCount: number }[];
    };
    expect(publicJson.communities.find((item) => item.id === approvedJson.proposal.communityId)?.memberCount).toBe(6);

    const joiner = await registerMember("community.joiner", "Community Joiner");
    const joined = await communityMembershipPost(
      jsonReq(
        `http://localhost/api/communities/${approvedJson.proposal.communityId}/membership`,
        "POST",
        { action: "JOIN" },
        joiner.cookie
      ),
      { params: Promise.resolve({ id: approvedJson.proposal.communityId }) }
    );
    expect(joined.status).toBe(200);
    const leaveLeader = await communityMembershipPost(
      jsonReq(
        `http://localhost/api/communities/${approvedJson.proposal.communityId}/membership`,
        "POST",
        { action: "LEAVE" },
        proposer.cookie
      ),
      { params: Promise.resolve({ id: approvedJson.proposal.communityId }) }
    );
    expect(leaveLeader.status).toBe(409);
  });

  it("17. Anonymous reporting creates no reporter identity and remains visible to scoped staff", async () => {
    const submitted = await reportsPost(
      jsonReq("http://localhost/api/reports", "POST", {
        category: "VERBAL",
        classificationType: "UNCLASSIFIED",
        reporterRelationship: "WITNESS",
        description: "I witnessed repeated intimidation in a shared public study area.",
        approxTime: "Afternoons this week",
        approxLocation: "Shared study area",
        areaCluster: "General Community Area",
        confidentialityMode: "ANONYMOUS",
        acknowledgedPrivacyDisclosure: true,
      })
    );
    expect(submitted.status).toBe(201);
    const responseJson = (await submitted.json()) as {
      report: { trackingCode: string; confidentialityMode: string; anonymousAccessCode: string };
    };
    expect(responseJson.report.confidentialityMode).toBe("ANONYMOUS");
    const stored = await prisma.incidentReport.findUniqueOrThrow({
      where: { trackingCode: responseJson.report.trackingCode },
    });
    createdReportIds.push(stored.id);
    expect(stored.reporterId).toBeNull();
    expect(stored.institutionScope).toBe("GENERAL_COMMUNITY");
    expect(stored.anonymousAccessHash).toBeTruthy();
    expect(stored.anonymousAccessHash).not.toBe(responseJson.report.anonymousAccessCode);

    const followUp = await anonymousFollowUpPost(
      jsonReq("http://localhost/api/reports/follow-up", "POST", {
        trackingCode: responseJson.report.trackingCode,
        accessCode: responseJson.report.anonymousAccessCode,
      })
    );
    expect(followUp.status).toBe(200);

    const handlerCookie = await loginCookie("handler@guardian.local");
    const queue = await casesGet(
      jsonReq("http://localhost/api/cases", "GET", undefined, handlerCookie)
    );
    const queueJson = (await queue.json()) as {
      cases: { id: string; reporter: unknown }[];
    };
    expect(queueJson.cases.find((item) => item.id === stored.id)?.reporter).toBeNull();
  });

  it("18. Members can update their own display name without changing account privileges", async () => {
    const member = await registerMember("profile.owner", "Profile Owner");
    const unauthorized = await profilePatch(
      jsonReq("http://localhost/api/user/profile", "PATCH", { name: "New Display Name" })
    );
    expect(unauthorized.status).toBe(401);

    const updated = await profilePatch(
      jsonReq(
        "http://localhost/api/user/profile",
        "PATCH",
        { name: "Updated Display Name" },
        member.cookie
      )
    );
    expect(updated.status).toBe(200);
    const updatedJson = (await updated.json()) as {
      user: { id: string; name: string };
    };
    expect(updatedJson.user.id).toBe(member.userId);
    expect(updatedJson.user.name).toBe("Updated Display Name");
    expect(member.json.user.role).toBe("MEMBER");
  });

  it("19. Education articles require review; verified contributors can approve and videos require verified access", async () => {
    const author = await registerMember("learning.author", "Learning Author");
    const reviewer = await registerMember("learning.reviewer", "Learning Reviewer");
    const reviewerUser = await prisma.user.findUniqueOrThrow({ where: { id: reviewer.userId } });
    await prisma.preventionVolunteerApplication.create({
      data: {
        userId: reviewerUser.id,
        motivation: "Approved volunteer for education content review testing.",
        status: "APPROVED",
      },
    });

    const article = await educationResourcesPost(
      jsonReq("http://localhost/api/education/resources", "POST", {
        title: "How to seek support safely",
        summary: "A practical guide to documenting repeated bullying and asking trusted staff for help.",
        content: "When bullying repeats, write down dates and what happened. Keep evidence private and unedited. Talk with a trusted adult or authorized staff member. If you are in immediate danger, move to a staffed place and call local emergency services. Do not confront anyone alone or post accusations publicly.",
        category: "experiencing",
        language: "en",
        type: "ARTICLE",
      }, author.cookie)
    );
    expect(article.status).toBe(201);
    const articleJson = (await article.json()) as { resource: { id: string; status: string } };
    createdLearningResourceIds.push(articleJson.resource.id);
    expect(articleJson.resource.status).toBe("PENDING");

    const deniedVideo = await educationResourcesPost(
      jsonReq("http://localhost/api/education/resources", "POST", {
        title: "Bullying prevention video",
        summary: "Video explaining safe and respectful prevention practices for young people.",
        category: "experiencing",
        language: "en",
        type: "VIDEO",
        youtubeUrl: "https://youtu.be/dQw4w9WgXcQ",
      }, author.cookie)
    );
    expect(deniedVideo.status).toBe(403);

    const video = await educationResourcesPost(
      jsonReq("http://localhost/api/education/resources", "POST", {
        title: "Video: bullying prevention",
        summary: "A video explaining safe and respectful prevention practices for young people.",
        category: "experiencing",
        language: "en",
        type: "VIDEO",
        youtubeUrl: "https://youtu.be/dQw4w9WgXcQ",
      }, reviewer.cookie)
    );
    expect(video.status).toBe(201);
    const videoJson = (await video.json()) as { resource: { id: string } };
    createdLearningResourceIds.push(videoJson.resource.id);
    expect(extractYouTubeVideoId("https://www.youtube.com/shorts/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(extractYouTubeVideoId("https://youtube.com.attacker.invalid/embed/dQw4w9WgXcQ")).toBeNull();

    const ownReview = await educationResourcesPatch(
      jsonReq("http://localhost/api/education/resources", "PATCH", {
        id: videoJson.resource.id,
        decision: "PUBLISHED",
      }, reviewer.cookie)
    );
    expect(ownReview.status).toBe(403);

    const selfReview = await educationResourcesPatch(
      jsonReq("http://localhost/api/education/resources", "PATCH", {
        id: articleJson.resource.id,
        decision: "PUBLISHED",
      }, author.cookie)
    );
    expect(selfReview.status).toBe(403);

    const publish = await educationResourcesPatch(
      jsonReq("http://localhost/api/education/resources", "PATCH", {
        id: articleJson.resource.id,
        decision: "PUBLISHED",
      }, reviewer.cookie)
    );
    expect(publish.status).toBe(200);
    const publicFeed = await educationResourcesGet(
      new Request("http://localhost/api/education/resources?category=experiencing&language=en")
    );
    const publicJson = (await publicFeed.json()) as { published: { id: string }[] };
    expect(publicJson.published.some((item) => item.id === articleJson.resource.id)).toBe(true);

    const expert = await registerMember("education.expert", "Education Expert Applicant");
    expect((await expertApplicationsGet(
      jsonReq("http://localhost/api/admin/education/contributors", "GET", undefined, expert.cookie)
    )).status).toBe(403);
    const expertApplication = await expertApplicationPost(
      jsonReq("http://localhost/api/community/expert", "POST", {
        expertise: "Educational psychology",
        qualifications: "I have relevant training and experience supporting young people and creating age-appropriate prevention resources.",
      }, expert.cookie)
    );
    expect(expertApplication.status).toBe(201);
    const adminCookie = await loginCookie("superadmin@guardian.local");
    const videoReview = await educationResourcesPatch(
      jsonReq("http://localhost/api/education/resources", "PATCH", {
        id: videoJson.resource.id,
        decision: "PUBLISHED",
      }, adminCookie)
    );
    expect(videoReview.status).toBe(200);
    const queue = await expertApplicationsGet(
      jsonReq("http://localhost/api/admin/education/contributors", "GET", undefined, adminCookie)
    );
    expect(queue.status).toBe(200);
    const queueJson = (await queue.json()) as { applications: { id: string; user: { id: string } }[] };
    const application = queueJson.applications.find((item) => item.user.id === expert.userId);
    expect(application).toBeTruthy();
    const verified = await expertApplicationReviewPatch(
      jsonReq("http://localhost/api/admin/education/contributors", "PATCH", {
        id: application!.id,
        decision: "APPROVED",
        reviewNote: "Verified by test admin.",
      }, adminCookie)
    );
    expect(verified.status).toBe(200);

    const listed = await educationResourcesGet(
      new Request("http://localhost/api/education/resources?category=experiencing&language=en")
    );
    const listedJson = (await listed.json()) as { published: { id: string; type: string; youtubeVideoId: string | null }[] };
    expect(listedJson.published.find((item) => item.id === videoJson.resource.id)).toMatchObject({
      type: "VIDEO",
      youtubeVideoId: "dQw4w9WgXcQ",
    });
  });

  it("22. Signed-in ANONYMOUS report does not leak user identity to report, notes, or audit log", async () => {
    const member = await registerMember("anon.reporter", "Anonymous Member Test");

    const res = await reportsPost(
      jsonReq(
        "http://localhost/api/reports",
        "POST",
        {
          category: "VERBAL",
          classificationType: "REPEATED_BULLYING",
          reporterRelationship: "WITNESS",
          description:
            "Witnessed repeated verbal intimidation near the north corridor during afternoon break.",
          approxTime: "Afternoon 14:30",
          approxLocation: "North corridor near lockers",
          areaCluster: "General Community Area",
          confidentialityMode: "ANONYMOUS",
          acknowledgedPrivacyDisclosure: true,
        },
        member.cookie
      )
    );
    expect(res.status).toBe(201);
    const json = (await res.json()) as {
      report: { id: string; trackingCode: string; anonymousAccessCode: string | null };
    };
    createdReportIds.push(json.report.id);
    expect(json.report.anonymousAccessCode).toBeTruthy();

    const dbReport = await prisma.incidentReport.findUniqueOrThrow({
      where: { id: json.report.id },
      include: { notes: true },
    });
    expect(dbReport.reporterId).toBeNull();
    expect(dbReport.notes.length).toBe(0);

    const audit = await prisma.auditLog.findFirst({
      where: {
        action: "REPORT_CREATED",
        resourceType: "IncidentReport",
        resourceId: json.report.id,
      },
      orderBy: { createdAt: "desc" },
    });
    expect(audit).toBeTruthy();
    expect(audit?.actorId).toBeNull();
  });

  it("23. Super Admin can review SOS abuse reports while non-admins receive 403", async () => {
    const memberCookie = await loginCookie("user@guardian.local");
    const leaderCookie = await loginCookie("admin@guardian.local");
    const superAdminCookie = await loginCookie("superadmin@guardian.local");

    const sosRes = await sosCreatePost(
      jsonReq(
        "http://localhost/api/sos",
        "POST",
        {
          alertType: "HELP_ALERT",
          gpsFallbackMode: "MANUAL_APPROX",
          locationLabel: "Abuse review test landmark",
        },
        memberCookie
      )
    );
    expect(sosRes.status).toBe(201);
    const sosJson = (await sosRes.json()) as { session: { id: string } };
    createdSosIds.push(sosJson.session.id);

    const abuseRes = await sosAbusePost(
      jsonReq(
        `http://localhost/api/sos/${sosJson.session.id}/abuse`,
        "POST",
        {
          targetType: "RESPONDER",
          reason: "Test concern logged for Super Admin review workflow.",
        },
        memberCookie
      ),
      { params: Promise.resolve({ id: sosJson.session.id }) }
    );
    expect(abuseRes.status).toBe(201);
    const abuseJson = (await abuseRes.json()) as {
      report: { id: string; status: string };
    };
    expect(abuseJson.report.status).toBe("OPEN");

    // Community Leader cannot review SOS abuse reports.
    const leaderAttempt = await adminAbuseReviewPatch(
      jsonReq(
        `http://localhost/api/admin/abuse/${abuseJson.report.id}`,
        "PATCH",
        { status: "REVIEWED" },
        leaderCookie
      ),
      { params: Promise.resolve({ id: abuseJson.report.id }) }
    );
    expect(leaderAttempt.status).toBe(403);

    // Super Admin can mark reviewed and action is audited.
    const adminReview = await adminAbuseReviewPatch(
      jsonReq(
        `http://localhost/api/admin/abuse/${abuseJson.report.id}`,
        "PATCH",
        { status: "REVIEWED" },
        superAdminCookie
      ),
      { params: Promise.resolve({ id: abuseJson.report.id }) }
    );
    expect(adminReview.status).toBe(200);
    const reviewedJson = (await adminReview.json()) as {
      report: { id: string; status: string };
    };
    expect(reviewedJson.report.status).toBe("REVIEWED");

    const reviewAudit = await prisma.auditLog.findFirst({
      where: {
        action: "SOS_ABUSE_REPORT_REVIEWED",
        resourceType: "SosAbuseReport",
        resourceId: abuseJson.report.id,
      },
    });
    expect(reviewAudit?.outcome).toBe("SUCCESS");

    await cancelSession(memberCookie, sosJson.session.id);
  });

  it("24. Super Admin can inspect any community, warn, suspend, reactivate, and remove leader", async () => {
    const superAdminCookie = await loginCookie("superadmin@guardian.local");
    const handlerCookie = await loginCookie("handler@guardian.local");
    const leaderUser = await registerMember("gov.leader", "Governance Leader Test");
    const memberUser = await registerMember("gov.member", "Governance Member Test");

    // Create a dedicated test community with leaderUser as appointed COMMUNITY_LEADER.
    await prisma.user.update({
      where: { id: leaderUser.userId },
      data: { role: "COMMUNITY_LEADER" },
    });
    const testCommunity = await prisma.community.create({
      data: {
        name: `Governance Test Circle ${TEST_RUN_TAG}`,
        slug: `gov-test-${TEST_RUN_TAG}`,
        area: "Indramayu Test District",
        proposal: "Test community for Super Admin governance verification.",
        leaderId: leaderUser.userId,
        memberships: {
          create: [
            { userId: leaderUser.userId, memberRole: "LEADER" },
            { userId: memberUser.userId, memberRole: "MEMBER" },
          ],
        },
      },
    });
    createdCommunityIds.push(testCommunity.id);

    // Non-Super Admin (Case Handler & Community Leader) cannot inspect or govern communities.
    const handlerDenied = await adminCommunityDetailGet(
      jsonReq(
        `http://localhost/api/admin/communities/${testCommunity.id}`,
        "GET",
        undefined,
        handlerCookie
      ),
      { params: Promise.resolve({ id: testCommunity.id }) }
    );
    expect(handlerDenied.status).toBe(403);

    const leaderDenied = await adminCommunityGovernancePatch(
      jsonReq(
        `http://localhost/api/admin/communities/${testCommunity.id}`,
        "PATCH",
        { action: "WARN", note: "Unauthorized self warning attempt." },
        leaderUser.cookie
      ),
      { params: Promise.resolve({ id: testCommunity.id }) }
    );
    expect(leaderDenied.status).toBe(403);

    // Super Admin inspects full community detail (members + activities).
    const detailRes = await adminCommunityDetailGet(
      jsonReq(
        `http://localhost/api/admin/communities/${testCommunity.id}`,
        "GET",
        undefined,
        superAdminCookie
      ),
      { params: Promise.resolve({ id: testCommunity.id }) }
    );
    expect(detailRes.status).toBe(200);
    const detailJson = (await detailRes.json()) as {
      community: { id: string; status: string; memberCount: number };
      members: { user: { id: string } }[];
    };
    expect(detailJson.community.memberCount).toBe(2);
    expect(detailJson.members.map((m) => m.user.id)).toContain(memberUser.userId);

    // Super Admin issues a formal warning.
    const warnRes = await adminCommunityGovernancePatch(
      jsonReq(
        `http://localhost/api/admin/communities/${testCommunity.id}`,
        "PATCH",
        {
          action: "WARN",
          note: "Please review moderation guidelines before posting next activity.",
        },
        superAdminCookie
      ),
      { params: Promise.resolve({ id: testCommunity.id }) }
    );
    expect(warnRes.status).toBe(200);
    const warnJson = (await warnRes.json()) as {
      community: { warningCount: number; warningNote: string };
    };
    expect(warnJson.community.warningCount).toBe(1);
    expect(warnJson.community.warningNote).toContain("moderation guidelines");

    // Super Admin suspends the community -> hidden from public directory and blocked from creating activities.
    const suspendRes = await adminCommunityGovernancePatch(
      jsonReq(
        `http://localhost/api/admin/communities/${testCommunity.id}`,
        "PATCH",
        {
          action: "SUSPEND",
          reason: "Repeated safety boundary violations pending administrative review.",
        },
        superAdminCookie
      ),
      { params: Promise.resolve({ id: testCommunity.id }) }
    );
    expect(suspendRes.status).toBe(200);

    const publicAfterSuspend = await communitiesGet(
      new Request("http://localhost/api/communities")
    );
    const publicJson = (await publicAfterSuspend.json()) as {
      communities: { id: string }[];
    };
    expect(publicJson.communities.some((c) => c.id === testCommunity.id)).toBe(false);

    const blockedActivity = await adminCommunityActivitiesPost(
      jsonReq(
        "http://localhost/api/admin/community/activities",
        "POST",
        {
          title: "Activity while suspended",
          description: "This activity should be rejected because community is suspended.",
          format: "ONLINE",
          location: "Online",
          startsAt: new Date(Date.now() + 86400_000).toISOString(),
          endsAt: new Date(Date.now() + 90000_000).toISOString(),
          status: "PUBLISHED",
        },
        leaderUser.cookie
      )
    );
    expect(blockedActivity.status).toBe(403);

    // Super Admin reactivates and removes leader cleanly.
    const reactivateRes = await adminCommunityGovernancePatch(
      jsonReq(
        `http://localhost/api/admin/communities/${testCommunity.id}`,
        "PATCH",
        { action: "REACTIVATE" },
        superAdminCookie
      ),
      { params: Promise.resolve({ id: testCommunity.id }) }
    );
    expect(reactivateRes.status).toBe(200);

    const removeLeaderRes = await adminCommunityGovernancePatch(
      jsonReq(
        `http://localhost/api/admin/communities/${testCommunity.id}`,
        "PATCH",
        {
          action: "REMOVE_LEADER",
          reason: "Leadership transition requested during governance review.",
        },
        superAdminCookie
      ),
      { params: Promise.resolve({ id: testCommunity.id }) }
    );
    expect(removeLeaderRes.status).toBe(200);
    const removedJson = (await removeLeaderRes.json()) as {
      community: { leader: null | { id: string } };
    };
    expect(removedJson.community.leader).toBeNull();
    const demotedLeader = await prisma.user.findUniqueOrThrow({
      where: { id: leaderUser.userId },
      select: { role: true },
    });
    expect(demotedLeader.role).toBe("MEMBER");
  });

  it("25. Asymmetric Duress PIN masks victim screen and nearby feed while escalating silently for Trusted Contacts", async () => {
    const victim = await registerMember("duress.victim", "Duress Victim");
    const trusted = await registerMember("duress.trusted", "Remote Family Contact");
    const nearbyMember = await registerMember("duress.nearby", "Nearby Regular Member");

    // 1. Configure Safe PIN & Duress PIN — identical PINs must be rejected.
    const samePinRes = await userSafetyPatch(
      jsonReq(
        "http://localhost/api/user/safety",
        "PATCH",
        { safePin: "1234", duressPin: "1234" },
        victim.cookie
      )
    );
    expect(samePinRes.status).toBe(400);

    const setPinsRes = await userSafetyPatch(
      jsonReq(
        "http://localhost/api/user/safety",
        "PATCH",
        { safePin: "1234", duressPin: "9999" },
        victim.cookie
      )
    );
    expect(setPinsRes.status).toBe(200);
    const safetyState = (await (
      await userSafetyGet(
        jsonReq("http://localhost/api/user/safety", "GET", undefined, victim.cookie)
      )
    ).json()) as { safety: { hasSafePin: boolean; hasDuressPin: boolean } };
    expect(safetyState.safety.hasSafePin).toBe(true);
    expect(safetyState.safety.hasDuressPin).toBe(true);

    // 2. Link Remote Family Contact as Trusted Contact & opt in Nearby Regular Member.
    const addContact = await trustedContactsPost(
      jsonReq(
        "http://localhost/api/user/trusted-contacts",
        "POST",
        { email: trusted.email, relationship: "FAMILY" },
        victim.cookie
      )
    );
    expect(addContact.status).toBe(201);
    const contactsList = (await (
      await trustedContactsGet(
        jsonReq("http://localhost/api/user/trusted-contacts", "GET", undefined, victim.cookie)
      )
    ).json()) as { contacts: { id: string }[] };
    expect(contactsList.contacts.length).toBe(1);

    const optInNearby = await userSafetyPatch(
      jsonReq(
        "http://localhost/api/user/safety",
        "PATCH",
        {
          nearbyAlertsEnabled: true,
          nearbyBaseLat: -6.2005,
          nearbyBaseLng: 106.817,
          nearbyRadiusKm: 5,
        },
        nearbyMember.cookie
      )
    );
    expect(optInNearby.status).toBe(200);

    // 3. Victim triggers SOS.
    const sosRes = await sosCreatePost(
      jsonReq(
        "http://localhost/api/sos",
        "POST",
        {
          alertType: "SOS_NOW",
          gpsFallbackMode: "GPS",
          latitude: -6.2002,
          longitude: 106.8168,
          locationAccuracy: 12,
          locationLabel: "Alley behind dorm",
        },
        victim.cookie
      )
    );
    expect(sosRes.status).toBe(201);
    const sosId = ((await sosRes.json()) as { session: { id: string } }).session.id;
    createdSosIds.push(sosId);

    // Before Duress, nearby member sees the coarse alert.
    const nearbyBefore = (await (
      await sosNearbyGet(
        jsonReq("http://localhost/api/sos/nearby", "GET", undefined, nearbyMember.cookie)
      )
    ).json()) as { nearbyAlerts: { id: string }[] };
    expect(nearbyBefore.nearbyAlerts.some((a) => a.id === sosId)).toBe(true);

    // Cancelling without PIN or with wrong PIN is blocked.
    const noPinCancel = await sosTransitionPost(
      jsonReq(
        `http://localhost/api/sos/${sosId}/transition`,
        "POST",
        { nextStatus: "CANCELLED" },
        victim.cookie
      ),
      { params: Promise.resolve({ id: sosId }) }
    );
    expect(noPinCancel.status).toBe(400);

    const wrongPinCancel = await sosTransitionPost(
      jsonReq(
        `http://localhost/api/sos/${sosId}/transition`,
        "POST",
        { nextStatus: "CANCELLED", pin: "0000" },
        victim.cookie
      ),
      { params: Promise.resolve({ id: sosId }) }
    );
    expect(wrongPinCancel.status).toBe(403);

    // 4. Victim enters DURESS PIN ("9999") under coercion!
    const duressCancel = await sosTransitionPost(
      jsonReq(
        `http://localhost/api/sos/${sosId}/transition`,
        "POST",
        { nextStatus: "CANCELLED", pin: "9999" },
        victim.cookie
      ),
      { params: Promise.resolve({ id: sosId }) }
    );
    expect(duressCancel.status).toBe(200);
    const victimView = (await duressCancel.json()) as {
      session: {
        status: string;
        locationSharingActive: boolean;
        latitude: number | null;
        duressActive: boolean;
      };
    };
    // Victim's phone sees a convincing CANCELLED state with redacted coords!
    expect(victimView.session.status).toBe("CANCELLED");
    expect(victimView.session.locationSharingActive).toBe(false);
    expect(victimView.session.latitude).toBeNull();
    expect(victimView.session.duressActive).toBe(false);

    // Reloading GET /api/sos as victim STILL shows CANCELLED!
    const victimReload = (await (
      await sosGet(jsonReq("http://localhost/api/sos", "GET", undefined, victim.cookie))
    ).json()) as { sessions: { id: string; status: string }[] };
    expect(victimReload.sessions.find((s) => s.id === sosId)?.status).toBe("CANCELLED");

    // Nearby regular member (including a perpetrator using a normal account) NO LONGER sees it!
    const nearbyAfter = (await (
      await sosNearbyGet(
        jsonReq("http://localhost/api/sos/nearby", "GET", undefined, nearbyMember.cookie)
      )
    ).json()) as { nearbyAlerts: { id: string }[] };
    expect(nearbyAfter.nearbyAlerts.some((a) => a.id === sosId)).toBe(false);

    // Remote Trusted Contact STILL sees active ESCALATED alert with duressActive=true & exact GPS!
    const trustedFeed = (await (
      await sosNearbyGet(
        jsonReq("http://localhost/api/sos/nearby", "GET", undefined, trusted.cookie)
      )
    ).json()) as {
      trustedAlerts: {
        id: string;
        status: string;
        duressActive: boolean;
        latitude: number | null;
        longitude: number | null;
      }[];
    };
    const trustedAlert = trustedFeed.trustedAlerts.find((a) => a.id === sosId);
    expect(trustedAlert).toBeTruthy();
    expect(trustedAlert?.status).toBe("ESCALATED");
    expect(trustedAlert?.duressActive).toBe(true);
    expect(trustedAlert?.latitude).toBe(-6.2002);
    expect(trustedAlert?.longitude).toBe(106.8168);

    // Trusted Contact marks the victim safe & resolved cleanly.
    const resolveByTrusted = await sosTransitionPost(
      jsonReq(
        `http://localhost/api/sos/${sosId}/transition`,
        "POST",
        { nextStatus: "RESOLVED", reason: "Police reached victim safely" },
        trusted.cookie
      ),
      { params: Promise.resolve({ id: sosId }) }
    );
    expect(resolveByTrusted.status).toBe(200);
    const resolvedJson = (await resolveByTrusted.json()) as {
      session: { status: string; latitude: number | null };
    };
    expect(resolvedJson.session.status).toBe("RESOLVED");
    expect(resolvedJson.session.latitude).toBeNull();

    // Trusted Contact can opt out / remove themselves.
    const removeContact = await trustedContactsDelete(
      jsonReq(
        "http://localhost/api/user/trusted-contacts",
        "DELETE",
        { id: contactsList.contacts[0].id },
        trusted.cookie
      )
    );
    expect(removeContact.status).toBe(200);
  });

  it("26. Continuous GPS breadcrumb updates append coordinates and persist last-known location", async () => {
    const member = await registerMember("trail.member", "Trail Member");
    const outsider = await registerMember("trail.outsider", "Trail Outsider");

    const sosRes = await sosCreatePost(
      jsonReq(
        "http://localhost/api/sos",
        "POST",
        {
          alertType: "SOS_NOW",
          gpsFallbackMode: "GPS",
          latitude: -6.2001,
          longitude: 106.8165,
          locationAccuracy: 20,
          locationLabel: "Main Gate",
        },
        member.cookie
      )
    );
    expect(sosRes.status).toBe(201);
    const sosId = ((await sosRes.json()) as { session: { id: string } }).session.id;
    createdSosIds.push(sosId);

    // Outsider cannot tamper with another user's live location.
    const forbiddenLoc = await sosLocationPatch(
      jsonReq(
        `http://localhost/api/sos/${sosId}/location`,
        "PATCH",
        { latitude: -6.201, longitude: 106.817 },
        outsider.cookie
      ),
      { params: Promise.resolve({ id: sosId }) }
    );
    expect(forbiddenLoc.status).toBe(403);

    // Victim pushes 2 live movement updates.
    const move1 = await sosLocationPatch(
      jsonReq(
        `http://localhost/api/sos/${sosId}/location`,
        "PATCH",
        { latitude: -6.2008, longitude: 106.8172, locationAccuracy: 10 },
        member.cookie
      ),
      { params: Promise.resolve({ id: sosId }) }
    );
    expect(move1.status).toBe(200);

    const move2 = await sosLocationPatch(
      jsonReq(
        `http://localhost/api/sos/${sosId}/location`,
        "PATCH",
        { latitude: -6.2015, longitude: 106.818, locationAccuracy: 8 },
        member.cookie
      ),
      { params: Promise.resolve({ id: sosId }) }
    );
    expect(move2.status).toBe(200);
    const move2Json = (await move2.json()) as {
      session: {
        latitude: number;
        longitude: number;
        locationTrail: { lat: number; lng: number }[];
      };
    };
    expect(move2Json.session.latitude).toBe(-6.2015);
    expect(move2Json.session.longitude).toBe(106.818);
    expect(move2Json.session.locationTrail.length).toBe(3);

    await cancelSession(member.cookie, sosId);
  });

  it("27. Safety Check-In Timer auto-escalates when overdue and supports Duress PIN completion", async () => {
    const member = await registerMember("checkin.member", "Check-In Member");

    // 1. Start a check-in timer and simulate overdue dueAt -> server auto-escalates SOS.
    const startRes = await sosCheckInPost(
      jsonReq(
        "http://localhost/api/sos/check-in",
        "POST",
        {
          durationMinutes: 5,
          note: "Walking to north dorm",
          latitude: -6.2003,
          longitude: 106.8167,
          locationLabel: "North Dorm Path",
        },
        member.cookie
      )
    );
    expect(startRes.status).toBe(201);
    const checkInId = (
      (await startRes.json()) as { checkIn: { id: string } }
    ).checkIn.id;

    // Backdate dueAt to simulate timer expiry while phone is powered off/taken.
    await prisma.safetyCheckIn.update({
      where: { id: checkInId },
      data: { dueAt: new Date(Date.now() - 5000) },
    });

    const afterOverdue = (await (
      await sosCheckInGet(
        jsonReq("http://localhost/api/sos/check-in", "GET", undefined, member.cookie)
      )
    ).json()) as { checkIn: null };
    expect(afterOverdue.checkIn).toBeNull();

    const triggeredCheckIn = await prisma.safetyCheckIn.findUniqueOrThrow({
      where: { id: checkInId },
    });
    expect(triggeredCheckIn.status).toBe("TRIGGERED");
    expect(triggeredCheckIn.triggeredSosId).toBeTruthy();
    createdSosIds.push(triggeredCheckIn.triggeredSosId!);

    const autoSos = await prisma.sosSession.findUniqueOrThrow({
      where: { id: triggeredCheckIn.triggeredSosId! },
    });
    expect(autoSos.status).toBe("ESCALATED");
    expect(autoSos.latitude).toBe(-6.2003);
    await cancelSession(member.cookie, autoSos.id);

    // 2. Configure Safe & Duress PIN, start a second check-in, and complete with Duress PIN.
    await userSafetyPatch(
      jsonReq(
        "http://localhost/api/user/safety",
        "PATCH",
        { safePin: "2468", duressPin: "8642" },
        member.cookie
      )
    );
    const start2 = await sosCheckInPost(
      jsonReq(
        "http://localhost/api/sos/check-in",
        "POST",
        {
          durationMinutes: 10,
          latitude: -6.2004,
          longitude: 106.8168,
          locationLabel: "Quiet alley",
        },
        member.cookie
      )
    );
    expect(start2.status).toBe(201);
    const checkIn2Id = (
      (await start2.json()) as { checkIn: { id: string } }
    ).checkIn.id;

    const duressStop = await sosCheckInPatch(
      jsonReq(
        "http://localhost/api/sos/check-in",
        "PATCH",
        { id: checkIn2Id, action: "COMPLETE", pin: "8642" },
        member.cookie
      )
    );
    expect(duressStop.status).toBe(200);
    const duressStopJson = (await duressStop.json()) as {
      checkIn: { status: string };
    };
    // Victim sees normal COMPLETED response
    expect(duressStopJson.checkIn.status).toBe("COMPLETED");

    // In DB, a silent Duress ESCALATED SOS was secretly created!
    const silentDuressSos = await prisma.sosSession.findFirst({
      where: { userId: member.userId, duressTriggered: true, status: "ESCALATED" },
    });
    expect(silentDuressSos).toBeTruthy();
    createdSosIds.push(silentDuressSos!.id);
    await prisma.sosSession.update({
      where: { id: silentDuressSos!.id },
      data: { status: "RESOLVED", locationSharingEndedAt: new Date() },
    });
  });

  it("28. Nearby Community Alerts work for any opted-in regular member without exposing exact coords or identity", async () => {
    const requester = await registerMember("nearby.req", "Secret Victim Name");
    const helper = await registerMember("nearby.helper", "Regular Helper Member");

    // Opt helper into Nearby Community Alerts (no responder verification required!).
    const optIn = await userSafetyPatch(
      jsonReq(
        "http://localhost/api/user/safety",
        "PATCH",
        {
          nearbyAlertsEnabled: true,
          nearbyBaseLat: -6.201,
          nearbyBaseLng: 106.8175,
          nearbyRadiusKm: 4,
        },
        helper.cookie
      )
    );
    expect(optIn.status).toBe(200);

    const sosRes = await sosCreatePost(
      jsonReq(
        "http://localhost/api/sos",
        "POST",
        {
          alertType: "HELP_ALERT",
          gpsFallbackMode: "GPS",
          latitude: -6.2002,
          longitude: 106.8169,
          locationLabel: "Near Canteen Courtyard",
        },
        requester.cookie
      )
    );
    expect(sosRes.status).toBe(201);
    const sosId = ((await sosRes.json()) as { session: { id: string } }).session.id;
    createdSosIds.push(sosId);

    const feedRes = await sosNearbyGet(
      jsonReq("http://localhost/api/sos/nearby", "GET", undefined, helper.cookie)
    );
    expect(feedRes.status).toBe(200);
    const feedJson = (await feedRes.json()) as {
      nearbyAlerts: Record<string, unknown>[];
    };
    const match = feedJson.nearbyAlerts.find((a) => a.id === sosId);
    expect(match).toBeTruthy();
    // Privacy guard: exact coordinates and victim identity must NEVER appear in nearby feed!
    expect(match?.latitude).toBeUndefined();
    expect(match?.longitude).toBeUndefined();
    expect(JSON.stringify(match)).not.toContain("Secret Victim Name");
    expect(match?.coarseAreaLabel).toBe("Near Canteen Courtyard");

    // Helper taps "Saya Siaga Membantu"
    const ackRes = await sosCommunityAckPost(
      jsonReq(
        `http://localhost/api/sos/${sosId}/community-ack`,
        "POST",
        { actionType: "MONITORING" },
        helper.cookie
      ),
      { params: Promise.resolve({ id: sosId }) }
    );
    expect(ackRes.status).toBe(200);
    const ackJson = (await ackRes.json()) as { helpersCount: number };
    expect(ackJson.helpersCount).toBe(1);

    // Requester sees communityHelpersCount === 1
    const reqSessions = (await (
      await sosGet(jsonReq("http://localhost/api/sos", "GET", undefined, requester.cookie))
    ).json()) as { sessions: { id: string; communityHelpersCount: number }[] };
    expect(
      reqSessions.sessions.find((s) => s.id === sosId)?.communityHelpersCount
    ).toBe(1);

    await cancelSession(requester.cookie, sosId);
  });

  it("29. Case Handler applications require verified PDF CV, LinkedIn, and reference; Super Admin vets, downloads CV, appoints, and revokes", async () => {
    const applicant = await registerMember("ch.applicant", "Prospective Case Handler");
    const leaderCookie = await loginCookie("admin@guardian.local");
    const superAdminCookie = await loginCookie("superadmin@guardian.local");

    const basePayload = {
      organization: "Satgas PPKS Kampus Utama",
      linkedinUrl: "https://www.linkedin.com/in/prospective-case-handler",
      portfolioUrl: "https://example.org/safeguarding-cert",
      licenseNumber: "SK-PPKS-2026-014",
      referenceName: "Dr. Budi Santoso",
      referenceContact: "satgas@campus.ac.id",
      background:
        "Campus safeguarding task force advisor with 3 years counseling experience.",
      motivation:
        "Committed to trauma-informed triage, strict confidentiality, and non-retaliation.",
      requestedScope: "CAMPUS_MAIN",
      confidentialityAcknowledged: true,
    };

    const makeMultipart = (payload: Record<string, unknown>, file?: File) => {
      const form = new FormData();
      form.append("payload", JSON.stringify(payload));
      if (file) form.append("cv", file);
      return new Request("http://localhost/api/community/case-handler", {
        method: "POST",
        headers: { cookie: applicant.cookie },
        body: form,
      });
    };

    // 1. Before approval, regular member cannot access /api/cases.
    const beforeCases = await casesGet(
      jsonReq("http://localhost/api/cases", "GET", undefined, applicant.cookie)
    );
    expect(beforeCases.status).toBe(403);

    // 2. Reject missing CV PDF, bad magic bytes, and non-LinkedIn URL.
    const noCvRes = await caseHandlerApplyPost(makeMultipart(basePayload));
    expect(noCvRes.status).toBe(400);

    const fakePdf = new File([Buffer.from("NOT-A-PDF")], "fake.pdf", {
      type: "application/pdf",
    });
    const badMagicRes = await caseHandlerApplyPost(makeMultipart(basePayload, fakePdf));
    expect(badMagicRes.status).toBe(400);

    const validPdf = new File(
      [Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n")],
      "cv_handler.pdf",
      { type: "application/pdf" }
    );
    const badLinkedinRes = await caseHandlerApplyPost(
      makeMultipart({ ...basePayload, linkedinUrl: "https://example.com/profile" }, validPdf)
    );
    expect(badLinkedinRes.status).toBe(400);

    // 3. Valid submission with real PDF CV + LinkedIn + supervisor reference succeeds.
    const applyRes = await caseHandlerApplyPost(makeMultipart(basePayload, validPdf));
    expect(applyRes.status).toBe(201);
    const applyJson = (await applyRes.json()) as {
      application: {
        id: string;
        status: string;
        requestedScope: string;
        hasCv: boolean;
        cvOriginalName: string;
        cvSha256: string;
      };
    };
    expect(applyJson.application.status).toBe("PENDING");
    expect(applyJson.application.requestedScope).toBe("CAMPUS_MAIN");
    expect(applyJson.application.hasCv).toBe(true);
    expect(applyJson.application.cvSha256).toMatch(/^[a-f0-9]{64}$/);

    const dbApp = await prisma.caseHandlerApplication.findUniqueOrThrow({
      where: { id: applyJson.application.id },
    });
    if (dbApp.cvStoredName) {
      createdEvidencePaths.push(
        path.resolve(process.cwd(), "storage", "evidence", dbApp.cvStoredName)
      );
    }

    const ownStatus = (await (
      await caseHandlerApplyGet(
        jsonReq("http://localhost/api/community/case-handler", "GET", undefined, applicant.cookie)
      )
    ).json()) as { application: { id: string; status: string; hasCv: boolean } };
    expect(ownStatus.application.status).toBe("PENDING");
    expect(ownStatus.application.hasCv).toBe(true);

    // 4. Community Leader cannot inspect queue or download applicant's CV.
    const leaderDenied = await adminCaseHandlersGet(
      jsonReq("http://localhost/api/admin/case-handlers", "GET", undefined, leaderCookie)
    );
    expect(leaderDenied.status).toBe(403);

    const leaderCvDenied = await adminCaseHandlerCvGet(
      jsonReq(
        `http://localhost/api/admin/case-handlers/${applyJson.application.id}/cv`,
        "GET",
        undefined,
        leaderCookie
      ),
      { params: Promise.resolve({ id: applyJson.application.id }) }
    );
    expect(leaderCvDenied.status).toBe(403);

    // 5. Super Admin inspects queue and downloads CV with SHA-256 verification.
    const queueRes = await adminCaseHandlersGet(
      jsonReq("http://localhost/api/admin/case-handlers", "GET", undefined, superAdminCookie)
    );
    expect(queueRes.status).toBe(200);

    const cvRes = await adminCaseHandlerCvGet(
      jsonReq(
        `http://localhost/api/admin/case-handlers/${applyJson.application.id}/cv`,
        "GET",
        undefined,
        superAdminCookie
      ),
      { params: Promise.resolve({ id: applyJson.application.id }) }
    );
    expect(cvRes.status).toBe(200);
    expect(cvRes.headers.get("content-type")).toContain("application/pdf");
    expect(cvRes.headers.get("x-content-type-options")).toBe("nosniff");

    // 6. Super Admin rejects first, applicant reapplies (keeping stored CV), then Super Admin approves.
    const rejectRes = await adminCaseHandlersPatch(
      jsonReq(
        "http://localhost/api/admin/case-handlers",
        "PATCH",
        {
          action: "REJECT",
          applicationId: applyJson.application.id,
          reviewNote: "Please include formal safeguarding training reference.",
        },
        superAdminCookie
      )
    );
    expect(rejectRes.status).toBe(200);

    const reapplyRes = await caseHandlerApplyPost(
      makeMultipart({
        ...basePayload,
        background:
          "Certified campus safeguarding counselor and Satgas PPKS volunteer coordinator.",
      })
    );
    expect(reapplyRes.status).toBe(201);

    // Approving without credentialsVerified=true is rejected.
    const unverifiedApprove = await adminCaseHandlersPatch(
      jsonReq(
        "http://localhost/api/admin/case-handlers",
        "PATCH",
        {
          action: "APPROVE",
          applicationId: applyJson.application.id,
          assignedScope: "CAMPUS_MAIN",
        },
        superAdminCookie
      )
    );
    expect(unverifiedApprove.status).toBe(400);

    const approveRes = await adminCaseHandlersPatch(
      jsonReq(
        "http://localhost/api/admin/case-handlers",
        "PATCH",
        {
          action: "APPROVE",
          applicationId: applyJson.application.id,
          assignedScope: "CAMPUS_MAIN",
          credentialsVerified: true,
          reviewNote: "CV, LinkedIn, and supervisor reference verified.",
        },
        superAdminCookie
      )
    );
    expect(approveRes.status).toBe(200);
    const approveJson = (await approveRes.json()) as {
      user: { role: string; institutionScope: string };
    };
    expect(approveJson.user.role).toBe("CASE_HANDLER");
    expect(approveJson.user.institutionScope).toBe("CAMPUS_MAIN");

    // 7. Appointed user immediately gains access to /api/cases!
    const afterApproveCases = await casesGet(
      jsonReq("http://localhost/api/cases", "GET", undefined, applicant.cookie)
    );
    expect(afterApproveCases.status).toBe(200);

    // 8. Super Admin revokes Case Handler role -> reverted to MEMBER & denied /api/cases.
    const revokeRes = await adminCaseHandlersPatch(
      jsonReq(
        "http://localhost/api/admin/case-handlers",
        "PATCH",
        {
          action: "REVOKE",
          userId: applicant.userId,
          reviewNote: "End of semester rotation completed.",
        },
        superAdminCookie
      )
    );
    expect(revokeRes.status).toBe(200);
    const revokedJson = (await revokeRes.json()) as {
      user: { role: string };
    };
    expect(revokedJson.user.role).toBe("MEMBER");

    const afterRevokeCases = await casesGet(
      jsonReq("http://localhost/api/cases", "GET", undefined, applicant.cookie)
    );
    expect(afterRevokeCases.status).toBe(403);
  });
});
