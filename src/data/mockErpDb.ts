import type {
  CurrencyCode,
  ErpSku,
  HistoricalInvoice,
  PurchaseOrder,
  WarehouseGrn,
} from "@/types/invoice";

export const COMPANY_PROFILE = {
  name: "AzərSənaye İstehsalat MMC",
  voen: "1300492811",
  address: "Sumqayıt Kimya Sənaye Parkı, Sülh küçəsi 48, AZ5000",
  iban: "AZ44PAHA38090019440002918201",
  bankName: "PAŞA Bank ASC",
  chiefAccountant: "Leyla Məmmədova",
  procurementHead: "Elvin Quliyev",
};

export const CBAR_RATES: Record<CurrencyCode, number> = {
  AZN: 1.0,
  USD: 1.7,
  EUR: 1.845,
  TRY: 0.0495,
};

export const ERP_SKUS: ErpSku[] = [
  {
    skuCode: "SKU-2041",
    erpName: "Hidravlik Yağ ISO VG 46",
    category: "Sürtkü və Hidravlika",
    baseUnit: "litr",
    glAccount: "206 - Yanacaq və sürtkü materialları",
    standardPriceAzn: 6.5,
    aliases: [
      "hidravlik yağ iso 46",
      "масло гидравл. 20л канистр",
      "масло гидравлическое iso 46",
      "hydraulic oil iso 46",
      "tellus s2 mx 46",
    ],
    conversionRules: [
      {
        rawUnitKeywords: ["kanistr", "канистр", "20l", "20л", "vedrə"],
        factorToBase: 20,
        ruleLabel: "1 kanistr (20L) = 20 litr",
      },
      {
        rawUnitKeywords: ["çəllək", "бочка", "barrel", "200l", "200л"],
        factorToBase: 200,
        ruleLabel: "1 çəllək (200L) = 200 litr",
      },
    ],
  },
  {
    skuCode: "SKU-1088",
    erpName: "Sənaye Rulmanı SKF 6205-2RS",
    category: "Mexaniki Ehtiyat Hissələri",
    baseUnit: "ədəd",
    glAccount: "207 - Ehtiyat hissələri",
    standardPriceAzn: 120.0,
    aliases: [
      "sənaye rulmanı skf 6205",
      "skf 6205-2rs",
      "подшипник skf 6205",
      "deep groove ball bearing skf 6205",
      "rulman 6205",
    ],
    conversionRules: [
      {
        rawUnitKeywords: ["qutu (10)", "box-10"],
        factorToBase: 10,
        ruleLabel: "1 qutu = 10 ədəd",
      },
    ],
  },
  {
    skuCode: "SKU-4092",
    erpName: "Metal Bərkidici Bolt M12x40 (Sinklənmiş)",
    category: "Bərkidici Elementlər",
    baseUnit: "ədəd",
    glAccount: "205 - Xammal və materiallar",
    standardPriceAzn: 1.2,
    aliases: [
      "metal bərkidici bolt m12x40",
      "bolt m12x40",
      "болт м12х40 оцинк",
      "hex bolt m12x40 galvanized",
      "m12x40 qutu",
    ],
    conversionRules: [
      {
        rawUnitKeywords: ["qutu", "коробка", "box", "100 əd", "100шт"],
        factorToBase: 100,
        ruleLabel: "1 qutu = 100 ədəd",
      },
      {
        rawUnitKeywords: ["paket (50)", "pack-50"],
        factorToBase: 50,
        ruleLabel: "1 paket = 50 ədəd",
      },
    ],
  },
  {
    skuCode: "SKU-7014",
    erpName: "Kontaktor Siemens 3RT2026-1BB40 (24V DC)",
    category: "Avtomatika və Elektrik",
    baseUnit: "ədəd",
    glAccount: "207 - Ehtiyat hissələri",
    standardPriceAzn: 85.0,
    aliases: [
      "siemens contactor 3rt2026-1bb40",
      "kontaktor siemens 3rt2026",
      "контактор siemens 3rt2026",
      "3rt2026-1bb40",
    ],
    conversionRules: [],
  },
  {
    skuCode: "SKU-1094",
    erpName: "Sənaye Ötürücü Qayışı Optibelt SPA-1600",
    category: "Mexaniki Ehtiyat Hissələri",
    baseUnit: "ədəd",
    glAccount: "207 - Ehtiyat hissələri",
    standardPriceAzn: 24.0,
    aliases: [
      "ötürücü qayış optibelt spa-1600",
      "optibelt spa 1600",
      "ремень приводной spa-1600",
      "v-belt spa-1600",
    ],
    conversionRules: [],
  },
  {
    skuCode: "SKU-3011",
    erpName: "İsti Yayma Polad Lövhə ST37 (4mm)",
    category: "Metal Xammal",
    baseUnit: "kq",
    glAccount: "205 - Xammal və materiallar",
    standardPriceAzn: 1.8,
    aliases: [
      "polad lövhə st37",
      "polad təbəqə 4mm",
      "лист стальной ст3 4мм",
      "steel sheet st37 4mm",
    ],
    conversionRules: [
      {
        rawUnitKeywords: ["ton", "тонна", "mt"],
        factorToBase: 1000,
        ruleLabel: "1 ton = 1,000 kq",
      },
    ],
  },
  {
    skuCode: "SKU-3055",
    erpName: "Qaynaq Elektrodu ESAB OK 46.00 Ø3.2mm",
    category: "Qaynaq Materialları",
    baseUnit: "kq",
    glAccount: "205 - Xammal və materiallar",
    standardPriceAzn: 4.5,
    aliases: [
      "qaynaq elektrodu esab ok 46.00",
      "электроды esab ok 46.00",
      "welding electrode esab ok 46",
    ],
    conversionRules: [
      {
        rawUnitKeywords: ["paket", "пачка", "5kq", "5кг", "pack"],
        factorToBase: 5,
        ruleLabel: "1 paket (5kq) = 5 kq",
      },
    ],
  },
  {
    skuCode: "SKU-5018",
    erpName: "Metal Kəsmə Diski Ø230x2.0mm Bosch",
    category: "Aşındırıcı Alətlər",
    baseUnit: "ədəd",
    glAccount: "205 - Xammal və materiallar",
    standardPriceAzn: 3.4,
    aliases: [
      "kəsmə diski ø230x2.0mm bosch",
      "kəsmə diski 230mm",
      "круг отрезной 230 bosch",
      "cutting disc 230mm bosch",
    ],
    conversionRules: [],
  },
  {
    skuCode: "SKU-6012",
    erpName: "Sənaye Qoruyucu Əlcək Nitril (Cüt)",
    category: "Əməyin Mühafizəsi (Fərdi Mühafizə)",
    baseUnit: "ədəd",
    glAccount: "205 - Xammal və materiallar",
    standardPriceAzn: 4.2,
    aliases: [
      "sənaye qoruyucu əlcək nitril",
      "qoruyucu əlcək",
      "перчатки нитриловые",
      "nitrile safety gloves",
    ],
    conversionRules: [
      {
        rawUnitKeywords: ["dəst (12)", "dozen"],
        factorToBase: 12,
        ruleLabel: "1 dəst = 12 cüt",
      },
    ],
  },
  {
    skuCode: "SKU-3089",
    erpName: "Paslanmaz Polad Boru Ø50x2.0mm AISI 304",
    category: "Metal Xammal",
    baseUnit: "metr",
    glAccount: "205 - Xammal və materiallar",
    standardPriceAzn: 18.5,
    aliases: [
      "paslanmaz polad boru ø50mm aisi 304",
      "труба нержавеющая aisi 304 50мм",
      "stainless steel pipe 50mm aisi 304",
    ],
    conversionRules: [
      {
        rawUnitKeywords: ["boy (6m)", "6m", "хлыст 6м"],
        factorToBase: 6,
        ruleLabel: "1 boy (6m) = 6 metr",
      },
    ],
  },
  {
    skuCode: "SKU-2095",
    erpName: "Antikorroziv Epoksid Astar Boya Boz",
    category: "Kimyəvi və Boya Materialları",
    baseUnit: "litr",
    glAccount: "205 - Xammal və materiallar",
    standardPriceAzn: 4.75,
    aliases: [
      "antikorroziv astar boya boz",
      "epoksid astar",
      "грунт эпоксидный антикоррозийный",
      "anti-corrosive epoxy primer",
    ],
    conversionRules: [
      {
        rawUnitKeywords: ["vedrə", "ведро", "20l", "20л", "pail"],
        factorToBase: 20,
        ruleLabel: "1 vedrə (20L) = 20 litr",
      },
    ],
  },
  {
    skuCode: "SKU-7040",
    erpName: "Güc Kabeli NYY-J 4x16 mm² (Mis)",
    category: "Avtomatika və Elektrik",
    baseUnit: "metr",
    glAccount: "205 - Xammal və materiallar",
    standardPriceAzn: 14.8,
    aliases: [
      "güc kabeli nyy-j 4x16",
      "кабель силовой nyy 4x16",
      "power cable nyy-j 4x16",
    ],
    conversionRules: [
      {
        rawUnitKeywords: ["baraban (100m)", "rulon", "бухта 100м"],
        factorToBase: 100,
        ruleLabel: "1 baraban = 100 metr",
      },
    ],
  },
  {
    skuCode: "SKU-1120",
    erpName: "Pnevmatik Silindr Festo DSBC-63-200",
    category: "Pnevmatika və Hidravlika",
    baseUnit: "ədəd",
    glAccount: "207 - Ehtiyat hissələri",
    standardPriceAzn: 310.0,
    aliases: [
      "pnevmatik silindr festo dsbc-63-200",
      "пневмоцилиндр festo dsbc",
      "festo pneumatic cylinder dsbc-63",
    ],
    conversionRules: [],
  },
  {
    skuCode: "SKU-2062",
    erpName: "Sənaye Reduktor Yağı Mobilgear 600 XP 220",
    category: "Sürtkü və Hidravlika",
    baseUnit: "litr",
    glAccount: "206 - Yanacaq və sürtkü materialları",
    standardPriceAzn: 9.2,
    aliases: [
      "mobilgear 600 xp 220",
      "reduktor yağı 220",
      "масло редукторное mobilgear 220",
    ],
    conversionRules: [
      {
        rawUnitKeywords: ["kanistr", "20l", "20л"],
        factorToBase: 20,
        ruleLabel: "1 kanistr (20L) = 20 litr",
      },
    ],
  },
  {
    skuCode: "SKU-4115",
    erpName: "Altıbucaqlı Qayka M12 DIN 934 (Sinklənmiş)",
    category: "Bərkidici Elementlər",
    baseUnit: "ədəd",
    glAccount: "205 - Xammal və materiallar",
    standardPriceAzn: 0.35,
    aliases: [
      "qayka m12 din 934",
      "гайка м12 din 934",
      "hex nut m12 din 934",
    ],
    conversionRules: [
      {
        rawUnitKeywords: ["qutu", "box", "200 əd"],
        factorToBase: 200,
        ruleLabel: "1 qutu = 200 ədəd",
      },
    ],
  },
  {
    skuCode: "SKU-8019",
    erpName: "Təzyiq Sensoru Danfoss MBS 3000 (0-16 bar)",
    category: "Avtomatika və Elektrik",
    baseUnit: "ədəd",
    glAccount: "207 - Ehtiyat hissələri",
    standardPriceAzn: 195.0,
    aliases: [
      "danfoss mbs 3000",
      "təzyiq sensoru danfoss",
      "датчик давления danfoss mbs 3000",
    ],
    conversionRules: [],
  },
];

