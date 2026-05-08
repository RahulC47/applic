import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getThreadsOAuthConfig } from "@/lib/platforms/threads";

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
    userId = JSON.parse(Buffer.from(state, "base64").toString()).userId;
  } catch {
    return NextResponse.redirect(
      new URL("/dashboard/settings/connections?error=invalid_state", process.env.NEXTAUTH_URL!)
    );
  }

  const config = getThreadsOAuthConfig();

  // Exchange code for short-lived token
  const tokenRes = await fetch(config.tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      grant_type: "authorization_code",
      redirect_uri: config.redirectUri,
      code,
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(
      new URL("/dashboard/settings/connections?error=token_exchange_failed", process.env.NEXTAUTH_URL!)
    );
  }

  const { access_token, user_id } = await tokenRes.json();

  // Exchange for long-lived token (60 days)
  const longRes = await fetch(
    `https://graph.threads.net/access_token?grant_type=th_exchange_token&client_secret=${config.clientSecret}&access_token=${access_token}`
  );
  const longToken = longRes.ok ? await longRes.json() : null;
  const finalToken = longToken?.access_token || access_token;
  const expiresIn = longToken?.expires_in || 3600;

  // Fetch profile
  let username: string | null = null;
  try {
    const profileRes = await fetch(
      `https://graph.threads.net/v1.0/${user_id}?fields=username,name&access_token=${finalToken}`
    );
    if (profileRes.ok) {
      const profile = await profileRes.json();
      username = profile.username || profile.name || null;
    }
  } catch { /* non-critical */ }

  await prisma.platformConnection.upsert({
    where: { userId_platform: { userId, platform: "THREADS" } },
    create: {
      userId,
      platform: "THREADS",
      platformUserId: String(user_id),
      platformUsername: username,
      accessToken: finalToken,
      tokenExpiresAt: new Date(Date.now() + expiresIn * 1000),
      scopes: config.scopes,
    },
    update: {
      platformUserId: String(user_id),
      platformUsername: username,
      accessToken: finalToken,
      tokenExpiresAt: new Date(Date.now() + expiresIn * 1000),
      isActive: true,
    },
  });

  return NextResponse.redirect(
    new URL("/dashboard/settings/connections?connected=threads", process.env.NEXTAUTH_URL!)
  );
}
