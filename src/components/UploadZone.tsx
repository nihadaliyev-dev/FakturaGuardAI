"use client";

import React, { useRef, useState } from "react";
import { Download, ArrowRight, FileUp } from "lucide-react";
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

/** What the machine does to a document, as four readings, not four feature cards. */
const SPEC_STRIP = [
  { k: "Oxunuş", v: "PDF, e-Qaimə, əyri skan, telefon şəkli" },
  { k: "Dillər", v: "Azərbaycan, rus, ingilis" },
  { k: "Riyaziyyat", v: "Saf TypeScript, LLM-siz" },
  { k: "Üzləşdirmə", v: "Sifariş + anbar aktı + ödəniş tarixçəsi" },
];

const OUTCOME_STYLES: Record<
  SampleScenario["expectedOutcome"],
  { lamp: string; text: string; edge: string }
> = {
  GREEN: {
    lamp: "bg-emerald-500 shadow-[0_0_8px_rgba(31,129,85,0.6)]",
    text: "text-emerald-700",
    edge: "group-hover:border-emerald-400",
  },
  YELLOW: {
    lamp: "bg-amber-400 shadow-[0_0_8px_rgba(220,140,28,0.6)]",
    text: "text-amber-700",
    edge: "group-hover:border-amber-400",
  },
  RED: {
    lamp: "bg-rose-500 shadow-[0_0_8px_rgba(184,58,32,0.6)]",
    text: "text-rose-700",
    edge: "group-hover:border-rose-400",
  },
};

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
    if (file) processSelectedFile(file);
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
    <div className="space-y-6">
      {/* The document bay. The hero is the thing the machine does: a supplier
          document is laid on the inspection surface and measured. */}
      <section className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-md">
        <div className="bg-navy-900 chassis-grid px-6 py-5">
          <h1 className="text-[1.375rem] sm:text-[1.625rem] font-semibold text-white tracking-[-0.015em] leading-tight max-w-3xl">
            Təchizatçı fakturasını qoyun — agent ödəniləcək məbləği özü hesablayıb
            qərar versin.
          </h1>
          <p className="text-[0.8125rem] text-slate-400 mt-2.5 max-w-2xl leading-relaxed">
            Sənəd oxunur, mallar zavodun kataloquna bağlanır, bütün məbləğlər
            sıfırdan yenidən hesablanır və nəticə sifariş, anbar aktı və ödəniş
            tarixçəsi ilə tutuşdurulur.
          </p>

          <dl className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-3 border-t border-white/[0.07] pt-4">
            {SPEC_STRIP.map((spec) => (
              <div key={spec.k}>
                <dt className="font-mono text-[0.625rem] text-slate-500">
                  {spec.k}
                </dt>
                <dd className="text-[0.75rem] text-slate-300 mt-1 leading-snug">
                  {spec.v}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => !isAnalyzing && fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (!isAnalyzing) fileInputRef.current?.click();
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Faktura faylı seçin və ya bura sürüşdürün"
          className={`relative p-6 sm:p-8 cursor-pointer transition-colors duration-200 ${
            isDragging ? "bg-blue-50" : "bg-white hover:bg-slate-50"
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

          {/* The bay itself is drawn as a ruled document, so the target looks
              like what belongs in it. */}
          <div
            className={`relative rounded-xl border-2 border-dashed px-6 py-10 transition-colors duration-200 ${
              isDragging ? "border-blue-500" : "border-slate-300"
            } ${isDragging ? "scan-rail" : ""}`}
          >
            <div
              aria-hidden
              className="absolute inset-x-10 inset-y-6 opacity-[0.35] pointer-events-none"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(to bottom, #D5DBD9 0, #D5DBD9 1px, transparent 1px, transparent 14px)",
              }}
            />

            <div className="relative flex flex-col items-center text-center">
              <FileUp
                className={`w-7 h-7 mb-3 transition-colors ${
                  isDragging ? "text-blue-600" : "text-slate-400"
                }`}
              />
              <p className="text-[0.9375rem] font-medium text-slate-900">
                {isDragging
                  ? "Buraxın — audit dərhal başlayır"
                  : "Faylı bura sürüşdürün və ya seçmək üçün klikləyin"}
              </p>
              <p className="font-mono text-[0.6875rem] text-slate-500 mt-2">
                PDF · PNG · JPG · WEBP · SVG
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Four prepared documents, one per verdict the machine can reach. */}
      <section>
        <div className="flex items-baseline justify-between gap-4 mb-3">
          <h2 className="text-[0.9375rem] font-semibold text-slate-900">
            Hazır sənədlər
          </h2>
          <p className="text-[0.75rem] text-slate-500">
            Hər biri fərqli bir qərara aparır
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {SAMPLE_SCENARIOS.map((scenario) => {
            const style = OUTCOME_STYLES[scenario.expectedOutcome];
            return (
              <article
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
                className={`group rounded-xl border border-slate-200 bg-white p-5 cursor-pointer transition-colors duration-150 ${style.edge}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${style.lamp}`}
                    />
                    <span
                      className={`text-[0.6875rem] font-medium ${style.text}`}
                    >
                      {scenario.badge}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => handleDownloadSampleSvg(e, scenario)}
                    title="Faylı endirib yuxarıdakı sahəyə sürüşdürə bilərsiniz"
                    className="inline-flex items-center gap-1.5 font-mono text-[0.625rem] text-slate-500 hover:text-slate-900 transition-colors shrink-0"
                  >
                    <Download className="w-3 h-3" />
                    .svg
                  </button>
                </div>

                <h3 className="text-[1.0625rem] font-semibold text-slate-900 mt-3 tracking-[-0.01em]">
                  {scenario.buttonTitle}
                </h3>
                <p className="text-[0.8125rem] text-slate-600 mt-1.5 leading-relaxed">
                  {scenario.buttonSubtitle}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="font-mono text-[0.75rem] text-slate-500">
                    {scenario.invoice.invoiceNumber} ·{" "}
                    <span className="text-slate-900 font-medium">
                      {scenario.invoice.grandTotal.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}{" "}
                      {scenario.invoice.currency}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-blue-700">
                    Auditi başlat
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
