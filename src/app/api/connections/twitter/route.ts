import { NextResponse } from "next/server";
import { getDefaultUserId } from "@/lib/default-user";
import { getTwitterOAuthConfig } from "@/lib/platforms/twitter";
import crypto from "crypto";

export async function GET() {
  const userId = await getDefaultUserId();
  const config = getTwitterOAuthConfig();
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");

  const state = Buffer.from(
    JSON.stringify({ userId, codeVerifier })
  ).toString("base64");

  const params = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    scope: config.scopes.join(" "),
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  });

  return NextResponse.redirect(`${config.authorizationUrl}?${params}`);
}
