import { z } from "zod";
import { ERP_SKUS, PURCHASE_ORDERS } from "@/data/mockErpDb";
import {
  SAMPLE_CLEAN_INVOICE,
  SAMPLE_DUPLICATE_INVOICE,
  SAMPLE_TRAP_INVOICE,
  SAMPLE_YELLOW_INVOICE,
  type SampleScenarioId,
} from "@/data/sampleInvoices";
import type { ExtractedInvoice, ProcessingMode } from "@/types/invoice";

/**
 * Vision model IDs.
 *
 * NOTE: `gemini-2.5-flash` was retired by Google and now returns HTTP 404
 * ("no longer available to new users") for keys created after the cutoff, which
 * silently pushed every live extraction onto the OpenAI fallback path.
 * `gemini-3.5-flash-lite` is the replacement Google's own error response names.
 * Larger models (`gemini-3.5-flash`, `gemini-3.8-flash`) currently return 503
 * under load, so the lite model is the safer choice for a timed stage demo.
 */
export const GEMINI_MODEL = "gemini-3.5-flash-lite";
export const OPENAI_MODEL = "gpt-4o-mini";

export const ExtractedLineItemSchema = z.object({
  lineNumber: z.number().int().positive(),
  rawDescription: z.string(),
  rawQuantity: z.number().positive(),
  rawUnit: z.string(),
  unitPrice: z.number().nonnegative(),
  lineTotal: z.number().nonnegative(),
  mappedSkuCode: z.string().nullable(),
  normalizedQty: z.number().positive(),
  normalizedUnit: z.string(),
  conversionFactor: z.number().positive(),
  conversionNote: z.string().nullable(),
  confidenceScore: z.number().min(0).max(100),
});

export const ExtractedInvoiceSchema = z.object({
  invoiceNumber: z.string(),
  invoiceDate: z.string(),
  supplierName: z.string(),
  supplierVoen: z.string(),
  supplierIban: z.string().optional(),
  poNumber: z.string(),
  grnNumber: z.string().optional(),
  currency: z.enum(["AZN", "USD", "EUR", "TRY"]),
  subtotal: z.number().nonnegative(),
  vatRate: z.number().nonnegative(),
  vatAmount: z.number().nonnegative(),
  grandTotal: z.number().nonnegative(),
  lineItems: z.array(ExtractedLineItemSchema).min(1),
});

function buildSystemPrompt(): string {
  const skuContext = ERP_SKUS.map(
    (s) =>
      `- ${s.skuCode}: "${s.erpName}" | baseUnit: ${s.baseUnit} | aliases: [${s.aliases.join(
        ", "
      )}] | conversions: [${s.conversionRules
        .map((r) => r.ruleLabel)
        .join("; ")}]`
  ).join("\n");

  const poContext = PURCHASE_ORDERS.map(
    (p) =>
      `- ${p.poNumber}: Supplier="${p.supplierName}" (VÖEN: ${p.supplierVoen}), Currency=${p.currency}`
  ).join("\n");

  return `You are FakturaGuard AI, an enterprise multimodal invoice extraction and semantic SKU normalization agent for "AzərSənaye İstehsalat MMC".
Extract the supplier invoice accurately into JSON matching the exact schema.

FACTORY ERP SKU CATALOG:
${skuContext}

ACTIVE PURCHASE ORDERS:
${poContext}

RULES:
1. Preserve exact numbers printed on the invoice for rawQuantity, unitPrice, lineTotal, subtotal, vatAmount, and grandTotal (do NOT fix supplier math errors during extraction — our deterministic math shield checks them).
2. Map each item semantically (across Azerbaijani, Russian, English, Turkish) to the matching skuCode from FACTORY ERP SKU CATALOG, or null if unknown.
3. Convert rawQuantity to the SKU's baseUnit using conversionFactor (e.g., 5 pcs of 20L canister -> conversionFactor: 20, normalizedQty: 100, normalizedUnit: "litr").
4. confidenceScore MUST be an INTEGER PERCENTAGE from 0 to 100 (e.g. 98 means 98% certain).
   Do NOT return a 0-1 probability: 1 means 1% certainty, NOT "fully certain". Use 100 for a crisp digital PDF.
5. Output ONLY valid JSON matching the schema, with no markdown fences.`;
}

