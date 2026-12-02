"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  Trash2,
  Search,
  ShieldCheck,
  AlertTriangle,
  Info,
  Wand2,
  Database,
  FileCheck2,
  Lock,
} from "lucide-react";
import {
  autoResolveDescription,
  evaluateDraft,
  auditDraft,
  searchCatalog,
} from "@/lib/documentBuilder";
import type { DraftDocument, DraftLine, DraftGuard } from "@/lib/documentBuilder";
import { MOCK_CATALOG } from "@/lib/catalogSource";
import type { CatalogItem, CatalogPayload } from "@/lib/catalogSource";
import { PURCHASE_ORDERS } from "@/data/mockErpDb";
import type { AuditResult } from "@/types/invoice";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { NUMBER_LOCALE } from "@/lib/i18n";

let rowSeq = 0;
const nextRowId = () => `row-${++rowSeq}`;

function emptyLine(): DraftLine {
  return {
    id: nextRowId(),
    skuCode: null,
    description: "",
    rawQuantity: 0,
    rawUnit: "",
    unitPrice: 0,
  };
}

const money = (v: number) =>
  v.toLocaleString(NUMBER_LOCALE, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const SEVERITY_STYLE: Record<
  DraftGuard["severity"],
  { row: string; chip: string; icon: React.ComponentType<{ className?: string }> }
> = {
  BLOCK: {
    row: "border-rose-300 bg-rose-50 text-rose-900",
    chip: "bg-rose-600 text-white",
    icon: AlertTriangle,
  },
  WARN: {
    row: "border-amber-300 bg-amber-50 text-amber-900",
    chip: "bg-amber-500 text-white",
    icon: AlertTriangle,
  },
  INFO: {
    row: "border-indigo-200 bg-indigo-50/70 text-indigo-900",
    chip: "bg-indigo-500 text-white",
    icon: Info,
  },
};

export default function DocumentComposer() {
  const { d, t, e } = useI18n();
  const [catalog, setCatalog] = useState<CatalogItem[]>(MOCK_CATALOG);
  // null = nothing live was loaded, so the label follows the viewer's language.
  const [catalogLabel, setCatalogLabel] = useState<string | null>(null);
  const [catalogWarning, setCatalogWarning] = useState<string | null>(null);

  const [draft, setDraft] = useState<DraftDocument>(() => {
    const po = PURCHASE_ORDERS[0];
    return {
      documentNumber: "DOC-2026-0001",
      documentDate: new Date().toISOString().slice(0, 10),
      supplierName: po.supplierName,
      supplierVoen: po.supplierVoen,
      poNumber: po.poNumber,
      currency: po.currency,
      vatRate: 18,
      lines: [emptyLine()],
    };
  });

  const [auditVerdict, setAuditVerdict] = useState<AuditResult | null>(null);

  // The catalogue comes from whichever source is wired up. Falls back to the
  // demo ERP, and says so rather than implying a live read.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/catalog")
      .then((r) => r.json())
      .then((p: CatalogPayload) => {
        if (cancelled || !p.items?.length) return;
        setCatalog(p.items);
        setCatalogLabel(p.labelAz);
        setCatalogWarning(p.warningAz ?? null);
      })
      .catch(() => {
        /* demo catalogue already loaded */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const evaluation = useMemo(
    () => evaluateDraft(draft, catalog),
    [draft, catalog]
  );

  // Any edit invalidates a verdict computed from the previous draft.
  useEffect(() => {
    setAuditVerdict(null);
  }, [draft]);

  const activePo = PURCHASE_ORDERS.find((p) => p.poNumber === draft.poNumber);

  const patchLine = (id: string, patch: Partial<DraftLine>) =>
    setDraft((d) => ({
      ...d,
      lines: d.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));

  const selectSku = (id: string, item: CatalogItem) => {
    const poLine = activePo?.contractedItems.find(
      (i) => i.skuCode === item.skuCode
    );
    patchLine(id, {
      skuCode: item.skuCode,
      description: item.erpName,
      rawUnit: item.baseUnit,
      // Contract price first, catalogue list price second. The accountant does
      // not look a price up, and cannot mistype one they never typed.
      unitPrice: poLine?.contractedUnitPrice ?? item.standardPriceAzn,
    });
  };

  const applyFix = (lineId: string, guard: DraftGuard) => {
    if (!guard.fix) return;
    patchLine(lineId, { [guard.fix.field]: guard.fix.value } as Partial<DraftLine>);
  };

  const changePo = (poNumber: string) => {
    const po = PURCHASE_ORDERS.find((p) => p.poNumber === poNumber);
    if (!po) return;
    setDraft((d) => ({
      ...d,
      poNumber: po.poNumber,
      supplierName: po.supplierName,
      supplierVoen: po.supplierVoen,
      currency: po.currency,
    }));
  };

  /** Fills the whole document from the active contract — the "don't type it" path. */
  const fillFromContract = () => {
    if (!activePo) return;
    setDraft((d) => ({
      ...d,
      lines: activePo.contractedItems.map((i) => ({
        id: nextRowId(),
        skuCode: i.skuCode,
        description: i.erpName,
        rawQuantity: i.orderedQty,
        rawUnit: i.unit,
        unitPrice: i.contractedUnitPrice,
      })),
    }));
  };

  const statusTone =
    evaluation.status === "GREEN"
      ? "border-emerald-300 bg-emerald-50"
      : evaluation.status === "YELLOW"
        ? "border-amber-300 bg-amber-50"
        : "border-rose-300 bg-rose-50";

  return (
    <div className="space-y-5">
      {/* Header: what this screen is for, and where its prices come from */}
      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="bg-navy-900 chassis-grid px-5 py-4 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-[1.0625rem] font-semibold text-white tracking-[-0.01em]">
              {d.composer.title}
            </h2>
            <p className="text-[0.75rem] text-slate-400 mt-1.5 leading-relaxed max-w-[62ch]">
              {d.composer.intro}
            </p>
          </div>

          <div className="flex items-center gap-2 rounded border border-white/10 bg-navy-800/70 px-3 py-2 shrink-0">
            <Database className="w-3.5 h-3.5 text-blue-300 shrink-0" />
            <div className="min-w-0">
              <div className="text-[0.625rem] text-slate-400 leading-none">
                {d.composer.catalogSource}
              </div>
              <div className="font-mono text-[0.6875rem] text-white mt-1 leading-none truncate max-w-[22rem]">
                {catalogLabel ?? d.composer.catalogMock}
              </div>
            </div>
          </div>
        </div>

        {catalogWarning && (
          <p className="px-5 py-2.5 bg-amber-50 border-b border-amber-200 text-[0.75rem] text-amber-900">
            {catalogWarning}
          </p>
        )}

        {/* Document header fields */}
        <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="block">
            <span className="text-[0.6875rem] text-slate-500">
              {d.composer.docNumber}
            </span>
            <input
              value={draft.documentNumber}
              onChange={(e) =>
                setDraft((d) => ({ ...d, documentNumber: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-[0.8125rem] font-mono focus:border-blue-500 outline-none"
            />
          </label>

          <label className="block">
            <span className="text-[0.6875rem] text-slate-500">
              {d.composer.dateLabel}
            </span>
            <input
              type="date"
              value={draft.documentDate}
              onChange={(e) =>
                setDraft((d) => ({ ...d, documentDate: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-[0.8125rem] font-mono focus:border-blue-500 outline-none"
            />
          </label>

          <label className="block">
            <span className="text-[0.6875rem] text-slate-500">
              {d.common.poShort}
            </span>
            <select
              value={draft.poNumber}
              onChange={(e) => changePo(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-[0.8125rem] font-mono bg-white focus:border-blue-500 outline-none"
            >
              {PURCHASE_ORDERS.map((p) => (
                <option key={p.poNumber} value={p.poNumber}>
                  {p.poNumber} · {p.supplierName}
                </option>
              ))}
            </select>
          </label>

          <div>
            <span className="text-[0.6875rem] text-slate-500">
              {d.common.supplier}
            </span>
            <div className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="text-[0.8125rem] text-slate-900 truncate">
                {draft.supplierName}
              </div>
              <div className="font-mono text-[0.6875rem] text-slate-500 mt-0.5">
                {d.common.taxIdLabel} {draft.supplierVoen} · {draft.currency}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Lines. Not `overflow-hidden`: the SKU dropdown on the last row has to
          be able to hang below the card instead of being clipped by it. */}
      <section className="rounded-2xl border border-slate-200 bg-white">
        <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-[0.875rem] font-semibold text-slate-900">
            {d.composer.linesTitle}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fillFromContract}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-[0.75rem] font-medium text-indigo-900 transition-colors"
            >
              <Wand2 className="w-3.5 h-3.5" />
              {d.composer.fillFromContract}
            </button>
            <button
              type="button"
              onClick={() =>
                setDraft((d) => ({ ...d, lines: [...d.lines, emptyLine()] }))
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-[0.75rem] font-medium transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              {d.composer.addLine}
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {evaluation.lines.map((ev, idx) => (
            <LineRow
              key={ev.line.id}
              index={idx + 1}
              evaluated={ev}
              catalog={catalog}
              currency={draft.currency}
              onPatch={(patch) => patchLine(ev.line.id, patch)}
              onSelectSku={(item) => selectSku(ev.line.id, item)}
              onApplyFix={(g) => applyFix(ev.line.id, g)}
              onRemove={() =>
                setDraft((d) => ({
                  ...d,
                  lines: d.lines.filter((l) => l.id !== ev.line.id),
                }))
              }
            />
          ))}

          {evaluation.lines.length === 0 && (
            <p className="px-5 py-10 text-center text-[0.8125rem] text-slate-500">
              {d.composer.emptyLines}
            </p>
          )}
        </div>
      </section>

      {/* Totals + verdict */}
      <section className="grid grid-cols-1 lg:grid-cols-[1fr_20rem] gap-5">
        <div className={`rounded-2xl border-2 ${statusTone} p-5`}>
          <div className="flex items-center gap-2">
            {evaluation.status === "GREEN" ? (
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
            ) : (
              <AlertTriangle
                className={`w-4 h-4 ${
                  evaluation.status === "RED"
                    ? "text-rose-700"
                    : "text-amber-700"
                }`}
              />
            )}
            <h3 className="text-[0.875rem] font-semibold text-slate-900">
              {evaluation.status === "GREEN"
                ? d.composer.cleanDoc
                : evaluation.status === "YELLOW"
                  ? t(d.composer.warningCount, {
                      count: evaluation.warningCount,
                    })
                  : t(d.composer.blockingCount, {
                      count: evaluation.blockingCount,
                    })}
            </h3>
          </div>

          {evaluation.guards.length === 0 ? (
            <p className="text-[0.8125rem] text-slate-600 mt-3">
              {d.composer.noIssues}
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {evaluation.guards.map((g, i) => {
                const style = SEVERITY_STYLE[g.severity];
                const Icon = style.icon;
                return (
                  <li
                    key={`${g.code}-${i}`}
                    className={`rounded-lg border px-3 py-2 flex items-start gap-2.5 ${style.row}`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <span className="text-[0.75rem] leading-relaxed">
                        {e(g.messageI18n, g.messageAz)}
                      </span>
                      <span
                        className={`ml-2 inline-block font-mono text-[0.5625rem] px-1.5 py-px rounded-sm align-middle ${style.chip}`}
                      >
                        {g.code}
                      </span>
                    </div>
                    {g.fix && g.lineId && (
                      <button
                        type="button"
                        onClick={() => applyFix(g.lineId as string, g)}
                        className="shrink-0 px-2.5 py-1 rounded border border-current/30 bg-white/70 hover:bg-white text-[0.6875rem] font-medium transition-colors"
                      >
                        {g.fix.labelKey
                          ? ((
                              d.guard as unknown as Record<string, string>
                            )[g.fix.labelKey] ?? g.fix.labelAz)
                          : g.fix.labelAz}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {evaluation.preventedOverpaymentAzn > 0 && (
            <p className="mt-3 text-[0.75rem] text-rose-900">
              {t(d.composer.preventedNote, {
                amount: money(evaluation.preventedOverpaymentAzn),
              })}
            </p>
          )}
        </div>

        {/* The readout. Nothing here is typed. */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 h-fit">
          <div className="flex items-center gap-1.5 text-[0.6875rem] text-slate-500">
            <Lock className="w-3 h-3" />
            {d.composer.computedNote}
          </div>

          <dl className="mt-3 space-y-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-[0.75rem] text-slate-600">
                {d.common.subtotal}
              </dt>
              <dd className="font-mono text-[0.875rem] text-slate-900">
                {money(evaluation.subtotal)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-[0.75rem] text-slate-600">
                {d.common.vat} {draft.vatRate}%
              </dt>
              <dd className="font-mono text-[0.875rem] text-slate-900">
                {money(evaluation.vatAmount)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 pt-2.5 border-t border-slate-200">
              <dt className="text-[0.8125rem] font-medium text-slate-900">
                {d.composer.grandTotal}
              </dt>
              <dd className="font-mono text-[1.125rem] font-semibold text-slate-900">
                {money(evaluation.grandTotal)}
                <span className="ml-1.5 text-[0.6875rem] font-medium text-slate-500">
                  {draft.currency}
                </span>
              </dd>
            </div>
          </dl>

          <button
            type="button"
            disabled={evaluation.blockingCount > 0}
            onClick={() => setAuditVerdict(auditDraft(draft, evaluation))}
            className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-[0.75rem] font-medium transition-colors"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            {d.composer.runAudit}
          </button>

          <p className="mt-2.5 text-[0.6875rem] text-slate-500 leading-relaxed">
            {d.composer.sameEngineNote}
          </p>

          {auditVerdict && (
            <div
              className={`mt-3 rounded-lg border-2 px-3 py-2.5 ${
                auditVerdict.status === "GREEN"
                  ? "border-emerald-400 bg-emerald-50"
                  : auditVerdict.status === "YELLOW"
                    ? "border-amber-400 bg-amber-50"
                    : "border-rose-400 bg-rose-50"
              }`}
            >
              <div className="text-[0.75rem] font-semibold text-slate-900">
                {e(
                  auditVerdict.statusI18n?.label,
                  auditVerdict.statusLabelAz
                )}
              </div>
              <div className="font-mono text-[0.6875rem] text-slate-600 mt-1">
                {t(d.composer.verdictAmounts, {
                  approved: money(
                    auditVerdict.mathSummary.approvedPayableGrossAzn
                  ),
                  blocked: money(auditVerdict.totalLeakageWithVatAzn),
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */

interface LineRowProps {
  index: number;
  evaluated: ReturnType<typeof evaluateDraft>["lines"][number];
  catalog: CatalogItem[];
  currency: string;
  onPatch: (patch: Partial<DraftLine>) => void;
  onSelectSku: (item: CatalogItem) => void;
  onApplyFix: (guard: DraftGuard) => void;
  onRemove: () => void;
}

function LineRow({
  index,
  evaluated,
  catalog,
  currency,
  onPatch,
  onSelectSku,
  onRemove,
}: LineRowProps) {
  const { d, t, e: tr } = useI18n();
  const { line } = evaluated;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  const results = useMemo(
    () => searchCatalog(query, catalog),
    [query, catalog]
  );

  // Pasting a supplier's own wording resolves through the audit matcher, so the
  // composer and the auditor can never disagree about what a line is.
  const auto = useMemo(() => {
    if (line.skuCode || query.trim().length < 4) return null;
    return autoResolveDescription(query, line.rawUnit, line.rawQuantity || 1);
  }, [query, line.skuCode, line.rawUnit, line.rawQuantity]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const worst = evaluated.guards.find((g) => g.severity === "BLOCK")
    ? "BLOCK"
    : evaluated.guards.find((g) => g.severity === "WARN")
      ? "WARN"
      : null;

  return (
    <div
      className={`px-5 py-4 ${
        worst === "BLOCK"
          ? "bg-rose-50/40"
          : worst === "WARN"
            ? "bg-amber-50/30"
            : ""
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="font-mono text-[0.6875rem] text-slate-400 pt-2.5 w-5 shrink-0">
          {index}
        </span>

        <div className="flex-1 min-w-0 grid grid-cols-1 lg:grid-cols-[minmax(0,2.2fr)_6rem_6rem_7rem_7rem] gap-3">
          {/* SKU picker */}
          <div className="relative min-w-0" ref={boxRef}>
            {line.skuCode ? (
              <div className="rounded-lg border border-slate-300 bg-white px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[0.6875rem] text-blue-700 shrink-0">
                    {line.skuCode}
                  </span>
                  <span className="text-[0.8125rem] text-slate-900 truncate">
                    {line.description}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onPatch({ skuCode: null, description: "" });
                    setQuery("");
                    setOpen(true);
                  }}
                  className="mt-1 text-[0.625rem] text-slate-500 hover:text-slate-800 underline underline-offset-2"
                >
                  {d.composer.change}
                </button>
              </div>
            ) : (
              <>
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                  <input
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setOpen(true);
                    }}
                    onFocus={() => setOpen(true)}
                    placeholder={d.composer.searchPlaceholder}
                    aria-label={t(d.composer.a11ySearch, { index })}
                    className="w-full rounded-lg border border-slate-300 pl-8 pr-3 py-2 text-[0.8125rem] focus:border-blue-500 outline-none"
                  />
                </div>

                {open && (results.length > 0 || auto) && (
                  <div className="absolute z-40 left-0 right-0 mt-1 rounded-lg border border-slate-300 bg-white shadow-lg max-h-64 overflow-y-auto">
                    {auto && (
                      <button
                        type="button"
                        onClick={() => {
                          const item = catalog.find(
                            (c) => c.skuCode === auto.skuCode
                          );
                          if (item) onSelectSku(item);
                          setOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 border-b border-slate-200 bg-indigo-50/70 hover:bg-indigo-100 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <Wand2 className="w-3 h-3 text-indigo-600 shrink-0" />
                          <span className="font-mono text-[0.6875rem] text-indigo-800">
                            {auto.skuCode}
                          </span>
                          <span className="font-mono text-[0.625rem] text-indigo-500">
                            {auto.score}/100
                          </span>
                        </div>
                        <div className="text-[0.6875rem] text-indigo-900 mt-0.5 leading-snug">
                          {d.composer.autoSuggests}:{" "}
                          {auto.reasonI18n.length
                            ? auto.reasonI18n
                                .map((m) => tr(m, ""))
                                .filter(Boolean)
                                .join(" • ")
                            : auto.reasonAz}
                        </div>
                      </button>
                    )}

                    {results.map((item) => (
                      <button
                        key={item.skuCode}
                        type="button"
                        onClick={() => {
                          onSelectSku(item);
                          setOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-0"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[0.6875rem] text-blue-700 shrink-0">
                            {item.skuCode}
                          </span>
                          <span className="text-[0.75rem] text-slate-900 truncate">
                            {item.erpName}
                          </span>
                        </div>
                        <div className="font-mono text-[0.625rem] text-slate-500 mt-0.5">
                          {money(item.standardPriceAzn)} AZN/{item.baseUnit}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Quantity */}
          <label className="block">
            <span className="lg:sr-only text-[0.625rem] text-slate-500">
              {d.common.quantity}
            </span>
            <input
              type="number"
              min={0}
              step="any"
              value={line.rawQuantity || ""}
              onChange={(e) =>
                onPatch({ rawQuantity: Number(e.target.value) || 0 })
              }
              aria-label={t(d.composer.a11yQty, { index })}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-[0.8125rem] font-mono text-right focus:border-blue-500 outline-none"
            />
          </label>

          {/* Unit */}
          <label className="block">
            <span className="lg:sr-only text-[0.625rem] text-slate-500">
              {d.common.unitShort}
            </span>
            <input
              value={line.rawUnit}
              onChange={(e) => onPatch({ rawUnit: e.target.value })}
              placeholder={d.composer.unitPlaceholder}
              aria-label={t(d.composer.a11yUnit, { index })}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-[0.8125rem] font-mono focus:border-blue-500 outline-none"
            />
          </label>

          {/* Unit price */}
          <label className="block">
            <span className="lg:sr-only text-[0.625rem] text-slate-500">
              {d.common.price}
            </span>
            <input
              type="number"
              min={0}
              step="any"
              value={line.unitPrice || ""}
              onChange={(e) =>
                onPatch({ unitPrice: Number(e.target.value) || 0 })
              }
              aria-label={t(d.composer.a11yPrice, { index })}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-[0.8125rem] font-mono text-right focus:border-blue-500 outline-none"
            />
          </label>

          {/* Line total — computed */}
          <div className="flex flex-col justify-center lg:items-end">
            <span className="lg:sr-only text-[0.625rem] text-slate-500">
              {d.common.lineTotal}
            </span>
            <span className="font-mono text-[0.875rem] font-medium text-slate-900">
              {money(evaluated.lineTotal)}
            </span>
            <span className="font-mono text-[0.625rem] text-slate-500 mt-0.5">
              {currency}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onRemove}
          aria-label={t(d.composer.a11yRemove, { index })}
          className="p-2 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Evidence strip: what the engine knows about this line right now */}
      {line.skuCode && (
        <div className="mt-2 ml-8 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[0.625rem] text-slate-500">
          {evaluated.conversionFactor !== 1 && (
            <span className="text-indigo-700">
              {line.rawQuantity} {line.rawUnit} → {evaluated.normalizedQty}{" "}
              {evaluated.normalizedUnit}
            </span>
          )}
          {evaluated.contractedUnitPrice !== null && (
            <span>
              {d.composer.evidenceContract} {money(evaluated.contractedUnitPrice)}{" "}
              {currency}/{evaluated.normalizedUnit}
            </span>
          )}
          {evaluated.poOrderedQty !== null && (
            <span>
              {d.composer.evidenceOrder} {evaluated.poOrderedQty}{" "}
              {evaluated.normalizedUnit}
            </span>
          )}
          {evaluated.grnReceivedQty !== null && (
            <span>
              {d.composer.evidenceWarehouse} {evaluated.grnReceivedQty}{" "}
              {evaluated.normalizedUnit}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