export const PURCHASE_ORDERS: PurchaseOrder[] = [
  {
    poNumber: "PO-2026-101",
    poDate: "2026-11-18",
    supplierName: "Bakı Metal Təchizat MMC",
    supplierVoen: "1402938471",
    currency: "AZN",
    deliveryLocation: "Mərkəzi Xammal Anbarı №1 (Sumqayıt)",
    paymentTerms: "Köçürmə — 15 təqvim günü",
    status: "ACTIVE",
    contractedItems: [
      {
        skuCode: "SKU-3011",
        erpName: "İsti Yayma Polad Lövhə ST37 (4mm)",
        orderedQty: 2500,
        unit: "kq",
        contractedUnitPrice: 1.8,
      },
      {
        skuCode: "SKU-3055",
        erpName: "Qaynaq Elektrodu ESAB OK 46.00 Ø3.2mm",
        orderedQty: 200,
        unit: "kq",
        contractedUnitPrice: 4.5,
      },
      {
        skuCode: "SKU-5018",
        erpName: "Metal Kəsmə Diski Ø230x2.0mm Bosch",
        orderedQty: 150,
        unit: "ədəd",
        contractedUnitPrice: 3.4,
      },
      {
        skuCode: "SKU-6012",
        erpName: "Sənaye Qoruyucu Əlcək Nitril (Cüt)",
        orderedQty: 100,
        unit: "ədəd",
        contractedUnitPrice: 4.2,
      },
      {
        skuCode: "SKU-3089",
        erpName: "Paslanmaz Polad Boru Ø50x2.0mm AISI 304",
        orderedQty: 120,
        unit: "metr",
        contractedUnitPrice: 18.5,
      },
      {
        skuCode: "SKU-2095",
        erpName: "Antikorroziv Epoksid Astar Boya Boz",
        orderedQty: 200,
        unit: "litr",
        contractedUnitPrice: 4.75,
      },
    ],
  },
  {
    poNumber: "PO-2026-104",
    poDate: "2026-11-22",
    supplierName: "AvroTexnika Supply LLC",
    supplierVoen: "1701122331",
    currency: "AZN",
    deliveryLocation: "Mexaniki Təmir və Ehtiyat Hissələri Anbarı №3",
    paymentTerms: "Köçürmə — Faktura təsdiqindən sonra 10 gün",
    status: "ACTIVE",
    contractedItems: [
      {
        skuCode: "SKU-2041",
        erpName: "Hidravlik Yağ ISO VG 46",
        orderedQty: 100,
        unit: "litr",
        contractedUnitPrice: 6.5,
      },
      {
        skuCode: "SKU-1088",
        erpName: "Sənaye Rulmanı SKF 6205-2RS",
        orderedQty: 50,
        unit: "ədəd",
        contractedUnitPrice: 120.0,
      },
      {
        skuCode: "SKU-4092",
        erpName: "Metal Bərkidici Bolt M12x40 (Sinklənmiş)",
        orderedQty: 2000,
        unit: "ədəd",
        contractedUnitPrice: 1.2,
      },
      {
        skuCode: "SKU-7014",
        erpName: "Kontaktor Siemens 3RT2026-1BB40 (24V DC)",
        orderedQty: 10,
        unit: "ədəd",
        contractedUnitPrice: 85.0,
      },
      {
        skuCode: "SKU-1094",
        erpName: "Sənaye Ötürücü Qayışı Optibelt SPA-1600",
        orderedQty: 15,
        unit: "ədəd",
        contractedUnitPrice: 24.0,
      },
    ],
  },
  {
    poNumber: "PO-2026-102",
    poDate: "2026-11-19",
    supplierName: "Xəzər Elektromexanika ASC",
    supplierVoen: "1500882191",
    currency: "AZN",
    deliveryLocation: "Avtomatika və Energetika Anbarı №2",
    paymentTerms: "Köçürmə — 30 təqvim günü",
    status: "ACTIVE",
    contractedItems: [
      {
        skuCode: "SKU-7040",
        erpName: "Güc Kabeli NYY-J 4x16 mm² (Mis)",
        orderedQty: 500,
        unit: "metr",
        contractedUnitPrice: 14.8,
      },
      {
        skuCode: "SKU-8019",
        erpName: "Təzyiq Sensoru Danfoss MBS 3000 (0-16 bar)",
        orderedQty: 12,
        unit: "ədəd",
        contractedUnitPrice: 195.0,
      },
    ],
  },
  {
    poNumber: "PO-2026-103",
    poDate: "2026-11-20",
    supplierName: "Bosphorus Endüstriyel Makina A.Ş.",
    supplierVoen: "9900412081",
    currency: "USD",
    deliveryLocation: "Mərkəzi Xammal Anbarı №1 (Sumqayıt)",
    paymentTerms: "Beynəlxalq köçürmə (SWIFT) — CPT Bakı",
    status: "PARTIAL",
    contractedItems: [
      {
        skuCode: "SKU-1120",
        erpName: "Pnevmatik Silindr Festo DSBC-63-200",
        orderedQty: 8,
        unit: "ədəd",
        contractedUnitPrice: 180.0, // USD
      },
      {
        skuCode: "SKU-2062",
        erpName: "Sənaye Reduktor Yağı Mobilgear 600 XP 220",
        orderedQty: 160,
        unit: "litr",
        contractedUnitPrice: 5.4, // USD
      },
    ],
  },
];

