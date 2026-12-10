import { getSessionUserFromRequest, isVerifiedResponder } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ACTIVE_SOS_STATUSES } from "@/lib/constants";
import {
  expireStaleSosSessions,
  getNearbyCommunityAlertsForUser,
  getTrustedContactAlertsForUser,
  processOverdueSafetyCheckIns,
  serializeSosForViewer,
} from "@/lib/sos-service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const initialUser = await getSessionUserFromRequest(req);
  if (!initialUser) {
    return new Response("Unauthorized", { status: 401 });
  }

  const encoder = new TextEncoder();
  let closed = false;

  const stream = new ReadableStream({
    async start(controller) {
      let timer: ReturnType<typeof setInterval> | null = null;
      const closeStream = () => {
        if (closed) return;
        closed = true;
        if (timer) clearInterval(timer);
        try {
          controller.close();
        } catch {}
      };

      const sendSnapshot = async (reverify: boolean) => {
        if (closed) return;
        // Re-verify session and responder verification status on every tick so
        // revoked sessions or suspended responders lose access immediately.
        const currentUser = reverify
          ? await getSessionUserFromRequest(req)
          : initialUser;
        if (!currentUser) {
          closeStream();
          return;
        }

        await expireStaleSosSessions();
        await processOverdueSafetyCheckIns();

        const ownSessions = await prisma.sosSession.findMany({
          where: { userId: currentUser.id },
          orderBy: { createdAt: "desc" },
          take: 5,
          include: {
            dispatches: true,
            acceptedByResponder: { select: { id: true, name: true } },
            communityAcks: { select: { userId: true, actionType: true } },
          },
        });

        let responderDispatches: unknown[] = [];
        // Capability-based gate, not a separate responder account role.
        if (isVerifiedResponder(currentUser)) {
          const activeDispatches = await prisma.sosDispatch.findMany({
            where: {
              responderUserId: currentUser.id,
              status: { in: ["NOTIFIED", "ACCEPTED"] },
              sosSession: { status: { in: [...ACTIVE_SOS_STATUSES] } },
            },
            include: {
              sosSession: {
                include: {
                  dispatches: true,
                  acceptedByResponder: { select: { id: true, name: true } },
                  communityAcks: { select: { userId: true, actionType: true } },
                },
              },
            },
          });
          responderDispatches = activeDispatches
            .map((d) => serializeSosForViewer(d.sosSession, currentUser))
            .filter(Boolean);
        }

        const [nearbyAlerts, trustedAlerts] = await Promise.all([
          getNearbyCommunityAlertsForUser(currentUser),
          getTrustedContactAlertsForUser(currentUser),
        ]);

        const payload = JSON.stringify({
          ts: Date.now(),
          ownSessions: ownSessions
            .map((s) => serializeSosForViewer(s, currentUser))
            .filter(Boolean),
          responderAlerts: responderDispatches,
          nearbyAlerts,
          trustedAlerts,
        });

        if (!closed) {
          controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
        }
      };

      await sendSnapshot(false);
      timer = setInterval(async () => {
        if (closed) {
          if (timer) clearInterval(timer);
          return;
        }
        try {
          await sendSnapshot(true);
        } catch {
          closeStream();
        }
      }, 2500);

      req.signal.addEventListener("abort", closeStream);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
