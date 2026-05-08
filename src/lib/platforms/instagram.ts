import type { PlatformClient, PublishResponse, AnalyticsData, OAuthConfig } from "./types";

export function getInstagramOAuthConfig(): OAuthConfig {
  return {
    authorizationUrl: "https://www.facebook.com/v21.0/dialog/oauth",
    tokenUrl: "https://graph.facebook.com/v21.0/oauth/access_token",
    clientId: process.env.INSTAGRAM_APP_ID!,
    clientSecret: process.env.INSTAGRAM_APP_SECRET!,
    scopes: [
      "instagram_basic",
      "instagram_content_publish",
      "pages_show_list",
      "pages_read_engagement",
    ],
    redirectUri: `${process.env.NEXTAUTH_URL}/api/connections/instagram/callback`,
  };
}

async function getIgUserId(accessToken: string): Promise<string | null> {
  const pagesRes = await fetch(
    `https://graph.facebook.com/v21.0/me/accounts?access_token=${accessToken}`
  );
  const pages = await pagesRes.json();
  const pageId = pages.data?.[0]?.id;
  if (!pageId) return null;

  const igRes = await fetch(
    `https://graph.facebook.com/v21.0/${pageId}?fields=instagram_business_account&access_token=${accessToken}`
  );
  const igData = await igRes.json();
  return igData.instagram_business_account?.id || null;
}

export const instagramClient: PlatformClient = {
  platform: "INSTAGRAM",

  async publishText(): Promise<PublishResponse> {
    return { success: false, error: "Instagram requires media content" };
  },

  async publishMedia(
    caption,
    mediaUrl,
    mediaType,
    accessToken,
    metadata
  ): Promise<PublishResponse> {
    const igUserId =
      (metadata?.igUserId as string) || (await getIgUserId(accessToken));
    if (!igUserId) {
      return {
        success: false,
        error: "No Instagram Business Account found. Ensure your account is linked to a Facebook Page.",
      };
    }

    try {
      const containerParams: Record<string, string> = {
        caption,
        access_token: accessToken,
      };

      if (mediaType === "VIDEO") {
        containerParams.media_type = "REELS";
        containerParams.video_url = mediaUrl;
      } else {
        containerParams.image_url = mediaUrl;
      }

      const containerRes = await fetch(
        `https://graph.facebook.com/v21.0/${igUserId}/media`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(containerParams),
        }
      );
      const container = await containerRes.json();

      if (!container.id) {
        return { success: false, error: container.error?.message || "Container creation failed" };
      }

      // Poll until container is ready
      let status = "IN_PROGRESS";
      let attempts = 0;
      while (status === "IN_PROGRESS" && attempts < 30) {
        await new Promise((r) => setTimeout(r, 2000));
        const statusRes = await fetch(
          `https://graph.facebook.com/v21.0/${container.id}?fields=status_code&access_token=${accessToken}`
        );
        const statusData = await statusRes.json();
        status = statusData.status_code;
        attempts++;
      }

      if (status !== "FINISHED") {
        return { success: false, error: `Media processing failed: ${status}` };
      }

      const publishRes = await fetch(
        `https://graph.facebook.com/v21.0/${igUserId}/media_publish`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            creation_id: container.id,
            access_token: accessToken,
          }),
        }
      );
      const published = await publishRes.json();

      return {
        success: true,
        platformPostId: published.id,
        platformUrl: `https://www.instagram.com/p/${published.id}`,
      };
    } catch (error: unknown) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Instagram publish failed",
      };
    }
  },

  async getAnalytics(accessToken, metadata): Promise<AnalyticsData> {
    const igUserId =
      (metadata?.igUserId as string) || (await getIgUserId(accessToken));
    if (!igUserId) return {};

    try {
      const res = await fetch(
        `https://graph.facebook.com/v21.0/${igUserId}?fields=followers_count,media_count&access_token=${accessToken}`
      );
      const data = await res.json();
      return {
        followers: data.followers_count,
        rawData: data,
      };
    } catch {
      return {};
    }
  },
};
