import { NextResponse } from "next/server";
import { getDefaultUserId } from "@/lib/default-user";
import { getLinkedInOAuthConfig } from "@/lib/platforms/linkedin";

export async function GET() {
  const userId = await getDefaultUserId();
  const config = getLinkedInOAuthConfig();
  const state = Buffer.from(JSON.stringify({ userId })).toString("base64");

  const params = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    state,
    scope: config.scopes.join(" "),
  });

  return NextResponse.redirect(`${config.authorizationUrl}?${params}`);
}
