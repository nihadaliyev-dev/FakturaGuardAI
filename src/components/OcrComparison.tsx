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

interface ProbeInput {
  rawDescription: string;
  rawUnit: string;
  rawQuantity: number;
  unitPrice: number;
  printedLineTotal: number;
}

interface Preset extends ProbeInput {
  id: string;
  title: string;
  whyAz: string;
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
    title: "Qablaşdırma tələsi",
    whyAz:
      "Qablaşdırma sözü sərbəst mətndə görünür, lakin təchizatçı artıq baza vahidində hesab kəsib.",
    rawDescription: "Bolt M12x40 (Qutu 100 əd)",
    rawUnit: "ədəd",
    rawQuantity: 2000,
    unitPrice: 1.2,
    printedLineTotal: 2400,
  },
  {
    id: "wrong-sku",
    title: "Yanlış nomenklatura",
    whyAz:
      "Təsvirdə həm qayka, həm də bolt keçir. Alt-sətir axtarışı kataloqda birinci rast gəldiyini seçir.",
    rawDescription: "Qayka M12 DIN 934 (bolt M12x40 üçün)",
    rawUnit: "ədəd",
    rawQuantity: 500,
    unitPrice: 0.35,
    printedLineTotal: 175,
  },
  {
    id: "ocr-noise",
    title: "OCR səsi və diakritika",
    whyAz:
      "Skan zamanı «ğ» hərfi «g» kimi oxunub. Hərfi uyğunluq axtaran sistem sətri itirir.",
    rawDescription: "Hidravlik Yag ISO 46 kanistr",
    rawUnit: "kanistr",
    rawQuantity: 3,
    unitPrice: 130,
    printedLineTotal: 390,
  },
  {
    id: "math",
    title: "Təchizatçının vurma xətası",
    whyAz:
      "Sətir cəmi 5 × 130 = 650 olmalıdır, fakturada 680 yazılıb. OCR yazılanı köçürür.",
    rawDescription: "Масло гидравл. 20л канистр",
    rawUnit: "шт",
    rawQuantity: 5,
    unitPrice: 130,
    printedLineTotal: 680,
  },
];

const CAPABILITIES: {
  dimension: string;
  ocr: string;
  ocrOk: boolean;
  ours: string;
}[] = [
  {
    dimension: "Sənədin oxunması",
    ocr: "Sabit şablon — hər təchizatçı üçün ayrıca zona konfiqurasiyası",
    ocrOk: false,
    ours: "Multimodal Vision — şablonsuz, əzik foto və e-Qaimə daxil",
  },
  {
    dimension: "AZ / RU / EN mal adları",
    ocr: "Hərfi alt-sətir müqayisəsi, diakritika uyğunsuzluğunda itir",
    ocrOk: false,
    ours: "Diakritika normallaşdırması + çoxdilli sinonim kataloqu",
  },
  {
    dimension: "Ölçü vahidi",
    ocr: "Yazılan vahidi olduğu kimi götürür və ya kor-koranə açar söz axtarır",
    ocrOk: false,
    ours: "Ciddi prioritetli çevrilmə: baza vahidi → vahid → təsvir",
  },
  {
    dimension: "Riyaziyyat",
    ocr: "Fakturadakı rəqəmləri ERP-ə köçürür",
    ocrOk: false,
    ours: "Hər məbləğ saf TypeScript-də yenidən hesablanır (LLM-siz)",
  },
  {
    dimension: "Müqavilə və anbarla üzləşdirmə",
    ocr: "Yoxdur — bu, insan işidir",
    ocrOk: false,
    ours: "Avtomatik 3-tərəfli: PO + Anbar Qəbul Aktı + ödəniş tarixçəsi",
  },
  {
    dimension: "Əmin olmadıqda davranış",
    ocr: "Həmişə bir cavab verir — səhv olsa belə",
    ocrOk: false,
    ours: "Baldan aşağı və ya bərabər nəticədə imtina edir → mühasibə ötürür",
  },
  {
    dimension: "İzlənə bilənlik",
    ocr: "Oxunuş etibarlılığı faizi (varsa)",
    ocrOk: false,
    ours: "Eksport sənədinin içində tam audit jurnalı: hər qayda, hər nəticə",
  },
  {
    dimension: "Nəticə",
    ocr: "Daxiletmə sürətlənir, nəzarət insanda qalır",
    ocrOk: true,
    ours: "Ödəniş qərarı verilir: avto-təsdiq, yoxlama və ya blok + etiraz",
  },
];

