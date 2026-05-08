import { NextResponse } from "next/server";
import { generateCaptions } from "@/lib/ai/caption-generator";

export async function POST(req: Request) {
  try {
    const { textContent, platforms, mediaType } = await req.json();

    if (!textContent || !platforms?.length) {
      return NextResponse.json(
        { error: "textContent and platforms are required" },
        { status: 400 }
      );
    }

    const captions = await generateCaptions(textContent, platforms, mediaType);
    return NextResponse.json({ captions });
  } catch (error) {
    console.error("Caption generation failed:", error);
    return NextResponse.json(
      { error: "Failed to generate captions" },
      { status: 500 }
    );
  }
}
