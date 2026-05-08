import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getInstagramOAuthConfig } from "@/lib/platforms/instagram";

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

  const config = getInstagramOAuthConfig();

  // Exchange code for short-lived token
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

  const shortLivedTokens = await tokenRes.json();

  // Exchange for long-lived token
  const longLivedRes = await fetch(
    `https://graph.facebook.com/v21.0/oauth/access_token?grant_type=fb_exchange_token&client_id=${config.clientId}&client_secret=${config.clientSecret}&fb_exchange_token=${shortLivedTokens.access_token}`
  );
  const longLivedTokens = await longLivedRes.json();
  const accessToken = longLivedTokens.access_token || shortLivedTokens.access_token;

  // Get Facebook Pages
  const pagesRes = await fetch(
    `https://graph.facebook.com/v21.0/me/accounts?access_token=${accessToken}`
  );
  const pages = await pagesRes.json();
  const pageId = pages.data?.[0]?.id;

  // Get Instagram Business Account
  let igUserId = "";
  let igUsername = "";
  if (pageId) {
    const igRes = await fetch(
      `https://graph.facebook.com/v21.0/${pageId}?fields=instagram_business_account&access_token=${accessToken}`
    );
    const igData = await igRes.json();
    igUserId = igData.instagram_business_account?.id || "";

    if (igUserId) {
      const profileRes = await fetch(
        `https://graph.facebook.com/v21.0/${igUserId}?fields=username&access_token=${accessToken}`
      );
      const profile = await profileRes.json();
      igUsername = profile.username || "";
    }
  }

  if (!igUserId) {
    return NextResponse.redirect(
      new URL(
        "/dashboard/settings/connections?error=no_instagram_business_account",
        process.env.NEXTAUTH_URL!
      )
    );
  }

  await prisma.platformConnection.upsert({
    where: { userId_platform: { userId, platform: "INSTAGRAM" } },
    create: {
      userId,
      platform: "INSTAGRAM",
      platformUserId: igUserId,
      platformUsername: igUsername,
      accessToken,
      tokenExpiresAt: longLivedTokens.expires_in
        ? new Date(Date.now() + longLivedTokens.expires_in * 1000)
        : null,
      scopes: config.scopes,
      metadata: { igUserId, pageId },
    },
    update: {
      platformUserId: igUserId,
      platformUsername: igUsername,
      accessToken,
      tokenExpiresAt: longLivedTokens.expires_in
        ? new Date(Date.now() + longLivedTokens.expires_in * 1000)
        : null,
      isActive: true,
      metadata: { igUserId, pageId },
    },
  });

  return NextResponse.redirect(
    new URL("/dashboard/settings/connections?connected=instagram", process.env.NEXTAUTH_URL!)
  );
}
