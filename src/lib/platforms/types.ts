import type { Platform } from "@/generated/prisma/client";

export interface PlatformClient {
  platform: Platform;
  publishText(caption: string, accessToken: string): Promise<PublishResponse>;
  publishMedia(
    caption: string,
    mediaUrl: string,
    mediaType: "IMAGE" | "VIDEO",
    accessToken: string,
    metadata?: Record<string, unknown>
  ): Promise<PublishResponse>;
  getAnalytics(
    accessToken: string,
    metadata?: Record<string, unknown>
  ): Promise<AnalyticsData>;
}

export interface PublishResponse {
  success: boolean;
  platformPostId?: string;
  platformUrl?: string;
  error?: string;
}

export interface AnalyticsData {
  followers?: number;
  following?: number;
  totalLikes?: number;
  totalViews?: number;
  totalShares?: number;
  totalComments?: number;
  engagementRate?: number;
  rawData?: Record<string, unknown>;
}

export interface OAuthConfig {
  authorizationUrl: string;
  tokenUrl: string;
  clientId: string;
  clientSecret: string;
  scopes: string[];
  redirectUri: string;
}
