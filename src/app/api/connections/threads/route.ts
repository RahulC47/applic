import { NextResponse } from "next/server";
import { getDefaultUserId } from "@/lib/default-user";
import { getThreadsOAuthConfig } from "@/lib/platforms/threads";

export async function GET() {
  const userId = await getDefaultUserId();
  const config = getThreadsOAuthConfig();
  const state = Buffer.from(JSON.stringify({ userId })).toString("base64");

  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    scope: config.scopes.join(","),
    response_type: "code",
    state,
  });

  return NextResponse.redirect(`${config.authorizationUrl}?${params}`);
}
