"use client";

import React, { useRef, useState } from "react";
import {
  UploadCloud,
  FileCheck2,
  ShieldAlert,
  Download,
  Sparkles,
  ArrowRight,
  FileText,
  Languages,
  Calculator,
  Scale,
} from "lucide-react";
import {
  SAMPLE_SCENARIOS,
  buildSampleInvoiceSvg,
  type SampleScenario,
  type SampleScenarioId,
} from "@/data/sampleInvoices";

interface UploadZoneProps {
  onSelectSample: (sampleId: SampleScenarioId) => void;
  onUploadFile: (file: File, base64: string, previewUrl: string) => void;
  isAnalyzing: boolean;
}

export default function UploadZone({
  onSelectSample,
  onUploadFile,
  isAnalyzing,
}: UploadZoneProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const processSelectedFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : "";
      onUploadFile(file, base64, dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isAnalyzing) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const handleDownloadSampleSvg = (
    e: React.MouseEvent,
    scenario: SampleScenario
  ) => {
    e.stopPropagation();
    const svgContent = buildSampleInvoiceSvg(scenario.invoice);
    const blob = new Blob([svgContent], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${scenario.invoice.invoiceNumber}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Capability Strip */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-start gap-3 shadow-sm">
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">Multimodal Vision</p>
            <p className="text-xs text-slate-500 mt-0.5">
              PDF, e-Qaimə, əzik foto və skanların oxunması
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-start gap-3 shadow-sm">
          <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Languages className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">
              Semantik SKU & Vahid
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              AZ / RU / EN adların və kanistr/qutu vahidlərinin çevrilməsi
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-start gap-3 shadow-sm">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">
              Deterministik Riyazi Qalxan
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Sıfır LLM hallüsinasiyası — 18% ƏDV və cəmlərin dəqiq hesabı
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-start gap-3 shadow-sm">
          <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">
              3-Tərəfli Üzləşdirmə
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              PO müqaviləsi + Anbar Qəbul Aktı (GRN) + Dublikat bazası
            </p>
          </div>
        </div>
      </div>

      {/* Drag & Drop Hero Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => !isAnalyzing && fileInputRef.current?.click()}
        className={`relative rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer transition-all bg-white shadow-sm ${
          isDragging
            ? "border-blue-600 bg-blue-50/60 scale-[1.005]"
            : "border-slate-300 hover:border-blue-500 hover:bg-slate-50/70"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.webp,.svg"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) processSelectedFile(file);
          }}
        />

        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-lg shadow-blue-600/20 mb-4">
          <UploadCloud className="w-8 h-8" />
        </div>

        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Təchizatçı Hesab-Fakturasını Yükləyin və ya Sürüşdürüb Buraxın
        </h2>
        <p className="text-base text-slate-600 mt-2 max-w-2xl mx-auto">
          PDF, e-Qaimə, kommersiya invoysu və ya telefonla çəkilmiş anbar
          qaiməsi şəklini (<span className="font-semibold">PDF, PNG, JPG, SVG</span>)
          əlavə edin — AI Agent 3 saniyədə 3-tərəfli auditi tamamlayır.
        </p>

        <div className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-bold shadow hover:bg-navy-800 transition">
          <Sparkles className="w-4 h-4 text-blue-400" />
          Kompüterdən Sənəd Seçin
        </div>
      </div>

      {/* Quick-Launch Demo Scenarios */}
      <div>
        <div className="flex items-center justify-between mb-3.5">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 uppercase tracking-wider">
              Bir-Kliklə Hazır Sənaye Ssenariləri (Canlı Təqdimat Üçün)
            </h3>
            <p className="text-sm text-slate-500">
               Münsiflər heyəti üçün əvvəlcədən hazırlanmış real zavod fakturalarını dərhal sınaqdan keçirin
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {SAMPLE_SCENARIOS.map((scenario) => {
            const isGreen = scenario.expectedOutcome === "GREEN";
            return (
              <div
                key={scenario.id}
                onClick={() => !isAnalyzing && onSelectSample(scenario.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (!isAnalyzing) onSelectSample(scenario.id);
                  }
                }}
                className={`group rounded-2xl border-2 p-6 text-left transition-all cursor-pointer bg-white shadow-sm hover:shadow-md ${
                  isGreen
                    ? "border-emerald-200 hover:border-emerald-500"
                    : "border-rose-200 hover:border-rose-600 ring-1 ring-rose-500/10"
                }`}
              >
                <div className="flex items-center justify-between gap-3 mb-3">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold tracking-wide ${
                      isGreen
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                        : "bg-rose-100 text-rose-800 border border-rose-300"
                    }`}
                  >
                    {isGreen ? (
                      <FileCheck2 className="w-3.5 h-3.5" />
                    ) : (
                      <ShieldAlert className="w-3.5 h-3.5" />
                    )}
                    {scenario.badge}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => handleDownloadSampleSvg(e, scenario)}
                    title="Nümunə faktura faylını endirib yuxarıdakı sahəyə sürüşdürə bilərsiniz"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 hover:text-slate-900 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Faylı Endir (.svg)
                  </button>
                </div>

                <h4 className="text-lg font-extrabold text-slate-900 group-hover:text-blue-700 transition">
                  {scenario.buttonTitle}
                </h4>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  {scenario.buttonSubtitle}
                </p>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div className="text-xs font-mono text-slate-500">
                    Yekun:{" "}
                    <span className="font-bold text-slate-800">
                      {scenario.invoice.grandTotal.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}{" "}
                      {scenario.invoice.currency}
                    </span>{" "}
                    (ƏDV daxil)
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 text-sm font-extrabold ${
                      isGreen ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    Auditi Başlat
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Additional Quick Verification Pills (Yellow & Duplicate) */}
        <div className="mt-4 flex flex-wrap items-center gap-3 pt-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Əlavə Audit Yoxlamaları:
          </span>
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => onSelectSample("sample-yellow")}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-xs font-extrabold text-amber-950 transition"
          >
            SARI Sınaq: Naməlum SKU & İnsan Yoxlaması (INV-2026-0944)
          </button>
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => onSelectSample("sample-duplicate")}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-300 text-xs font-extrabold text-rose-900 transition"
          >
            DUBLİKAT Sınaq: Təkrar Ödəniş Qorunması (INV-2026-0833)
          </button>
        </div>
      </div>
    </div>
  );
}
