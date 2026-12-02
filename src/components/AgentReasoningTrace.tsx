"use client";

import React from "react";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Loader2,
  Cpu,
  Clock,
} from "lucide-react";
import type { AgentReasoningStep } from "@/types/invoice";

interface AgentReasoningTraceProps {
  steps: AgentReasoningStep[];
  activeStepIndex: number;
  isRunning: boolean;
}

const PREVIEW_PLACEHOLDER_STEPS = [
  "Sənəd oxunur (Multimodal Vision) — Struktur sahələr və sətirlər çıxarılır...",
  "Semantik SKU & Ölçü Vahidi çevrilməsi aparılır (RU/EN → ERP Kataloq)...",
  "Deterministik Riyazi Qalxan — 18% ƏDV və vurma əməliyyatları yoxlanılır...",
  "3-Tərəfli Üzləşdirmə — Satınalma Sifarişi (PO) və Anbar Aktı (GRN) tutuşdurulur...",
  "Yekun Audit Qərarı və Təchizatçı İntizam Aktı hazırlanır...",
];

export default function AgentReasoningTrace({
  steps,
  activeStepIndex,
  isRunning,
}: AgentReasoningTraceProps) {
  const displayCount = isRunning ? 5 : steps.length;
  if (displayCount === 0) return null;

  return (
    <div className="bg-navy-900 text-white rounded-2xl border border-slate-800 p-5 shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-500/20 border border-blue-400/30 flex items-center justify-center">
            <Cpu className="w-4 h-4 text-blue-400" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">
              Canlı AI Agent Düşüncə İzi (Multi-Step Audit Trace)
            </h3>
            <p className="text-xs text-slate-400">
              Avtonom 5-mərhələli yoxlama konveyeri • Sıfır riyazi hallüsinasiya
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          {isRunning ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 font-semibold">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Mərhələ {Math.min(activeStepIndex + 1, 5)} / 5 icra olunur...
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-semibold">
              <Clock className="w-3.5 h-3.5" />
              Cəmi{" "}
              {(
                steps.reduce((acc, s) => acc + s.durationMs, 0) / 1000
              ).toFixed(2)}{" "}
              san. tamamlandı
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-3">
        {Array.from({ length: 5 }).map((_, idx) => {
          const step = steps[idx];
          const isCompleted = !isRunning || idx < activeStepIndex;
          const isCurrent = isRunning && idx === activeStepIndex;

          let borderClass = "border-white/10 bg-navy-800/50 opacity-50";
          let iconNode = (
            <span className="w-5 h-5 rounded-full border border-slate-600 text-[11px] flex items-center justify-center font-mono text-slate-400">
              {idx + 1}
            </span>
          );

          if (isCurrent) {
            borderClass =
              "border-blue-400 bg-blue-950/60 ring-2 ring-blue-500/30 opacity-100";
            iconNode = (
              <Loader2 className="w-5 h-5 text-blue-400 animate-spin shrink-0" />
            );
          } else if (isCompleted && step) {
            if (step.status === "error") {
              borderClass = "border-rose-500/60 bg-rose-950/40 opacity-100";
              iconNode = (
                <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
              );
            } else if (step.status === "warning") {
              borderClass = "border-amber-500/60 bg-amber-950/40 opacity-100";
              iconNode = (
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
              );
            } else {
              borderClass =
                "border-emerald-500/40 bg-emerald-950/30 opacity-100";
              iconNode = (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              );
            }
          } else if (isRunning && idx < activeStepIndex) {
            borderClass = "border-emerald-500/40 bg-emerald-950/30 opacity-100";
            iconNode = (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            );
          }

          return (
            <div
              key={idx}
              className={`rounded-xl border p-3.5 transition-all duration-300 flex flex-col justify-between ${borderClass}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    {iconNode}
                    <span className="text-[11px] font-bold font-mono uppercase tracking-wider text-slate-300">
                      Addım 0{idx + 1}
                    </span>
                  </div>
                  {isCompleted && step && (
                    <span className="text-[11px] font-mono text-slate-400">
                      {step.timestamp}
                    </span>
                  )}
                </div>

                <p className="text-xs font-bold text-white leading-snug">
                  {isCompleted && step
                    ? step.title
                    : PREVIEW_PLACEHOLDER_STEPS[idx]}
                </p>
              </div>

              {isCompleted && step && (
                <p className="text-[11px] text-slate-300 mt-2 pt-2 border-t border-white/10 leading-relaxed">
                  {step.detail}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
