import type { Dictionary } from "../index";

/**
 * English.
 *
 * Accounting terms use the international AP vocabulary a judge or a foreign
 * auditor would expect: ƏDV → VAT, VÖEN → TIN, PO stays PO, GRN stays GRN.
 */
export const en: Dictionary = {
  locale: {
    switchLabel: "Language",
    current: "Current language",
  },

  common: {
    close: "Close",
    copy: "Copy text",
    copied: "Copied",
    reset: "Reset",
    supplier: "Supplier",
    price: "Price",
    unitPrice: "Unit price",
    quantity: "Quantity",
    unit: "Unit of measure",
    unitShort: "Unit",
    lineTotal: "Line total",
    total: "Total",
    subtotal: "Subtotal (excl. VAT)",
    vat: "VAT",
    vatLabel: "VAT",
    taxIdLabel: "TIN",
    amountAzn: "Amount (AZN)",
    pieces: "pcs",
    notSet: "Not set",
    notFound: "not found",
    none: "None",
    document: "Document",
    poShort: "Purchase Order (PO)",
    grnShort: "Goods Receipt Note (GRN)",
    minutesPerInvoice: "min/invoice",
  },

  status: {
    GREEN: "GREEN (Approved)",
    YELLOW: "YELLOW (Review)",
    RED: "RED (Blocked)",
    decision: "Decision",
  },

  header: {
    companySystems: "1C:Accounting 8.3 · SAP S/4HANA · Logo Tiger",
    modeGroup: "Processing mode",
    liveAi: "Live AI",
    demo: "Demo",
    noApiKey: "No API key — the demo engine will run",
    demoEngine: "Deterministic demo engine",
    demoEngineName: "Deterministic demo engine",
  },

  nav: {
    modules: "Modules",
    auditLabel: "Invoice processing",
    auditSubtitle: "Three-way audit and matching",
    composeLabel: "Document composer",
    composeSubtitle: "Stop the error before it happens",
    analyticsLabel: "CFO analytics",
    analyticsSubtitle: "ROI, savings and STP metrics",
    proofLabel: "Why not OCR?",
    proofSubtitle: "Two algorithms, one line, live",
    erpLabel: "ERP database",
    erpSubtitle: "Orders, receipt notes, catalogue",
    badgeNew: "New",
    badgeProof: "Proof",
    badgeSku: "16 SKUs",
  },

  sidebar: {
    tagline: "Autonomous procurement audit",
    activePlant: "Active plant",
    blockedFunds: "Funds blocked",
    docsCount: "{count} documents",
    idleHint:
      "No leakage caught yet. Start an audit from the Invoice processing module.",
    activeHint:
      "Price overcharges, warehouse shortages and duplicates removed from payment.",
    shieldOn: "Math shield active",
    engine: "engine {version}",
  },

  substitution: {
    title: "Warning: this result does NOT describe the document you uploaded",
    liveFailed:
      "Live AI extraction failed — the screen shows the result for sample invoice {invoice}, not your document.",
    demoCache:
      "The demo cache fired — the screen shows sample invoice {invoice}. Select “Live AI” mode to read your own document.",
  },

  upload: {
    heroTitle:
      "Lay a supplier invoice down — the agent works out what is payable and rules on it.",
    heroSubtitle:
      "The document is read, items are bound to the plant's catalogue, every amount is recomputed from scratch, and the result is reconciled against the purchase order, the goods receipt note and the payment history.",
    capMath: "Arithmetic",
    capMathDetail: "Pure TypeScript, no LLM",
    dropTitle: "Choose an invoice file or drop it here",
    dropHint: "Drop a file here, or click to choose one",
    dropActive: "Release — the audit starts immediately",
    samplesTitle: "Ready-made documents",
    samplesHint: "Each one leads to a different verdict",
    startAudit: "Start audit",
    downloadHint: "You can download the file and drop it into the area above",
    capReading: "Reading",
    capReadingDetail: "PDF, e-invoice, skewed scan, phone photo",
    capLanguages: "Languages",
    capLanguagesDetail: "Azerbaijani, Russian, English",
    capMatching: "Matching",
    capMatchingDetail: "Purchase order + receipt note + payment history",
  },

  samples: {
    cleanBadge: "Approval expected",
    cleanTitle: "Clean plant invoice",
    cleanSubtitle:
      "All six lines agree with PO-2026-101 and the goods receipt note. The agent should post it to 1C with no human involvement.",
    trapBadge: "Block expected",
    trapTitle: "The trap: price overcharge and warehouse shortage",
    trapSubtitle:
      "A Russian line, a canister unit, a bearing 25 AZN above contract, and 200 bolts that never reached the warehouse. Leakage: 1,490 AZN.",
    yellowBadge: "Accountant review expected",
    yellowTitle: "Item missing from the catalogue",
    yellowSubtitle:
      "A scan with a handwritten note. One line is not in the catalogue — the agent does not guess, it hands off to an accountant.",
    duplicateBadge: "Block expected",
    duplicateTitle: "Duplicate payment attempt",
    duplicateSubtitle:
      "INV-2026-0833 was already paid on 20 November. Matching against the paid-invoice register stops the second payment.",
  },

  trace: {
    title: "Audit phases",
    running: "Audit pipeline running",
    done: "Audit pipeline complete",
    progress: "phase {current} of {total}",
    elapsed: "{seconds} s · {total} phases",
    phaseRead: "Reading",
    phaseReadDetail: "The document is read multimodally",
    phaseSku: "SKU and units",
    phaseSkuDetail: "AZ/RU/EN names are bound to the catalogue",
    phaseMath: "Arithmetic",
    phaseMathDetail: "Every amount is recomputed from scratch",
    phaseMatch: "Three-way match",
    phaseMatchDetail: "Purchase order and receipt note are reconciled",
    phaseDecision: "Decision",
    phaseDecisionDetail: "Payment is approved or blocked",
  },

  alerts: {
    allClear: "No price, quantity or arithmetic deviation detected!",
    allClearDetail:
      "Every line agrees 100% with the purchase order (PO), the goods receipt note (GRN) and the 18% VAT rules.",
    foundIssues: "Discrepancies found ({count})",
    lineRef: "Line #{line}",
    expectedLabel: "Approved (expected)",
    actualLabel: "Stated on the invoice",
    riskLabel: "Leakage risk (excl. VAT)",
    clickHint: "Click a row to see where it sits in the document",
    critical: "CRITICAL",
    warning: "WARNING",
    info: "INFO",
  },

  reviewer: {
    originalDoc: "Original supplier document (e-invoice)",
    uploadedDoc: "Uploaded invoice document",
    imageTab: "Image",
    eInvoiceNote: "Republic of Azerbaijan • Electronic invoice",
    supplierSeller: "Supplier (Seller)",
    buyerAndDocs: "Buyer & source documents",
    linesTitle: "ERP-ready line items (human-in-the-loop editing)",
    interactive: "Interactive",
    liveTable: "Live interactive table",
    editHint:
      "Change any cell (SKU, quantity, price) and the deterministic audit recomputes instantly",
    colOriginalName: "Item name (original)",
    colMapping: "Supplier wording → ERP SKU",
    colOriginalQty: "Original quantity",
    colNormalized: "Normalised",
    colCheck: "PO / warehouse check",
    unknownSku: "-- Unknown SKU --",
    matchScore: "Match score: {score}/100",
    a11ySku: "Line {line} ERP SKU",
    a11yQty: "Line {line} quantity",
    a11yPrice: "Line {line} unit price",
    shieldTitle: "Deterministic math shield (TypeScript computation)",
    exactSubtotal: "Exact subtotal (excl. VAT)",
    mathOk: "✓ 18% VAT and totals are exact",
    mathError: "Arithmetic discrepancy detected!",
    deviation: "✕ Deviation",
    fullMatch: "✓ 100% match",
    subtotalLabel: "Amount excl. VAT (subtotal):",
    grandTotalLabel: "INVOICE GRAND TOTAL:",
    payableLabel: "Actual amount payable",
    blockedLabel: "Blocked overpayment (excl. VAT)",
    approvedLabel: "Approved payment (incl. VAT)",
    zeroLeakage: "Zero financial leakage • 100% match",
    verdictApproved: "APPROVED FOR ERP",
    verdictReview: "AWAITING REVIEW",
    verdictBlocked: "PAYMENT BLOCKED",
    approveAsAccountant: "Approve as accountant (one click)",
    confirmReading: "Confirm extraction",
    confirmReadingBlocked: "Confirm extraction ({count} lines still need a SKU)",
    confirmReadingHint: "Confirms the low-confidence readings",
    matchToPo: "Align to PO & warehouse (simulation)",
    matchToPoHint:
      "Aligns price and quantity to the PO contract and the goods receipt note, then re-checks",
    createDispute: "Draft supplier dispute letter",
    resetInvoice: "Revert to original invoice",
    newInvoice: "Choose a new invoice",
    unmappedWarning: "{count} lines have no ERP SKU — choose one in the table",
    exportButton: "Export to 1C / SAP / Excel",
    sourceLabel: "Source",
    dateLabel: "Date",
    currencyLabel: "Currency",
    vatWithRate: "VAT ({rate}%):",
    withVatLabel: "incl. 18% VAT",
    badgeOvercharge: "PRICE OVERCHARGE",
    badgeShortage: "WAREHOUSE SHORTAGE",
    badgeConverted: "AI CONVERSION",
    badgeFullMatch: "Full match",
    exactVat: "Exact VAT ({rate}%)",
    grossTotal: "Invoice total (incl. VAT)",
    colGlAccount: "GL account",
    convertedBy: "×{factor} converted",
    poNorm: "PO norm",
    needsReview: "! Review",
  },

  cfo: {
    title: "CFO analytics and ROI panel",
    liveUpdate: "Updating in real time",
    auditedInvoices: "Invoices audited",
    blockedLeakage: "Financial leakage blocked",
    protectedFunds: "Funds protected",
    savedTime: "Accountant time saved",
    stpRate: "Straight-through processing (STP) rate",
    structureTitle: "Breakdown of the losses caught",
    structureHint:
      "Sum of the rows in the table (excl. VAT: price + warehouse + duplicates)",
    catPrice: "Contract price overcharge (PO variance)",
    catQty: "Goods receipt shortage (GRN variance)",
    catDuplicate: "Duplicate invoice payments",
    catMathVat: "VAT and line multiplication errors",
    modelTitle: "Economic impact model — every parameter is yours to change",
    formulasTitle: "Formulas used (no hidden constants)",
    historyTitle: "Recently audited invoices (live history)",
    sliderInvoices: "Invoices per month",
    sliderSpend: "Monthly procurement spend",
    sliderAvgValue: "Average invoice value",
    sliderManualMinutes: "Manual processing time",
    sliderHourlyCost: "Accountant hourly cost",
    sliderErrorShare: "Share of invoices with errors",
    sliderErrorSize: "Overcharge per erroneous invoice",
    sliderDetection: "Agent detection rate",
    sliderPlatform: "Platform cost",
    outErroneous: "Erroneous invoices",
    outTheoretical: "Theoretical leakage volume",
    outCaught: "Leakage caught by the agent",
    outLabour: "Labour saving",
    outResidual: "Residual human effort",
    outSavedTime: "Time saved",
    outGross: "Gross benefit",
    outPlatformCost: "Platform + inference cost",
    outNet: "Net monthly benefit",
    outRoi: "ROI multiple",
    outPayback: "Payback period",
    unitsPerMonth: "{value} per month",
    stpAuto: "Straight-through processing (STP) rate",
    jumpToAudit: "Go to invoice processing",
    subtitle:
      "Accounts-payable protection and operational efficiency at AzərSənaye İstehsalat MMC",
    recordCount: "{live} live audits + {demo} archived demo records",
    newInvoice: "Check a new invoice",
    auditedThisSession: "+{count} invoices audited in this session",
    stpDetail: "{green}/{total} invoices posted to 1C with no human involvement",
    savedTimeDetail: "{count} invoices × ({manual} min − {blended} min)",
    hours: "h",
    applyObservedStp: "Apply the observed STP ({pct}%)",
    netYearly: "Net annual benefit",
    days: "days",
    structureBasis:
      "Computed from the amounts the audit engine returned — the shares are not fixed; {total} AZN in total.",
    residualNote:
      "Residual human effort is taken as {auto} min for an auto-approved invoice (checking the 1C record) and {reviewed} min for one sent to an accountant (extraction and the three-way match are already done, so it is faster than entering it from scratch).",
    colPoNumber: "PO no.",
    perHour: "AZN/hour",
    perMonthAzn: "AZN/month",
    hoursPerMonth: "{value} h/month",
    aznPerMonth: "{value} AZN/month",
    minusAznPerMonth: "− {value} AZN/month",
  },

  composer: {
    title: "Document composer",
    docNumber: "Document no.",
    catalogSource: "Catalogue source",
    catalogMock: "Internal ERP catalogue (demo plant database)",
    linesTitle: "Document lines",
    addLine: "Add line",
    searchPlaceholder: "Search an item — AZ or RU name, SKU code…",
    fillFromContract: "Fill from contract",
    change: "change",
    computedNote: "Computed — never typed by hand",
    cleanDoc: "Document is clean — ready to issue",
    noIssues: "No discrepancies found.",
    blockingCount: "{count} blocking issues — the document cannot be created",
    warningCount: "{count} warnings — review recommended",
    runAudit: "Check with the audit engine",
    preventedLabel: "Overpayment prevented",
    a11ySearch: "Item search for line {index}",
    a11yQty: "Quantity on line {index}",
    a11yUnit: "Unit of measure on line {index}",
    a11yPrice: "Unit price on line {index}",
    a11yRemove: "Remove line {index}",
    intro:
      "The accountant does not type an invoice — they pick the item from the catalogue, the price arrives from the contract, and every total is computed. The error is not caught later; it never happens.",
    dateLabel: "Date",
    emptyLines:
      "No lines yet. “Fill from contract” pulls in every position on the active purchase order.",
    preventedNote:
      "Had these lines gone through, the overpayment would have been {amount} AZN.",
    grandTotal: "Total",
    sameEngineNote:
      "The same engine: runDeterministicAudit, which checks a supplier's invoice, checks our own document here.",
    verdictAmounts: "Approved {approved} AZN · blocked {blocked} AZN",
    autoSuggests: "The audit engine suggests",
    unitPlaceholder: "unit",
    evidenceContract: "contract",
    evidenceOrder: "ordered",
    evidenceWarehouse: "received",
  },

  guard: {
    SKU_UNRESOLVED:
      "No catalogue item selected — the document cannot be created with this line.",
    QTY_INVALID: "Quantity must be greater than zero.",
    EMPTY_DOCUMENT: "The document has no lines.",
    UNIT_CONVERTED: "Unit converted: {raw} → {normalized} {unit} ({rule}).",
    PRICE_ABOVE_CONTRACT:
      "Above the contract price: {actual} ↔ contract says {expected}.",
    PRICE_ABOVE_CATALOG:
      "Above the catalogue price: {actual} ↔ catalogue says {expected}.",
    QTY_ABOVE_PO: "Above the order: {actual} ↔ ordered {expected}.",
    QTY_ABOVE_GRN: "Above the goods receipt: {actual} ↔ received {expected}.",
    OFF_CONTRACT:
      "This item is not on an active purchase order — off-contract purchase.",
    fixApplyContractPrice: "Apply the contract price",
    fixApplyCatalogPrice: "Apply the catalogue price",
    fixLowerToPo: "Lower to the ordered quantity",
    fixLowerToGrn: "Align to the received quantity",
  },

  engine: {
    lineMathTitle: "Line #{line}: supplier multiplication error",
    lineMathDesc:
      "On “{desc}”, {qty} × {price} = {expected} {currency}, but the invoice states {actual} {currency}.",
    priceOverchargeTitle: "Price overcharge detected ({sku})",
    priceOverchargeDesc:
      "Contract {po} approves {expected} AZN/{unit} for “{item}”, but the supplier billed {actual} AZN/{unit} ({qty} {unit}).",
    qtyShortageTitle: "Goods receipt shortage ({sku})",
    qtyShortageDesc:
      "The invoice states {billed} {unit} ({rawQty} {rawUnit}), but goods receipt note {grn} records {received} {unit} actually received. {shortage} {unit} are missing!",
    offContractTitle: "Off-contract item ({sku})",
    offContractDesc:
      "“{item}” is not on purchase order {po}. With no contract price there is nothing to check the price against — procurement sign-off is required.",
    offContractDescNoGrn:
      "“{item}” is not on purchase order {po} and was not recorded on a goods receipt note either. With no contract price there is nothing to check the price against — procurement sign-off is required.",
    invalidQtyTitle: "Invalid quantity (line #{line})",
    invalidQtyDesc:
      "Line “{desc}” states a quantity of {qty}. A line with zero or negative quantity cannot be posted to ERP.",
    unmappedSkuTitle: "Unrecognised item code (line #{line})",
    unmappedSkuDesc:
      "“{desc}” was not matched automatically in the plant's ERP SKU catalogue. Choose the right SKU in the table.",
    lowConfidenceTitle: "Low extraction confidence ({confidence}%)",
    lowConfidenceDesc:
      "Character confidence on line #{line} (“{desc}”) is below 95%.",
    vatErrorTitle: "{rate}% VAT calculation discrepancy",
    vatErrorDesc:
      "Under the deterministic math shield, {rate}% VAT on {subtotal} {currency} should be {expected} {currency} (the invoice says {actual} {currency}).",
    grandTotalErrorTitle: "Grand total arithmetic error",
    grandTotalErrorDesc:
      "The exact sum of the lines plus VAT is {expected} {currency}, but the invoice states {actual} {currency}.",
    subtotalErrorTitle: "Subtotal (excl. VAT) discrepancy",
    subtotalErrorDesc:
      "The exact sum of the lines is {expected} {currency}, but the invoice states {actual} {currency} excluding VAT.",
    duplicateTitle: "Duplicate invoice detected!",
    duplicateDesc:
      "Invoice {invoice} ({supplier}) was already paid on {paidDate} (ERP document no. {erpDoc}). The repeat payment was blocked immediately!",

    stepVisionTitle:
      "Document read (multimodal vision) — 14 fields and {lines} line items extracted",
    stepVisionDetail:
      "Invoice no. {invoice} ({supplier}, TIN: {voen}) converted into a structured JSON schema.",
    stepSkuTitleConverted:
      "Semantic SKU mapping and unit conversion applied ({example})",
    stepSkuTitlePlain:
      "Semantic SKU mapping — {lines} lines reconciled against the plant catalogue",
    stepSkuDetailConverted:
      "On {count} lines, multilingual names and packaging units were converted into the plant's ERP base unit.",
    stepSkuDetailPlain:
      "Every supplier name was bound to a SKU code in the AzərSənaye ERP catalogue (GL 205/207).",
    stepMathTitle:
      "Deterministic math shield — {rate}% VAT and line totals verified",
    stepMathDetailError:
      "Arithmetic discrepancy found! Exact total: {total} {currency}.",
    stepMathDetailOk:
      "Zero hallucination: subtotal {subtotal} {currency} + VAT {vat} {currency} = {total} {currency} (100% exact).",
    stepMatchTitle: "Three-way match — reconciled against {po} and {grn}",
    stepMatchTitleNoGrn:
      "Three-way match — reconciled against {po} and the warehouse register",
    stepMatchDetailDuplicate:
      "WARNING: this invoice matches an already-paid document ({erpDoc}) in the history!",
    stepMatchDetailCritical:
      "Deviations found against contract prices and the actual goods receipt note.",
    stepMatchDetailOk:
      "Full agreement confirmed against contract prices, the storekeeper's sign-off and the duplicate-payment register.",
    stepDecisionTitleRed:
      "Decision: payment BLOCKED — {amount} AZN of overpayment risk detected",
    stepDecisionTitleYellow:
      "Decision: HUMAN REVIEW — awaiting the accountant's approval",
    stepDecisionTitleGreen:
      "Decision: AUTO-APPROVED — ready for payment and 1C/SAP export",
    stepDecisionDetailRed:
      "A formal dispute letter (AZ/RU/EN) and correction request were drafted automatically for the supplier.",
    stepDecisionDetailYellow:
      "Review and confirm the amber-flagged lines in the table.",
    stepDecisionDetailGreen: "Approved amount: {amount} AZN (incl. VAT).",

    verdictLabelGreen: "GREEN: ready for ERP (auto-approved)",
    verdictSubtitleGreen:
      "Every price, warehouse quantity and the 18% VAT agree 100%. Fully ready for 1C / SAP export.",
    verdictLabelRed: "RED: payment blocked (financial leakage)",
    verdictSubtitleRed:
      "The three-way audit detected and blocked {net} AZN of overpayment risk ({gross} AZN incl. VAT).",
    verdictLabelYellow: "YELLOW: accountant review required",
    verdictSubtitleYellow:
      "No arithmetic errors, but some lines carry an unknown SKU or a low extraction confidence.",

    notePriceOvercharge: "PO price overcharge: +{amount} AZN",
    noteShortage: "Warehouse shortage: -{shortage} {unit} ({amount} AZN)",
    noteOffContract: "Off-contract item — procurement sign-off required",
    noteInvalidQty: "Quantity is zero or negative — review required",
    noteUnmappedSku: "No ERP SKU found — accountant approval required",
    noteLowConfidence: "Low AI confidence ({confidence}%) — review recommended",
    noteFullMatch: "100% match against the PO and the warehouse",

    matchExactCode: "SKU code matched directly ({sku})",
    matchFullName: "full ERP name matched",
    matchAlias: "multilingual alias: “{alias}”",
    matchPartNumber: "catalogue number: {parts}",
    matchPartialWords: "partial word overlap",

    ocrFirstHit:
      "First hit in catalogue order: the substring “{hit}” was found. No score is computed and no alternative is checked.",
    ocrNoHit:
      "No substring matched — a template-based OCR either leaves the line empty or writes it to whichever item the operator picked by hand.",
    ocrBlobNoSku: "No item was found, so no conversion is applied.",
    ocrBlobHit:
      "The keyword “{hit}” was found anywhere in the text → ×{factor} applied (whether the unit is already the base unit is never checked).",
    ocrBlobNoKeyword:
      "No packaging keyword was found — the quantity is taken as printed.",
  },

  anomaly: {
    PRICE_OVERCHARGE: "Above the contract price",
    QTY_SHORTAGE: "Goods receipt shortage",
    MATH_ERROR: "Line multiplication error",
    VAT_ERROR: "VAT calculation error",
    DUPLICATE_INVOICE: "Duplicate invoice",
    UNMAPPED_SKU: "Item not recognised",
    LOW_CONFIDENCE: "Low extraction confidence",
    UNIT_CONVERTED: "Unit of measure converted",
    OFF_CONTRACT_ITEM: "Off-contract item",
    INVALID_QUANTITY: "Invalid quantity",
  },

  erpDb: {
    title: "The plant's own database — everything the agent matches against",
    searchPlaceholder: "SKU code or AZ/RU/EN name",
    tabCatalog: "Catalogue",
    tabPo: "Purchase orders",
    tabGrn: "Goods receipt notes",
    tabPaid: "Paid invoices",
    colErpName: "ERP item name",
    colGl: "GL account",
    colContractPrice: "Contract price",
    colAliases: "Multilingual aliases (AZ/RU/EN)",
    colConversions: "Conversion rules",
    colPaidAmount: "Amount paid",
    colPaidDate: "Payment date",
    colErpDoc: "1C document no.",
    colBasePo: "Source PO",
    order: "Order",
    approvedBy: "Approved by:",
    cbarRates: "Central Bank exchange rate",
    intro:
      "Every decision rests on these four sources: active purchase orders, goods receipt notes signed by the storekeeper, the industrial item catalogue, and the register of invoices already paid.",
    tabSkus: "SKU catalogue",
    searchAria: "Search the catalogue",
    currencyLabel: "Currency",
    colSku: "SKU code",
    colItem: "Item",
    colBaseUnit: "Base unit",
    colInvoiceNo: "Invoice no.",
    received: "Received",
    basedOn: "Based on",
    standardConversion: "1:1 standard",
  },

  erpExport: {
    title: "Universal ERP integration and export hub",
    oneCTitle: "1C:Accounting 8.3 — CommerceML 2.08",
    oneCBadge: "The #1 ERP standard in Azerbaijan",
    oneCStructure: "1C:Accounting 8.3 (CommerceML 2.08 / OData)",
    fileSection: "Direct file download (1C XML & Excel CSV)",
    downloadXml: "Download 1C XML file (.xml)",
    downloadCsv: "Download Excel / CSV file (.csv)",
    csvNote: "UTF-8 BOM • Azerbaijani font support",
    pushLive: "Push to the 1C database (OData)",
    pushSimulated: "Test the 1C push (simulation)",
    pushSection: "1C OData push & JSON payload",
    liveConnected: "Live 1C database connected",
    simulationNotice: "Simulation mode — no live 1C database connected",
    jsonNote: "The same audit as a JSON payload for SAP S/4HANA & Odoo",
    auditTrail: "audit trail",
    unposted: "unposted",
    noResponse: "No response received.",
    networkError: "Network error — /api/export-erp did not respond.",
    blockedRed: "The push was blocked because the status is RED.",
    subtitle:
      "1C CommerceML 2.08 (XML), Excel / Logo Tiger (UTF-8 CSV) and a 1C OData push",
    trailNotice:
      "All three formats carry a full audit trail: every rule that ran, each line's SKU match score, and the engine version",
    trailNoticeTail:
      ". An auditor opening the document a year later sees why the payment was approved or blocked, without rerunning anything.",
    oneCDetailLead: "Using the standard's own element names:",
    oneCDetailMid: ", OKEI unit codes (796/166/112/006), and the TIN in the",
    oneCDetailField: "field. The audit trail sits inside",
    oneCDetailTail:
      " — 1C surfaces it under the document's “Additional attributes” section.",
    csvTitle: "Excel & Logo Tiger ERP (CSV)",
    csvDetail:
      "A table that opens in Microsoft Excel with “ə, ı, ö, ü, ç, ş, ğ” intact and reflects every three-way match status.",
    targetLabel: "Target",
    liveDetailMid: ". The document is created as",
    liveDetailTail: ", unposted (Posted=false) — the accountant has the last word.",
    simDetailTail:
      "once these are set, this button sends a real OData request. For now it only prepares the CommerceML file — no fabricated “200 OK” is shown.",
    postingLine:
      "Posting: Debit 205/206/207, Debit 241 (VAT) → Credit 531.01 · Audit trail stored in ЗначенияРеквизитов.",
    copyJson: "Copy JSON",
  },

  dispute: {
    title: "Supplier dispute letter",
    generating: "Drafting the dispute text…",
    letterLanguage: "Letter language",
    supplierLanguage: "This supplier's correspondence language",
    channel: "Delivery channel",
    subject: "Subject",
    openEmail: "Open in email",
    openWhatsapp: "Open in WhatsApp",
    email: "Email",
    langAz: "Azerbaijani",
    langRu: "Russian",
    langEn: "English",
    blockedSummary: "{amount} AZN blocked excl. VAT",
    noContact:
      "No contact is registered for this TIN — the letter is ready, but the address must be filled in by hand.",
    referenceLabel: "Reference",
    noGrn: "No GRN",
    subjectPrefix: "Subject",
  },

  ocr: {
    title: "Why is this not just OCR?",
    labTitle: "Live lab — one invoice line, two algorithms",
    yourLine: "Your line",
    supplierWrote: "Item name as the supplier wrote it",
    selectedSku: "Selected catalogue item",
    printedTotal: "Total printed on the invoice",
    legacyEngine: "Classic OCR + template matching",
    legacyShort: "Classic OCR / template",
    ourEngine: "FakturaGuard deterministic engine",
    ourShort: "FakturaGuard AI",
    erpQty: "Quantity written to ERP",
    erpLineTotal: "Line total written to ERP",
    recalculated: "Recomputed line total",
    result: "Result",
    agree: "Both algorithms return the same result on this line.",
    disagree: "The two algorithms disagree on this line:",
    notFound: "NOT FOUND",
    refuses: "REFUSES — sent to an accountant",
    comparisonTitle: "Functional comparison",
    rowReading: "Reading the document",
    rowReadingLegacy:
      "Fixed template — a separate zone configuration per supplier",
    rowReadingOurs:
      "Multimodal vision — template-free, including creased photos and e-invoices",
    rowNames: "AZ / RU / EN item names",
    rowNamesLegacy:
      "Literal substring comparison, lost on any diacritic mismatch",
    rowNamesOurs:
      "Diacritic normalisation + a multilingual alias catalogue",
    rowUnits: "Unit of measure",
    rowUnitsLegacy:
      "Takes the printed unit as-is, or blindly scans for a keyword",
    rowUnitsOurs:
      "Strictly ordered conversion: base unit → unit → description",
    rowMath: "Arithmetic",
    rowMathLegacy: "Copies the invoice's figures straight into the ERP",
    rowMathOurs: "Every amount recomputed in pure TypeScript (no LLM)",
    rowMatch: "Matching against contract and warehouse",
    rowMatchLegacy: "None — that is a human's job",
    rowMatchOurs:
      "Automatic three-way: PO + goods receipt note + payment history",
    rowUnsure: "Behaviour when unsure",
    rowUnsureLegacy: "Always returns an answer — even a wrong one",
    rowUnsureOurs:
      "Below the score threshold, or on a tie, it refuses → hands off to an accountant",
    rowTrace: "Traceability",
    rowTraceLegacy: "A recognition-confidence percentage, if any",
    rowTraceOurs:
      "A full audit trail inside the exported document: every rule, every outcome",
    presetPackaging: "The packaging trap",
    presetPackagingNote:
      "A packaging word appears in the free text, but the supplier already billed in base units.",
    presetWrongSku: "Wrong catalogue item",
    presetWrongSkuNote:
      "The description mentions both a nut and a bolt. A substring scan picks whichever comes first in the catalogue.",
    presetNoise: "OCR noise and diacritics",
    presetNoiseNote:
      "The scan read “ğ” as “g”. A system matching literally loses the line.",
    presetMath: "The supplier's multiplication error",
    presetMathNote:
      "The line total should be 5 × 130 = 650; the invoice says 680. OCR copies what is printed.",
    rowOutcome: "Outcome",
    rowOutcomeLegacy: "Data entry gets faster; control stays with the human",
    rowOutcomeOurs:
      "A payment decision is made: auto-approve, review, or block + dispute",
    dimensionCol: "Dimension",
    noMatchNote:
      "The match score is below the threshold, or two items tied. The system does not guess.",
    alreadyBaseNote:
      "The supplier already billed in the ERP base unit — no conversion is applied.",
    intro:
      "OCR turns a document into text. FakturaGuard turns a document into a payment decision. The lab below is not a claim: both algorithms run right now, on this page, over the same line. The left column is the algorithm this project shipped before it was fixed — the logic template-based OCR tools still use today.",
    unitLabel: "Unit",
    qtyLabel: "Quantity",
    priceLabel: "Price",
    matchRow: "Matched against contract / warehouse",
    notPerformed: "Not performed",
    threeWay: "PO + goods receipt note + payment history",
    ocrTotalNote: "Whatever the invoice says is copied across — unchecked.",
    discrepancyNote:
      "The invoice printed {printed} AZN — a {diff} AZN difference was caught.",
    matchesNote: "{qty} × {price} = agrees with the printed total.",
    diffSku: "Item",
    diffQty: "Quantity",
    diffTotalOcr: "Line total: OCR copies the printed {printed} AZN",
    diffTotalOurs: "FakturaGuard computes {calculated} AZN",
    refusedShort: "refused (human review)",
    notFoundShort: "not found",
    agreeBody:
      "On simple, clean, well-formatted lines OCR works too — the difference shows up in the hard cases, which is where the money goes. Pick one of the examples above.",
  },
};
