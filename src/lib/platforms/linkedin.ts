import type { PlatformClient, PublishResponse, AnalyticsData, OAuthConfig } from "./types";

export function getLinkedInOAuthConfig(): OAuthConfig {
  return {
    authorizationUrl: "https://www.linkedin.com/oauth/v2/authorization",
    tokenUrl: "https://www.linkedin.com/oauth/v2/accessToken",
    clientId: process.env.LINKEDIN_CLIENT_ID!,
    clientSecret: process.env.LINKEDIN_CLIENT_SECRET!,
    scopes: ["openid", "profile", "w_member_social"],
    redirectUri: `${process.env.NEXTAUTH_URL}/api/connections/linkedin/callback`,
  };
}

export const linkedinClient: PlatformClient = {
  platform: "LINKEDIN",

  async publishText(caption: string, accessToken: string): Promise<PublishResponse> {
    const profileRes = await fetch("https://api.linkedin.com/v2/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const profile = await profileRes.json();

    const res = await fetch("https://api.linkedin.com/rest/posts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "LinkedIn-Version": "202604",
        "X-Restli-Protocol-Version": "2.0.0",
      },
      body: JSON.stringify({
        author: `urn:li:person:${profile.sub}`,
        commentary: caption,
        visibility: "PUBLIC",
        distribution: {
          feedDistribution: "MAIN_FEED",
        },
        lifecycleState: "PUBLISHED",
      }),
    });

    if (!res.ok) {
      const error = await res.text();
      return { success: false, error };
    }

    const postId = res.headers.get("x-restli-id") || "";
    return {
      success: true,
      platformPostId: postId,
      platformUrl: `https://www.linkedin.com/feed/update/${postId}`,
    };
  },

  async publishMedia(caption, mediaUrl, mediaType, accessToken): Promise<PublishResponse> {
    // TODO: Implement media upload (register upload → upload binary → create post with media)
    return this.publishText(caption, accessToken);
  },

  async getAnalytics(accessToken): Promise<AnalyticsData> {
    // TODO: Implement analytics fetching
    return { rawData: {} };
  },
};
