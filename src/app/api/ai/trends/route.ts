import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getDefaultUserId } from "@/lib/default-user";
import { analyzeTrends } from "@/lib/ai/trend-analyzer";

export async function GET() {
  const userId = await getDefaultUserId();
  const drafts = await prisma.trendDraft.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return NextResponse.json({ drafts });
}

export async function POST() {
  const userId = await getDefaultUserId();
  try {
    const drafts = await analyzeTrends(userId);
    return NextResponse.json({ drafts }, { status: 201 });
  } catch (error) {
    console.error("Trend analysis failed:", error);
    return NextResponse.json({ error: "Trend analysis failed" }, { status: 500 });
  }
}
