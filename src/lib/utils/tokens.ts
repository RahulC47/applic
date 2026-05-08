import { prisma } from "@/lib/db";
import type { Platform } from "@/generated/prisma/client";

export async function refreshTokenIfNeeded(userId: string, platform: Platform) {
  const connection = await prisma.platformConnection.findUnique({
    where: { userId_platform: { userId, platform } },
  });

  if (!connection || !connection.isActive) return null;

  if (
    connection.tokenExpiresAt &&
    connection.tokenExpiresAt > new Date(Date.now() + 5 * 60 * 1000)
  ) {
    return connection;
  }

  if (!connection.refreshToken) return connection;

  try {
    let tokenUrl = "";
    let body = new URLSearchParams();

    switch (platform) {
      case "LINKEDIN":
        tokenUrl = "https://www.linkedin.com/oauth/v2/accessToken";
        body = new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: connection.refreshToken,
          client_id: process.env.LINKEDIN_CLIENT_ID!,
          client_secret: process.env.LINKEDIN_CLIENT_SECRET!,
        });
        break;
      case "TWITTER":
        tokenUrl = "https://api.twitter.com/2/oauth2/token";
        body = new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: connection.refreshToken,
          client_id: process.env.TWITTER_CLIENT_ID!,
        });
        break;
      case "YOUTUBE":
        tokenUrl = "https://oauth2.googleapis.com/token";
        body = new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: connection.refreshToken,
          client_id: process.env.YOUTUBE_CLIENT_ID!,
          client_secret: process.env.YOUTUBE_CLIENT_SECRET!,
        });
        break;
      case "INSTAGRAM":
        tokenUrl = `https://graph.facebook.com/v21.0/oauth/access_token`;
        body = new URLSearchParams({
          grant_type: "fb_exchange_token",
          client_id: process.env.INSTAGRAM_APP_ID!,
          client_secret: process.env.INSTAGRAM_APP_SECRET!,
          fb_exchange_token: connection.accessToken,
        });
        break;
    }

    const res = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });

    if (!res.ok) return connection;

    const data = await res.json();

    const updated = await prisma.platformConnection.update({
      where: { id: connection.id },
      data: {
        accessToken: data.access_token,
        refreshToken: data.refresh_token || connection.refreshToken,
        tokenExpiresAt: data.expires_in
          ? new Date(Date.now() + data.expires_in * 1000)
          : connection.tokenExpiresAt,
      },
    });

    return updated;
  } catch {
    return connection;
  }
}
