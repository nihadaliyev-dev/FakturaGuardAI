"use client";

import React, { useMemo, useState } from "react";
import {
  ShieldCheck,
  TrendingUp,
  Clock,
  FileCheck2,
  ArrowUpRight,
  Info,
  AlertOctagon,
  SlidersHorizontal,
  RotateCcw,
  Calculator,
} from "lucide-react";
import type { ProcessedHistoryEntry } from "@/types/invoice";
import {
  computeRoi,
  DEFAULT_ROI_ASSUMPTIONS,
  ROI_FORMULAS,
  ROI_INPUT_BOUNDS,
  MINUTES_ON_AUTO_APPROVED,
  MINUTES_ON_REVIEWED,
  type RoiAssumptions,
} from "@/lib/roiModel";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { NUMBER_LOCALE } from "@/lib/i18n";
import type { Dictionary } from "@/lib/i18n";

interface CfoDashboardProps {
  sessionHistory: ProcessedHistoryEntry[];
  onJumpToAudit: () => void;
}

/**
 * Seeded archive so the panel is not empty before the first audit of a demo.
 * These five are clearly labelled as demo data in the UI; every KPI above is
 * computed from these rows plus the live session, never from a magic constant.
 */
export const BASELINE_HISTORY: ProcessedHistoryEntry[] = [
  {
    id: "hist-1",
    invoiceNumber: "INV-2026-0838",
    supplierName: "Sumqayıt Polad Prokat ASC",
    poNumber: "PO-2026-098",
    processedAt: "2026-11-29 16:40",
    grandTotalAzn: 24800.0,
    leakageBlockedAzn: 0,
    leakageBreakdown: {
      priceOverchargeAzn: 0,
      qtyShortageAzn: 0,
      duplicateAzn: 0,
      mathVatAzn: 0,
    },
    status: "GREEN",
    lineCount: 9,
  },
  {
    id: "hist-2",
    invoiceNumber: "INV-2026-0835",
    supplierName: "Caspian Hidravlika Servis MMC",
    poNumber: "PO-2026-095",
    processedAt: "2026-11-28 14:15",
    grandTotalAzn: 19420.5,
    leakageBlockedAzn: 2340.0,
    leakageBreakdown: {
      priceOverchargeAzn: 1880.0,
      qtyShortageAzn: 340.0,
      duplicateAzn: 0,
      mathVatAzn: 120.0,
    },
    status: "RED",
    lineCount: 7,
  },
  {
    id: "hist-3",
    invoiceNumber: "INV-2026-0829",
    supplierName: "Xəzər Elektromexanika ASC",
    poNumber: "PO-2026-102",
    processedAt: "2026-11-27 11:05",
    grandTotalAzn: 11493.2,
    leakageBlockedAzn: 0,
    leakageBreakdown: {
      priceOverchargeAzn: 0,
      qtyShortageAzn: 0,
      duplicateAzn: 0,
      mathVatAzn: 0,
    },
    status: "GREEN",
    lineCount: 4,
  },
  {
    id: "hist-4",
    invoiceNumber: "INV-2026-0790-DUP",
    supplierName: "Bakı Metal Təchizat MMC",
    poNumber: "PO-2026-089",
    processedAt: "2026-11-26 17:52",
    grandTotalAzn: 6190.0,
    leakageBlockedAzn: 6190.0,
    leakageBreakdown: {
      priceOverchargeAzn: 0,
      qtyShortageAzn: 0,
      duplicateAzn: 6190.0,
      mathVatAzn: 0,
    },
    status: "RED",
    lineCount: 5,
  },
  {
    id: "hist-5",
    invoiceNumber: "INV-2026-0819",
    supplierName: "Bosphorus Endüstriyel Makina A.Ş.",
    poNumber: "PO-2026-103",
    processedAt: "2026-11-25 10:22",
    grandTotalAzn: 4613.8,
    leakageBlockedAzn: 0,
    leakageBreakdown: {
      priceOverchargeAzn: 0,
      qtyShortageAzn: 0,
      duplicateAzn: 0,
      mathVatAzn: 0,
    },
    status: "YELLOW",
    lineCount: 6,
  },
];

