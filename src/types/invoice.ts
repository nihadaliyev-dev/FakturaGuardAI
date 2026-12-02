export type AppTab = "audit" | "compose" | "analytics" | "proof" | "erp";

export type ProcessingMode = "demo" | "live";

export type TrafficLightStatus = "GREEN" | "YELLOW" | "RED";

export type CurrencyCode = "AZN" | "USD" | "EUR" | "TRY";

export type BaseUnit = "litr" | "ədəd" | "kq" | "metr" | "dəst";

export interface UnitConversionRule {
  rawUnitKeywords: string[];
  factorToBase: number;
  ruleLabel: string;
}

export interface ErpSku {
  skuCode: string;
  erpName: string;
  category: string;
  baseUnit: BaseUnit;
  glAccount: string;
  standardPriceAzn: number;
  aliases: string[];
  conversionRules: UnitConversionRule[];
}

export interface PurchaseOrderLine {
  skuCode: string;
  erpName: string;
  orderedQty: number;
  unit: BaseUnit;
  contractedUnitPrice: number; // per baseUnit in PO currency
}

export interface PurchaseOrder {
  poNumber: string;
  poDate: string;
  supplierName: string;
  supplierVoen: string;
  currency: CurrencyCode;
  deliveryLocation: string;
  paymentTerms: string;
  status: "ACTIVE" | "PARTIAL" | "CLOSED";
  contractedItems: PurchaseOrderLine[];
}

export interface WarehouseGrnLine {
  skuCode: string;
  erpName: string;
  orderedQty: number;
  receivedQty: number; // in baseUnit
  unit: BaseUnit;
  inspectionNote: string;
}

export interface WarehouseGrn {
  grnNumber: string;
  poNumber: string;
  receivedDate: string;
  warehouseManager: string;
  warehouseName: string;
  items: WarehouseGrnLine[];
}

export interface HistoricalInvoice {
  invoiceNumber: string;
  supplierName: string;
  supplierVoen: string;
  poNumber: string;
  invoiceDate: string;
  paidDate: string;
  totalAmountAzn: number;
  erpDocNumber: string;
}

export interface ExtractedLineItem {
  lineNumber: number;
  rawDescription: string;
  rawQuantity: number;
  rawUnit: string;
  unitPrice: number; // billed unit price per rawUnit
  lineTotal: number; // supplier printed line total
  mappedSkuCode: string | null;
  normalizedQty: number; // in ERP baseUnit
  normalizedUnit: string;
  conversionFactor: number; // normalizedQty = rawQuantity * conversionFactor
  conversionNote: string | null;
  confidenceScore: number; // 0-100
}

export interface ExtractedInvoice {
  invoiceNumber: string;
  invoiceDate: string;
  supplierName: string;
  supplierVoen: string;
  supplierIban?: string;
  poNumber: string;
  grnNumber?: string;
  currency: CurrencyCode;
  subtotal: number;
  vatRate: number;
  vatAmount: number;
  grandTotal: number;
  lineItems: ExtractedLineItem[];
  sourceType:
    | "sample-clean"
    | "sample-trap"
    | "sample-duplicate"
    | "sample-yellow"
    | "upload";
  extractionEngine?: string;
}

export type AnomalySeverity = "CRITICAL" | "WARNING" | "INFO";

export type AnomalyType =
  | "PRICE_OVERCHARGE"
  | "QTY_SHORTAGE"
  | "MATH_ERROR"
  | "VAT_ERROR"
  | "DUPLICATE_INVOICE"
  | "UNMAPPED_SKU"
  | "LOW_CONFIDENCE"
  | "UNIT_CONVERTED"
  | "OFF_CONTRACT_ITEM"
  | "INVALID_QUANTITY";

/**
 * A language-neutral handle on a sentence the engine produced.
 *
 * `key` names an entry under the `engine` namespace of the UI dictionary;
 * `params` fills its `{placeholder}` slots. The engine keeps emitting its
 * Azerbaijani `title`/`description` alongside this, because the CommerceML
 * export, the audit trail and the regression tests all read those — this field
 * is purely so the screen can be shown in another language, never a second
 * source of truth for what the audit decided.
 */
export interface I18nMessage {
  key: string;
  params?: Record<string, string | number>;
}

