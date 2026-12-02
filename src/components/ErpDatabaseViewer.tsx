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

type DbSubTab = "pos" | "grns" | "skus" | "history";

export default function ErpDatabaseViewer() {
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
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 px-6 py-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Zavod Daxili ERP Məlumat Bazası (Açıq Şəffaflıq Rejimi)
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            3-Tərəfli Üzləşdirmənin istinad etdiyi aktiv Satınalma Sifarişləri
            (PO), Anbar Qəbul Aktları (GRN) və 16 sənaye SKU kataloqu
          </p>
        </div>

        {/* CBAR Rates Pill */}
        <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs">
          <Landmark className="w-4 h-4 text-blue-600 shrink-0" />
          <span className="font-bold text-slate-700">AMB Məzənnə:</span>
          <span className="font-mono font-bold text-slate-900">
            USD {CBAR_RATES.USD.toFixed(4)}
          </span>
          <span className="text-slate-300">|</span>
          <span className="font-mono font-bold text-slate-900">
            EUR {CBAR_RATES.EUR.toFixed(4)}
          </span>
          <span className="text-slate-300">|</span>
          <span className="font-mono font-bold text-slate-900">
            TRY {CBAR_RATES.TRY.toFixed(4)}
          </span>
        </div>
      </div>

      {/* Sub-navigation & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm">
          <button
            type="button"
            onClick={() => setSubTab("pos")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-extrabold transition ${
              subTab === "pos"
                ? "bg-navy-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            Satınalma Sifarişləri (PO) ({PURCHASE_ORDERS.length})
          </button>

          <button
            type="button"
            onClick={() => setSubTab("grns")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-extrabold transition ${
              subTab === "grns"
                ? "bg-navy-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <PackageCheck className="w-4 h-4" />
            Anbar Qəbul Aktları (GRN) ({WAREHOUSE_GRNS.length})
          </button>

          <button
            type="button"
            onClick={() => setSubTab("skus")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-extrabold transition ${
              subTab === "skus"
                ? "bg-navy-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Tags className="w-4 h-4" />
            SKU Kataloqu & Vahid Çevrilmə ({ERP_SKUS.length})
          </button>

          <button
            type="button"
            onClick={() => setSubTab("history")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-extrabold transition ${
              subTab === "history"
                ? "bg-navy-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <History className="w-4 h-4" />
            Ödənilmiş Fakturalar (Dublikat Bazası)
          </button>
        </div>

        {subTab === "skus" && (
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="SKU kodu, AZ/RU/EN ad axtar..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none w-72"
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
              <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-extrabold text-blue-300">
                      {po.poNumber}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                      {po.status}
                    </span>
                  </div>
                  <p className="text-sm font-bold mt-0.5">{po.supplierName}</p>
                </div>
                <div className="text-right font-mono text-xs text-slate-300">
                  <div>VÖEN: {po.supplierVoen}</div>
                  <div>Valyuta: {po.currency}</div>
                </div>
              </div>

              <div className="p-4">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500 font-extrabold">
                      <th className="pb-2">SKU</th>
                      <th className="pb-2">Nomenklatura</th>
                      <th className="pb-2 text-right">Sifariş</th>
                      <th className="pb-2 text-right">Müqavilə Qiyməti</th>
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
                          {item.orderedQty.toLocaleString("en-US")} {item.unit}
                        </td>
                        <td className="py-2.5 text-right font-mono font-extrabold text-emerald-700">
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
              <div className="bg-slate-800 text-white px-5 py-4 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-extrabold text-emerald-300">
                      {grn.grnNumber}
                    </span>
                    <span className="text-xs font-mono bg-white/10 px-2 py-0.5 rounded">
                      Əsas: {grn.poNumber}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    Təsdiqlədi: <strong>{grn.warehouseManager}</strong>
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
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">
                          <span className="font-mono text-blue-700 mr-1.5">
                            {item.skuCode}
                          </span>
                          {item.erpName}
                        </span>
                        <span className="font-mono font-extrabold">
                          Qəbul:{" "}
                          <strong
                            className={
                              hasShortage
                                ? "text-rose-700"
                                : "text-emerald-700"
                            }
                          >
                            {item.receivedQty.toLocaleString("en-US")}{" "}
                            {item.unit}
                          </strong>{" "}
                          <span className="text-slate-400">
                            / {item.orderedQty.toLocaleString("en-US")}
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
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                  <th className="py-3.5 px-4">SKU Kodu</th>
                  <th className="py-3.5 px-4">ERP Nomenklatura Adı</th>
                  <th className="py-3.5 px-4">Baza Vahidi</th>
                  <th className="py-3.5 px-4">Mühasibat Hesabı</th>
                  <th className="py-3.5 px-4">Çevrilmə Qaydaları</th>
                  <th className="py-3.5 px-4">Çoxdilli Sinonimlər (AZ/RU/EN)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {filteredSkus.map((sku) => (
                  <tr key={sku.skuCode} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4 font-mono font-extrabold text-blue-700">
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
                        <span className="text-slate-400">1:1 Standart</span>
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
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                  <th className="py-3.5 px-4">Faktura №</th>
                  <th className="py-3.5 px-4">Təchizatçı</th>
                  <th className="py-3.5 px-4">VÖEN</th>
                  <th className="py-3.5 px-4">Əsas PO</th>
                  <th className="py-3.5 px-4">Ödəniş Tarixi</th>
                  <th className="py-3.5 px-4">1C Sənəd №</th>
                  <th className="py-3.5 px-4 text-right">Ödənilmiş Məbləğ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {HISTORICAL_INVOICES.map((h) => (
                  <tr key={h.invoiceNumber} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4 font-mono font-extrabold text-slate-900">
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
                    <td className="py-3.5 px-4 text-right font-mono font-extrabold text-slate-900">
                      {h.totalAmountAzn.toLocaleString("en-US", {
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
