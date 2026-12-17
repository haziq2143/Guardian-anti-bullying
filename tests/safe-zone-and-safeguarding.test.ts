import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { POST as registerPost } from "@/app/api/auth/register/route";
import { POST as loginPost } from "@/app/api/auth/login/route";
import {
  GET as safeZonesGet,
  POST as safeZonesPost,
} from "@/app/api/safe-zones/route";
import { GET as adminSafeZonesGet } from "@/app/api/admin/safe-zones/route";
import { PATCH as adminSafeZonePatch } from "@/app/api/admin/safe-zones/[id]/route";
import { POST as reportIssuePost } from "@/app/api/safe-zones/[id]/report-issue/route";
import { PATCH as moderateIssuePatch } from "@/app/api/admin/safe-zones/issues/[issueId]/route";
import { POST as sosCreatePost } from "@/app/api/sos/route";
import { POST as sosTransitionPost } from "@/app/api/sos/[id]/transition/route";

const DEMO_PASSWORD = "GuardianDemo2026!";
const TEST_RUN_TAG = `qa${Date.now().toString(36)}`;

const createdUserEmails: string[] = [];
const createdSafeZoneIds: string[] = [];
const createdIssueIds: string[] = [];
const createdSosIds: string[] = [];

function extractCookieHeader(res: Response): string {
  const setCookie = res.headers.get("set-cookie");
  if (!setCookie) throw new Error("Expected Set-Cookie header from auth route");
  return setCookie.split(";")[0];
}

function jsonReq(
  url: string,
  method: string,
  body?: unknown,
  cookie?: string,
  extraHeaders?: Record<string, string>
) {
  return new Request(url, {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...(extraHeaders ?? {}),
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

async function registerMember(label: string, name: string) {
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
    user: { id: string; role: string };
  };
  return {
    cookie: extractCookieHeader(res),
    userId: json.user.id,
    email,
  };
}

beforeAll(async () => {
  await prisma.rateLimitBucket.deleteMany({});
  await prisma.user.update({
    where: { email: "superadmin@guardian.local" },
    data: { role: "SUPER_ADMIN", institutionScope: "GLOBAL" },
  });
  await prisma.user.update({
    where: { email: "handler@guardian.local" },
    data: { role: "CASE_HANDLER", institutionScope: "CAMPUS_MAIN" },
  });
  await prisma.user.update({
    where: { email: "admin@guardian.local" },
    data: { role: "COMMUNITY_LEADER", institutionScope: "CAMPUS_MAIN" },
  });
  // Ensure test accounts exist if run standalone on fresh DB
  const existingUser = await prisma.user.findUnique({
    where: { email: "user@guardian.local" },
  });
  if (!existingUser) {
    await prisma.user.create({
      data: {
        email: "user@guardian.local",
        passwordHash: hashPassword(DEMO_PASSWORD),
        name: "Demo Member",
        role: "MEMBER",
        institutionScope: "GENERAL_COMMUNITY",
      },
    });
  }
});

beforeEach(async () => {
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
      endedReason: "QA test isolation",
    },
  });
});

afterAll(async () => {
  if (createdIssueIds.length > 0) {
    await prisma.safeZoneIssueReport.deleteMany({
      where: { id: { in: createdIssueIds } },
    });
  }
  if (createdSafeZoneIds.length > 0) {
    await prisma.safeZoneLocation.deleteMany({
      where: { id: { in: createdSafeZoneIds } },
    });
  }
  if (createdSosIds.length > 0) {
    await prisma.sosSession.deleteMany({
      where: { id: { in: createdSosIds } },
    });
  }
  if (createdUserEmails.length > 0) {
    await prisma.user.deleteMany({
      where: { email: { in: createdUserEmails } },
    });
  }
  await prisma.rateLimitBucket.deleteMany({});
  await prisma.$disconnect();
});