export const WAREHOUSE_GRNS: WarehouseGrn[] = [
  {
    grnNumber: "GRN-2026-402",
    poNumber: "PO-2026-101",
    receivedDate: "2026-11-25",
    warehouseManager: "Kamran Əliyev (Baş Anbardar)",
    warehouseName: "Mərkəzi Xammal Anbarı №1",
    items: [
      {
        skuCode: "SKU-3011",
        erpName: "İsti Yayma Polad Lövhə ST37 (4mm)",
        orderedQty: 2500,
        receivedQty: 2500,
        unit: "kq",
        inspectionNote: "Tam həcmdə, tərəzi aktı №T-882 ilə təsdiqləndi",
      },
      {
        skuCode: "SKU-3055",
        erpName: "Qaynaq Elektrodu ESAB OK 46.00 Ø3.2mm",
        orderedQty: 200,
        receivedQty: 200,
        unit: "kq",
        inspectionNote: "40 qapalı zavod paketi × 5 kq = 200 kq",
      },
      {
        skuCode: "SKU-5018",
        erpName: "Metal Kəsmə Diski Ø230x2.0mm Bosch",
        orderedQty: 150,
        receivedQty: 150,
        unit: "ədəd",
        inspectionNote: "Zədəsiz təhvil alındı",
      },
      {
        skuCode: "SKU-6012",
        erpName: "Sənaye Qoruyucu Əlcək Nitril (Cüt)",
        orderedQty: 100,
        receivedQty: 100,
        unit: "ədəd",
        inspectionNote: "Keyfiyyət sertifikatı əlavə olunub",
      },
      {
        skuCode: "SKU-3089",
        erpName: "Paslanmaz Polad Boru Ø50x2.0mm AISI 304",
        orderedQty: 120,
        receivedQty: 120,
        unit: "metr",
        inspectionNote: "20 boy × 6 metr = 120 metr",
      },
      {
        skuCode: "SKU-2095",
        erpName: "Antikorroziv Epoksid Astar Boya Boz",
        orderedQty: 200,
        receivedQty: 200,
        unit: "litr",
        inspectionNote: "10 vedrə × 20 litr = 200 litr",
      },
    ],
  },
  {
    grnNumber: "GRN-2026-409",
    poNumber: "PO-2026-104",
    receivedDate: "2026-11-28",
    warehouseManager: "Rəşad Hüseynov (Anbardar — Anbar №3)",
    warehouseName: "Mexaniki Təmir və Ehtiyat Hissələri Anbarı №3",
    items: [
      {
        skuCode: "SKU-2041",
        erpName: "Hidravlik Yağ ISO VG 46",
        orderedQty: 100,
        receivedQty: 100,
        unit: "litr",
        inspectionNote: "5 ədəd 20L kanistr = 100 litr tam qəbul edildi",
      },
      {
        skuCode: "SKU-1088",
        erpName: "Sənaye Rulmanı SKF 6205-2RS",
        orderedQty: 50,
        receivedQty: 50,
        unit: "ədəd",
        inspectionNote: "50 ədəd orijinal qablaşdırmada qəbul edildi",
      },
      {
        skuCode: "SKU-4092",
        erpName: "Metal Bərkidici Bolt M12x40 (Sinklənmiş)",
        orderedQty: 2000,
        receivedQty: 1800,
        unit: "ədəd",
        inspectionNote:
          "DİQQƏT: 20 qutu əvəzinə faktiki 18 qutu (1,800 ədəd) gəlib. 2 qutu (200 ədəd) çatışmır — Akt №K-19 tərtib edildi!",
      },
      {
        skuCode: "SKU-7014",
        erpName: "Kontaktor Siemens 3RT2026-1BB40 (24V DC)",
        orderedQty: 10,
        receivedQty: 10,
        unit: "ədəd",
        inspectionNote: "Tam sayda qəbul edildi",
      },
      {
        skuCode: "SKU-1094",
        erpName: "Sənaye Ötürücü Qayışı Optibelt SPA-1600",
        orderedQty: 15,
        receivedQty: 15,
        unit: "ədəd",
        inspectionNote: "Tam sayda qəbul edildi",
      },
    ],
  },
  {
    grnNumber: "GRN-2026-405",
    poNumber: "PO-2026-102",
    receivedDate: "2026-11-24",
    warehouseManager: "Orxan Məlikov (Anbardar — Anbar №2)",
    warehouseName: "Avtomatika və Energetika Anbarı №2",
    items: [
      {
        skuCode: "SKU-7040",
        erpName: "Güc Kabeli NYY-J 4x16 mm² (Mis)",
        orderedQty: 500,
        receivedQty: 500,
        unit: "metr",
        inspectionNote: "5 baraban × 100m = 500m tam qəbul edildi",
      },
      {
        skuCode: "SKU-8019",
        erpName: "Təzyiq Sensoru Danfoss MBS 3000 (0-16 bar)",
        orderedQty: 12,
        receivedQty: 12,
        unit: "ədəd",
        inspectionNote: "Kalibrləmə pasportları yoxlanıldı",
      },
    ],
  },
  {
    grnNumber: "GRN-2026-407",
    poNumber: "PO-2026-103",
    receivedDate: "2026-11-27",
    warehouseManager: "Kamran Əliyev (Baş Anbardar)",
    warehouseName: "Mərkəzi Xammal Anbarı №1",
    items: [
      {
        skuCode: "SKU-1120",
        erpName: "Pnevmatik Silindr Festo DSBC-63-200",
        orderedQty: 8,
        receivedQty: 8,
        unit: "ədəd",
        inspectionNote: "Gömrük bəyannaməsi №GB-44912 üzrə qəbul edildi",
      },
      {
        skuCode: "SKU-2062",
        erpName: "Sənaye Reduktor Yağı Mobilgear 600 XP 220",
        orderedQty: 160,
        receivedQty: 160,
        unit: "litr",
        inspectionNote: "8 kanistr × 20L = 160 litr",
      },
    ],
  },
];

