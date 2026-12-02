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

const azn = (v: number, digits = 2) =>
  v.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

interface SliderDef {
  key: keyof RoiAssumptions;
  label: string;
  suffix: string;
  digits?: number;
}

const SLIDERS: SliderDef[] = [
  { key: "invoicesPerMonth", label: "Aylıq faktura sayı", suffix: "ədəd" },
  {
    key: "manualMinutesPerInvoice",
    label: "Əl ilə emal vaxtı",
    suffix: "dəq/faktura",
  },
  {
    key: "accountantCostPerHourAzn",
    label: "Mühasibin saatlıq dəyəri",
    suffix: "AZN/saat",
  },
  { key: "avgInvoiceValueAzn", label: "Orta faktura məbləği", suffix: "AZN" },
  {
    key: "errorInvoiceSharePct",
    label: "Xətalı fakturaların payı",
    suffix: "%",
    digits: 1,
  },
  {
    key: "avgErrorSizePct",
    label: "Bir xətalı fakturada artıq məbləğ",
    suffix: "%",
    digits: 1,
  },
  {
    key: "detectionRatePct",
    label: "Agentin aşkarlama dərəcəsi",
    suffix: "%",
  },
  { key: "stpRatePct", label: "Avto-təsdiq (STP) dərəcəsi", suffix: "%" },
  {
    key: "platformCostPerMonthAzn",
    label: "Platforma + inference xərci",
    suffix: "AZN/ay",
  },
];

