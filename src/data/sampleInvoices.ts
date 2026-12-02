import type { ExtractedInvoice } from "@/types/invoice";

export type SampleScenarioId =
  | "sample-clean"
  | "sample-trap"
  | "sample-duplicate"
  | "sample-yellow";

export interface SampleScenario {
  id: SampleScenarioId;
  badge: string;
  buttonTitle: string;
  buttonSubtitle: string;
  expectedOutcome: "GREEN" | "RED" | "YELLOW";
  invoice: ExtractedInvoice;
}

export const SAMPLE_CLEAN_INVOICE: ExtractedInvoice = {
  invoiceNumber: "INV-2026-0841",
  invoiceDate: "2026-11-29",
  supplierName: "Bakı Metal Təchizat MMC",
  supplierVoen: "1402938471",
  supplierIban: "AZ81KAP000000000001294810024",
  poNumber: "PO-2026-101",
  grnNumber: "GRN-2026-402",
  currency: "AZN",
  subtotal: 9500.0,
  vatRate: 18,
  vatAmount: 1710.0,
  grandTotal: 11210.0,
  sourceType: "sample-clean",
  extractionEngine: "Multimodal Vision + Semantik ERP Xəritələmə",
  lineItems: [
    {
      lineNumber: 1,
      rawDescription: "Polad Lövhə ST37 (4mm) isti yayma",
      rawQuantity: 2500,
      rawUnit: "kq",
      unitPrice: 1.8,
      lineTotal: 4500.0,
      mappedSkuCode: "SKU-3011",
      normalizedQty: 2500,
      normalizedUnit: "kq",
      conversionFactor: 1,
      conversionNote: null,
      confidenceScore: 99,
    },
    {
      lineNumber: 2,
      rawDescription: "Qaynaq Elektrodu ESAB OK 46.00 (5kq paket)",
      rawQuantity: 40,
      rawUnit: "paket",
      unitPrice: 22.5,
      lineTotal: 900.0,
      mappedSkuCode: "SKU-3055",
      normalizedQty: 200,
      normalizedUnit: "kq",
      conversionFactor: 5,
      conversionNote: "40 paket × 5 kq = 200 kq (ERP baza vahidi)",
      confidenceScore: 98,
    },
    {
      lineNumber: 3,
      rawDescription: "Kəsmə Diski Ø230x2.0mm Bosch Professional",
      rawQuantity: 150,
      rawUnit: "ədəd",
      unitPrice: 3.4,
      lineTotal: 510.0,
      mappedSkuCode: "SKU-5018",
      normalizedQty: 150,
      normalizedUnit: "ədəd",
      conversionFactor: 1,
      conversionNote: null,
      confidenceScore: 99,
    },
    {
      lineNumber: 4,
      rawDescription: "Sənaye Qoruyucu Əlcək Nitril (Cüt)",
      rawQuantity: 100,
      rawUnit: "ədəd",
      unitPrice: 4.2,
      lineTotal: 420.0,
      mappedSkuCode: "SKU-6012",
      normalizedQty: 100,
      normalizedUnit: "ədəd",
      conversionFactor: 1,
      conversionNote: null,
      confidenceScore: 97,
    },
    {
      lineNumber: 5,
      rawDescription: "Paslanmaz Polad Boru Ø50mm AISI 304",
      rawQuantity: 120,
      rawUnit: "metr",
      unitPrice: 18.5,
      lineTotal: 2220.0,
      mappedSkuCode: "SKU-3089",
      normalizedQty: 120,
      normalizedUnit: "metr",
      conversionFactor: 1,
      conversionNote: null,
      confidenceScore: 99,
    },
    {
      lineNumber: 6,
      rawDescription: "Antikorroziv Astar Boya Boz (20L vedrə)",
      rawQuantity: 10,
      rawUnit: "vedrə",
      unitPrice: 95.0,
      lineTotal: 950.0,
      mappedSkuCode: "SKU-2095",
      normalizedQty: 200,
      normalizedUnit: "litr",
      conversionFactor: 20,
      conversionNote: "10 vedrə × 20L = 200 litr (ERP baza vahidi)",
      confidenceScore: 98,
    },
  ],
};

