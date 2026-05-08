import type { OAuthConfig } from "./types";

export function getThreadsOAuthConfig(): OAuthConfig {
  return {
    authorizationUrl: "https://threads.net/oauth/authorize",
    tokenUrl: "https://graph.threads.net/oauth/access_token",
    clientId: process.env.THREADS_APP_ID!,
    clientSecret: process.env.THREADS_APP_SECRET!,
    scopes: [
      "threads_basic",
      "threads_content_publish",
      "threads_read_replies",
      "threads_manage_insights",
    ],
    redirectUri: `${process.env.NEXTAUTH_URL}/api/connections/threads/callback`,
  };
}
