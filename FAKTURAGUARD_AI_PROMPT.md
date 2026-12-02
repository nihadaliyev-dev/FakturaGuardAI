# FakturaGuard AI — Autonomous AP & Procurement Audit Agent
> **Master Engineering Specification & Phased Build Prompt for AI Coding Agent (Antigravity / Cursor)**

---

## 0. Role, Context & Core Objective

You are a **Principal Full-Stack & AI Systems Engineer**. Your mission is to build **FakturaGuard AI**, a production-grade MVP for the **Industry 4.0 Hackathon 2026 (Baku, Azerbaijan)**.

**The Core Problem We Solve:**
Industrial factories receive hundreds of supplier invoices (PDFs, messy photos, e-Qaimə, foreign commercial invoices in AZ/RU/EN). Accountants manually type 20+ line items into ERP systems (1C, SAP, Logo). The real financial loss isn't just typing time—it's **unmatched SKU names/units**, **silent supplier price overcharges**, **quantity mismatches against warehouse receipts**, and **duplicate payments**.

**What Makes This Solution Win (NOT a simple OCR wrapper):**
1. **Multimodal Invoice Extraction** (handles messy photos, PDFs, multilingual lines).
2. **Semantic SKU & Unit-of-Measure (UoM) Mapping** (e.g., supplier writes `"Масло гидравл. 20л канистр — 5 шт"` → Agent maps to factory ERP `SKU-2041 | Hidravlik Yağ ISO 46 | 100 Litr`).
3. **Deterministic Math Shield (Zero-Hallucination):** Never trust an LLM with math. Backend TypeScript code strictly recalculates `qty * unit_price`, `18% ƏDV (VAT)`, and `grand_total`.
4. **3-Way Matching Engine:** Cross-checks every extracted invoice against internal **Purchase Orders (PO)**, **Goods Receipt Notes / Warehouse Acts (GRN)**, and **Historical Invoices (Duplicate Check)**.
5. **Traffic-Light Triage & Autonomous Action:**
   - **GREEN (Auto-Approve):** 100% match → Ready for 1C/SAP/Excel export.
   - **YELLOW (Human Review):** Low confidence or unmapped SKU → Highlighted for 1-click accountant approval.
   - **RED (Blocked — Leakage Detected):** Price overcharge, quantity shortage, or duplicate → Blocks payment and auto-generates a formal **Dispute Letter / WhatsApp Message** (AZ / RU / EN) to the supplier.
6. **Bulletproof Stage Demo Mode:** Includes a seamless **Live AI Mode** + **Instant Demo Cache Fallback** so the live 3-minute pitch never fails even if venue Wi-Fi or external APIs lag.

---

## 1. Tech Stack & Architecture

