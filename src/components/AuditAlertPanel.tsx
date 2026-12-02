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
import { useI18n } from "@/lib/i18n/I18nProvider";
import { NUMBER_LOCALE } from "@/lib/i18n";

interface AuditAlertPanelProps {
  anomalies: AuditAnomaly[];
  onSelectLine?: (lineNumber?: number) => void;
}

export default function AuditAlertPanel({
  anomalies,
  onSelectLine,
}: AuditAlertPanelProps) {
  const { d, t, e } = useI18n();

  if (anomalies.length === 0) {
    return (
      <div className="rounded-xl bg-emerald-50 border-2 border-emerald-200 p-4 flex items-center gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <div>
          <h4 className="text-base font-semibold text-emerald-950">
            {d.alerts.allClear}
          </h4>
          <p className="text-sm text-emerald-800 mt-0.5">
            {d.alerts.allClearDetail}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Wraps on a phone: the hint is long in every language and must not
          squeeze the heading into a one-word-per-line column. */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h4 className="text-[0.8125rem] font-semibold text-slate-700">
          {t(d.alerts.foundIssues, { count: anomalies.length })}
        </h4>
        <span className="text-xs text-slate-500">{d.alerts.clickHint}</span>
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
                      <span className="text-base font-semibold text-slate-900">
                        {e(anomaly.i18n?.title, anomaly.title)}
                      </span>
                      {anomaly.referenceDoc && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-mono font-bold bg-white border border-slate-300 text-slate-800">
                          <FileBadge className="w-3.5 h-3.5 text-blue-600" />
                          {anomaly.referenceDoc}
                        </span>
                      )}
                      {anomaly.lineNumber && (
                        <span className="inline-flex items-center gap-0.5 text-xs font-bold text-slate-600 underline decoration-dotted">
                          {t(d.alerts.lineRef, { line: anomaly.lineNumber })}
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-slate-800 mt-1 leading-relaxed">
                      {e(anomaly.i18n?.description, anomaly.description)}
                    </p>

                    {(anomaly.expectedValue || anomaly.actualValue) && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs font-mono">
                        {anomaly.expectedValue && (
                          <span className="px-2.5 py-1 rounded bg-emerald-100 text-emerald-900 font-bold border border-emerald-300">
                            {d.alerts.expectedLabel}: {anomaly.expectedValue}
                          </span>
                        )}
                        {anomaly.actualValue && (
                          <span className="px-2.5 py-1 rounded bg-rose-100 text-rose-900 font-bold border border-rose-300">
                            {d.alerts.actualLabel}: {anomaly.actualValue}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {anomaly.financialImpactAzn > 0 && (
                  <div className="text-right shrink-0 bg-white rounded-xl px-3.5 py-2 border border-rose-200 shadow-sm">
                    <div className="text-[0.6875rem] font-medium text-rose-600">
                      {d.alerts.riskLabel}
                    </div>
                    <div className="text-lg font-semibold font-mono text-rose-700">
                      +
                      {anomaly.financialImpactAzn.toLocaleString(NUMBER_LOCALE, {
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
