import { prisma } from "./prisma";
import {
  ACTIVE_SOS_STATUSES,
  AlertType,
  DEFAULT_RESPONDER_SEARCH_RADIUS_KM,
  MAX_DISPATCH_RESPONDERS,
  SOS_TRANSITIONS,
  SOS_TTL_MINUTES,
  SosStatus,
  TERMINAL_SOS_STATUSES,
} from "./constants";
import {
  calculateDistanceMeters,
  formatApproxDistance,
  isValidCoordinates,
} from "./geo";
import { logAudit } from "./audit";
import { AuthUser, isVerifiedResponder, verifyPassword } from "./auth";
import { canStaffAccessScope } from "./scope";

export interface LocationBreadcrumb {
  lat: number;
  lng: number;
  accuracy: number | null;
  ts: string;
}

const MAX_TRAIL_POINTS = 25;
const DURESS_TTL_MINUTES = 120;
const SIGNAL_STALE_MS = 90_000;

export function parseLocationTrail(raw: string | null | undefined): LocationBreadcrumb[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LocationBreadcrumb =>
        Boolean(item) &&
        typeof (item as LocationBreadcrumb).lat === "number" &&
        typeof (item as LocationBreadcrumb).lng === "number" &&
        typeof (item as LocationBreadcrumb).ts === "string"
    );
  } catch {
    return [];
  }
}

/**
 * Configurable platform search radius for geo-based responder discovery.
 * Responders are discovered by distance only — never by institution/campus.
 */
export function getResponderSearchRadiusKm(): number {
  const configured = Number(process.env.RESPONDER_SEARCH_RADIUS_KM);
  if (Number.isFinite(configured) && configured > 0) {
    return Math.min(configured, 50);
  }
  return DEFAULT_RESPONDER_SEARCH_RADIUS_KM;
}

export class SosError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function assertValidSosTransition(from: SosStatus, to: SosStatus) {
  const allowed = SOS_TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) {
    throw new SosError(
      `Invalid SOS state transition from ${from} to ${to}`,
      409
    );
  }
}

/**
 * Transitions expired non-terminal SOS sessions to EXPIRED and closes location sharing.
 */
export async function expireStaleSosSessions() {
  const now = new Date();
  const stale = await prisma.sosSession.findMany({
    where: {
      status: { in: [...ACTIVE_SOS_STATUSES] },
      expiresAt: { lte: now },
    },
    select: { id: true, status: true },
  });

  for (const s of stale) {
    await prisma.$transaction([
      prisma.sosSession.update({
        where: { id: s.id },
        data: {
          status: "EXPIRED",
          locationSharingEndedAt: now,
          endedReason: "TTL_EXPIRED",
        },
      }),
      prisma.sosDispatch.updateMany({
        where: { sosSessionId: s.id, status: { in: ["NOTIFIED", "ACCEPTED"] } },
        data: { status: "REVOKED" },
      }),
    ]);

    await logAudit({
      actorId: null,
      action: "SOS_AUTO_EXPIRED",
      resourceType: "SosSession",
      resourceId: s.id,
      outcome: "SUCCESS",
      metadata: { previousStatus: s.status },
    });
  }
}

/**
 * Server-side dead-man's switch: converts overdue SafetyCheckIn timers into
 * active ESCALATED SOS alerts using the last recorded coordinates.
 */
