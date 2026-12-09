import { NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { educationProgressSchema } from "@/lib/validation";

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ progress: [] });
  }

  const progress = await prisma.educationProgress.findMany({
    where: { userId: user.id },
    orderBy: { completedAt: "desc" },
  });

  return NextResponse.json({ progress });
}

export async function POST(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to save learning scenario progress." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const parsed = educationProgressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid scenario progress data." },
        { status: 400 }
      );
    }

    const record = await prisma.educationProgress.upsert({
      where: {
        userId_pathSlug_scenarioId: {
          userId: user.id,
          pathSlug: parsed.data.pathSlug,
          scenarioId: parsed.data.scenarioId,
        },
      },
      update: {
        selectedChoice: parsed.data.selectedChoice,
        completedAt: new Date(),
      },
      create: {
        userId: user.id,
        pathSlug: parsed.data.pathSlug,
        scenarioId: parsed.data.scenarioId,
        selectedChoice: parsed.data.selectedChoice,
      },
    });

    return NextResponse.json({ record });
  } catch {
    return NextResponse.json(
      { error: "Unable to save learning progress." },
      { status: 500 }
    );
  }
}
