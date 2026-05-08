import { google } from "googleapis";
import type { PlatformClient, PublishResponse, AnalyticsData, OAuthConfig } from "./types";

export function getYouTubeOAuthConfig(): OAuthConfig {
  return {
    authorizationUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    clientId: process.env.YOUTUBE_CLIENT_ID!,
    clientSecret: process.env.YOUTUBE_CLIENT_SECRET!,
    scopes: [
      "https://www.googleapis.com/auth/youtube.upload",
      "https://www.googleapis.com/auth/youtube.readonly",
      "https://www.googleapis.com/auth/yt-analytics.readonly",
    ],
    redirectUri: `${process.env.NEXTAUTH_URL}/api/connections/youtube/callback`,
  };
}

export const youtubeClient: PlatformClient = {
  platform: "YOUTUBE",

  async publishText(caption: string, accessToken: string): Promise<PublishResponse> {
    return { success: false, error: "YouTube requires video content" };
  },

  async publishMedia(
    caption,
    mediaUrl,
    mediaType,
    accessToken,
    metadata
  ): Promise<PublishResponse> {
    if (mediaType !== "VIDEO") {
      return { success: false, error: "YouTube only supports video uploads" };
    }

    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials({ access_token: accessToken });

    const youtube = google.youtube({ version: "v3", auth: oauth2Client });

    try {
      // Download video from blob storage
      const videoResponse = await fetch(mediaUrl);
      const videoStream = videoResponse.body;

      const ytMeta = metadata as { title?: string; description?: string; tags?: string[] } | undefined;

      const res = await youtube.videos.insert({
        part: ["snippet", "status"],
        requestBody: {
          snippet: {
            title: ytMeta?.title || caption.slice(0, 100),
            description: ytMeta?.description || caption,
            tags: ytMeta?.tags || [],
            categoryId: "22",
          },
          status: {
            privacyStatus: "public",
          },
        },
        media: {
          body: videoStream as unknown as NodeJS.ReadableStream,
        },
      });

      const videoId = res.data.id;
      return {
        success: true,
        platformPostId: videoId || undefined,
        platformUrl: videoId ? `https://youtube.com/watch?v=${videoId}` : undefined,
      };
    } catch (error: unknown) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "YouTube upload failed",
      };
    }
  },

  async getAnalytics(accessToken): Promise<AnalyticsData> {
    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials({ access_token: accessToken });

    const youtube = google.youtube({ version: "v3", auth: oauth2Client });

    try {
      const channelRes = await youtube.channels.list({
        part: ["statistics"],
        mine: true,
      });

      const stats = channelRes.data.items?.[0]?.statistics;
      return {
        followers: parseInt(stats?.subscriberCount || "0"),
        totalViews: parseInt(stats?.viewCount || "0"),
        rawData: stats as unknown as Record<string, unknown>,
      };
    } catch {
      return {};
    }
  },
};
