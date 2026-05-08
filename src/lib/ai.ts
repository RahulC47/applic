import OpenAI from "openai";

const globalForAI = globalThis as unknown as { openai: OpenAI };

export const openai =
  globalForAI.openai ||
  new OpenAI({
    apiKey: process.env.DEEPSEEK_API_KEY,
    baseURL: "https://api.deepseek.com",
  });

if (process.env.NODE_ENV !== "production") globalForAI.openai = openai;