export async function processOverdueSafetyCheckIns() {
  const now = new Date();
  const overdue = await prisma.safetyCheckIn.findMany({
    where: {
      status: "ACTIVE",
      dueAt: { lte: now },
    },
    take: 25,
  });

  for (const checkIn of overdue) {
    const claimed = await prisma.safetyCheckIn.updateMany({
      where: { id: checkIn.id, status: "ACTIVE" },
      data: { status: "TRIGGERED", completedAt: now },
    });
    if (claimed.count === 0) continue;

    const existingActive = await prisma.sosSession.findFirst({
      where: {
        userId: checkIn.userId,
        status: { in: [...ACTIVE_SOS_STATUSES] },
      },
      select: { id: true, status: true },
    });

    if (existingActive) {
      if (existingActive.status !== "ESCALATED") {
        await prisma.sosSession.update({
          where: { id: existingActive.id },
          data: { status: "ESCALATED" },
        });
      }
      await prisma.safetyCheckIn.update({
        where: { id: checkIn.id },
        data: { triggeredSosId: existingActive.id },
      });
      continue;
    }

    const hasCoords = isValidCoordinates(checkIn.latitude, checkIn.longitude);
    const initialTrail: LocationBreadcrumb[] = hasCoords
      ? [
          {
            lat: checkIn.latitude!,
            lng: checkIn.longitude!,
            accuracy: null,
            ts: now.toISOString(),
          },
        ]
      : [];

    const sos = await prisma.sosSession.create({
      data: {
        userId: checkIn.userId,
        alertType: "SOS_NOW",
        status: "ESCALATED",
        latitude: hasCoords ? checkIn.latitude! : null,
        longitude: hasCoords ? checkIn.longitude! : null,
        locationLabel:
          checkIn.locationLabel ||
          checkIn.note ||
          "Auto-escalated from overdue Safety Check-In Timer",
        gpsFallbackMode: hasCoords ? "GPS" : "MANUAL_APPROX",
        expiresAt: new Date(now.getTime() + DURESS_TTL_MINUTES * 60 * 1000),
        lastLocationAt: hasCoords ? now : null,
        locationTrailJson: JSON.stringify(initialTrail),
        silentMode: true,
      },
    });

    if (hasCoords) {
      const eligibleResponders = await prisma.responderProfile.findMany({
        where: {
          verificationStatus: "VERIFIED",
          isAvailable: true,
          userId: { not: checkIn.userId },
        },
        select: { userId: true, baseLat: true, baseLng: true, radiusKm: true },
      });
      const platformRadiusKm = getResponderSearchRadiusKm();
      const matched: { responderUserId: string; distanceMeters: number }[] = [];
      for (const r of eligibleResponders) {
        if (!isValidCoordinates(r.baseLat, r.baseLng)) continue;
        const dist = calculateDistanceMeters(
          checkIn.latitude!,
          checkIn.longitude!,
          r.baseLat,
          r.baseLng
        );
        const effectiveRadiusKm = Math.min(
          platformRadiusKm,
          r.radiusKm > 0 ? r.radiusKm : platformRadiusKm
        );
        if (dist <= effectiveRadiusKm * 1000) {
          matched.push({ responderUserId: r.userId, distanceMeters: dist });
        }
      }
      matched.sort((a, b) => a.distanceMeters - b.distanceMeters);
      const selected = matched.slice(0, MAX_DISPATCH_RESPONDERS);
      if (selected.length > 0) {
        await prisma.$transaction([
          prisma.sosDispatch.createMany({
            data: selected.map((m) => ({
              sosSessionId: sos.id,
              responderUserId: m.responderUserId,
              approxDistanceMeters: m.distanceMeters,
              status: "NOTIFIED",
            })),
          }),
          prisma.sosSession.update({
            where: { id: sos.id },
            data: { dispatchedCount: selected.length },
          }),
        ]);
      }
    }

    await prisma.safetyCheckIn.update({
      where: { id: checkIn.id },
      data: { triggeredSosId: sos.id },
    });

    await logAudit({
      actorId: null,
      action: "SAFETY_CHECKIN_AUTO_ESCALATED",
      resourceType: "SosSession",
      resourceId: sos.id,
      outcome: "SUCCESS",
      metadata: { checkInId: checkIn.id, hasCoords },
    });
  }
}

