import { prisma } from "@/lib/db";

const DEFAULT_USER_EMAIL = "owner@zev.digital";

export async function getDefaultUserId(): Promise<string> {
  let user = await prisma.user.findUnique({
    where: { email: DEFAULT_USER_EMAIL },
    select: { id: true },
  });

  if (!user) {
    user = await prisma.user.create({
      data: { email: DEFAULT_USER_EMAIL, name: "Owner" },
      select: { id: true },
    });
  }

  return user.id;
}
