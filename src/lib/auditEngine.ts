import {
  CBAR_RATES,
  ERP_SKUS,
  HISTORICAL_INVOICES,
  PURCHASE_ORDERS,
  WAREHOUSE_GRNS,
} from "@/data/mockErpDb";
import type {
  AgentReasoningStep,
  AuditAnomaly,
  AuditedLineItem,
  AuditResult,
  ErpSku,
  ExtractedInvoice,
  ExtractedLineItem,
  LeakageBreakdownAzn,
  TrafficLightStatus,
  UnitConversionRule,
  I18nMessage,
} from "@/types/invoice";

function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

function round4(val: number): number {
  return Math.round((val + Number.EPSILON) * 10000) / 10000;
}

function formatAzn(amount: number): string {
  return amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export interface SkuMatch {
  sku: ErpSku;
  /** 0-100. Below MIN_ACCEPT_SCORE the line is left unmapped for human review. */
  score: number;
  /** Azerbaijani explanation of WHY this SKU was chosen — shown to the accountant. */
  matchedOn: string;
  /** The same reasons as dictionary keys, so the caption translates. */
  matchedOnI18n: I18nMessage[];
}

/** A match this weak is not a match; the line goes to human review instead. */
const MIN_ACCEPT_SCORE = 30;

/**
 * Folds Azerbaijani diacritics and strips punctuation so that OCR noise and
 * keyboard-layout differences do not break matching: a supplier who types
 * "Hidravlik Yag ISO 46" (no ğ) must still reach SKU-2041.
 *
 * Cyrillic is deliberately NOT transliterated — it is a different script, not
 * an accent, and the catalogue carries explicit Russian aliases for it.
 */
export function foldText(value: string): string {
  return value
    .toLowerCase()
    .replace(/ə/g, "e")
    .replace(/ğ/g, "g")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u")
    .replace(/ç/g, "c")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * Tokens carrying a digit — part numbers, dimensions, grades: 6205, m12x40,
 * 3rt2026, 1bb40, spa 1600, 4x16, 20л. In an industrial catalogue these are by
 * far the strongest identity signal, so they are scored heavily.
 */
function partNumberTokens(folded: string): Set<string> {
  return new Set(
    folded.split(" ").filter((t) => t.length >= 2 && /\d/.test(t))
  );
}

function contentWords(folded: string): Set<string> {
  return new Set(folded.split(" ").filter((w) => w.length >= 4));
}

/**
 * Scores every catalogue entry against the supplier's free-text description and
 * returns the single best match, or null.
 *
 * This replaces a first-match-wins substring scan whose result depended on the
 * declaration order of ERP_SKUS: a 6-character alias appearing early in the
 * array beat a full ERP-name match appearing later. Scoring removes that
 * ordering dependence entirely, and an exact tie is now reported as "no match"
 * so an ambiguous line reaches an accountant instead of being silently guessed.
 */
export function matchSku(line: ExtractedLineItem): SkuMatch | null {
  // The extractor's explicit code is authoritative when it names a real SKU.
  if (line.mappedSkuCode) {
    const exact = ERP_SKUS.find(
      (s) => s.skuCode.toUpperCase() === line.mappedSkuCode?.toUpperCase()
    );
    if (exact) {
      return {
        sku: exact,
        score: 100,
        matchedOn: `SKU kodu birbaşa uyğunlaşdı (${exact.skuCode})`,
        matchedOnI18n: [
          { key: "matchExactCode", params: { sku: exact.skuCode } },
        ],
      };
    }
  }

  const desc = foldText(line.rawDescription);
  if (!desc) return null;

  const descParts = partNumberTokens(desc);
  const descWords = contentWords(desc);

  let best: SkuMatch | null = null;
  let runnerUpScore = 0;

  for (const sku of ERP_SKUS) {
    const foldedName = foldText(sku.erpName);
    const foldedAliases = sku.aliases.map(foldText);
    const reasons: string[] = [];
    const reasonsI18n: I18nMessage[] = [];
    let score = 0;

    // Full ERP name present verbatim — the strongest textual signal.
    if (foldedName && desc.includes(foldedName)) {
      score += 60;
      reasons.push("ERP adı tam uyğun gəldi");
      reasonsI18n.push({ key: "matchFullName" });
    }

    // Longest matching alias wins: a longer alias is a more specific claim.
    let bestAlias = "";
    for (const alias of foldedAliases) {
      if (alias && desc.includes(alias) && alias.length > bestAlias.length) {
        bestAlias = alias;
      }
    }
    if (bestAlias) {
      score += 30 + Math.min(bestAlias.length, 30);
      reasons.push(`çoxdilli sinonim: "${bestAlias}"`);
      reasonsI18n.push({ key: "matchAlias", params: { alias: bestAlias } });
    }

    // Catalogue / part numbers.
    const skuParts = partNumberTokens(
      `${foldedName} ${foldedAliases.join(" ")}`
    );
    const sharedParts = [...descParts].filter((t) => skuParts.has(t));
    if (sharedParts.length > 0) {
      score += sharedParts.reduce((acc, t) => acc + 6 + t.length * 2, 0);
      reasons.push(`kataloq nömrəsi: ${sharedParts.join(", ")}`);
      reasonsI18n.push({
        key: "matchPartNumber",
        params: { parts: sharedParts.join(", ") },
      });
    }

    // Generic word overlap is a weak tiebreaker only, hence the hard cap.
    const skuWords = contentWords(`${foldedName} ${foldedAliases.join(" ")}`);
    const sharedWords = [...descWords].filter((w) => skuWords.has(w));
    score += Math.min(sharedWords.length * 3, 15);

    if (score > (best?.score ?? 0)) {
      runnerUpScore = best?.score ?? 0;
      best = {
        sku,
        score: Math.min(100, score),
        matchedOn: reasons.join(" • ") || "qismən söz uyğunluğu",
        matchedOnI18n:
          reasonsI18n.length > 0 ? reasonsI18n : [{ key: "matchPartialWords" }],
      };
    } else if (score > runnerUpScore) {
      runnerUpScore = score;
    }
  }

  if (!best || best.score < MIN_ACCEPT_SCORE) return null;
  // Two catalogue entries fit equally well: never guess, hand it to a human.
  if (best.score === runnerUpScore) return null;
  return best;
}

/** Convenience wrapper: the matched SKU, or null. */
export function resolveSku(line: ExtractedLineItem): ErpSku | null {
  return matchSku(line)?.sku ?? null;
}

/**
 * Units that mean "already the ERP base unit" when a supplier writes them.
 * Keyed by ERP baseUnit, values are lowercase supplier spellings (AZ/RU/EN/TR).
 */
const BASE_UNIT_SYNONYMS: Record<string, string[]> = {
  ədəd: ["ədəd", "əd", "ed", "adet", "pcs", "pc", "piece", "şt", "st", "шт", "штук", "ea"],
  litr: ["litr", "lt", "l", "liter", "litre", "л", "литр"],
  kq: ["kq", "kg", "kilo", "kiloqram", "кг", "килограмм"],
  metr: ["metr", "m", "meter", "metre", "mt", "м", "метр"],
  dəst: ["dəst", "dest", "set", "компл", "комплект"],
};

function isAlreadyBaseUnit(rawUnit: string, baseUnit: string): boolean {
  const raw = rawUnit.trim().toLowerCase();
  const base = baseUnit.trim().toLowerCase();
  if (!raw) return false;
  if (raw === base) return true;
  return (BASE_UNIT_SYNONYMS[base] ?? []).includes(raw);
}

/**
 * Infers the deterministic unit-conversion factor for a line.
 *
 * ORDER MATTERS — this function previously searched `rawUnit + rawDescription`
 * as one blob, so a packaging word that appeared only in the *description*
 * ("Bolt M12x40 (Qutu 100 əd)") triggered a x100 conversion even though the
 * supplier had already billed in the ERP base unit. That inflated 2,000 ədəd to
 * 200,000 ədəd and fabricated a six-figure phantom warehouse shortage.
 *
 * The resolution order is now:
 *   1. rawUnit is already the base unit (or a known synonym) -> factor 1, stop.
 *   2. A conversion rule keyword matches `rawUnit` -> use it (authoritative).
 *   3. Only then, a rule keyword matching the description -> use it.
 *   4. Fall back to the extractor's own conversionFactor, then to 1.
 */
export function resolveConversion(
  line: ExtractedLineItem,
  sku: ErpSku | null
): { factor: number; unit: string; note: string | null } {
  if (!sku) {
    return {
      factor: line.conversionFactor > 0 ? line.conversionFactor : 1,
      unit: line.normalizedUnit || line.rawUnit,
      note: line.conversionNote,
    };
  }

  // (1) Supplier already billed in the ERP base unit: no packaging rule may apply.
  if (isAlreadyBaseUnit(line.rawUnit, sku.baseUnit)) {
    return { factor: 1, unit: sku.baseUnit, note: null };
  }

  const rawUnitText = line.rawUnit.toLowerCase();
  const descriptionText = line.rawDescription.toLowerCase();

  const applyRule = (rule: UnitConversionRule) => {
    const convertedQty = round2(line.rawQuantity * rule.factorToBase);
    return {
      factor: rule.factorToBase,
      unit: sku.baseUnit,
      note:
        line.conversionNote ||
        `${line.rawQuantity} ${line.rawUnit} → ${convertedQty} ${sku.baseUnit} (${rule.ruleLabel})`,
    };
  };

  // (2) The billed unit itself names the packaging — authoritative.
  for (const rule of sku.conversionRules) {
    if (rule.rawUnitKeywords.some((kw) => rawUnitText.includes(kw.toLowerCase()))) {
      return applyRule(rule);
    }
  }

  // (3) Only now consider the free-text description.
  for (const rule of sku.conversionRules) {
    if (rule.rawUnitKeywords.some((kw) => descriptionText.includes(kw.toLowerCase()))) {
      return applyRule(rule);
    }
  }

  // If caller explicitly set conversionFactor > 1 and unit matches baseUnit
  if (line.conversionFactor > 1) {
    return {
      factor: line.conversionFactor,
      unit: sku.baseUnit,
      note:
        line.conversionNote ||
        `${line.rawQuantity} ${line.rawUnit} × ${line.conversionFactor} = ${round2(
          line.rawQuantity * line.conversionFactor
        )} ${sku.baseUnit}`,
      };
  }

  return {
    factor: 1,
    unit: sku.baseUnit,
    note:
      line.rawUnit.toLowerCase() !== sku.baseUnit.toLowerCase()
        ? `${line.rawUnit} → ${sku.baseUnit}`
        : line.conversionNote,
  };
}

/**
 * Pure TypeScript Deterministic Math Shield + 3-Way Matching Engine (PO + GRN + Historical Duplicates)
 */
export function runDeterministicAudit(invoice: ExtractedInvoice): AuditResult {
  const now = new Date();
  const cbarRate = CBAR_RATES[invoice.currency] ?? 1.0;
  const anomalies: AuditAnomaly[] = [];

  // Lookup PO and GRN
  const matchedPo =
    PURCHASE_ORDERS.find(
      (po) => po.poNumber.toUpperCase() === invoice.poNumber.trim().toUpperCase()
    ) ||
    PURCHASE_ORDERS.find((po) => po.supplierVoen === invoice.supplierVoen) ||
    null;

  const matchedGrn =
    (invoice.grnNumber
      ? WAREHOUSE_GRNS.find(
          (g) => g.grnNumber.toUpperCase() === invoice.grnNumber?.trim().toUpperCase()
        )
      : null) ||
    (matchedPo
      ? WAREHOUSE_GRNS.find((g) => g.poNumber === matchedPo.poNumber)
      : null) ||
    null;

  // Rule 2: Duplicate Invoice Check
  const duplicateMatch =
    HISTORICAL_INVOICES.find(
      (hist) =>
        hist.invoiceNumber.toUpperCase() ===
          invoice.invoiceNumber.trim().toUpperCase() &&
        hist.supplierVoen === invoice.supplierVoen.trim()
    ) || null;

  const auditedLines: AuditedLineItem[] = [];
  let calculatedSubtotal = 0;
  let conversionsPerformed = 0;
  let firstConversionExample = "";

  for (const rawLine of invoice.lineItems) {
    const skuMatch = matchSku(rawLine);
    const sku = skuMatch?.sku ?? null;
    const conv = resolveConversion(rawLine, sku);
    const normalizedQty = round4(rawLine.rawQuantity * conv.factor);

    if (conv.factor > 1 || (conv.note && conv.note.trim().length > 0)) {
      conversionsPerformed += 1;
      if (!firstConversionExample) {
        firstConversionExample = `${rawLine.rawQuantity} ${rawLine.rawUnit} → ${normalizedQty} ${conv.unit}`;
      }
    }

    // Rule 1 (Line level): Deterministic Math Shield
    const calculatedLineTotal = round2(rawLine.rawQuantity * rawLine.unitPrice);
    const mathDiscrepancy = round2(rawLine.lineTotal - calculatedLineTotal);
    calculatedSubtotal = round2(calculatedSubtotal + calculatedLineTotal);

    const effectiveBaseUnitPriceInInvCurrency =
      normalizedQty > 0
        ? round4(calculatedLineTotal / normalizedQty)
        : rawLine.unitPrice;
    const effectiveBaseUnitPriceAzn = round4(
      effectiveBaseUnitPriceInInvCurrency * cbarRate
    );

    // Find PO & GRN lines
    const poLine =
      sku && matchedPo
        ? matchedPo.contractedItems.find((i) => i.skuCode === sku.skuCode) || null
        : null;
    const poCbarRate = matchedPo ? CBAR_RATES[matchedPo.currency] ?? 1.0 : 1.0;
    const contractedUnitPriceAzn = poLine
      ? round4(poLine.contractedUnitPrice * poCbarRate)
      : null;

    const grnLine =
      sku && matchedGrn
        ? matchedGrn.items.find((i) => i.skuCode === sku.skuCode) || null
        : null;

    let priceOverchargeAzn = 0;
    let qtyShortageBaseUnits = 0;
    let qtyShortageAzn = 0;
    let lineStatus: TrafficLightStatus = "GREEN";
    const lineNotes: string[] = [];
    // Structured twin of lineNotes, pushed at every site the prose is pushed,
    // so the status column reads in the viewer's language.
    const lineNotesI18n: I18nMessage[] = [];

    if (Math.abs(mathDiscrepancy) > 0.01) {
      lineStatus = "RED";
      const impactAzn = round2(Math.max(0, mathDiscrepancy) * cbarRate);
      lineNotes.push(
        `Riyazi xəta: ${rawLine.rawQuantity} × ${rawLine.unitPrice.toFixed(
          2
        )} = ${calculatedLineTotal.toFixed(2)} (Fakturada: ${rawLine.lineTotal.toFixed(
          2
        )})`
      );
      anomalies.push({
        id: `math-line-${rawLine.lineNumber}`,
        type: "MATH_ERROR",
        severity: "CRITICAL",
        lineNumber: rawLine.lineNumber,
        skuCode: sku?.skuCode,
        title: `Sətir #${rawLine.lineNumber}: Təchizatçı Vurma Xətası`,
        description: `"${rawLine.rawDescription}" üzrə ${rawLine.rawQuantity} × ${rawLine.unitPrice.toFixed(
          2
        )} = ${calculatedLineTotal.toFixed(
          2
        )} ${invoice.currency} olmalı ikən fakturada ${rawLine.lineTotal.toFixed(
          2
        )} ${invoice.currency} göstərilib.`,
        financialImpactAzn: impactAzn,
        expectedValue: `${calculatedLineTotal.toFixed(2)} ${invoice.currency}`,
        actualValue: `${rawLine.lineTotal.toFixed(2)} ${invoice.currency}`,
        i18n: {
          title: { key: "lineMathTitle", params: { line: rawLine.lineNumber } },
          description: {
            key: "lineMathDesc",
            params: {
              desc: rawLine.rawDescription,
              qty: rawLine.rawQuantity,
              price: rawLine.unitPrice.toFixed(2),
              expected: calculatedLineTotal.toFixed(2),
              actual: rawLine.lineTotal.toFixed(2),
              currency: invoice.currency,
            },
          },
        },
      });
    }

    // Rule 3: PO Price Match
    if (poLine && contractedUnitPriceAzn !== null) {
      const unitDiffAzn = effectiveBaseUnitPriceAzn - contractedUnitPriceAzn;
      if (unitDiffAzn > 0.005) {
        priceOverchargeAzn = round2(unitDiffAzn * normalizedQty);
        lineStatus = "RED";
        lineNotes.push(
          `PO Qiymət aşımı: +${formatAzn(priceOverchargeAzn)} AZN`
        );
        lineNotesI18n.push({
          key: "notePriceOvercharge",
          params: { amount: formatAzn(priceOverchargeAzn) },
        });
        anomalies.push({
          id: `po-price-${rawLine.lineNumber}`,
          type: "PRICE_OVERCHARGE",
          severity: "CRITICAL",
          lineNumber: rawLine.lineNumber,
          skuCode: sku?.skuCode,
          title: `Qiymət Şişirtməsi Aşkarlandı (${sku?.skuCode})`,
          description: `${matchedPo?.poNumber} müqaviləsi üzrə "${
            sku?.erpName
          }" üçün təsdiqlənmiş vahid qiymət ${contractedUnitPriceAzn.toFixed(
            2
          )} AZN/${conv.unit} olduğu halda, təchizatçı ${effectiveBaseUnitPriceAzn.toFixed(
            2
          )} AZN/${conv.unit} (${normalizedQty} ${conv.unit}) hesablayıb.`,
          financialImpactAzn: priceOverchargeAzn,
          referenceDoc: matchedPo?.poNumber,
          expectedValue: `${contractedUnitPriceAzn.toFixed(2)} AZN / ${conv.unit}`,
          actualValue: `${effectiveBaseUnitPriceAzn.toFixed(2)} AZN / ${conv.unit}`,
          i18n: {
            title: {
              key: "priceOverchargeTitle",
              params: { sku: sku?.skuCode ?? "" },
            },
            description: {
              key: "priceOverchargeDesc",
              params: {
                po: matchedPo?.poNumber ?? "",
                item: sku?.erpName ?? "",
                expected: contractedUnitPriceAzn.toFixed(2),
                actual: effectiveBaseUnitPriceAzn.toFixed(2),
                unit: conv.unit,
                qty: normalizedQty,
              },
            },
          },
        });
      }
    }

    // Rule 4: GRN Warehouse Quantity Match
    if (grnLine) {
      const shortage = round2(normalizedQty - grnLine.receivedQty);
      if (shortage > 0.001) {
        qtyShortageBaseUnits = shortage;
        // Value shortage at contracted price (or effective price if higher overcharge already counted above) so we never double-count
        const baseValuationPriceAzn =
          contractedUnitPriceAzn !== null
            ? Math.min(effectiveBaseUnitPriceAzn, contractedUnitPriceAzn)
            : effectiveBaseUnitPriceAzn;
        qtyShortageAzn = round2(shortage * baseValuationPriceAzn);
        lineStatus = "RED";
        lineNotes.push(
          `Anbar kəsiri: -${shortage} ${conv.unit} (${formatAzn(qtyShortageAzn)} AZN)`
        );
        lineNotesI18n.push({
          key: "noteShortage",
          params: {
            shortage,
            unit: conv.unit,
            amount: formatAzn(qtyShortageAzn),
          },
        });
        anomalies.push({
          id: `grn-qty-${rawLine.lineNumber}`,
          type: "QTY_SHORTAGE",
          severity: "CRITICAL",
          lineNumber: rawLine.lineNumber,
          skuCode: sku?.skuCode,
          title: `Anbar Miqdar Kəsiri (${sku?.skuCode})`,
          description: `Fakturada ${normalizedQty.toLocaleString(
            "en-US"
          )} ${conv.unit} (${rawLine.rawQuantity} ${
            rawLine.rawUnit
          }) göstərilib, lakin Anbar Qəbul Aktı (${
            matchedGrn?.grnNumber
          }) üzrə anbara faktiki ${grnLine.receivedQty.toLocaleString(
            "en-US"
          )} ${conv.unit} daxil olub. ${shortage} ${conv.unit} çatışmır!`,
          financialImpactAzn: qtyShortageAzn,
          referenceDoc: matchedGrn?.grnNumber,
          expectedValue: `${grnLine.receivedQty.toLocaleString("en-US")} ${conv.unit}`,
          actualValue: `${normalizedQty.toLocaleString("en-US")} ${conv.unit}`,
          i18n: {
            title: {
              key: "qtyShortageTitle",
              params: { sku: sku?.skuCode ?? "" },
            },
            description: {
              key: "qtyShortageDesc",
              params: {
                billed: normalizedQty.toLocaleString("en-US"),
                unit: conv.unit,
                rawQty: rawLine.rawQuantity,
                rawUnit: rawLine.rawUnit,
                grn: matchedGrn?.grnNumber ?? "",
                received: grnLine.receivedQty.toLocaleString("en-US"),
                shortage,
              },
            },
          },
        });
      }
    }

    // Rule 6: Off-Contract Item — billed SKU exists in the catalog but is on
    // neither the matched PO nor the GRN. Without this rule such a line had no
    // price reference and no receipt reference, so every check was skipped and
    // it auto-approved as "100% matched" while being entirely uncontrolled.
    if (sku && matchedPo && !poLine) {
      if (lineStatus !== "RED") lineStatus = "YELLOW";
      lineNotes.push("Müqavilədən kənar mal — satınalma təsdiqi tələb olunur");
      lineNotesI18n.push({ key: "noteOffContract" });
      anomalies.push({
        id: `off-contract-${rawLine.lineNumber}`,
        type: "OFF_CONTRACT_ITEM",
        severity: "WARNING",
        lineNumber: rawLine.lineNumber,
        skuCode: sku.skuCode,
        title: `Müqavilədən Kənar Mal (${sku.skuCode})`,
        description: `"${sku.erpName}" ${matchedPo.poNumber} saylı Satınalma Sifarişinin tərkibində yoxdur${
          grnLine ? "" : `, ${matchedGrn?.grnNumber || "Anbar Qəbul Aktı"} üzrə də qeydə alınmayıb`
        }. Müqavilə qiyməti olmadığı üçün qiymət yoxlaması aparıla bilmir — Satınalma Departamentinin təsdiqi tələb olunur.`,
        financialImpactAzn: 0,
        referenceDoc: matchedPo.poNumber,
        expectedValue: `${matchedPo.poNumber} tərkibində olan mal`,
        actualValue: `${sku.skuCode} — müqavilədə yoxdur`,
        i18n: {
          title: { key: "offContractTitle", params: { sku: sku.skuCode } },
          // Two keys rather than one with an optional clause: the GRN number is
          // not always known, and a template left with an empty slot reads as a
          // bug on screen.
          description: {
            key: grnLine ? "offContractDesc" : "offContractDescNoGrn",
            params: { item: sku.erpName, po: matchedPo.poNumber },
          },
        },
      });
    }

    // Rule 7: Invalid quantity. Reachable through inline accountant edits, which
    // coerce unparseable input to 0 — a zero-quantity line must never auto-approve.
    if (rawLine.rawQuantity <= 0) {
      if (lineStatus !== "RED") lineStatus = "YELLOW";
      lineNotes.push("Miqdar sıfır və ya mənfidir — yoxlama tələb olunur");
      lineNotesI18n.push({ key: "noteInvalidQty" });
      anomalies.push({
        id: `invalid-qty-${rawLine.lineNumber}`,
        type: "INVALID_QUANTITY",
        severity: "WARNING",
        lineNumber: rawLine.lineNumber,
        skuCode: sku?.skuCode,
        title: `Yanlış Miqdar (Sətir #${rawLine.lineNumber})`,
        description: `"${rawLine.rawDescription}" sətrində miqdar ${rawLine.rawQuantity} olaraq göstərilib. Sıfır və ya mənfi miqdarlı sətir ERP-yə göndərilə bilməz.`,
        financialImpactAzn: 0,
        i18n: {
          title: {
            key: "invalidQtyTitle",
            params: { line: rawLine.lineNumber },
          },
          description: {
            key: "invalidQtyDesc",
            params: {
              desc: rawLine.rawDescription,
              qty: rawLine.rawQuantity,
            },
          },
        },
      });
    }

    // Rule 5 (Line level): Unmapped SKU or Low Confidence
    if (lineStatus === "GREEN") {
      if (!sku) {
        lineStatus = "YELLOW";
        lineNotes.push("ERP SKU tapılmadı — Mühasib təsdiqi tələb olunur");
        lineNotesI18n.push({ key: "noteUnmappedSku" });
        anomalies.push({
          id: `unmapped-${rawLine.lineNumber}`,
          type: "UNMAPPED_SKU",
          severity: "WARNING",
          lineNumber: rawLine.lineNumber,
          title: `Naməlum Məhsul Kodu (Sətir #${rawLine.lineNumber})`,
          description: `"${rawLine.rawDescription}" zavodun ERP SKU kataloqunda avtomatik tapılmadı. Cədvəldən uyğun SKU seçin.`,
          financialImpactAzn: 0,
          i18n: {
            title: {
              key: "unmappedSkuTitle",
              params: { line: rawLine.lineNumber },
            },
            description: {
              key: "unmappedSkuDesc",
              params: { desc: rawLine.rawDescription },
            },
          },
        });
      } else if (rawLine.confidenceScore < 95) {
        lineStatus = "YELLOW";
        lineNotes.push(
          `Aşağı AI əminliyi (${rawLine.confidenceScore}%) — Yoxlama tövsiyə olunur`
        );
        lineNotesI18n.push({
          key: "noteLowConfidence",
          params: { confidence: rawLine.confidenceScore },
        });
        anomalies.push({
          id: `conf-${rawLine.lineNumber}`,
          type: "LOW_CONFIDENCE",
          severity: "WARNING",
          lineNumber: rawLine.lineNumber,
          skuCode: sku.skuCode,
          title: `Aşağı Oxunuş Əminliyi (${rawLine.confidenceScore}%)`,
          description: `Sətir #${rawLine.lineNumber} ("${rawLine.rawDescription}") üzrə simvol əminliyi 95%-dən aşağıdır.`,
          financialImpactAzn: 0,
          i18n: {
            title: {
              key: "lowConfidenceTitle",
              params: { confidence: rawLine.confidenceScore },
            },
            description: {
              key: "lowConfidenceDesc",
              params: {
                line: rawLine.lineNumber,
                desc: rawLine.rawDescription,
              },
            },
          },
        });
      } else {
        lineNotes.push("PO və Anbar ilə 100% uyğundur");
        lineNotesI18n.push({ key: "noteFullMatch" });
      }
    }

    auditedLines.push({
      ...rawLine,
      mappedSkuCode: sku?.skuCode ?? null,
      erpName: sku?.erpName ?? null,
      glAccount: sku?.glAccount ?? null,
      normalizedQty,
      normalizedUnit: conv.unit,
      conversionFactor: conv.factor,
      conversionNote: conv.note,
      calculatedLineTotal,
      mathDiscrepancy,
      effectiveBaseUnitPriceAzn,
      contractedUnitPriceAzn,
      poOrderedQty: poLine?.orderedQty ?? null,
      grnReceivedQty: grnLine?.receivedQty ?? null,
      priceOverchargeAzn,
      qtyShortageBaseUnits,
      qtyShortageAzn,
      lineStatus,
      statusNote: lineNotes.join(" • "),
      statusNoteI18n: lineNotesI18n,
      skuMatchScore: skuMatch?.score ?? null,
      skuMatchNote: skuMatch?.matchedOn ?? null,
      skuMatchNoteI18n: skuMatch?.matchedOnI18n ?? null,
    });
  }

  // Header Math Shield checks
  const vatRate = invoice.vatRate ?? 18;
  const calculatedVat = round2(calculatedSubtotal * (vatRate / 100));
  const calculatedGrandTotal = round2(calculatedSubtotal + calculatedVat);

  const subtotalDiff = round2(invoice.subtotal - calculatedSubtotal);
  const vatDiff = round2(invoice.vatAmount - calculatedVat);
  const grandTotalDiff = round2(invoice.grandTotal - calculatedGrandTotal);

  const hasHeaderMathError =
    Math.abs(subtotalDiff) > 0.01 ||
    Math.abs(vatDiff) > 0.01 ||
    Math.abs(grandTotalDiff) > 0.01;

  if (Math.abs(vatDiff) > 0.01) {
    const vatImpactAzn = round2(Math.max(0, vatDiff) * cbarRate);
    anomalies.push({
      id: "header-vat-error",
      type: "VAT_ERROR",
      severity: "CRITICAL",
      title: `18% ƏDV Hesablama Uyğunsuzluğu`,
      description: `Deterministik Riyazi Qalxan üzrə ${calculatedSubtotal.toFixed(
        2
      )} ${invoice.currency} məbləğinin 18% ƏDV-si ${calculatedVat.toFixed(
        2
      )} ${invoice.currency} etməlidir (Fakturada: ${invoice.vatAmount.toFixed(
        2
      )} ${invoice.currency}).`,
      financialImpactAzn: vatImpactAzn,
      expectedValue: `${calculatedVat.toFixed(2)} ${invoice.currency}`,
      actualValue: `${invoice.vatAmount.toFixed(2)} ${invoice.currency}`,
      i18n: {
        title: { key: "vatErrorTitle", params: { rate: vatRate } },
        description: {
          key: "vatErrorDesc",
          params: {
            subtotal: calculatedSubtotal.toFixed(2),
            rate: vatRate,
            expected: calculatedVat.toFixed(2),
            actual: invoice.vatAmount.toFixed(2),
            currency: invoice.currency,
          },
        },
      },
    });
  } else if (Math.abs(grandTotalDiff) > 0.01) {
    const totalImpactAzn = round2(Math.max(0, grandTotalDiff) * cbarRate);
    anomalies.push({
      id: "header-total-error",
      type: "MATH_ERROR",
      severity: "CRITICAL",
      title: `Yekun Məbləğ Riyazi Xətası`,
      description: `Sətirlərin və ƏDV-nin dəqiq cəmi ${calculatedGrandTotal.toFixed(
        2
      )} ${invoice.currency} olduğu halda, fakturada ${invoice.grandTotal.toFixed(
        2
      )} ${invoice.currency} göstərilib.`,
      financialImpactAzn: totalImpactAzn,
      expectedValue: `${calculatedGrandTotal.toFixed(2)} ${invoice.currency}`,
      actualValue: `${invoice.grandTotal.toFixed(2)} ${invoice.currency}`,
      i18n: {
        title: { key: "grandTotalErrorTitle" },
        description: {
          key: "grandTotalErrorDesc",
          params: {
            expected: calculatedGrandTotal.toFixed(2),
            actual: invoice.grandTotal.toFixed(2),
            currency: invoice.currency,
          },
        },
      },
    });
  } else if (Math.abs(subtotalDiff) > 0.01) {
    // Subtotal disagrees while VAT and grand total happen to be internally
    // consistent. Without this branch `hasHeaderMathError` still forced RED but
    // produced no anomaly at all, so the UI showed "Payment Blocked — 0.00 AZN"
    // next to the green "no discrepancies detected" panel.
    const subtotalImpactAzn = round2(Math.max(0, subtotalDiff) * cbarRate);
    anomalies.push({
      id: "header-subtotal-error",
      type: "MATH_ERROR",
      severity: "CRITICAL",
      title: `ƏDV-siz Yekun (Subtotal) Uyğunsuzluğu`,
      description: `Sətirlərin dəqiq cəmi ${calculatedSubtotal.toFixed(
        2
      )} ${invoice.currency} olduğu halda, fakturada ƏDV-siz məbləğ ${invoice.subtotal.toFixed(
        2
      )} ${invoice.currency} göstərilib.`,
      financialImpactAzn: subtotalImpactAzn,
      expectedValue: `${calculatedSubtotal.toFixed(2)} ${invoice.currency}`,
      actualValue: `${invoice.subtotal.toFixed(2)} ${invoice.currency}`,
      i18n: {
        title: { key: "subtotalErrorTitle" },
        description: {
          key: "subtotalErrorDesc",
          params: {
            expected: calculatedSubtotal.toFixed(2),
            actual: invoice.subtotal.toFixed(2),
            currency: invoice.currency,
          },
        },
      },
    });
  }

  // Duplicate invoice check impact
  const calculatedGrandTotalAzn = round2(calculatedGrandTotal * cbarRate);
  if (duplicateMatch) {
    anomalies.unshift({
      id: "duplicate-invoice",
      type: "DUPLICATE_INVOICE",
      severity: "CRITICAL",
      title: `Təkrar (Dublikat) Faktura Aşkarlandı!`,
      description: `${duplicateMatch.invoiceNumber} nömrəli faktura (${duplicateMatch.supplierName}) artıq ${duplicateMatch.paidDate} tarixində ödənilib (ERP Sənəd №: ${duplicateMatch.erpDocNumber}). Təkrar ödəniş dərhal bloklandı!`,
      financialImpactAzn: calculatedGrandTotalAzn,
      referenceDoc: duplicateMatch.erpDocNumber,
      expectedValue: "Yeni unikal faktura",
      actualValue: `Ödənilmiş sənəd (${duplicateMatch.paidDate})`,
      i18n: {
        title: { key: "duplicateTitle" },
        description: {
          key: "duplicateDesc",
          params: {
            invoice: duplicateMatch.invoiceNumber,
            supplier: duplicateMatch.supplierName,
            paidDate: duplicateMatch.paidDate,
            erpDoc: duplicateMatch.erpDocNumber,
          },
        },
      },
    });
  }

  // ---------------------------------------------------------------------
  // Approved payable and blocked leakage.
  //
  // The old implementation summed every CRITICAL anomaly's financialImpactAzn
  // into one "net" bucket and multiplied the whole thing by 1.18. That mixed
  // net amounts (overcharge, shortage) with amounts that are already VAT
  // (VAT_ERROR), so VAT was applied twice; and it subtracted line math errors
  // from `calculatedSubtotal`, which never contained them in the first place
  // (the subtotal is recomputed from qty x price), double-deducting them.
  //
  // Leakage is now derived from a single source of truth: the difference
  // between what the supplier asked for and what we are willing to pay.
  //   approvedNet   = recomputed subtotal MINUS amounts genuinely inside it
  //                   (price overcharge + warehouse shortage)
  //   leakage       = printed amount - approved amount, at net and gross
  // Math and VAT errors therefore need no special casing: they fall out of the
  // printed-vs-approved comparison automatically and exactly once.
  // ---------------------------------------------------------------------
  const overBilledInsideSubtotalAzn = round2(
    auditedLines.reduce(
      (acc, l) => acc + l.priceOverchargeAzn + l.qtyShortageAzn,
      0
    )
  );

  const vatMultiplier = 1 + vatRate / 100;
  const printedSubtotalAzn = round2(invoice.subtotal * cbarRate);
  const printedGrandTotalAzn = round2(invoice.grandTotal * cbarRate);

  const approvedPayableNetAzn = duplicateMatch
    ? 0
    : Math.max(
        0,
        round2(calculatedSubtotal * cbarRate - overBilledInsideSubtotalAzn)
      );
  const approvedPayableGrossAzn = round2(approvedPayableNetAzn * vatMultiplier);

  const totalLeakageBlockedAzn = Math.max(
    0,
    round2(printedSubtotalAzn - approvedPayableNetAzn)
  );
  const totalLeakageWithVatAzn = Math.max(
    0,
    round2(printedGrandTotalAzn - approvedPayableGrossAzn)
  );

  // Overall Traffic-Light Triage
  const hasCritical =
    Boolean(duplicateMatch) ||
    hasHeaderMathError ||
    anomalies.some((a) => a.severity === "CRITICAL") ||
    auditedLines.some((l) => l.lineStatus === "RED");

  const hasWarning =
    anomalies.some((a) => a.severity === "WARNING") ||
    auditedLines.some((l) => l.lineStatus === "YELLOW");

  let status: TrafficLightStatus = "GREEN";
  let statusLabelAz = "YAŞIL: ERP-yə Hazır (Avto-Təsdiq)";
  let statusSubtitleAz =
    "Bütün qiymətlər, anbar miqdarları və 18% ƏDV 100% uyğundur. 1C / SAP eksportuna tam hazırdır.";
  let statusI18n: { label: I18nMessage; subtitle: I18nMessage } = {
    label: { key: "verdictLabelGreen" },
    subtitle: { key: "verdictSubtitleGreen" },
  };

  if (hasCritical) {
    status = "RED";
    statusLabelAz = "QIRMIZI: Ödəniş Bloklandı (Maliyyə Sızması)";
    statusSubtitleAz = `3-Tərəfli Audit zamanı ${formatAzn(
      totalLeakageBlockedAzn
    )} AZN (ƏDV ilə ${formatAzn(
      totalLeakageWithVatAzn
    )} AZN) artıq ödəniş riski aşkarlandı və bloklandı.`;
    statusI18n = {
      label: { key: "verdictLabelRed" },
      subtitle: {
        key: "verdictSubtitleRed",
        params: {
          net: formatAzn(totalLeakageBlockedAzn),
          gross: formatAzn(totalLeakageWithVatAzn),
        },
      },
    };
  } else if (hasWarning) {
    status = "YELLOW";
    statusLabelAz = "SARI: Mühasib Yoxlaması Tələb Olunur";
    statusSubtitleAz =
      "Riyazi xəta yoxdur, lakin bəzi sətirlərdə naməlum SKU və ya aşağı oxunuş əminliyi var.";
    statusI18n = {
      label: { key: "verdictLabelYellow" },
      subtitle: { key: "verdictSubtitleYellow" },
    };
  }

  // Generate Step-by-Step Live Agent Reasoning Trace
  const baseMs = now.getTime();
  const fmtTime = (offsetMs: number) => {
    const d = new Date(baseMs + offsetMs);
    return d.toTimeString().slice(0, 8);
  };

  const reasoningSteps: AgentReasoningStep[] = [
    {
      stepNumber: 1,
      timestamp: fmtTime(0),
      phase: "VISION",
      title: `Sənəd oxundu (Multimodal Vision) — 14 sahə və ${auditedLines.length} məhsul sətri çıxarıldı`,
      detail: `Faktura № ${invoice.invoiceNumber} (${invoice.supplierName}, VÖEN: ${invoice.supplierVoen}) struktur JSON sxeminə çevrildi.`,
      status: "success",
      durationMs: 420,
      i18n: {
        title: { key: "stepVisionTitle", params: { lines: auditedLines.length } },
        detail: {
          key: "stepVisionDetail",
          params: {
            invoice: invoice.invoiceNumber,
            supplier: invoice.supplierName,
            voen: invoice.supplierVoen,
          },
        },
      },
    },
    {
      stepNumber: 2,
      timestamp: fmtTime(450),
      phase: "SEMANTIC_SKU",
      title:
        conversionsPerformed > 0
          ? `Semantik SKU & Ölçü Vahidi çevrilməsi aparıldı (${firstConversionExample})`
          : `Semantik SKU Xəritələməsi — ${auditedLines.length} sətir zavod kataloqu ilə uzlaşdırıldı`,
      detail:
        conversionsPerformed > 0
          ? `${conversionsPerformed} sətirdə çoxdilli ad və qablaşdırma vahidi zavodun ERP baza vahidinə çevrildi.`
          : `Bütün təchizatçı adları AzərSənaye ERP kataloqundakı SKU kodlarına (205/207 hesabları) bağlandı.`,
      status: auditedLines.some((l) => !l.mappedSkuCode) ? "warning" : "success",
      durationMs: 380,
      i18n: {
        title:
          conversionsPerformed > 0
            ? {
                key: "stepSkuTitleConverted",
                params: { example: firstConversionExample },
              }
            : {
                key: "stepSkuTitlePlain",
                params: { lines: auditedLines.length },
              },
        detail:
          conversionsPerformed > 0
            ? {
                key: "stepSkuDetailConverted",
                params: { count: conversionsPerformed },
              }
            : { key: "stepSkuDetailPlain" },
      },
    },
    {
      stepNumber: 3,
      timestamp: fmtTime(830),
      phase: "MATH_SHIELD",
      title: `Deterministik Riyazi Qalxan — ${vatRate}% ƏDV və sətir cəmləri yoxlanıldı`,
      detail: hasHeaderMathError
        ? `Riyazi uyğunsuzluq tapıldı! Dəqiq yekun: ${calculatedGrandTotal.toFixed(
            2
          )} ${invoice.currency}.`
        : `Sıfır hallüsinasiya: Subtotal ${calculatedSubtotal.toFixed(
            2
          )} ${invoice.currency} + ƏDV ${calculatedVat.toFixed(
            2
          )} ${invoice.currency} = ${calculatedGrandTotal.toFixed(2)} ${
            invoice.currency
          } (100% dəqiq).`,
      status:
        hasHeaderMathError || auditedLines.some((l) => Math.abs(l.mathDiscrepancy) > 0.01)
          ? "error"
          : "success",
      durationMs: 140,
      i18n: {
        title: { key: "stepMathTitle", params: { rate: vatRate } },
        detail: hasHeaderMathError
          ? {
              key: "stepMathDetailError",
              params: {
                total: calculatedGrandTotal.toFixed(2),
                currency: invoice.currency,
              },
            }
          : {
              key: "stepMathDetailOk",
              params: {
                subtotal: calculatedSubtotal.toFixed(2),
                vat: calculatedVat.toFixed(2),
                total: calculatedGrandTotal.toFixed(2),
                currency: invoice.currency,
              },
            },
      },
    },
    {
      stepNumber: 4,
      timestamp: fmtTime(970),
      phase: "THREE_WAY_MATCH",
      title: `3-Tərəfli Üzləşdirmə — ${
        matchedPo?.poNumber || invoice.poNumber
      } və ${matchedGrn?.grnNumber || "Anbar Reyestri"} ilə tutuşduruldu`,
      detail: duplicateMatch
        ? `DİQQƏT: Faktura tarixçədə ödənilmiş sənəd (${duplicateMatch.erpDocNumber}) ilə üst-üstə düşür!`
        : hasCritical
        ? `Müqavilə qiymətləri və faktiki Anbar Qəbul Aktı üzrə kənarlaşmalar aşkar edildi.`
        : `Müqavilə qiymətləri, anbardar təsdiqi və təkrar ödəniş bazası üzrə tam uyğunluq təsdiqləndi.`,
      status: hasCritical ? "error" : hasWarning ? "warning" : "success",
      durationMs: 310,
      i18n: {
        title: matchedGrn
          ? {
              key: "stepMatchTitle",
              params: {
                po: matchedPo?.poNumber || invoice.poNumber,
                grn: matchedGrn.grnNumber,
              },
            }
          : {
              key: "stepMatchTitleNoGrn",
              params: { po: matchedPo?.poNumber || invoice.poNumber },
            },
        detail: duplicateMatch
          ? {
              key: "stepMatchDetailDuplicate",
              params: { erpDoc: duplicateMatch.erpDocNumber },
            }
          : hasCritical
          ? { key: "stepMatchDetailCritical" }
          : { key: "stepMatchDetailOk" },
      },
    },
    {
      stepNumber: 5,
      timestamp: fmtTime(1280),
      phase: "DECISION",
      title:
        status === "RED"
          ? `Qərar: Ödəniş BLOKLANDI — ${formatAzn(
              totalLeakageBlockedAzn
            )} AZN artıq ödəniş riski aşkarlandı`
          : status === "YELLOW"
          ? `Qərar: İNSAN YOXLAMASI — Mühasib təsdiqi gözlənilir`
          : `Qərar: AVTO-TƏSDİQ — Ödənişə və 1C/SAP eksportuna hazırdır`,
      detail:
        status === "RED"
          ? `Təchizatçıya rəsmi Etiraz Məktubu (AZ/RU/EN) və düzəliş tələbi avtomatik hazırlandı.`
          : status === "YELLOW"
          ? `Sarı işarəli sətirləri cədvəldə dəqiqləşdirib təsdiqləyin.`
          : `Təsdiqlənmiş məbləğ: ${formatAzn(approvedPayableGrossAzn)} AZN (ƏDV daxil).`,
      status:
        status === "RED" ? "error" : status === "YELLOW" ? "warning" : "success",
      durationMs: 190,
      i18n: {
        title:
          status === "RED"
            ? {
                key: "stepDecisionTitleRed",
                params: { amount: formatAzn(totalLeakageBlockedAzn) },
              }
            : status === "YELLOW"
            ? { key: "stepDecisionTitleYellow" }
            : { key: "stepDecisionTitleGreen" },
        detail:
          status === "RED"
            ? { key: "stepDecisionDetailRed" }
            : status === "YELLOW"
            ? { key: "stepDecisionDetailYellow" }
            : {
                key: "stepDecisionDetailGreen",
                params: { amount: formatAzn(approvedPayableGrossAzn) },
              },
      },
    },
  ];

  return {
    auditId: `AUD-${now.getTime().toString().slice(-6)}`,
    processedAt: now.toISOString(),
    status,
    statusLabelAz,
    statusSubtitleAz,
    statusI18n,
    invoice,
    auditedLines,
    mathSummary: {
      printedSubtotal: invoice.subtotal,
      calculatedSubtotal,
      printedVat: invoice.vatAmount,
      calculatedVat,
      printedGrandTotal: invoice.grandTotal,
      calculatedGrandTotal,
      cbarRate,
      calculatedGrandTotalAzn,
      approvedPayableNetAzn,
      approvedPayableGrossAzn,
      hasMathDiscrepancy:
        hasHeaderMathError ||
        auditedLines.some((l) => Math.abs(l.mathDiscrepancy) > 0.01),
    },
    matchedPo,
    matchedGrn,
    duplicateMatch,
    totalLeakageBlockedAzn,
    totalLeakageWithVatAzn,
    anomalies,
    reasoningSteps,
  };
}

/**
 * Splits blocked leakage by root cause for CFO analytics.
 *
 * The four buckets are derived from the same single source of truth as
 * `totalLeakageBlockedAzn` and sum back to it exactly. Deliberately NOT built by
 * summing `AuditAnomaly.financialImpactAzn`: that list mixes net amounts with
 * amounts that are already ƏDV, so summing it double-counts VAT.
 *
 * `mathVatAzn` is the residual — printed-vs-recomputed subtotal differences that
 * are not attributable to a contract price or a warehouse shortage.
 */
export function summarizeLeakageByCategory(
  audit: AuditResult
): LeakageBreakdownAzn {
  if (audit.duplicateMatch) {
    return {
      priceOverchargeAzn: 0,
      qtyShortageAzn: 0,
      duplicateAzn: audit.totalLeakageBlockedAzn,
      mathVatAzn: 0,
    };
  }

  const priceOverchargeAzn = round2(
    audit.auditedLines.reduce((acc, l) => acc + l.priceOverchargeAzn, 0)
  );
  const qtyShortageAzn = round2(
    audit.auditedLines.reduce((acc, l) => acc + l.qtyShortageAzn, 0)
  );
  const mathVatAzn = Math.max(
    0,
    round2(audit.totalLeakageBlockedAzn - priceOverchargeAzn - qtyShortageAzn)
  );

  return { priceOverchargeAzn, qtyShortageAzn, duplicateAzn: 0, mathVatAzn };
}