export async function createAndDispatchSos(params: {
  user: AuthUser;
  alertType: AlertType;
  latitude?: number | null;
  longitude?: number | null;
  locationAccuracy?: number | null;
  locationLabel?: string;
  gpsFallbackMode: "GPS" | "MANUAL_APPROX" | "OFFLINE_GUIDANCE";
  silentMode?: boolean;
}) {
  await expireStaleSosSessions();
  await processOverdueSafetyCheckIns();

  const existingActive = await prisma.sosSession.findFirst({
    where: {
      userId: params.user.id,
      status: { in: [...ACTIVE_SOS_STATUSES] },
    },
  });

  if (existingActive) {
    throw new SosError(
      "You already have an active SOS session. Update or cancel it before creating another.",
      409
    );
  }

  const hasCoords = isValidCoordinates(params.latitude, params.longitude);
  if (params.gpsFallbackMode === "GPS" && !hasCoords) {
    throw new SosError(
      "Valid GPS coordinates are required in GPS mode. Switch to manual landmark fallback if GPS is unavailable.",
      400
    );
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + SOS_TTL_MINUTES * 60 * 1000);
  const initialTrail: LocationBreadcrumb[] = hasCoords
    ? [
        {
          lat: params.latitude!,
          lng: params.longitude!,
          accuracy:
            typeof params.locationAccuracy === "number"
              ? params.locationAccuracy
              : null,
          ts: now.toISOString(),
        },
      ]
    : [];

  const created = await prisma.sosSession.create({
    data: {
      userId: params.user.id,
      alertType: params.alertType,
      status: "CREATED",
      latitude: hasCoords ? params.latitude! : null,
      longitude: hasCoords ? params.longitude! : null,
      locationAccuracy:
        typeof params.locationAccuracy === "number" ? params.locationAccuracy : null,
      locationLabel: (params.locationLabel ?? "").trim().slice(0, 180),
      gpsFallbackMode: params.gpsFallbackMode,
      expiresAt,
      lastLocationAt: hasCoords ? now : null,
      locationTrailJson: JSON.stringify(initialTrail),
      silentMode: Boolean(params.silentMode),
    },
  });

  await logAudit({
    actorId: params.user.id,
    action: "SOS_CREATED",
    resourceType: "SosSession",
    resourceId: created.id,
    outcome: "SUCCESS",
    metadata: {
      alertType: params.alertType,
      gpsFallbackMode: params.gpsFallbackMode,
      silentMode: Boolean(params.silentMode),
    },
  });

  assertValidSosTransition("CREATED", "DISPATCHING");
  await prisma.sosSession.update({
    where: { id: created.id },
    data: { status: "DISPATCHING" },
  });

  const eligibleResponders = await prisma.responderProfile.findMany({
    where: {
      verificationStatus: "VERIFIED",
      isAvailable: true,
      userId: { not: params.user.id },
    },
    include: {
      user: { select: { id: true, name: true, institutionScope: true } },
    },
  });

  const matched: { responderUserId: string; distanceMeters: number }[] = [];
  const platformRadiusKm = getResponderSearchRadiusKm();

  if (hasCoords) {
    for (const r of eligibleResponders) {
      if (!isValidCoordinates(r.baseLat, r.baseLng)) continue;
      const dist = calculateDistanceMeters(
        params.latitude!,
        params.longitude!,
        r.baseLat,
        r.baseLng
      );
      const effectiveRadiusKm = Math.min(
        platformRadiusKm,
        r.radiusKm > 0 ? r.radiusKm : platformRadiusKm
      );
      if (dist <= effectiveRadiusKm * 1000) {
        matched.push({ responderUserId: r.userId, distanceMeters: dist });
      }
    }
  }

  matched.sort((a, b) => a.distanceMeters - b.distanceMeters);
  const selected = matched.slice(0, MAX_DISPATCH_RESPONDERS);

  if (selected.length === 0) {
    assertValidSosTransition("DISPATCHING", "UNANSWERED");
    const unanswered = await prisma.sosSession.update({
      where: { id: created.id },
      data: { status: "UNANSWERED", dispatchedCount: 0 },
      include: {
        dispatches: true,
        acceptedByResponder: { select: { id: true, name: true } },
        communityAcks: { select: { userId: true, actionType: true } },
      },
    });
    await logAudit({
      actorId: params.user.id,
      action: "SOS_NO_ELIGIBLE_RESPONDERS",
      resourceType: "SosSession",
      resourceId: created.id,
      outcome: "SUCCESS",
      metadata: {
        fallbackMode: params.gpsFallbackMode,
        reason: hasCoords
          ? "NO_VERIFIED_AVAILABLE_RESPONDER_IN_RADIUS"
          : "NO_CONSENTED_COORDINATES_FOR_GEO_DISCOVERY",
        searchRadiusKm: platformRadiusKm,
      },
    });
    return unanswered;
  }

  assertValidSosTransition("DISPATCHING", "RESPONDER_NOTIFIED");
  await prisma.$transaction([
    prisma.sosDispatch.createMany({
      data: selected.map((m) => ({
        sosSessionId: created.id,
        responderUserId: m.responderUserId,
        approxDistanceMeters: m.distanceMeters,
        status: "NOTIFIED",
      })),
    }),
    prisma.sosSession.update({
      where: { id: created.id },
      data: {
        status: "RESPONDER_NOTIFIED",
        dispatchedCount: selected.length,
      },
    }),
  ]);

  await logAudit({
    actorId: params.user.id,
    action: "SOS_DISPATCHED",
    resourceType: "SosSession",
    resourceId: created.id,
    outcome: "SUCCESS",
    metadata: { dispatchedCount: selected.length },
  });

  return prisma.sosSession.findUniqueOrThrow({
    where: { id: created.id },
    include: {
      dispatches: true,
      acceptedByResponder: { select: { id: true, name: true } },
      communityAcks: { select: { userId: true, actionType: true } },
    },
  });
}

