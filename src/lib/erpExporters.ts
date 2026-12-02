import { COMPANY_PROFILE } from "@/data/mockErpDb";
import type { AuditResult } from "@/types/invoice";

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

  return `<?xml version="1.0" encoding="UTF-8"?>
<KommersiyaMəlumatı Versiya="2.08" Формат="1C:Mühasibatlıq_AZ_8.3" YaranmaTarixi="${
    audit.processedAt
  }">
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
      triageStatus: audit.status,
      mathShieldVerified: !audit.mathSummary.hasMathDiscrepancy,
      leakageBlockedAzn: audit.totalLeakageBlockedAzn,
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
    })),
  };
}