interface SliderDef {
  key: keyof RoiAssumptions;
  label: string;
  suffix: string;
  digits?: number;
}

/** Built from the active dictionary, so the slider labels follow the language. */
function useSliders(d: Dictionary): SliderDef[] {
  return [
    { key: "invoicesPerMonth", label: d.cfo.sliderInvoices, suffix: d.common.pieces },
    {
      key: "manualMinutesPerInvoice",
      label: d.cfo.sliderManualMinutes,
      suffix: d.common.minutesPerInvoice,
    },
    {
      key: "accountantCostPerHourAzn",
      label: d.cfo.sliderHourlyCost,
      suffix: d.cfo.perHour,
    },
    { key: "avgInvoiceValueAzn", label: d.cfo.sliderAvgValue, suffix: "AZN" },
    {
      key: "errorInvoiceSharePct",
      label: d.cfo.sliderErrorShare,
      suffix: "%",
      digits: 1,
    },
    {
      key: "avgErrorSizePct",
      label: d.cfo.sliderErrorSize,
      suffix: "%",
      digits: 1,
    },
    { key: "detectionRatePct", label: d.cfo.sliderDetection, suffix: "%" },
    { key: "stpRatePct", label: d.cfo.stpAuto, suffix: "%" },
    {
      key: "platformCostPerMonthAzn",
      label: d.cfo.sliderPlatform,
      suffix: d.cfo.perMonthAzn,
    },
  ];
}

