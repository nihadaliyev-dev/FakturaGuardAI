"use client";

import React from "react";
import {
  ShieldCheck,
  FileSearch,
  BarChart3,
  Database,
  Microscope,
  Factory,
  PencilRuler,
} from "lucide-react";
import type { AppTab } from "@/types/invoice";
import { AUDIT_ENGINE_VERSION } from "@/lib/erpExporters";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { NUMBER_LOCALE } from "@/lib/i18n";

interface SidebarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  blockedLeakageTotalAzn: number;
  auditedCount: number;
}

export interface NavItem {
  id: AppTab;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

/**
 * One source for both renderings of the module list: this rail, and the
 * scrollable strip `page.tsx` shows below `lg`. It is a hook rather than a
 * constant because the labels now come from the active dictionary — a constant
 * evaluated at module load would freeze them in whichever language was first.
 */
export function useNavItems(): NavItem[] {
  const { d } = useI18n();
  return [
    {
      id: "audit",
      label: d.nav.auditLabel,
      subtitle: d.nav.auditSubtitle,
      icon: FileSearch,
    },
    {
      id: "compose",
      label: d.nav.composeLabel,
      subtitle: d.nav.composeSubtitle,
      icon: PencilRuler,
      badge: d.nav.badgeNew,
    },
    {
      id: "analytics",
      label: d.nav.analyticsLabel,
      subtitle: d.nav.analyticsSubtitle,
      icon: BarChart3,
    },
    {
      id: "proof",
      label: d.nav.proofLabel,
      subtitle: d.nav.proofSubtitle,
      icon: Microscope,
      badge: d.nav.badgeProof,
    },
    {
      id: "erp",
      label: d.nav.erpLabel,
      subtitle: d.nav.erpSubtitle,
      icon: Database,
      badge: d.nav.badgeSku,
    },
  ];
}

export default function Sidebar({
  activeTab,
  onSelectTab,
  blockedLeakageTotalAzn,
  auditedCount,
}: SidebarProps) {
  const { d, t } = useI18n();
  const navItems = useNavItems();

  const shieldLit = blockedLeakageTotalAzn > 0;

  return (
    <aside className="hidden lg:flex w-[17.5rem] shrink-0 bg-navy-900 chassis-grid text-white flex-col justify-between sticky top-0 h-screen overflow-y-auto border-r border-black/40 select-none">
      <div>
        {/* Instrument plate */}
        <div className="px-5 py-5 border-b border-white/[0.07]">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 rounded bg-navy-800 ring-1 ring-white/10 flex items-center justify-center shrink-0 shadow-seated">
              <ShieldCheck className="w-5 h-5 text-blue-300" />
              <span className="absolute -right-0.5 -top-0.5 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(58,154,105,0.9)]" />
            </div>
            <div className="min-w-0">
              <div className="text-[1.0625rem] font-semibold tracking-[-0.01em] text-white leading-none">
                FakturaGuard
                <span className="ml-1.5 font-mono text-[0.6875rem] font-medium text-blue-300/90 align-middle">
                  AI
                </span>
              </div>
              <p className="text-[0.6875rem] text-slate-400 mt-1.5 leading-none">
                {d.sidebar.tagline}
              </p>
            </div>
          </div>
        </div>

        {/* Which plant this instrument is wired into */}
        <div className="px-5 pt-4">
          <div className="rounded border border-white/[0.07] bg-navy-800/70 px-3.5 py-3">
            <div className="flex items-center gap-2 text-[0.6875rem] text-slate-400">
              <Factory className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              {d.sidebar.activePlant}
            </div>
            <p className="text-[0.8125rem] font-semibold text-white mt-1.5 leading-snug">
              AzərSənaye İstehsalat MMC
            </p>
            <p className="text-[0.6875rem] text-slate-400 font-mono mt-1">
              VÖEN 1300492811 · Sumqayıt STP
            </p>
          </div>
        </div>

        {/* Modules */}
        <nav className="px-3 pt-4 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`relative w-full text-left pl-4 pr-3 py-3 rounded transition-colors duration-150 flex items-start gap-3 group ${
                  isActive
                    ? "bg-white/[0.07] text-white"
                    : "text-slate-300 hover:bg-white/[0.035] hover:text-white"
                }`}
              >
                {/* A lit edge marks the selected module: a seated indicator on
                    the chassis, not a floating pill. */}
                <span
                  className={`absolute left-0 top-2 bottom-2 w-[3px] rounded-full transition-all duration-200 ${
                    isActive
                      ? "bg-blue-400 shadow-[0_0_10px_rgba(46,153,173,0.7)]"
                      : "bg-transparent"
                  }`}
                />
                <Icon
                  className={`w-[1.125rem] h-[1.125rem] mt-px shrink-0 transition-colors ${
                    isActive
                      ? "text-blue-300"
                      : "text-slate-500 group-hover:text-slate-300"
                  }`}
                />
                <span className="flex-1 min-w-0">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[0.875rem] font-medium tracking-[-0.005em] truncate">
                      {item.label}
                    </span>
                    {item.badge && (
                      <span
                        className={`font-mono text-[0.625rem] px-1.5 py-px rounded-sm border ${
                          isActive
                            ? "border-blue-400/40 text-blue-200 bg-blue-400/10"
                            : "border-white/10 text-slate-400"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </span>
                  <span
                    className={`block text-[0.6875rem] mt-1 truncate ${
                      isActive ? "text-slate-400" : "text-slate-500"
                    }`}
                  >
                    {item.subtitle}
                  </span>
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Readout: money the shield kept inside the company this session */}
      <div className="p-3.5 border-t border-white/[0.07]">
        <div className="rounded border border-white/[0.07] bg-navy-950/60 px-3.5 py-3 shadow-seated">
          <div className="flex items-center justify-between">
            <span className="text-[0.6875rem] text-slate-400">
              {d.sidebar.blockedFunds}
            </span>
            <span className="flex items-center gap-1.5 font-mono text-[0.625rem] text-slate-400">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  shieldLit
                    ? "bg-rose-400 shadow-[0_0_6px_rgba(212,87,60,0.9)]"
                    : "bg-slate-600"
                }`}
              />
              {t(d.sidebar.docsCount, { count: auditedCount })}
            </span>
          </div>

          <div
            key={blockedLeakageTotalAzn}
            className="mt-1.5 font-mono text-[1.5rem] font-semibold leading-none text-white animate-readout"
          >
            {blockedLeakageTotalAzn.toLocaleString(NUMBER_LOCALE, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
            <span className="ml-1.5 text-[0.75rem] font-medium text-slate-400">
              AZN
            </span>
          </div>

          <p className="text-[0.6875rem] text-slate-500 mt-2 leading-relaxed">
            {shieldLit ? d.sidebar.activeHint : d.sidebar.idleHint}
          </p>
        </div>

        <div className="mt-2.5 flex items-center justify-between px-1 text-[0.625rem] text-slate-500 font-mono">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse-lamp" />
            {d.sidebar.shieldOn}
          </span>
          {/* Read from the exporter's constant so the chassis cannot claim a
              ruleset version the audit trail does not carry. */}
          <span>
            {t(d.sidebar.engine, {
              version: AUDIT_ENGINE_VERSION.split("/")[1] ?? "",
            })}
          </span>
        </div>
      </div>
    </aside>
  );
}
