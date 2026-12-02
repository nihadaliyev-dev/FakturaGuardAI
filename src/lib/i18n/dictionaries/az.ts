/**
 * Azerbaijani — the source of truth for the dictionary shape.
 *
 * No `as const`: leaves must widen to `string` so `ru.ts` and `en.ts` can be
 * typed as `Dictionary` and the compiler reports a missing key instead of a
 * blank label appearing on stage.
 */
export const az = {
  locale: {
    switchLabel: "Dil",
    current: "Aktiv dil",
  },

  common: {
    close: "Bağla",
    copy: "Mətni kopyala",
    copied: "Kopyalandı",
    reset: "Sıfırla",
    supplier: "Təchizatçı",
    price: "Qiymət",
    unitPrice: "Vahid Qiymət",
    quantity: "Miqdar",
    unit: "Ölçü vahidi",
    unitShort: "Ölçü",
    lineTotal: "Sətir cəmi",
    total: "Cəmi",
    subtotal: "Cəmi (ƏDV-siz)",
    vat: "ƏDV",
    vatLabel: "ƏDV",
    taxIdLabel: "VÖEN",
    amountAzn: "Məbləğ (AZN)",
    pieces: "ədəd",
    notSet: "Təyin edilməyib",
    notFound: "tapılmadı",
    none: "Yoxdur",
    document: "Sənəd",
    poShort: "Satınalma Sifarişi (PO)",
    grnShort: "Anbar Qəbul Aktı (GRN)",
    minutesPerInvoice: "dəq/faktura",
  },

  status: {
    GREEN: "YAŞIL (Təsdiq)",
    YELLOW: "SARI (Yoxlama)",
    RED: "QIRMIZI (Blok)",
    decision: "Qərar",
  },

  header: {
    companySystems: "1C:Mühasibatlıq 8.3 · SAP S/4HANA · Logo Tiger",
    modeGroup: "Emal rejimi",
    liveAi: "Canlı AI",
    demo: "Demo",
    noApiKey: "API açarı yoxdur — demo mühərriki işləyəcək",
    demoEngine: "Deterministik demo mühərriki",
    demoEngineName: "Deterministik Demo Mühərriki",
  },

  nav: {
    modules: "Modullar",
    auditLabel: "Faktura emalı",
    auditSubtitle: "3-tərəfli audit və üzləşdirmə",
    composeLabel: "Sənəd qurucusu",
    composeSubtitle: "Səhvin qarşısını əvvəldən al",
    analyticsLabel: "CFO analitika",
    analyticsSubtitle: "ROI, qənaət və STP göstəriciləri",
    proofLabel: "Niyə OCR deyil?",
    proofSubtitle: "İki alqoritm, bir sətir, canlı",
    erpLabel: "ERP baza",
    erpSubtitle: "Sifarişlər, anbar aktları, kataloq",
    badgeNew: "Yeni",
    badgeProof: "Sübut",
    badgeSku: "16 SKU",
  },

  sidebar: {
    tagline: "Avtonom satınalma auditi",
    activePlant: "Aktiv müəssisə",
    blockedFunds: "Bloklanan vəsait",
    docsCount: "{count} sənəd",
    idleHint: "Hələ sızma tutulmayıb. Faktura emalı bölməsindən audit başladın.",
    activeHint:
      "Qiymət şişirtməsi, anbar kəsiri və dublikatlar ödənişdən çıxarıldı.",
    shieldOn: "Riyazi qalxan aktiv",
    engine: "mühərrik {version}",
  },

  substitution: {
    title: "Diqqət: Bu nəticə yüklədiyiniz sənədə aid DEYİL",
    liveFailed:
      "Canlı AI oxunuşu alınmadı — ekranda {invoice} nümunə fakturasının nəticəsi göstərilir, yüklədiyiniz sənədin deyil.",
    demoCache:
      "Demo keşi işə düşdü — ekranda {invoice} nümunə fakturası göstərilir. Yüklədiyiniz sənədi oxumaq üçün «Canlı AI» rejimini seçin.",
  },

  upload: {
    heroTitle:
      "Təchizatçı fakturasını qoyun — agent ödəniləcək məbləği özü hesablayıb qərar versin.",
    heroSubtitle:
      "Sənəd oxunur, mallar zavodun kataloquna bağlanır, bütün məbləğlər sıfırdan yenidən hesablanır və nəticə sifariş, anbar aktı və ödəniş tarixçəsi ilə tutuşdurulur.",
    capMath: "Riyaziyyat",
    capMathDetail: "Saf TypeScript, LLM-siz",
    dropTitle: "Faktura faylı seçin və ya bura sürüşdürün",
    dropHint: "Faylı bura sürüşdürün və ya seçmək üçün klikləyin",
    dropActive: "Buraxın — audit dərhal başlayır",
    samplesTitle: "Hazır sənədlər",
    samplesHint: "Hər biri fərqli bir qərara aparır",
    startAudit: "Auditi başlat",
    downloadHint: "Faylı endirib yuxarıdakı sahəyə sürüşdürə bilərsiniz",
    capReading: "Oxunuş",
    capReadingDetail: "PDF, e-Qaimə, əyri skan, telefon şəkli",
    capLanguages: "Dillər",
    capLanguagesDetail: "Azərbaycan, rus, ingilis",
    capMatching: "Üzləşdirmə",
    capMatchingDetail: "Sifariş + anbar aktı + ödəniş tarixçəsi",
  },

  samples: {
    cleanBadge: "Təsdiq gözlənilir",
    cleanTitle: "Təmiz zavod fakturası",
    cleanSubtitle:
      "Altı sətrin hamısı PO-2026-101 və anbar aktı ilə üst-üstə düşür. Agent insan müdaxiləsi olmadan 1C-yə göndərməlidir.",
    trapBadge: "Blok gözlənilir",
    trapTitle: "Tələ: qiymət şişirtməsi və anbar kəsiri",
    trapSubtitle:
      "Rus dilli sətir, kanistr vahidi, müqavilədən 25 AZN baha rulman və anbara çatmayan 200 bolt. Sızma: 1,490 AZN.",
    yellowBadge: "Mühasib yoxlaması gözlənilir",
    yellowTitle: "Kataloqda olmayan mal",
    yellowSubtitle:
      "Əlyazma qeydli skan. Bir sətir kataloqda tapılmır — agent təxmin etmir, mühasibə ötürür.",
    duplicateBadge: "Blok gözlənilir",
    duplicateTitle: "Təkrar ödəniş cəhdi",
    duplicateSubtitle:
      "INV-2026-0833 noyabrın 20-də artıq ödənilib. Ödənilmiş fakturalar reyestri ilə üzləşdirmə ikinci ödənişi dayandırır.",
  },

  trace: {
    title: "Audit mərhələləri",
    running: "Audit konveyeri işləyir",
    done: "Audit konveyeri tamamlandı",
    progress: "{current} / {total} mərhələ",
    elapsed: "{seconds} san · {total} mərhələ",
    phaseRead: "Oxunuş",
    phaseReadDetail: "Sənəd multimodal olaraq oxunur",
    phaseSku: "SKU və vahid",
    phaseSkuDetail: "AZ/RU/EN adlar kataloqa bağlanır",
    phaseMath: "Riyaziyyat",
    phaseMathDetail: "Bütün məbləğlər yenidən hesablanır",
    phaseMatch: "3-tərəfli üzləşdirmə",
    phaseMatchDetail: "Sifariş və anbar aktı tutuşdurulur",
    phaseDecision: "Qərar",
    phaseDecisionDetail: "Ödəniş təsdiqlənir və ya bloklanır",
  },

  alerts: {
    allClear: "Heç bir qiymət, miqdar və ya riyazi kənarlaşma aşkarlanmadı!",
    allClearDetail:
      "Bütün sətirlər Satınalma Sifarişi (PO), Anbar Qəbul Aktı (GRN) və 18% ƏDV qaydaları ilə 100% üst-üstə düşür.",
    foundIssues: "Aşkar edilmiş uyğunsuzluqlar ({count})",
    lineRef: "Sətir #{line}",
    expectedLabel: "Təsdiqlənmiş (norma)",
    actualLabel: "Fakturada yazılan",
    riskLabel: "Sızma Riski (ƏDV-siz)",
    clickHint: "Sətir üzərinə klikləyərək sənəddə yerini görün",
    critical: "KRİTİK",
    warning: "XƏBƏRDARLIQ",
    info: "MƏLUMAT",
  },

  reviewer: {
    originalDoc: "Orijinal Təchizatçı Sənədi (e-Qaimə / İnvoys)",
    uploadedDoc: "Yüklənmiş faktura sənədi",
    imageTab: "Şəkil",
    eInvoiceNote: "Azərbaycan Respublikası • Elektron Qaimə-Faktura",
    supplierSeller: "Təchizatçı (Satıcı)",
    buyerAndDocs: "Alıcı & Əsas Sənədlər",
    linesTitle: "ERP-yə Hazır Məhsul Sətirləri (Human-in-the-Loop Redaktə)",
    interactive: "İnteraktiv",
    liveTable: "Canlı İnteraktiv Cədvəl",
    editHint:
      "İstənilən xananı (SKU, Miqdar, Qiymət) dəyişdikdə Deterministik Audit anında yenidən hesablanır",
    colOriginalName: "Malın adı (Orijinal)",
    colMapping: "Təchizatçı Yazılışı → ERP SKU",
    colOriginalQty: "İlkin Miqdar",
    colNormalized: "Normallaşmış",
    colCheck: "PO / Anbar Yoxlaması",
    unknownSku: "-- Naməlum SKU --",
    matchScore: "Uyğunluq balı: {score}/100",
    a11ySku: "Sətir {line} ERP SKU",
    a11yQty: "Sətir {line} miqdar",
    a11yPrice: "Sətir {line} vahid qiymət",
    shieldTitle: "Deterministik Riyazi Qalxan (TypeScript Hesablaması)",
    exactSubtotal: "Dəqiq Subtotal (ƏDV-siz)",
    mathOk: "✓ 18% ƏDV və Cəmlər Dəqiqdir",
    mathError: "Riyazi Fərq Aşkarlandı!",
    deviation: "✕ Kənarlaşma",
    fullMatch: "✓ 100% Uyğun",
    subtotalLabel: "ƏDV-siz məbləğ (Subtotal):",
    grandTotalLabel: "YEKUN FAKTURA MƏBLƏĞİ:",
    payableLabel: "Ödənilməli Faktiki Məbləğ",
    blockedLabel: "Bloklanmış Artıq Ödəniş (ƏDV-siz)",
    approvedLabel: "Təsdiqlənmiş Ödəniş (ƏDV daxil)",
    zeroLeakage: "Sıfır maliyyə sızması • 100% Uyğun",
    verdictApproved: "ERP TƏSDİQLƏNDİ",
    verdictReview: "YOXLAMA GÖZLƏYİR",
    verdictBlocked: "ÖDƏNİŞ BLOKLANDI",
    approveAsAccountant: "Mühasib Kimi Təsdiqlə (1-Klik)",
    confirmReading: "Oxunuşu Təsdiqlə",
    confirmReadingBlocked: "Oxunuşu Təsdiqlə ({count} sətirdə SKU seçilməlidir)",
    confirmReadingHint: "Aşağı əminlikli oxunuşları təsdiqləyir",
    matchToPo: "PO & Anbara Uyğunlaşdır (Simulyasiya)",
    matchToPoHint:
      "Qiymət və miqdarı PO müqaviləsi və Anbar Qəbul Aktına uyğunlaşdırıb yenidən yoxlayır",
    createDispute: "Təchizatçıya Etiraz Məktubu Yarat",
    resetInvoice: "İlkin Fakturaya Qaytar",
    newInvoice: "Yeni Faktura Seç",
    unmappedWarning: "{count} sətirdə ERP SKU seçilməyib — cədvəldən seçin",
    exportButton: "1C / SAP / Excel eksport",
    sourceLabel: "Mənbə",
    dateLabel: "Tarix",
    currencyLabel: "Valyuta",
    vatWithRate: "ƏDV ({rate}%):",
    withVatLabel: "18% ƏDV daxil",
    badgeOvercharge: "QİYMƏT AŞIMI",
    badgeShortage: "ANBAR KƏSİRİ",
    badgeConverted: "AI ÇEVRİLMƏ",
    badgeFullMatch: "Tam uyğun",
    exactVat: "Dəqiq ƏDV ({rate}%)",
    grossTotal: "Faktura yekunu (ƏDV daxil)",
    colGlAccount: "Hesab",
    convertedBy: "×{factor} çevrildi",
    poNorm: "PO norma",
    needsReview: "! Yoxlama",
  },

  cfo: {
    title: "Maliyyə Direktoru (CFO) Analitika və ROI Paneli",
    liveUpdate: "Real-vaxt yenilənir",
    auditedInvoices: "Yoxlanılmış Fakturalar",
    blockedLeakage: "Bloklanmış Maliyyə Sızması",
    protectedFunds: "Qorunan Vəsait",
    savedTime: "Qənaət Edilən Mühasib Vaxtı",
    stpRate: "Avto-Təsdiq (STP) Dərəcəsi",
    structureTitle: "Tutulmuş Maliyyə İtkilərinin Strukturu",
    structureHint:
      "Cədvəldəki sətirlərin cəmi (ƏDV-siz, qiymət + anbar + dublikat)",
    catPrice: "Müqavilə qiymət şişirtməsi (PO fərqi)",
    catQty: "Anbar qəbul kəsiri (GRN miqdar fərqi)",
    catDuplicate: "Təkrar (dublikat) faktura ödənişləri",
    catMathVat: "ƏDV və sətir vurma xətaları",
    modelTitle: "İqtisadi Səmərə Modeli — bütün parametrləri dəyişə bilərsiniz",
    formulasTitle: "İstifadə olunan düsturlar (gizli sabit yoxdur)",
    historyTitle: "Son Audit Edilmiş Hesab-Fakturalar (Canlı Tarixçə)",
    sliderInvoices: "Aylıq faktura sayı",
    sliderSpend: "Aylıq satınalma həcmi",
    sliderAvgValue: "Orta faktura məbləği",
    sliderManualMinutes: "Əl ilə emal vaxtı",
    sliderHourlyCost: "Mühasibin saatlıq dəyəri",
    sliderErrorShare: "Xətalı fakturaların payı",
    sliderErrorSize: "Bir xətalı fakturada artıq məbləğ",
    sliderDetection: "Agentin aşkarlama dərəcəsi",
    sliderPlatform: "Platforma xərci",
    outErroneous: "Xətalı faktura sayı",
    outTheoretical: "Nəzəri sızma həcmi",
    outCaught: "Agentin tutduğu sızma",
    outLabour: "Əmək qənaəti",
    outResidual: "Qalıq insan əməyi",
    outSavedTime: "Qənaət edilən vaxt",
    outGross: "Ümumi fayda",
    outPlatformCost: "Platforma + inference xərci",
    outNet: "Xalis aylıq fayda",
    outRoi: "ROI əmsalı",
    outPayback: "Özünüödəmə",
    unitsPerMonth: "{value} ədəd/ay",
    stpAuto: "Avto-təsdiq (STP) dərəcəsi",
    jumpToAudit: "Faktura emalına keç",
    subtitle:
      "AzərSənaye İstehsalat MMC üzrə kreditor borclarının (AP) qorunması və əməliyyat effektivliyi",
    recordCount: "{live} canlı audit + {demo} demo arxiv qeydi",
    newInvoice: "Yeni faktura yoxla",
    auditedThisSession: "+{count} faktura bu sessiyada yoxlanıldı",
    stpDetail: "{green}/{total} faktura insan müdaxiləsi olmadan 1C-yə ötürüldü",
    savedTimeDetail: "{count} faktura × ({manual} dəq − {blended} dəq)",
    hours: "saat",
    applyObservedStp: "Faktiki STP-ni tətbiq et ({pct}%)",
    netYearly: "Xalis illik fayda",
    days: "gün",
    structureBasis:
      "Audit mühərrikinin qaytardığı məbləğlərdən hesablanır — faizlər sabit deyil, cəmi {total} AZN.",
    residualNote:
      "Qalıq insan əməyi avto-təsdiqlənmiş faktura üçün {auto} dəq (1C qeydinin nəzarəti), mühasib yoxlamasına düşən faktura üçün {reviewed} dəq (çıxarış və 3-tərəfli üzləşdirmə artıq hazır olduğu üçün sıfırdan daxiletmədən sürətlidir) qəbul edilir.",
    colPoNumber: "PO №",
    perHour: "AZN/saat",
    perMonthAzn: "AZN/ay",
    hoursPerMonth: "{value} saat/ay",
    aznPerMonth: "{value} AZN/ay",
    minusAznPerMonth: "− {value} AZN/ay",
  },

  composer: {
    title: "Sənəd qurucusu",
    docNumber: "Sənəd №",
    catalogSource: "Kataloq mənbəyi",
    catalogMock: "Daxili ERP kataloqu (demo zavod bazası)",
    linesTitle: "Sənəd sətirləri",
    addLine: "Sətir əlavə et",
    searchPlaceholder: "Mal axtar — AZ və ya RU adı, SKU kodu…",
    fillFromContract: "Müqavilədən doldur",
    change: "dəyiş",
    computedNote: "Hesablanır — əl ilə yazılmır",
    cleanDoc: "Sənəd təmizdir — buraxıla bilər",
    noIssues: "Heç bir uyğunsuzluq yoxdur.",
    blockingCount: "{count} blok — sənəd bu halda yaradıla bilməz",
    warningCount: "{count} xəbərdarlıq — baxılması tövsiyə olunur",
    runAudit: "Audit mühərriki ilə yoxla",
    preventedLabel: "Qarşısı alınan artıq ödəniş",
    a11ySearch: "Sətir {index} üçün mal axtarışı",
    a11yQty: "Sətir {index} miqdarı",
    a11yUnit: "Sətir {index} ölçü vahidi",
    a11yPrice: "Sətir {index} vahid qiyməti",
    a11yRemove: "Sətir {index} sil",
    intro:
      "Mühasib faktura yazmır — malı kataloqdan seçir, qiymət müqavilədən özü gəlir, bütün cəmlər hesablanır. Səhv sonradan tutulmur, heç yaranmır.",
    dateLabel: "Tarix",
    emptyLines:
      "Sətir yoxdur. «Müqavilədən doldur» düyməsi aktiv sifarişin bütün mövqelərini gətirir.",
    preventedNote:
      "Bu sətirlər bu halda buraxılsaydı, artıq ödəniş {amount} AZN olardı.",
    grandTotal: "Yekun",
    sameEngineNote:
      "Eyni mühərrik: təchizatçı fakturasını yoxlayan runDeterministicAudit burada öz sənədimizi yoxlayır.",
    verdictAmounts: "Təsdiqlənən {approved} AZN · bloklanan {blocked} AZN",
    autoSuggests: "Audit mühərriki bunu təklif edir",
    unitPlaceholder: "vahid",
    evidenceContract: "müqavilə",
    evidenceOrder: "sifariş",
    evidenceWarehouse: "anbar",
  },

  guard: {
    SKU_UNRESOLVED: "Kataloqdan mal seçilməyib — sənəd bu sətirlə yaradıla bilməz.",
    QTY_INVALID: "Miqdar sıfırdan böyük olmalıdır.",
    EMPTY_DOCUMENT: "Sənəddə heç bir sətir yoxdur.",
    UNIT_CONVERTED: "Vahid çevrildi: {raw} → {normalized} {unit} ({rule}).",
    PRICE_ABOVE_CONTRACT:
      "Müqavilə qiymətindən yuxarı: {actual} ↔ müqavilədə {expected}.",
    PRICE_ABOVE_CATALOG:
      "Kataloq qiymətindən yuxarı: {actual} ↔ kataloqda {expected}.",
    QTY_ABOVE_PO: "Sifarişdən çox: {actual} ↔ sifarişdə {expected}.",
    QTY_ABOVE_GRN: "Anbar qəbulundan çox: {actual} ↔ qəbul edilən {expected}.",
    OFF_CONTRACT: "Bu mal aktiv sifarişdə yoxdur — müqavilədənkənar alış.",
    fixApplyContractPrice: "Müqavilə qiymətini tətbiq et",
    fixApplyCatalogPrice: "Kataloq qiymətini tətbiq et",
    fixLowerToPo: "Sifariş miqdarına endir",
    fixLowerToGrn: "Anbar miqdarına uyğunlaşdır",
  },

  /**
   * Sentences the audit engine produced, keyed by `AuditAnomaly.i18n.key` and
   * `AgentReasoningStep.i18n.key`. The engine still emits its own Azerbaijani
   * prose for the exports and the audit trail; these are what the screen shows.
   */
  engine: {
    lineMathTitle: "Sətir #{line}: Təchizatçı vurma xətası",
    lineMathDesc:
      "«{desc}» üzrə {qty} × {price} = {expected} {currency} olmalı ikən fakturada {actual} {currency} göstərilib.",
    priceOverchargeTitle: "Qiymət şişirtməsi aşkarlandı ({sku})",
    priceOverchargeDesc:
      "{po} müqaviləsi üzrə «{item}» üçün təsdiqlənmiş vahid qiymət {expected} AZN/{unit} olduğu halda, təchizatçı {actual} AZN/{unit} ({qty} {unit}) hesablayıb.",
    qtyShortageTitle: "Anbar miqdar kəsiri ({sku})",
    qtyShortageDesc:
      "Fakturada {billed} {unit} ({rawQty} {rawUnit}) göstərilib, lakin Anbar Qəbul Aktı ({grn}) üzrə anbara faktiki {received} {unit} daxil olub. {shortage} {unit} çatışmır!",
    offContractTitle: "Müqavilədən kənar mal ({sku})",
    offContractDesc:
      "«{item}» {po} saylı Satınalma Sifarişinin tərkibində yoxdur. Müqavilə qiyməti olmadığı üçün qiymət yoxlaması aparıla bilmir — Satınalma Departamentinin təsdiqi tələb olunur.",
    offContractDescNoGrn:
      "«{item}» {po} saylı Satınalma Sifarişinin tərkibində yoxdur və Anbar Qəbul Aktı üzrə də qeydə alınmayıb. Müqavilə qiyməti olmadığı üçün qiymət yoxlaması aparıla bilmir — Satınalma Departamentinin təsdiqi tələb olunur.",
    invalidQtyTitle: "Yanlış miqdar (sətir #{line})",
    invalidQtyDesc:
      "«{desc}» sətrində miqdar {qty} olaraq göstərilib. Sıfır və ya mənfi miqdarlı sətir ERP-yə göndərilə bilməz.",
    unmappedSkuTitle: "Naməlum məhsul kodu (sətir #{line})",
    unmappedSkuDesc:
      "«{desc}» zavodun ERP SKU kataloqunda avtomatik tapılmadı. Cədvəldən uyğun SKU seçin.",
    lowConfidenceTitle: "Aşağı oxunuş əminliyi ({confidence}%)",
    lowConfidenceDesc:
      "Sətir #{line} («{desc}») üzrə simvol əminliyi 95%-dən aşağıdır.",
    vatErrorTitle: "{rate}% ƏDV hesablama uyğunsuzluğu",
    vatErrorDesc:
      "Deterministik Riyazi Qalxan üzrə {subtotal} {currency} məbləğinin {rate}% ƏDV-si {expected} {currency} etməlidir (fakturada: {actual} {currency}).",
    grandTotalErrorTitle: "Yekun məbləğ riyazi xətası",
    grandTotalErrorDesc:
      "Sətirlərin və ƏDV-nin dəqiq cəmi {expected} {currency} olduğu halda, fakturada {actual} {currency} göstərilib.",
    subtotalErrorTitle: "ƏDV-siz yekun (subtotal) uyğunsuzluğu",
    subtotalErrorDesc:
      "Sətirlərin dəqiq cəmi {expected} {currency} olduğu halda, fakturada ƏDV-siz məbləğ {actual} {currency} göstərilib.",
    duplicateTitle: "Təkrar (dublikat) faktura aşkarlandı!",
    duplicateDesc:
      "{invoice} nömrəli faktura ({supplier}) artıq {paidDate} tarixində ödənilib (ERP sənəd №: {erpDoc}). Təkrar ödəniş dərhal bloklandı!",

    stepVisionTitle:
      "Sənəd oxundu (Multimodal Vision) — 14 sahə və {lines} məhsul sətri çıxarıldı",
    stepVisionDetail:
      "Faktura № {invoice} ({supplier}, VÖEN: {voen}) struktur JSON sxeminə çevrildi.",
    stepSkuTitleConverted:
      "Semantik SKU və ölçü vahidi çevrilməsi aparıldı ({example})",
    stepSkuTitlePlain:
      "Semantik SKU xəritələməsi — {lines} sətir zavod kataloqu ilə uzlaşdırıldı",
    stepSkuDetailConverted:
      "{count} sətirdə çoxdilli ad və qablaşdırma vahidi zavodun ERP baza vahidinə çevrildi.",
    stepSkuDetailPlain:
      "Bütün təchizatçı adları AzərSənaye ERP kataloqundakı SKU kodlarına (205/207 hesabları) bağlandı.",
    stepMathTitle:
      "Deterministik Riyazi Qalxan — {rate}% ƏDV və sətir cəmləri yoxlanıldı",
    stepMathDetailError:
      "Riyazi uyğunsuzluq tapıldı! Dəqiq yekun: {total} {currency}.",
    stepMathDetailOk:
      "Sıfır hallüsinasiya: subtotal {subtotal} {currency} + ƏDV {vat} {currency} = {total} {currency} (100% dəqiq).",
    stepMatchTitle: "3-tərəfli üzləşdirmə — {po} və {grn} ilə tutuşduruldu",
    stepMatchTitleNoGrn:
      "3-tərəfli üzləşdirmə — {po} və anbar reyestri ilə tutuşduruldu",
    stepMatchDetailDuplicate:
      "DİQQƏT: faktura tarixçədə ödənilmiş sənəd ({erpDoc}) ilə üst-üstə düşür!",
    stepMatchDetailCritical:
      "Müqavilə qiymətləri və faktiki Anbar Qəbul Aktı üzrə kənarlaşmalar aşkar edildi.",
    stepMatchDetailOk:
      "Müqavilə qiymətləri, anbardar təsdiqi və təkrar ödəniş bazası üzrə tam uyğunluq təsdiqləndi.",
    stepDecisionTitleRed:
      "Qərar: ödəniş BLOKLANDI — {amount} AZN artıq ödəniş riski aşkarlandı",
    stepDecisionTitleYellow: "Qərar: İNSAN YOXLAMASI — mühasib təsdiqi gözlənilir",
    stepDecisionTitleGreen:
      "Qərar: AVTO-TƏSDİQ — ödənişə və 1C/SAP eksportuna hazırdır",
    stepDecisionDetailRed:
      "Təchizatçıya rəsmi etiraz məktubu (AZ/RU/EN) və düzəliş tələbi avtomatik hazırlandı.",
    stepDecisionDetailYellow:
      "Sarı işarəli sətirləri cədvəldə dəqiqləşdirib təsdiqləyin.",
    stepDecisionDetailGreen: "Təsdiqlənmiş məbləğ: {amount} AZN (ƏDV daxil).",

    verdictLabelGreen: "YAŞIL: ERP-yə hazır (avto-təsdiq)",
    verdictSubtitleGreen:
      "Bütün qiymətlər, anbar miqdarları və 18% ƏDV 100% uyğundur. 1C / SAP eksportuna tam hazırdır.",
    verdictLabelRed: "QIRMIZI: ödəniş bloklandı (maliyyə sızması)",
    verdictSubtitleRed:
      "3-tərəfli audit zamanı {net} AZN (ƏDV ilə {gross} AZN) artıq ödəniş riski aşkarlandı və bloklandı.",
    verdictLabelYellow: "SARI: mühasib yoxlaması tələb olunur",
    verdictSubtitleYellow:
      "Riyazi xəta yoxdur, lakin bəzi sətirlərdə naməlum SKU və ya aşağı oxunuş əminliyi var.",

    notePriceOvercharge: "PO qiymət aşımı: +{amount} AZN",
    noteShortage: "Anbar kəsiri: -{shortage} {unit} ({amount} AZN)",
    noteOffContract: "Müqavilədən kənar mal — satınalma təsdiqi tələb olunur",
    noteInvalidQty: "Miqdar sıfır və ya mənfidir — yoxlama tələb olunur",
    noteUnmappedSku: "ERP SKU tapılmadı — mühasib təsdiqi tələb olunur",
    noteLowConfidence:
      "Aşağı AI əminliyi ({confidence}%) — yoxlama tövsiyə olunur",
    noteFullMatch: "PO və anbar ilə 100% uyğundur",

    matchExactCode: "SKU kodu birbaşa uyğunlaşdı ({sku})",
    matchFullName: "ERP adı tam uyğun gəldi",
    matchAlias: "çoxdilli sinonim: «{alias}»",
    matchPartNumber: "kataloq nömrəsi: {parts}",
    matchPartialWords: "qismən söz uyğunluğu",

    ocrFirstHit:
      "Kataloq sırasında ilk uyğun gələn: «{hit}» alt-sətri tapıldı. Bal hesablanmır, alternativ variantlar yoxlanılmır.",
    ocrNoHit:
      "Heç bir alt-sətir uyğunluğu tapılmadı — şablon əsaslı OCR bu sətri ya boş buraxır, ya da operatorun əl ilə seçdiyi ilk nomenklaturaya yazır.",
    ocrBlobNoSku: "Nomenklatura tapılmadığı üçün çevrilmə aparılmır.",
    ocrBlobHit:
      "«{hit}» açar sözü mətnin istənilən yerində tapıldı → ×{factor} tətbiq edildi (vahidin artıq baza vahidi olub-olmaması yoxlanılmır).",
    ocrBlobNoKeyword:
      "Qablaşdırma açar sözü tapılmadı — miqdar olduğu kimi götürülür.",
  },

  anomaly: {
    PRICE_OVERCHARGE: "Müqavilə qiymətindən yuxarı",
    QTY_SHORTAGE: "Anbar qəbulu ilə kəsir",
    MATH_ERROR: "Sətir vurma xətası",
    VAT_ERROR: "ƏDV hesablama xətası",
    DUPLICATE_INVOICE: "Təkrar (dublikat) faktura",
    UNMAPPED_SKU: "Nomenklatura tanınmadı",
    LOW_CONFIDENCE: "Aşağı oxunuş əminliyi",
    UNIT_CONVERTED: "Ölçü vahidi çevrildi",
    OFF_CONTRACT_ITEM: "Müqavilədənkənar mal",
    INVALID_QUANTITY: "Yanlış miqdar",
  },

  erpDb: {
    title: "Zavodun öz bazası — agentin tutuşdurduğu hər şey açıqdır",
    searchPlaceholder: "SKU kodu və ya AZ/RU/EN ad",
    tabCatalog: "Nomenklatura",
    tabPo: "Satınalma sifarişləri",
    tabGrn: "Anbar qəbul aktları",
    tabPaid: "Ödənilmiş fakturalar",
    colErpName: "ERP Nomenklatura Adı",
    colGl: "Mühasibat Hesabı",
    colContractPrice: "Müqavilə Qiyməti",
    colAliases: "Çoxdilli Sinonimlər (AZ/RU/EN)",
    colConversions: "Çevrilmə Qaydaları",
    colPaidAmount: "Ödənilmiş Məbləğ",
    colPaidDate: "Ödəniş Tarixi",
    colErpDoc: "1C Sənəd №",
    colBasePo: "Əsas PO",
    order: "Sifariş",
    approvedBy: "Təsdiqlədi:",
    cbarRates: "Mərkəzi Bankın məzənnəsi",
    intro:
      "Hər qərar bu dörd mənbəyə əsaslanır: aktiv satınalma sifarişləri, anbardarın imzaladığı qəbul aktları, sənaye nomenklatura kataloqu və artıq ödənilmiş fakturalar reyestri.",
    tabSkus: "SKU kataloqu",
    searchAria: "Kataloqda axtar",
    currencyLabel: "Valyuta",
    colSku: "SKU kodu",
    colItem: "Nomenklatura",
    colBaseUnit: "Baza vahidi",
    colInvoiceNo: "Faktura №",
    received: "Qəbul",
    basedOn: "Əsas",
    standardConversion: "1:1 standart",
  },

  erpExport: {
    title: "Universal ERP İnteqrasiya və Eksport Mərkəzi",
    oneCTitle: "1C:Mühasibatlıq 8.3 — CommerceML 2.08",
    oneCBadge: "Azərbaycanda #1 ERP Standartı",
    oneCStructure: "1C:Mühasibatlıq 8.3 (CommerceML 2.08 / OData)",
    fileSection: "Birbaşa Fayl Endirmə (1C XML & Excel CSV)",
    downloadXml: "1C XML Faylını Endir (.xml)",
    downloadCsv: "Excel / CSV Faylını Endir (.csv)",
    csvNote: "UTF-8 BOM • Azərbaycan Şrift Dəstəyi",
    pushLive: "1C bazasına göndər (OData)",
    pushSimulated: "1C göndərişini yoxla (simulyasiya)",
    pushSection: "1C OData göndərişi & JSON yükü",
    liveConnected: "Canlı 1C bazası qoşulub",
    simulationNotice: "Simulyasiya rejimi — canlı 1C bazası qoşulmayıb",
    jsonNote: "SAP S/4HANA & Odoo üçün eyni auditin JSON yükü",
    auditTrail: "audit jurnalı",
    unposted: "keçirilməmiş",
    noResponse: "Cavab alınmadı.",
    networkError: "Şəbəkə xətası — /api/export-erp cavab vermədi.",
    blockedRed: "Status QIRMIZI olduğu üçün göndəriş bloklandı.",
    subtitle:
      "1C CommerceML 2.08 (XML), Excel / Logo Tiger (UTF-8 CSV) və 1C OData göndərişi",
    trailNotice:
      "Hər üç formatın içində tam audit jurnalı var: icra edilmiş bütün qaydalar, hər sətrin SKU uyğunluq balı və mühərrik versiyası",
    trailNoticeTail:
      ". Bir il sonra sənədi açan auditor ödənişin niyə təsdiqləndiyini və ya bloklandığını heç nəyi yenidən işə salmadan görür.",
    oneCDetailLead: "Standartın öz element adları ilə:",
    oneCDetailMid: ", ÖKEI vahid kodları (796/166/112/006), VÖEN",
    oneCDetailField: "sahəsində. Audit jurnalı",
    oneCDetailTail:
      "daxilində — 1C sənədin «Əlavə rekvizitlər» bölməsində göstərir.",
    csvTitle: "Excel & Logo Tiger ERP (CSV)",
    csvDetail:
      "Microsoft Excel-də «ə, ı, ö, ü, ç, ş, ğ» hərfləri pozulmadan açılan, bütün 3-tərəfli audit statuslarını əks etdirən cədvəl.",
    targetLabel: "Hədəf",
    liveDetailMid: ". Sənəd",
    liveDetailTail: "kimi, keçirilməmiş (Posted=false) yaradılır — son sözü mühasib deyir.",
    simDetailTail:
      "təyin edildikdə bu düymə həqiqi OData sorğusu göndərir. İndi isə yalnız CommerceML faylı hazırlanır — uydurma «200 OK» göstərilmir.",
    postingLine:
      "Müxabirləşmə: Debet 205/206/207, Debet 241 (ƏDV) → Kredit 531.01 · Audit jurnalı ЗначенияРеквизитов-da saxlanıldı.",
    copyJson: "JSON kopyala",
  },

  dispute: {
    title: "Təchizatçıya etiraz məktubu",
    generating: "Etiraz mətni tərtib edilir…",
    letterLanguage: "Məktubun dili",
    supplierLanguage: "Bu təchizatçının yazışma dili",
    channel: "Göndərmə kanalı",
    subject: "Mövzu",
    openEmail: "E-poçtda aç",
    openWhatsapp: "WhatsApp-da aç",
    email: "E-poçt",
    langAz: "Azərbaycan",
    langRu: "Rus",
    langEn: "İngilis",
    blockedSummary: "{amount} AZN ƏDV-siz bloklandı",
    noContact:
      "Bu VÖEN üzrə əlaqə qeydiyyatda yoxdur — məktub hazırdır, ünvanı əl ilə yazmaq lazımdır.",
    referenceLabel: "İstinad",
    noGrn: "GRN yoxdur",
    subjectPrefix: "Mövzu",
  },

  ocr: {
    title: "Niyə bu, sadəcə OCR deyil?",
    labTitle: "Canlı Laboratoriya — bir faktura sətri, iki alqoritm",
    yourLine: "Sizin sətriniz",
    supplierWrote: "Təchizatçının yazdığı mal adı",
    selectedSku: "Seçilən nomenklatura",
    printedTotal: "Fakturada yazılan cəm",
    legacyEngine: "Klassik OCR + Şablon Uyğunluğu",
    legacyShort: "Klassik OCR / Şablon",
    ourEngine: "FakturaGuard Deterministik Mühərrik",
    ourShort: "FakturaGuard AI",
    erpQty: "ERP-ə yazılan miqdar",
    erpLineTotal: "ERP-ə yazılan sətir cəmi",
    recalculated: "Yenidən hesablanmış sətir cəmi",
    result: "Nəticə",
    agree: "Bu sətirdə hər iki alqoritm eyni nəticəni verir.",
    disagree: "Bu sətirdə iki alqoritm fərqli nəticə verir:",
    notFound: "TAPILMADI",
    refuses: "İMTİNA — mühasib yoxlamasına",
    comparisonTitle: "Funksional Müqayisə",
    rowReading: "Sənədin oxunması",
    rowReadingLegacy:
      "Sabit şablon — hər təchizatçı üçün ayrıca zona konfiqurasiyası",
    rowReadingOurs: "Multimodal Vision — şablonsuz, əzik foto və e-Qaimə daxil",
    rowNames: "AZ / RU / EN mal adları",
    rowNamesLegacy: "Hərfi alt-sətir müqayisəsi, diakritika uyğunsuzluğunda itir",
    rowNamesOurs: "Diakritika normallaşdırması + çoxdilli sinonim kataloqu",
    rowUnits: "Ölçü vahidi",
    rowUnitsLegacy:
      "Yazılan vahidi olduğu kimi götürür və ya kor-koranə açar söz axtarır",
    rowUnitsOurs: "Ciddi prioritetli çevrilmə: baza vahidi → vahid → təsvir",
    rowMath: "Riyaziyyat",
    rowMathLegacy: "Fakturadakı rəqəmləri ERP-ə köçürür",
    rowMathOurs: "Hər məbləğ saf TypeScript-də yenidən hesablanır (LLM-siz)",
    rowMatch: "Müqavilə və anbarla üzləşdirmə",
    rowMatchLegacy: "Yoxdur — bu, insan işidir",
    rowMatchOurs: "Avtomatik 3-tərəfli: PO + Anbar Qəbul Aktı + ödəniş tarixçəsi",
    rowUnsure: "Əmin olmadıqda davranış",
    rowUnsureLegacy: "Həmişə bir cavab verir — səhv olsa belə",
    rowUnsureOurs:
      "Baldan aşağı və ya bərabər nəticədə imtina edir → mühasibə ötürür",
    rowTrace: "İzlənə bilənlik",
    rowTraceLegacy: "Oxunuş etibarlılığı faizi (varsa)",
    rowTraceOurs:
      "Eksport sənədinin içində tam audit jurnalı: hər qayda, hər nəticə",
    presetPackaging: "Qablaşdırma tələsi",
    presetPackagingNote:
      "Qablaşdırma sözü sərbəst mətndə görünür, lakin təchizatçı artıq baza vahidində hesab kəsib.",
    presetWrongSku: "Yanlış nomenklatura",
    presetWrongSkuNote:
      "Təsvirdə həm qayka, həm də bolt keçir. Alt-sətir axtarışı kataloqda birinci rast gəldiyini seçir.",
    presetNoise: "OCR səsi və diakritika",
    presetNoiseNote:
      "Skan zamanı «ğ» hərfi «g» kimi oxunub. Hərfi uyğunluq axtaran sistem sətri itirir.",
    presetMath: "Təchizatçının vurma xətası",
    presetMathNote:
      "Sətir cəmi 5 × 130 = 650 olmalıdır, fakturada 680 yazılıb. OCR yazılanı köçürür.",
    rowOutcome: "Nəticə",
    rowOutcomeLegacy: "Daxiletmə sürətlənir, nəzarət insanda qalır",
    rowOutcomeOurs:
      "Ödəniş qərarı verilir: avto-təsdiq, yoxlama və ya blok + etiraz",
    dimensionCol: "Ölçü",
    noMatchNote:
      "Uyğunluq balı həddən aşağıdır və ya iki nomenklatura bərabər bal toplayıb. Sistem təxmin etmir.",
    alreadyBaseNote:
      "Təchizatçı artıq ERP baza vahidində hesab kəsib — çevrilmə tətbiq edilmir.",
    intro:
      "OCR sənədi mətnə çevirir. FakturaGuard sənədi ödəniş qərarına çevirir. Aşağıdakı laboratoriya iddia deyil: hər iki alqoritm elə indi, bu səhifədə, eyni sətir üzərində işləyir. Sol sütun bu layihənin əvvəlki versiyasında işləyən və sonradan düzəldilən alqoritmdir — şablon əsaslı OCR alətlərinin bu gün də istifadə etdiyi məntiq.",
    unitLabel: "Vahid",
    qtyLabel: "Miqdar",
    priceLabel: "Qiymət",
    matchRow: "Müqavilə / anbarla üzləşdirmə",
    notPerformed: "Aparılmır",
    threeWay: "PO + Anbar Qəbul Aktı + ödəniş tarixçəsi",
    ocrTotalNote: "Fakturada nə yazılıbsa, o köçürülür — yoxlanmır.",
    discrepancyNote:
      "Fakturada {printed} AZN yazılıb — {diff} AZN fərq tutuldu.",
    matchesNote: "{qty} × {price} = fakturadakı cəmlə üst-üstə düşür.",
    diffSku: "Nomenklatura",
    diffQty: "Miqdar",
    diffTotalOcr: "Sətir cəmi: OCR fakturadakı {printed} AZN-i köçürür",
    diffTotalOurs: "FakturaGuard {calculated} AZN hesablayır",
    refusedShort: "imtina (insan yoxlaması)",
    notFoundShort: "tapılmadı",
    agreeBody:
      "Sadə, təmiz və düzgün formatlanmış sətirlərdə OCR da işləyir — fərq çətin hallarda, yəni pulun itdiyi yerdə ortaya çıxır. Yuxarıdakı nümunələrdən birini seçin.",
  },
};
