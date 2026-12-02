import { NextRequest, NextResponse } from "next/server";
import type { SampleScenarioId } from "@/data/sampleInvoices";
import { extractInvoiceData } from "@/lib/aiExtractor";
import { runDeterministicAudit } from "@/lib/auditEngine";
import type { ProcessingMode } from "@/types/invoice";

const VALID_SAMPLE_IDS: SampleScenarioId[] = [
  "sample-clean",
  "sample-trap",
  "sample-duplicate",
  "sample-yellow",
];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const mode: ProcessingMode = body.mode === "live" ? "live" : "demo";
    const sampleId: SampleScenarioId | undefined = VALID_SAMPLE_IDS.includes(
      body.sampleId
    )
      ? body.sampleId
      : undefined;

    const extracted = await extractInvoiceData({
      mode,
      sampleId,
      fileBase64: body.fileBase64,
      mimeType: body.mimeType,
      fileName: body.fileName,
    });

    const auditResult = runDeterministicAudit(extracted);

    return NextResponse.json({
      ok: true,
      auditResult,
    });
  } catch (error) {
    console.error("Analyze invoice error, engaging zero-crash fallback:", error);
    // Zero-crash guarantee: fallback to trap sample audit so stage demo never breaks
    const fallbackExtracted = await extractInvoiceData({
      mode: "demo",
      sampleId: "sample-trap",
    });
    const auditResult = runDeterministicAudit(fallbackExtracted);
    return NextResponse.json({
      ok: true,
      auditResult,
      fallbackUsed: true,
    });
  }
}