export async function updateSosLiveLocation(params: {
  sosId: string;
  actor: AuthUser;
  latitude: number;
  longitude: number;
  locationAccuracy?: number | null;
  locationLabel?: string;
}) {
  await expireStaleSosSessions();

  const session = await prisma.sosSession.findUnique({
    where: { id: params.sosId },
  });
  if (!session) throw new SosError("SOS session not found.", 404);
  if (session.userId !== params.actor.id) {
    throw new SosError("Only the SOS requester can update live coordinates.", 403);
  }
  if (TERMINAL_SOS_STATUSES.has(session.status as SosStatus)) {
    throw new SosError("SOS session is already closed.", 409);
  }

  const now = new Date();
  const existingTrail = parseLocationTrail(session.locationTrailJson);
  const nextTrail = [
    ...existingTrail,
    {
      lat: params.latitude,
      lng: params.longitude,
      accuracy:
        typeof params.locationAccuracy === "number"
          ? params.locationAccuracy
          : null,
      ts: now.toISOString(),
    },
  ].slice(-MAX_TRAIL_POINTS);

  return prisma.sosSession.update({
    where: { id: params.sosId },
    data: {
      latitude: params.latitude,
      longitude: params.longitude,
      locationAccuracy:
        typeof params.locationAccuracy === "number"
          ? params.locationAccuracy
          : session.locationAccuracy,
      ...(params.locationLabel
        ? { locationLabel: params.locationLabel.trim().slice(0, 180) }
        : {}),
      lastLocationAt: now,
      locationTrailJson: JSON.stringify(nextTrail),
    },
    include: {
      dispatches: true,
      acceptedByResponder: { select: { id: true, name: true } },
      communityAcks: { select: { userId: true, actionType: true } },
    },
  });
}

