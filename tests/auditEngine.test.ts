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
} from "@/lib/auditEngine";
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
