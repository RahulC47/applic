import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getDefaultUserId } from "@/lib/default-user";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await getDefaultUserId();
  const { id } = await params;
  const post = await prisma.post.findFirst({
    where: { id, userId },
    include: { platformCaptions: true, publishResults: true },
  });

  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  return NextResponse.json({ post });
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await getDefaultUserId();
  const { id } = await params;
  const { textContent, mediaUrls, mediaType } = await req.json();

  const post = await prisma.post.updateMany({
    where: { id, userId, status: "DRAFT" },
    data: { textContent, mediaUrls, mediaType },
  });

  if (post.count === 0) {
    return NextResponse.json(
      { error: "Post not found or not editable" },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await getDefaultUserId();
  const { id } = await params;
  await prisma.post.deleteMany({
    where: { id, userId, status: "DRAFT" },
  });

  return NextResponse.json({ success: true });
}
