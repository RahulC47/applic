import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getYouTubeOAuthConfig } from "@/lib/platforms/youtube";
import { google } from "googleapis";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");

  if (!code || !state) {
    return NextResponse.redirect(
      new URL("/dashboard/settings/connections?error=missing_params", process.env.NEXTAUTH_URL!)
    );
  }

  let userId: string;
  try {
    const parsed = JSON.parse(Buffer.from(state, "base64").toString());
    userId = parsed.userId;
  } catch {
    return NextResponse.redirect(
      new URL("/dashboard/settings/connections?error=invalid_state", process.env.NEXTAUTH_URL!)
    );
  }

  const config = getYouTubeOAuthConfig();

  const tokenRes = await fetch(config.tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: config.redirectUri,
      client_id: config.clientId,
      client_secret: config.clientSecret,
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(
      new URL("/dashboard/settings/connections?error=token_exchange_failed", process.env.NEXTAUTH_URL!)
    );
  }

  const tokens = await tokenRes.json();

  let channel: { id?: string | null; snippet?: { title?: string | null } } | undefined;
  try {
    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials({ access_token: tokens.access_token });
    const youtube = google.youtube({ version: "v3", auth: oauth2Client });
    const channelRes = await youtube.channels.list({ part: ["snippet"], mine: true });
    channel = channelRes.data.items?.[0];
  } catch {
    // Channel fetch failed (API not enabled yet) — still save the token
  }

  await prisma.platformConnection.upsert({
    where: { userId_platform: { userId, platform: "YOUTUBE" } },
    create: {
      userId,
      platform: "YOUTUBE",
      platformUserId: channel?.id || "",
      platformUsername: channel?.snippet?.title || undefined,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token || null,
      tokenExpiresAt: tokens.expires_in
        ? new Date(Date.now() + tokens.expires_in * 1000)
        : null,
      scopes: config.scopes,
    },
    update: {
      platformUserId: channel?.id || "",
      platformUsername: channel?.snippet?.title || undefined,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token || undefined,
      tokenExpiresAt: tokens.expires_in
        ? new Date(Date.now() + tokens.expires_in * 1000)
        : null,
      isActive: true,
    },
  });

  return NextResponse.redirect(
    new URL("/dashboard/settings/connections?connected=youtube", process.env.NEXTAUTH_URL!)
  );
}