describe("Safe Zone inaccuracy reporting & moderation + SOS failure scenarios", () => {
  it("1. Validates authentication, CSRF, schema, and duplicate open reports on Safe Zone issue reporting", async () => {
    const member1 = await registerMember("sz.reporter1", "Reporter One");
    const member2 = await registerMember("sz.reporter2", "Reporter Two");
    const superAdminCookie = await loginCookie("superadmin@guardian.local");

    // Member suggests a facility (still PENDING)
    const createRes = await safeZonesPost(
      jsonReq(
        "http://localhost/api/safe-zones",
        "POST",
        {
          name: `QA Klinik Peduli ${TEST_RUN_TAG}`,
          category: "HEALTHCARE",
          address: "Jl. Merdeka No. 10, Bandung",
          phone: "022-5551234",
          operatingHours: "08:00 - 16:00",
          sourceName: "Dinas Kesehatan Kota Bandung",
          sourceUrl: "https://example.org/klinik-peduli",
        },
        member1.cookie
      )
    );
    expect(createRes.status).toBe(201);
    const createdJson = (await createRes.json()) as {
      location: { id: string; status: string };
    };
    const locId = createdJson.location.id;
    createdSafeZoneIds.push(locId);

    // Unauthenticated request -> 401
    const unauthRes = await reportIssuePost(
      jsonReq(
        `http://localhost/api/safe-zones/${locId}/report-issue`,
        "POST",
        {
          reason: "CLOSED_PERMANENTLY",
          details: "Facility is permanently closed according to notice on gate.",
        }
      ),
      { params: Promise.resolve({ id: locId }) }
    );
    expect(unauthRes.status).toBe(401);

    // Cross-origin request -> 403
    const crossOriginRes = await reportIssuePost(
      jsonReq(
        `http://localhost/api/safe-zones/${locId}/report-issue`,
        "POST",
        {
          reason: "CLOSED_PERMANENTLY",
          details: "Cross-origin test payload should be blocked.",
        },
        member1.cookie,
        { origin: "https://evil.example", host: "localhost" }
      ),
      { params: Promise.resolve({ id: locId }) }
    );
    expect(crossOriginRes.status).toBe(403);

    // Non-verified (PENDING) facility cannot be reported -> 404
    const pendingRes = await reportIssuePost(
      jsonReq(
        `http://localhost/api/safe-zones/${locId}/report-issue`,
        "POST",
        {
          reason: "CLOSED_PERMANENTLY",
          details: "Facility is not yet verified so should return 404.",
        },
        member1.cookie
      ),
      { params: Promise.resolve({ id: locId }) }
    );
    expect(pendingRes.status).toBe(404);

    // Verify facility as Super Admin
    const verifyRes = await adminSafeZonePatch(
      jsonReq(
        `http://localhost/api/admin/safe-zones/${locId}`,
        "PATCH",
        { decision: "VERIFIED", reviewNote: "Verified for QA test" },
        superAdminCookie
      ),
      { params: Promise.resolve({ id: locId }) }
    );
    expect(verifyRes.status).toBe(200);

    // Unknown facility -> 404
    const unknownRes = await reportIssuePost(
      jsonReq(
        "http://localhost/api/safe-zones/non-existent-id/report-issue",
        "POST",
        {
          reason: "PHONE_INACTIVE",
          details: "Phone line cannot be reached at all today.",
        },
        member1.cookie
      ),
      { params: Promise.resolve({ id: "non-existent-id" }) }
    );
    expect(unknownRes.status).toBe(404);

    // Invalid reason / short details -> 400
    const badReasonRes = await reportIssuePost(
      jsonReq(
        `http://localhost/api/safe-zones/${locId}/report-issue`,
        "POST",
        {
          reason: "NOT_A_REASON",
          details: "Valid detailed explanation of facility status.",
        },
        member1.cookie
      ),
      { params: Promise.resolve({ id: locId }) }
    );
    expect(badReasonRes.status).toBe(400);

    const shortDetailsRes = await reportIssuePost(
      jsonReq(
        `http://localhost/api/safe-zones/${locId}/report-issue`,
        "POST",
        {
          reason: "WRONG_HOURS",
          details: "short",
        },
        member1.cookie
      ),
      { params: Promise.resolve({ id: locId }) }
    );
    expect(shortDetailsRes.status).toBe(400);

    // Valid issue report -> 201
    const okRes = await reportIssuePost(
      jsonReq(
        `http://localhost/api/safe-zones/${locId}/report-issue`,
        "POST",
        {
          reason: "CLOSED_PERMANENTLY",
          details: "Kantor sudah pindah dan bangunan saat ini tutup permanen.",
          suggestedCorrection: "Pindah ke Jl. Asia Afrika No. 25",
        },
        member1.cookie
      ),
      { params: Promise.resolve({ id: locId }) }
    );
    expect(okRes.status).toBe(201);
    const okJson = (await okRes.json()) as {
      issue: { id: string; status: string; reason: string };
    };
    expect(okJson.issue.status).toBe("OPEN");
    createdIssueIds.push(okJson.issue.id);

    // Audit log recorded
    const audit = await prisma.auditLog.findFirst({
      where: {
        actorId: member1.userId,
        action: "SAFE_ZONE_ISSUE_REPORTED",
        resourceId: locId,
        outcome: "SUCCESS",
      },
    });
    expect(audit).toBeTruthy();

    // Public directory shows openIssueCount = 1 and UNDER_REVIEW
    const publicRes = await safeZonesGet();
    expect(publicRes.status).toBe(200);
    const publicJson = (await publicRes.json()) as {
      locations: {
        id: string;
        openIssueCount: number;
        availabilityStatus: string;
      }[];
    };
    const found = publicJson.locations.find((l) => l.id === locId);
    expect(found).toBeTruthy();
    expect(found!.openIssueCount).toBe(1);
    expect(found!.availabilityStatus).toBe("UNDER_REVIEW");

    // Duplicate open report by same user -> 409
    const dupRes = await reportIssuePost(
      jsonReq(
        `http://localhost/api/safe-zones/${locId}/report-issue`,
        "POST",
        {
          reason: "PHONE_INACTIVE",
          details: "Trying to submit a second open report from same member.",
        },
        member1.cookie
      ),
      { params: Promise.resolve({ id: locId }) }
    );
    expect(dupRes.status).toBe(409);

    // Different member can still submit while first is open -> 201
    const secondMemberRes = await reportIssuePost(
      jsonReq(
        `http://localhost/api/safe-zones/${locId}/report-issue`,
        "POST",
        {
          reason: "PHONE_INACTIVE",
          details: "Phone line returned disconnected tone when called today.",
        },
        member2.cookie
      ),
      { params: Promise.resolve({ id: locId }) }
    );
    expect(secondMemberRes.status).toBe(201);
    const secondJson = (await secondMemberRes.json()) as {
      issue: { id: string };
    };
    createdIssueIds.push(secondJson.issue.id);
  });

  it("2. Enforces SUPER_ADMIN RBAC on issue moderation, supports dismissal and suspension", async () => {
    const member = await registerMember("sz.mod.member", "Moderation Tester");
    const handlerCookie = await loginCookie("handler@guardian.local");
    const leaderCookie = await loginCookie("admin@guardian.local");
    const superAdminCookie = await loginCookie("superadmin@guardian.local");

    // Create and verify facility
    const createRes = await safeZonesPost(
      jsonReq(
        "http://localhost/api/safe-zones",
        "POST",
        {
          name: `QA Pos Perlindungan ${TEST_RUN_TAG}`,
          category: "PROTECTION_SERVICE",
          address: "Jl. Braga No. 88, Bandung",
          phone: "022-4449999",
          operatingHours: "24 Hours",
          sourceName: "Pemkot Bandung",
          sourceUrl: "https://example.org/pos-braga",
        },
        member.cookie
      )
    );
    expect(createRes.status).toBe(201);
    const { location } = (await createRes.json()) as {
      location: { id: string };
    };
    createdSafeZoneIds.push(location.id);

    await adminSafeZonePatch(
      jsonReq(
        `http://localhost/api/admin/safe-zones/${location.id}`,
        "PATCH",
        { decision: "VERIFIED" },
        superAdminCookie
      ),
      { params: Promise.resolve({ id: location.id }) }
    );

    const issueRes1 = await reportIssuePost(
      jsonReq(
        `http://localhost/api/safe-zones/${location.id}/report-issue`,
        "POST",
        {
          reason: "WRONG_HOURS",
          details: "Terlihat tutup saat malam hari sekitar jam 22:00.",
        },
        member.cookie
      ),
      { params: Promise.resolve({ id: location.id }) }
    );
    expect(issueRes1.status).toBe(201);
    const issue1 = ((await issueRes1.json()) as { issue: { id: string } }).issue;
    createdIssueIds.push(issue1.id);

    // MEMBER, CASE_HANDLER, COMMUNITY_LEADER cannot moderate issues -> 403 + audit denied
    for (const [label, cookie] of [
      ["MEMBER", member.cookie],
      ["CASE_HANDLER", handlerCookie],
      ["COMMUNITY_LEADER", leaderCookie],
    ]) {
      const denied = await moderateIssuePatch(
        jsonReq(
          `http://localhost/api/admin/safe-zones/issues/${issue1.id}`,
          "PATCH",
          { decision: "DISMISSED", reviewNote: `${label} attempt` },
          cookie
        ),
        { params: Promise.resolve({ issueId: issue1.id }) }
      );
      expect(denied.status).toBe(403);
    }

    const deniedAudit = await prisma.auditLog.findFirst({
      where: {
        actorId: member.userId,
        action: "SAFE_ZONE_ISSUE_REVIEW_ACCESS_DENIED",
        outcome: "DENIED",
      },
    });
    expect(deniedAudit).toBeTruthy();

    // Super Admin queue includes issueReports & openIssueCount
    const adminQueueRes = await adminSafeZonesGet(
      jsonReq("http://localhost/api/admin/safe-zones", "GET", undefined, superAdminCookie)
    );
    expect(adminQueueRes.status).toBe(200);
    const adminQueueJson = (await adminQueueRes.json()) as {
      locations: {
        id: string;
        openIssueCount: number;
        issueReports: { id: string; status: string }[];
      }[];
    };
    const queuedLoc = adminQueueJson.locations.find((l) => l.id === location.id);
    expect(queuedLoc).toBeTruthy();
    expect(queuedLoc!.openIssueCount).toBe(1);
    expect(queuedLoc!.issueReports[0].id).toBe(issue1.id);

    // Super Admin dismisses report -> facility remains VERIFIED and openIssueCount resets to 0
    const dismissRes = await moderateIssuePatch(
      jsonReq(
        `http://localhost/api/admin/safe-zones/issues/${issue1.id}`,
        "PATCH",
        {
          decision: "DISMISSED",
          reviewNote: "Confirmed with duty officer: hotline still active 24/7.",
        },
        superAdminCookie
      ),
      { params: Promise.resolve({ issueId: issue1.id }) }
    );
    expect(dismissRes.status).toBe(200);
    const dismissJson = (await dismissRes.json()) as {
      issue: { status: string };
      locationSuspended: boolean;
    };
    expect(dismissJson.issue.status).toBe("DISMISSED");
    expect(dismissJson.locationSuspended).toBe(false);

    const publicAfterDismiss = await safeZonesGet();
    const pubListAfterDismiss = (await publicAfterDismiss.json()) as {
      locations: { id: string; openIssueCount: number; availabilityStatus: string }[];
    };
    const stillVisible = pubListAfterDismiss.locations.find(
      (l) => l.id === location.id
    );
    expect(stillVisible).toBeTruthy();
    expect(stillVisible!.openIssueCount).toBe(0);
    expect(stillVisible!.availabilityStatus).toBe("VERIFIED");

    // Member reports facility closed, Super Admin resolves & suspends it from public directory
    const issueRes2 = await reportIssuePost(
      jsonReq(
        `http://localhost/api/safe-zones/${location.id}/report-issue`,
        "POST",
        {
          reason: "CLOSED_PERMANENTLY",
          details: "Resmi tutup berdasarkan pengumuman instansi terbaru.",
        },
        member.cookie
      ),
      { params: Promise.resolve({ id: location.id }) }
    );
    expect(issueRes2.status).toBe(201);
    const issue2 = ((await issueRes2.json()) as { issue: { id: string } }).issue;
    createdIssueIds.push(issue2.id);

    const suspendRes = await moderateIssuePatch(
      jsonReq(
        `http://localhost/api/admin/safe-zones/issues/${issue2.id}`,
        "PATCH",
        {
          decision: "RESOLVED",
          suspendLocation: true,
          reviewNote: "Temporarily removed pending new address verification.",
        },
        superAdminCookie
      ),
      { params: Promise.resolve({ issueId: issue2.id }) }
    );
    expect(suspendRes.status).toBe(200);
    const suspendJson = (await suspendRes.json()) as {
      issue: { status: string };
      locationSuspended: boolean;
    };
    expect(suspendJson.issue.status).toBe("RESOLVED");
    expect(suspendJson.locationSuspended).toBe(true);

    const updatedLoc = await prisma.safeZoneLocation.findUniqueOrThrow({
      where: { id: location.id },
    });
    expect(updatedLoc.status).toBe("REJECTED");
    expect(updatedLoc.lastVerifiedAt).toBeNull();

    const publicAfterSuspend = await safeZonesGet();
    const pubListAfterSuspend = (await publicAfterSuspend.json()) as {
      locations: { id: string }[];
    };
    expect(
      pubListAfterSuspend.locations.find((l) => l.id === location.id)
    ).toBeUndefined();
  });

  it("3. Handles SOS failure scenarios honestly (GPS missing, manual fallback, out-of-range responders -> UNANSWERED)", async () => {
    const member = await registerMember("sos.fail", "SOS Failure QA");

    // GPS mode without coordinates -> 400 honest rejection
    const gpsWithoutCoords = await sosCreatePost(
      jsonReq(
        "http://localhost/api/sos",
        "POST",
        {
          alertType: "SOS_NOW",
          gpsFallbackMode: "GPS",
          latitude: null,
          longitude: null,
          locationLabel: "GPS failed test",
        },
        member.cookie
      )
    );
    expect(gpsWithoutCoords.status).toBe(400);

    // MANUAL_APPROX fallback without coordinates -> UNANSWERED with zero dispatches
    const manualRes = await sosCreatePost(
      jsonReq(
        "http://localhost/api/sos",
        "POST",
        {
          alertType: "SOS_NOW",
          gpsFallbackMode: "MANUAL_APPROX",
          latitude: null,
          longitude: null,
          locationLabel: "Near campus gate (GPS denied)",
        },
        member.cookie
      )
    );
    expect(manualRes.status).toBe(201);
    const manualJson = (await manualRes.json()) as {
      session: {
        id: string;
        status: string;
        dispatchedCount: number;
        latitude: number | null;
        longitude: number | null;
        gpsFallbackMode: string;
      };
    };
    createdSosIds.push(manualJson.session.id);
    expect(manualJson.session.status).toBe("UNANSWERED");
    expect(manualJson.session.dispatchedCount).toBe(0);
    expect(manualJson.session.latitude).toBeNull();
    expect(manualJson.session.longitude).toBeNull();
    expect(manualJson.session.gpsFallbackMode).toBe("MANUAL_APPROX");

    // Cancel before testing out-of-range GPS
    await sosTransitionPost(
      jsonReq(
        `http://localhost/api/sos/${manualJson.session.id}/transition`,
        "POST",
        { nextStatus: "CANCELLED", reason: "QA cleanup" },
        member.cookie
      ),
      { params: Promise.resolve({ id: manualJson.session.id }) }
    );

    // GPS far outside responder coverage (Yogyakarta vs Jakarta responders) -> UNANSWERED
    const outOfRangeRes = await sosCreatePost(
      jsonReq(
        "http://localhost/api/sos",
        "POST",
        {
          alertType: "HELP_ALERT",
          gpsFallbackMode: "GPS",
          latitude: -7.7956,
          longitude: 110.3695,
          locationAccuracy: 20,
          locationLabel: "Out-of-range test coordinates",
        },
        member.cookie
      )
    );
    expect(outOfRangeRes.status).toBe(201);
    const outOfRangeJson = (await outOfRangeRes.json()) as {
      session: { id: string; status: string; dispatchedCount: number };
    };
    createdSosIds.push(outOfRangeJson.session.id);
    expect(outOfRangeJson.session.status).toBe("UNANSWERED");
    expect(outOfRangeJson.session.dispatchedCount).toBe(0);

    const noResponderAudit = await prisma.auditLog.findFirst({
      where: {
        actorId: member.userId,
        action: "SOS_NO_ELIGIBLE_RESPONDERS",
        resourceId: outOfRangeJson.session.id,
      },
    });
    expect(noResponderAudit).toBeTruthy();
  });

  it("4. Pentest & edge-case defenses: forged auth, malformed/oversized inputs, mass assignment, XSS/SQLi, replay 409, sibling cleanup & rate-limit audit", async () => {
    const memberA = await registerMember("pentest.a", "Pentest User A");
    const memberB = await registerMember("pentest.b", "Pentest User B");
    const memberRL = await registerMember("pentest.rl", "Pentest Rate Limit");
    const superAdminCookie = await loginCookie("superadmin@guardian.local");

    // Admin queue rejects unauthenticated (401) and non-admin (403)
    const adminUnauth = await adminSafeZonesGet(
      jsonReq("http://localhost/api/admin/safe-zones", "GET")
    );
    expect(adminUnauth.status).toBe(401);

    const adminForbidden = await adminSafeZonesGet(
      jsonReq("http://localhost/api/admin/safe-zones", "GET", undefined, memberA.cookie)
    );
    expect(adminForbidden.status).toBe(403);

    // Create one fresh verified facility and one stale (>365 days) verified facility
    const freshLoc = await prisma.safeZoneLocation.create({
      data: {
        name: `QA Pentest Fresh ${TEST_RUN_TAG}`,
        category: "HEALTHCARE",
        address: "Jl. Tamansari No. 12, Bandung",
        phone: "022-5558899",
        operatingHours: "08:00 - 17:00",
        sourceName: "Dinkes Kota Bandung",
        sourceUrl: "https://example.org/fresh-clinic",
        status: "VERIFIED",
        lastVerifiedAt: new Date(),
      },
    });
    createdSafeZoneIds.push(freshLoc.id);

    const staleLoc = await prisma.safeZoneLocation.create({
      data: {
        name: `QA Pentest Stale ${TEST_RUN_TAG}`,
        category: "HEALTHCARE",
        address: "Jl. Veteran No. 99, Bandung",
        phone: "",
        operatingHours: "",
        sourceName: "Arsip Lama",
        sourceUrl: "https://example.org/stale-clinic",
        status: "VERIFIED",
        lastVerifiedAt: new Date(Date.now() - 400 * 86_400_000),
      },
    });
    createdSafeZoneIds.push(staleLoc.id);

    // Forged session cookie -> 401
    const forgedCookieRes = await reportIssuePost(
      jsonReq(
        `http://localhost/api/safe-zones/${freshLoc.id}/report-issue`,
        "POST",
        {
          reason: "OTHER",
          details: "Forged session cookie attempt should be rejected.",
        },
        "guardian_session=forged.invalid.jwt"
      ),
      { params: Promise.resolve({ id: freshLoc.id }) }
    );
    expect(forgedCookieRes.status).toBe(401);

    // Cross-site Fetch Metadata header -> 403
    const secFetchCross = await reportIssuePost(
      jsonReq(
        `http://localhost/api/safe-zones/${freshLoc.id}/report-issue`,
        "POST",
        {
          reason: "OTHER",
          details: "Cross-site sec-fetch-site attempt should be blocked.",
        },
        memberA.cookie,
        { "sec-fetch-site": "cross-site" }
      ),
      { params: Promise.resolve({ id: freshLoc.id }) }
    );
    expect(secFetchCross.status).toBe(403);

    // Malformed JSON -> 400
    const malformedJsonRes = await reportIssuePost(
      new Request(`http://localhost/api/safe-zones/${freshLoc.id}/report-issue`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: memberA.cookie,
        },
        body: "{bad-json",
      }),
      { params: Promise.resolve({ id: freshLoc.id }) }
    );
    expect(malformedJsonRes.status).toBe(400);

    // Non-object JSON, whitespace-only details, and oversized details -> 400
    for (const badPayload of [
      null,
      [],
      { reason: "OTHER", details: "        " },
      { reason: "OTHER", details: "x".repeat(601) },
    ]) {
      const badRes = await reportIssuePost(
        jsonReq(
          `http://localhost/api/safe-zones/${freshLoc.id}/report-issue`,
          "POST",
          badPayload,
          memberA.cookie
        ),
        { params: Promise.resolve({ id: freshLoc.id }) }
      );
      expect(badRes.status).toBe(400);
    }

    // Stale (>365 days) facility cannot be reported -> 404
    const staleRes = await reportIssuePost(
      jsonReq(
        `http://localhost/api/safe-zones/${staleLoc.id}/report-issue`,
        "POST",
        {
          reason: "CLOSED_PERMANENTLY",
          details: "Trying to flag a facility already hidden as stale.",
        },
        memberA.cookie
      ),
      { params: Promise.resolve({ id: staleLoc.id }) }
    );
    expect(staleRes.status).toBe(404);

    // Mass assignment + XSS/SQLi strings are stored safely as plain text with forced OPEN status & own userId
    const xssDetails = "<script>alert(1)</script> ' OR 1=1 -- masih tutup";
    const sqliCorrection = "'; DROP TABLE SafeZoneLocation; --";
    const massAssignRes = await reportIssuePost(
      jsonReq(
        `http://localhost/api/safe-zones/${freshLoc.id}/report-issue`,
        "POST",
        {
          reason: "OTHER",
          details: xssDetails,
          suggestedCorrection: sqliCorrection,
          status: "RESOLVED",
          reportedById: memberB.userId,
          reviewedById: memberB.userId,
        },
        memberA.cookie
      ),
      { params: Promise.resolve({ id: freshLoc.id }) }
    );
    expect(massAssignRes.status).toBe(201);
    const massAssignJson = (await massAssignRes.json()) as {
      issue: { id: string; status: string; details: string; suggestedCorrection: string };
    };
    createdIssueIds.push(massAssignJson.issue.id);
    expect(massAssignJson.issue.status).toBe("OPEN");
    expect(massAssignJson.issue.details).toBe(xssDetails);

    const dbIssueA = await prisma.safeZoneIssueReport.findUniqueOrThrow({
      where: { id: massAssignJson.issue.id },
    });
    expect(dbIssueA.reportedById).toBe(memberA.userId);
    expect(dbIssueA.reviewedById).toBeNull();

    // Member B opens a sibling report on the same facility
    const siblingRes = await reportIssuePost(
      jsonReq(
        `http://localhost/api/safe-zones/${freshLoc.id}/report-issue`,
        "POST",
        {
          reason: "PHONE_INACTIVE",
          details: "Sibling report: phone line returns busy/disconnected.",
        },
        memberB.cookie
      ),
      { params: Promise.resolve({ id: freshLoc.id }) }
    );
    expect(siblingRes.status).toBe(201);
    const siblingJson = (await siblingRes.json()) as { issue: { id: string } };
    createdIssueIds.push(siblingJson.issue.id);

    // Super Admin resolves & suspends via issue A -> closes sibling issue B too
    const suspendRes = await moderateIssuePatch(
      jsonReq(
        `http://localhost/api/admin/safe-zones/issues/${massAssignJson.issue.id}`,
        "PATCH",
        {
          decision: "RESOLVED",
          suspendLocation: true,
          reviewNote: "Facility closed; resolving all open flags.",
        },
        superAdminCookie
      ),
      { params: Promise.resolve({ issueId: massAssignJson.issue.id }) }
    );
    expect(suspendRes.status).toBe(200);

    const siblingAfter = await prisma.safeZoneIssueReport.findUniqueOrThrow({
      where: { id: siblingJson.issue.id },
    });
    expect(siblingAfter.status).toBe("RESOLVED");

    // Replay moderation on already-resolved issue -> 409 Conflict
    const replayRes = await moderateIssuePatch(
      jsonReq(
        `http://localhost/api/admin/safe-zones/issues/${massAssignJson.issue.id}`,
        "PATCH",
        { decision: "DISMISSED", reviewNote: "Replay attempt" },
        superAdminCookie
      ),
      { params: Promise.resolve({ issueId: massAssignJson.issue.id }) }
    );
    expect(replayRes.status).toBe(409);

    // Rate limit enforcement: 11th request from memberRL triggers 429 + RATE_LIMITED audit log
    const rlLoc = await prisma.safeZoneLocation.create({
      data: {
        name: `QA Rate Limit Facility ${TEST_RUN_TAG}`,
        category: "SECURITY_POST",
        address: "Jl. Asia Afrika No. 1, Bandung",
        sourceName: "Portal Resmi",
        sourceUrl: "https://example.org/rl-post",
        status: "VERIFIED",
        lastVerifiedAt: new Date(),
      },
    });
    createdSafeZoneIds.push(rlLoc.id);

    for (let i = 1; i <= 10; i += 1) {
      const attempt = await reportIssuePost(
        jsonReq(
          `http://localhost/api/safe-zones/${rlLoc.id}/report-issue`,
          "POST",
          {
            reason: "WRONG_HOURS",
            details: `Rate limit probe attempt number ${i} from tester.`,
          },
          memberRL.cookie
        ),
        { params: Promise.resolve({ id: rlLoc.id }) }
      );
      if (i === 1) {
        expect(attempt.status).toBe(201);
        const created = (await attempt.json()) as { issue: { id: string } };
        createdIssueIds.push(created.issue.id);
      } else {
        expect(attempt.status).toBe(409);
      }
    }

    const throttledRes = await reportIssuePost(
      jsonReq(
        `http://localhost/api/safe-zones/${rlLoc.id}/report-issue`,
        "POST",
        {
          reason: "WRONG_HOURS",
          details: "Eleventh request should hit hourly rate limit.",
        },
        memberRL.cookie
      ),
      { params: Promise.resolve({ id: rlLoc.id }) }
    );
    expect(throttledRes.status).toBe(429);

    const rlAudit = await prisma.auditLog.findFirst({
      where: {
        actorId: memberRL.userId,
        action: "SAFE_ZONE_ISSUE_RATE_LIMITED",
        resourceId: rlLoc.id,
        outcome: "RATE_LIMITED",
      },
    });
    expect(rlAudit).toBeTruthy();
  });
});