export default function CfoDashboard({
  sessionHistory,
  onJumpToAudit,
}: CfoDashboardProps) {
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
        label: "Müqavilə qiymət şişirtməsi (PO fərqi)",
        amountAzn: totals.price,
        sharePct: share(totals.price),
        color: "bg-rose-600",
      },
      {
        label: "Təkrar (dublikat) faktura ödənişləri",
        amountAzn: totals.dup,
        sharePct: share(totals.dup),
        color: "bg-amber-500",
      },
      {
        label: "Anbar qəbul kəsiri (GRN miqdar fərqi)",
        amountAzn: totals.qty,
        sharePct: share(totals.qty),
        color: "bg-indigo-600",
      },
      {
        label: "ƏDV və sətir vurma xətaları",
        amountAzn: totals.math,
        sharePct: share(totals.math),
        color: "bg-blue-500",
      },
    ];
  }, [combinedRows]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200 px-6 py-5 shadow-sm">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Maliyyə Direktoru (CFO) Analitika və ROI Paneli
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            AzərSənaye İstehsalat MMC üzrə kreditor borclarının (AP) qorunması və
            əməliyyat effektivliyi
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-medium border border-slate-200">
            <Info className="w-3.5 h-3.5 text-slate-500" />
            {sessionCount} canlı audit + {BASELINE_HISTORY.length} demo arxiv
            qeydi
          </span>
          <button
            type="button"
            onClick={onJumpToAudit}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition"
          >
            Yeni Faktura Yoxla
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI cards — all four counted from the rows in the table below */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[0.8125rem] font-semibold text-slate-500">
              Yoxlanılmış Fakturalar
            </span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <FileCheck2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-4xl font-semibold font-mono text-slate-900 mt-3">
            {totalAudited}
          </div>
          <p className="text-xs text-emerald-700 font-bold mt-2">
            +{sessionCount} faktura bu sessiyada yoxlanıldı
          </p>
        </div>

        <div className="bg-gradient-to-br from-rose-600 to-rose-700 text-white rounded-2xl border border-rose-700 p-6 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[0.8125rem] font-semibold text-rose-100">
              Bloklanmış Maliyyə Sızması
            </span>
            <div className="w-10 h-10 rounded-xl bg-white/15 text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="text-4xl font-semibold font-mono mt-3">
            {azn(totalBlockedAzn)} <span className="text-lg">AZN</span>
          </div>
          <p className="text-xs text-rose-100 font-semibold mt-2">
            Cədvəldəki sətirlərin cəmi (ƏDV-siz, qiymət + anbar + dublikat)
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[0.8125rem] font-semibold text-slate-500">
              Avto-Təsdiq (STP) Dərəcəsi
            </span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-4xl font-semibold font-mono text-slate-900 mt-3">
            {observedStpPct.toFixed(1)}%
          </div>
          <p className="text-xs text-slate-500 font-medium mt-2">
            {greenCount}/{totalAudited} faktura insan müdaxiləsi olmadan 1C-yə
            ötürüldü
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[0.8125rem] font-semibold text-slate-500">
              Qənaət Edilən Mühasib Vaxtı
            </span>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-4xl font-semibold font-mono text-slate-900 mt-3">
            {observedHoursSaved.toFixed(1)}{" "}
            <span className="text-lg font-sans">saat</span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-2">
            {totalAudited} faktura × ({assumptions.manualMinutesPerInvoice} dəq −{" "}
            {roi.blendedMinutesPerInvoice} dəq)
          </p>
        </div>
      </div>

      {/* Interactive ROI model */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-blue-600" />
            <h3 className="text-base font-semibold text-slate-900">
              İqtisadi Səmərə Modeli — bütün parametrləri dəyişə bilərsiniz
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={applyObservedStp}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold border border-emerald-200 transition"
            >
              <Calculator className="w-3.5 h-3.5" />
              Faktiki STP-ni tətbiq et ({observedStpPct.toFixed(0)}%)
            </button>
            <button
              type="button"
              onClick={() => setAssumptions(DEFAULT_ROI_ASSUMPTIONS)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Sıfırla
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
                      {value.toLocaleString("en-US", {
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
                Xalis illik fayda
              </div>
              <div className="text-4xl font-semibold font-mono mt-1.5 tabular-nums">
                {azn(roi.netBenefitPerYearAzn, 0)}{" "}
                <span className="text-lg">AZN</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-white/10 px-3 py-2">
                  <div className="text-slate-300 font-semibold">ROI əmsalı</div>
                  <div className="font-mono font-semibold text-base">
                    {roi.roiMultiple.toFixed(1)}×
                  </div>
                </div>
                <div className="rounded-xl bg-white/10 px-3 py-2">
                  <div className="text-slate-300 font-semibold">Özünüödəmə</div>
                  <div className="font-mono font-semibold text-base">
                    {roi.paybackDays.toFixed(1)} gün
                  </div>
                </div>
              </div>
            </div>

            <dl className="rounded-2xl border border-slate-200 divide-y divide-slate-100 text-xs overflow-hidden">
              {[
                {
                  k: "Qalıq insan əməyi",
                  v: `${roi.blendedMinutesPerInvoice} dəq/faktura`,
                },
                {
                  k: "Qənaət edilən vaxt",
                  v: `${azn(roi.hoursSavedPerMonth, 1)} saat/ay`,
                },
                {
                  k: "Əmək qənaəti",
                  v: `${azn(roi.laborSavingPerMonthAzn)} AZN/ay`,
                },
                {
                  k: "Aylıq satınalma həcmi",
                  v: `${azn(roi.monthlySpendAzn, 0)} AZN`,
                },
                {
                  k: "Xətalı faktura sayı",
                  v: `${azn(roi.erroneousInvoicesPerMonth, 1)} ədəd/ay`,
                },
                {
                  k: "Nəzəri sızma həcmi",
                  v: `${azn(roi.theoreticalLeakageAzn)} AZN/ay`,
                },
                {
                  k: "Agentin tutduğu sızma",
                  v: `${azn(roi.recoveredLeakagePerMonthAzn)} AZN/ay`,
                },
                {
                  k: "Ümumi fayda",
                  v: `${azn(roi.grossBenefitPerMonthAzn)} AZN/ay`,
                },
                {
                  k: "Platforma xərci",
                  v: `− ${azn(assumptions.platformCostPerMonthAzn)} AZN/ay`,
                },
              ].map((row) => (
                <div
                  key={row.k}
                  className="flex items-center justify-between px-4 py-2"
                >
                  <dt className="text-slate-600 font-semibold">{row.k}</dt>
                  <dd className="font-mono font-bold text-slate-900 tabular-nums">
                    {row.v}
                  </dd>
                </div>
              ))}
              <div className="flex items-center justify-between px-4 py-2.5 bg-emerald-50">
                <dt className="text-emerald-900 font-semibold">
                  Xalis aylıq fayda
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
              İstifadə olunan düsturlar (gizli sabit yoxdur)
            </div>
            <ul className="space-y-1 font-mono text-[11px] text-slate-700 leading-relaxed">
              {Object.values(ROI_FORMULAS).map((f) => (
                <li key={f}>• {f}</li>
              ))}
            </ul>
            <p className="mt-2.5 text-[11px] text-slate-500 leading-relaxed">
              Qalıq insan əməyi avto-təsdiqlənmiş faktura üçün{" "}
              {MINUTES_ON_AUTO_APPROVED} dəq (1C qeydinin nəzarəti), mühasib
              yoxlamasına düşən faktura üçün {MINUTES_ON_REVIEWED} dəq (çıxarış
              və 3-tərəfli üzləşdirmə artıq hazır olduğu üçün sıfırdan
              daxiletmədən sürətlidir) qəbul edilir.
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
              Tutulmuş Maliyyə İtkilərinin Strukturu
            </h3>
          </div>
          <p className="text-[11px] text-slate-500 mb-4">
            Audit mühərrikinin qaytardığı məbləğlərdən hesablanır — faizlər sabit
            deyil, cəmi {azn(totalBlockedAzn)} AZN.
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
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">
              Son Audit Edilmiş Hesab-Fakturalar (Canlı Tarixçə)
            </h3>
            <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
              Real-vaxt yenilənir
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-[0.6875rem] font-semibold text-slate-600">
                  <th className="py-3 px-4">Faktura №</th>
                  <th className="py-3 px-4">Təchizatçı</th>
                  <th className="py-3 px-4">PO №</th>
                  <th className="py-3 px-4 text-right">Məbləğ (AZN)</th>
                  <th className="py-3 px-4 text-right">Qorunan Vəsait</th>
                  <th className="py-3 px-4">Qərar</th>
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
                          ? "YAŞIL (Təsdiq)"
                          : row.status === "RED"
                          ? "QIRMIZI (Blok)"
                          : "SARI (Yoxlama)"}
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