export async function responderRespondToSos(params: {
  sosId: string;
  responder: AuthUser;
  decision: "ACCEPTED" | "DECLINED" | "UNABLE";
}) {
  await expireStaleSosSessions();

  if (!isVerifiedResponder(params.responder)) {
    await logAudit({
      actorId: params.responder.id,
      action: "SOS_RESPOND_UNAUTHORIZED_UNVERIFIED",
      resourceType: "SosSession",
      resourceId: params.sosId,
      outcome: "DENIED",
    });
    throw new SosError(
      "Only administrator-verified responders can respond to SOS alerts.",
      403
    );
  }

  const dispatch = await prisma.sosDispatch.findUnique({
    where: {
      sosSessionId_responderUserId: {
        sosSessionId: params.sosId,
        responderUserId: params.responder.id,
      },
    },
  });

  if (!dispatch) {
    await logAudit({
      actorId: params.responder.id,
      action: "SOS_RESPOND_IDOR_DENIED",
      resourceType: "SosSession",
      resourceId: params.sosId,
      outcome: "DENIED",
    });
    throw new SosError("You are not dispatched to this SOS session.", 403);
  }

  const session = await prisma.sosSession.findUnique({
    where: { id: params.sosId },
  });
  if (!session) throw new SosError("SOS session not found.", 404);

  if (TERMINAL_SOS_STATUSES.has(session.status as SosStatus)) {
    throw new SosError(`SOS session is already ${session.status}.`, 409);
  }

  if (params.decision === "DECLINED" || params.decision === "UNABLE") {
    await prisma.sosDispatch.update({
      where: { id: dispatch.id },
      data: { status: params.decision, respondedAt: new Date() },
    });

    const remaining = await prisma.sosDispatch.count({
      where: {
        sosSessionId: params.sosId,
        status: { in: ["NOTIFIED", "ACCEPTED"] },
      },
    });

    if (remaining === 0 && session.status === "RESPONDER_NOTIFIED") {
      assertValidSosTransition("RESPONDER_NOTIFIED", "UNANSWERED");
      await prisma.sosSession.update({
        where: { id: params.sosId },
        data: { status: "UNANSWERED" },
      });
    }

    await logAudit({
      actorId: params.responder.id,
      action: `SOS_DISPATCH_${params.decision}`,
      resourceType: "SosSession",
      resourceId: params.sosId,
      outcome: "SUCCESS",
    });

    return prisma.sosSession.findUniqueOrThrow({
      where: { id: params.sosId },
      include: {
        dispatches: true,
        acceptedByResponder: { select: { id: true, name: true } },
        communityAcks: { select: { userId: true, actionType: true } },
      },
    });
  }

  assertValidSosTransition(session.status as SosStatus, "ACCEPTED");

  const claimed = await prisma.sosSession.updateMany({
    where: {
      id: params.sosId,
      acceptedByResponderId: null,
      status: { in: ["RESPONDER_NOTIFIED", "ESCALATED"] },
    },
    data: {
      status: "ACCEPTED",
      acceptedByResponderId: params.responder.id,
    },
  });

  if (claimed.count === 0) {
    throw new SosError(
      "This SOS session has already been accepted by another verified responder or closed.",
      409
    );
  }

  await prisma.$transaction([
    prisma.sosDispatch.update({
      where: { id: dispatch.id },
      data: { status: "ACCEPTED", respondedAt: new Date() },
    }),
    prisma.sosDispatch.updateMany({
      where: {
        sosSessionId: params.sosId,
        responderUserId: { not: params.responder.id },
        status: "NOTIFIED",
      },
      data: { status: "REVOKED" },
    }),
  ]);

  await logAudit({
    actorId: params.responder.id,
    action: "SOS_ACCEPTED",
    resourceType: "SosSession",
    resourceId: params.sosId,
    outcome: "SUCCESS",
  });

  return prisma.sosSession.findUniqueOrThrow({
    where: { id: params.sosId },
    include: {
      dispatches: true,
      acceptedByResponder: { select: { id: true, name: true } },
      communityAcks: { select: { userId: true, actionType: true } },
    },
  });
}

