import { NextResponse } from "next/server";
import { GEMINI_MODEL, OPENAI_MODEL } from "@/lib/aiExtractor";

export async function GET() {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY?.trim());

  let activeProvider: "gemini" | "openai" | "demo-fallback" = "demo-fallback";
  let modelName = "Deterministik Demo Mühərriki";

  if (hasGemini) {
    activeProvider = "gemini";
    modelName = `${GEMINI_MODEL} (Vision)`;
  } else if (hasOpenAi) {
    activeProvider = "openai";
    modelName = `${OPENAI_MODEL} (Vision)`;
  }

  return NextResponse.json({
    configured: hasGemini || hasOpenAi,
    hasGemini,
    hasOpenAi,
    activeProvider,
    modelName,
  });
}
