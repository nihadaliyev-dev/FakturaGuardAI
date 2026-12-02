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
 * Generates authentic 1C:Mühasibatlıq 8.3 (CommerceML / EnterpriseData) XML
 */
export function generate1CXml(audit: AuditResult): string {
  const inv = audit.invoice;
  const linesXml = audit.auditedLines
    .map(
      (line) => `      <Sətir>
        <SətirNömrəsi>${line.lineNumber}</SətirNömrəsi>
        <TəchizatçıAdı>${escapeXml(line.rawDescription)}</TəchizatçıAdı>
        <NomenklaturaKodu>${escapeXml(
          line.mappedSkuCode || "UNMAPPED"
        )}</NomenklaturaKodu>
        <NomenklaturaAdı>${escapeXml(
          line.erpName || line.rawDescription
        )}</NomenklaturaAdı>
        <MühasibatHesabı>${escapeXml(
          line.glAccount || "205 - Xammal və materiallar"
        )}</MühasibatHesabı>
        <Miqdar>${line.normalizedQty}</Miqdar>
        <ÖlçüVahidi>${escapeXml(line.normalizedUnit)}</ÖlçüVahidi>
        <VahidQiymətAZN>${line.effectiveBaseUnitPriceAzn.toFixed(
          4
        )}</VahidQiymətAZN>
        <MəbləğƏDVsiz>${line.calculatedLineTotal.toFixed(2)}</MəbləğƏDVsiz>
        <ƏDVDərəcəsi>${inv.vatRate}%</ƏDVDərəcəsi>
        <ƏDVMəbləği>${(
          (line.calculatedLineTotal * inv.vatRate) /
          100
        ).toFixed(2)}</ƏDVMəbləği>
        <AuditStatusu>${line.lineStatus}</AuditStatusu>
      </Sətir>`
    )
    .join("\n");

  const trail = buildAuditTrail(audit);
  const auditTrailXml = `    <AuditJurnalı MühərrikVersiyası="${escapeXml(
    AUDIT_ENGINE_VERSION
  )}" QaydaSayı="${trail.length}">
${trail
  .map(
    (e) => `      <Qayda kod="${escapeXml(e.ruleCode)}" nəticə="${
      e.result
    }" sahə="${escapeXml(e.scope)}"${
      e.impactAzn !== undefined && e.impactAzn > 0
        ? ` təsirAZN="${e.impactAzn.toFixed(2)}"`
        : ""
    }>
        <Ad>${escapeXml(e.ruleNameAz)}</Ad>
        <Təfərrüat>${escapeXml(e.detail)}</Təfərrüat>
      </Qayda>`
  )
  .join("\n")}
    </AuditJurnalı>`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<KommersiyaMəlumatı Versiya="2.08" Формат="1C:Mühasibatlıq_AZ_8.3" YaranmaTarixi="${
    audit.processedAt
  }" AuditMühərriki="${escapeXml(AUDIT_ENGINE_VERSION)}">
  <Sənəd>
    <İdentifikator>${escapeXml(audit.auditId)}</İdentifikator>
    <SənədNövü>MallarınVəXidmətlərinDaxilOlması</SənədNövü>
    <FakturaNömrəsi>${escapeXml(inv.invoiceNumber)}</FakturaNömrəsi>
    <FakturaTarixi>${escapeXml(inv.invoiceDate)}</FakturaTarixi>
    <ƏsasMüqaviləPO>${escapeXml(inv.poNumber)}</ƏsasMüqaviləPO>
    <AnbarQəbulAktı>${escapeXml(
      audit.matchedGrn?.grnNumber || inv.grnNumber || "Yoxdur"
    )}</AnbarQəbulAktı>
    <Valyuta>${inv.currency}</Valyuta>
    <MBMəzənnəsi>${audit.mathSummary.cbarRate.toFixed(4)}</MBMəzənnəsi>
    <Alıcı>
      <Ad>${escapeXml(COMPANY_PROFILE.name)}</Ad>
      <VÖEN>${COMPANY_PROFILE.voen}</VÖEN>
    </Alıcı>
    <Təchizatçı>
      <Ad>${escapeXml(inv.supplierName)}</Ad>
      <VÖEN>${escapeXml(inv.supplierVoen)}</VÖEN>
      <KreditorHesabı>531.01 - Malsatan və podratçılara qısamüddətli kreditor borcları</KreditorHesabı>
    </Təchizatçı>
    <CəmiƏDVsiz>${audit.mathSummary.calculatedSubtotal.toFixed(2)}</CəmiƏDVsiz>
    <CəmiƏDV18>${audit.mathSummary.calculatedVat.toFixed(2)}</CəmiƏDV18>
    <YekunMəbləğ>${audit.mathSummary.calculatedGrandTotal.toFixed(2)}</YekunMəbləğ>
    <TəsdiqlənmişÖdənişAZN>${audit.mathSummary.approvedPayableGrossAzn.toFixed(
      2
    )}</TəsdiqlənmişÖdənişAZN>
    <FakturaGuardAuditStatusu>${audit.status}</FakturaGuardAuditStatusu>
    <MallarCədvəli>
${linesXml}
    </MallarCədvəli>
${auditTrailXml}
  </Sənəd>
</KommersiyaMəlumatı>`;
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
