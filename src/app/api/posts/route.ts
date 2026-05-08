import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getDefaultUserId } from "@/lib/default-user";

export async function GET(req: Request) {
  const userId = await getDefaultUserId();
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = 20;

  const where: Record<string, unknown> = { userId };
  if (status) where.status = status;

  const [posts, total] = await Promise.all([
    prisma.post.findMany({
      where,
      include: { platformCaptions: true, publishResults: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.post.count({ where }),
  ]);

  return NextResponse.json({ posts, total, page, totalPages: Math.ceil(total / limit) });
}

export async function POST(req: Request) {
  const userId = await getDefaultUserId();
  const { textContent, mediaUrls, mediaType } = await req.json();

  const post = await prisma.post.create({
    data: {
      userId,
      textContent,
      mediaUrls: mediaUrls || [],
      mediaType: mediaType || null,
      status: "DRAFT",
    },
  });

  return NextResponse.json({ post }, { status: 201 });
}
