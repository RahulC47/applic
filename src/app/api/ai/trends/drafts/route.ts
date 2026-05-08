import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getDefaultUserId } from "@/lib/default-user";

export async function GET(req: Request) {
  const userId = await getDefaultUserId();
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "PENDING";

  const drafts = await prisma.trendDraft.findMany({
    where: { userId, status: status as "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED" },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ drafts });
}

export async function PUT(req: Request) {
  const userId = await getDefaultUserId();
  const { draftId, action, editedText } = await req.json();

  if (!draftId || !["approve", "reject"].includes(action)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const draft = await prisma.trendDraft.findFirst({
    where: { id: draftId, userId, status: "PENDING" },
  });

  if (!draft) {
    return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  }

  if (action === "reject") {
    await prisma.trendDraft.update({
      where: { id: draftId },
      data: { status: "REJECTED", reviewedAt: new Date() },
    });
    return NextResponse.json({ success: true });
  }

  const post = await prisma.post.create({
    data: {
      userId,
      textContent: editedText || draft.suggestedText,
      status: "DRAFT",
    },
  });

  await prisma.trendDraft.update({
    where: { id: draftId },
    data: { status: "APPROVED", postId: post.id, reviewedAt: new Date() },
  });

  return NextResponse.json({ success: true, postId: post.id });
}
