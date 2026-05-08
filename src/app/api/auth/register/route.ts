import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { name, email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword },
    });

    return NextResponse.json(
      { user: { id: user.id, name: user.name, email: user.email } },
      { status: 201 }
    );
  } catch (err: unknown) {
    const e = err as Record<string, unknown>;
    console.error("Register error code:", e?.code, "meta:", e?.meta, "msg:", e instanceof Error ? e.message.slice(0, 300) : String(err).slice(0, 300));
    const message = err instanceof Error ? err.message.slice(0, 500) : String(err).slice(0, 500);
    return NextResponse.json(
      { error: "Something went wrong", code: e?.code, meta: e?.meta, detail: message },
      { status: 500 }
    );
  }
}
