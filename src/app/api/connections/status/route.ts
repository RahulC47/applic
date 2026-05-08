import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getDefaultUserId } from "@/lib/default-user";

export async function GET() {
  const userId = await getDefaultUserId();
  const connections = await prisma.platformConnection.findMany({
    where: { userId, isActive: true },
    select: {
      platform: true,
      platformUsername: true,
      platformUserId: true,
      connectedAt: true,
    },
  });

  return NextResponse.json({ connections });
}

export async function DELETE(req: Request) {
  const userId = await getDefaultUserId();
  const { platform } = await req.json();

  await prisma.platformConnection.updateMany({
    where: { userId, platform },
    data: { isActive: false },
  });

  return NextResponse.json({ success: true });
}
