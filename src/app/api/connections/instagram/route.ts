import { NextResponse } from "next/server";
import { getDefaultUserId } from "@/lib/default-user";
import { getInstagramOAuthConfig } from "@/lib/platforms/instagram";

export async function GET() {
  const userId = await getDefaultUserId();
  const config = getInstagramOAuthConfig();
  const state = Buffer.from(JSON.stringify({ userId })).toString("base64");

  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: config.scopes.join(","),
    state,
  });

  return NextResponse.redirect(`${config.authorizationUrl}?${params}`);
}
