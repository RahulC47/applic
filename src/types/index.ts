import type { Platform, PostStatus, MediaType, TrendDraftStatus } from "@/generated/prisma/client";

export type { Platform, PostStatus, MediaType, TrendDraftStatus };

export interface PlatformCaptionData {
  platform: Platform;
  caption: string;
  hashtags: string[];
}

export interface GeneratedCaptions {
  linkedin?: PlatformCaptionData;
  twitter?: PlatformCaptionData;
  youtube?: { title: string; description: string; tags: string[] };
  instagram?: PlatformCaptionData;
}

export interface AnalyticsOverview {
  totalFollowers: number;
  totalEngagement: number;
  postsThisWeek: number;
  pendingApprovals: number;
  platformBreakdown: {
    platform: Platform;
    followers: number;
    engagement: number;
  }[];
}

export interface TrendData {
  topic: string;
  source: string;
  confidence: number;
  reasoning: string;
  suggestedText: string;
  platforms: Platform[];
}
