import { NextResponse } from "next/server";
import { getDefaultUserId } from "@/lib/default-user";
import { getYouTubeOAuthConfig } from "@/lib/platforms/youtube";

export async function GET() {
  const userId = await getDefaultUserId();
  const config = getYouTubeOAuthConfig();
  const state = Buffer.from(JSON.stringify({ userId })).toString("base64");

  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: config.scopes.join(" "),
    access_type: "offline",
    prompt: "consent",
    state,
  });

  return NextResponse.redirect(`${config.authorizationUrl}?${params}`);
}
