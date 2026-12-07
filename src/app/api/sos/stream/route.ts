import { getSessionUserFromRequest, isVerifiedResponder } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ACTIVE_SOS_STATUSES } from "@/lib/constants";
import { expireStaleSosSessions, serializeSosForViewer } from "@/lib/sos-service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const encoder = new TextEncoder();
  let closed = false;

  const stream = new ReadableStream({
    async start(controller) {
      const sendSnapshot = async () => {
        if (closed) return;
        await expireStaleSosSessions();

        const ownSessions = await prisma.sosSession.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
          take: 5,
          include: {
            dispatches: true,
            acceptedByResponder: { select: { id: true, name: true } },
          },
        });

        let responderDispatches: unknown[] = [];
        // Capability-based gate, not a separate responder account role.
        if (isVerifiedResponder(user)) {
          const activeDispatches = await prisma.sosDispatch.findMany({
            where: {
              responderUserId: user.id,
              status: { in: ["NOTIFIED", "ACCEPTED"] },
              sosSession: { status: { in: [...ACTIVE_SOS_STATUSES] } },
            },
            include: {
              sosSession: {
                include: {
                  dispatches: true,
                  acceptedByResponder: { select: { id: true, name: true } },
                },
              },
            },
          });
          responderDispatches = activeDispatches
            .map((d) => serializeSosForViewer(d.sosSession, user))
            .filter(Boolean);
        }

        const payload = JSON.stringify({
          ts: Date.now(),
          ownSessions: ownSessions
            .map((s) => serializeSosForViewer(s, user))
            .filter(Boolean),
          responderAlerts: responderDispatches,
        });

        controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
      };

      await sendSnapshot();
      const timer = setInterval(async () => {
        if (closed) {
          clearInterval(timer);
          return;
        }
        try {
          await sendSnapshot();
        } catch {
          clearInterval(timer);
        }
      }, 2500);

      req.signal.addEventListener("abort", () => {
        closed = true;
        clearInterval(timer);
        try {
          controller.close();
        } catch {}
      });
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
