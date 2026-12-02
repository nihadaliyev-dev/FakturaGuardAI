import { NextResponse } from "next/server";
import { GEMINI_MODEL, OPENAI_MODEL } from "@/lib/aiExtractor";
import { describeOneCTarget, isOneCConfigured } from "@/lib/onecClient";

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
    // Whether the ERP push is a real OData call or a labelled simulation. The
    // UI must never claim a live posting it did not make.
    oneCConfigured: isOneCConfigured(),
    oneCTarget: describeOneCTarget(),
  });
}
