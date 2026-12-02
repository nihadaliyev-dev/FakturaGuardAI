/**
 * Document composer engine — the preventive half of the product.
 *
 * `auditEngine.ts` catches an error after a supplier has already billed it.
 * This file stops the accountant from creating one in the first place: prices
 * arrive from the contract, units convert on screen, and every total is
 * computed rather than typed.
 *
 * It deliberately adds **no new arithmetic**. `evaluateDraft()` produces the
 * guards an accountant needs while typing, and `draftToInvoice()` hands the
 * finished draft to `runDeterministicAudit()` — the same engine, the same
 * rules, the same numbers. If the composer and the auditor could disagree,
 * one of them would be lying; a test asserts they do not.
 */

import {
  foldText,
  matchSku,
  resolveConversion,
  runDeterministicAudit,
} from "@/lib/auditEngine";
import { CBAR_RATES, PURCHASE_ORDERS, WAREHOUSE_GRNS } from "@/data/mockErpDb";
import type { CatalogItem } from "@/lib/catalogSource";
import type {
  AuditResult,
  CurrencyCode,
  ExtractedInvoice,
  ExtractedLineItem,
  TrafficLightStatus,
  I18nMessage,
} from "@/types/invoice";

function round2(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

export interface DraftLine {
  /** Stable row id. Never sent anywhere — UI identity only. */
  id: string;
  skuCode: string | null;
  description: string;
  rawQuantity: number;
  /** What the accountant is buying in: may be a packaging unit ("qutu"). */
  rawUnit: string;
  /** Per `rawUnit`, in the document currency. Auto-filled, still editable. */
  unitPrice: number;
}

export interface DraftDocument {
  documentNumber: string;
  documentDate: string;
  supplierName: string;
  supplierVoen: string;
  poNumber: string;
  currency: CurrencyCode;
  vatRate: number;
  lines: DraftLine[];
}

export type GuardSeverity = "INFO" | "WARN" | "BLOCK";

export interface DraftGuard {
  lineId: string | null;
  severity: GuardSeverity;
  code: string;
  messageAz: string;
  /**
   * The same guard as a dictionary key, so the composer reads in the viewer's
   * language. `messageAz` stays the source of truth for anything written down.
   */
  messageI18n?: I18nMessage;
  /** A one-click correction. Present only when the right value is unambiguous. */
  fix?: {
    field: "unitPrice" | "rawQuantity";
    value: number;
    labelAz: string;
    labelKey?: string;
  };
}

export interface EvaluatedDraftLine {
  line: DraftLine;
  catalogItem: CatalogItem | null;
  normalizedQty: number;
  normalizedUnit: string;
  conversionFactor: number;
  conversionNote: string | null;
  /** Price per base unit, in the document currency. */
  effectiveBaseUnitPrice: number;
  contractedUnitPrice: number | null;
  grnReceivedQty: number | null;
  poOrderedQty: number | null;
  lineTotal: number;
  guards: DraftGuard[];
}

export interface DraftEvaluation {
  lines: EvaluatedDraftLine[];
  guards: DraftGuard[];
  subtotal: number;
  vatAmount: number;
  grandTotal: number;
  blockingCount: number;
  warningCount: number;
  status: TrafficLightStatus;
  /** What the draft would have cost had every guard been ignored. */
  preventedOverpaymentAzn: number;
}

/** Catalogue search for the picker. Folds diacritics, so "yag" finds "Yağ". */
export function searchCatalog(
  query: string,
  items: CatalogItem[],
  limit = 8
): CatalogItem[] {
  const q = foldText(query).trim();
  if (q.length < 2) return [];

  const terms = q.split(/\s+/).filter(Boolean);

  const scored = items
    .map((item) => {
      const name = foldText(item.erpName);
      const code = foldText(item.skuCode);
      const aliases = item.aliases.map(foldText);
      let score = 0;

      if (code.includes(q)) score += 100;
      if (name.startsWith(q)) score += 60;
      else if (name.includes(q)) score += 40;

      for (const a of aliases) {
        if (a === q) score += 50;
        else if (a.includes(q)) score += 30;
      }

      // Every term must land somewhere, so "rulman skf" beats "rulman".
      for (const t of terms) {
        if (name.includes(t) || aliases.some((a) => a.includes(t))) score += 8;
      }

      return { item, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.item.skuCode.localeCompare(b.item.skuCode));

  return scored.slice(0, limit).map((s) => s.item);
}

/**
 * Resolves a pasted free-text line the way the auditor would.
 *
 * Reuses `matchSku()` rather than a second matcher: an accountant pasting
 * "Масло гидравл. 20л канистр" from a supplier e-mail must land on exactly the
 * SKU the audit engine would have chosen, or the two halves of the product
 * disagree.
 */
export function autoResolveDescription(
  description: string,
  rawUnit: string,
  rawQuantity: number
): {
  skuCode: string;
  score: number;
  reasonAz: string;
  reasonI18n: I18nMessage[];
} | null {
  const probe: ExtractedLineItem = {
    lineNumber: 1,
    rawDescription: description,
    rawQuantity,
    rawUnit,
    unitPrice: 0,
    lineTotal: 0,
    mappedSkuCode: null,
    normalizedQty: rawQuantity,
    normalizedUnit: rawUnit,
    conversionFactor: 1,
    conversionNote: null,
    confidenceScore: 100,
  };
  const m = matchSku(probe);
  if (!m) return null;
  return {
    skuCode: m.sku.skuCode,
    score: m.score,
    reasonAz: m.matchedOn,
    reasonI18n: m.matchedOnI18n,
  };
}

function findActivePoLine(poNumber: string, skuCode: string) {
  const po = PURCHASE_ORDERS.find((p) => p.poNumber === poNumber);
  if (!po) return null;
  return po.contractedItems.find((i) => i.skuCode === skuCode) ?? null;
}

function findGrnQty(poNumber: string, skuCode: string): number | null {
  const grn = WAREHOUSE_GRNS.find((g) => g.poNumber === poNumber);
  if (!grn) return null;
  const item = grn.items.find((i) => i.skuCode === skuCode);
  return item ? item.receivedQty : null;
}

/**
 * The live check that runs on every keystroke.
 *
 * Severity is a decision, not decoration: BLOCK means the document must not be
 * issued as typed, WARN means a human should look, INFO is evidence the
 * accountant would otherwise have to work out on paper (unit conversions).
 */
export function evaluateDraft(
  draft: DraftDocument,
  catalog: CatalogItem[]
): DraftEvaluation {
  const evaluated: EvaluatedDraftLine[] = [];
  const allGuards: DraftGuard[] = [];
  let preventedOverpayment = 0;

  const cbar = CBAR_RATES[draft.currency] ?? 1;

  for (const line of draft.lines) {
    const guards: DraftGuard[] = [];
    const catalogItem =
      catalog.find((c) => c.skuCode === line.skuCode) ?? null;

    // Unit conversion goes through the audited resolver, packaging-trap order
    // and all — the composer must not have its own, looser idea of a "qutu".
    const probe: ExtractedLineItem = {
      lineNumber: 1,
      rawDescription: line.description,
      rawQuantity: line.rawQuantity,
      rawUnit: line.rawUnit,
      unitPrice: line.unitPrice,
      lineTotal: round2(line.rawQuantity * line.unitPrice),
      mappedSkuCode: line.skuCode,
      normalizedQty: line.rawQuantity,
      normalizedUnit: line.rawUnit,
      conversionFactor: 1,
      conversionNote: null,
      confidenceScore: 100,
    };

    let conversionFactor = 1;
    let conversionNote: string | null = null;
    let normalizedUnit = line.rawUnit;

    if (catalogItem) {
      const conv = resolveConversion(probe, {
        skuCode: catalogItem.skuCode,
        erpName: catalogItem.erpName,
        category: catalogItem.category,
        baseUnit: catalogItem.baseUnit,
        glAccount: catalogItem.glAccount,
        standardPriceAzn: catalogItem.standardPriceAzn,
        aliases: catalogItem.aliases,
        conversionRules: catalogItem.conversionRules,
      });
      conversionFactor = conv.factor;
      conversionNote = conv.note;
      normalizedUnit = catalogItem.baseUnit;
    }

    const normalizedQty = round2(line.rawQuantity * conversionFactor);
    const lineTotal = round2(line.rawQuantity * line.unitPrice);
    const effectiveBaseUnitPrice =
      normalizedQty > 0 ? round2(lineTotal / normalizedQty) : 0;

    const poLine = line.skuCode
      ? findActivePoLine(draft.poNumber, line.skuCode)
      : null;
    const grnReceivedQty = line.skuCode
      ? findGrnQty(draft.poNumber, line.skuCode)
      : null;

    // 1. An unidentified line never becomes a document. Same rule as the audit
    //    path: guessing a SKU once posted a calibration adapter as hydraulic oil.
    if (!line.skuCode || !catalogItem) {
      guards.push({
        lineId: line.id,
        severity: "BLOCK",
        code: "SKU_UNRESOLVED",
        messageAz:
          "Kataloqdan mal seçilməyib — sənəd bu sətirlə yaradıla bilməz.",
        messageI18n: { key: "SKU_UNRESOLVED" },
      });
    }

    // 2. Make the conversion visible. This is the single most common source of
    //    a hand-typed 100x error: "2 qutu" is not "2 ədəd".
    if (conversionFactor !== 1) {
      guards.push({
        lineId: line.id,
        severity: "INFO",
        code: "UNIT_CONVERTED",
        messageAz:
          conversionNote ??
          `${line.rawQuantity} ${line.rawUnit} × ${conversionFactor} = ${normalizedQty} ${normalizedUnit}`,
        messageI18n: {
          key: "UNIT_CONVERTED",
          params: {
            raw: `${line.rawQuantity} ${line.rawUnit}`,
            normalized: normalizedQty,
            unit: normalizedUnit,
            rule: conversionNote ?? `×${conversionFactor}`,
          },
        },
      });
    }

    if (line.rawQuantity <= 0) {
      guards.push({
        lineId: line.id,
        severity: "BLOCK",
        code: "QTY_INVALID",
        messageAz: "Miqdar sıfırdan böyük olmalıdır.",
        messageI18n: { key: "QTY_INVALID" },
      });
    }

    // 3. Contract price is authoritative. Paying above it is the exact leakage
    //    the audit engine blocks downstream — catch it before the document exists.
    if (poLine) {
      if (effectiveBaseUnitPrice > poLine.contractedUnitPrice + 0.001) {
        const over = round2(
          (effectiveBaseUnitPrice - poLine.contractedUnitPrice) * normalizedQty
        );
        preventedOverpayment += over * cbar;
        guards.push({
          lineId: line.id,
          severity: "BLOCK",
          code: "PRICE_ABOVE_CONTRACT",
          messageAz: `Qiymət müqavilədən yüksəkdir: ${effectiveBaseUnitPrice.toFixed(
            2
          )} ↔ ${poLine.contractedUnitPrice.toFixed(2)} ${draft.currency}/${normalizedUnit}. Fərq ${over.toFixed(
            2
          )} ${draft.currency}.`,
          fix: {
            field: "unitPrice",
            value: round2(poLine.contractedUnitPrice / conversionFactor),
            labelAz: "Müqavilə qiymətini tətbiq et",
            labelKey: "fixApplyContractPrice",
          },
          messageI18n: {
            key: "PRICE_ABOVE_CONTRACT",
            params: {
              actual: `${effectiveBaseUnitPrice.toFixed(2)} ${draft.currency}/${normalizedUnit}`,
              expected: `${poLine.contractedUnitPrice.toFixed(2)} ${draft.currency}/${normalizedUnit}`,
            },
          },
        });
      }

      if (normalizedQty > poLine.orderedQty + 0.001) {
        guards.push({
          lineId: line.id,
          severity: "BLOCK",
          code: "QTY_ABOVE_PO",
          messageAz: `Sifarişdən çox: ${normalizedQty} ${normalizedUnit} ↔ sifarişdə ${poLine.orderedQty} ${normalizedUnit}.`,
          fix: {
            field: "rawQuantity",
            value: round2(poLine.orderedQty / conversionFactor),
            labelAz: "Sifariş miqdarına endir",
            labelKey: "fixLowerToPo",
          },
          messageI18n: {
            key: "QTY_ABOVE_PO",
            params: {
              actual: `${normalizedQty} ${normalizedUnit}`,
              expected: `${poLine.orderedQty} ${normalizedUnit}`,
            },
          },
        });
      }
    } else if (line.skuCode) {
      guards.push({
        lineId: line.id,
        severity: "WARN",
        code: "OFF_CONTRACT",
        messageAz: `${line.skuCode} ${draft.poNumber} sifarişində yoxdur — müqavilə qiyməti ilə yoxlanıla bilmir, Satınalma şöbəsinin təsdiqi lazımdır.`,
        messageI18n: { key: "OFF_CONTRACT" },
      });

      // No contract to check against, so the catalogue list price is the only
      // reference left. A warning, never a block: list prices go stale.
      if (
        catalogItem &&
        effectiveBaseUnitPrice > catalogItem.standardPriceAzn * 1.15
      ) {
        guards.push({
          lineId: line.id,
          severity: "WARN",
          code: "PRICE_ABOVE_CATALOG",
          messageAz: `Kataloq qiymətindən 15%-dən çox yüksək: ${effectiveBaseUnitPrice.toFixed(
            2
          )} ↔ ${catalogItem.standardPriceAzn.toFixed(2)} AZN/${normalizedUnit}.`,
          messageI18n: {
            key: "PRICE_ABOVE_CATALOG",
            params: {
              actual: `${effectiveBaseUnitPrice.toFixed(2)} AZN/${normalizedUnit}`,
              expected: `${catalogItem.standardPriceAzn.toFixed(2)} AZN/${normalizedUnit}`,
            },
          },
        });
      }
    }

    // 4. The warehouse is the ground truth for what arrived.
    if (grnReceivedQty !== null && normalizedQty > grnReceivedQty + 0.001) {
      guards.push({
        lineId: line.id,
        severity: "WARN",
        code: "QTY_ABOVE_GRN",
        messageAz: `Anbar qəbulundan çox: ${normalizedQty} ${normalizedUnit} ↔ qəbul edilən ${grnReceivedQty} ${normalizedUnit}.`,
        messageI18n: {
          key: "QTY_ABOVE_GRN",
          params: {
            actual: `${normalizedQty} ${normalizedUnit}`,
            expected: `${grnReceivedQty} ${normalizedUnit}`,
          },
        },
        fix: {
          field: "rawQuantity",
          value: round2(grnReceivedQty / conversionFactor),
          labelAz: "Anbar miqdarına uyğunlaşdır",
          labelKey: "fixLowerToGrn",
        },
      });
    }

    evaluated.push({
      line,
      catalogItem,
      normalizedQty,
      normalizedUnit,
      conversionFactor,
      conversionNote,
      effectiveBaseUnitPrice,
      contractedUnitPrice: poLine?.contractedUnitPrice ?? null,
      grnReceivedQty,
      poOrderedQty: poLine?.orderedQty ?? null,
      lineTotal,
      guards,
    });
    allGuards.push(...guards);
  }

  if (draft.lines.length === 0) {
    allGuards.push({
      lineId: null,
      severity: "BLOCK",
      code: "EMPTY_DOCUMENT",
      messageAz: "Sənəddə heç bir sətir yoxdur.",
      messageI18n: { key: "EMPTY_DOCUMENT" },
    });
  }

  // Totals are computed here and nowhere else. The accountant never types a
  // subtotal, so a subtotal can never be wrong. VAT is applied exactly once.
  const subtotal = round2(
    evaluated.reduce((sum, l) => sum + l.lineTotal, 0)
  );
  const vatAmount = round2((subtotal * draft.vatRate) / 100);
  const grandTotal = round2(subtotal + vatAmount);

  const blockingCount = allGuards.filter((g) => g.severity === "BLOCK").length;
  const warningCount = allGuards.filter((g) => g.severity === "WARN").length;

  return {
    lines: evaluated,
    guards: allGuards,
    subtotal,
    vatAmount,
    grandTotal,
    blockingCount,
    warningCount,
    status:
      blockingCount > 0 ? "RED" : warningCount > 0 ? "YELLOW" : "GREEN",
    preventedOverpaymentAzn: round2(preventedOverpayment),
  };
}

/**
 * Projects the draft onto the shape the audit engine consumes, so a composed
 * document can be run through the exact same 3-way match as a supplier's.
 */
export function draftToInvoice(
  draft: DraftDocument,
  evaluation: DraftEvaluation
): ExtractedInvoice {
  const lineItems: ExtractedLineItem[] = evaluation.lines.map((l, idx) => ({
    lineNumber: idx + 1,
    rawDescription: l.catalogItem?.erpName ?? l.line.description,
    rawQuantity: l.line.rawQuantity,
    rawUnit: l.line.rawUnit,
    unitPrice: l.line.unitPrice,
    lineTotal: l.lineTotal,
    mappedSkuCode: l.line.skuCode,
    normalizedQty: l.normalizedQty,
    normalizedUnit: l.normalizedUnit,
    conversionFactor: l.conversionFactor,
    conversionNote: l.conversionNote,
    confidenceScore: 100,
  }));

  const grn = WAREHOUSE_GRNS.find((g) => g.poNumber === draft.poNumber);

  return {
    invoiceNumber: draft.documentNumber,
    invoiceDate: draft.documentDate,
    supplierName: draft.supplierName,
    supplierVoen: draft.supplierVoen,
    poNumber: draft.poNumber,
    grnNumber: grn?.grnNumber,
    currency: draft.currency,
    subtotal: evaluation.subtotal,
    vatRate: draft.vatRate,
    vatAmount: evaluation.vatAmount,
    grandTotal: evaluation.grandTotal,
    lineItems,
    sourceType: "upload",
    extractionEngine: "FakturaGuard Sənəd Qurucusu (əl ilə daxil edilmə)",
  };
}

/** Runs the composed draft through the production audit engine, unchanged. */
export function auditDraft(
  draft: DraftDocument,
  evaluation: DraftEvaluation
): AuditResult {
  return runDeterministicAudit(draftToInvoice(draft, evaluation));
}
