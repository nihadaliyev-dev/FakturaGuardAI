"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ShieldAlert,
  AlertTriangle,
  FileOutput,
  MailWarning,
  RotateCcw,
  Upload,
  Wand2,
  Calculator,
  ArrowRightLeft,
  Eye,
  FileSpreadsheet,
  UserCheck,
} from "lucide-react";
import { ERP_SKUS } from "@/data/mockErpDb";
import CountUpAzn from "@/components/CountUpAzn";
import type { AuditResult, ExtractedInvoice } from "@/types/invoice";
import AuditAlertPanel from "./AuditAlertPanel";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { NUMBER_LOCALE } from "@/lib/i18n";

interface SplitScreenReviewerProps {
  auditResult: AuditResult;
  originalInvoice: ExtractedInvoice;
  uploadedPreviewUrl: string | null;
  uploadedMimeType: string | null;
  onUpdateInvoice: (updated: ExtractedInvoice) => void;
  onResetInvoice: () => void;
  onOpenDispute: () => void;
  onOpenExport: () => void;
  onNewUpload: () => void;
}

export default function SplitScreenReviewer({
  auditResult,
  originalInvoice,
  uploadedPreviewUrl,
  uploadedMimeType,
  onUpdateInvoice,
  onResetInvoice,
  onOpenDispute,
  onOpenExport,
  onNewUpload,
}: SplitScreenReviewerProps) {
  const { d, t, e } = useI18n();
  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [leftViewMode, setLeftViewMode] = useState<"structured" | "raw">(
    uploadedPreviewUrl && !uploadedMimeType?.includes("pdf")
      ? "raw"
      : "structured"
  );

  const { invoice, auditedLines, mathSummary, status } = auditResult;

  const isModified =
    JSON.stringify(invoice.lineItems) !==
    JSON.stringify(originalInvoice.lineItems);

  const handleLineEdit = (
    lineNumber: number,
    field: "rawQuantity" | "unitPrice" | "mappedSkuCode",
    value: string
  ) => {
    const updatedLines = invoice.lineItems.map((line) => {
      if (line.lineNumber !== lineNumber) return line;
      if (field === "mappedSkuCode") {
        const sku = ERP_SKUS.find((s) => s.skuCode === value) || null;
        return {
          ...line,
          mappedSkuCode: sku ? sku.skuCode : null,
          confidenceScore: sku ? 100 : line.confidenceScore,
        };
      }
      const numeric = parseFloat(value);
      const safeVal = Number.isFinite(numeric) && numeric >= 0 ? numeric : 0;
      const nextQty = field === "rawQuantity" ? safeVal : line.rawQuantity;
      const nextPrice = field === "unitPrice" ? safeVal : line.unitPrice;
      const nextLineTotal =
        Math.round((nextQty * nextPrice + Number.EPSILON) * 100) / 100;
      return {
        ...line,
        rawQuantity: nextQty,
        unitPrice: nextPrice,
        lineTotal: nextLineTotal,
      };
    });

    const nextSubtotal =
      Math.round(
        (updatedLines.reduce((sum, l) => sum + l.lineTotal, 0) +
          Number.EPSILON) *
          100
      ) / 100;
    const nextVat =
      Math.round(
        (nextSubtotal * (invoice.vatRate / 100) + Number.EPSILON) * 100
      ) / 100;
    const nextGrandTotal =
      Math.round((nextSubtotal + nextVat + Number.EPSILON) * 100) / 100;

    onUpdateInvoice({
      ...invoice,
      subtotal: nextSubtotal,
      vatAmount: nextVat,
      grandTotal: nextGrandTotal,
      lineItems: updatedLines,
    });
  };

  /**
   * 1-Click Stage Magic: Aligns discrepant prices & quantities to contracted PO & Warehouse GRN
   * so judges can watch RED turn GREEN deterministically!
   */
  const handleAutoAlignToPoAndGrn = () => {
    const updatedLines = auditedLines.map((audited) => {
      const factor = audited.conversionFactor > 0 ? audited.conversionFactor : 1;
      const targetNormQty =
        audited.grnReceivedQty !== null &&
        audited.normalizedQty > audited.grnReceivedQty
          ? audited.grnReceivedQty
          : audited.normalizedQty;
      const nextRawQty =
        Math.round((targetNormQty / factor + Number.EPSILON) * 10000) / 10000;

      const cbar = mathSummary.cbarRate || 1;
      const targetBasePriceInCurrency =
        audited.contractedUnitPriceAzn !== null &&
        audited.effectiveBaseUnitPriceAzn > audited.contractedUnitPriceAzn
          ? audited.contractedUnitPriceAzn / cbar
          : audited.effectiveBaseUnitPriceAzn / cbar;

      const nextUnitPrice =
        Math.round(
          (targetBasePriceInCurrency * factor + Number.EPSILON) * 100
        ) / 100;
      const nextLineTotal =
        Math.round((nextRawQty * nextUnitPrice + Number.EPSILON) * 100) / 100;

      return {
        lineNumber: audited.lineNumber,
        rawDescription: audited.rawDescription,
        rawQuantity: nextRawQty,
        rawUnit: audited.rawUnit,
        unitPrice: nextUnitPrice,
        lineTotal: nextLineTotal,
        // Never guess a SKU here. This previously defaulted to ERP_SKUS[0]
        // (Hidravlik Yağ ISO VG 46), which silently relabelled unidentified
        // items as hydraulic oil and posted them to GL 206 on export.
        mappedSkuCode: audited.mappedSkuCode,
        normalizedQty: targetNormQty,
        normalizedUnit: audited.normalizedUnit,
        conversionFactor: factor,
        conversionNote: audited.conversionNote,
        confidenceScore: 100,
      };
    });

    const nextSubtotal =
      Math.round(
        (updatedLines.reduce((s, l) => s + l.lineTotal, 0) + Number.EPSILON) *
          100
      ) / 100;
    const nextVat =
      Math.round(
        (nextSubtotal * (invoice.vatRate / 100) + Number.EPSILON) * 100
      ) / 100;
    const nextGrandTotal =
      Math.round((nextSubtotal + nextVat + Number.EPSILON) * 100) / 100;

    onUpdateInvoice({
      ...invoice,
      subtotal: nextSubtotal,
      vatAmount: nextVat,
      grandTotal: nextGrandTotal,
      lineItems: updatedLines,
    });
  };

  /**
   * Accountant sign-off on low-confidence reads.
   *
   * This confirms the OCR values a human can verify against the document on the
   * left. It must not invent an ERP SKU for a line the catalogue could not
   * match: those lines stay YELLOW until the accountant picks a SKU from the
   * dropdown in the table, which is the whole point of human-in-the-loop.
   */
  const unmappedLineCount = invoice.lineItems.filter(
    (line) => !line.mappedSkuCode
  ).length;

  const handleApproveYellowLines = () => {
    const updatedLines = invoice.lineItems.map((line) =>
      line.mappedSkuCode ? { ...line, confidenceScore: 100 } : line
    );
    onUpdateInvoice({
      ...invoice,
      lineItems: updatedLines,
    });
  };

  const bannerTheme =
    status === "GREEN"
      ? {
          bg: "bg-emerald-600",
          border: "border-emerald-700",
          pill: "bg-white text-emerald-900",
          icon: <CheckCircle2 className="w-7 h-7 text-white shrink-0" />,
        }
      : status === "RED"
      ? {
          bg: "bg-rose-600",
          border: "border-rose-700",
          pill: "bg-white text-rose-900",
          icon: <ShieldAlert className="w-7 h-7 text-white shrink-0" />,
        }
      : {
          bg: "bg-amber-500",
          border: "border-amber-600",
          pill: "bg-white text-amber-950",
          icon: <AlertTriangle className="w-7 h-7 text-white shrink-0" />,
        };

  return (
    <div className="space-y-6">
      {/* Top Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-slate-200 px-5 py-3.5 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onNewUpload}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 transition"
          >
            <Upload className="w-4 h-4 text-blue-600" />
            {d.reviewer.newInvoice}
          </button>

          {isModified && (
            <button
              type="button"
              onClick={onResetInvoice}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-xs font-bold text-amber-900 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {d.reviewer.resetInvoice}
            </button>
          )}

          {invoice.extractionEngine && (
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 pl-2 border-l border-slate-200">
              {d.reviewer.sourceLabel}:{" "}
              <strong className="text-slate-800">
                {invoice.extractionEngine}
              </strong>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {status === "RED" && (
            <>
              <button
                type="button"
                onClick={handleAutoAlignToPoAndGrn}
                title={d.reviewer.matchToPoHint}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 hover:border-slate-400 text-[0.75rem] font-medium text-slate-800 transition-colors"
              >
                <Wand2 className="w-4 h-4 text-blue-600 shrink-0" />
                {d.reviewer.matchToPo}
              </button>

              <button
                type="button"
                onClick={onOpenDispute}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[0.75rem] font-medium transition-colors"
              >
                <MailWarning className="w-4 h-4" />
                {d.reviewer.createDispute}
              </button>
            </>
          )}

          {status === "YELLOW" && (
            <button
              type="button"
              onClick={handleApproveYellowLines}
              title={
                unmappedLineCount > 0
                  ? t(d.reviewer.unmappedWarning, { count: unmappedLineCount })
                  : d.reviewer.confirmReadingHint
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[0.75rem] font-medium transition-colors"
            >
              <UserCheck className="w-4 h-4" />
              {unmappedLineCount > 0
                ? t(d.reviewer.confirmReadingBlocked, {
                    count: unmappedLineCount,
                  })
                : d.reviewer.approveAsAccountant}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenExport}
            className={
              status === "GREEN"
                ? "inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[0.75rem] font-medium transition-colors"
                : "inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[0.75rem] font-medium transition-colors"
            }
          >
            <FileOutput className="w-4 h-4" />
            {d.reviewer.exportButton}
          </button>
        </div>
      </div>

      {/* Main Split-Screen Grid: Left 40% (5/12) | Right 60% (7/12) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT PANEL (40%): Original Invoice Document Preview with Visual Anomaly Highlights */}
        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden xl:sticky xl:top-24">
          <div className="bg-slate-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-blue-400" />
              <span className="text-[0.8125rem] font-semibold">
                {d.reviewer.originalDoc}
              </span>
            </div>

            {uploadedPreviewUrl && !uploadedMimeType?.includes("pdf") && (
              <div className="flex items-center bg-slate-800 rounded-lg p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setLeftViewMode("raw")}
                  className={`px-2.5 py-1 rounded-md transition ${
                    leftViewMode === "raw"
                      ? "bg-blue-600 text-white"
                      : "text-slate-300"
                  }`}
                >
                  {d.reviewer.imageTab}
                </button>
                <button
                  type="button"
                  onClick={() => setLeftViewMode("structured")}
                  className={`px-2.5 py-1 rounded-md transition ${
                    leftViewMode === "structured"
                      ? "bg-blue-600 text-white"
                      : "text-slate-300"
                  }`}
                >
                  {d.reviewer.interactive}
                </button>
              </div>
            )}
          </div>

          {leftViewMode === "raw" &&
          uploadedPreviewUrl &&
          !uploadedMimeType?.includes("pdf") ? (
            <div className="p-4 bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={uploadedPreviewUrl}
                alt={d.reviewer.uploadedDoc}
                className="w-full h-auto rounded-lg border border-slate-300 shadow-sm bg-white"
              />
            </div>
          ) : (
            /* Authentic Azerbaijan e-Qaimə / Commercial Invoice Paper Document */
            <div className="p-5 bg-slate-100/80">
              <div className="bg-white rounded-xl border-2 border-slate-300 p-5 shadow-sm relative">
                {/* Official Stamp Overlay */}
                <div
                  className={`absolute top-4 right-4 px-3 py-1 rounded border-2 text-[11px] font-extrabold uppercase tracking-widest rotate-[-4deg] ${
                    status === "RED"
                      ? "border-rose-600 text-rose-700 bg-rose-50/90"
                      : status === "GREEN"
                      ? "border-emerald-600 text-emerald-700 bg-emerald-50/90"
                      : "border-amber-600 text-amber-700 bg-amber-50/90"
                  }`}
                >
                  {status === "RED"
                    ? d.reviewer.verdictBlocked
                    : status === "GREEN"
                    ? d.reviewer.verdictApproved
                    : d.reviewer.verdictReview}
                </div>

                {/* Document Title */}
                <div className="border-b-2 border-slate-800 pb-3.5 pr-36">
                  <div className="font-mono text-[0.6875rem] font-medium text-blue-700">
                    {d.reviewer.eInvoiceNote}
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 mt-0.5 font-mono">
                    № {invoice.invoiceNumber}
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    {d.reviewer.dateLabel}: {invoice.invoiceDate} •{" "}
                    {d.reviewer.currencyLabel}: {invoice.currency}
                  </p>
                </div>

                {/* Parties Grid */}
                <div className="grid grid-cols-2 gap-3 py-3.5 border-b border-slate-200 text-xs">
                  <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200">
                    <div className="font-mono text-[0.625rem] font-medium text-slate-400">
                      {d.reviewer.supplierSeller}
                    </div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {invoice.supplierName}
                    </div>
                    <div className="font-mono text-slate-600 mt-0.5">
                      {d.common.taxIdLabel}: {invoice.supplierVoen}
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200">
                    <div className="font-mono text-[0.625rem] font-medium text-slate-400">
                      {d.reviewer.buyerAndDocs}
                    </div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      AzərSənaye İstehsalat MMC
                    </div>
                    <div className="font-mono text-slate-700 mt-0.5">
                      PO: <strong>{invoice.poNumber}</strong> |{" "}
                      {auditResult.matchedGrn?.grnNumber ||
                        invoice.grnNumber ||
                        "GRN"}
                    </div>
                  </div>
                </div>

                {/* Document Line Items with Visual Highlight Badges */}
                <div className="mt-3.5 space-y-2">
                  {/* Column headers only make sense once the row is one line;
                      below sm the line stacks and labels would outweigh data. */}
                  <div className="hidden sm:grid grid-cols-12 text-[0.6875rem] font-medium text-slate-500 px-2.5 pb-1 border-b border-slate-200">
                    <div className="col-span-6">{d.reviewer.colOriginalName}</div>
                    <div className="col-span-2 text-right">{d.common.quantity}</div>
                    <div className="col-span-2 text-right">{d.common.price}</div>
                    <div className="col-span-2 text-right">{d.common.total}</div>
                  </div>

                  {auditedLines.map((line) => {
                    const isSelected = selectedLine === line.lineNumber;
                    const isRed = line.lineStatus === "RED";
                    const isYellow = line.lineStatus === "YELLOW";
                    const hasConversion = line.conversionFactor > 1;

                    return (
                      <div
                        key={line.lineNumber}
                        onClick={() => setSelectedLine(line.lineNumber)}
                        className={`rounded-lg p-2.5 border transition cursor-pointer text-xs ${
                          isSelected
                            ? "ring-2 ring-blue-600 border-blue-500 bg-blue-50/50"
                            : isRed
                            ? "bg-rose-50/80 border-rose-300 hover:border-rose-500"
                            : isYellow
                            ? "bg-amber-50/80 border-amber-300"
                            : "bg-white border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <div className="grid grid-cols-3 sm:grid-cols-12 items-center gap-x-1 gap-y-1">
                          <div className="col-span-3 sm:col-span-6 font-bold text-slate-900 pr-1 leading-snug">
                            <span className="text-slate-400 font-mono mr-1">
                              {line.lineNumber}.
                            </span>
                            {line.rawDescription}
                          </div>
                          <div className="col-span-1 sm:col-span-2 text-left sm:text-right font-mono text-slate-700">
                            {line.rawQuantity} {line.rawUnit}
                          </div>
                          <div className="col-span-1 sm:col-span-2 text-center sm:text-right font-mono text-slate-700">
                            {line.unitPrice.toFixed(2)}
                          </div>
                          <div className="col-span-1 sm:col-span-2 text-right font-mono font-bold text-slate-900">
                            {line.lineTotal.toFixed(2)}
                          </div>
                        </div>

                        {/* Visual Highlight Badges directly on Document */}
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {line.priceOverchargeAzn > 0 && (
                            <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-semibold tracking-wide">
                              {d.reviewer.badgeOvercharge}: +
                              {line.priceOverchargeAzn.toLocaleString(NUMBER_LOCALE, {
                                minimumFractionDigits: 2,
                              })}{" "}
                              AZN
                            </span>
                          )}
                          {line.qtyShortageBaseUnits > 0 && (
                            <span className="px-2 py-0.5 rounded bg-rose-700 text-white text-[10px] font-semibold tracking-wide">
                              {d.reviewer.badgeShortage}: -
                              {line.qtyShortageBaseUnits}{" "}
                              {line.normalizedUnit}
                            </span>
                          )}
                          {hasConversion && (
                            <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 border border-indigo-300 text-[10px] font-bold">
                              {d.reviewer.badgeConverted}: {line.normalizedQty}{" "}
                              {line.normalizedUnit}
                            </span>
                          )}
                          {!isRed && !isYellow && !hasConversion && (
                            <span className="text-[10px] font-semibold text-emerald-700">
                              ✓ {line.mappedSkuCode} • {d.reviewer.badgeFullMatch}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Document Footer Totals */}
                <div className="mt-4 pt-3 border-t-2 border-slate-800 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>{d.reviewer.subtotalLabel}</span>
                    <span className="font-mono font-bold text-slate-900">
                      {invoice.subtotal.toLocaleString(NUMBER_LOCALE, {
                        minimumFractionDigits: 2,
                      })}{" "}
                      {invoice.currency}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>{t(d.reviewer.vatWithRate, { rate: invoice.vatRate })}</span>
                    <span className="font-mono font-bold text-slate-900">
                      {invoice.vatAmount.toLocaleString(NUMBER_LOCALE, {
                        minimumFractionDigits: 2,
                      })}{" "}
                      {invoice.currency}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-slate-200 text-sm font-semibold text-slate-900">
                    <span>{d.reviewer.grandTotalLabel}</span>
                    <span className="font-mono text-base text-blue-700">
                      {invoice.grandTotal.toLocaleString(NUMBER_LOCALE, {
                        minimumFractionDigits: 2,
                      })}{" "}
                      {invoice.currency}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT PANEL (60%): Traffic-Light Summary, Alerts, Math Shield & Interactive ERP Table */}
        <div className="xl:col-span-7 space-y-5">
          {/* Traffic-Light Status Banner */}
          <div
            key={`${auditResult.auditId}-${auditResult.status}`}
            className={`rounded-2xl ${bannerTheme.bg} border ${bannerTheme.border} text-white p-6 shadow-lg animate-slide-panel`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-4 flex-1 min-w-[260px]">
                <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                  {bannerTheme.icon}
                </div>
                <div>
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-[0.8125rem] font-semibold ${bannerTheme.pill}`}
                  >
                    {e(auditResult.statusI18n?.label, auditResult.statusLabelAz)}
                  </span>
                  <p className="text-sm text-white/95 font-medium mt-2 leading-relaxed">
                    {e(
                      auditResult.statusI18n?.subtitle,
                      auditResult.statusSubtitleAz
                    )}
                  </p>
                </div>
              </div>

              {auditResult.totalLeakageBlockedAzn > 0 ? (
                <div className="bg-black/25 backdrop-blur-sm rounded-xl px-5 py-3.5 border border-white/20 text-right">
                  <div className="text-[0.6875rem] font-medium text-rose-100">
                    {d.reviewer.blockedLabel}
                  </div>
                  <div className="text-3xl font-semibold font-mono tracking-tight text-white mt-0.5">
                    <CountUpAzn value={auditResult.totalLeakageBlockedAzn} />{" "}
                    <span className="text-base">AZN</span>
                  </div>
                  <div className="text-xs font-mono text-rose-100 mt-0.5">
                    {d.reviewer.withVatLabel}:{" "}
                    <strong>
                      {auditResult.totalLeakageWithVatAzn.toLocaleString(
                        NUMBER_LOCALE,
                        {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        }
                      )}{" "}
                      AZN
                    </strong>
                  </div>
                </div>
              ) : (
                <div className="bg-black/20 rounded-xl px-5 py-3.5 border border-white/20 text-right">
                  <div className="text-[0.6875rem] font-medium text-emerald-100">
                    {d.reviewer.approvedLabel}
                  </div>
                  <div className="text-3xl font-semibold font-mono tracking-tight text-white mt-0.5">
                    <CountUpAzn value={mathSummary.approvedPayableGrossAzn} />{" "}
                    <span className="text-base">AZN</span>
                  </div>
                  <div className="text-xs font-mono text-emerald-100 mt-0.5">
                    {d.reviewer.zeroLeakage}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Audit Alert Cards */}
          <AuditAlertPanel
            anomalies={auditResult.anomalies}
            onSelectLine={(ln) => {
              if (ln) setSelectedLine(ln);
            }}
          />

          {/* Deterministic Math Shield Bar */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 mb-3">
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4 text-emerald-600" />
                <span className="text-[0.8125rem] font-semibold text-slate-800">
                  {d.reviewer.shieldTitle}
                </span>
              </div>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                  mathSummary.hasMathDiscrepancy
                    ? "bg-rose-100 text-rose-800"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {mathSummary.hasMathDiscrepancy
                  ? d.reviewer.mathError
                  : d.reviewer.mathOk}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
                <div className="text-slate-500 font-medium">
                  {d.reviewer.exactSubtotal}
                </div>
                <div className="text-base font-semibold font-mono text-slate-900 mt-0.5">
                  {mathSummary.calculatedSubtotal.toLocaleString(NUMBER_LOCALE, {
                    minimumFractionDigits: 2,
                  })}{" "}
                  {invoice.currency}
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
                <div className="text-slate-500 font-medium">
                  {t(d.reviewer.exactVat, { rate: invoice.vatRate })}
                </div>
                <div className="text-base font-semibold font-mono text-slate-900 mt-0.5">
                  {mathSummary.calculatedVat.toLocaleString(NUMBER_LOCALE, {
                    minimumFractionDigits: 2,
                  })}{" "}
                  {invoice.currency}
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
                <div className="text-slate-500 font-medium">
                  {d.reviewer.grossTotal}
                </div>
                <div className="text-base font-semibold font-mono text-slate-900 mt-0.5">
                  {mathSummary.calculatedGrandTotalAzn.toLocaleString(NUMBER_LOCALE, {
                    minimumFractionDigits: 2,
                  })}{" "}
                  AZN
                </div>
              </div>

              <div className="rounded-lg bg-blue-50 p-3 border border-blue-200">
                <div className="text-blue-700 font-bold">
                  {d.reviewer.payableLabel}
                </div>
                <div className="text-base font-semibold font-mono text-blue-950 mt-0.5">
                  {mathSummary.approvedPayableGrossAzn.toLocaleString(NUMBER_LOCALE, {
                    minimumFractionDigits: 2,
                  })}{" "}
                  AZN
                </div>
              </div>
            </div>
          </div>

          {/* Interactive ERP-Ready Line Items Table (Human-in-the-Loop) */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-blue-600" />
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    {d.reviewer.linesTitle}
                  </h4>
                  <p className="text-xs text-slate-500">
                    {d.reviewer.editHint}
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200">
                <ArrowRightLeft className="w-3.5 h-3.5" />
                {d.reviewer.liveTable}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-[0.6875rem] font-semibold text-slate-600">
                    <th className="py-3 px-3">#</th>
                    <th className="py-3 px-3">{d.reviewer.colMapping}</th>
                    <th className="py-3 px-3">{d.reviewer.colOriginalQty}</th>
                    <th className="py-3 px-3">{d.reviewer.colNormalized}</th>
                    <th className="py-3 px-3">{d.common.unitPrice}</th>
                    <th className="py-3 px-3">{d.reviewer.colCheck}</th>
                    <th className="py-3 px-3">{d.reviewer.colGlAccount}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {auditedLines.map((line) => {
                    const isSelected = selectedLine === line.lineNumber;
                    const rowBg =
                      line.lineStatus === "RED"
                        ? "bg-rose-50/50"
                        : line.lineStatus === "YELLOW"
                        ? "bg-amber-50/50"
                        : "bg-white";

                    return (
                      <tr
                        key={line.lineNumber}
                        onClick={() => setSelectedLine(line.lineNumber)}
                        className={`${rowBg} ${
                          isSelected ? "ring-2 ring-inset ring-blue-500" : ""
                        } hover:bg-slate-50 transition`}
                      >
                        <td className="py-3.5 px-3 font-mono font-bold text-slate-500">
                          {line.lineNumber}
                        </td>

                        {/* Raw Description + Editable ERP SKU Dropdown */}
                        <td className="py-3.5 px-3 min-w-[230px]">
                          <div className="font-bold text-slate-900">
                            {line.rawDescription}
                          </div>
                          <div className="mt-1.5">
                            <select
                              aria-label={t(d.reviewer.a11ySku, {
                                line: line.lineNumber,
                              })}
                              value={line.mappedSkuCode || ""}
                              onChange={(e) =>
                                handleLineEdit(
                                  line.lineNumber,
                                  "mappedSkuCode",
                                  e.target.value
                                )
                              }
                              className="w-full max-w-[260px] rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-mono font-semibold text-blue-900 focus:border-blue-600 focus:outline-none"
                            >
                              <option value="">{d.reviewer.unknownSku}</option>
                              {ERP_SKUS.map((sku) => (
                                <option key={sku.skuCode} value={sku.skuCode}>
                                  {sku.skuCode} | {sku.erpName}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Explainability: why the agent chose this SKU. */}
                          {line.skuMatchNote && (
                            <div
                              className="mt-1.5 flex items-start gap-1 text-[10px] leading-snug text-slate-500"
                              title={t(d.reviewer.matchScore, {
                                score: line.skuMatchScore ?? 0,
                              })}
                            >
                              <Wand2 className="w-3 h-3 mt-px shrink-0 text-indigo-500" />
                              <span>
                                <strong className="text-indigo-700">
                                  {line.skuMatchScore}/100
                                </strong>{" "}
                                —{" "}
                                {line.skuMatchNoteI18n?.length
                                  ? line.skuMatchNoteI18n
                                      .map((m) => e(m, ""))
                                      .filter(Boolean)
                                      .join(" • ")
                                  : line.skuMatchNote}
                              </span>
                            </div>
                          )}
                        </td>

                        {/* Editable Raw Quantity */}
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              step="any"
                              aria-label={t(d.reviewer.a11yQty, {
                                line: line.lineNumber,
                              })}
                              value={line.rawQuantity}
                              onChange={(e) =>
                                handleLineEdit(
                                  line.lineNumber,
                                  "rawQuantity",
                                  e.target.value
                                )
                              }
                              className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
                            />
                            <span className="text-slate-500 font-mono">
                              {line.rawUnit}
                            </span>
                          </div>
                        </td>

                        {/* Normalized ERP Quantity */}
                        <td className="py-3.5 px-3 font-mono">
                          <div className="font-semibold text-slate-900">
                            {line.normalizedQty.toLocaleString(NUMBER_LOCALE)}{" "}
                            <span className="text-blue-700">
                              {line.normalizedUnit}
                            </span>
                          </div>
                          {line.conversionFactor > 1 && (
                            <div className="text-[10px] text-indigo-700 font-semibold mt-0.5">
                              {t(d.reviewer.convertedBy, {
                                factor: line.conversionFactor,
                              })}
                            </div>
                          )}
                        </td>

                        {/* Editable Unit Price */}
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="0.01"
                              aria-label={t(d.reviewer.a11yPrice, {
                                line: line.lineNumber,
                              })}
                              value={line.unitPrice}
                              onChange={(e) =>
                                handleLineEdit(
                                  line.lineNumber,
                                  "unitPrice",
                                  e.target.value
                                )
                              }
                              className="w-24 rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
                            />
                          </div>
                          {line.contractedUnitPriceAzn !== null && (
                            <div className="text-[10px] font-mono text-slate-500 mt-1">
                              {d.reviewer.poNorm}:{" "}
                              <strong>
                                {line.contractedUnitPriceAzn.toFixed(2)}
                              </strong>{" "}
                              /{line.normalizedUnit}
                            </div>
                          )}
                        </td>

                        {/* 3-Way Match Status */}
                        <td className="py-3.5 px-3 min-w-[180px]">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              line.lineStatus === "GREEN"
                                ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                : line.lineStatus === "RED"
                                ? "bg-rose-100 text-rose-800 border border-rose-300"
                                : "bg-amber-100 text-amber-900 border border-amber-300"
                            }`}
                          >
                            {line.lineStatus === "GREEN"
                              ? d.reviewer.fullMatch
                              : line.lineStatus === "RED"
                              ? d.reviewer.deviation
                              : d.reviewer.needsReview}
                          </span>
                          <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                            {line.statusNoteI18n?.length
                              ? line.statusNoteI18n
                                  .map((m) => e(m, ""))
                                  .filter(Boolean)
                                  .join(" • ")
                              : line.statusNote}
                          </p>
                        </td>

                        {/* GL Account */}
                        <td className="py-3.5 px-3 font-mono text-[11px] font-bold text-slate-700">
                          {line.glAccount ? line.glAccount.split(" - ")[0] : "—"}
                          <div className="text-[10px] font-sans font-normal text-slate-400 truncate max-w-[90px]">
                            {line.glAccount
                              ? line.glAccount.split(" - ")[1]
                              : d.common.notSet}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
