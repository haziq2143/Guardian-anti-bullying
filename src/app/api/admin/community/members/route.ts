import { NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const PAGE_SIZE = 10;

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (user.role !== "COMMUNITY_LEADER") {
    return NextResponse.json({ error: "Community leader access required." }, { status: 403 });
  }

  const community = await prisma.community.findUnique({
    where: { leaderId: user.id },
    select: { id: true, name: true },
  });
  if (!community) return NextResponse.json({ error: "Community not found." }, { status: 404 });

  const rawPage = Number(new URL(req.url).searchParams.get("page") ?? "1");
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const [total, rows] = await Promise.all([
    prisma.communityMembership.count({ where: { communityId: community.id } }),
    prisma.communityMembership.findMany({
      where: { communityId: community.id },
      orderBy: [{ joinedAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        memberRole: true,
        joinedAt: true,
        user: { select: { id: true, name: true } },
      },
    }),
  ]);
  return NextResponse.json(
    {
      community,
      members: rows,
      pagination: { page, pageSize: PAGE_SIZE, total, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) },
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
