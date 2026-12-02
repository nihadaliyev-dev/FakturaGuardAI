"use client";

import React from "react";
import {
  ShieldCheck,
  TrendingUp,
  Clock,
  FileCheck2,
  ArrowUpRight,
  Info,
  AlertOctagon,
} from "lucide-react";
import type { ProcessedHistoryEntry } from "@/types/invoice";

interface CfoDashboardProps {
  sessionHistory: ProcessedHistoryEntry[];
  onJumpToAudit: () => void;
}

const BASELINE_HISTORY: ProcessedHistoryEntry[] = [
  {
    id: "hist-1",
    invoiceNumber: "INV-2026-0838",
    supplierName: "Sumqayıt Polad Prokat ASC",
    poNumber: "PO-2026-098",
    processedAt: "2026-11-29 16:40",
    grandTotalAzn: 24800.0,
    leakageBlockedAzn: 0,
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
    status: "YELLOW",
    lineCount: 6,
  },
];

export default function CfoDashboard({
  sessionHistory,
  onJumpToAudit,
}: CfoDashboardProps) {
  const baseAudited = 142;
  const baseBlockedAzn = 14820.0;
  const baseAutoApproved = 114;
  const baseHoursSaved = 59.5;

  const sessionCount = sessionHistory.length;
  const sessionBlocked = sessionHistory.reduce(
    (sum, item) => sum + item.leakageBlockedAzn,
    0
  );
  const sessionGreen = sessionHistory.filter(
    (item) => item.status === "GREEN"
  ).length;

  const totalAudited = baseAudited + sessionCount;
  const totalBlockedAzn = baseBlockedAzn + sessionBlocked;
  const stpRate = (((baseAutoApproved + sessionGreen) / totalAudited) * 100).toFixed(
    1
  );
  const totalHoursSaved = (baseHoursSaved + sessionCount * 0.42).toFixed(1);

  const combinedRows = [...sessionHistory, ...BASELINE_HISTORY];

  const leakageCategories = [
    {
      label: "Müqavilə Qiymət Şişirtməsi (PO Fərqi)",
      amountAzn: 6840 + sessionBlocked * 0.84,
      sharePct: 46,
      color: "bg-rose-600",
    },
    {
      label: "Təkrar (Dublikat) Faktura Ödənişləri",
      amountAzn: 6190,
      sharePct: 34,
      color: "bg-amber-500",
    },
    {
      label: "Anbar Qəbul Kəsiri (GRN Miqdar Fərqi)",
      amountAzn: 1380 + sessionBlocked * 0.16,
      sharePct: 15,
      color: "bg-indigo-600",
    },
    {
      label: "18% ƏDV və Sətir Vurma Xətaları",
      amountAzn: 410,
      sharePct: 5,
      color: "bg-blue-500",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Subtle Benchmark Note */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200 px-6 py-5 shadow-sm">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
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
            Nümunəvi sənaye göstəriciləri + cari sessiya
          </span>
          <button
            type="button"
            onClick={onJumpToAudit}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm transition"
          >
            Yeni Faktura Yoxla
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4 Projector-Readable KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Yoxlanılmış Fakturalar
            </span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <FileCheck2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-4xl font-extrabold font-mono text-slate-900 mt-3">
            {totalAudited}
          </div>
          <p className="text-xs text-emerald-700 font-bold mt-2">
            +{sessionCount} faktura bu sessiyada yoxlanıldı
          </p>
        </div>

        <div className="bg-gradient-to-br from-rose-600 to-rose-700 text-white rounded-2xl border border-rose-700 p-6 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-rose-100">
              Bloklanmış Maliyyə Sızması
            </span>
            <div className="w-10 h-10 rounded-xl bg-white/15 text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="text-4xl font-extrabold font-mono mt-3">
            {totalBlockedAzn.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            <span className="text-lg">AZN</span>
          </div>
          <p className="text-xs text-rose-100 font-semibold mt-2">
            Birbaşa mənfəət qorunması (Qiymət + Anbar + Dublikat)
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Avto-Təsdiq (STP) Dərəcəsi
            </span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-4xl font-extrabold font-mono text-slate-900 mt-3">
            {stpRate}%
          </div>
          <p className="text-xs text-slate-500 font-medium mt-2">
            İnsan müdaxiləsi olmadan birbaşa 1C-yə ötürülən
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Qənaət Edilən Mühasib Vaxtı
            </span>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-4xl font-extrabold font-mono text-slate-900 mt-3">
            {totalHoursSaved} <span className="text-lg font-sans">saat</span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-2">
            Orta əl ilə daxiletmə: 25 dəq → FakturaGuard: 3 san.
          </p>
        </div>
      </div>

      {/* Leakage Breakdown + Recent Invoices */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <AlertOctagon className="w-5 h-5 text-rose-600" />
            <h3 className="text-base font-extrabold text-slate-900">
              Tutulmuş Maliyyə İtkilərinin Strukturu
            </h3>
          </div>

          <div className="space-y-4">
            {leakageCategories.map((cat) => (
              <div key={cat.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">{cat.label}</span>
                  <span className="font-mono font-extrabold text-slate-900">
                    {cat.amountAzn.toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    AZN
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${cat.color}`}
                    style={{ width: `${cat.sharePct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 rounded-xl bg-slate-50 p-4 text-xs text-slate-700 leading-relaxed">
            <strong className="text-slate-900">İqtisadi Səmərə (ROI):</strong>{" "}
            Orta ölçülü sənaye müəssisəsində təchizat fakturalarının{" "}
            <strong>1.8% – 3.4%</strong>-də qiymət, vahid və ya anbar kəsiri baş
            verir. FakturaGuard AI ilk aydan öz xərcini{" "}
            <strong>18 dəfə</strong> qarşılayır.
          </div>
        </div>

        {/* Dynamic History Table */}
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900">
              Son Audit Edilmiş Hesab-Fakturalar (Canlı Tarixçə)
            </h3>
            <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
              Real-vaxt yenilənir
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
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
                    <td className="py-3.5 px-4 font-mono font-extrabold text-slate-900">
                      {row.invoiceNumber}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">
                      {row.supplierName}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {row.poNumber}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                      {row.grandTotalAzn.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-extrabold">
                      {row.leakageBlockedAzn > 0 ? (
                        <span className="text-rose-600">
                          +
                          {row.leakageBlockedAzn.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                          })}{" "}
                          AZN
                        </span>
                      ) : (
                        <span className="text-slate-400">0.00 AZN</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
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
