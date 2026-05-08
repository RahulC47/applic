import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getDefaultUserId } from "@/lib/default-user";

export async function GET(req: Request) {
  const userId = await getDefaultUserId();
  const { searchParams } = new URL(req.url);
  const range = searchParams.get("range") || "7d";
  const platformFilter = searchParams.get("platforms")?.split(",");

  const daysBack = parseInt(range) || 7;
  const since = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000);

  const where: Record<string, unknown> = {
    userId,
    snapshotDate: { gte: since },
  };
  if (platformFilter?.length) {
    where.platform = { in: platformFilter };
  }

  const snapshots = await prisma.analyticsSnapshot.findMany({
    where,
    orderBy: { snapshotDate: "desc" },
  });

  const latestByPlatform = new Map<string, typeof snapshots[0]>();
  for (const s of snapshots) {
    if (!latestByPlatform.has(s.platform)) {
      latestByPlatform.set(s.platform, s);
    }
  }

  const overview = {
    totalFollowers: 0,
    totalLikes: 0,
    totalViews: 0,
    platforms: [] as Array<{ platform: string; followers: number; likes: number; views: number }>,
  };

  for (const [platform, snapshot] of latestByPlatform) {
    const entry = {
      platform,
      followers: snapshot.followers || 0,
      likes: snapshot.totalLikes || 0,
      views: snapshot.totalViews || 0,
    };
    overview.totalFollowers += entry.followers;
    overview.totalLikes += entry.likes;
    overview.totalViews += entry.views;
    overview.platforms.push(entry);
  }

  return NextResponse.json({ overview, snapshots });
}
