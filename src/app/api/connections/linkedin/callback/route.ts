import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getLinkedInOAuthConfig } from "@/lib/platforms/linkedin";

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

  const config = getLinkedInOAuthConfig();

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

  const profileRes = await fetch("https://api.linkedin.com/v2/userinfo", {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  const profile = await profileRes.json();

  await prisma.platformConnection.upsert({
    where: { userId_platform: { userId, platform: "LINKEDIN" } },
    create: {
      userId,
      platform: "LINKEDIN",
      platformUserId: profile.sub,
      platformUsername: profile.name,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token || null,
      tokenExpiresAt: tokens.expires_in
        ? new Date(Date.now() + tokens.expires_in * 1000)
        : null,
      scopes: config.scopes,
    },
    update: {
      platformUserId: profile.sub,
      platformUsername: profile.name,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token || undefined,
      tokenExpiresAt: tokens.expires_in
        ? new Date(Date.now() + tokens.expires_in * 1000)
        : null,
      isActive: true,
    },
  });

  return NextResponse.redirect(
    new URL("/dashboard/settings/connections?connected=linkedin", process.env.NEXTAUTH_URL!)
  );
}