/**
 * Deterministic guard for the `confidenceScore` scale.
 *
 * Vision models frequently ignore the "0-100" instruction and return a 0-1
 * probability instead (1.0 = fully certain). The audit engine reads the field
 * as a percentage, so an unguarded `1` becomes "1% confidence" and sends a
 * perfectly clean invoice to YELLOW / human review.
 *
 * Anything in (0, 1] is therefore treated as a fraction and scaled up. A value
 * of exactly 0 is left alone: it means "unknown", and flagging it for review is
 * the safe outcome.
 */
function normalizeConfidenceScale<T extends ExtractedInvoice>(invoice: T): T {
  return {
    ...invoice,
    lineItems: invoice.lineItems.map((line) => ({
      ...line,
      confidenceScore:
        line.confidenceScore > 0 && line.confidenceScore <= 1
          ? Math.round(line.confidenceScore * 100)
          : Math.round(line.confidenceScore),
    })),
  };
}

function cleanJsonString(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

async function extractWithGemini(
  base64Data: string,
  mimeType: string
): Promise<ExtractedInvoice> {
  const { GoogleGenAI } = await import("@google/genai");
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: [
      {
        role: "user",
        parts: [
          { text: buildSystemPrompt() },
          {
            inlineData: {
              data: base64Data,
              mimeType,
            },
          },
          {
            text: `Return JSON with fields: invoiceNumber, invoiceDate (YYYY-MM-DD), supplierName, supplierVoen, poNumber, grnNumber, currency ("AZN"|"USD"|"EUR"|"TRY"), subtotal, vatRate (default 18), vatAmount, grandTotal, and lineItems array [{lineNumber, rawDescription, rawQuantity, rawUnit, unitPrice, lineTotal, mappedSkuCode, normalizedQty, normalizedUnit, conversionFactor, conversionNote, confidenceScore}].`,
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
      temperature: 0.1,
    },
  });

  const text = response.text || "";
  const parsed = JSON.parse(cleanJsonString(text));
  const validated = ExtractedInvoiceSchema.parse(parsed);
  return normalizeConfidenceScale({
    ...validated,
    sourceType: "upload",
    extractionEngine: `Google ${GEMINI_MODEL} Vision (Canlı API)`,
  });
}

async function extractWithOpenAi(
  base64Data: string,
  mimeType: string
): Promise<ExtractedInvoice> {
  const OpenAI = (await import("openai")).default;
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const isPdf = mimeType === "application/pdf";
  const userContent: Array<Record<string, unknown>> = [
    {
      type: "text",
      text: `Extract this industrial invoice into JSON with exact fields: invoiceNumber, invoiceDate, supplierName, supplierVoen, poNumber, grnNumber, currency ("AZN"|"USD"|"EUR"|"TRY"), subtotal, vatRate, vatAmount, grandTotal, lineItems [{lineNumber, rawDescription, rawQuantity, rawUnit, unitPrice, lineTotal, mappedSkuCode, normalizedQty, normalizedUnit, conversionFactor, conversionNote, confidenceScore}].`,
    },
  ];

  if (isPdf) {
    userContent.push({
      type: "file",
      file: {
        filename: "invoice.pdf",
        file_data: `data:${mimeType};base64,${base64Data}`,
      },
    });
  } else {
    userContent.push({
      type: "image_url",
      image_url: {
        url: `data:${mimeType};base64,${base64Data}`,
      },
    });
  }

  const completion = await client.chat.completions.create({
    model: OPENAI_MODEL,
    temperature: 0.1,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: buildSystemPrompt() },
      {
        role: "user",
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        content: userContent as any,
      },
    ],
  });

  const rawText = completion.choices[0]?.message?.content || "{}";
  const parsed = JSON.parse(cleanJsonString(rawText));
  const validated = ExtractedInvoiceSchema.parse(parsed);
  return normalizeConfidenceScale({
    ...validated,
    sourceType: "upload",
    extractionEngine: `OpenAI ${OPENAI_MODEL} Vision (Canlı API)`,
  });
}