export async function transitionSosStatus(params: {
  sosId: string;
  actor: AuthUser;
  nextStatus: SosStatus;
  reason?: string;
  pin?: string;
}) {
  await expireStaleSosSessions();

  const session = await prisma.sosSession.findUnique({
    where: { id: params.sosId },
  });
  if (!session) throw new SosError("SOS session not found.", 404);

  const isCreator = session.userId === params.actor.id;
  const isAcceptor =
    session.acceptedByResponderId === params.actor.id &&
    isVerifiedResponder(params.actor);
  const isAdmin = params.actor.role === "SUPER_ADMIN";
  const isTrustedContact = !isCreator
    ? Boolean(
        await prisma.trustedContact.findUnique({
          where: {
            ownerId_contactUserId: {
              ownerId: session.userId,
              contactUserId: params.actor.id,
            },
          },
          select: { id: true },
        })
      )
    : false;

  if (params.nextStatus === "CANCELLED" && !(isCreator || isAdmin)) {
    await logAudit({
      actorId: params.actor.id,
      action: "SOS_CANCEL_DENIED",
      resourceType: "SosSession",
      resourceId: params.sosId,
      outcome: "DENIED",
    });
    throw new SosError("Only the SOS creator or an administrator can cancel.", 403);
  }

  if (
    params.nextStatus === "ASSISTANCE_IN_PROGRESS" &&
    !(isAcceptor || isAdmin)
  ) {
    throw new SosError(
      "Only the accepted verified responder can start active assistance.",
      403
    );
  }

  if (
    params.nextStatus === "RESOLVED" &&
    !(isCreator || isAcceptor || isTrustedContact || isAdmin)
  ) {
    throw new SosError("Unauthorized to resolve this SOS session.", 403);
  }

  if (
    params.nextStatus === "ESCALATED" &&
    !(isCreator || isAcceptor || isTrustedContact || isAdmin)
  ) {
    throw new SosError("Unauthorized to escalate this SOS session.", 403);
  }

  if (
    isCreator &&
    (params.nextStatus === "CANCELLED" || params.nextStatus === "RESOLVED") &&
    !TERMINAL_SOS_STATUSES.has(session.status as SosStatus)
  ) {
    const ownerPins = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { safePinHash: true, duressPinHash: true },
    });

    if (ownerPins?.safePinHash) {
      if (!params.pin) {
        throw new SosError(
          "Safety PIN is required to end this SOS session.",
          400
        );
      }

      if (
        ownerPins.duressPinHash &&
        verifyPassword(params.pin, ownerPins.duressPinHash)
      ) {
        const now = new Date();
        const extendedExpiry = new Date(
          Math.max(
            session.expiresAt.getTime(),
            now.getTime() + DURESS_TTL_MINUTES * 60 * 1000
          )
        );
        const duressUpdated = await prisma.sosSession.update({
          where: { id: params.sosId },
          data: {
            duressTriggered: true,
            duressTriggeredAt: now,
            status: "ESCALATED",
            expiresAt: extendedExpiry,
            silentMode: true,
          },
          include: {
            dispatches: true,
            acceptedByResponder: { select: { id: true, name: true } },
            communityAcks: { select: { userId: true, actionType: true } },
          },
        });

        await logAudit({
          actorId: params.actor.id,
          action: "SOS_DURESS_TRIGGERED",
          resourceType: "SosSession",
          resourceId: params.sosId,
          outcome: "SUCCESS",
          metadata: { previousStatus: session.status, extendedMinutes: DURESS_TTL_MINUTES },
        });

        return duressUpdated;
      }

      if (!verifyPassword(params.pin, ownerPins.safePinHash)) {
        await logAudit({
          actorId: params.actor.id,
          action: "SOS_PIN_DENIED",
          resourceType: "SosSession",
          resourceId: params.sosId,
          outcome: "DENIED",
        });
        throw new SosError("Incorrect safety PIN.", 403);
      }
    }
  }

  assertValidSosTransition(session.status as SosStatus, params.nextStatus);

  const isTerminal = TERMINAL_SOS_STATUSES.has(params.nextStatus);
  const now = new Date();

  const updated = await prisma.sosSession.update({
    where: { id: params.sosId },
    data: {
      status: params.nextStatus,
      ...(isTerminal
        ? {
            locationSharingEndedAt: now,
            endedReason: params.reason || params.nextStatus,
          }
        : {}),
    },
    include: {
      dispatches: true,
      acceptedByResponder: { select: { id: true, name: true } },
      communityAcks: { select: { userId: true, actionType: true } },
    },
  });

  if (isTerminal) {
    await prisma.sosDispatch.updateMany({
      where: {
        sosSessionId: params.sosId,
        status: { in: ["NOTIFIED", "ACCEPTED"] },
      },
      data: { status: "REVOKED" },
    });
  }

  await logAudit({
    actorId: params.actor.id,
    action: `SOS_TRANSITION_${params.nextStatus}`,
    resourceType: "SosSession",
    resourceId: params.sosId,
    outcome: "SUCCESS",
    metadata: { from: session.status, to: params.nextStatus },
  });

  return updated;
}

