import { openai } from "@/lib/ai";
import { CAPTION_SYSTEM_PROMPT } from "./prompts";

export async function generateCaptions(
  textContent: string,
  platforms: string[],
  mediaType?: string
) {
  const response = await openai.chat.completions.create({
    model: "deepseek-chat",
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: CAPTION_SYSTEM_PROMPT },
      {
        role: "user",
        content: `Generate captions for the following platforms: ${platforms.join(", ")}

Core message: ${textContent}
${mediaType ? `Media type: ${mediaType}` : "Text-only post"}`,
      },
    ],
  });

  const text = response.choices[0].message.content || "{}";
  return JSON.parse(text);
}
