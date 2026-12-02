"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ScrollText,
  X,
  Download,
  Code2,
  Send,
  CheckCircle2,
  AlertTriangle,
  FlaskConical,
  Plug,
  FileSpreadsheet,
  FileCode,
  Copy,
  Check,
  Loader2,
} from "lucide-react";
import { AUDIT_ENGINE_VERSION,
  generate1CXml,
  generateExcelCsv,
  generateSapOdooPayload,
} from "@/lib/erpExporters";
import type { AuditResult } from "@/types/invoice";

interface ErpExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  auditResult: AuditResult;
}

/** Shape returned by /api/export-erp. `mode` is the honesty switch: "live" means
 *  an actual OData call reached a 1C base, "simulated" means no base is wired up
 *  and the UI must say so rather than printing a fabricated 200 OK. */
interface PushResponse {
  ok: boolean;
  mode?: "live" | "simulated" | "blocked";
  stage?: string;
  httpStatus?: number | null;
  erpDocumentId?: string | null;
  oneCTarget?: string | null;
  message?: string;
  steps?: string[];
  error?: string;
}

interface OneCStatus {
  oneCConfigured: boolean;
  oneCTarget: string | null;
}

export default function ErpExportModal({
  isOpen,
  onClose,
  auditResult,
}: ErpExportModalProps) {
  const [activeTab, setActiveTab] = useState<"files" | "api">("files");
  const [pushing, setPushing] = useState(false);
  const [pushResult, setPushResult] = useState<PushResponse | null>(null);
  const [oneC, setOneC] = useState<OneCStatus | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);

  const xmlContent = useMemo(() => generate1CXml(auditResult), [auditResult]);
  const csvContent = useMemo(() => generateExcelCsv(auditResult), [auditResult]);
  const sapPayload = useMemo(
    () => generateSapOdooPayload(auditResult),
    [auditResult]
  );
  const jsonString = useMemo(
    () => JSON.stringify(sapPayload, null, 2),
    [sapPayload]
  );

  // Ask the server whether a real 1C base is configured, so the push button can
  // say up front what it is about to do.
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    fetch("/api/status")
      .then((r) => r.json())
      .then((d: OneCStatus) => {
        if (!cancelled) setOneC(d);
      })
      .catch(() => {
        /* badge simply stays unknown */
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // A dialog must be dismissable from the keyboard, and the page behind it must
  // not scroll while it is open.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const triggerDownload = (
    content: string,
    filename: string,
    mimeType: string
  ) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePushToOneC = async () => {
    setPushing(true);
    setPushResult(null);
    try {
      const res = await fetch("/api/export-erp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          auditResult,
          targetSystem: "1C:Mühasibatlıq 8.3 (CommerceML 2.08 / OData)",
        }),
      });
      setPushResult((await res.json()) as PushResponse);
    } catch {
      setPushResult({
        ok: false,
        message: "Şəbəkə xətası — /api/export-erp cavab vermədi.",
      });
    } finally {
      setPushing(false);
    }
  };

  const handleCopyJson = async () => {
    await navigator.clipboard.writeText(jsonString);
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-navy-950/75 backdrop-blur-sm flex items-center justify-center p-4 animate-slide-panel"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-navy-900 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold tracking-tight">
              Universal ERP İnteqrasiya və Eksport Mərkəzi
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              1C CommerceML 2.08 (XML), Excel / Logo Tiger (UTF-8 CSV) və 1C
              OData göndərişi
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-navigation */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("files")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
              activeTab === "files"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            <Download className="w-4 h-4" />
            Birbaşa Fayl Endirmə (1C XML & Excel CSV)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("api")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
              activeTab === "api"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            <Code2 className="w-4 h-4" />
            1C OData göndərişi & JSON yükü
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* Every exported document carries the ruleset that produced it, so a
              posting can be traced back a year later without rerunning anything. */}
          <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-3">
            <ScrollText className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <p className="text-[0.75rem] text-indigo-950 leading-relaxed">
              Hər üç formatın içində tam{" "}
              <strong className="font-semibold">audit jurnalı</strong> var: icra
              edilmiş bütün qaydalar, hər sətrin SKU uyğunluq balı və mühərrik
              versiyası{" "}
              <span className="font-mono text-[0.6875rem]">
                ({AUDIT_ENGINE_VERSION})
              </span>
              . Bir il sonra sənədi açan auditor ödənişin niyə təsdiqləndiyini
              və ya bloklandığını heç nəyi yenidən işə salmadan görür.
            </p>
          </div>

          {activeTab === "files" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* 1C XML Card */}
              <div className="rounded-2xl border-2 border-amber-200 bg-amber-50/40 p-5 flex flex-col justify-between">
                <div>
                  <div className="w-11 h-11 rounded-xl bg-amber-500 text-white flex items-center justify-center mb-3 shadow-sm">
                    <FileCode className="w-6 h-6" />
                  </div>
                  <span className="text-[0.6875rem] font-semibold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full">
                    Azərbaycanda #1 ERP Standartı
                  </span>
                  <h4 className="text-base font-semibold text-slate-900 mt-2">
                    1C:Mühasibatlıq 8.3 — CommerceML 2.08
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Standartın öz element adları ilə:{" "}
                    <span className="font-mono text-[0.6875rem]">
                      КоммерческаяИнформация → Документ → Товары
                    </span>
                    , ÖKEI vahid kodları (796/166/112/006), VÖEN{" "}
                    <span className="font-mono text-[0.6875rem]">ИНН</span>{" "}
                    sahəsində. Audit jurnalı{" "}
                    <span className="font-mono text-[0.6875rem]">
                      ЗначенияРеквизитов
                    </span>{" "}
                    daxilində — 1C sənədin &ldquo;Əlavə rekvizitlər&rdquo;
                    bölməsində göstərir.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    triggerDownload(
                      xmlContent,
                      `1C_Import_${auditResult.invoice.invoiceNumber}.xml`,
                      "application/xml;charset=utf-8"
                    )
                  }
                  className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold shadow transition"
                >
                  <Download className="w-4 h-4" />
                  1C XML Faylını Endir (.xml)
                </button>
              </div>

              {/* Excel / Logo Tiger CSV Card */}
              <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 p-5 flex flex-col justify-between">
                <div>
                  <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center mb-3 shadow-sm">
                    <FileSpreadsheet className="w-6 h-6" />
                  </div>
                  <span className="text-[0.6875rem] font-semibold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                    UTF-8 BOM • Azərbaycan Şrift Dəstəyi
                  </span>
                  <h4 className="text-base font-semibold text-slate-900 mt-2">
                    Excel & Logo Tiger ERP (CSV)
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Microsoft Excel-də &ldquo;ə, ı, ö, ü, ç, ş, ğ&rdquo; hərfləri
                    pozulmadan açılan, bütün 3-tərəfli audit statuslarını əks
                    etdirən cədvəl.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    triggerDownload(
                      csvContent,
                      `FakturaGuard_${auditResult.invoice.invoiceNumber}.csv`,
                      "text/csv;charset=utf-8"
                    )
                  }
                  className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow transition"
                >
                  <Download className="w-4 h-4" />
                  Excel / CSV Faylını Endir (.csv)
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* What this button will actually do, stated before it is pressed.
                  Once a result is in, it says the same thing with more detail —
                  two near-identical panels would just be noise. */}
              <div
                hidden={pushResult !== null}
                className={`rounded-xl border-2 px-4 py-3 flex items-start gap-3 ${
                  oneC?.oneCConfigured
                    ? "border-emerald-300 bg-emerald-50/60"
                    : "border-amber-300 bg-amber-50/60"
                }`}
              >
                {oneC?.oneCConfigured ? (
                  <Plug className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <FlaskConical className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div
                    className={`text-[0.8125rem] font-semibold ${
                      oneC?.oneCConfigured
                        ? "text-emerald-900"
                        : "text-amber-900"
                    }`}
                  >
                    {oneC?.oneCConfigured
                      ? "Canlı 1C bazası qoşulub"
                      : "Simulyasiya rejimi — canlı 1C bazası qoşulmayıb"}
                  </div>
                  <p
                    className={`text-[0.75rem] mt-1 leading-relaxed ${
                      oneC?.oneCConfigured
                        ? "text-emerald-800"
                        : "text-amber-800"
                    }`}
                  >
                    {oneC?.oneCConfigured ? (
                      <>
                        Hədəf:{" "}
                        <span className="font-mono text-[0.6875rem]">
                          {oneC.oneCTarget}
                        </span>
                        . Sənəd{" "}
                        <span className="font-mono text-[0.6875rem]">
                          Document_ПоступлениеТоваровУслуг
                        </span>{" "}
                        kimi, <strong>keçirilməmiş</strong> (Posted=false)
                        yaradılır — son sözü mühasib deyir.
                      </>
                    ) : (
                      <>
                        <span className="font-mono text-[0.6875rem]">
                          ONEC_ODATA_URL
                        </span>
                        ,{" "}
                        <span className="font-mono text-[0.6875rem]">
                          ONEC_USERNAME
                        </span>
                        ,{" "}
                        <span className="font-mono text-[0.6875rem]">
                          ONEC_PASSWORD
                        </span>{" "}
                        təyin edildikdə bu düymə həqiqi OData sorğusu göndərir.
                        İndi isə yalnız CommerceML faylı hazırlanır — uydurma
                        &ldquo;200 OK&rdquo; göstərilmir.
                      </>
                    )}
                  </p>
                </div>
              </div>

              {pushResult && (
                <div
                  className={`rounded-xl border-2 p-4 flex items-start gap-3 ${
                    !pushResult.ok
                      ? "border-rose-300 bg-rose-50 text-rose-950"
                      : pushResult.mode === "live"
                        ? "border-emerald-400 bg-emerald-50 text-emerald-950"
                        : "border-amber-300 bg-amber-50 text-amber-950"
                  }`}
                >
                  {!pushResult.ok ? (
                    <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  ) : pushResult.mode === "live" ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <FlaskConical className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[0.8125rem] font-semibold">
                      {pushResult.message ??
                        pushResult.error ??
                        "Cavab alınmadı."}
                    </div>
                    {pushResult.steps && pushResult.steps.length > 0 && (
                      <ul className="mt-2 space-y-1 font-mono text-[0.6875rem] opacity-90">
                        {pushResult.steps.map((s, i) => (
                          <li key={i} className="break-words">
                            {i + 1}. {s}
                          </li>
                        ))}
                      </ul>
                    )}
                    {pushResult.mode === "live" && pushResult.ok && (
                      <div className="text-[0.6875rem] font-mono mt-2 opacity-90">
                        Müxabirləşmə: Debet 205/206/207, Debet 241 (ƏDV) → Kredit
                        531.01 · Audit jurnalı ЗначенияРеквизитов-da saxlanıldı.
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="text-[0.75rem] font-medium text-slate-500">
                  SAP S/4HANA & Odoo üçün eyni auditin JSON yükü
                </span>
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 transition"
                >
                  {copiedJson ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Kopyalandı
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      JSON Kopyala
                    </>
                  )}
                </button>
              </div>

              <pre className="rounded-xl bg-slate-950 text-emerald-300 font-mono text-xs p-4 overflow-x-auto max-h-72 leading-relaxed border border-slate-800">
                {jsonString}
              </pre>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={pushing}
                  onClick={handlePushToOneC}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-lg shadow-blue-600/20 transition disabled:opacity-60"
                >
                  {pushing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  {oneC?.oneCConfigured
                    ? "1C bazasına göndər (OData)"
                    : "1C göndərişini yoxla (simulyasiya)"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
