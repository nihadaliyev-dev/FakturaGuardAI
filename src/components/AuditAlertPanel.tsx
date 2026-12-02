"use client";

import React from "react";
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  FileBadge,
  ArrowUpRight,
} from "lucide-react";
import type { AuditAnomaly } from "@/types/invoice";

interface AuditAlertPanelProps {
  anomalies: AuditAnomaly[];
  onSelectLine?: (lineNumber?: number) => void;
}

export default function AuditAlertPanel({
  anomalies,
  onSelectLine,
}: AuditAlertPanelProps) {
  if (anomalies.length === 0) {
    return (
      <div className="rounded-xl bg-emerald-50 border-2 border-emerald-200 p-4 flex items-center gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <div>
          <h4 className="text-base font-extrabold text-emerald-950">
            Heç bir qiymət, miqdar və ya riyazi kənarlaşma aşkarlanmadı!
          </h4>
          <p className="text-sm text-emerald-800 mt-0.5">
            Bütün sətirlər Satınalma Sifarişi (PO), Anbar Qəbul Aktı (GRN) və
            18% ƏDV qaydaları ilə 100% üst-üstə düşür.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
          Aşkar Edilmiş Uyğunsuzluqlar ({anomalies.length})
        </h4>
        <span className="text-xs text-slate-500">
          Sətir üzərinə klikləyərək sənəddə yerini görün
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {anomalies.map((anomaly) => {
          const isCritical = anomaly.severity === "CRITICAL";
          return (
            <div
              key={anomaly.id}
              onClick={() => onSelectLine?.(anomaly.lineNumber)}
              className={`rounded-xl border-2 p-4 transition cursor-pointer ${
                isCritical
                  ? "bg-rose-50/90 border-rose-300 hover:border-rose-500"
                  : "bg-amber-50/90 border-amber-300 hover:border-amber-500"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3 flex-1 min-w-[240px]">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      isCritical
                        ? "bg-rose-600 text-white"
                        : "bg-amber-500 text-white"
                    }`}
                  >
                    {isCritical ? (
                      <ShieldAlert className="w-5 h-5" />
                    ) : (
                      <AlertTriangle className="w-5 h-5" />
                    )}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-extrabold text-slate-900">
                        {anomaly.title}
                      </span>
                      {anomaly.referenceDoc && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-mono font-bold bg-white border border-slate-300 text-slate-800">
                          <FileBadge className="w-3.5 h-3.5 text-blue-600" />
                          {anomaly.referenceDoc}
                        </span>
                      )}
                      {anomaly.lineNumber && (
                        <span className="inline-flex items-center gap-0.5 text-xs font-bold text-slate-600 underline decoration-dotted">
                          Sətir #{anomaly.lineNumber}
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-slate-800 mt-1 leading-relaxed">
                      {anomaly.description}
                    </p>

                    {(anomaly.expectedValue || anomaly.actualValue) && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs font-mono">
                        {anomaly.expectedValue && (
                          <span className="px-2.5 py-1 rounded bg-emerald-100 text-emerald-900 font-bold border border-emerald-300">
                            Təsdiqlənmiş (Norma): {anomaly.expectedValue}
                          </span>
                        )}
                        {anomaly.actualValue && (
                          <span className="px-2.5 py-1 rounded bg-rose-100 text-rose-900 font-bold border border-rose-300">
                            Fakturada Yazılan: {anomaly.actualValue}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {anomaly.financialImpactAzn > 0 && (
                  <div className="text-right shrink-0 bg-white rounded-xl px-3.5 py-2 border border-rose-200 shadow-sm">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-rose-600">
                      Sızma Riski (ƏDV-siz)
                    </div>
                    <div className="text-lg font-extrabold font-mono text-rose-700">
                      +
                      {anomaly.financialImpactAzn.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{" "}
                      AZN
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
