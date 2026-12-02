"use client";

import React from "react";
import {
  ShieldCheck,
  FileSearch,
  BarChart3,
  Database,
  Microscope,
  CheckCircle2,
  Lock,
  Cpu,
  Factory,
} from "lucide-react";
import type { AppTab } from "@/types/invoice";

interface SidebarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  blockedLeakageTotalAzn: number;
  auditedCount: number;
}

export default function Sidebar({
  activeTab,
  onSelectTab,
  blockedLeakageTotalAzn,
  auditedCount,
}: SidebarProps) {
  const navItems: {
    id: AppTab;
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[] = [
    {
      id: "audit",
      label: "Faktura Emalı",
      subtitle: "3-Tərəfli AI Audit & Üzləşdirmə",
      icon: FileSearch,
      badge: "Canlı",
    },
    {
      id: "analytics",
      label: "CFO Analitika",
      subtitle: "ROI, Qənaət və STP Metrikaları",
      icon: BarChart3,
    },
    {
      id: "proof",
      label: "Niyə OCR deyil?",
      subtitle: "Canlı yan-yana müqayisə sübutu",
      icon: Microscope,
      badge: "Sübut",
    },
    {
      id: "erp",
      label: "ERP Baza",
      subtitle: "PO / Anbar Aktları / SKU Kataloq",
      icon: Database,
      badge: "16 SKU",
    },
  ];

  return (
    <aside className="w-72 shrink-0 bg-navy-900 text-white flex flex-col justify-between min-h-screen border-r border-slate-800 select-none">
      <div>
        {/* Brand Header */}
        <div className="px-6 py-6 border-b border-white/10">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-emerald-400 flex items-center justify-center shadow-lg shadow-blue-500/25 shrink-0">
              <ShieldCheck className="w-6 h-6 text-navy-950 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold tracking-tight text-white">
                  FakturaGuard
                </span>
                <span className="px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wider rounded bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  AI
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                Avtonom Satınalma Auditi
              </p>
            </div>
          </div>
        </div>

        {/* Factory Context Pill */}
        <div className="px-4 pt-5 pb-2">
          <div className="rounded-xl bg-navy-800/90 border border-white/10 p-3.5">
            <div className="flex items-center gap-2.5">
              <Factory className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Aktiv Müəssisə
              </span>
            </div>
            <p className="text-sm font-bold text-white mt-1 leading-snug">
              AzərSənaye İstehsalat MMC
            </p>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              VÖEN: 1300492811 • Sumqayıt STP
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="px-3 py-4 space-y-1.5">
          <div className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-400">
            Əsas Modullar
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full text-left px-3.5 py-3.5 rounded-xl transition-all flex items-start gap-3.5 group ${
                  isActive
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30 ring-1 ring-blue-400/40"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon
                  className={`w-5 h-5 mt-0.5 shrink-0 ${
                    isActive
                      ? "text-white"
                      : "text-slate-400 group-hover:text-blue-400"
                  }`}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[15px] font-bold tracking-tight truncate">
                      {item.label}
                    </span>
                    {item.badge && (
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-slate-800 text-slate-300 border border-slate-700"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-xs mt-0.5 truncate ${
                      isActive ? "text-blue-100" : "text-slate-400"
                    }`}
                  >
                    {item.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Live Shield Telemetry */}
      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="rounded-xl bg-gradient-to-b from-rose-950/70 to-navy-800 border border-rose-500/30 p-3.5">
          <div className="flex items-center justify-between text-xs font-semibold text-rose-300">
            <span className="flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              Qorunan Vəsait (Qalxan)
            </span>
            <span className="font-mono text-[11px] bg-rose-500/20 px-1.5 py-0.5 rounded text-rose-200">
              {auditedCount} sənəd
            </span>
          </div>
          <div className="text-xl font-extrabold text-white font-mono mt-1.5">
            {blockedLeakageTotalAzn.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            <span className="text-sm font-bold text-rose-300">AZN</span>
          </div>
          <p className="text-[11px] text-slate-300 mt-1">
            Qiymət şişirtməsi və anbar kəsirləri bloklandı
          </p>
        </div>

        <div className="px-2 py-1 flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1.5 font-medium text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Riyazi Qalxan Aktivdir
          </span>
          <span className="flex items-center gap-1 font-mono text-[11px]">
            <Cpu className="w-3.5 h-3.5 text-slate-400" />
            v2.4
          </span>
        </div>
      </div>
    </aside>
  );
}
