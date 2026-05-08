import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getTwitterOAuthConfig } from "@/lib/platforms/twitter";
import { TwitterApi } from "twitter-api-v2";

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
  let codeVerifier: string;
  try {
    const parsed = JSON.parse(Buffer.from(state, "base64").toString());
    userId = parsed.userId;
    codeVerifier = parsed.codeVerifier;
  } catch {
    return NextResponse.redirect(
      new URL("/dashboard/settings/connections?error=invalid_state", process.env.NEXTAUTH_URL!)
    );
  }

  const config = getTwitterOAuthConfig();

  const tokenRes = await fetch(config.tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64")}`,
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: config.redirectUri,
      code_verifier: codeVerifier,
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(
      new URL("/dashboard/settings/connections?error=token_exchange_failed", process.env.NEXTAUTH_URL!)
    );
  }

  const tokens = await tokenRes.json();

  const client = new TwitterApi(tokens.access_token);
  const me = await client.v2.me();

  await prisma.platformConnection.upsert({
    where: { userId_platform: { userId, platform: "TWITTER" } },
    create: {
      userId,
      platform: "TWITTER",
      platformUserId: me.data.id,
      platformUsername: me.data.username,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token || null,
      tokenExpiresAt: tokens.expires_in
        ? new Date(Date.now() + tokens.expires_in * 1000)
        : null,
      scopes: config.scopes,
    },
    update: {
      platformUserId: me.data.id,
      platformUsername: me.data.username,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token || undefined,
      tokenExpiresAt: tokens.expires_in
        ? new Date(Date.now() + tokens.expires_in * 1000)
        : null,
      isActive: true,
    },
  });

  return NextResponse.redirect(
    new URL("/dashboard/settings/connections?connected=twitter", process.env.NEXTAUTH_URL!)
  );
}