export default function CfoDashboard({
  sessionHistory,
  onJumpToAudit,
}: CfoDashboardProps) {
  const { d, t } = useI18n();
  const SLIDERS = useSliders(d);
  const azn = (v: number, digits = 2) =>
    v.toLocaleString(NUMBER_LOCALE, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
  const combinedRows = useMemo(
    () => [...sessionHistory, ...BASELINE_HISTORY],
    [sessionHistory]
  );

  // --- Observed facts: every KPI below is counted from real audited rows -----
  const totalAudited = combinedRows.length;
  const totalBlockedAzn = combinedRows.reduce(
    (sum, r) => sum + r.leakageBlockedAzn,
    0
  );
  const greenCount = combinedRows.filter((r) => r.status === "GREEN").length;
  const observedStpPct = totalAudited > 0 ? (greenCount / totalAudited) * 100 : 0;
  const sessionCount = sessionHistory.length;

  // --- ROI model: assumptions are the viewer's, results follow from them ----
  const [assumptions, setAssumptions] = useState<RoiAssumptions>(
    DEFAULT_ROI_ASSUMPTIONS
  );
  const roi = useMemo(() => computeRoi(assumptions), [assumptions]);

  const setField = (key: keyof RoiAssumptions, value: number) =>
    setAssumptions((prev) => ({ ...prev, [key]: value }));

  /** Pulls the STP slider onto the rate this session actually achieved. */
  const applyObservedStp = () =>
    setField("stpRatePct", Math.round(observedStpPct));

  // Saved hours for the invoices genuinely processed here, at the viewer's rate.
  const observedHoursSaved =
    (totalAudited *
      Math.max(
        0,
        assumptions.manualMinutesPerInvoice - roi.blendedMinutesPerInvoice
      )) /
    60;

  // --- Leakage structure: summed from the audits, shares derived, no drift --
  const leakageCategories = useMemo(() => {
    const totals = combinedRows.reduce(
      (acc, r) => ({
        price: acc.price + r.leakageBreakdown.priceOverchargeAzn,
        qty: acc.qty + r.leakageBreakdown.qtyShortageAzn,
        dup: acc.dup + r.leakageBreakdown.duplicateAzn,
        math: acc.math + r.leakageBreakdown.mathVatAzn,
      }),
      { price: 0, qty: 0, dup: 0, math: 0 }
    );
    const sum = totals.price + totals.qty + totals.dup + totals.math;
    const share = (v: number) => (sum > 0 ? (v / sum) * 100 : 0);
    return [
      {
        label: d.cfo.catPrice,
        amountAzn: totals.price,
        sharePct: share(totals.price),
        color: "bg-rose-600",
      },
      {
        label: d.cfo.catDuplicate,
        amountAzn: totals.dup,
        sharePct: share(totals.dup),
        color: "bg-amber-500",
      },
      {
        label: d.cfo.catQty,
        amountAzn: totals.qty,
        sharePct: share(totals.qty),
        color: "bg-indigo-600",
      },
      {
        label: d.cfo.catMathVat,
        amountAzn: totals.math,
        sharePct: share(totals.math),
        color: "bg-blue-500",
      },
    ];
  }, [combinedRows, d]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200 px-6 py-5 shadow-sm">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
            {d.cfo.title}
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">{d.cfo.subtitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-medium border border-slate-200">
            <Info className="w-3.5 h-3.5 text-slate-500" />
            {t(d.cfo.recordCount, {
              live: sessionCount,
              demo: BASELINE_HISTORY.length,
            })}
          </span>
          <button
            type="button"
            onClick={onJumpToAudit}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition"
          >
            {d.cfo.newInvoice}
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI cards — all four counted from the rows in the table below */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[0.8125rem] font-semibold text-slate-500">
              {d.cfo.auditedInvoices}
            </span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <FileCheck2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-4xl font-semibold font-mono text-slate-900 mt-3">
            {totalAudited}
          </div>
          <p className="text-xs text-emerald-700 font-bold mt-2">
            {t(d.cfo.auditedThisSession, { count: sessionCount })}
          </p>
        </div>

        <div className="bg-gradient-to-br from-rose-600 to-rose-700 text-white rounded-2xl border border-rose-700 p-6 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[0.8125rem] font-semibold text-rose-100">
              {d.cfo.blockedLeakage}
            </span>
            <div className="w-10 h-10 rounded-xl bg-white/15 text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="text-4xl font-semibold font-mono mt-3">
            {azn(totalBlockedAzn)} <span className="text-lg">AZN</span>
          </div>
          <p className="text-xs text-rose-100 font-semibold mt-2">
            {d.cfo.structureHint}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[0.8125rem] font-semibold text-slate-500">
              {d.cfo.stpRate}
            </span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-4xl font-semibold font-mono text-slate-900 mt-3">
            {observedStpPct.toFixed(1)}%
          </div>
          <p className="text-xs text-slate-500 font-medium mt-2">
            {t(d.cfo.stpDetail, { green: greenCount, total: totalAudited })}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[0.8125rem] font-semibold text-slate-500">
              {d.cfo.savedTime}
            </span>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-4xl font-semibold font-mono text-slate-900 mt-3">
            {observedHoursSaved.toFixed(1)}{" "}
            <span className="text-lg font-sans">{d.cfo.hours}</span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-2">
            {t(d.cfo.savedTimeDetail, {
              count: totalAudited,
              manual: assumptions.manualMinutesPerInvoice,
              blended: roi.blendedMinutesPerInvoice,
            })}
          </p>
        </div>
      </div>

      {/* Interactive ROI model */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-blue-600" />
            <h3 className="text-base font-semibold text-slate-900">
              {d.cfo.modelTitle}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={applyObservedStp}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold border border-emerald-200 transition"
            >
              <Calculator className="w-3.5 h-3.5" />
              {t(d.cfo.applyObservedStp, { pct: observedStpPct.toFixed(0) })}
            </button>
            <button
              type="button"
              onClick={() => setAssumptions(DEFAULT_ROI_ASSUMPTIONS)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {d.common.reset}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 p-6">
          {/* Sliders */}
          <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
            {SLIDERS.map((s) => {
              const b = ROI_INPUT_BOUNDS[s.key];
              const value = assumptions[s.key];
              const pct = ((value - b.min) / (b.max - b.min)) * 100;
              return (
                <div key={s.key}>
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor={`roi-${s.key}`}
                      className="text-xs font-bold text-slate-700"
                    >
                      {s.label}
                    </label>
                    <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {value.toLocaleString(NUMBER_LOCALE, {
                        minimumFractionDigits: s.digits ?? 0,
                        maximumFractionDigits: s.digits ?? 0,
                      })}
                      <span className="ml-1 text-[10px] font-sans font-semibold text-slate-500">
                        {s.suffix}
                      </span>
                    </span>
                  </div>
                  <input
                    id={`roi-${s.key}`}
                    type="range"
                    min={b.min}
                    max={b.max}
                    step={b.step}
                    value={value}
                    onChange={(e) => setField(s.key, Number(e.target.value))}
                    className="mt-2 w-full h-1.5 appearance-none rounded-full cursor-pointer accent-blue-600"
                    style={{
                      background: `linear-gradient(to right, #2563eb ${pct}%, #e2e8f0 ${pct}%)`,
                    }}
                  />
                </div>
              );
            })}
          </div>

          {/* Results */}
          <div className="xl:col-span-5 space-y-3">
            <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white p-5 shadow-md">
              <div className="text-[0.6875rem] font-semibold text-slate-300">
                {d.cfo.netYearly}
              </div>
              <div className="text-4xl font-semibold font-mono mt-1.5 tabular-nums">
                {azn(roi.netBenefitPerYearAzn, 0)}{" "}
                <span className="text-lg">AZN</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-white/10 px-3 py-2">
                  <div className="text-slate-300 font-semibold">
                    {d.cfo.outRoi}
                  </div>
                  <div className="font-mono font-semibold text-base">
                    {roi.roiMultiple.toFixed(1)}×
                  </div>
                </div>
                <div className="rounded-xl bg-white/10 px-3 py-2">
                  <div className="text-slate-300 font-semibold">
                    {d.cfo.outPayback}
                  </div>
                  <div className="font-mono font-semibold text-base">
                    {roi.paybackDays.toFixed(1)} {d.cfo.days}
                  </div>
                </div>
              </div>
            </div>

            <dl className="rounded-2xl border border-slate-200 divide-y divide-slate-100 text-xs overflow-hidden">
              {[
                {
                  k: d.cfo.outResidual,
                  v: `${roi.blendedMinutesPerInvoice} ${d.common.minutesPerInvoice}`,
                },
                {
                  k: d.cfo.outSavedTime,
                  v: t(d.cfo.hoursPerMonth, {
                    value: azn(roi.hoursSavedPerMonth, 1),
                  }),
                },
                {
                  k: d.cfo.outLabour,
                  v: t(d.cfo.aznPerMonth, {
                    value: azn(roi.laborSavingPerMonthAzn),
                  }),
                },
                {
                  k: d.cfo.sliderSpend,
                  v: `${azn(roi.monthlySpendAzn, 0)} AZN`,
                },
                {
                  k: d.cfo.outErroneous,
                  v: t(d.cfo.unitsPerMonth, {
                    value: azn(roi.erroneousInvoicesPerMonth, 1),
                  }),
                },
                {
                  k: d.cfo.outTheoretical,
                  v: t(d.cfo.aznPerMonth, {
                    value: azn(roi.theoreticalLeakageAzn),
                  }),
                },
                {
                  k: d.cfo.outCaught,
                  v: t(d.cfo.aznPerMonth, {
                    value: azn(roi.recoveredLeakagePerMonthAzn),
                  }),
                },
                {
                  k: d.cfo.outGross,
                  v: t(d.cfo.aznPerMonth, {
                    value: azn(roi.grossBenefitPerMonthAzn),
                  }),
                },
                {
                  k: d.cfo.sliderPlatform,
                  v: t(d.cfo.minusAznPerMonth, {
                    value: azn(assumptions.platformCostPerMonthAzn),
                  }),
                },
              ].map((row) => (
                <div
                  key={row.k}
                  className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2"
                >
                  <dt className="text-slate-600 font-semibold">{row.k}</dt>
                  <dd className="font-mono font-bold text-slate-900 tabular-nums">
                    {row.v}
                  </dd>
                </div>
              ))}
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2.5 bg-emerald-50">
                <dt className="text-emerald-900 font-semibold">
                  {d.cfo.outNet}
                </dt>
                <dd
                  className={`font-mono font-semibold tabular-nums ${
                    roi.netBenefitPerMonthAzn >= 0
                      ? "text-emerald-700"
                      : "text-rose-700"
                  }`}
                >
                  {azn(roi.netBenefitPerMonthAzn)} AZN
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* The formulas, published */}
        <div className="px-6 pb-6">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <div className="text-[0.6875rem] font-semibold text-slate-500 mb-2">
              {d.cfo.formulasTitle}
            </div>
            <ul className="space-y-1 font-mono text-[11px] text-slate-700 leading-relaxed">
              {Object.values(ROI_FORMULAS).map((f) => (
                <li key={f}>• {f}</li>
              ))}
            </ul>
            <p className="mt-2.5 text-[11px] text-slate-500 leading-relaxed">
              {t(d.cfo.residualNote, {
                auto: MINUTES_ON_AUTO_APPROVED,
                reviewed: MINUTES_ON_REVIEWED,
              })}
            </p>
          </div>
        </div>
      </div>

      {/* Leakage structure + history */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-1">
            <AlertOctagon className="w-5 h-5 text-rose-600" />
            <h3 className="text-base font-semibold text-slate-900">
              {d.cfo.structureTitle}
            </h3>
          </div>
          <p className="text-[11px] text-slate-500 mb-4">
            {t(d.cfo.structureBasis, { total: azn(totalBlockedAzn) })}
          </p>

          <div className="space-y-4">
            {leakageCategories.map((cat) => (
              <div key={cat.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs gap-3">
                  <span className="font-bold text-slate-800">{cat.label}</span>
                  <span className="font-mono font-semibold text-slate-900 whitespace-nowrap tabular-nums">
                    {azn(cat.amountAzn)} AZN
                    <span className="ml-1.5 text-[10px] font-sans text-slate-500">
                      {cat.sharePct.toFixed(1)}%
                    </span>
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${cat.color}`}
                    style={{ width: `${cat.sharePct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Dynamic History Table */}
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <h3 className="text-base font-semibold text-slate-900">
              {d.cfo.historyTitle}
            </h3>
            <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
              {d.cfo.liveUpdate}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-[0.6875rem] font-semibold text-slate-600">
                  <th className="py-3 px-4">{d.erpDb.colInvoiceNo}</th>
                  <th className="py-3 px-4">{d.common.supplier}</th>
                  <th className="py-3 px-4">{d.cfo.colPoNumber}</th>
                  <th className="py-3 px-4 text-right">{d.common.amountAzn}</th>
                  <th className="py-3 px-4 text-right">
                    {d.cfo.protectedFunds}
                  </th>
                  <th className="py-3 px-4">{d.status.decision}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {combinedRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-900">
                      {row.invoiceNumber}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">
                      {row.supplierName}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {row.poNumber}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                      {azn(row.grandTotalAzn)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold">
                      {row.leakageBlockedAzn > 0 ? (
                        <span className="text-rose-600">
                          +{azn(row.leakageBlockedAzn)} AZN
                        </span>
                      ) : (
                        <span className="text-slate-400">0.00 AZN</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          row.status === "GREEN"
                            ? "bg-emerald-100 text-emerald-800"
                            : row.status === "RED"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {row.status === "GREEN"
                          ? d.status.GREEN
                          : row.status === "RED"
                          ? d.status.RED
                          : d.status.YELLOW}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
