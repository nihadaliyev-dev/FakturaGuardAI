/**
 * Where the document composer gets its catalogue from.
 *
 * The point of this file is a single narrow interface. "Connects to any ERP" is
 * the claim that kills demos, so what is actually built is: one `CatalogItem`
 * shape, one `listItems()` call, and two implementations behind it — the local
 * mock ERP, and a live read from 1C `Справочник.Номенклатура` over the same
 * OData connection the exporter already uses. SAP is a third implementation of
 * the same two-method surface, not a rewrite.
 *
 * Pure and client-safe: no `fetch`, no `Buffer`, no env. The 1C implementation
 * lives in `onecClient.ts` (server-only) and is served through `/api/catalog`.
 */

import { ERP_SKUS } from "@/data/mockErpDb";
import type { BaseUnit, UnitConversionRule } from "@/types/invoice";

export interface CatalogItem {
  skuCode: string;
  erpName: string;
  category: string;
  baseUnit: BaseUnit;
  glAccount: string;
  /** List price in AZN per base unit. A contract price, where one exists, wins. */
  standardPriceAzn: number;
  /** Supplier-side spellings, including Russian — this is what makes search work. */
  aliases: string[];
  /**
   * Packaging rules ("qutu 100 əd", "kanistr 20 l"). A source that has none —
   * a plain 1C `Номенклатура` read, for instance — degrades to factor 1, which
   * is the safe direction: the composer shows the raw unit instead of inventing
   * a multiplier.
   */
  conversionRules: UnitConversionRule[];
}

export type CatalogSourceId = "mock-erp" | "1c-odata";

export interface CatalogPayload {
  source: CatalogSourceId;
  /** Shown in the UI so nobody has to guess where the prices came from. */
  labelAz: string;
  items: CatalogItem[];
  /** Present when a live source was configured but could not be read. */
  warningAz?: string;
}

/** The demo plant's catalogue, projected onto the shared shape. */
export const MOCK_CATALOG: CatalogItem[] = ERP_SKUS.map((s) => ({
  skuCode: s.skuCode,
  erpName: s.erpName,
  category: s.category,
  baseUnit: s.baseUnit,
  glAccount: s.glAccount,
  standardPriceAzn: s.standardPriceAzn,
  aliases: s.aliases,
  conversionRules: s.conversionRules,
}));

export const MOCK_CATALOG_PAYLOAD: CatalogPayload = {
  source: "mock-erp",
  labelAz: "Daxili ERP kataloqu (demo zavod bazası)",
  items: MOCK_CATALOG,
};