export const HISTORICAL_INVOICES: HistoricalInvoice[] = [
  {
    invoiceNumber: "INV-2026-0790",
    supplierName: "Bakı Metal Təchizat MMC",
    supplierVoen: "1402938471",
    poNumber: "PO-2026-089",
    invoiceDate: "2026-11-04",
    paidDate: "2026-11-12",
    totalAmountAzn: 18450.0,
    erpDocNumber: "1C-DOC-008812",
  },
  {
    invoiceNumber: "INV-2026-0815",
    supplierName: "Xəzər Elektromexanika ASC",
    supplierVoen: "1500882191",
    poNumber: "PO-2026-102",
    invoiceDate: "2026-11-25",
    paidDate: "2026-11-28",
    totalAmountAzn: 11493.2,
    erpDocNumber: "1C-DOC-008904",
  },
  {
    invoiceNumber: "INV-2026-0833",
    supplierName: "AvroTexnika Supply LLC",
    supplierVoen: "1701122331",
    poNumber: "PO-2026-094",
    invoiceDate: "2026-11-15",
    paidDate: "2026-11-21",
    totalAmountAzn: 6372.0,
    erpDocNumber: "1C-DOC-008871",
  },
];

/**
 * Supplier contact register, keyed by VÖEN.
 *
 * Without this the dispute letter opened a mail client with an empty "To:"
 * field, which is where the autonomy story quietly died — the agent drafted a
 * letter a human still had to address. `correspondenceLang` records which
 * language that supplier's accounts department actually reads, so the generator
 * can open on the right draft instead of defaulting to Azerbaijani for a Turkish
 * or international vendor.
 */
