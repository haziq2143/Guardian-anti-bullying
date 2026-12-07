import fs from "fs/promises";
import path from "path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  expireStaleSosSessions,
  getResponderSearchRadiusKm,
} from "@/lib/sos-service";
import { analyzeIncidentPatterns } from "@/lib/pattern-analyzer";
import { isSameOriginMutation, getRateLimitClientKey } from "@/lib/security";
import { hashPassword } from "@/lib/auth";
import { DICTIONARIES, formatTemplate } from "@/lib/i18n";

// Auth handlers
import { POST as registerPost } from "@/app/api/auth/register/route";
import { POST as loginPost } from "@/app/api/auth/login/route";
import { POST as logoutPost } from "@/app/api/auth/logout/route";
import { GET as meGet } from "@/app/api/auth/me/route";

// SOS handlers
import { GET as sosListGet, POST as sosCreatePost } from "@/app/api/sos/route";
import { GET as sosDetailGet } from "@/app/api/sos/[id]/route";
import { POST as sosRespondPost } from "@/app/api/sos/[id]/respond/route";
import { POST as sosTransitionPost } from "@/app/api/sos/[id]/transition/route";
import { POST as sosAbusePost } from "@/app/api/sos/[id]/abuse/route";
import { GET as sosStreamGet } from "@/app/api/sos/stream/route";

// Responder & Admin handlers
import { GET as responderAlertsGet } from "@/app/api/responder/alerts/route";
import {
  GET as responderProfileGet,
  PATCH as responderProfilePatch,
} from "@/app/api/responder/profile/route";
import { POST as responderApplyPost } from "@/app/api/responder/apply/route";
import { GET as adminRespondersGet } from "@/app/api/admin/responders/route";
import { POST as adminVerifyPost } from "@/app/api/admin/responders/[userId]/verify/route";
import { GET as adminAuditGet } from "@/app/api/admin/audit/route";

// Reports, Cases, Patterns, Insights handlers
import { GET as reportsGet, POST as reportsPost } from "@/app/api/reports/route";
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

const DEMO_PASSWORD = "GuardianDemo2026!";
const TEST_RUN_TAG = Date.now().toString(36);

const createdUserEmails: string[] = [];
const createdSosIds: string[] = [];
const createdReportIds: string[] = [];
const createdEvidencePaths: string[] = [];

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
): Promise<{ cookie: string; userId: string; email: string; json: any }> {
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
  role: "MEMBER" | "INSTITUTION_ADMIN",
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
    data: { role: "INSTITUTION_ADMIN", institutionScope: "CAMPUS_MAIN" },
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
    const adminCookie = await loginCookie("admin@guardian.local");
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
    const form = new FormData();
    form.append(
      "payload",
      JSON.stringify({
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
      })
    );
    form.append(
      "evidence",
      new File([pngBytes], "chat_proof.png", { type: "image/png" })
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
    });
    const storedPath = path.resolve(
      process.cwd(),
      "storage",
      "evidence",
      dbRep.evidenceStoredName!
    );
    createdEvidencePaths.push(storedPath);
    expect(storedPath).not.toContain(path.join("public", ""));
    expect((await fs.stat(storedPath)).size).toBe(pngBytes.length);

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
      cases: { id: string; reporter: { id: string } }[];
    };
    expect(queueJson.cases.find((c) => c.id === reportId)?.reporter.id).toBe(
      "REDACTED"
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

    const insights = await insightsGet();
    expect(insights.status).toBe(200);
    const insightsJson = (await insights.json()) as {
      disclosure: string;
      totals: { syntheticDemoCount: number };
    };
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

    // Admin audit contains success, denial, and rate-limit outcomes.
    const adminCookie = await loginCookie("admin@guardian.local");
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

  it("12. EN/ID dictionaries keep structural parity, including the new membership copy", () => {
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
});