function inferFallbackFromUpload(
  fileName?: string,
  base64Data?: string,
  mimeType?: string
): ExtractedInvoice {
  const lowerName = (fileName || "").toLowerCase();

  // Check if SVG or text contains clean invoice markers
  if (base64Data && (mimeType?.includes("svg") || mimeType?.includes("text"))) {
    try {
      const decoded = Buffer.from(base64Data, "base64").toString("utf-8");
      if (decoded.includes("INV-2026-0841") || decoded.includes("PO-2026-101")) {
        return {
          ...structuredClone(SAMPLE_CLEAN_INVOICE),
          sourceType: "upload",
          extractionEngine: "Demo Keş Mühərriki (Fayl İmzası Tanındı)",
        };
      }
      if (decoded.includes("INV-2026-0912") || decoded.includes("PO-2026-104")) {
        return {
          ...structuredClone(SAMPLE_TRAP_INVOICE),
          sourceType: "upload",
          extractionEngine: "Demo Keş Mühərriki (Fayl İmzası Tanındı)",
        };
      }
    } catch {
      // Ignore decode issues
    }
  }

  if (
    lowerName.includes("841") ||
    lowerName.includes("clean") ||
    lowerName.includes("temiz") ||
    lowerName.includes("101") ||
    lowerName.includes("standart")
  ) {
    return {
      ...structuredClone(SAMPLE_CLEAN_INVOICE),
      sourceType: "upload",
      extractionEngine: "Demo Sürətli Rejim (Avto-Keş)",
    };
  }

  // Default rich uploaded scenario -> Trap invoice so any random file upload in Demo Mode demonstrates full anomaly detection
  return {
    ...structuredClone(SAMPLE_TRAP_INVOICE),
    sourceType: "upload",
    extractionEngine: "Demo Sürətli Rejim (Səhnə Qoruma Keşi)",
  };
}

export interface ExtractInvoiceOptions {
  mode: ProcessingMode;
  sampleId?: SampleScenarioId;
  fileBase64?: string;
  mimeType?: string;
  fileName?: string;
}

export async function extractInvoiceData(
  options: ExtractInvoiceOptions
): Promise<ExtractedInvoice> {
  const { mode, sampleId, fileBase64, mimeType, fileName } = options;

  // Preloaded 1-click sample scenarios
  if (sampleId === "sample-clean") {
    return structuredClone(SAMPLE_CLEAN_INVOICE);
  }
  if (sampleId === "sample-trap") {
    return structuredClone(SAMPLE_TRAP_INVOICE);
  }
  if (sampleId === "sample-duplicate") {
    return structuredClone(SAMPLE_DUPLICATE_INVOICE);
  }
  if (sampleId === "sample-yellow") {
    return structuredClone(SAMPLE_YELLOW_INVOICE);
  }

  // Uploaded file handling
  if (mode === "live" && fileBase64 && mimeType) {
    // SVG is XML text; if Gemini/OpenAI receives SVG, raster or text prompt works best
    if (process.env.GEMINI_API_KEY?.trim()) {
      try {
        return await extractWithGemini(fileBase64, mimeType);
      } catch (err) {
        console.warn("Gemini extraction fallback triggered:", err);
      }
    }
    if (process.env.OPENAI_API_KEY?.trim()) {
      try {
        return await extractWithOpenAi(fileBase64, mimeType);
      } catch (err) {
        console.warn("OpenAI extraction fallback triggered:", err);
      }
    }
  }

  return inferFallbackFromUpload(fileName, fileBase64, mimeType);
}
