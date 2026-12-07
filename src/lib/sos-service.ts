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
import { AuthUser, isVerifiedResponder } from "./auth";
import { canStaffAccessScope } from "./scope";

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

export async function createAndDispatchSos(params: {
  user: AuthUser;
  alertType: AlertType;
  latitude?: number | null;
  longitude?: number | null;
  locationAccuracy?: number | null;
  locationLabel?: string;
  gpsFallbackMode: "GPS" | "MANUAL_APPROX" | "OFFLINE_GUIDANCE";
}) {
  await expireStaleSosSessions();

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

  const expiresAt = new Date(Date.now() + SOS_TTL_MINUTES * 60 * 1000);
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
    },
  });

  assertValidSosTransition("CREATED", "DISPATCHING");
  await prisma.sosSession.update({
    where: { id: created.id },
    data: { status: "DISPATCHING" },
  });

  // Capability-based discovery: verified + available responders only.
  // No role filter and no institution/campus filter.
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

  // Without explicit consented coordinates we cannot perform honest geo
  // discovery. Do not fall back to institution scope; report no match instead.
  if (hasCoords) {
    for (const r of eligibleResponders) {
      if (!isValidCoordinates(r.baseLat, r.baseLng)) continue;
      const dist = calculateDistanceMeters(
        params.latitude!,
        params.longitude!,
        r.baseLat,
        r.baseLng
      );
      // Both the platform search radius and the responder's own coverage
      // radius must allow the alert.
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

    // Check if any NOTIFIED or ACCEPTED dispatches remain.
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
      },
    });
  }

  // ACCEPT path — guarded against concurrent multi-responder acceptance race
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
    },
  });
}

export async function transitionSosStatus(params: {
  sosId: string;
  actor: AuthUser;
  nextStatus: SosStatus;
  reason?: string;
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
  const isAdmin =
    params.actor.role === "INSTITUTION_ADMIN" ||
    params.actor.role === "SUPER_ADMIN";

  // Authorization rules by target transition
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
    !(isCreator || isAcceptor || isAdmin)
  ) {
    throw new SosError("Unauthorized to resolve this SOS session.", 403);
  }

  if (params.nextStatus === "ESCALATED" && !(isCreator || isAcceptor || isAdmin)) {
    throw new SosError("Unauthorized to escalate this SOS session.", 403);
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

/**
 * Strict server-side redaction: never leak victim coordinates to unverified accounts,
 * non-dispatched users, or after session termination.
 */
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
    createdAt: Date;
    updatedAt: Date;
    dispatches?: {
      responderUserId: string;
      status: string;
      approxDistanceMeters: number;
    }[];
    acceptedByResponder?: { id: string; name: string } | null;
    user?: { name: string; institutionScope?: string };
  },
  viewer: AuthUser
) {
  const isCreator = session.userId === viewer.id;
  const isAdmin =
    (viewer.role === "SUPER_ADMIN" || viewer.role === "INSTITUTION_ADMIN") &&
    canStaffAccessScope(
      viewer.role,
      viewer.institutionScope,
      session.user?.institutionScope
    );
  const myDispatch = session.dispatches?.find(
    (d) => d.responderUserId === viewer.id
  );
  const isActive = !TERMINAL_SOS_STATUSES.has(session.status as SosStatus);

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
    !isAuthorizedAcceptedResponder &&
    !isAuthorizedNotifiedResponder
  ) {
    return null;
  }

  // Coordinates only shown to creator while active, or explicitly ACCEPTED verified responder while active
  const canSeeExactCoords =
    isActive && (isCreator || isAuthorizedAcceptedResponder);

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
    // Privacy-preserving distance only. Exact coordinates remain hidden until
    // an authorized verified responder accepts the assignment.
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
    expiresAt: session.expiresAt,
    createdAt: session.createdAt,
  };
}