export const SAMPLE_TRAP_INVOICE: ExtractedInvoice = {
  invoiceNumber: "INV-2026-0912",
  invoiceDate: "2026-11-30",
  supplierName: "AvroTexnika Supply LLC",
  supplierVoen: "1701122331",
  supplierIban: "AZ19IBAZ38090019449102831105",
  poNumber: "PO-2026-104",
  grnNumber: "GRN-2026-409",
  currency: "AZN",
  subtotal: 11510.0,
  vatRate: 18,
  vatAmount: 2071.8,
  grandTotal: 13581.8,
  sourceType: "sample-trap",
  extractionEngine: "Multimodal Vision + Semantik ERP Xəritələmə",
  lineItems: [
    {
      lineNumber: 1,
      rawDescription: "Масло гидравл. 20л канистр (ISO VG 46)",
      rawQuantity: 5,
      rawUnit: "шт",
      unitPrice: 130.0,
      lineTotal: 650.0,
      mappedSkuCode: "SKU-2041",
      normalizedQty: 100,
      normalizedUnit: "litr",
      conversionFactor: 20,
      conversionNote:
        "RU→AZ Semantik Xəritələmə: 5 шт (20л канистр) → 100 litr",
      confidenceScore: 98,
    },
    {
      lineNumber: 2,
      rawDescription: "Sənaye Rulmanı SKF 6205-2RS (İsveç)",
      rawQuantity: 50,
      rawUnit: "ədəd",
      unitPrice: 145.0,
      lineTotal: 7250.0,
      mappedSkuCode: "SKU-1088",
      normalizedQty: 50,
      normalizedUnit: "ədəd",
      conversionFactor: 1,
      conversionNote: null,
      confidenceScore: 99,
    },
    {
      lineNumber: 3,
      rawDescription: "Metal Bərkidici Bolt M12x40 (Qutu 100 əd)",
      rawQuantity: 20,
      rawUnit: "qutu",
      unitPrice: 120.0,
      lineTotal: 2400.0,
      mappedSkuCode: "SKU-4092",
      normalizedQty: 2000,
      normalizedUnit: "ədəd",
      conversionFactor: 100,
      conversionNote: "20 qutu × 100 ədəd = 2,000 ədəd",
      confidenceScore: 99,
    },
    {
      lineNumber: 4,
      rawDescription: "Siemens Contactor 3RT2026-1BB40 24V DC",
      rawQuantity: 10,
      rawUnit: "pcs",
      unitPrice: 85.0,
      lineTotal: 850.0,
      mappedSkuCode: "SKU-7014",
      normalizedQty: 10,
      normalizedUnit: "ədəd",
      conversionFactor: 1,
      conversionNote: "EN→AZ: pcs → ədəd",
      confidenceScore: 98,
    },
    {
      lineNumber: 5,
      rawDescription: "Ötürücü Qayış Optibelt SPA-1600",
      rawQuantity: 15,
      rawUnit: "ədəd",
      unitPrice: 24.0,
      lineTotal: 360.0,
      mappedSkuCode: "SKU-1094",
      normalizedQty: 15,
      normalizedUnit: "ədəd",
      conversionFactor: 1,
      conversionNote: null,
      confidenceScore: 99,
    },
  ],
};

export const SAMPLE_DUPLICATE_INVOICE: ExtractedInvoice = {
  invoiceNumber: "INV-2026-0833",
  invoiceDate: "2026-11-15",
  supplierName: "AvroTexnika Supply LLC",
  supplierVoen: "1701122331",
  poNumber: "PO-2026-104",
  grnNumber: "GRN-2026-409",
  currency: "AZN",
  subtotal: 5400.0,
  vatRate: 18,
  vatAmount: 972.0,
  grandTotal: 6372.0,
  sourceType: "sample-duplicate",
  extractionEngine: "Multimodal Vision + Dublikat Reyestr Yoxlaması",
  lineItems: [
    {
      lineNumber: 1,
      rawDescription: "Sənaye Rulmanı SKF 6205-2RS",
      rawQuantity: 45,
      rawUnit: "ədəd",
      unitPrice: 120.0,
      lineTotal: 5400.0,
      mappedSkuCode: "SKU-1088",
      normalizedQty: 45,
      normalizedUnit: "ədəd",
      conversionFactor: 1,
      conversionNote: null,
      confidenceScore: 99,
    },
  ],
};

