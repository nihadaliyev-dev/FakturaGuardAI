/**
 * Deterministic Math Shield + 3-Way Match — regression suite.
 *
 * The audit engine is the one component the pitch claims is zero-hallucination,
 * so it is the one component that must be provably correct. Every test below
 * either locks in a demo figure quoted in README.md or guards a defect that was
 * found and fixed.
 *
 * Run: npm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  runDeterministicAudit,
  resolveConversion,
  resolveSku,
  matchSku,
  summarizeLeakageByCategory,
} from "@/lib/auditEngine";
import { computeRoi, DEFAULT_ROI_ASSUMPTIONS } from "@/lib/roiModel";
import { coerceExtraction, ExtractedInvoiceSchema } from "@/lib/aiExtractor";
import {
  auditDraft,
  autoResolveDescription,
  evaluateDraft,
  searchCatalog,
} from "@/lib/documentBuilder";
import type { DraftDocument } from "@/lib/documentBuilder";
import { MOCK_CATALOG } from "@/lib/catalogSource";
import { az, ru, en, resolveEngineMessage } from "@/lib/i18n";
import { PURCHASE_ORDERS } from "@/data/mockErpDb";
import { naiveOcrMatch, naiveBlobConversion } from "@/lib/ocrBaseline";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  buildAuditTrail,
  generate1CXml,
  generateExcelCsv,
  generateSapOdooPayload,
  AUDIT_ENGINE_VERSION,
} from "@/lib/erpExporters";
import {
  SAMPLE_CLEAN_INVOICE,
  SAMPLE_TRAP_INVOICE,
  SAMPLE_DUPLICATE_INVOICE,
  SAMPLE_YELLOW_INVOICE,
} from "@/data/sampleInvoices";
import type { ExtractedInvoice, ExtractedLineItem } from "@/types/invoice";

// --------------------------------------------------------------------------
// helpers
// --------------------------------------------------------------------------

function line(over: Partial<ExtractedLineItem> = {}): ExtractedLineItem {
  return {
    lineNumber: 1,
    rawDescription: "Test mal",
    rawQuantity: 1,
    rawUnit: "ədəd",
    unitPrice: 1,
    lineTotal: 1,
    mappedSkuCode: null,
    normalizedQty: 1,
    normalizedUnit: "ədəd",
    conversionFactor: 1,
    conversionNote: null,
    confidenceScore: 99,
    ...over,
  };
}

function invoice(over: Partial<ExtractedInvoice> = {}): ExtractedInvoice {
  const lineItems = over.lineItems ?? [line()];
  const subtotal = over.subtotal ?? lineItems.reduce((s, l) => s + l.lineTotal, 0);
  const vatAmount = over.vatAmount ?? Math.round(subtotal * 18) / 100;
  return {
    invoiceNumber: "INV-TEST-1",
    invoiceDate: "2026-12-01",
    supplierName: "Test Təchizatçı MMC",
    supplierVoen: "1402938471",
    poNumber: "PO-2026-101",
    grnNumber: "GRN-2026-402",
    currency: "AZN",
    vatRate: 18,
    grandTotal: Math.round((subtotal + vatAmount) * 100) / 100,
    sourceType: "upload",
    ...over,
    subtotal,
    vatAmount,
    lineItems,
  };
}

const clone = <T,>(v: T): T => structuredClone(v);

// --------------------------------------------------------------------------
// Demo scenarios — these figures are quoted in README.md and on stage.
// --------------------------------------------------------------------------

describe("demo scenarios (figures quoted in README)", () => {
  it("Sample 1 (clean) auto-approves with zero leakage", () => {
    const r = runDeterministicAudit(clone(SAMPLE_CLEAN_INVOICE));
    assert.equal(r.status, "GREEN");
    assert.equal(r.totalLeakageBlockedAzn, 0);
    assert.equal(r.mathSummary.calculatedSubtotal, 9500);
    assert.equal(r.mathSummary.calculatedVat, 1710);
    assert.equal(r.mathSummary.calculatedGrandTotal, 11210);
    assert.equal(r.anomalies.length, 0);
  });

  it("Sample 2 (trap) blocks exactly 1,490.00 net / 1,758.20 gross", () => {
    const r = runDeterministicAudit(clone(SAMPLE_TRAP_INVOICE));
    assert.equal(r.status, "RED");
    assert.equal(r.totalLeakageBlockedAzn, 1490);
    assert.equal(r.totalLeakageWithVatAzn, 1758.2);
    assert.equal(r.mathSummary.approvedPayableNetAzn, 10020);
    assert.equal(r.mathSummary.approvedPayableGrossAzn, 11823.6);

    const overcharge = r.anomalies.find((a) => a.type === "PRICE_OVERCHARGE");
    const shortage = r.anomalies.find((a) => a.type === "QTY_SHORTAGE");
    assert.equal(overcharge?.financialImpactAzn, 1250, "SKF 6205 overcharge");
    assert.equal(shortage?.financialImpactAzn, 240, "M12x40 bolt shortage");
  });

  it("Sample 2 resolves the Russian line to SKU-2041 at 100 litr", () => {
    const r = runDeterministicAudit(clone(SAMPLE_TRAP_INVOICE));
    const oil = r.auditedLines[0];
    assert.equal(oil.mappedSkuCode, "SKU-2041");
    assert.equal(oil.normalizedQty, 100);
    assert.equal(oil.normalizedUnit, "litr");
    assert.equal(oil.lineStatus, "GREEN", "correctly priced line must not be flagged");
  });

  it("duplicate invoice blocks the whole payment", () => {
    const r = runDeterministicAudit(clone(SAMPLE_DUPLICATE_INVOICE));
    assert.equal(r.status, "RED");
    assert.equal(r.mathSummary.approvedPayableNetAzn, 0);
    assert.equal(r.mathSummary.approvedPayableGrossAzn, 0);
    assert.equal(r.duplicateMatch?.erpDocNumber, "1C-DOC-008871");
    assert.ok(r.anomalies.some((a) => a.type === "DUPLICATE_INVOICE"));
  });

  it("unmapped SKU routes to human review, not auto-approval", () => {
    const r = runDeterministicAudit(clone(SAMPLE_YELLOW_INVOICE));
    assert.equal(r.status, "YELLOW");
    assert.equal(r.totalLeakageBlockedAzn, 0);
    assert.ok(r.anomalies.some((a) => a.type === "UNMAPPED_SKU"));
  });
});

// --------------------------------------------------------------------------
// REGRESSION: packaging words in the description must not convert units.
// --------------------------------------------------------------------------

describe("unit conversion (regression: 100x inflation)", () => {
  const boltLine = (over: Partial<ExtractedLineItem> = {}) =>
    line({
      rawDescription: "Metal Bərkidici Bolt M12x40 (Qutu 100 əd)",
      mappedSkuCode: "SKU-4092",
      unitPrice: 1.2,
      ...over,
    });

  it("does NOT apply a box rule when the supplier already billed in base units", () => {
    const conv = resolveConversion(
      boltLine({ rawQuantity: 2000, rawUnit: "ədəd", lineTotal: 2400 }),
      resolveSku(boltLine())
    );
    assert.equal(conv.factor, 1, "'Qutu' in the description must not trigger x100");
    assert.equal(conv.unit, "ədəd");
  });

  it("reports the true 240.00 AZN shortage, not a phantom 2,378.40", () => {
    const r = runDeterministicAudit(
      invoice({
        supplierName: "AvroTexnika Supply LLC",
        supplierVoen: "1701122331",
        poNumber: "PO-2026-104",
        grnNumber: "GRN-2026-409",
        lineItems: [boltLine({ rawQuantity: 2000, rawUnit: "ədəd", lineTotal: 2400 })],
      })
    );
    assert.equal(r.auditedLines[0].normalizedQty, 2000);
    assert.equal(r.auditedLines[0].effectiveBaseUnitPriceAzn, 1.2);
    assert.equal(r.auditedLines[0].qtyShortageBaseUnits, 200);
    assert.equal(r.auditedLines[0].qtyShortageAzn, 240);
    assert.equal(r.totalLeakageBlockedAzn, 240);
  });

  it("still converts when the billed UNIT names the packaging", () => {
    // 20 qutu x 100 = 2,000 ədəd — the real trap-invoice line.
    const conv = resolveConversion(
      boltLine({ rawQuantity: 20, rawUnit: "qutu", lineTotal: 2400 }),
      resolveSku(boltLine())
    );
    assert.equal(conv.factor, 100);
    assert.equal(conv.unit, "ədəd");
  });

  it("still converts from a foreign-language description when the unit is opaque", () => {
    // "5 шт" of "20л канистр" -> 100 litr. The unit alone says nothing.
    const ru = line({
      rawDescription: "Масло гидравл. 20л канистр (ISO VG 46)",
      rawUnit: "шт",
      rawQuantity: 5,
      mappedSkuCode: "SKU-2041",
    });
    const conv = resolveConversion(ru, resolveSku(ru));
    assert.equal(conv.factor, 20);
    assert.equal(conv.unit, "litr");
  });

  it("treats base-unit synonyms (pcs, шт, kg, m) as already converted", () => {
    for (const unit of ["pcs", "ədəd", "şt"]) {
      const l = line({
        rawDescription: "Kontaktor Siemens 3RT2026-1BB40 (24V DC)",
        rawUnit: unit,
        mappedSkuCode: "SKU-7014",
      });
      assert.equal(resolveConversion(l, resolveSku(l)).factor, 1, `unit: ${unit}`);
    }
  });
});

// --------------------------------------------------------------------------
// Semantic SKU matching — scored, order-independent, never guesses.
// --------------------------------------------------------------------------

describe("semantic SKU matching", () => {
  const byDescription = (rawDescription: string) =>
    matchSku(line({ rawDescription, mappedSkuCode: null }));

  it("maps every supplier spelling in the demo catalogue", () => {
    const cases: Array<[string, string]> = [
      ["Polad Lövhə ST37 (4mm) isti yayma", "SKU-3011"],
      ["Qaynaq Elektrodu ESAB OK 46.00 (5kq paket)", "SKU-3055"],
      ["Kəsmə Diski Ø230x2.0mm Bosch Professional", "SKU-5018"],
      ["Sənaye Qoruyucu Əlcək Nitril (Cüt)", "SKU-6012"],
      ["Paslanmaz Polad Boru Ø50mm AISI 304", "SKU-3089"],
      ["Antikorroziv Astar Boya Boz (20L vedrə)", "SKU-2095"],
      ["Sənaye Rulmanı SKF 6205-2RS (İsveç)", "SKU-1088"],
      ["Metal Bərkidici Bolt M12x40 (Qutu 100 əd)", "SKU-4092"],
      ["Siemens Contactor 3RT2026-1BB40 24V DC", "SKU-7014"],
      ["Ötürücü Qayış Optibelt SPA-1600", "SKU-1094"],
      ["Güc Kabeli NYY-J 4x16 mm² (Mis)", "SKU-7040"],
      ["Təzyiq Sensoru Danfoss MBS 3000 (0-16 bar)", "SKU-8019"],
      ["Festo Pneumatic Cylinder DSBC-63-200", "SKU-1120"],
      ["Altıbucaqlı Qayka M12 DIN 934 (Sinklənmiş)", "SKU-4115"],
    ];
    for (const [description, expected] of cases) {
      assert.equal(byDescription(description)?.sku.skuCode, expected, description);
    }
  });

  it("maps Russian and English descriptions to the same SKUs", () => {
    assert.equal(
      byDescription("Масло гидравл. 20л канистр (ISO VG 46)")?.sku.skuCode,
      "SKU-2041"
    );
    assert.equal(
      byDescription("Масло редукторное Mobilgear 600 XP 220 (20л канистр)")?.sku.skuCode,
      "SKU-2062"
    );
    assert.equal(
      byDescription("Deep groove ball bearing SKF 6205-2RS")?.sku.skuCode,
      "SKU-1088"
    );
  });

  it("survives OCR noise: missing Azerbaijani diacritics", () => {
    // A scanner or a non-AZ keyboard drops ə / ğ / ı / ş.
    assert.equal(byDescription("Senaye Rulmani SKF 6205-2RS")?.sku.skuCode, "SKU-1088");
    assert.equal(byDescription("Otürücü Qayis Optibelt SPA-1600")?.sku.skuCode, "SKU-1094");
    assert.equal(byDescription("Tezyiq Sensoru Danfoss MBS 3000")?.sku.skuCode, "SKU-8019");
  });

  it("does not confuse two different M12 fasteners", () => {
    // Bolt M12x40 and Nut M12 DIN 934 share the 'M12' prefix but are distinct SKUs.
    assert.equal(byDescription("Bolt M12x40 sinklənmiş")?.sku.skuCode, "SKU-4092");
    assert.equal(byDescription("Qayka M12 DIN 934")?.sku.skuCode, "SKU-4115");
  });

  it("returns null for a genuinely unknown item rather than guessing", () => {
    assert.equal(byDescription("Xüsusi Kalibrləmə Adapteri G1/2-M20 (Yeni Kataloqsuz)"), null);
    assert.equal(byDescription("Ofis üçün A4 kağız 80 q/m2"), null);
    assert.equal(byDescription(""), null);
  });

  it("explains every match it makes", () => {
    const m = byDescription("Sənaye Rulmanı SKF 6205-2RS (İsveç)");
    assert.ok(m, "expected a match");
    assert.ok(m!.score >= 30);
    assert.ok(m!.matchedOn.length > 0, "an accountant must see WHY it matched");
    assert.match(m!.matchedOn, /6205/);
  });

  it("is independent of ERP_SKUS declaration order", () => {
    // SKU-2041 is first in the catalogue. A description that merely shares a
    // weak token with it must not win by position alone.
    const m = byDescription("Antikorroziv Astar Boya Boz 20L");
    assert.equal(m?.sku.skuCode, "SKU-2095");
  });

  it("records the match score and reason on the audited line", () => {
    const r = runDeterministicAudit(clone(SAMPLE_TRAP_INVOICE));
    for (const l of r.auditedLines) {
      assert.ok(typeof l.skuMatchScore === "number", "score recorded");
      assert.ok(l.skuMatchNote, "reason recorded");
    }
  });

  it("resolveSku stays a thin wrapper over matchSku", () => {
    const l = line({ rawDescription: "Festo Pneumatic Cylinder DSBC-63-200" });
    assert.equal(resolveSku(l)?.skuCode, matchSku(l)?.sku.skuCode);
  });
});

// --------------------------------------------------------------------------
// REGRESSION: VAT must be applied exactly once.
// --------------------------------------------------------------------------

describe("leakage arithmetic (regression: double-counted VAT)", () => {
  it("a 100 AZN line overstatement costs exactly 118.00 gross, not 139.24", () => {
    const r = runDeterministicAudit(
      invoice({
        lineItems: [
          line({
            rawDescription: "Polad Lövhə ST37 (4mm)",
            mappedSkuCode: "SKU-3011",
            rawQuantity: 2500,
            rawUnit: "kq",
            unitPrice: 1.8,
            lineTotal: 4600, // supplier inflated: 2500 x 1.80 = 4,500
          }),
        ],
        subtotal: 4600,
        vatAmount: 828,
        grandTotal: 5428,
      })
    );
    assert.equal(r.status, "RED");
    assert.equal(r.mathSummary.calculatedSubtotal, 4500);
    assert.equal(r.totalLeakageBlockedAzn, 100, "net overstatement");
    assert.equal(r.totalLeakageWithVatAzn, 118, "gross — VAT applied once");
  });

  it("does not deduct a math error from a subtotal that never contained it", () => {
    const r = runDeterministicAudit(
      invoice({
        lineItems: [
          line({
            rawDescription: "Polad Lövhə ST37 (4mm)",
            mappedSkuCode: "SKU-3011",
            rawQuantity: 2500,
            rawUnit: "kq",
            unitPrice: 1.8,
            lineTotal: 4600,
          }),
        ],
        subtotal: 4600,
        vatAmount: 828,
        grandTotal: 5428,
      })
    );
    // calculatedSubtotal is already the corrected 4,500 — that IS the payable.
    assert.equal(r.mathSummary.approvedPayableNetAzn, 4500);
    assert.equal(r.mathSummary.approvedPayableGrossAzn, 5310);
  });

  it("a pure VAT error has zero net leakage and gross leakage equal to the error", () => {
    const r = runDeterministicAudit(
      invoice({
        lineItems: [
          line({
            rawDescription: "Polad Lövhə ST37 (4mm)",
            mappedSkuCode: "SKU-3011",
            rawQuantity: 2500,
            rawUnit: "kq",
            unitPrice: 1.8,
            lineTotal: 4500,
          }),
        ],
        subtotal: 4500,
        vatAmount: 900, // should be 810
        grandTotal: 5400,
      })
    );
    assert.equal(r.status, "RED");
    assert.equal(r.totalLeakageBlockedAzn, 0, "nothing wrong with the net amount");
    assert.equal(r.totalLeakageWithVatAzn, 90, "the VAT overstatement itself");
    assert.ok(r.anomalies.some((a) => a.type === "VAT_ERROR"));
  });
});

// --------------------------------------------------------------------------
// REGRESSION: a blocked payment must always state a reason.
// --------------------------------------------------------------------------

describe("triage integrity", () => {
  it("never reports RED without at least one anomaly", () => {
    // Subtotal disagrees while VAT and grand total are internally consistent.
    const r = runDeterministicAudit(
      invoice({
        lineItems: [
          line({
            rawDescription: "Polad Lövhə ST37 (4mm)",
            mappedSkuCode: "SKU-3011",
            rawQuantity: 2500,
            rawUnit: "kq",
            unitPrice: 1.8,
            lineTotal: 4500,
          }),
        ],
        subtotal: 9999,
        vatAmount: 810,
        grandTotal: 5310,
      })
    );
    assert.equal(r.status, "RED");
    assert.ok(r.anomalies.length > 0, "RED with no anomaly contradicts the UI");
    assert.ok(r.anomalies.some((a) => a.severity === "CRITICAL"));
  });

  it("an undercharging supplier is not penalised", () => {
    const r = runDeterministicAudit(
      invoice({
        supplierName: "AvroTexnika Supply LLC",
        supplierVoen: "1701122331",
        poNumber: "PO-2026-104",
        grnNumber: "GRN-2026-409",
        lineItems: [
          line({
            rawDescription: "Sənaye Rulmanı SKF 6205-2RS",
            mappedSkuCode: "SKU-1088",
            rawQuantity: 50,
            unitPrice: 100, // contracted is 120
            lineTotal: 5000,
          }),
        ],
      })
    );
    assert.equal(r.status, "GREEN");
    assert.equal(r.totalLeakageBlockedAzn, 0);
  });

  it("flags an item that is on neither the PO nor the GRN", () => {
    const r = runDeterministicAudit(
      invoice({
        supplierName: "AvroTexnika Supply LLC",
        supplierVoen: "1701122331",
        poNumber: "PO-2026-104",
        grnNumber: "GRN-2026-409",
        lineItems: [
          line({
            rawDescription: "Altıbucaqlı Qayka M12 DIN 934 (Sinklənmiş)",
            mappedSkuCode: "SKU-4115", // not in PO-2026-104
            rawQuantity: 500,
            unitPrice: 0.35,
            lineTotal: 175,
          }),
        ],
      })
    );
    assert.equal(r.status, "YELLOW", "off-contract spend must not auto-approve");
    assert.ok(r.anomalies.some((a) => a.type === "OFF_CONTRACT_ITEM"));
  });

  it("rejects a zero-quantity line (reachable via inline edits)", () => {
    const r = runDeterministicAudit(
      invoice({
        supplierName: "AvroTexnika Supply LLC",
        supplierVoen: "1701122331",
        poNumber: "PO-2026-104",
        grnNumber: "GRN-2026-409",
        lineItems: [
          line({
            rawDescription: "Sənaye Rulmanı SKF 6205-2RS",
            mappedSkuCode: "SKU-1088",
            rawQuantity: 0,
            unitPrice: 120,
            lineTotal: 0,
          }),
        ],
      })
    );
    assert.notEqual(r.status, "GREEN");
    assert.ok(r.anomalies.some((a) => a.type === "INVALID_QUANTITY"));
  });
});

// --------------------------------------------------------------------------
// Foreign currency: every comparison happens in AZN at the CBAR rate.
// --------------------------------------------------------------------------

describe("foreign currency (USD via CBAR)", () => {
  const usdInvoice = (unitPrice: number) =>
    invoice({
      invoiceNumber: "INV-TR-2026-4417",
      supplierName: "Bosphorus Endüstriyel Makina A.Ş.",
      supplierVoen: "9900412081",
      poNumber: "PO-2026-103",
      grnNumber: "GRN-2026-407",
      currency: "USD",
      lineItems: [
        line({
          rawDescription: "Festo Pneumatic Cylinder DSBC-63-200",
          mappedSkuCode: "SKU-1120",
          rawQuantity: 8,
          rawUnit: "pcs",
          unitPrice,
          lineTotal: unitPrice * 8,
        }),
      ],
    });

  it("converts the billed price to AZN before comparing with the PO", () => {
    const r = runDeterministicAudit(usdInvoice(210)); // contracted 180 USD
    assert.equal(r.mathSummary.cbarRate, 1.7);
    assert.equal(r.auditedLines[0].effectiveBaseUnitPriceAzn, 357); // 210 x 1.7
    assert.equal(r.auditedLines[0].contractedUnitPriceAzn, 306); // 180 x 1.7
    assert.equal(r.status, "RED");
    assert.equal(r.totalLeakageBlockedAzn, 408); // (357 - 306) x 8
    assert.equal(r.totalLeakageWithVatAzn, 481.44);
  });

  it("approves a USD invoice billed at the contracted rate", () => {
    const r = runDeterministicAudit(usdInvoice(180));
    assert.equal(r.status, "GREEN");
    assert.equal(r.totalLeakageBlockedAzn, 0);
  });
});

// --------------------------------------------------------------------------
// The reasoning trace is what judges watch — it must stay consistent.
// --------------------------------------------------------------------------

describe("agent reasoning trace", () => {
  it("always emits the five pipeline phases in order", () => {
    const r = runDeterministicAudit(clone(SAMPLE_TRAP_INVOICE));
    assert.deepEqual(
      r.reasoningSteps.map((s) => s.phase),
      ["VISION", "SEMANTIC_SKU", "MATH_SHIELD", "THREE_WAY_MATCH", "DECISION"]
    );
    assert.equal(r.reasoningSteps.at(-1)?.status, "error", "RED must end in error");
  });

  it("ends in success for a clean invoice", () => {
    const r = runDeterministicAudit(clone(SAMPLE_CLEAN_INVOICE));
    assert.equal(r.reasoningSteps.at(-1)?.status, "success");
  });
});

// --------------------------------------------------------------------------
// Exported documents must carry a traceable audit journal: an auditor opening
// the 1C posting a year later has to see why payment was approved or blocked.
// --------------------------------------------------------------------------

describe("export audit trail", () => {
  it("records every executed rule, document- and line-scoped", () => {
    const r = runDeterministicAudit(clone(SAMPLE_TRAP_INVOICE));
    const trail = buildAuditTrail(r);
    const codes = new Set(trail.map((e) => e.ruleCode));
    for (const code of ["R0-EXTRACT", "R2-DUPLICATE", "R1-MATH", "R3/R4-3WAY", "R5-SKU", "R8-DECISION"]) {
      assert.ok(codes.has(code), `missing rule ${code}`);
    }
    // one SKU verdict per supplier line, no more, no less
    assert.equal(
      trail.filter((e) => e.ruleCode === "R5-SKU").length,
      r.auditedLines.length
    );
    assert.equal(trail.at(0)?.ruleCode, "R0-EXTRACT");
    assert.equal(trail.at(-1)?.ruleCode, "R8-DECISION");
  });

  it("marks the price and quantity rules FAIL on the trap invoice with the exact impacts", () => {
    const r = runDeterministicAudit(clone(SAMPLE_TRAP_INVOICE));
    const trail = buildAuditTrail(r);
    const failures = trail.filter((e) => e.result === "FAIL");
    assert.ok(failures.length >= 2, "trap must fail at least price + quantity");
    const price = trail.find((e) => e.ruleCode === "R3-PRICE" && e.result === "FAIL");
    const qty = trail.find((e) => e.ruleCode === "R4-QTY" && e.result === "FAIL");
    assert.equal(price?.impactAzn, 1250);
    assert.equal(qty?.impactAzn, 240);
  });

  it("passes every rule on the clean invoice", () => {
    const r = runDeterministicAudit(clone(SAMPLE_CLEAN_INVOICE));
    const trail = buildAuditTrail(r);
    assert.equal(trail.filter((e) => e.result === "FAIL").length, 0);
    assert.equal(trail.at(-1)?.result, "PASS");
  });

  it("emits real CommerceML 2.08, not a lookalike", () => {
    const r = runDeterministicAudit(clone(SAMPLE_TRAP_INVOICE));
    const xml = generate1CXml(r);

    // The element names a 1C base actually imports. This file used to carry
    // bespoke Azerbaijani tags under a CommerceML-shaped wrapper, while the UI
    // claimed CommerceML — no 1C would have accepted it.
    assert.ok(
      xml.includes('<КоммерческаяИнформация ВерсияСхемы="2.08"'),
      "CommerceML root element missing"
    );
    for (const el of [
      "<Документ>",
      "<Контрагенты>",
      "<Контрагент>",
      "<ХозОперация>",
      "<Товары>",
      "<Товар>",
      "<БазоваяЕдиница",
      "<ЦенаЗаЕдиницу>",
      "<Количество>",
      "<Налоги>",
      "<ЗначенияРеквизитов>",
    ]) {
      assert.ok(xml.includes(el), `${el} missing from CommerceML output`);
    }

    // No remnant of the old invented schema.
    for (const stale of ["<Sənəd>", "<MallarCədvəli>", "<AuditJurnalı", "<Sətir>"]) {
      assert.equal(xml.includes(stale), false, `${stale} must be gone`);
    }

    // Both sides of the trade, keyed by VÖEN in the ИНН field 1C reads.
    assert.ok(xml.includes("<Роль>Поставщик</Роль>"));
    assert.ok(xml.includes("<Роль>Покупатель</Роль>"));
    assert.ok(xml.includes(`<ИНН>${r.invoice.supplierVoen}</ИНН>`));

    // OKEI unit code, not just a display label — 1C resolves units by code.
    assert.ok(/<БазоваяЕдиница Код="\d{3}"/.test(xml), "OKEI code missing");
  });

  it("carries the whole audit trail inside ЗначенияРеквизитов", () => {
    const r = runDeterministicAudit(clone(SAMPLE_TRAP_INVOICE));
    const xml = generate1CXml(r);
    const trail = buildAuditTrail(r);

    assert.ok(xml.includes(AUDIT_ENGINE_VERSION), "engine version must be stamped");
    assert.ok(
      xml.includes("FakturaGuard.AuditMühərriki"),
      "engine version requisite missing"
    );
    assert.ok(
      xml.includes("R8-DECISION"),
      "final decision rule missing from the XML"
    );

    // Every rule the engine ran reaches the posting — a trail that silently
    // drops entries is worse than no trail.
    const requisiteNames =
      xml.match(/<Наименование>FakturaGuard\.Audit\[[\s\S]*?<\/Наименование>/g) ?? [];
    assert.equal(requisiteNames.length, trail.length);

    // The XML must stay well-formed: no raw angle brackets leaking from details.
    const values = xml.match(/<Значение>[\s\S]*?<\/Значение>/g) ?? [];
    assert.ok(values.length > 0);
    for (const v of values) {
      assert.equal(
        v.slice("<Значение>".length, -"</Значение>".length).includes("<"),
        false
      );
    }
  });

  it("ships the journal and SKU match evidence in the SAP payload", () => {
    const r = runDeterministicAudit(clone(SAMPLE_TRAP_INVOICE));
    const payload = generateSapOdooPayload(r);
    assert.equal(payload.auditMetadata.auditEngineVersion, AUDIT_ENGINE_VERSION);
    assert.ok(payload.auditTrail.length >= 6);
    assert.ok(payload.ledgerPostings.every((p) => "skuMatchScore" in p));
  });

  it("keeps the CSV rectangular after adding the SKU match columns", () => {
    const r = runDeterministicAudit(clone(SAMPLE_TRAP_INVOICE));
    const csv = generateExcelCsv(r);
    assert.ok(csv.startsWith("\uFEFF"), "Excel needs the UTF-8 BOM");
    const rows = csv.slice(1).split("\r\n");
    const countCells = (row: string) => {
      let cells = 1;
      let inQuotes = false;
      for (const ch of row) {
        if (ch === '"') inQuotes = !inQuotes;
        else if (ch === "," && !inQuotes) cells += 1;
      }
      return cells;
    };
    const width = countCells(rows[0]);
    assert.equal(width, 24);
    for (const row of rows.slice(1)) {
      assert.equal(countCells(row), width);
    }
    assert.ok(rows[0].includes("SKU_Uygunluq_Bali"));
  });
});

// --------------------------------------------------------------------------
// CFO analytics: the leakage split must reconcile to the engine's own total,
// and the ROI model must be reproducible from its published formulas.
// --------------------------------------------------------------------------

describe("leakage breakdown by root cause", () => {
  it("sums back to totalLeakageBlockedAzn on the trap invoice", () => {
    const r = runDeterministicAudit(clone(SAMPLE_TRAP_INVOICE));
    const b = summarizeLeakageByCategory(r);
    const sum = b.priceOverchargeAzn + b.qtyShortageAzn + b.duplicateAzn + b.mathVatAzn;
    assert.equal(sum, r.totalLeakageBlockedAzn);
    assert.equal(b.priceOverchargeAzn, 1250);
    assert.equal(b.qtyShortageAzn, 240);
    assert.equal(b.duplicateAzn, 0);
  });

  it("books the whole duplicate invoice to the duplicate bucket", () => {
    const r = runDeterministicAudit(clone(SAMPLE_DUPLICATE_INVOICE));
    const b = summarizeLeakageByCategory(r);
    assert.equal(b.duplicateAzn, r.totalLeakageBlockedAzn);
    assert.equal(b.priceOverchargeAzn + b.qtyShortageAzn + b.mathVatAzn, 0);
  });

  it("is all zeroes for a clean invoice", () => {
    const r = runDeterministicAudit(clone(SAMPLE_CLEAN_INVOICE));
    assert.deepEqual(summarizeLeakageByCategory(r), {
      priceOverchargeAzn: 0,
      qtyShortageAzn: 0,
      duplicateAzn: 0,
      mathVatAzn: 0,
    });
  });
});

describe("ROI model", () => {
  it("reproduces its own published formulas", () => {
    const a = { ...DEFAULT_ROI_ASSUMPTIONS, stpRatePct: 80 };
    const r = computeRoi(a);
    // 0.8 x 0.5 + 0.2 x 6 = 1.6
    assert.equal(r.blendedMinutesPerInvoice, 1.6);
    // 850 x (25 - 1.6) / 60
    assert.equal(r.hoursSavedPerMonth, 331.5);
    assert.equal(r.laborSavingPerMonthAzn, 331.5 * 14);
    // 850 x 4% = 34 erroneous invoices; 34 x 8500 x 8% x 72%
    assert.equal(r.erroneousInvoicesPerMonth, 34);
    assert.equal(r.recoveredLeakagePerMonthAzn, 16646.4);
    assert.equal(
      r.grossBenefitPerMonthAzn,
      r.laborSavingPerMonthAzn + r.recoveredLeakagePerMonthAzn
    );
    const round2 = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;
    assert.equal(
      r.netBenefitPerMonthAzn,
      round2(r.grossBenefitPerMonthAzn - a.platformCostPerMonthAzn)
    );
    assert.equal(r.netBenefitPerYearAzn, round2(r.netBenefitPerMonthAzn * 12));
  });

  it("never claims a saving when the agent is slower than the accountant", () => {
    const r = computeRoi({
      ...DEFAULT_ROI_ASSUMPTIONS,
      manualMinutesPerInvoice: 5,
      stpRatePct: 0, // every invoice reviewed => 6 min residual > 5 min manual
    });
    assert.equal(r.hoursSavedPerMonth, 0);
    assert.equal(r.laborSavingPerMonthAzn, 0);
  });

  it("reports a loss honestly when the platform costs more than it saves", () => {
    const r = computeRoi({
      ...DEFAULT_ROI_ASSUMPTIONS,
      errorInvoiceSharePct: 0,
      invoicesPerMonth: 50,
      platformCostPerMonthAzn: 40000,
    });
    assert.ok(r.netBenefitPerMonthAzn < 0, "must be allowed to go negative");
    assert.ok(r.roiMultiple < 1);
  });

  it("clamps out-of-range inputs instead of producing nonsense", () => {
    const r = computeRoi({
      ...DEFAULT_ROI_ASSUMPTIONS,
      detectionRatePct: 480,
      errorInvoiceSharePct: -5,
      invoicesPerMonth: Number.NaN,
    });
    assert.equal(r.recoveredLeakagePerMonthAzn, 0); // leakage clamped to 0
    assert.ok(Number.isFinite(r.netBenefitPerYearAzn));
  });

  it("gives zero detection no recovered leakage", () => {
    const r = computeRoi({ ...DEFAULT_ROI_ASSUMPTIONS, detectionRatePct: 0 });
    assert.equal(r.recoveredLeakagePerMonthAzn, 0);
    assert.ok(r.theoreticalLeakageAzn > 0, "the leakage still exists, we just miss it");
  });
});

// --------------------------------------------------------------------------
// "Niyə OCR deyil?" screen: the naive baseline is a real algorithm, not a
// strawman, and the contrasts shown on stage must stay true as data changes.
// --------------------------------------------------------------------------

describe("OCR baseline contrast (proof screen)", () => {
  const probe = (
    rawDescription: string,
    rawUnit: string,
    rawQuantity: number
  ): ExtractedLineItem => ({
    lineNumber: 1,
    rawDescription,
    rawQuantity,
    rawUnit,
    unitPrice: 1,
    lineTotal: rawQuantity,
    mappedSkuCode: null,
    normalizedQty: rawQuantity,
    normalizedUnit: rawUnit,
    conversionFactor: 1,
    conversionNote: null,
    confidenceScore: 95,
  });

  const normalizedQtyOf = (line: ExtractedLineItem) => {
    const m = matchSku(line);
    return line.rawQuantity * resolveConversion(line, m?.sku ?? null).factor;
  };

  it("packaging trap: baseline inflates 2,000 to 200,000, the engine does not", () => {
    const line = probe("Bolt M12x40 (Qutu 100 əd)", "ədəd", 2000);
    const baseline = naiveBlobConversion(line, naiveOcrMatch(line).sku);
    assert.equal(baseline.qty, 200000);
    assert.equal(normalizedQtyOf(line), 2000);
  });

  it("wrong-SKU trap: baseline picks the bolt, the engine picks the nut", () => {
    const line = probe("Qayka M12 DIN 934 (bolt M12x40 üçün)", "ədəd", 500);
    assert.equal(naiveOcrMatch(line).sku?.skuCode, "SKU-4092");
    assert.equal(matchSku(line)?.sku.skuCode, "SKU-4115");
  });

  it("OCR noise: baseline loses the line on a missing diacritic, the engine keeps it", () => {
    const line = probe("Hidravlik Yag ISO 46 kanistr", "kanistr", 3);
    assert.equal(naiveOcrMatch(line).sku, null);
    assert.equal(matchSku(line)?.sku.skuCode, "SKU-2041");
    assert.equal(normalizedQtyOf(line), 60); // 3 kanistr x 20 litr
  });

  it("agrees with the baseline on an easy, well-formed line", () => {
    const line = probe("Масло гидравл. 20л канистр", "шт", 5);
    assert.equal(naiveOcrMatch(line).sku?.skuCode, "SKU-2041");
    assert.equal(matchSku(line)?.sku.skuCode, "SKU-2041");
  });

  it("is never wired into the audit path", () => {
    const engineSource = readFileSync(
      join(process.cwd(), "src", "lib", "auditEngine.ts"),
      "utf8"
    );
    assert.equal(engineSource.includes("ocrBaseline"), false);
  });

  it("explains itself in all three languages on every preset", () => {
    // The comparison tab is a claim made on stage; a judge switching to RU or
    // EN must still read *why* the baseline landed where it did, not a blank.
    const presets: [string, string, number][] = [
      ["Bolt M12x40 (Qutu 100 əd)", "ədəd", 2000],
      ["Qayka M12 DIN 934 (bolt M12x40 üçün)", "ədəd", 500],
      ["Hidravlik Yag ISO 46 kanistr", "kanistr", 3],
      ["Масло гидравл. 20л канистр", "шт", 5],
    ];

    for (const [desc, unit, qty] of presets) {
      const line = probe(desc, unit, qty);
      const match = naiveOcrMatch(line);
      const blob = naiveBlobConversion(line, match.sku);

      for (const [name, dict] of [
        ["az", az],
        ["ru", ru],
        ["en", en],
      ] as const) {
        for (const note of [
          { msg: match.noteI18n, fallback: match.noteAz },
          { msg: blob.noteI18n, fallback: blob.noteAz },
        ]) {
          const text = resolveEngineMessage(dict, note.msg, note.fallback);
          assert.ok(
            text.trim().length > 0,
            `${name}: empty baseline note for "${desc}"`
          );
          assert.equal(
            /\{[a-zA-Z]+\}/.test(text),
            false,
            `${name}: unfilled placeholder in "${text}"`
          );
          if (name !== "az") {
            assert.notEqual(
              text,
              note.fallback,
              `${name}: baseline note "${note.msg.key}" is missing a translation`
            );
          }
        }
      }
    }
  });
});

// --------------------------------------------------------------------------
// Document composer — the preventive half. Its whole claim is that it adds no
// new arithmetic, so the tests that matter are the ones proving it agrees with
// the audit engine rather than reimplementing it.
// --------------------------------------------------------------------------

const COMPOSER_PO = PURCHASE_ORDERS[0];

function draftFromContract(
  overrides: Partial<DraftDocument> = {}
): DraftDocument {
  return {
    documentNumber: "DOC-TEST-0001",
    documentDate: "2026-12-01",
    supplierName: COMPOSER_PO.supplierName,
    supplierVoen: COMPOSER_PO.supplierVoen,
    poNumber: COMPOSER_PO.poNumber,
    currency: COMPOSER_PO.currency,
    vatRate: 18,
    lines: COMPOSER_PO.contractedItems.map((i, idx) => ({
      id: `l${idx}`,
      skuCode: i.skuCode,
      description: i.erpName,
      rawQuantity: i.orderedQty,
      rawUnit: i.unit,
      unitPrice: i.contractedUnitPrice,
    })),
    ...overrides,
  };
}

describe("document composer", () => {
  it("passes a document built straight from the contract", () => {
    const ev = evaluateDraft(draftFromContract(), MOCK_CATALOG);
    assert.equal(ev.blockingCount, 0);
    assert.equal(ev.preventedOverpaymentAzn, 0);
    assert.notEqual(ev.subtotal, 0);
  });

  it("computes totals instead of trusting a typed figure, VAT applied once", () => {
    const draft = draftFromContract();
    const ev = evaluateDraft(draft, MOCK_CATALOG);
    const expectedSubtotal = draft.lines.reduce(
      (s, l) => s + Math.round((l.rawQuantity * l.unitPrice + Number.EPSILON) * 100) / 100,
      0
    );
    assert.equal(ev.subtotal, Math.round((expectedSubtotal + Number.EPSILON) * 100) / 100);
    assert.equal(ev.vatAmount, Math.round((ev.subtotal * 0.18 + Number.EPSILON) * 100) / 100);
    assert.equal(ev.grandTotal, Math.round((ev.subtotal + ev.vatAmount + Number.EPSILON) * 100) / 100);
  });

  it("blocks a price above the contract and offers the contract price as the fix", () => {
    const draft = draftFromContract();
    const contracted = draft.lines[0].unitPrice;
    draft.lines[0].unitPrice = contracted * 1.25;

    const ev = evaluateDraft(draft, MOCK_CATALOG);
    const guard = ev.guards.find((g) => g.code === "PRICE_ABOVE_CONTRACT");
    assert.ok(guard, "overcharge must be blocked before the document exists");
    assert.equal(guard?.severity, "BLOCK");
    assert.equal(guard?.fix?.field, "unitPrice");
    assert.equal(guard?.fix?.value, contracted);
    assert.ok(ev.preventedOverpaymentAzn > 0);

    // Applying the offered fix clears it — a fix that does not fix is a lie.
    draft.lines[0].unitPrice = guard!.fix!.value;
    const after = evaluateDraft(draft, MOCK_CATALOG);
    assert.equal(
      after.guards.some((g) => g.code === "PRICE_ABOVE_CONTRACT"),
      false
    );
  });

  it("blocks ordering more than the contract covers", () => {
    const draft = draftFromContract();
    draft.lines[0].rawQuantity = draft.lines[0].rawQuantity * 2;
    const ev = evaluateDraft(draft, MOCK_CATALOG);
    const guard = ev.guards.find((g) => g.code === "QTY_ABOVE_PO");
    assert.equal(guard?.severity, "BLOCK");
  });

  it("never lets an unidentified line become a document", () => {
    const draft = draftFromContract({
      lines: [
        {
          id: "x",
          skuCode: null,
          description: "naməlum hissə",
          rawQuantity: 5,
          rawUnit: "ədəd",
          unitPrice: 10,
        },
      ],
    });
    const ev = evaluateDraft(draft, MOCK_CATALOG);
    assert.equal(ev.status, "RED");
    assert.ok(ev.guards.some((g) => g.code === "SKU_UNRESOLVED"));
  });

  it("refuses an empty document", () => {
    const ev = evaluateDraft(draftFromContract({ lines: [] }), MOCK_CATALOG);
    assert.ok(ev.guards.some((g) => g.code === "EMPTY_DOCUMENT"));
    assert.equal(ev.status, "RED");
  });

  it("applies the packaging rule, so a box is never billed as a piece", () => {
    const boxed = MOCK_CATALOG.find((c) =>
      c.conversionRules.some((r) => r.factorToBase > 1)
    );
    assert.ok(boxed, "catalogue must carry at least one packaging rule");
    const rule = boxed!.conversionRules.find((r) => r.factorToBase > 1)!;

    const draft = draftFromContract({
      lines: [
        {
          id: "b",
          skuCode: boxed!.skuCode,
          description: boxed!.erpName,
          rawQuantity: 2,
          rawUnit: rule.rawUnitKeywords[0],
          unitPrice: 1,
        },
      ],
    });
    const ev = evaluateDraft(draft, MOCK_CATALOG);
    assert.equal(ev.lines[0].normalizedQty, 2 * rule.factorToBase);
    assert.ok(ev.guards.some((g) => g.code === "UNIT_CONVERTED"));
  });

  it("agrees with the audit engine — one engine, not two", () => {
    const draft = draftFromContract();
    const ev = evaluateDraft(draft, MOCK_CATALOG);
    const verdict = auditDraft(draft, ev);

    // The composer's totals survive the audit engine's own recomputation.
    assert.equal(verdict.mathSummary.hasMathDiscrepancy, false);
    assert.equal(verdict.mathSummary.calculatedSubtotal, ev.subtotal);
    assert.equal(verdict.mathSummary.calculatedGrandTotal, ev.grandTotal);
    // A document built from the contract leaks nothing.
    assert.equal(verdict.totalLeakageBlockedAzn, 0);
  });

  it("resolves a pasted Russian supplier line to the same SKU the auditor would", () => {
    const auto = autoResolveDescription("Масло гидравл. 20л канистр", "шт", 5);
    assert.equal(auto?.skuCode, "SKU-2041");
    assert.equal(
      auto?.skuCode,
      matchSku({
        lineNumber: 1,
        rawDescription: "Масло гидравл. 20л канистр",
        rawQuantity: 5,
        rawUnit: "шт",
        unitPrice: 0,
        lineTotal: 0,
        mappedSkuCode: null,
        normalizedQty: 5,
        normalizedUnit: "шт",
        conversionFactor: 1,
        conversionNote: null,
        confidenceScore: 100,
      })?.sku.skuCode
    );
  });

  it("searches the catalogue past Azerbaijani diacritics", () => {
    const hits = searchCatalog("hidravlik yag", MOCK_CATALOG);
    assert.ok(hits.some((h) => h.skuCode === "SKU-2041"));
    assert.equal(searchCatalog("a", MOCK_CATALOG).length, 0); // too short to guess
  });
});

// --------------------------------------------------------------------------
// Vision extraction tolerance. A real supplier invoice does not carry our
// internal GRN number, and an unfamiliar date format comes back null. The
// schema used to reject the whole extraction over one null, and the caller
// then fell SILENTLY to the demo cache — a judge uploading their own invoice
// got a confident audit of someone else's document.
// --------------------------------------------------------------------------

describe("vision extraction tolerance", () => {
  const minimalRealInvoice = {
    invoiceNumber: "INV-9001",
    invoiceDate: null,
    supplierName: "Naməlum Təchizatçı MMC",
    supplierVoen: "1234567890",
    poNumber: null,
    grnNumber: null,
    currency: null,
    subtotal: null,
    vatRate: null,
    vatAmount: null,
    grandTotal: null,
    lineItems: [
      {
        lineNumber: 1,
        rawDescription: "Polad lövhə 4mm",
        rawQuantity: 100,
        rawUnit: "kq",
        unitPrice: 1.8,
        lineTotal: 180,
        mappedSkuCode: null,
        normalizedQty: null,
        normalizedUnit: null,
        conversionFactor: null,
        conversionNote: null,
        confidenceScore: null,
      },
    ],
  };

  it("survives the nulls a vision model actually returns", () => {
    const parsed = ExtractedInvoiceSchema.parse(
      coerceExtraction(minimalRealInvoice)
    );
    assert.equal(parsed.invoiceNumber, "INV-9001");
    assert.equal(parsed.invoiceDate, "");
    assert.equal(parsed.grnNumber, undefined);
    assert.equal(parsed.currency, "AZN");
    assert.equal(parsed.vatRate, 18);
    assert.equal(parsed.lineItems.length, 1);
  });

  it("never invents a SKU while filling blanks", () => {
    const parsed = ExtractedInvoiceSchema.parse(
      coerceExtraction({
        ...minimalRealInvoice,
        lineItems: [
          { ...minimalRealInvoice.lineItems[0], mappedSkuCode: "   " },
        ],
      })
    );
    assert.equal(parsed.lineItems[0].mappedSkuCode, null);
  });

  it("keeps a missing conversion factor at 1 rather than zero", () => {
    const parsed = ExtractedInvoiceSchema.parse(
      coerceExtraction(minimalRealInvoice)
    );
    assert.equal(parsed.lineItems[0].conversionFactor, 1);
    // normalizedQty falls back to the billed quantity, never to zero
    assert.equal(parsed.lineItems[0].normalizedQty, 100);
    assert.equal(parsed.lineItems[0].normalizedUnit, "kq");
  });

  it("reads supplier totals written as text in either decimal convention", () => {
    const parsed = ExtractedInvoiceSchema.parse(
      coerceExtraction({
        ...minimalRealInvoice,
        subtotal: "13 581,80",
        vatAmount: "2,071.80",
        grandTotal: "15653.60 AZN",
      })
    );
    assert.equal(parsed.subtotal, 13581.8);
    assert.equal(parsed.vatAmount, 2071.8);
    assert.equal(parsed.grandTotal, 15653.6);
  });

  it("drops empty filler rows but keeps every real line", () => {
    const parsed = ExtractedInvoiceSchema.parse(
      coerceExtraction({
        ...minimalRealInvoice,
        lineItems: [
          minimalRealInvoice.lineItems[0],
          { rawDescription: "", rawQuantity: 0 },
          { ...minimalRealInvoice.lineItems[0], lineNumber: 3 },
        ],
      })
    );
    assert.equal(parsed.lineItems.length, 2);
  });

  it("still refuses a document with no lines at all", () => {
    assert.throws(() =>
      ExtractedInvoiceSchema.parse(
        coerceExtraction({ ...minimalRealInvoice, lineItems: [] })
      )
    );
  });
});

/**
 * Trilingual UI.
 *
 * The audit engine now attaches a language-neutral `i18n` handle to every
 * anomaly and every reasoning step so the screen can be shown in AZ/RU/EN. The
 * engine's own Azerbaijani prose is unchanged and still drives the CommerceML
 * export and the audit trail — these tests guard the new field, not a new
 * source of truth.
 */
