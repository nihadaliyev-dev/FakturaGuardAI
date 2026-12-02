"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Zap,
  Building2,
  Wifi,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";
import Sidebar, { useNavItems } from "@/components/Sidebar";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import UploadZone from "@/components/UploadZone";
import AgentReasoningTrace from "@/components/AgentReasoningTrace";
import SplitScreenReviewer from "@/components/SplitScreenReviewer";
import DisputeModal from "@/components/DisputeModal";
import ErpExportModal from "@/components/ErpExportModal";
import CfoDashboard, { BASELINE_HISTORY } from "@/components/CfoDashboard";
import OcrComparison from "@/components/OcrComparison";
import DocumentComposer from "@/components/DocumentComposer";
import ErpDatabaseViewer from "@/components/ErpDatabaseViewer";
import type { SampleScenarioId } from "@/data/sampleInvoices";
import {
  runDeterministicAudit,
  summarizeLeakageByCategory,
} from "@/lib/auditEngine";
import type {
  AppTab,
  AuditResult,
  ExtractedInvoice,
  ProcessedHistoryEntry,
  ProcessingMode,
} from "@/types/invoice";
import { useI18n } from "@/lib/i18n/I18nProvider";

/**
 * Held structurally rather than as a formatted sentence, so switching language
 * re-renders the warning in the new language instead of leaving the viewer with
 * a stale Azerbaijani string under an English UI.
 */
type SubstitutionNotice = {
  kind: "liveFailed" | "demoCache";
  invoiceNumber: string;
};

interface ApiStatus {
  configured: boolean;
  hasGemini: boolean;
  hasOpenAi: boolean;
  activeProvider: string;
  modelName: string;
}