export interface AuditAnomaly {
  id: string;
  type: AnomalyType;
  severity: AnomalySeverity;
  lineNumber?: number;
  skuCode?: string;
  title: string;
  description: string;
  financialImpactAzn: number;
  referenceDoc?: string;
  expectedValue?: string;
  actualValue?: string;
  i18n?: { title: I18nMessage; description: I18nMessage };
}

export interface AuditedLineItem extends ExtractedLineItem {
  erpName: string | null;
  glAccount: string | null;
  calculatedLineTotal: number;
  mathDiscrepancy: number;
  effectiveBaseUnitPriceAzn: number;
  contractedUnitPriceAzn: number | null;
  poOrderedQty: number | null;
  grnReceivedQty: number | null;
  priceOverchargeAzn: number;
  qtyShortageBaseUnits: number;
  qtyShortageAzn: number;
  lineStatus: TrafficLightStatus;
  statusNote: string;
  /** The same notes as dictionary keys, joined with " • " for display. */
  statusNoteI18n?: I18nMessage[];
  /** Why the matcher chose this SKU (0-100 confidence + human-readable reason). */
  skuMatchScore: number | null;
  skuMatchNote: string | null;
  skuMatchNoteI18n?: I18nMessage[] | null;
}

export interface AgentReasoningStep {
  stepNumber: number;
  timestamp: string;
  phase: "VISION" | "SEMANTIC_SKU" | "MATH_SHIELD" | "THREE_WAY_MATCH" | "DECISION";
  title: string;
  detail: string;
  status: "success" | "warning" | "error";
  durationMs: number;
  i18n?: { title: I18nMessage; detail: I18nMessage };
}

export interface AuditResult {
  auditId: string;
  processedAt: string;
  status: TrafficLightStatus;
  statusLabelAz: string;
  statusSubtitleAz: string;
  /** Same verdict, as dictionary keys, so the banner can be shown in RU/EN. */
  statusI18n?: { label: I18nMessage; subtitle: I18nMessage };
  invoice: ExtractedInvoice;
  auditedLines: AuditedLineItem[];
  mathSummary: {
    printedSubtotal: number;
    calculatedSubtotal: number;
    printedVat: number;
    calculatedVat: number;
    printedGrandTotal: number;
    calculatedGrandTotal: number;
    cbarRate: number;
    calculatedGrandTotalAzn: number;
    approvedPayableNetAzn: number;
    approvedPayableGrossAzn: number;
    hasMathDiscrepancy: boolean;
  };
  matchedPo: PurchaseOrder | null;
  matchedGrn: WarehouseGrn | null;
  duplicateMatch: HistoricalInvoice | null;
  totalLeakageBlockedAzn: number;
  totalLeakageWithVatAzn: number;
  anomalies: AuditAnomaly[];
  reasoningSteps: AgentReasoningStep[];
}

/** One executed audit rule, recorded for traceability in exported ERP documents. */
export interface AuditTrailEntry {
  ruleCode: string;
  ruleNameAz: string;
  /** "Sənəd" for header-level rules, or "Sətir #3" for a line. */
  scope: string;
  result: "PASS" | "FAIL" | "WARN" | "SKIP";
  detail: string;
  impactAzn?: number;
}

export interface DisputeDrafts {
  az: {
    subject: string;
    emailBody: string;
    whatsappBody: string;
  };
  ru: {
    subject: string;
    emailBody: string;
    whatsappBody: string;
  };
  en: {
    subject: string;
    emailBody: string;
    whatsappBody: string;
  };
  generatedBy: "live-ai" | "deterministic-template";
}

/**
 * Net (ƏDV-siz) leakage split by root cause. The four buckets sum to exactly
 * `AuditResult.totalLeakageBlockedAzn` — never re-derive shares from anomaly
 * impacts, which mix net and gross amounts.
 */
export interface LeakageBreakdownAzn {
  priceOverchargeAzn: number;
  qtyShortageAzn: number;
  duplicateAzn: number;
  mathVatAzn: number;
}

export interface ProcessedHistoryEntry {
  id: string;
  invoiceNumber: string;
  supplierName: string;
  poNumber: string;
  processedAt: string;
  grandTotalAzn: number;
  leakageBlockedAzn: number;
  leakageBreakdown: LeakageBreakdownAzn;
  status: TrafficLightStatus;
  lineCount: number;
}
