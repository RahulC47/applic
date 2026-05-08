import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getDefaultUserId } from "@/lib/default-user";
import { publishPost } from "@/lib/platforms/publisher";
import type { Platform } from "@/generated/prisma/client";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await getDefaultUserId();
  const { id } = await params;
  const { platforms } = (await req.json()) as { platforms: Platform[] };

  const post = await prisma.post.findFirst({
    where: { id, userId },
  });

  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  try {
    const results = await publishPost(id, platforms);
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ error: "Publishing failed" }, { status: 500 });
  }
}