export default function HomePage() {
  const { d, t, intlTag } = useI18n();
  const navItems = useNavItems();
  const [activeTab, setActiveTab] = useState<AppTab>("audit");
  const [mode, setMode] = useState<ProcessingMode>("demo");
  const [apiStatus, setApiStatus] = useState<ApiStatus>({
    configured: false,
    hasGemini: false,
    hasOpenAi: false,
    activeProvider: "demo-fallback",
    modelName: "",
  });

  // Audit Workspace State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [auditResult, setAuditResult] = useState<AuditResult | null>(null);
  const [originalInvoice, setOriginalInvoice] =
    useState<ExtractedInvoice | null>(null);
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(
    null
  );
  const [uploadedMimeType, setUploadedMimeType] = useState<string | null>(null);
  // Set when the returned audit does NOT describe the file the user uploaded —
  // either the API route's catch-all fired, or the demo cache substituted a
  // sample. Presenting substituted data as a real extraction would be a lie.
  const [substitutionNotice, setSubstitutionNotice] =
    useState<SubstitutionNotice | null>(null);

  // Modals
  const [isDisputeOpen, setIsDisputeOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  // Session History for CFO Dashboard & Sidebar Live Shield
  const [sessionHistory, setSessionHistory] = useState<ProcessedHistoryEntry[]>(
    []
  );

  const stepTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    fetch("/api/status")
      .then((res) => res.json())
      .then((data: ApiStatus) => {
        setApiStatus(data);
        if (data.configured) {
          setMode("live");
        }
      })
      .catch(() => {
        // Keep demo fallback
      });

    return () => {
      if (stepTimerRef.current) clearInterval(stepTimerRef.current);
    };
  }, []);

  const recordToSessionHistory = (result: AuditResult) => {
    const entry: ProcessedHistoryEntry = {
      id: result.auditId,
      invoiceNumber: result.invoice.invoiceNumber,
      supplierName: result.invoice.supplierName,
      poNumber: result.invoice.poNumber,
      processedAt: new Date().toLocaleTimeString(intlTag, {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
      grandTotalAzn: result.mathSummary.calculatedGrandTotalAzn,
      leakageBlockedAzn: result.totalLeakageBlockedAzn,
      leakageBreakdown: summarizeLeakageByCategory(result),
      status: result.status,
      lineCount: result.auditedLines.length,
    };

    setSessionHistory((prev) => {
      // Update existing entry if same invoiceNumber re-audited, or prepend new
      const filtered = prev.filter(
        (item) => item.invoiceNumber !== entry.invoiceNumber
      );
      return [entry, ...filtered];
    });
  };

  const executeInvoiceAudit = async (payload: {
    sampleId?: SampleScenarioId;
    fileBase64?: string;
    mimeType?: string;
    fileName?: string;
    previewUrl?: string | null;
  }) => {
    if (stepTimerRef.current) clearInterval(stepTimerRef.current);

    setIsAnalyzing(true);
    setActiveStepIndex(0);
    setAuditResult(null);
    setUploadedPreviewUrl(payload.previewUrl ?? null);
    setUploadedMimeType(payload.mimeType ?? null);

    // Start staged 5-step reasoning animation (~1.8s total) so judges see every AI & deterministic stage
    const startTime = Date.now();
    stepTimerRef.current = setInterval(() => {
      setActiveStepIndex((prev) => (prev < 4 ? prev + 1 : prev));
    }, 360);

    try {
      const response = await fetch("/api/analyze-invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          sampleId: payload.sampleId,
          fileBase64: payload.fileBase64,
          mimeType: payload.mimeType,
          fileName: payload.fileName,
        }),
      });

      const data = await response.json();
      const elapsed = Date.now() - startTime;
      const minStageDuration = 1850;
      if (elapsed < minStageDuration) {
        await new Promise((r) => setTimeout(r, minStageDuration - elapsed));
      }

      if (stepTimerRef.current) clearInterval(stepTimerRef.current);
      setActiveStepIndex(5);

      if (data.ok && data.auditResult) {
        const result: AuditResult = data.auditResult;

        const wasUpload = Boolean(payload.fileBase64);
        const usedDemoCache = (result.invoice.extractionEngine || "").startsWith(
          "Demo"
        );
        if (wasUpload && (data.fallbackUsed || usedDemoCache)) {
          setSubstitutionNotice({
            kind: data.fallbackUsed ? "liveFailed" : "demoCache",
            invoiceNumber: result.invoice.invoiceNumber,
          });
        } else {
          setSubstitutionNotice(null);
        }

        setAuditResult(result);
        setOriginalInvoice(structuredClone(result.invoice));
        recordToSessionHistory(result);
      }
    } catch (err) {
      console.error("Audit execution error:", err);
      if (stepTimerRef.current) clearInterval(stepTimerRef.current);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSelectSample = (sampleId: SampleScenarioId) => {
    executeInvoiceAudit({ sampleId, previewUrl: null });
  };

  const handleUploadFile = (file: File, base64: string, previewUrl: string) => {
    executeInvoiceAudit({
      fileBase64: base64,
      mimeType: file.type || "image/png",
      fileName: file.name,
      previewUrl,
    });
  };

  const handleInlineInvoiceUpdate = (updatedInvoice: ExtractedInvoice) => {
    const recalculated = runDeterministicAudit(updatedInvoice);
    setAuditResult(recalculated);
    recordToSessionHistory(recalculated);
  };

  const handleResetInvoice = () => {
    if (!originalInvoice) return;
    const resetAudit = runDeterministicAudit(structuredClone(originalInvoice));
    setAuditResult(resetAudit);
    recordToSessionHistory(resetAudit);
  };

  const handleClearAudit = () => {
    setAuditResult(null);
    setOriginalInvoice(null);
    setUploadedPreviewUrl(null);
    setUploadedMimeType(null);
    setSubstitutionNotice(null);
  };

  // Counted from the same rows the CFO panel lists, so the chassis readout and
  // the dashboard can never disagree. The old `14820 + ...` / `142 + ...`
  // constants had no basis in anything the engine produced.
  const allAuditedRows = [...sessionHistory, ...BASELINE_HISTORY];
  const blockedLeakageTotalAzn = allAuditedRows.reduce(
    (sum, item) => sum + item.leakageBlockedAzn,
    0
  );
  const auditedCount = allAuditedRows.length;

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        blockedLeakageTotalAzn={blockedLeakageTotalAzn}
        auditedCount={auditedCount}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Instrument bar: the chassis continues across the top, so the
            workspace below reads as the lit surface being inspected. The bar
            and the narrow-screen module strip stick together as one housing. */}
        <div className="sticky top-0 z-30">
          <header className="bg-navy-900 chassis-grid border-b border-black/40 px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex items-center gap-3 min-w-0">
            <Building2 className="w-4 h-4 text-slate-500 shrink-0" />
            <div className="min-w-0">
              <h1 className="text-[0.875rem] font-medium text-white truncate">
                AzərSənaye İstehsalat MMC
              </h1>
              <p className="font-mono text-[0.625rem] text-slate-500 mt-0.5 truncate">
                {d.header.companySystems}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Which engine reads the document */}
            <LanguageSwitcher />

            <div
              role="group"
              aria-label={d.header.modeGroup}
              className="flex items-center gap-0.5 p-0.5 rounded bg-black/30 border border-white/[0.07]"
            >
              <button
                type="button"
                onClick={() => setMode("live")}
                aria-pressed={mode === "live"}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-[0.75rem] font-medium transition-colors ${
                  mode === "live"
                    ? "bg-blue-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {d.header.liveAi}
              </button>
              <button
                type="button"
                onClick={() => setMode("demo")}
                aria-pressed={mode === "demo"}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-[0.75rem] font-medium transition-colors ${
                  mode === "demo"
                    ? "bg-emerald-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                {d.header.demo}
              </button>
            </div>

            {/* Status lamp: what will actually read the next document */}
            <div className="flex items-center gap-2 font-mono text-[0.6875rem] text-slate-400">
              {mode === "live" && apiStatus.configured ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_6px_rgba(46,153,173,0.9)]" />
                  <Wifi className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-slate-300">
                    {apiStatus.modelName || d.header.demoEngineName}
                  </span>
                </>
              ) : mode === "live" && !apiStatus.configured ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(220,140,28,0.9)]" />
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-amber-200">{d.header.noApiKey}</span>
                </>
              ) : (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(58,154,105,0.9)]" />
                  <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-slate-300">{d.header.demoEngine}</span>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Below lg the chassis rail does not fit, so the modules move into a
            scrollable strip that stays part of the same housing. */}
          <nav
            aria-label={d.nav.modules}
            className="lg:hidden bg-navy-900 border-b border-black/40 overflow-x-auto"
          >
          <div className="flex items-stretch min-w-max">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative flex items-center gap-2 px-4 py-3 text-[0.8125rem] font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? "text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                  <span
                    className={`absolute left-3 right-3 bottom-0 h-[2px] rounded-full ${
                      isActive ? "bg-blue-400" : "bg-transparent"
                    }`}
                  />
                </button>
              );
            })}
          </div>
          </nav>
        </div>

        {/* Main Content Workspace */}
        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7 max-w-[1600px] w-full mx-auto space-y-5">
          {activeTab === "audit" && (
            <>
              {(isAnalyzing || auditResult) && (
                <AgentReasoningTrace
                  steps={auditResult?.reasoningSteps ?? []}
                  activeStepIndex={activeStepIndex}
                  isRunning={isAnalyzing}
                />
              )}

              {!isAnalyzing && !auditResult && (
                <UploadZone
                  onSelectSample={handleSelectSample}
                  onUploadFile={handleUploadFile}
                  isAnalyzing={isAnalyzing}
                />
              )}

              {!isAnalyzing && auditResult && substitutionNotice && (
                <div className="rounded-xl border-2 border-amber-400 bg-amber-50 px-5 py-4 flex items-start gap-3.5">
                  <ShieldAlert className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-semibold text-amber-950">
                      {d.substitution.title}
                    </h4>
                    <p className="text-xs text-amber-900 mt-1 leading-relaxed">
                      {t(
                        substitutionNotice.kind === "liveFailed"
                          ? d.substitution.liveFailed
                          : d.substitution.demoCache,
                        { invoice: substitutionNotice.invoiceNumber }
                      )}
                    </p>
                  </div>
                </div>
              )}

              {!isAnalyzing && auditResult && originalInvoice && (
                <SplitScreenReviewer
                  auditResult={auditResult}
                  originalInvoice={originalInvoice}
                  uploadedPreviewUrl={uploadedPreviewUrl}
                  uploadedMimeType={uploadedMimeType}
                  onUpdateInvoice={handleInlineInvoiceUpdate}
                  onResetInvoice={handleResetInvoice}
                  onOpenDispute={() => setIsDisputeOpen(true)}
                  onOpenExport={() => setIsExportOpen(true)}
                  onNewUpload={handleClearAudit}
                />
              )}
            </>
          )}

          {activeTab === "analytics" && (
            <CfoDashboard
              sessionHistory={sessionHistory}
              onJumpToAudit={() => setActiveTab("audit")}
            />
          )}

          {activeTab === "compose" && <DocumentComposer />}

          {activeTab === "proof" && <OcrComparison />}

          {activeTab === "erp" && <ErpDatabaseViewer />}
        </main>
      </div>

      {/* Modals */}
      {auditResult && (
        <>
          <DisputeModal
            isOpen={isDisputeOpen}
            onClose={() => setIsDisputeOpen(false)}
            auditResult={auditResult}
          />
          <ErpExportModal
            isOpen={isExportOpen}
            onClose={() => setIsExportOpen(false)}
            auditResult={auditResult}
          />
        </>
      )}
    </div>
  );
}