describe("engine messages are translatable", () => {
  /** Every leaf path in a dictionary, so two dictionaries can be compared. */
  const keyPaths = (obj: unknown, prefix = ""): string[] => {
    if (typeof obj !== "object" || obj === null) return [prefix];
    return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
      keyPaths(v, prefix ? `${prefix}.${k}` : k)
    );
  };

  it("all three dictionaries carry exactly the same keys", () => {
    const azKeys = keyPaths(az).sort();
    for (const [name, dict] of [
      ["ru", ru],
      ["en", en],
    ] as const) {
      const keys = keyPaths(dict).sort();
      assert.deepEqual(
        keys,
        azKeys,
        `${name}.ts has drifted from az.ts — a missing key renders blank on stage`
      );
    }
  });

  it("no dictionary leaf is empty in any language", () => {
    for (const [name, dict] of [
      ["az", az],
      ["ru", ru],
      ["en", en],
    ] as const) {
      const walk = (obj: unknown, path: string): void => {
        if (typeof obj === "string") {
          assert.ok(obj.trim().length > 0, `${name}.${path} is empty`);
          return;
        }
        for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
          walk(v, path ? `${path}.${k}` : k);
        }
      };
      walk(dict, "");
    }
  });

  it("every anomaly the trap invoice raises resolves in all three languages", () => {
    const r = runDeterministicAudit(clone(SAMPLE_TRAP_INVOICE));
    assert.ok(r.anomalies.length > 0);

    for (const anomaly of r.anomalies) {
      assert.ok(
        anomaly.i18n,
        `anomaly ${anomaly.type} carries no i18n handle — it would stay Azerbaijani under an English UI`
      );
      for (const dict of [az, ru, en]) {
        for (const msg of [anomaly.i18n!.title, anomaly.i18n!.description]) {
          const text = resolveEngineMessage(dict, msg, "__FALLBACK__");
          assert.notEqual(
            text,
            "__FALLBACK__",
            `missing engine key "${msg.key}"`
          );
          // An unfilled slot means the engine passed params the template does
          // not name, which reads as a bug on screen.
          assert.ok(
            !/\{\w+\}/.test(text),
            `unfilled placeholder in "${msg.key}": ${text}`
          );
        }
      }
    }
  });

  it("every reasoning step resolves in all three languages", () => {
    for (const invoice of [
      SAMPLE_CLEAN_INVOICE,
      SAMPLE_TRAP_INVOICE,
      SAMPLE_DUPLICATE_INVOICE,
    ]) {
      const r = runDeterministicAudit(clone(invoice));
      assert.equal(r.reasoningSteps.length, 5);

      for (const step of r.reasoningSteps) {
        assert.ok(step.i18n, `step ${step.phase} carries no i18n handle`);
        for (const dict of [az, ru, en]) {
          for (const msg of [step.i18n!.title, step.i18n!.detail]) {
            const text = resolveEngineMessage(dict, msg, "__FALLBACK__");
            assert.notEqual(text, "__FALLBACK__", `missing key "${msg.key}"`);
            assert.ok(
              !/\{\w+\}/.test(text),
              `unfilled placeholder in "${msg.key}": ${text}`
            );
          }
        }
      }
    }
  });

  it("the verdict banner, line notes and match reasons all resolve", () => {
    for (const invoice of [
      SAMPLE_CLEAN_INVOICE,
      SAMPLE_TRAP_INVOICE,
      SAMPLE_DUPLICATE_INVOICE,
    ]) {
      const r = runDeterministicAudit(clone(invoice));

      assert.ok(r.statusI18n, "verdict banner carries no i18n handle");
      const messages = [
        r.statusI18n!.label,
        r.statusI18n!.subtitle,
        ...r.auditedLines.flatMap((l) => l.statusNoteI18n ?? []),
        ...r.auditedLines.flatMap((l) => l.skuMatchNoteI18n ?? []),
      ];

      for (const dict of [az, ru, en]) {
        for (const msg of messages) {
          const text = resolveEngineMessage(dict, msg, "__FALLBACK__");
          assert.notEqual(text, "__FALLBACK__", `missing key "${msg.key}"`);
          assert.ok(
            !/\{\w+\}/.test(text),
            `unfilled placeholder in "${msg.key}": ${text}`
          );
        }
      }
    }
  });

  it("every audited line carries a structured note for its status", () => {
    // An empty note array would render a blank status cell in RU/EN while the
    // Azerbaijani prose still said something — the two must not disagree.
    const r = runDeterministicAudit(clone(SAMPLE_TRAP_INVOICE));
    for (const line of r.auditedLines) {
      assert.ok(
        (line.statusNoteI18n?.length ?? 0) > 0,
        `line ${line.lineNumber} has prose "${line.statusNote}" but no structured note`
      );
    }
  });

  it("falls back to the engine's own prose when a key is unknown", () => {
    assert.equal(
      resolveEngineMessage(az, { key: "no-such-key" }, "orijinal mətn"),
      "orijinal mətn"
    );
    assert.equal(resolveEngineMessage(az, undefined, "orijinal mətn"), "orijinal mətn");
  });

  it("never formats a number with the selected locale", () => {
    // `az-AZ` gives 8.530,00 under Node's full ICU and 8,530.00 in a browser
    // that falls back, so a locale-driven readout rendered during SSR throws a
    // hydration error on every page load. It would also move the decimal
    // separator under the demo figures README.md and the deck quote verbatim.
    const componentsDir = join(process.cwd(), "src", "components");
    const offenders: string[] = [];

    for (const file of readdirSync(componentsDir)) {
      if (!file.endsWith(".tsx")) continue;
      const source = readFileSync(join(componentsDir, file), "utf8");
      if (/toLocaleString\(\s*intlTag/.test(source)) offenders.push(file);
      if (/toLocaleString\(\s*"(?!en-US)/.test(source)) offenders.push(file);
    }

    assert.deepEqual(
      offenders,
      [],
      `format numbers with NUMBER_LOCALE: ${offenders.join(", ")}`
    );
  });

  it("the engine still emits its Azerbaijani prose for exports and the trail", () => {
    const r = runDeterministicAudit(clone(SAMPLE_TRAP_INVOICE));
    for (const anomaly of r.anomalies) {
      assert.ok(anomaly.title.trim().length > 0);
      assert.ok(anomaly.description.trim().length > 0);
    }
  });
});
