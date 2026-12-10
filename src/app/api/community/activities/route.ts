import { NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  const now = new Date();
  const activities = await prisma.preventionActivity.findMany({
    where: { status: "PUBLISHED", startsAt: { gte: now } },
    select: {
      id: true,
      title: true,
      description: true,
      format: true,
      location: true,
      startsAt: true,
      endsAt: true,
      communityId: true,
      community: { select: { name: true, area: true } },
    },
    orderBy: { startsAt: "asc" },
    take: 50,
  });

  if (!user) {
    return NextResponse.json(
      { activities, myParticipations: {}, myContributions: [], canRegister: false },
      { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=60" } }
    );
  }

  const [participations, application, contributions] = await Promise.all([
    prisma.preventionActivityParticipant.findMany({
      where: { userId: user.id, activityId: { in: activities.map(({ id }) => id) } },
      select: { id: true, activityId: true, status: true },
    }),
    prisma.preventionVolunteerApplication.findUnique({
      where: { userId: user.id },
      select: { status: true },
    }),
    prisma.preventionActivityParticipant.findMany({
      where: { userId: user.id, status: "VERIFIED" },
      select: {
        id: true,
        reviewedAt: true,
        activity: {
          select: { title: true, startsAt: true, format: true, location: true },
        },
      },
      orderBy: { activity: { startsAt: "desc" } },
      take: 50,
    }),
  ]);
  const myParticipations = Object.fromEntries(
    participations.map(({ activityId, id, status }) => [activityId, { id, status }])
  );

  return NextResponse.json(
    {
      activities,
      myParticipations,
      myContributions: contributions,
      canRegister: application?.status === "APPROVED",
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