export function serializeSosForViewer(
  session: {
    id: string;
    userId: string;
    alertType: string;
    status: string;
    latitude: number | null;
    longitude: number | null;
    locationAccuracy: number | null;
    locationLabel: string;
    gpsFallbackMode: string;
    expiresAt: Date;
    locationSharingEndedAt: Date | null;
    endedReason: string | null;
    acceptedByResponderId: string | null;
    dispatchedCount: number;
    duressTriggered?: boolean;
    duressTriggeredAt?: Date | null;
    lastLocationAt?: Date | null;
    locationTrailJson?: string;
    silentMode?: boolean;
    createdAt: Date;
    updatedAt: Date;
    dispatches?: {
      responderUserId: string;
      status: string;
      approxDistanceMeters: number;
    }[];
    acceptedByResponder?: { id: string; name: string } | null;
    communityAcks?: { userId: string; actionType: string }[];
    user?: { name: string; institutionScope?: string };
  },
  viewer: AuthUser,
  options?: { isTrustedContact?: boolean }
) {
  const isCreator = session.userId === viewer.id;
  const isAdmin =
    viewer.role === "SUPER_ADMIN" &&
    canStaffAccessScope(
      viewer.role,
      viewer.institutionScope,
      session.user?.institutionScope
    );
  const myDispatch = session.dispatches?.find(
    (d) => d.responderUserId === viewer.id
  );
  const isActive = !TERMINAL_SOS_STATUSES.has(session.status as SosStatus);
  const isTrustedContactViewer = Boolean(options?.isTrustedContact);
  const isTrustedContact = isTrustedContactViewer && isActive;

  const isAuthorizedAcceptedResponder =
    isVerifiedResponder(viewer) &&
    session.acceptedByResponderId === viewer.id &&
    isActive;

  const isAuthorizedNotifiedResponder =
    isVerifiedResponder(viewer) &&
    myDispatch?.status === "NOTIFIED" &&
    isActive;

  if (
    !isCreator &&
    !isAdmin &&
    !isTrustedContactViewer &&
    !isAuthorizedAcceptedResponder &&
    !isAuthorizedNotifiedResponder
  ) {
    return null;
  }

  if (session.duressTriggered && isCreator && !isAdmin) {
    return {
      id: session.id,
      alertType: session.alertType,
      status: "CANCELLED",
      gpsFallbackMode: session.gpsFallbackMode,
      locationLabel: session.locationLabel,
      latitude: null,
      longitude: null,
      locationAccuracy: null,
      locationSharingActive: false,
      locationSharingEndedAt: session.duressTriggeredAt ?? session.updatedAt,
      endedReason: "Cancelled by requester",
      approxDistanceText: null,
      myDispatchStatus: null,
      dispatchOutcome: "NOT_DISPATCHED",
      acceptedByResponderName: null,
      dispatchedCount: session.dispatchedCount,
      communityHelpersCount: 0,
      duressActive: false,
      silentMode: Boolean(session.silentMode),
      lastLocationAt: null,
      signalStale: false,
      locationTrail: [] as LocationBreadcrumb[],
      expiresAt: session.expiresAt,
      createdAt: session.createdAt,
    };
  }

  const canSeeExactCoords =
    isActive && (isCreator || isTrustedContact || isAuthorizedAcceptedResponder);

  const trail = canSeeExactCoords
    ? parseLocationTrail(session.locationTrailJson)
    : [];
  const lastLoc = session.lastLocationAt ?? (session.latitude !== null ? session.createdAt : null);
  const signalStale =
    Boolean(isActive && lastLoc && Date.now() - lastLoc.getTime() > SIGNAL_STALE_MS);

  return {
    id: session.id,
    alertType: session.alertType,
    status: session.status,
    gpsFallbackMode: session.gpsFallbackMode,
    locationLabel:
      isActive || isCreator
        ? session.locationLabel
        : "[Ended — Location cleared]",
    latitude: canSeeExactCoords ? session.latitude : null,
    longitude: canSeeExactCoords ? session.longitude : null,
    locationAccuracy: canSeeExactCoords ? session.locationAccuracy : null,
    locationSharingActive: isActive && session.locationSharingEndedAt === null,
    locationSharingEndedAt: session.locationSharingEndedAt,
    endedReason: session.endedReason,
    approxDistanceText: myDispatch
      ? formatApproxDistance(myDispatch.approxDistanceMeters)
      : null,
    myDispatchStatus: myDispatch?.status ?? null,
    dispatchOutcome:
      session.status === "UNANSWERED"
        ? "NO_ELIGIBLE_RESPONDER_AVAILABLE"
        : session.dispatchedCount > 0
        ? "DISPATCHED"
        : "NOT_DISPATCHED",
    acceptedByResponderName: session.acceptedByResponder?.name ?? null,
    dispatchedCount: session.dispatchedCount,
    communityHelpersCount: session.communityAcks?.length ?? 0,
    duressActive: Boolean(session.duressTriggered && !isCreator),
    silentMode: Boolean(session.silentMode),
    lastLocationAt: canSeeExactCoords ? lastLoc : null,
    signalStale,
    locationTrail: trail,
    requesterName: isTrustedContact ? session.user?.name ?? null : undefined,
    expiresAt: session.expiresAt,
    createdAt: session.createdAt,
  };
}

