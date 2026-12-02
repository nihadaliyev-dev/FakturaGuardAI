"use client";

import React from "react";
import { Check, AlertTriangle, X } from "lucide-react";
import type { AgentReasoningStep } from "@/types/invoice";

interface AgentReasoningTraceProps {
  steps: AgentReasoningStep[];
  activeStepIndex: number;
  isRunning: boolean;
}

const PHASES = [
  { label: "Oxunuş", detail: "Sənəd multimodal olaraq oxunur" },
  { label: "SKU və vahid", detail: "AZ/RU/EN adlar kataloqa bağlanır" },
  { label: "Riyazi qalxan", detail: "Bütün məbləğlər yenidən hesablanır" },
  { label: "3-tərəfli üzləşdirmə", detail: "Sifariş və anbar aktı tutuşdurulur" },
  { label: "Qərar", detail: "Ödəniş təsdiqlənir və ya bloklanır" },
];

type LampState = "idle" | "live" | "ok" | "warn" | "fail";

function lampClasses(state: LampState): string {
  switch (state) {
    case "live":
      return "border-blue-400 bg-blue-400/15 text-blue-200 shadow-[0_0_14px_rgba(46,153,173,0.55)]";
    case "ok":
      return "border-emerald-400/70 bg-emerald-400/10 text-emerald-300";
    case "warn":
      return "border-amber-400/70 bg-amber-400/10 text-amber-300";
    case "fail":
      return "border-rose-400/70 bg-rose-400/10 text-rose-300";
    default:
      return "border-white/10 bg-white/[0.02] text-slate-600";
  }
}

export default function AgentReasoningTrace({
  steps,
  activeStepIndex,
  isRunning,
}: AgentReasoningTraceProps) {
  if (!isRunning && steps.length === 0) return null;

  const completed = isRunning ? activeStepIndex : PHASES.length;
  const progressPct = (completed / PHASES.length) * 100;
  const totalSeconds = steps.reduce((acc, s) => acc + s.durationMs, 0) / 1000;

  const stateFor = (idx: number): LampState => {
    if (isRunning && idx === activeStepIndex) return "live";
    if (idx >= completed) return "idle";
    const step = steps[idx];
    if (!step) return "ok";
    if (step.status === "error") return "fail";
    if (step.status === "warning") return "warn";
    return "ok";
  };

  return (
    <section
      aria-label="Audit mərhələləri"
      aria-busy={isRunning}
      className="rounded-2xl bg-navy-900 chassis-grid border border-black/40 overflow-hidden shadow-lg"
    >
      {/* Status line across the top of the panel */}
      <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-white/[0.07]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isRunning
                ? "bg-blue-400 animate-pulse-lamp shadow-[0_0_8px_rgba(46,153,173,0.9)]"
                : "bg-emerald-400 shadow-[0_0_8px_rgba(58,154,105,0.8)]"
            }`}
          />
          <h2 className="text-[0.875rem] font-medium text-white truncate">
            {isRunning
              ? "Audit konveyeri işləyir"
              : "Audit konveyeri tamamlandı"}
          </h2>
        </div>

        <span className="font-mono text-[0.6875rem] text-slate-400 shrink-0">
          {isRunning
            ? `${Math.min(activeStepIndex + 1, PHASES.length)} / ${PHASES.length} mərhələ`
            : `${totalSeconds.toFixed(2)} san · ${PHASES.length} mərhələ`}
        </span>
      </div>

      {/* The sweep. One orchestrated moment: a scan line crosses the rail and
          each lamp strikes as the machine finishes that phase. */}
      <div
        className={`relative h-[3px] bg-white/[0.06] ${
          isRunning ? "scan-rail" : ""
        }`}
      >
        <div
          className={`h-full transition-[width] duration-500 ease-out ${
            isRunning ? "bg-blue-400" : "bg-emerald-400"
          }`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y divide-white/[0.06] lg:divide-y-0 lg:divide-x">
        {PHASES.map((phase, idx) => {
          const state = stateFor(idx);
          const step = steps[idx];
          const settled = state !== "idle" && state !== "live";

          return (
            <li
              key={phase.label}
              className={`px-4 py-4 transition-opacity duration-300 ${
                state === "idle" ? "opacity-40" : "opacity-100"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  key={state}
                  className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${lampClasses(
                    state
                  )} ${settled || state === "live" ? "animate-strike" : ""}`}
                >
                  {state === "ok" && <Check className="w-3.5 h-3.5" />}
                  {state === "warn" && <AlertTriangle className="w-3 h-3" />}
                  {state === "fail" && <X className="w-3.5 h-3.5" />}
                  {state === "live" && (
                    <span className="w-2 h-2 rounded-full bg-blue-300 animate-pulse-lamp" />
                  )}
                  {state === "idle" && (
                    <span className="font-mono text-[0.625rem] text-slate-600">
                      {idx + 1}
                    </span>
                  )}
                </span>

                <span className="min-w-0">
                  <span className="block text-[0.8125rem] font-medium text-white leading-tight truncate">
                    {step?.title ?? phase.label}
                  </span>
                  {settled && step && (
                    <span className="block font-mono text-[0.625rem] text-slate-500 mt-0.5">
                      {step.timestamp}
                    </span>
                  )}
                </span>
              </div>

              <p className="text-[0.6875rem] text-slate-400 mt-2.5 leading-relaxed">
                {settled && step ? step.detail : phase.detail}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
