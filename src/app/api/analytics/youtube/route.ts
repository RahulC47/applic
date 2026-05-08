import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getDefaultUserId } from "@/lib/default-user";
import { google } from "googleapis";

export async function GET() {
  const userId = await getDefaultUserId();

  const conn = await prisma.platformConnection.findFirst({
    where: { userId, platform: "YOUTUBE", isActive: true },
  });

  if (!conn) {
    return NextResponse.json({ error: "YouTube not connected" }, { status: 404 });
  }

  try {
    const oauth2Client = new google.auth.OAuth2(
      process.env.YOUTUBE_CLIENT_ID,
      process.env.YOUTUBE_CLIENT_SECRET
    );
    oauth2Client.setCredentials({
      access_token: conn.accessToken,
      refresh_token: conn.refreshToken,
    });

    oauth2Client.on("tokens", async (tokens) => {
      if (tokens.access_token) {
        await prisma.platformConnection.update({
          where: { id: conn.id },
          data: {
            accessToken: tokens.access_token,
            tokenExpiresAt: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
          },
        });
      }
    });

    const youtube = google.youtube({ version: "v3", auth: oauth2Client });

    const [channelRes, searchRes] = await Promise.all([
      youtube.channels.list({ part: ["statistics", "snippet"], mine: true }),
      youtube.search.list({
        part: ["snippet"],
        forMine: true,
        type: ["video"],
        order: "date",
        maxResults: 10,
      }),
    ]);

    const channel = channelRes.data.items?.[0];
    const stats = channel?.statistics;

    const subscribers = parseInt(stats?.subscriberCount || "0");
    const totalViews = parseInt(stats?.viewCount || "0");
    const videoCount = parseInt(stats?.videoCount || "0");

    // Save snapshot (one per day per platform)
    const today = new Date(new Date().toDateString());
    const existing = await prisma.analyticsSnapshot.findFirst({
      where: { userId, platform: "YOUTUBE", snapshotDate: { gte: today } },
    });
    if (existing) {
      await prisma.analyticsSnapshot.update({
        where: { id: existing.id },
        data: { followers: subscribers, totalViews, rawData: JSON.parse(JSON.stringify(stats)) },
      });
    } else {
      await prisma.analyticsSnapshot.create({
        data: {
          userId,
          platform: "YOUTUBE",
          snapshotDate: today,
          followers: subscribers,
          totalViews,
          rawData: JSON.parse(JSON.stringify(stats)),
        },
      });
    }

    const recentVideos = (searchRes.data.items || []).map((item) => ({
      id: item.id?.videoId,
      title: item.snippet?.title,
      thumbnail: item.snippet?.thumbnails?.medium?.url,
      publishedAt: item.snippet?.publishedAt,
      url: `https://youtube.com/watch?v=${item.id?.videoId}`,
    }));

    return NextResponse.json({
      channelName: channel?.snippet?.title,
      channelThumbnail: channel?.snippet?.thumbnails?.default?.url,
      subscribers,
      totalViews,
      videoCount,
      recentVideos,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
