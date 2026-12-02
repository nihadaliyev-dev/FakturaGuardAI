"use client";

import React, { useMemo, useState } from "react";
import {
  Microscope,
  ScanLine,
  BrainCircuit,
  Check,
  X,
  AlertTriangle,
  Play,
  ArrowRight,
} from "lucide-react";
import { matchSku, resolveConversion } from "@/lib/auditEngine";
import { naiveOcrMatch, naiveBlobConversion } from "@/lib/ocrBaseline";
import type { ExtractedLineItem } from "@/types/invoice";
import { useI18n } from "@/lib/i18n/I18nProvider";
import type { Dictionary } from "@/lib/i18n";
import { NUMBER_LOCALE } from "@/lib/i18n";

interface ProbeInput {
  rawDescription: string;
  rawUnit: string;
  rawQuantity: number;
  unitPrice: number;
  printedLineTotal: number;
}

interface Preset extends ProbeInput {
  id: string;
  /** Dictionary key under `ocr`; the preset data itself never translates. */
  titleKey: keyof Dictionary["ocr"];
  whyKey: keyof Dictionary["ocr"];
}

/**
 * Every preset is a real failure mode, not a strawman: each one is either a
 * defect this codebase actually shipped and fixed, or a documented limitation
 * of template/keyword matching. The last one is deliberately a case where OCR
 * also gets the right answer — a comparison that never loses is not evidence.
 */
const PRESETS: Preset[] = [
  {
    id: "packaging",
    titleKey: "presetPackaging",
    whyKey: "presetPackagingNote",
    rawDescription: "Bolt M12x40 (Qutu 100 əd)",
    rawUnit: "ədəd",
    rawQuantity: 2000,
    unitPrice: 1.2,
    printedLineTotal: 2400,
  },
  {
    id: "wrong-sku",
    titleKey: "presetWrongSku",
    whyKey: "presetWrongSkuNote",
    rawDescription: "Qayka M12 DIN 934 (bolt M12x40 üçün)",
    rawUnit: "ədəd",
    rawQuantity: 500,
    unitPrice: 0.35,
    printedLineTotal: 175,
  },
  {
    id: "ocr-noise",
    titleKey: "presetNoise",
    whyKey: "presetNoiseNote",
    rawDescription: "Hidravlik Yag ISO 46 kanistr",
    rawUnit: "kanistr",
    rawQuantity: 3,
    unitPrice: 130,
    printedLineTotal: 390,
  },
  {
    id: "math",
    titleKey: "presetMath",
    whyKey: "presetMathNote",
    rawDescription: "Масло гидравл. 20л канистр",
    rawUnit: "шт",
    rawQuantity: 5,
    unitPrice: 130,
    printedLineTotal: 680,
  },
];

const CAPABILITIES: {
  dimension: keyof Dictionary["ocr"];
  ocr: keyof Dictionary["ocr"];
  ocrOk: boolean;
  ours: keyof Dictionary["ocr"];
}[] = [
  {
    dimension: "rowReading",
    ocr: "rowReadingLegacy",
    ocrOk: false,
    ours: "rowReadingOurs",
  },
  { dimension: "rowNames", ocr: "rowNamesLegacy", ocrOk: false, ours: "rowNamesOurs" },
  { dimension: "rowUnits", ocr: "rowUnitsLegacy", ocrOk: false, ours: "rowUnitsOurs" },
  { dimension: "rowMath", ocr: "rowMathLegacy", ocrOk: false, ours: "rowMathOurs" },
  { dimension: "rowMatch", ocr: "rowMatchLegacy", ocrOk: false, ours: "rowMatchOurs" },
  {
    dimension: "rowUnsure",
    ocr: "rowUnsureLegacy",
    ocrOk: false,
    ours: "rowUnsureOurs",
  },
  { dimension: "rowTrace", ocr: "rowTraceLegacy", ocrOk: false, ours: "rowTraceOurs" },
  {
    dimension: "rowOutcome",
    ocr: "rowOutcomeLegacy",
    ocrOk: true,
    ours: "rowOutcomeOurs",
  },
];