export const SAMPLE_YELLOW_INVOICE: ExtractedInvoice = {
  invoiceNumber: "INV-2026-0944",
  invoiceDate: "2026-12-01",
  supplierName: "Xəzər Elektromexanika ASC",
  supplierVoen: "1500882191",
  poNumber: "PO-2026-102",
  grnNumber: "GRN-2026-405",
  currency: "AZN",
  subtotal: 2660.0,
  vatRate: 18,
  vatAmount: 478.8,
  grandTotal: 3138.8,
  sourceType: "sample-yellow",
  extractionEngine: "Multimodal Vision (Əlyazma Qeydli Skan)",
  lineItems: [
    {
      lineNumber: 1,
      rawDescription: "Təzyiq Sensoru Danfoss MBS 3000 (0-16 bar)",
      rawQuantity: 12,
      rawUnit: "ədəd",
      unitPrice: 195.0,
      lineTotal: 2340.0,
      mappedSkuCode: "SKU-8019",
      normalizedQty: 12,
      normalizedUnit: "ədəd",
      conversionFactor: 1,
      conversionNote: null,
      confidenceScore: 98,
    },
    {
      lineNumber: 2,
      rawDescription: "Xüsusi Kalibrləmə Adapteri G1/2-M20 (Yeni Kataloqsuz)",
      rawQuantity: 8,
      rawUnit: "ədəd",
      unitPrice: 40.0,
      lineTotal: 320.0,
      mappedSkuCode: null,
      normalizedQty: 8,
      normalizedUnit: "ədəd",
      conversionFactor: 1,
      conversionNote: null,
      confidenceScore: 84,
    },
  ],
};

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    id: "sample-clean",
    badge: "Təsdiq gözlənilir",
    buttonTitle: "Təmiz zavod fakturası",
    buttonSubtitle:
      "Altı sətrin hamısı PO-2026-101 və anbar aktı ilə üst-üstə düşür. Agent insan müdaxiləsi olmadan 1C-yə göndərməlidir.",
    expectedOutcome: "GREEN",
    invoice: SAMPLE_CLEAN_INVOICE,
  },
  {
    id: "sample-trap",
    badge: "Blok gözlənilir",
    buttonTitle: "Tələ: qiymət şişirtməsi və anbar kəsiri",
    buttonSubtitle:
      "Rus dilli sətir, kanistr vahidi, müqavilədən 25 AZN baha rulman və anbara çatmayan 200 bolt. Sızma: 1,490 AZN.",
    expectedOutcome: "RED",
    invoice: SAMPLE_TRAP_INVOICE,
  },
  {
    id: "sample-yellow",
    badge: "Mühasib yoxlaması gözlənilir",
    buttonTitle: "Kataloqda olmayan mal",
    buttonSubtitle:
      "Əlyazma qeydli skan. Bir sətir kataloqda tapılmır — agent təxmin etmir, mühasibə ötürür.",
    expectedOutcome: "YELLOW",
    invoice: SAMPLE_YELLOW_INVOICE,
  },
  {
    id: "sample-duplicate",
    badge: "Blok gözlənilir",
    buttonTitle: "Təkrar ödəniş cəhdi",
    buttonSubtitle:
      "INV-2026-0833 noyabrın 20-də artıq ödənilib. Ödənilmiş fakturalar reyestri ilə üzləşdirmə ikinci ödənişi dayandırır.",
    expectedOutcome: "RED",
    invoice: SAMPLE_DUPLICATE_INVOICE,
  },
];

/**
 * Generates an authentic, printable SVG e-Qaimə / Commercial Invoice representation
 * so users can download sample invoice files and re-upload them via Drag & Drop if desired.
 */