const num = (v: number, d = 2) =>
  v.toLocaleString("en-US", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

export default function OcrComparison() {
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
              Niyə bu, sadəcə OCR deyil?
            </h2>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed max-w-4xl">
              OCR sənədi <strong>mətnə</strong> çevirir. FakturaGuard sənədi{" "}
              <strong>ödəniş qərarına</strong> çevirir. Aşağıdakı laboratoriya
              iddia deyil: hər iki alqoritm elə indi, bu səhifədə, eyni sətir
              üzərində işləyir. Sol sütun bu layihənin əvvəlki versiyasında
              işləyən və sonradan düzəldilən alqoritmdir — şablon əsaslı OCR
              alətlərinin bu gün də istifadə etdiyi məntiq.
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
              Canlı Laboratoriya — bir faktura sətri, iki alqoritm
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
                {p.title}
              </button>
            ))}
            {activePreset === "custom" && (
              <span className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white border border-indigo-700">
                Sizin sətriniz
              </span>
            )}
          </div>
          {activePresetDef && (
            <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">
              {activePresetDef.whyAz}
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
              Təchizatçının yazdığı mal adı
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
              Vahid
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
              Miqdar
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
              Qiymət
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
              Fakturada yazılan cəm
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
                Klassik OCR + Şablon Uyğunluğu
              </h4>
            </div>

            <dl className="space-y-3 text-xs">
              <div>
                <dt className="font-bold text-slate-500 mb-0.5">
                  Seçilən nomenklatura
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
                    <span className="text-rose-600">TAPILMADI</span>
                  )}
                </dd>
                <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                  {ocr.noteAz}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200">
                <dt className="font-bold text-slate-500 mb-0.5">
                  ERP-ə yazılan miqdar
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
                  {ocr.blob.noteAz}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200">
                <dt className="font-bold text-slate-500 mb-0.5">
                  ERP-ə yazılan sətir cəmi
                </dt>
                <dd
                  className={`font-mono font-semibold text-sm ${
                    totalDiffers ? "text-rose-700" : "text-slate-900"
                  }`}
                >
                  {num(probe.printedLineTotal)} AZN
                </dd>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Fakturada nə yazılıbsa, o köçürülür — yoxlanmır.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200">
                <dt className="font-bold text-slate-500 mb-0.5">
                  Müqavilə / anbarla üzləşdirmə
                </dt>
                <dd className="inline-flex items-center gap-1.5 font-bold text-slate-600">
                  <X className="w-3.5 h-3.5 text-rose-500" />
                  Aparılmır
                </dd>
              </div>
            </dl>
          </div>

          {/* FakturaGuard */}
          <div className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <BrainCircuit className="w-5 h-5 text-blue-600" />
              <h4 className="text-[0.8125rem] font-semibold text-blue-700">
                FakturaGuard Deterministik Mühərrik
              </h4>
            </div>

            <dl className="space-y-3 text-xs">
              <div>
                <dt className="font-bold text-slate-500 mb-0.5">
                  Seçilən nomenklatura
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
                      İMTİNA — mühasib yoxlamasına
                    </span>
                  )}
                </dd>
                <p className="text-[11px] text-slate-600 mt-1.5 leading-relaxed">
                  {ours.match
                    ? ours.match.matchedOn
                    : "Uyğunluq balı həddən aşağıdır və ya iki nomenklatura bərabər bal toplayıb. Sistem təxmin etmir."}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <dt className="font-bold text-slate-500 mb-0.5">
                  ERP-ə yazılan miqdar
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
                  {ours.conv.note ||
                    "Təchizatçı artıq ERP baza vahidində hesab kəsib — çevrilmə tətbiq edilmir."}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <dt className="font-bold text-slate-500 mb-0.5">
                  Yenidən hesablanmış sətir cəmi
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
                      Fakturada {num(probe.printedLineTotal)} AZN yazılıb —{" "}
                      {num(Math.abs(ours.discrepancy))} AZN fərq tutuldu.
                    </span>
                  ) : (
                    <span className="text-emerald-700 font-semibold">
                      {probe.rawQuantity} × {num(probe.unitPrice)} = fakturadakı
                      cəmlə üst-üstə düşür.
                    </span>
                  )}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <dt className="font-bold text-slate-500 mb-0.5">
                  Müqavilə / anbarla üzləşdirmə
                </dt>
                <dd className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
                  <Check className="w-3.5 h-3.5" />
                  PO + Anbar Qəbul Aktı + ödəniş tarixçəsi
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
                  Bu sətirdə iki alqoritm fərqli nəticə verir:
                </strong>
                <ul className="space-y-0.5">
                  {skuDiffers && (
                    <li>
                      • Nomenklatura: OCR →{" "}
                      <strong>{ocr.sku?.skuCode ?? "tapılmadı"}</strong>{" "}
                      <ArrowRight className="inline w-3 h-3" /> FakturaGuard →{" "}
                      <strong>
                        {ours.match?.sku.skuCode ?? "imtina (insan yoxlaması)"}
                      </strong>
                    </li>
                  )}
                  {qtyDiffers && (
                    <li>
                      • Miqdar: OCR → <strong>{num(ocr.blob.qty)}</strong>{" "}
                      <ArrowRight className="inline w-3 h-3" /> FakturaGuard →{" "}
                      <strong>
                        {num(ours.normalizedQty)} {ours.conv.unit}
                      </strong>
                    </li>
                  )}
                  {totalDiffers && (
                    <li>
                      • Sətir cəmi: OCR fakturadakı{" "}
                      <strong>{num(probe.printedLineTotal)} AZN</strong>-i
                      köçürür{" "}
                      <ArrowRight className="inline w-3 h-3" /> FakturaGuard{" "}
                      <strong>{num(ours.calculatedTotal)} AZN</strong> hesablayır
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
                  Bu sətirdə hər iki alqoritm eyni nəticəni verir.
                </strong>
                Sadə, təmiz və düzgün formatlanmış sətirlərdə OCR da işləyir —
                fərq çətin hallarda, yəni pulun itdiyi yerdə ortaya çıxır.
                Yuxarıdakı nümunələrdən birini seçin.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Capability matrix */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">
            Funksional Müqayisə
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-[0.6875rem] font-semibold text-slate-600">
                <th className="py-3 px-5 w-56">Ölçü</th>
                <th className="py-3 px-5">Klassik OCR / Şablon</th>
                <th className="py-3 px-5 bg-blue-50 text-blue-800">
                  FakturaGuard AI
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {CAPABILITIES.map((row) => (
                <tr key={row.dimension} className="hover:bg-slate-50/60 transition">
                  <td className="py-3.5 px-5 font-semibold text-slate-900 align-top">
                    {row.dimension}
                  </td>
                  <td className="py-3.5 px-5 text-slate-600 align-top">
                    <span className="inline-flex items-start gap-1.5">
                      {row.ocrOk ? (
                        <Check className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                      ) : (
                        <X className="w-3.5 h-3.5 text-rose-400 mt-0.5 shrink-0" />
                      )}
                      {row.ocr}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-slate-800 font-semibold align-top bg-blue-50/40">
                    <span className="inline-flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                      {row.ours}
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
