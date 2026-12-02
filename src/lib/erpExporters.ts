import { COMPANY_PROFILE } from "@/data/mockErpDb";
import type { AuditResult, AuditTrailEntry } from "@/types/invoice";

/**
 * Stamped into every exported document. Industrial audit requires knowing which
 * ruleset produced a posting, so bump this whenever auditEngine rules change.
 */
export const AUDIT_ENGINE_VERSION = "FakturaGuard-AuditEngine/1.1.0";

/**
 * Builds a complete, human-readable traceability log of every rule the engine
 * executed against this invoice — which documents it compared, what each rule
 * concluded, and how each supplier line was resolved to an ERP SKU.
 *
 * This is what separates an auditable posting from an opaque one: a tax
 * inspector or internal auditor opening the 1C document a year later can see
 * exactly why the payment was approved or blocked, without rerunning anything.
 */
export function buildAuditTrail(audit: AuditResult): AuditTrailEntry[] {
  const t: AuditTrailEntry[] = [];
  const inv = audit.invoice;

  t.push({
    ruleCode: "R0-EXTRACT",
    ruleNameAz: "Multimodal oxunuş",
    scope: "Sənəd",
    result: "PASS",
    detail: `Mənbə: ${inv.extractionEngine || "naməlum"}. ${
      inv.lineItems.length
    } sətir, valyuta ${inv.currency}, MB məzənnəsi ${audit.mathSummary.cbarRate}.`,
  });

  t.push({
    ruleCode: "R2-DUPLICATE",
    ruleNameAz: "Təkrar ödəniş yoxlaması",
    scope: "Sənəd",
    result: audit.duplicateMatch ? "FAIL" : "PASS",
    detail: audit.duplicateMatch
      ? `${audit.duplicateMatch.invoiceNumber} artıq ${audit.duplicateMatch.paidDate} tarixində ödənilib (${audit.duplicateMatch.erpDocNumber}).`
      : `${inv.invoiceNumber} + VÖEN ${inv.supplierVoen} ödənilmiş fakturalar reyestrində tapılmadı.`,
    impactAzn: audit.duplicateMatch ? audit.totalLeakageWithVatAzn : 0,
  });

  const ms = audit.mathSummary;
  t.push({
    ruleCode: "R1-MATH",
    ruleNameAz: "Deterministik riyazi qalxan",
    scope: "Sənəd",
    result: ms.hasMathDiscrepancy ? "FAIL" : "PASS",
    detail: `Yenidən hesablandı: ${ms.calculatedSubtotal.toFixed(2)} + ${
      inv.vatRate
    }% ƏDV ${ms.calculatedVat.toFixed(2)} = ${ms.calculatedGrandTotal.toFixed(
      2
    )} ${inv.currency}. Fakturada: ${inv.grandTotal.toFixed(2)} ${inv.currency}.`,
  });

  t.push({
    ruleCode: "R3/R4-3WAY",
    ruleNameAz: "3-tərəfli üzləşdirmə bazası",
    scope: "Sənəd",
    result: audit.matchedPo && audit.matchedGrn ? "PASS" : "WARN",
    detail: `Satınalma Sifarişi: ${
      audit.matchedPo?.poNumber || "TAPILMADI"
    } • Anbar Qəbul Aktı: ${audit.matchedGrn?.grnNumber || "TAPILMADI"}${
      audit.matchedGrn ? ` (${audit.matchedGrn.warehouseManager})` : ""
    }`,
  });

  for (const line of audit.auditedLines) {
    const tag = `Sətir #${line.lineNumber}`;

    t.push({
      ruleCode: "R5-SKU",
      ruleNameAz: "Semantik SKU uyğunlaşdırma",
      scope: tag,
      result: line.mappedSkuCode ? "PASS" : "WARN",
      detail: line.mappedSkuCode
        ? `"${line.rawDescription}" → ${line.mappedSkuCode} (${
            line.erpName
          }). Bal: ${line.skuMatchScore ?? "-"}/100. Əsas: ${
            line.skuMatchNote ?? "-"
          }`
        : `"${line.rawDescription}" kataloqda tapılmadı — mühasib təsdiqi tələb olunur.`,
    });

    if (line.conversionFactor !== 1 || line.conversionNote) {
      t.push({
        ruleCode: "R5-UOM",
        ruleNameAz: "Ölçü vahidi çevrilməsi",
        scope: tag,
        result: "PASS",
        detail:
          line.conversionNote ||
          `${line.rawQuantity} ${line.rawUnit} × ${line.conversionFactor} = ${line.normalizedQty} ${line.normalizedUnit}`,
      });
    }

    if (line.contractedUnitPriceAzn !== null) {
      t.push({
        ruleCode: "R3-PRICE",
        ruleNameAz: "Müqavilə qiyməti yoxlaması",
        scope: tag,
        result: line.priceOverchargeAzn > 0 ? "FAIL" : "PASS",
        detail: `Faktiki ${line.effectiveBaseUnitPriceAzn.toFixed(
          2
        )} AZN/${line.normalizedUnit} ↔ müqavilə ${line.contractedUnitPriceAzn.toFixed(
          2
        )} AZN/${line.normalizedUnit}`,
        impactAzn: line.priceOverchargeAzn,
      });
    } else {
      t.push({
        ruleCode: "R6-OFFCONTRACT",
        ruleNameAz: "Müqavilə əhatəsi",
        scope: tag,
        result: line.mappedSkuCode ? "WARN" : "SKIP",
        detail: line.mappedSkuCode
          ? `${line.mappedSkuCode} aktiv PO-da yoxdur — qiymət yoxlaması aparıla bilmir.`
          : "SKU təyin edilmədiyi üçün qiymət yoxlaması atlandı.",
      });
    }

    if (line.grnReceivedQty !== null) {
      t.push({
        ruleCode: "R4-QTY",
        ruleNameAz: "Anbar qəbulu yoxlaması",
        scope: tag,
        result: line.qtyShortageBaseUnits > 0 ? "FAIL" : "PASS",
        detail: `Fakturada ${line.normalizedQty} ${line.normalizedUnit} ↔ anbara daxil olan ${line.grnReceivedQty} ${line.normalizedUnit}`,
        impactAzn: line.qtyShortageAzn,
      });
    }
  }

  t.push({
    ruleCode: "R8-DECISION",
    ruleNameAz: "Yekun qərar",
    scope: "Sənəd",
    result: audit.status === "GREEN" ? "PASS" : audit.status === "YELLOW" ? "WARN" : "FAIL",
    detail: `${audit.statusLabelAz} — təsdiqlənən ödəniş ${audit.mathSummary.approvedPayableGrossAzn.toFixed(
      2
    )} AZN (ƏDV daxil), bloklanan ${audit.totalLeakageWithVatAzn.toFixed(2)} AZN.`,
    impactAzn: audit.totalLeakageWithVatAzn,
  });

  return t;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * OKEI (ОКЕИ) unit codes. 1C resolves `БазоваяЕдиница` by its OKEI code, not by
 * the display name, so an Azerbaijani label like "ədəd" still lands on the right
 * classifier entry in a Russian-language 1C base.
 */
const OKEI_UNITS: Record<
  string,
  { code: string; fullNameRu: string; intl: string }
> = {
  ədəd: { code: "796", fullNameRu: "Штука", intl: "PCE" },
  kq: { code: "166", fullNameRu: "Килограмм", intl: "KGM" },
  litr: { code: "112", fullNameRu: "Литр", intl: "LTR" },
  metr: { code: "006", fullNameRu: "Метр", intl: "MTR" },
};

const DEFAULT_OKEI = { code: "796", fullNameRu: "Штука", intl: "PCE" };

/** `<ЗначениеРеквизита>` is CommerceML's sanctioned extension point — any data
 *  the standard has no element for travels here as a name/value pair, and 1C
 *  surfaces it on the document's "Дополнительные реквизиты" tab. */
function requisite(name: string, value: string | number, indent: string): string {
  return `${indent}<ЗначениеРеквизита>
${indent}  <Наименование>${escapeXml(name)}</Наименование>
${indent}  <Значение>${escapeXml(String(value))}</Значение>
${indent}</ЗначениеРеквизита>`;
}

/**
 * Real CommerceML 2.08 — the format 1C:Предприятие 8 actually imports.
 *
 * This file used to carry bespoke Azerbaijani element names (`<Sənəd>`,
 * `<MallarCədvəli>`) under a `КоммерческаяИнформация`-shaped wrapper. It looked
 * like 1C and no 1C base on earth would have accepted it. Element names, their
 * order and the OKEI unit codes below follow the published CommerceML 2
 * document schema, so the output can be dropped into a 1C exchange folder or
 * posted to the standard `/odata` interface unchanged.
 *
 * Everything FakturaGuard-specific — the audit verdict, the blocked amount and
 * the full rule trail — rides in `<ЗначенияРеквизитов>`, which is exactly what
 * that element exists for. A 1C that knows nothing about this product still
 * imports the document; one configured with the matching additional requisites
 * shows the audit trail on the posting.
 */
export function generate1CXml(audit: AuditResult): string {
  const inv = audit.invoice;
  const ms = audit.mathSummary;
  const trail = buildAuditTrail(audit);

  const linesXml = audit.auditedLines
    .map((line) => {
      const okei = OKEI_UNITS[line.normalizedUnit] ?? DEFAULT_OKEI;
      // Document sums stay in the invoice currency (Курс carries the CBAR rate),
      // so the unit price is derived from the recomputed line total — never
      // mixed with the AZN figures, which go in the requisites clearly labelled.
      const unitPrice =
        line.normalizedQty > 0
          ? line.calculatedLineTotal / line.normalizedQty
          : 0;
      const lineVat = (line.calculatedLineTotal * inv.vatRate) / 100;

      const lineRequisites = [
        requisite("FakturaGuard.SətirStatusu", line.lineStatus, "          "),
        requisite(
          "FakturaGuard.TəchizatçıTəsviri",
          line.rawDescription,
          "          "
        ),
        requisite(
          "FakturaGuard.MühasibatHesabı",
          line.glAccount || "205 - Xammal və materiallar",
          "          "
        ),
        requisite(
          "FakturaGuard.SKUUyğunluqBalı",
          line.skuMatchScore ?? "—",
          "          "
        ),
        requisite(
          "FakturaGuard.SKUUyğunluqƏsası",
          line.skuMatchNote ?? "—",
          "          "
        ),
        requisite(
          "FakturaGuard.VahidQiymətAZN",
          line.effectiveBaseUnitPriceAzn.toFixed(4),
          "          "
        ),
      ].join("\n");

      return `      <Товар>
        <Ид>${escapeXml(line.mappedSkuCode || "UNMAPPED")}</Ид>
        <Наименование>${escapeXml(
          line.erpName || line.rawDescription
        )}</Наименование>
        <БазоваяЕдиница Код="${okei.code}" НаименованиеПолное="${
        okei.fullNameRu
      }" МеждународноеСокращение="${okei.intl}">${escapeXml(
        line.normalizedUnit
      )}</БазоваяЕдиница>
        <СтавкиНалогов>
          <СтавкаНалога>
            <Наименование>НДС</Наименование>
            <Ставка>${inv.vatRate}</Ставка>
          </СтавкаНалога>
        </СтавкиНалогов>
        <ЗначенияРеквизитов>
${lineRequisites}
        </ЗначенияРеквизитов>
        <ЦенаЗаЕдиницу>${unitPrice.toFixed(4)}</ЦенаЗаЕдиницу>
        <Количество>${line.normalizedQty}</Количество>
        <Сумма>${line.calculatedLineTotal.toFixed(2)}</Сумма>
        <Единица>${escapeXml(line.normalizedUnit)}</Единица>
        <Коэффициент>1</Коэффициент>
        <Налоги>
          <Налог>
            <Наименование>НДС</Наименование>
            <УчтеноВСумме>false</УчтеноВСумме>
            <Ставка>${inv.vatRate}</Ставка>
            <Сумма>${lineVat.toFixed(2)}</Сумма>
          </Налог>
        </Налоги>
      </Товар>`;
    })
    .join("\n");

  const docRequisites = [
    requisite("FakturaGuard.AuditMühərriki", AUDIT_ENGINE_VERSION, "      "),
    requisite("FakturaGuard.AuditId", audit.auditId, "      "),
    requisite("FakturaGuard.Status", audit.status, "      "),
    requisite("FakturaGuard.StatusMətni", audit.statusLabelAz, "      "),
    requisite("FakturaGuard.ƏsasSənəd.PO", inv.poNumber, "      "),
    requisite(
      "FakturaGuard.ƏsasSənəd.GRN",
      audit.matchedGrn?.grnNumber || inv.grnNumber || "Yoxdur",
      "      "
    ),
    requisite("FakturaGuard.MBMəzənnəsi", ms.cbarRate.toFixed(4), "      "),
    requisite(
      "FakturaGuard.TəsdiqlənənÖdənişAZN",
      ms.approvedPayableGrossAzn.toFixed(2),
      "      "
    ),
    requisite(
      "FakturaGuard.BloklananAZN",
      audit.totalLeakageWithVatAzn.toFixed(2),
      "      "
    ),
    requisite("FakturaGuard.VidDokumenta1C", "ПоступлениеТоваровУслуг", "      "),
    requisite(
      "FakturaGuard.KreditorHesabı",
      "531.01 - Malsatan və podratçılara qısamüddətli kreditor borcları",
      "      "
    ),
    ...trail.map((e, i) =>
      requisite(
        `FakturaGuard.Audit[${String(i + 1).padStart(2, "0")}].${e.ruleCode}`,
        `${e.result} · ${e.ruleNameAz} · ${e.scope} · ${e.detail}${
          e.impactAzn !== undefined && e.impactAzn > 0
            ? ` · təsir ${e.impactAzn.toFixed(2)} AZN`
            : ""
        }`,
        "      "
      )
    ),
  ].join("\n");

  // ДатаФормирования is a date; the full ISO timestamp is kept as a requisite.
  const generatedDate = audit.processedAt.slice(0, 10);

  return `<?xml version="1.0" encoding="UTF-8"?>
<КоммерческаяИнформация ВерсияСхемы="2.08" ДатаФормирования="${escapeXml(
    generatedDate
  )}">
  <Документ>
    <Ид>${escapeXml(audit.auditId)}</Ид>
    <Номер>${escapeXml(inv.invoiceNumber)}</Номер>
    <Дата>${escapeXml(inv.invoiceDate)}</Дата>
    <ХозОперация>Поставка товара</ХозОперация>
    <Роль>Покупатель</Роль>
    <Валюта>${escapeXml(inv.currency)}</Валюта>
    <Курс>${ms.cbarRate.toFixed(4)}</Курс>
    <Сумма>${ms.calculatedGrandTotal.toFixed(2)}</Сумма>
    <Контрагенты>
      <Контрагент>
        <Ид>${escapeXml(inv.supplierVoen)}</Ид>
        <Наименование>${escapeXml(inv.supplierName)}</Наименование>
        <ПолноеНаименование>${escapeXml(inv.supplierName)}</ПолноеНаименование>
        <Роль>Поставщик</Роль>
        <ИНН>${escapeXml(inv.supplierVoen)}</ИНН>
      </Контрагент>
      <Контрагент>
        <Ид>${escapeXml(COMPANY_PROFILE.voen)}</Ид>
        <Наименование>${escapeXml(COMPANY_PROFILE.name)}</Наименование>
        <ПолноеНаименование>${escapeXml(
          COMPANY_PROFILE.name
        )}</ПолноеНаименование>
        <Роль>Покупатель</Роль>
        <ИНН>${escapeXml(COMPANY_PROFILE.voen)}</ИНН>
      </Контрагент>
    </Контрагенты>
    <Комментарий>${escapeXml(
      `FakturaGuard ${audit.status}: ${audit.statusLabelAz}`
    )}</Комментарий>
    <ЗначенияРеквизитов>
${docRequisites}
    </ЗначенияРеквизитов>
    <Товары>
${linesXml}
    </Товары>
    <Налоги>
      <Налог>
        <Наименование>НДС</Наименование>
        <УчтеноВСумме>true</УчтеноВСумме>
        <Сумма>${ms.calculatedVat.toFixed(2)}</Сумма>
      </Налог>
    </Налоги>
  </Документ>
</КоммерческаяИнформация>`;
}

/**
 * Generates Excel / Logo Tiger compatible CSV with UTF-8 BOM (\uFEFF) for Azerbaijani letters
 */
export function generateExcelCsv(audit: AuditResult): string {
  const inv = audit.invoice;
  const headers = [
    "Faktura_No",
    "Tarix",
    "Techizatci",
    "VOEN",
    "PO_No",
    "GRN_Akt_No",
    "Setir_No",
    "Techizatci_Mal_Adi",
    "ERP_SKU_Kodu",
    "ERP_Nomenklatura_Adi",
    "SKU_Uygunluq_Bali",
    "SKU_Uygunluq_Esasi",
    "Muhasibat_Hesabi",
    "Ilkin_Miqdar",
    "Ilkin_Vahid",
    "Normallasdirilmis_Miqdar",
    "ERP_Baza_Vahidi",
    "Vahid_Qiymet_AZN",
    "Muqavile_Qiymeti_AZN",
    "Setir_Cemi",
    "EDV_18_Faiz",
    "Audit_Statusu",
    "Qeyd",
    "Audit_Muherrik_Versiyasi",
  ];

  const escapeCsvCell = (val: string | number | null | undefined): string => {
    const str = val === null || val === undefined ? "" : String(val);
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = audit.auditedLines.map((line) => [
    inv.invoiceNumber,
    inv.invoiceDate,
    inv.supplierName,
    inv.supplierVoen,
    inv.poNumber,
    audit.matchedGrn?.grnNumber || inv.grnNumber || "",
    line.lineNumber,
    line.rawDescription,
    line.mappedSkuCode || "UNMAPPED",
    line.erpName || "",
    line.skuMatchScore !== null ? line.skuMatchScore : "",
    line.skuMatchNote || "",
    line.glAccount || "205",
    line.rawQuantity,
    line.rawUnit,
    line.normalizedQty,
    line.normalizedUnit,
    line.effectiveBaseUnitPriceAzn.toFixed(2),
    line.contractedUnitPriceAzn !== null
      ? line.contractedUnitPriceAzn.toFixed(2)
      : "",
    line.calculatedLineTotal.toFixed(2),
    ((line.calculatedLineTotal * inv.vatRate) / 100).toFixed(2),
    line.lineStatus,
    line.statusNote,
    AUDIT_ENGINE_VERSION,
  ]);

  const csvBody = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ].join("\r\n");

  // Prepend UTF-8 BOM so Microsoft Excel opens Azerbaijani characters cleanly
  return `\uFEFF${csvBody}`;
}

/**
 * Generates SAP S/4HANA (MM-IV) & Odoo REST JSON API Payload
 */
export function generateSapOdooPayload(audit: AuditResult) {
  const inv = audit.invoice;
  return {
    apiVersion: "SAP_S4HANA_MM_IV_2026.1",
    companyCode: "AZ01",
    companyName: COMPANY_PROFILE.name,
    companyTaxId: COMPANY_PROFILE.voen,
    auditMetadata: {
      auditId: audit.auditId,
      processedAt: audit.processedAt,
      auditEngineVersion: AUDIT_ENGINE_VERSION,
      triageStatus: audit.status,
      mathShieldVerified: !audit.mathSummary.hasMathDiscrepancy,
      leakageBlockedAzn: audit.totalLeakageBlockedAzn,
      leakageBlockedWithVatAzn: audit.totalLeakageWithVatAzn,
    },
    header: {
      vendorInvoiceNumber: inv.invoiceNumber,
      postingDate: inv.invoiceDate,
      vendorName: inv.supplierName,
      vendorTaxId: inv.supplierVoen,
      purchaseOrderRef: inv.poNumber,
      goodsReceiptRef: audit.matchedGrn?.grnNumber || inv.grnNumber || null,
      currency: inv.currency,
      exchangeRateCbar: audit.mathSummary.cbarRate,
      netAmount: audit.mathSummary.calculatedSubtotal,
      taxCode: "V8_AZ_VAT_18",
      taxAmount: audit.mathSummary.calculatedVat,
      grossInvoiceAmount: audit.mathSummary.calculatedGrandTotal,
      approvedPaymentGrossAzn: audit.mathSummary.approvedPayableGrossAzn,
      paymentBlockIndicator: audit.status === "RED" ? "B_AUDIT_BLOCK" : "FREE",
    },
    ledgerPostings: audit.auditedLines.map((line) => ({
      itemNumber: line.lineNumber * 10,
      materialSku: line.mappedSkuCode,
      materialDescription: line.erpName || line.rawDescription,
      glAccountDebit: (line.glAccount || "205").split(" ")[0],
      glAccountCredit: "531",
      quantity: line.normalizedQty,
      baseUom: line.normalizedUnit,
      unitPriceAzn: line.effectiveBaseUnitPriceAzn,
      netAmount: line.calculatedLineTotal,
      threeWayMatchStatus: line.lineStatus,
      skuMatchScore: line.skuMatchScore,
      skuMatchReason: line.skuMatchNote,
    })),
    auditTrail: buildAuditTrail(audit).map((e) => ({
      ruleCode: e.ruleCode,
      ruleName: e.ruleNameAz,
      scope: e.scope,
      result: e.result,
      detail: e.detail,
      financialImpactAzn: e.impactAzn ?? 0,
    })),
  };
}