export function buildSampleInvoiceSvg(invoice: ExtractedInvoice): string {
  const rowsSvg = invoice.lineItems
    .map((item, idx) => {
      const y = 300 + idx * 36;
      return `
      <rect x="40" y="${y - 22}" width="720" height="34" fill="${
        idx % 2 === 0 ? "#f8fafc" : "#ffffff"
      }" stroke="#e2e8f0" stroke-width="1"/>
      <text x="52" y="${y}" font-family="Arial, sans-serif" font-size="12" fill="#334155">${
        item.lineNumber
      }</text>
      <text x="85" y="${y}" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#0f172a">${escapeXml(
        item.rawDescription
      )}</text>
      <text x="455" y="${y}" font-family="monospace" font-size="12" fill="#0f172a">${
        item.rawQuantity
      } ${escapeXml(item.rawUnit)}</text>
      <text x="565" y="${y}" font-family="monospace" font-size="12" fill="#0f172a">${item.unitPrice.toFixed(
        2
      )}</text>
      <text x="670" y="${y}" font-family="monospace" font-size="12" font-weight="bold" fill="#0f172a">${item.lineTotal.toFixed(
        2
      )}</text>`;
    })
    .join("");

  const footerY = 315 + invoice.lineItems.length * 36;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="${
    footerY + 150
  }" viewBox="0 0 800 ${footerY + 150}">
    <rect width="800" height="${footerY + 150}" fill="#ffffff"/>
    <rect x="24" y="24" width="752" height="${
      footerY + 102
    }" rx="8" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
    <rect x="24" y="24" width="752" height="78" rx="8" fill="#0f172a"/>
    <text x="48" y="60" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="#ffffff">ELEKTRON Qaimə-Faktura / HESAB-FAKTURA</text>
    <text x="48" y="84" font-family="monospace" font-size="13" fill="#93c5fd">Sənəd №: ${escapeXml(
      invoice.invoiceNumber
    )}   |   Tarix: ${escapeXml(invoice.invoiceDate)}   |   Valyuta: ${
    invoice.currency
  }</text>

    <text x="48" y="138" font-family="Arial, sans-serif" font-size="12" fill="#64748b">TƏCHİZATÇI (SATICI):</text>
    <text x="48" y="158" font-family="Arial, sans-serif" font-size="15" font-weight="bold" fill="#0f172a">${escapeXml(
      invoice.supplierName
    )}</text>
    <text x="48" y="178" font-family="monospace" font-size="12" fill="#334155">VÖEN: ${escapeXml(
      invoice.supplierVoen
    )}</text>
    <text x="48" y="196" font-family="monospace" font-size="12" fill="#334155">Müqavilə / PO №: ${escapeXml(
      invoice.poNumber
    )}</text>

    <text x="440" y="138" font-family="Arial, sans-serif" font-size="12" fill="#64748b">ALICI (SİFARİŞÇİ):</text>
    <text x="440" y="158" font-family="Arial, sans-serif" font-size="15" font-weight="bold" fill="#0f172a">AzərSənaye İstehsalat MMC</text>
    <text x="440" y="178" font-family="monospace" font-size="12" fill="#334155">VÖEN: 1300492811</text>
    <text x="440" y="196" font-family="monospace" font-size="12" fill="#334155">Anbar Qəbul Aktı: ${escapeXml(
      invoice.grnNumber || "GRN-Yoxlanılır"
    )}</text>

    <rect x="40" y="242" width="720" height="34" fill="#1e293b"/>
    <text x="52" y="264" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#ffffff">#</text>
    <text x="85" y="264" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#ffffff">Malın / Materialın Adı (Təchizatçı yazılışı)</text>
    <text x="455" y="264" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#ffffff">Miqdar</text>
    <text x="565" y="264" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#ffffff">Vahid Qiymət</text>
    <text x="670" y="264" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#ffffff">Cəmi (${
      invoice.currency
    })</text>

    ${rowsSvg}

    <line x1="450" y1="${footerY}" x2="760" y2="${footerY}" stroke="#94a3b8" stroke-width="1.5"/>
    <text x="460" y="${
      footerY + 26
    }" font-family="Arial, sans-serif" font-size="13" fill="#334155">ƏDV-siz məbləğ (Subtotal):</text>
    <text x="665" y="${
      footerY + 26
    }" font-family="monospace" font-size="14" font-weight="bold" fill="#0f172a">${invoice.subtotal.toFixed(
    2
  )} ${invoice.currency}</text>

    <text x="460" y="${
      footerY + 50
    }" font-family="Arial, sans-serif" font-size="13" fill="#334155">ƏDV (${
    invoice.vatRate
  }%):</text>
    <text x="665" y="${
      footerY + 50
    }" font-family="monospace" font-size="14" font-weight="bold" fill="#0f172a">${invoice.vatAmount.toFixed(
    2
  )} ${invoice.currency}</text>

    <rect x="450" y="${
      footerY + 64
    }" width="310" height="38" rx="6" fill="#0f172a"/>
    <text x="465" y="${
      footerY + 88
    }" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#ffffff">YEKUN ÖDƏNİLƏCƏK:</text>
    <text x="645" y="${
      footerY + 88
    }" font-family="monospace" font-size="15" font-weight="bold" fill="#38bdf8">${invoice.grandTotal.toFixed(
    2
  )} ${invoice.currency}</text>
  </svg>`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
