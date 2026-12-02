"use client";

import React, { useState } from "react";
import {
  FileSpreadsheet,
  PackageCheck,
  Tags,
  History,
  Search,
  AlertTriangle,
  Landmark,
} from "lucide-react";
import {
  CBAR_RATES,
  ERP_SKUS,
  HISTORICAL_INVOICES,
  PURCHASE_ORDERS,
  WAREHOUSE_GRNS,
} from "@/data/mockErpDb";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { NUMBER_LOCALE } from "@/lib/i18n";

type DbSubTab = "pos" | "grns" | "skus" | "history";

export default function ErpDatabaseViewer() {
  const { d } = useI18n();
  const [subTab, setSubTab] = useState<DbSubTab>("pos");
  const [searchQuery, setSearchQuery] = useState("");

  const q = searchQuery.trim().toLowerCase();

  const filteredSkus = ERP_SKUS.filter(
    (s) =>
      !q ||
      s.skuCode.toLowerCase().includes(q) ||
      s.erpName.toLowerCase().includes(q) ||
      s.aliases.some((a) => a.toLowerCase().includes(q))
  );

  return (
    <div className="space-y-5">
      {/* What the 3-way match is matching against. Shown in full because an
          audit nobody can inspect is just an assertion. */}
      <section className="rounded-2xl bg-navy-900 chassis-grid px-6 py-5">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-2xl">
            <h1 className="text-[1.375rem] font-semibold text-white tracking-[-0.015em]">
              {d.erpDb.title}
            </h1>
            <p className="text-[0.8125rem] text-slate-400 mt-2 leading-relaxed">
              {d.erpDb.intro}
            </p>
          </div>

          <div className="shrink-0">
            <div className="flex items-center gap-1.5 text-[0.6875rem] text-slate-500">
              <Landmark className="w-3.5 h-3.5" />
              {d.erpDb.cbarRates}
            </div>
            <div className="mt-2 flex items-center gap-4 font-mono text-[0.8125rem] text-white">
              <span>
                USD{" "}
                <span className="text-blue-300">
                  {CBAR_RATES.USD.toFixed(4)}
                </span>
              </span>
              <span>
                EUR{" "}
                <span className="text-blue-300">
                  {CBAR_RATES.EUR.toFixed(4)}
                </span>
              </span>
              <span>
                TRY{" "}
                <span className="text-blue-300">
                  {CBAR_RATES.TRY.toFixed(4)}
                </span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Sub-navigation & Search */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200">
        <div className="flex flex-wrap items-stretch -mb-px">
          {(
            [
              {
                id: "pos",
                icon: FileSpreadsheet,
                label: d.erpDb.tabPo,
                count: PURCHASE_ORDERS.length,
              },
              {
                id: "grns",
                icon: PackageCheck,
                label: d.erpDb.tabGrn,
                count: WAREHOUSE_GRNS.length,
              },
              {
                id: "skus",
                icon: Tags,
                label: d.erpDb.tabSkus,
                count: ERP_SKUS.length,
              },
              {
                id: "history",
                icon: History,
                label: d.erpDb.tabPaid,
                count: HISTORICAL_INVOICES.length,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                aria-current={isActive ? "true" : undefined}
                className={`inline-flex items-center gap-2 px-4 py-3 text-[0.8125rem] font-medium border-b-2 transition-colors ${
                  isActive
                    ? "border-blue-600 text-slate-900"
                    : "border-transparent text-slate-500 hover:text-slate-900"
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    isActive ? "text-blue-600" : "text-slate-400"
                  }`}
                />
                {tab.label}
                <span className="font-mono text-[0.6875rem] text-slate-400">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {subTab === "skus" && (
          <div className="relative pb-2">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 -mt-1" />
            <input
              type="text"
              placeholder={d.erpDb.searchPlaceholder}
              aria-label={d.erpDb.searchAria}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 rounded border border-slate-300 bg-white text-[0.75rem] text-slate-900 focus:border-blue-600 focus:outline-none w-64"
            />
          </div>
        )}
      </div>

      {/* Sub-tab Content */}
      {subTab === "pos" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {PURCHASE_ORDERS.map((po) => (
            <div
              key={po.poNumber}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
            >
              <div className="bg-slate-900 text-white px-5 py-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-semibold text-blue-300">
                      {po.poNumber}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                      {po.status}
                    </span>
                  </div>
                  <p className="text-sm font-bold mt-0.5">{po.supplierName}</p>
                </div>
                <div className="text-right font-mono text-xs text-slate-300">
                  <div>
                    {d.common.taxIdLabel}: {po.supplierVoen}
                  </div>
                  <div>
                    {d.erpDb.currencyLabel}: {po.currency}
                  </div>
                </div>
              </div>

              <div className="p-4 overflow-x-auto">
                <table className="w-full min-w-[420px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[0.6875rem] text-slate-500 font-semibold">
                      <th className="pb-2">SKU</th>
                      <th className="pb-2">{d.erpDb.colItem}</th>
                      <th className="pb-2 text-right">{d.erpDb.order}</th>
                      <th className="pb-2 text-right">
                        {d.erpDb.colContractPrice}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {po.contractedItems.map((item) => (
                      <tr key={item.skuCode}>
                        <td className="py-2.5 font-mono font-bold text-blue-700">
                          {item.skuCode}
                        </td>
                        <td className="py-2.5 font-semibold text-slate-900">
                          {item.erpName}
                        </td>
                        <td className="py-2.5 text-right font-mono text-slate-700">
                          {item.orderedQty.toLocaleString(NUMBER_LOCALE)} {item.unit}
                        </td>
                        <td className="py-2.5 text-right font-mono font-semibold text-emerald-700">
                          {item.contractedUnitPrice.toFixed(2)} {po.currency}/
                          {item.unit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === "grns" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {WAREHOUSE_GRNS.map((grn) => (
            <div
              key={grn.grnNumber}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
            >
              <div className="bg-slate-800 text-white px-5 py-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-semibold text-emerald-300">
                      {grn.grnNumber}
                    </span>
                    <span className="text-xs font-mono bg-white/10 px-2 py-0.5 rounded">
                      {d.erpDb.basedOn}: {grn.poNumber}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    {d.erpDb.approvedBy} <strong>{grn.warehouseManager}</strong>
                  </p>
                </div>
                <div className="text-right text-xs font-mono text-slate-300">
                  {grn.receivedDate}
                </div>
              </div>

              <div className="p-4 space-y-2.5">
                {grn.items.map((item) => {
                  const hasShortage = item.receivedQty < item.orderedQty;
                  return (
                    <div
                      key={item.skuCode}
                      className={`rounded-xl border p-3 text-xs ${
                        hasShortage
                          ? "bg-rose-50 border-rose-300"
                          : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                        <span className="font-bold text-slate-900">
                          <span className="font-mono text-blue-700 mr-1.5">
                            {item.skuCode}
                          </span>
                          {item.erpName}
                        </span>
                        <span className="font-mono font-semibold">
                          {d.erpDb.received}:{" "}
                          <strong
                            className={
                              hasShortage
                                ? "text-rose-700"
                                : "text-emerald-700"
                            }
                          >
                            {item.receivedQty.toLocaleString(NUMBER_LOCALE)}{" "}
                            {item.unit}
                          </strong>{" "}
                          <span className="text-slate-400">
                            / {item.orderedQty.toLocaleString(NUMBER_LOCALE)}
                          </span>
                        </span>
                      </div>
                      <div
                        className={`mt-1 flex items-center gap-1.5 text-[11px] ${
                          hasShortage
                            ? "text-rose-800 font-bold"
                            : "text-slate-500"
                        }`}
                      >
                        {hasShortage && (
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        )}
                        {item.inspectionNote}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === "skus" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-[0.6875rem] font-semibold text-slate-600">
                  <th className="py-3.5 px-4">{d.erpDb.colSku}</th>
                  <th className="py-3.5 px-4">{d.erpDb.colErpName}</th>
                  <th className="py-3.5 px-4">{d.erpDb.colBaseUnit}</th>
                  <th className="py-3.5 px-4">{d.erpDb.colGl}</th>
                  <th className="py-3.5 px-4">{d.erpDb.colConversions}</th>
                  <th className="py-3.5 px-4">{d.erpDb.colAliases}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {filteredSkus.map((sku) => (
                  <tr key={sku.skuCode} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4 font-mono font-semibold text-blue-700">
                      {sku.skuCode}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {sku.erpName}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-700">
                      {sku.baseUnit}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-700">
                      {sku.glAccount}
                    </td>
                    <td className="py-3.5 px-4">
                      {sku.conversionRules.length > 0 ? (
                        sku.conversionRules.map((r) => (
                          <span
                            key={r.ruleLabel}
                            className="inline-block mr-1.5 mb-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-semibold text-[11px]"
                          >
                            {r.ruleLabel}
                          </span>
                        ))
                      ) : (
                        <span className="text-slate-400">
                          {d.erpDb.standardConversion}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 max-w-xs truncate">
                      {sku.aliases.join(" • ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === "history" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-[0.6875rem] font-semibold text-slate-600">
                  <th className="py-3.5 px-4">{d.erpDb.colInvoiceNo}</th>
                  <th className="py-3.5 px-4">{d.common.supplier}</th>
                  <th className="py-3.5 px-4">{d.common.taxIdLabel}</th>
                  <th className="py-3.5 px-4">{d.erpDb.colBasePo}</th>
                  <th className="py-3.5 px-4">{d.erpDb.colPaidDate}</th>
                  <th className="py-3.5 px-4">{d.erpDb.colErpDoc}</th>
                  <th className="py-3.5 px-4 text-right">
                    {d.erpDb.colPaidAmount}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {HISTORICAL_INVOICES.map((h) => (
                  <tr key={h.invoiceNumber} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-900">
                      {h.invoiceNumber}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-800">
                      {h.supplierName}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {h.supplierVoen}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {h.poNumber}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-emerald-700 font-bold">
                      {h.paidDate}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-blue-700 font-semibold">
                      {h.erpDocNumber}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900">
                      {h.totalAmountAzn.toLocaleString(NUMBER_LOCALE, {
                        minimumFractionDigits: 2,
                      })}{" "}
                      AZN
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
