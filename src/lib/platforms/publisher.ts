import { prisma } from "@/lib/db";
import { linkedinClient } from "./linkedin";
import { twitterClient } from "./twitter";
import { youtubeClient } from "./youtube";
import { instagramClient } from "./instagram";
import type { Platform } from "@/generated/prisma/client";
import type { PlatformClient } from "./types";

const clients: Record<Platform, PlatformClient> = {
  LINKEDIN: linkedinClient,
  TWITTER: twitterClient,
  YOUTUBE: youtubeClient,
  INSTAGRAM: instagramClient,
};

export async function publishPost(postId: string, platforms: Platform[]) {
  const post = await prisma.post.findUnique({
    where: { id: postId },
    include: { platformCaptions: true, user: { include: { connections: true } } },
  });

  if (!post) throw new Error("Post not found");

  await prisma.post.update({
    where: { id: postId },
    data: { status: "PUBLISHING" },
  });

  const results = await Promise.allSettled(
    platforms.map(async (platform) => {
      const connection = post.user.connections.find(
        (c) => c.platform === platform && c.isActive
      );

      if (!connection) {
        return prisma.publishResult.upsert({
          where: { postId_platform: { postId, platform } },
          create: {
            postId,
            platform,
            success: false,
            errorMessage: `No active ${platform} connection`,
          },
          update: {
            success: false,
            errorMessage: `No active ${platform} connection`,
          },
        });
      }

      const client = clients[platform];
      const caption = post.platformCaptions.find((c) => c.platform === platform);
      const text = caption?.caption || post.textContent || "";

      try {
        const response =
          post.mediaUrls.length > 0 && post.mediaType
            ? await client.publishMedia(
                text,
                post.mediaUrls[0],
                post.mediaType as "IMAGE" | "VIDEO",
                connection.accessToken,
                connection.metadata as Record<string, unknown> | undefined
              )
            : await client.publishText(text, connection.accessToken);

        return prisma.publishResult.upsert({
          where: { postId_platform: { postId, platform } },
          create: {
            postId,
            platform,
            success: response.success,
            platformPostId: response.platformPostId,
            platformUrl: response.platformUrl,
            errorMessage: response.error,
            publishedAt: response.success ? new Date() : null,
          },
          update: {
            success: response.success,
            platformPostId: response.platformPostId,
            platformUrl: response.platformUrl,
            errorMessage: response.error,
            publishedAt: response.success ? new Date() : null,
          },
        });
      } catch (error: unknown) {
        return prisma.publishResult.upsert({
          where: { postId_platform: { postId, platform } },
          create: {
            postId,
            platform,
            success: false,
            errorMessage: error instanceof Error ? error.message : "Unknown error",
          },
          update: {
            success: false,
            errorMessage: error instanceof Error ? error.message : "Unknown error",
          },
        });
      }
    })
  );

  const allResults = results.map((r) =>
    r.status === "fulfilled" ? r.value : null
  );
  const allSucceeded = allResults.every((r) => r?.success);
  const anySucceeded = allResults.some((r) => r?.success);

  await prisma.post.update({
    where: { id: postId },
    data: {
      status: allSucceeded
        ? "PUBLISHED"
        : anySucceeded
          ? "PARTIALLY_FAILED"
          : "FAILED",
    },
  });

  return allResults;
}