const num = (v: number, d = 2) =>
  v.toLocaleString(NUMBER_LOCALE, {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

export default function OcrComparison() {
  const { d, t, e } = useI18n();
  const [probe, setProbe] = useState<ProbeInput>(PRESETS[0]);
  const [activePreset, setActivePreset] = useState<string>(PRESETS[0].id);

  const line: ExtractedLineItem = useMemo(
    () => ({
      lineNumber: 1,
      rawDescription: probe.rawDescription,
      rawQuantity: probe.rawQuantity,
      rawUnit: probe.rawUnit,
      unitPrice: probe.unitPrice,
      lineTotal: probe.printedLineTotal,
      mappedSkuCode: null,
      normalizedQty: probe.rawQuantity,
      normalizedUnit: probe.rawUnit,
      conversionFactor: 1,
      conversionNote: null,
      confidenceScore: 95,
    }),
    [probe]
  );

  // Both engines run here, in the browser, on the same input. Nothing cached.
  const ours = useMemo(() => {
    const match = matchSku(line);
    const conv = resolveConversion(line, match?.sku ?? null);
    const normalizedQty = Math.round(probe.rawQuantity * conv.factor * 100) / 100;
    const calculatedTotal =
      Math.round(probe.rawQuantity * probe.unitPrice * 100) / 100;
    return {
      match,
      conv,
      normalizedQty,
      calculatedTotal,
      discrepancy:
        Math.round((probe.printedLineTotal - calculatedTotal) * 100) / 100,
    };
  }, [line, probe]);

  const ocr = useMemo(() => {
    const m = naiveOcrMatch(probe);
    const c = naiveBlobConversion(probe, m.sku);
    return { ...m, blob: c };
  }, [probe]);

  const applyPreset = (p: Preset) => {
    setActivePreset(p.id);
    setProbe({
      rawDescription: p.rawDescription,
      rawUnit: p.rawUnit,
      rawQuantity: p.rawQuantity,
      unitPrice: p.unitPrice,
      printedLineTotal: p.printedLineTotal,
    });
  };

  const setField = <K extends keyof ProbeInput>(k: K, v: ProbeInput[K]) => {
    setActivePreset("custom");
    setProbe((prev) => ({ ...prev, [k]: v }));
  };

  const skuDiffers =
    (ours.match?.sku.skuCode ?? null) !== (ocr.sku?.skuCode ?? null);
  const qtyDiffers = ours.normalizedQty !== ocr.blob.qty;
  const totalDiffers = Math.abs(ours.discrepancy) > 0.01;
  const activePresetDef = PRESETS.find((p) => p.id === activePreset);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 px-6 py-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Microscope className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
              {d.ocr.title}
            </h2>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed max-w-4xl">
              {d.ocr.intro}
            </p>
          </div>
        </div>
      </div>

      {/* Live lab */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2 mb-3">
            <Play className="w-4 h-4 text-blue-600" />
            <h3 className="text-base font-semibold text-slate-900">
              {d.ocr.labTitle}
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                  activePreset === p.id
                    ? "bg-blue-600 text-white border-blue-700 shadow-sm"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {d.ocr[p.titleKey]}
              </button>
            ))}
            {activePreset === "custom" && (
              <span className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white border border-indigo-700">
                {d.ocr.yourLine}
              </span>
            )}
          </div>
          {activePresetDef && (
            <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">
              {d.ocr[activePresetDef.whyKey]}
            </p>
          )}
        </div>

        {/* Editable input row */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-5">
            <label
              htmlFor="probe-desc"
              className="block font-mono text-[0.625rem] font-medium text-slate-500 mb-1"
            >
              {d.ocr.supplierWrote}
            </label>
            <input
              id="probe-desc"
              type="text"
              value={probe.rawDescription}
              onChange={(e) => setField("rawDescription", e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="lg:col-span-2">
            <label
              htmlFor="probe-unit"
              className="block font-mono text-[0.625rem] font-medium text-slate-500 mb-1"
            >
              {d.ocr.unitLabel}
            </label>
            <input
              id="probe-unit"
              type="text"
              value={probe.rawUnit}
              onChange={(e) => setField("rawUnit", e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="lg:col-span-2">
            <label
              htmlFor="probe-qty"
              className="block font-mono text-[0.625rem] font-medium text-slate-500 mb-1"
            >
              {d.ocr.qtyLabel}
            </label>
            <input
              id="probe-qty"
              type="number"
              value={probe.rawQuantity}
              onChange={(e) => setField("rawQuantity", Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="lg:col-span-1">
            <label
              htmlFor="probe-price"
              className="block font-mono text-[0.625rem] font-medium text-slate-500 mb-1"
            >
              {d.ocr.priceLabel}
            </label>
            <input
              id="probe-price"
              type="number"
              step="0.01"
              value={probe.unitPrice}
              onChange={(e) => setField("unitPrice", Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="lg:col-span-2">
            <label
              htmlFor="probe-total"
              className="block font-mono text-[0.625rem] font-medium text-slate-500 mb-1"
            >
              {d.ocr.printedTotal}
            </label>
            <input
              id="probe-total"
              type="number"
              step="0.01"
              value={probe.printedLineTotal}
              onChange={(e) =>
                setField("printedLineTotal", Number(e.target.value))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Two engines, same input */}
        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* OCR baseline */}
          <div className="p-6 bg-slate-50/60">
            <div className="flex items-center gap-2 mb-4">
              <ScanLine className="w-5 h-5 text-slate-500" />
              <h4 className="text-[0.8125rem] font-semibold text-slate-600">
                {d.ocr.legacyEngine}
              </h4>
            </div>

            <dl className="space-y-3 text-xs">
              <div>
                <dt className="font-bold text-slate-500 mb-0.5">
                  {d.ocr.selectedSku}
                </dt>
                <dd
                  className={`font-mono font-semibold text-sm ${
                    skuDiffers ? "text-rose-700" : "text-slate-900"
                  }`}
                >
                  {ocr.sku ? (
                    <>
                      {ocr.sku.skuCode}
                      <span className="block font-sans font-semibold text-slate-700 mt-0.5">
                        {ocr.sku.erpName}
                      </span>
                      <span className="block font-sans text-[11px] text-slate-500 mt-0.5">
                        {ocr.sku.glAccount}
                      </span>
                    </>
                  ) : (
                    <span className="text-rose-600">{d.ocr.notFound}</span>
                  )}
                </dd>
                <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                  {e(ocr.noteI18n, ocr.noteAz)}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200">
                <dt className="font-bold text-slate-500 mb-0.5">
                  {d.ocr.erpQty}
                </dt>
                <dd
                  className={`font-mono font-semibold text-sm ${
                    qtyDiffers ? "text-rose-700" : "text-slate-900"
                  }`}
                >
                  {num(ocr.blob.qty)}{" "}
                  {ocr.sku ? ocr.sku.baseUnit : probe.rawUnit}
                </dd>
                <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                  {e(ocr.blob.noteI18n, ocr.blob.noteAz)}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200">
                <dt className="font-bold text-slate-500 mb-0.5">
                  {d.ocr.erpLineTotal}
                </dt>
                <dd
                  className={`font-mono font-semibold text-sm ${
                    totalDiffers ? "text-rose-700" : "text-slate-900"
                  }`}
                >
                  {num(probe.printedLineTotal)} AZN
                </dd>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  {d.ocr.ocrTotalNote}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200">
                <dt className="font-bold text-slate-500 mb-0.5">
                  {d.ocr.matchRow}
                </dt>
                <dd className="inline-flex items-center gap-1.5 font-bold text-slate-600">
                  <X className="w-3.5 h-3.5 text-rose-500" />
                  {d.ocr.notPerformed}
                </dd>
              </div>
            </dl>
          </div>

          {/* FakturaGuard */}
          <div className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <BrainCircuit className="w-5 h-5 text-blue-600" />
              <h4 className="text-[0.8125rem] font-semibold text-blue-700">
                {d.ocr.ourEngine}
              </h4>
            </div>

            <dl className="space-y-3 text-xs">
              <div>
                <dt className="font-bold text-slate-500 mb-0.5">
                  {d.ocr.selectedSku}
                </dt>
                <dd
                  className={`font-mono font-semibold text-sm ${
                    skuDiffers && ours.match ? "text-emerald-700" : "text-slate-900"
                  }`}
                >
                  {ours.match ? (
                    <>
                      {ours.match.sku.skuCode}
                      <span className="ml-2 px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-sans font-semibold border border-indigo-200">
                        {ours.match.score}/100
                      </span>
                      <span className="block font-sans font-semibold text-slate-700 mt-0.5">
                        {ours.match.sku.erpName}
                      </span>
                      <span className="block font-sans text-[11px] text-slate-500 mt-0.5">
                        {ours.match.sku.glAccount}
                      </span>
                    </>
                  ) : (
                    <span className="text-amber-600">
                      {d.ocr.refuses}
                    </span>
                  )}
                </dd>
                <p className="text-[11px] text-slate-600 mt-1.5 leading-relaxed">
                  {ours.match
                    ? ours.match.matchedOnI18n
                        .map((m) => e(m, ""))
                        .filter(Boolean)
                        .join(" • ") || ours.match.matchedOn
                    : d.ocr.noMatchNote}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <dt className="font-bold text-slate-500 mb-0.5">
                  {d.ocr.erpQty}
                </dt>
                <dd
                  className={`font-mono font-semibold text-sm ${
                    qtyDiffers ? "text-emerald-700" : "text-slate-900"
                  }`}
                >
                  {num(ours.normalizedQty)} {ours.conv.unit}
                  {ours.conv.factor !== 1 && (
                    <span className="ml-2 text-[11px] font-sans font-semibold text-slate-500">
                      (×{ours.conv.factor})
                    </span>
                  )}
                </dd>
                <p className="text-[11px] text-slate-600 mt-1.5 leading-relaxed">
                  {ours.conv.note || d.ocr.alreadyBaseNote}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <dt className="font-bold text-slate-500 mb-0.5">
                  {d.ocr.recalculated}
                </dt>
                <dd
                  className={`font-mono font-semibold text-sm ${
                    totalDiffers ? "text-emerald-700" : "text-slate-900"
                  }`}
                >
                  {num(ours.calculatedTotal)} AZN
                </dd>
                <p className="text-[11px] mt-1.5 leading-relaxed">
                  {totalDiffers ? (
                    <span className="text-rose-700 font-bold">
                      {t(d.ocr.discrepancyNote, {
                        printed: num(probe.printedLineTotal),
                        diff: num(Math.abs(ours.discrepancy)),
                      })}
                    </span>
                  ) : (
                    <span className="text-emerald-700 font-semibold">
                      {t(d.ocr.matchesNote, {
                        qty: probe.rawQuantity,
                        price: num(probe.unitPrice),
                      })}
                    </span>
                  )}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <dt className="font-bold text-slate-500 mb-0.5">
                  {d.ocr.matchRow}
                </dt>
                <dd className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
                  <Check className="w-3.5 h-3.5" />
                  {d.ocr.threeWay}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Verdict strip */}
        <div className="px-6 py-4 border-t border-slate-200 bg-white">
          {skuDiffers || qtyDiffers || totalDiffers ? (
            <div className="flex items-start gap-3 rounded-xl border-2 border-amber-300 bg-amber-50 px-4 py-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-950 leading-relaxed">
                <strong className="block text-sm mb-1">
                  {d.ocr.disagree}
                </strong>
                <ul className="space-y-0.5">
                  {skuDiffers && (
                    <li>
                      • {d.ocr.diffSku}: OCR →{" "}
                      <strong>
                        {ocr.sku?.skuCode ?? d.ocr.notFoundShort}
                      </strong>{" "}
                      <ArrowRight className="inline w-3 h-3" /> FakturaGuard →{" "}
                      <strong>
                        {ours.match?.sku.skuCode ?? d.ocr.refusedShort}
                      </strong>
                    </li>
                  )}
                  {qtyDiffers && (
                    <li>
                      • {d.ocr.diffQty}: OCR →{" "}
                      <strong>{num(ocr.blob.qty)}</strong>{" "}
                      <ArrowRight className="inline w-3 h-3" /> FakturaGuard →{" "}
                      <strong>
                        {num(ours.normalizedQty)} {ours.conv.unit}
                      </strong>
                    </li>
                  )}
                  {totalDiffers && (
                    <li>
                      •{" "}
                      {t(d.ocr.diffTotalOcr, {
                        printed: num(probe.printedLineTotal),
                      })}{" "}
                      <ArrowRight className="inline w-3 h-3" />{" "}
                      {t(d.ocr.diffTotalOurs, {
                        calculated: num(ours.calculatedTotal),
                      })}
                    </li>
                  )}
                </ul>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-xl border-2 border-emerald-300 bg-emerald-50 px-4 py-3">
              <Check className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-950 leading-relaxed">
                <strong className="block text-sm mb-1">
                  {d.ocr.agree}
                </strong>
                {d.ocr.agreeBody}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Capability matrix */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">
            {d.ocr.comparisonTitle}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-[0.6875rem] font-semibold text-slate-600">
                <th className="py-3 px-5 w-56">{d.ocr.dimensionCol}</th>
                <th className="py-3 px-5">{d.ocr.legacyShort}</th>
                <th className="py-3 px-5 bg-blue-50 text-blue-800">
                  {d.ocr.ourShort}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {CAPABILITIES.map((row) => (
                <tr key={row.dimension} className="hover:bg-slate-50/60 transition">
                  <td className="py-3.5 px-5 font-semibold text-slate-900 align-top">
                    {d.ocr[row.dimension]}
                  </td>
                  <td className="py-3.5 px-5 text-slate-600 align-top">
                    <span className="inline-flex items-start gap-1.5">
                      {row.ocrOk ? (
                        <Check className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                      ) : (
                        <X className="w-3.5 h-3.5 text-rose-400 mt-0.5 shrink-0" />
                      )}
                      {d.ocr[row.ocr]}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-slate-800 font-semibold align-top bg-blue-50/40">
                    <span className="inline-flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                      {d.ocr[row.ours]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