- **Framework:** Next.js 15+ (App Router), TypeScript (strict mode).
- **Styling & UI:** Tailwind CSS, `lucide-react` icons, clean enterprise-grade UI components (Shadcn-style aesthetics).
- **Design Language:** High-contrast **Industrial Fintech Dark/Slate or Crisp Light Enterprise** theme (let's use a crisp, ultra-clean **Enterprise Light + Deep Navy Sidebar** aesthetic so it looks crystal clear on a large projector screen from the back row).
- **AI Layer:** OpenAI API (`gpt-4o` or `gpt-4o-mini` via `openai` SDK) OR Google Gemini (`@google/genai` with `gemini-2.5-flash`) using **Strict Structured JSON Outputs** (`zod` validation). Support switching via `.env.local` (`OPENAI_API_KEY` or `GEMINI_API_KEY`).
- **Data Layer:** Rich, realistic in-memory / JSON-backed Mock Industrial ERP Database (`src/data/mockErpDb.ts`) representing a real Azerbaijani manufacturing plant (**"AzərSənaye İstehsalat MMC"**).
- **Export Layer:** Real downloadable **Excel/CSV**, **1C:Mühasibatlıq XML**, and **SAP/Odoo JSON API Payload** preview with simulated webhook dispatch.

---

## 2. Phased Execution Plan

Execute the build strictly phase by phase. Verify there are zero TypeScript or runtime errors after each phase before moving to the next.

---

### PHASE 1: Project Scaffolding & Enterprise Design System

1. Initialize Next.js (App Router, TypeScript, Tailwind CSS) with `lucide-react` and `zod`.
2. Create a clean folder structure:
   - `src/app/` — Pages & API routes (`/api/analyze-invoice`, `/api/generate-dispute`, `/api/export-erp`)
   - `src/components/` — Modular UI components (`Sidebar`, `UploadZone`, `SplitScreenReviewer`, `AgentReasoningTrace`, `AuditAlertPanel`, `ErpExportModal`, `DisputeModal`, `CfoDashboard`, `ErpDatabaseViewer`)
   - `src/data/` — `mockErpDb.ts`, `sampleInvoices.ts`
   - `src/lib/` — `aiExtractor.ts`, `auditEngine.ts` (deterministic math + 3-way matching), `erpExporters.ts`
   - `src/types/` — `invoice.ts`
3. Build the main application shell with a sleek left navigation sidebar:
   - **Faktura Emalı (Invoice Audit)** — Primary workspace (Upload + Split-Screen Reviewer)
   - **CFO Analitika (ROI Dashboard)** — Executive metrics (Blocked overcharges, saved hours, STP rate)
   - **ERP Baza (PO / Anbar / SKU)** — Transparent view of the factory's mock Purchase Orders, Warehouse Receipts (GRN), and SKU Catalog so judges can verify the 3-way match data live!
   - Top header bar with: Company Name (`AzərSənaye İstehsalat MMC`), **Mode Toggle** (`Live AI API` vs `Demo Fast Mode`), and API status indicator.

---

### PHASE 2: Realistic Azerbaijani Industrial Mock ERP Database & Sample Invoices

Create `src/data/mockErpDb.ts` with realistic manufacturing data:
1. **ERP SKU Catalog (`ERP_SKUS`)** — 15+ industrial items with:
   - `skuCode` (e.g., `SKU-2041`, `SKU-4092`, `SKU-1088`)
   - `erpName` (e.g., `Hidravlik Yağ ISO 46`, `Metal Bərkidici Bolt M12x40 (Sinklənmiş)`, `Sənaye Rulmanı SKF 6205`)
   - `baseUnit` (`litr`, `ədəd`, `kq`, `metr`)
   - `glAccount` (Azerbaijani accounting chart of accounts: `205 - Xammal və materiallar`, `207 - Ehtiyat hissələri`)
   - `conversionRules` (e.g., `1 qutu = 100 ədəd`, `1 kanistr (20L) = 20 litr`)
2. **Purchase Orders (`PURCHASE_ORDERS`)** — At least 4 active POs with `poNumber`, `supplierName`, `supplierVoen`, `currency`, `contractedItems` (skuCode, orderedQty, contractedUnitPrice).
3. **Goods Receipt Notes / Warehouse Acts (`WAREHOUSE_GRNS`)** — Linked to POs, showing `receivedQty` actually signed off by the warehouse manager (`Anbardar`).
4. **Historical Paid Invoices (`HISTORICAL_INVOICES`)** — 3 previously paid invoices (invoiceNumber, supplierVoen, totalAmount, date) for **Duplicate Invoice Detection**.
5. **Central Bank of Azerbaijan Mock Rates (`CBAR_RATES`)** — `USD: 1.7000`, `EUR: 1.8450`, `TRY: 0.0495`, `AZN: 1.0000`.

Create `src/data/sampleInvoices.ts` with **2 One-Click Preloaded Demo Scenarios** (rendered as crisp visual invoice cards/SVGs or real downloadable sample images/PDFs so the user can either drag-and-drop a real file OR click "Load Sample Invoice 1 / 2" during the 3-minute pitch):
- **Sample 1 (Clean Standard Invoice — GREEN):** `INV-2026-0841` from `"Bakı Metal Təchizat MMC"` (VÖEN: `1402938471`), linked to `PO-2026-101`. 6–8 industrial line items. All prices, quantities, 18% ƏDV, and warehouse receipts match 100%. Result: **Auto-Approved (GREEN)**, ready for 1C export.
- **Sample 2 (The "Trap" Mixed Invoice — RED, Star of the Live Demo):** `INV-2026-0912` from `"AvroTexnika Supply LLC"` (VÖEN: `1701122331`), linked to `PO-2026-104`. Intentionally contains **3 realistic high-impact anomalies**:
  1. **Unit & Language Mismatch (Solved by AI):** Line item written in Russian `"Масло гидравл. 20л канистр — 5 шт"` → Agent converts to `SKU-2041 | 100 Litr` automatically.
  2. **Silent Price Overcharge (RED ALERT):** `Sənaye Rulmanı SKF 6205` — Contracted PO price is `120.00 AZN`, supplier billed `145.00 AZN` for `50 ədəd` → **+1,250.00 AZN overcharge detected!**
  3. **Warehouse Quantity Shortage (RED ALERT):** `Metal Bərkidici Bolt M12x40` — Supplier billed `20 qutu (2,000 ədəd)`, but Warehouse Act (`GRN-2026-409`) confirms only `18 qutu (1,800 ədəd)` arrived → **200 ədəd shortage detected!**
  *(Optional 4th check: Math/VAT verification shows 18% ƏDV recalculated deterministically.)*

---

### PHASE 3: Core AI Extraction & Deterministic 3-Way Audit Engine

1. **Multimodal AI Extractor (`src/lib/aiExtractor.ts` + `/api/analyze-invoice`):**
   - Accepts uploaded image (`PNG/JPG/WEBP`) or `PDF` (base64) OR sample invoice trigger.
   - Uses Vision LLM with a strict `zod` schema to extract:
     - Header: `invoiceNumber`, `invoiceDate`, `supplierName`, `supplierVoen`, `poNumber`, `currency`, `subtotal`, `vatAmount`, `grandTotal`.
     - Line Items: `rawDescription`, `rawQuantity`, `rawUnit`, `unitPrice`, `lineTotal`, `mappedSkuCode`, `normalizedQty`, `normalizedUnit`, `conversionNote`, `confidenceScore` (0–100).
   - **Smart Fallback:** If `Demo Fast Mode` is active OR no API key is configured, return the exact structured extraction for the sample invoices with a realistic 1.5s–2.5s staged step-by-step progress simulation so the UI always looks alive and responsive.

2. **Deterministic Math & 3-Way Audit Engine (`src/lib/auditEngine.ts`):**
   - **Rule 1 — Deterministic Math Shield:** Recalculate every line (`rawQuantity * unitPrice`), `subtotal`, `18% ƏDV`, and `grandTotal` in pure TypeScript. Flag any discrepancy `> 0.01 AZN`.
   - **Rule 2 — Duplicate Check:** Check `invoiceNumber + supplierVoen` against `HISTORICAL_INVOICES`.
   - **Rule 3 — PO Price Match:** Compare each mapped SKU's effective unit price against `PURCHASE_ORDERS`. Flag if billed price > contracted price (calculate exact `overchargeAmount` in AZN).
   - **Rule 4 — GRN Quantity Match:** Compare `normalizedQty` against `WAREHOUSE_GRNS`. Flag if billed qty > received qty.
   - **Rule 5 — Confidence & Triage:**
     - Any critical anomaly (Price overcharge, Qty shortage, Duplicate, Math error) → **Status: `RED (BLOCKED)`**.
     - Any line with `confidenceScore < 95` or unmapped SKU → **Status: `YELLOW (REVIEW)`**.
     - Otherwise → **Status: `GREEN (AUTO_APPROVED)`**.
   - **Agent Reasoning Trace Generator:** Produce a timestamped, step-by-step log array (`steps[]`) showing the AI Agent's live workflow:
     1. `Sənəd oxundu (Multimodal Vision) — 14 sahə və 5 məhsul sətri çıxarıldı`
     2. `Semantik SKU & Ölçü Vahidi çevrilməsi aparıldı (5 kanistr → 100 litr)`
     3. `Deterministik Riyazi Qalxan — 18% ƏDV və sətir cəmləri yoxlanıldı`
     4. `3-Tərəfli Üzləşdirmə — PO-2026-104 və GRN-2026-409 ilə tutuşduruldu`
     5. `Qərar: Ödəniş BLOKLANDI — 1,490.00 AZN artıq ödəniş riski aşkarlandı`

---

### PHASE 4: Killer Split-Screen UI, Autonomous Dispute & ERP Exporters

1. **Upload & Quick-Demo Hero (`UploadZone.tsx`):**
   - Drag & drop area supporting PDF, JPG, PNG.
   - Two prominent quick-launch buttons right below:
     - `Nümunə 1: Standart Zavod Fakturası (Təmiz)`
     - `Nümunə 2: Tələ Faktura (Qiymət + Anbar Xətası)`
2. **Live Agent Reasoning Trace (`AgentReasoningTrace.tsx`):**
   - Animated vertical/horizontal stepper that lights up step-by-step during analysis, showing judges this is a **multi-step AI Agent**, not a simple form filler.
3. **Split-Screen Invoice Reviewer (`SplitScreenReviewer.tsx`):**
   - **Left Panel (40% width):** Original uploaded document preview (or rendered realistic invoice document for samples) with visual highlight badges for flagged lines.
   - **Right Panel (60% width):**
     - Top Summary Banner with **Traffic-Light Status Badge** (`YAŞIL: ERP-yə Hazır` / `SARI: Yoxlama Tələb Olunur` / `QIRMIZI: Ödəniş Bloklandı`) + Total Saved/Blocked Amount in AZN.
     - **Audit Alert Cards:** Clear, punchy cards explaining each anomaly (e.g., *"Qiymət Şişirtməsi: PO-2026-104 üzrə 120 AZN əvəzinə 145 AZN yazılıb (+1,250 AZN)"*).
     - **Interactive ERP-Ready Line Items Table:** Shows Supplier Raw Name → Mapped ERP SKU → Converted Qty/Unit → Unit Price → PO/GRN Status → GL Account (`205`/`207`). Accountant can inline-edit any cell (Human-in-the-Loop) and re-run deterministic validation.
4. **Autonomous Dispute Generator (`DisputeModal.tsx` + `/api/generate-dispute`):**
   - Visible when status is `RED`.
   - 1-click button: **"Təchizatçıya Etiraz Məktubu Yarat"**.
   - Generates a formal, ready-to-send **Email** and **WhatsApp message** in **AZ / RU / EN** (switchable tabs) citing the exact Invoice #, PO #, GRN #, and exact overcharge amount, with a 1-click Copy button.
5. **Universal ERP Export Panel (`ErpExportModal.tsx`):**
   - 1-click real file downloads:
     - **1C:Mühasibatlıq (XML)**
     - **Excel / Logo Tiger (CSV with UTF-8 BOM for Azerbaijani characters)**
   - **SAP / Odoo API Payload Tab:** Syntax-highlighted JSON payload + **"Send to 1C / SAP API (Simulate Webhook)"** button that shows a realistic `200 OK — Document #ERP-99421 created` toast response.
6. **Executive CFO Dashboard (`CfoDashboard.tsx`):**
   - Clean, projector-readable KPI cards (with a subtle disclaimer: *"Nümunəvi sənaye göstəriciləri"*):
     - Total Invoices Audited
     - Total Financial Leakage Blocked (AZN)
     - Straight-Through Processing (Auto-Approve) Rate (%)
     - Accountant Hours Saved
   - Recent Processed Invoices history table (updates dynamically whenever you analyze a new invoice in the session!).

---

### PHASE 5: Polish, Azerbaijani Localization & Stage-Readiness

1. **Language:** All primary UI labels, buttons, statuses, and alerts must be in clean, professional **Azerbaijani** (e.g., *Hesab-faktura*, *Satınalma Sifarişi (PO)*, *Anbar Qəbul Aktı*, *ƏDV 18%*, *Ödənişi Blokla*, *1C-yə Eksport*).
2. **Projector Readability:** Ensure font sizes, contrast ratios, and status badges (Emerald Green, Amber Yellow, Crimson Red) are crisp and readable from 15 meters away.
3. **Zero-Crash Guarantee:** Wrap all API calls in `try/catch` with graceful fallback to Demo Mode if an API key is missing or rate-limited.
4. **README & Env Setup:** Create `.env.example` with clear instructions for `OPENAI_API_KEY` / `GEMINI_API_KEY`.

---

## 3. Strict Engineering Rules

- **No placeholder "TODO" buttons.** Every button visible in the UI must perform a real action (download file, open modal, copy text, run audit, switch tab).
- **Deterministic Math Only:** Never display raw unverified LLM arithmetic as "Verified". Always run `auditEngine.ts`.
- **Clean Code:** Keep components modular and strictly typed.
- **Start Now:** Begin with **Phase 1** immediately, confirm completion, and proceed sequentially through **Phase 5**.