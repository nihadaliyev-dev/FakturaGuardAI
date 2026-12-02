/**
 * A deliberately naive baseline: what a classic OCR + template matcher does.
 *
 * This is NOT dead code and NOT a strawman — it is literally the algorithm this
 * project shipped before `matchSku()` replaced it (first substring hit wins,
 * order-dependent, never abstains), and it is what template-based OCR tools and
 * `LIKE '%…%'` ERP lookups do today. Keeping it executable lets the comparison
 * screen run both engines side by side on the same input instead of asking the
 * audience to trust a marketing table.
 *
 * Never call it from the audit path.
 */
import { ERP_SKUS } from "@/data/mockErpDb";
import type {
  ErpSku,
  ExtractedLineItem,
  I18nMessage,
} from "@/types/invoice";

export interface OcrBaselineResult {
  sku: ErpSku | null;
  /** Why it landed there — or why it silently landed nowhere. */
  noteAz: string;
  /** The same note as a dictionary key, for the AZ/RU/EN comparison screen. */
  noteI18n: I18nMessage;
  /** Baseline normalised quantity: OCR copies the printed number verbatim. */
  normalizedQty: number;
  normalizedUnitRaw: string;
}

function lower(s: string): string {
  return s.toLowerCase();
}

/**
 * First-match-wins substring scan over ERP name + aliases, in catalogue
 * declaration order. No scoring, no tie detection, no abstention threshold.
 */
export function naiveOcrMatch(
  line: Pick<ExtractedLineItem, "rawDescription" | "rawQuantity" | "rawUnit">
): OcrBaselineResult {
  const desc = lower(line.rawDescription);

  for (const sku of ERP_SKUS) {
    const needles = [sku.erpName, ...sku.aliases].map(lower);
    const hit = needles.find((n) => n.length > 2 && desc.includes(n));
    if (hit) {
      return {
        sku,
        noteAz: `Kataloq sırasında ilk uyğun gələn: "${hit}" alt-sətri tapıldı. Bal hesablanmır, alternativ variantlar yoxlanılmır.`,
        noteI18n: { key: "ocrFirstHit", params: { hit } },
        normalizedQty: line.rawQuantity,
        normalizedUnitRaw: line.rawUnit,
      };
    }
  }

  return {
    sku: null,
    noteAz:
      "Heç bir alt-sətir uyğunluğu tapılmadı — şablon əsaslı OCR bu sətri ya boş buraxır, ya da operatorun əl ilə seçdiyi ilk nomenklaturaya yazır.",
    noteI18n: { key: "ocrNoHit" },
    normalizedQty: line.rawQuantity,
    normalizedUnitRaw: line.rawUnit,
  };
}

/**
 * The blob-based unit conversion this project shipped before `resolveConversion()`
 * was given a strict resolution order: packaging keywords were searched across
 * `rawUnit + rawDescription` as one string, so a packaging word that appeared
 * only in the free-text description multiplied a quantity that was already in
 * the ERP base unit.
 *
 * Reproduced here so the comparison screen can demonstrate the 100x inflation
 * on real catalogue data rather than describing it.
 */
export function naiveBlobConversion(
  line: Pick<ExtractedLineItem, "rawDescription" | "rawQuantity" | "rawUnit">,
  sku: ErpSku | null
): { factor: number; qty: number; noteAz: string; noteI18n: I18nMessage } {
  if (!sku) {
    return {
      factor: 1,
      qty: line.rawQuantity,
      noteAz: "Nomenklatura tapılmadığı üçün çevrilmə aparılmır.",
      noteI18n: { key: "ocrBlobNoSku" },
    };
  }

  const blob = lower(`${line.rawUnit} ${line.rawDescription}`);
  for (const rule of sku.conversionRules) {
    const hit = rule.rawUnitKeywords.find((kw) => blob.includes(lower(kw)));
    if (hit) {
      return {
        factor: rule.factorToBase,
        qty: line.rawQuantity * rule.factorToBase,
        noteAz: `"${hit}" açar sözü mətnin istənilən yerində tapıldı → ×${rule.factorToBase} tətbiq edildi (vahidin artıq baza vahidi olub-olmaması yoxlanılmır).`,
        noteI18n: {
          key: "ocrBlobHit",
          params: { hit, factor: rule.factorToBase },
        },
      };
    }
  }

  return {
    factor: 1,
    qty: line.rawQuantity,
    noteAz: "Qablaşdırma açar sözü tapılmadı — miqdar olduğu kimi götürülür.",
    noteI18n: { key: "ocrBlobNoKeyword" },
  };
}
