import { openai } from "@/lib/ai";
import { prisma } from "@/lib/db";
import { TREND_ANALYSIS_PROMPT } from "./prompts";
import type { Platform } from "@/generated/prisma/client";

interface TrendResult {
  topic: string;
  source: string;
  confidence: number;
  reasoning: string;
  suggestedText: string;
  platforms: Platform[];
}

export async function analyzeTrends(userId: string) {
  const connections = await prisma.platformConnection.findMany({
    where: { userId, isActive: true },
    select: { platform: true },
  });

  const connectedPlatforms = connections.map((c) => c.platform);

  const response = await openai.chat.completions.create({
    model: "deepseek-chat",
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: TREND_ANALYSIS_PROMPT },
      {
        role: "user",
        content: `Analyze current trends for a user active on: ${connectedPlatforms.join(", ")}.

Current date: ${new Date().toISOString().split("T")[0]}

Generate trend suggestions based on current events, technology, business, and social media trends. Focus on topics that would resonate on the platforms the user is active on.`,
      },
    ],
  });

  const text = response.choices[0].message.content || "{}";
  const parsed = JSON.parse(text) as { trends: TrendResult[] };

  const drafts = await Promise.all(
    parsed.trends.map((trend) =>
      prisma.trendDraft.create({
        data: {
          userId,
          trendTopic: trend.topic,
          trendSource: trend.source,
          confidence: trend.confidence,
          reasoning: trend.reasoning,
          suggestedText: trend.suggestedText,
          platforms: trend.platforms,
          status: "PENDING",
        },
      })
    )
  );

  return drafts;
}

export async function expireOldDrafts() {
  const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000);
  await prisma.trendDraft.updateMany({
    where: { status: "PENDING", createdAt: { lt: cutoff } },
    data: { status: "EXPIRED" },
  });
}