export async function getNearbyCommunityAlertsForUser(viewer: AuthUser) {
  await expireStaleSosSessions();
  await processOverdueSafetyCheckIns();

  const prefs = await prisma.user.findUnique({
    where: { id: viewer.id },
    select: {
      nearbyAlertsEnabled: true,
      nearbyBaseLat: true,
      nearbyBaseLng: true,
      nearbyRadiusKm: true,
    },
  });

  if (
    !prefs?.nearbyAlertsEnabled ||
    !isValidCoordinates(prefs.nearbyBaseLat, prefs.nearbyBaseLng)
  ) {
    return [];
  }

  const activeSessions = await prisma.sosSession.findMany({
    where: {
      status: { in: [...ACTIVE_SOS_STATUSES] },
      userId: { not: viewer.id },
      duressTriggered: false,
      latitude: { not: null },
      longitude: { not: null },
    },
    orderBy: { createdAt: "desc" },
    take: 30,
    include: {
      communityAcks: { select: { userId: true, actionType: true } },
    },
  });

  const maxRadiusMeters = Math.min(15, Math.max(0.5, prefs.nearbyRadiusKm)) * 1000;
  const results = [];

  for (const s of activeSessions) {
    if (!isValidCoordinates(s.latitude, s.longitude)) continue;
    const distanceMeters = calculateDistanceMeters(
      prefs.nearbyBaseLat!,
      prefs.nearbyBaseLng!,
      s.latitude!,
      s.longitude!
    );
    if (distanceMeters > maxRadiusMeters) continue;

    const myAck = s.communityAcks.find((a) => a.userId === viewer.id);
    const coarseArea =
      s.locationLabel && !/^GPS\s*\(/i.test(s.locationLabel)
        ? s.locationLabel
        : "Nearby community area";

    results.push({
      id: s.id,
      alertType: s.alertType,
      status: s.status,
      approxDistanceMeters: distanceMeters,
      approxDistanceText: formatApproxDistance(distanceMeters),
      coarseAreaLabel: coarseArea,
      helpersCount: s.communityAcks.length,
      acknowledgedByMe: Boolean(myAck),
      myActionType: myAck?.actionType ?? null,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
    });
  }

  return results.sort((a, b) => a.approxDistanceMeters - b.approxDistanceMeters);
}

export async function getTrustedContactAlertsForUser(viewer: AuthUser) {
  await expireStaleSosSessions();
  await processOverdueSafetyCheckIns();

  const links = await prisma.trustedContact.findMany({
    where: { contactUserId: viewer.id },
    select: { ownerId: true, relationship: true },
  });
  if (links.length === 0) return [];

  const relationshipByOwner = new Map(links.map((l) => [l.ownerId, l.relationship]));
  const ownerIds = links.map((l) => l.ownerId);

  const sessions = await prisma.sosSession.findMany({
    where: {
      userId: { in: ownerIds },
      status: { in: [...ACTIVE_SOS_STATUSES] },
    },
    orderBy: [{ duressTriggered: "desc" }, { createdAt: "desc" }],
    include: {
      user: { select: { name: true, institutionScope: true } },
      dispatches: true,
      acceptedByResponder: { select: { id: true, name: true } },
      communityAcks: { select: { userId: true, actionType: true } },
    },
  });

  return sessions
    .map((s) => {
      const serialized = serializeSosForViewer(s, viewer, {
        isTrustedContact: true,
      });
      if (!serialized) return null;
      return {
        ...serialized,
        relationship: relationshipByOwner.get(s.userId) ?? "FAMILY",
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
}
