import { TwitterApi } from "twitter-api-v2";
import type { PlatformClient, PublishResponse, AnalyticsData, OAuthConfig } from "./types";

export function getTwitterOAuthConfig(): OAuthConfig {
  return {
    authorizationUrl: "https://twitter.com/i/oauth2/authorize",
    tokenUrl: "https://api.twitter.com/2/oauth2/token",
    clientId: process.env.TWITTER_CLIENT_ID!,
    clientSecret: process.env.TWITTER_CLIENT_SECRET!,
    scopes: ["tweet.read", "tweet.write", "users.read", "offline.access"],
    redirectUri: `${process.env.NEXTAUTH_URL}/api/connections/twitter/callback`,
  };
}

export const twitterClient: PlatformClient = {
  platform: "TWITTER",

  async publishText(caption: string, accessToken: string): Promise<PublishResponse> {
    const client = new TwitterApi(accessToken);

    try {
      const tweet = await client.v2.tweet(caption);
      return {
        success: true,
        platformPostId: tweet.data.id,
        platformUrl: `https://x.com/i/status/${tweet.data.id}`,
      };
    } catch (error: unknown) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Tweet failed",
      };
    }
  },

  async publishMedia(caption, mediaUrl, mediaType, accessToken): Promise<PublishResponse> {
    // TODO: Download from blob → chunked upload → tweet with media_id
    return this.publishText(caption, accessToken);
  },

  async getAnalytics(accessToken): Promise<AnalyticsData> {
    const client = new TwitterApi(accessToken);
    try {
      const me = await client.v2.me({ "user.fields": ["public_metrics"] });
      const metrics = me.data.public_metrics;
      return {
        followers: metrics?.followers_count,
        following: metrics?.following_count,
        totalLikes: metrics?.like_count,
        rawData: metrics as unknown as Record<string, unknown>,
      };
    } catch {
      return {};
    }
  },
};