export interface SupplierContact {
  voen: string;
  name: string;
  accountsEmail: string;
  phone: string;
  contactPerson: string;
  correspondenceLang: "az" | "ru" | "en";
}

export const SUPPLIER_CONTACTS: SupplierContact[] = [
  {
    voen: "1402938471",
    name: "Bakı Metal Təchizat MMC",
    accountsEmail: "mohasibat@bakimetal.az",
    phone: "+994 12 565 84 20",
    contactPerson: "Rəşad Əliyev",
    correspondenceLang: "az",
  },
  {
    voen: "1701122331",
    name: "AvroTexnika Supply LLC",
    accountsEmail: "finance@avrotexnika.com",
    phone: "+994 12 447 19 03",
    contactPerson: "Игорь Ковалёв",
    correspondenceLang: "ru",
  },
  {
    voen: "1500882191",
    name: "Xəzər Elektromexanika ASC",
    accountsEmail: "hesablar@xezerem.az",
    phone: "+994 18 642 77 15",
    contactPerson: "Nigar Həsənova",
    correspondenceLang: "az",
  },
  {
    voen: "9900412081",
    name: "Bosphorus Endüstriyel Makina A.Ş.",
    accountsEmail: "muhasebe@bosphorusmakina.com.tr",
    phone: "+90 216 540 22 88",
    contactPerson: "Kemal Doğan",
    correspondenceLang: "en",
  },
];

export function findSupplierContact(
  voen: string
): SupplierContact | null {
  return (
    SUPPLIER_CONTACTS.find((c) => c.voen === voen.replace(/\s/g, "")) ?? null
  );
}
